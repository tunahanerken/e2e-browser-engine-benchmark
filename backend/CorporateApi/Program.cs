using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Shared.Data;
using Shared.Models;

var builder = WebApplication.CreateBuilder(args);

var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")
    ?? Environment.GetEnvironmentVariable("ConnectionStrings__DefaultConnection")
    ?? "Host=localhost;Port=5432;Database=e2e_portal;Username=portal_user;Password=portal_pass";

builder.Services.AddDbContext<AppDbContext>(options => options.UseNpgsql(connectionString));
builder.Services.AddOpenApi();
builder.Services.ConfigureHttpJsonOptions(options =>
{
    options.SerializerOptions.Converters.Add(new JsonStringEnumConverter());
});

builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
        policy.AllowAnyOrigin().AllowAnyHeader().AllowAnyMethod());
});

var app = builder.Build();

app.UseCors();
app.MapOpenApi();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    await AppDbContext.InitializeDatabaseAsync(db);
}

// Deterministic demo corporate token directory for reproducible E2E runs
var corporateUsers = new Dictionary<string, (string Password, string FullName, string Role, string Token)>(StringComparer.OrdinalIgnoreCase)
{
    ["reviewer@corp.local"] = ("CorpPass123!", "Selin Arslan (Kurumsal Değerlendirici)", "Reviewer", "corp-token-reviewer-2026"),
    ["admin@corp.local"] = ("AdminPass123!", "Kerem Yıldız (Kurumsal Yönetici)", "Admin", "corp-token-admin-2026")
};

var tokenToUser = corporateUsers.ToDictionary(
    kv => kv.Value.Token,
    kv => (Email: kv.Key, kv.Value.FullName, kv.Value.Role),
    StringComparer.Ordinal
);

bool TryAuthenticate(HttpRequest request, out (string Email, string FullName, string Role) reviewer)
{
    reviewer = default;
    var header = request.Headers.Authorization.ToString();
    if (!header.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
        return false;

    var token = header["Bearer ".Length..].Trim();
    return tokenToUser.TryGetValue(token, out reviewer);
}

app.MapGet("/api/health", () => Results.Ok(new
{
    status = "healthy",
    service = "CorporateApi",
    runtime = Environment.Version.ToString(),
    utc = DateTimeOffset.UtcNow
}));

app.MapPost("/api/auth/login", (LoginRequest req) =>
{
    if (string.IsNullOrWhiteSpace(req.Email) || string.IsNullOrWhiteSpace(req.Password))
        return Results.BadRequest(new { error = "E-posta ve parola zorunludur." });

    if (!corporateUsers.TryGetValue(req.Email.Trim(), out var user) || user.Password != req.Password)
        return Results.Unauthorized();

    return Results.Ok(new LoginResponse(user.Token, user.FullName, req.Email.Trim(), user.Role));
});

app.MapGet("/api/reviews/summary", async (HttpRequest request, AppDbContext db) =>
{
    if (!TryAuthenticate(request, out _))
        return Results.Unauthorized();

    var items = await db.Applications
        .Select(x => new { x.Status, x.IsUrgent, x.RequestedBudget, x.ApprovedBudget })
        .ToListAsync();

    var summary = new SummaryStatsResponse(
        Total: items.Count,
        Pending: items.Count(x => x.Status == ApplicationStatus.Pending),
        Approved: items.Count(x => x.Status == ApplicationStatus.Approved),
        Rejected: items.Count(x => x.Status == ApplicationStatus.Rejected),
        UrgentCount: items.Count(x => x.IsUrgent),
        TotalRequestedBudget: items.Sum(x => x.RequestedBudget),
        TotalApprovedBudget: items.Sum(x => x.ApprovedBudget ?? 0m)
    );

    return Results.Ok(summary);
});

app.MapGet("/api/reviews", async (
    HttpRequest request,
    AppDbContext db,
    string? status,
    string? category,
    string? search,
    bool? urgentOnly) =>
{
    if (!TryAuthenticate(request, out _))
        return Results.Unauthorized();

    var query = db.Applications.AsNoTracking().AsQueryable();

    if (!string.IsNullOrWhiteSpace(status) && Enum.TryParse<ApplicationStatus>(status, true, out var parsedStatus))
    {
        query = query.Where(x => x.Status == parsedStatus);
    }

    if (!string.IsNullOrWhiteSpace(category))
    {
        query = query.Where(x => x.Category == category);
    }

    if (urgentOnly == true)
    {
        query = query.Where(x => x.IsUrgent);
    }

    if (!string.IsNullOrWhiteSpace(search))
    {
        var term = search.Trim().ToLower();
        query = query.Where(x =>
            x.TrackingCode.ToLower().Contains(term) ||
            x.FullName.ToLower().Contains(term) ||
            x.ProjectTitle.ToLower().Contains(term) ||
            x.City.ToLower().Contains(term));
    }

    var records = await query
        .OrderByDescending(x => x.CreatedAt)
        .ToListAsync();

    return Results.Ok(records.Select(ApplicationResponse.FromEntity));
});

app.MapGet("/api/reviews/{id:guid}", async (Guid id, HttpRequest request, AppDbContext db) =>
{
    if (!TryAuthenticate(request, out _))
        return Results.Unauthorized();

    var entity = await db.Applications.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id);
    return entity is null
        ? Results.NotFound(new { error = "Başvuru kaydı bulunamadı." })
        : Results.Ok(ApplicationResponse.FromEntity(entity));
});

app.MapPost("/api/reviews/{id:guid}/approve", async (
    Guid id,
    ReviewDecisionRequest decision,
    HttpRequest request,
    AppDbContext db) =>
{
    if (!TryAuthenticate(request, out var reviewer))
        return Results.Unauthorized();

    var entity = await db.Applications.FirstOrDefaultAsync(x => x.Id == id);
    if (entity is null)
        return Results.NotFound(new { error = "Başvuru kaydı bulunamadı." });

    if (string.IsNullOrWhiteSpace(decision.ReviewerNote))
        return Results.BadRequest(new { error = "Değerlendirme notu zorunludur." });

    entity.Status = ApplicationStatus.Approved;
    entity.DecisionReasonCode = string.IsNullOrWhiteSpace(decision.ReasonCode) ? "STRATEGIC_FIT" : decision.ReasonCode.Trim();
    entity.ReviewerNote = decision.ReviewerNote.Trim();
    entity.ApprovedBudget = decision.ApprovedBudget ?? entity.RequestedBudget;
    entity.NotifyApplicant = decision.NotifyApplicant;
    entity.ReviewedBy = reviewer.FullName;
    entity.ReviewedAt = DateTimeOffset.UtcNow;

    await db.SaveChangesAsync();
    return Results.Ok(ApplicationResponse.FromEntity(entity));
});

app.MapPost("/api/reviews/{id:guid}/reject", async (
    Guid id,
    ReviewDecisionRequest decision,
    HttpRequest request,
    AppDbContext db) =>
{
    if (!TryAuthenticate(request, out var reviewer))
        return Results.Unauthorized();

    var entity = await db.Applications.FirstOrDefaultAsync(x => x.Id == id);
    if (entity is null)
        return Results.NotFound(new { error = "Başvuru kaydı bulunamadı." });

    if (string.IsNullOrWhiteSpace(decision.ReviewerNote))
        return Results.BadRequest(new { error = "Red gerekçe notu zorunludur." });

    entity.Status = ApplicationStatus.Rejected;
    entity.DecisionReasonCode = string.IsNullOrWhiteSpace(decision.ReasonCode) ? "OUT_OF_SCOPE" : decision.ReasonCode.Trim();
    entity.ReviewerNote = decision.ReviewerNote.Trim();
    entity.ApprovedBudget = 0m;
    entity.NotifyApplicant = decision.NotifyApplicant;
    entity.ReviewedBy = reviewer.FullName;
    entity.ReviewedAt = DateTimeOffset.UtcNow;

    await db.SaveChangesAsync();
    return Results.Ok(ApplicationResponse.FromEntity(entity));
});

app.MapDelete("/api/reviews/{id:guid}", async (Guid id, HttpRequest request, AppDbContext db) =>
{
    if (!TryAuthenticate(request, out _))
        return Results.Unauthorized();

    var entity = await db.Applications.FirstOrDefaultAsync(x => x.Id == id);
    if (entity is null)
        return Results.NotFound();

    db.Applications.Remove(entity);
    await db.SaveChangesAsync();
    return Results.NoContent();
});

app.Run();

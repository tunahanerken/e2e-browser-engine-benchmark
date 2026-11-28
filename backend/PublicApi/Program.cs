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

var uploadRoot = Path.Combine(Path.GetTempPath(), "e2e-portal-uploads");
Directory.CreateDirectory(uploadRoot);

app.MapGet("/api/health", () => Results.Ok(new
{
    status = "healthy",
    service = "PublicApi",
    runtime = Environment.Version.ToString(),
    utc = DateTimeOffset.UtcNow
}));

app.MapGet("/api/catalog/options", () =>
{
    var options = new CatalogOptionsResponse(
        Categories:
        [
            new("Teknoloji Ar-Ge", "Teknoloji Ar-Ge"),
            new("Yeşil Dönüşüm", "Yeşil Dönüşüm"),
            new("Kurumsal İşbirliği", "Kurumsal İşbirliği"),
            new("Dijital Altyapı", "Dijital Altyapı"),
            new("Yapay Zeka & Otomasyon", "Yapay Zeka & Otomasyon")
        ],
        Cities:
        [
            new("İstanbul", "İstanbul"),
            new("Ankara", "Ankara"),
            new("İzmir", "İzmir"),
            new("Bursa", "Bursa"),
            new("Antalya", "Antalya"),
            new("Kocaeli", "Kocaeli")
        ],
        Sectors:
        [
            "Yazılım & Yapay Zeka",
            "Finansal Teknolojiler",
            "Sağlık Teknolojileri",
            "Enerji & İklim",
            "Üretim & Otomasyon",
            "E-Ticaret & Lojistik",
            "Savunma & Havacılık"
        ],
        Technologies:
        [
            new(".NET 10", ".NET 10"),
            new("Angular", "Angular"),
            new("Docker", "Docker"),
            new("PostgreSQL", "PostgreSQL"),
            new("Kubernetes", "Kubernetes"),
            new("AI / ML", "AI / ML"),
            new("Rust", "Rust")
        ],
        SupportTypes:
        [
            new("Hibe Desteği", "Hibe"),
            new("Ortak Yatırım", "Ortak Yatırım"),
            new("Teknik Mentorluk", "Teknik Mentorluk")
        ],
        ApprovalReasons:
        [
            new("Stratejik Hedeflerle Uyumlu", "STRATEGIC_FIT"),
            new("Yüksek İnovasyon Potansiyeli", "HIGH_INNOVATION"),
            new("Hızlı Geri Dönüş & Hazır Ekip", "FAST_ROI")
        ],
        RejectionReasons:
        [
            new("Bütçe Limiti Aşıldı", "BUDGET_EXCEEDED"),
            new("Eksik Teknik Dokümantasyon", "MISSING_DOCS"),
            new("Kapsam Dışı Proje", "OUT_OF_SCOPE")
        ]
    );

    return Results.Ok(options);
});

app.MapPost("/api/applications/upload", async (HttpRequest request) =>
{
    if (!request.HasFormContentType)
    {
        return Results.BadRequest(new { error = "Multipart form verisi bekleniyor." });
    }

    var form = await request.ReadFormAsync();
    var file = form.Files.FirstOrDefault();
    if (file is null || file.Length == 0)
    {
        return Results.BadRequest(new { error = "Yüklenecek dosya bulunamadı." });
    }

    if (file.Length > 5 * 1024 * 1024)
    {
        return Results.BadRequest(new { error = "Dosya boyutu 5 MB sınırını aşamaz." });
    }

    var safeName = Path.GetFileName(file.FileName);
    var storedPath = Path.Combine(uploadRoot, $"{Guid.NewGuid():N}_{safeName}");
    await using var stream = File.Create(storedPath);
    await file.CopyToAsync(stream);

    return Results.Ok(new UploadResponse(
        FileName: safeName,
        SizeBytes: file.Length,
        ContentType: file.ContentType ?? "application/octet-stream",
        UploadedAt: DateTimeOffset.UtcNow
    ));
}).DisableAntiforgery();

app.MapPost("/api/applications", async (CreateApplicationRequest req, AppDbContext db) =>
{
    var errors = new List<string>();
    if (string.IsNullOrWhiteSpace(req.FullName)) errors.Add("Ad Soyad zorunludur.");
    if (string.IsNullOrWhiteSpace(req.Email) || !req.Email.Contains('@')) errors.Add("Geçerli bir e-posta adresi giriniz.");
    if (string.IsNullOrWhiteSpace(req.Phone)) errors.Add("Telefon numarası zorunludur.");
    if (string.IsNullOrWhiteSpace(req.ProjectTitle)) errors.Add("Proje başlığı zorunludur.");
    if (string.IsNullOrWhiteSpace(req.Category)) errors.Add("Kategori seçilmelidir.");
    if (string.IsNullOrWhiteSpace(req.City)) errors.Add("Şehir seçilmelidir.");
    if (string.IsNullOrWhiteSpace(req.Sector)) errors.Add("Sektör belirtilmelidir.");
    if (req.Tags is null || req.Tags.Count == 0) errors.Add("En az bir teknoloji etiketi seçilmelidir.");
    if (req.RequestedBudget <= 0) errors.Add("Talep edilen bütçe sıfırdan büyük olmalıdır.");
    if (req.ReadinessScore is < 1 or > 5) errors.Add("Hazırlık puanı 1 ile 5 arasında olmalıdır.");
    if (string.IsNullOrWhiteSpace(req.SupportType)) errors.Add("Destek türü seçilmelidir.");
    if (!req.AcceptedTerms) errors.Add("KVKK ve başvuru koşulları onaylanmalıdır.");
    if (string.IsNullOrWhiteSpace(req.Summary) || req.Summary.Trim().Length < 10)
        errors.Add("Proje özeti en az 10 karakter olmalıdır.");

    if (errors.Count > 0)
    {
        return Results.BadRequest(new { errors });
    }

    var suffix = Guid.NewGuid().ToString("N")[..6].ToUpperInvariant();
    var entity = new ApplicationRecord
    {
        TrackingCode = $"APP-2026-{suffix}",
        FullName = req.FullName.Trim(),
        Email = req.Email.Trim(),
        Phone = req.Phone.Trim(),
        ProjectTitle = req.ProjectTitle.Trim(),
        Category = req.Category.Trim(),
        City = req.City.Trim(),
        Sector = req.Sector.Trim(),
        Tags = req.Tags.Distinct().ToList(),
        PlannedStartAt = req.PlannedStartAt.ToUniversalTime(),
        TargetEndDate = req.TargetEndDate,
        RequestedBudget = req.RequestedBudget,
        PriorityLevel = Math.Clamp(req.PriorityLevel, 1, 100),
        ReadinessScore = req.ReadinessScore,
        SupportType = req.SupportType.Trim(),
        IsUrgent = req.IsUrgent,
        AcceptedTerms = req.AcceptedTerms,
        Summary = req.Summary.Trim(),
        AttachmentFileName = req.AttachmentFileName,
        AttachmentSizeBytes = req.AttachmentSizeBytes,
        Status = ApplicationStatus.Pending,
        CreatedAt = DateTimeOffset.UtcNow
    };

    db.Applications.Add(entity);
    await db.SaveChangesAsync();

    var response = ApplicationResponse.FromEntity(entity);
    return Results.Created($"/api/applications/{entity.TrackingCode}", response);
});

app.MapGet("/api/applications/stats", async (AppDbContext db) =>
{
    var items = await db.Applications
        .Select(x => new { x.Status, x.IsUrgent, x.RequestedBudget, x.ApprovedBudget })
        .ToListAsync();

    var stats = new SummaryStatsResponse(
        Total: items.Count,
        Pending: items.Count(x => x.Status == ApplicationStatus.Pending),
        Approved: items.Count(x => x.Status == ApplicationStatus.Approved),
        Rejected: items.Count(x => x.Status == ApplicationStatus.Rejected),
        UrgentCount: items.Count(x => x.IsUrgent),
        TotalRequestedBudget: items.Sum(x => x.RequestedBudget),
        TotalApprovedBudget: items.Sum(x => x.ApprovedBudget ?? 0m)
    );

    return Results.Ok(stats);
});

app.MapGet("/api/applications/recent", async (AppDbContext db) =>
{
    var list = await db.Applications
        .OrderByDescending(x => x.CreatedAt)
        .Take(10)
        .Select(x => new PublicApplicationSummary(
            x.TrackingCode,
            x.ProjectTitle,
            x.Category,
            x.City,
            x.Status,
            x.IsUrgent,
            x.CreatedAt))
        .ToListAsync();

    return Results.Ok(list);
});

app.MapGet("/api/applications/{trackingCode}", async (string trackingCode, AppDbContext db) =>
{
    var normalized = trackingCode.Trim().ToUpperInvariant();
    var entity = await db.Applications
        .AsNoTracking()
        .FirstOrDefaultAsync(x => x.TrackingCode.ToUpper() == normalized);

    return entity is null
        ? Results.NotFound(new { error = $"'{trackingCode}' takip koduna ait başvuru bulunamadı." })
        : Results.Ok(ApplicationResponse.FromEntity(entity));
});

app.Run();

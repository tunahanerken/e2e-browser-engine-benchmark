using Microsoft.EntityFrameworkCore;
using Npgsql;
using Shared.Models;

namespace Shared.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<ApplicationRecord> Applications => Set<ApplicationRecord>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        var entity = modelBuilder.Entity<ApplicationRecord>();
        entity.ToTable("applications");
        entity.HasKey(x => x.Id);

        entity.Property(x => x.TrackingCode).HasMaxLength(32).IsRequired();
        entity.HasIndex(x => x.TrackingCode).IsUnique();

        entity.Property(x => x.FullName).HasMaxLength(150).IsRequired();
        entity.Property(x => x.Email).HasMaxLength(200).IsRequired();
        entity.Property(x => x.Phone).HasMaxLength(32).IsRequired();
        entity.Property(x => x.ProjectTitle).HasMaxLength(200).IsRequired();
        entity.Property(x => x.Category).HasMaxLength(100).IsRequired();
        entity.Property(x => x.City).HasMaxLength(80).IsRequired();
        entity.Property(x => x.Sector).HasMaxLength(120).IsRequired();
        entity.Property(x => x.SupportType).HasMaxLength(80).IsRequired();
        entity.Property(x => x.Summary).HasMaxLength(2000).IsRequired();
        entity.Property(x => x.AttachmentFileName).HasMaxLength(260);
        entity.Property(x => x.DecisionReasonCode).HasMaxLength(80);
        entity.Property(x => x.ReviewerNote).HasMaxLength(1500);
        entity.Property(x => x.ReviewedBy).HasMaxLength(150);

        entity.Property(x => x.RequestedBudget).HasPrecision(18, 2);
        entity.Property(x => x.ApprovedBudget).HasPrecision(18, 2);
        entity.Property(x => x.Status).HasConversion<string>().HasMaxLength(32);
        entity.HasIndex(x => x.Status);
    }

    public static async Task InitializeDatabaseAsync(AppDbContext db, CancellationToken cancellationToken = default)
    {
        const int maxAttempts = 15;
        for (var attempt = 1; attempt <= maxAttempts; attempt++)
        {
            try
            {
                await db.Database.EnsureCreatedAsync(cancellationToken);

                // Seed baseline records safely using an advisory lock to prevent startup races between the two APIs
                await db.Database.OpenConnectionAsync(cancellationToken);
                try
                {
                    await db.Database.ExecuteSqlRawAsync("SELECT pg_advisory_lock(782341);", cancellationToken);
                    if (!await db.Applications.AnyAsync(cancellationToken))
                    {
                        db.Applications.AddRange(
                            new ApplicationRecord
                            {
                                TrackingCode = "APP-2026-SEED01",
                                FullName = "Ayşe Demir",
                                Email = "ayse.demir@example.com",
                                Phone = "(532) 410-2030",
                                ProjectTitle = "Akıllı Enerji İzleme Platformu",
                                Category = "Yeşil Dönüşüm",
                                City = "İstanbul",
                                Sector = "Enerji & İklim",
                                Tags = [".NET 10", "Angular", "Docker", "PostgreSQL"],
                                PlannedStartAt = new DateTimeOffset(2026, 12, 10, 9, 30, 0, TimeSpan.Zero),
                                TargetEndDate = new DateOnly(2027, 6, 15),
                                RequestedBudget = 450000m,
                                PriorityLevel = 80,
                                ReadinessScore = 4,
                                SupportType = "Hibe",
                                IsUrgent = true,
                                AcceptedTerms = true,
                                Summary = "Fabrika tesislerinde anlık karbon ayak izi ve enerji tüketimi takibi yapan IoT destekli web platformu.",
                                AttachmentFileName = "enerji-teknik-ozet.pdf",
                                AttachmentSizeBytes = 245760,
                                Status = ApplicationStatus.Pending,
                                CreatedAt = DateTimeOffset.UtcNow.AddHours(-6)
                            },
                            new ApplicationRecord
                            {
                                TrackingCode = "APP-2026-SEED02",
                                FullName = "Mehmet Kaya",
                                Email = "mehmet.kaya@example.com",
                                Phone = "(505) 890-1122",
                                ProjectTitle = "KOBİ E-Fatura Otomasyon Köprüsü",
                                Category = "Dijital Altyapı",
                                City = "Ankara",
                                Sector = "Finansal Teknolojiler",
                                Tags = [".NET 10", "PostgreSQL"],
                                PlannedStartAt = new DateTimeOffset(2026, 12, 1, 14, 0, 0, TimeSpan.Zero),
                                TargetEndDate = new DateOnly(2027, 3, 30),
                                RequestedBudget = 220000m,
                                ApprovedBudget = 200000m,
                                PriorityLevel = 65,
                                ReadinessScore = 5,
                                SupportType = "Ortak Yatırım",
                                IsUrgent = false,
                                AcceptedTerms = true,
                                Summary = "Yerel muhasebe sistemlerini gerçek zamanlı bulut entegrasyonu ile modernize eden servis katmanı.",
                                Status = ApplicationStatus.Approved,
                                DecisionReasonCode = "STRATEGIC_FIT",
                                ReviewerNote = "Teknik hazırlık seviyesi yüksek, faz-1 bütçesi onaylandı.",
                                ReviewedBy = "Selin Arslan (Kurumsal Değerlendirici)",
                                NotifyApplicant = true,
                                CreatedAt = DateTimeOffset.UtcNow.AddDays(-1),
                                ReviewedAt = DateTimeOffset.UtcNow.AddHours(-3)
                            }
                        );
                        await db.SaveChangesAsync(cancellationToken);
                    }
                }
                finally
                {
                    await db.Database.ExecuteSqlRawAsync("SELECT pg_advisory_unlock(782341);", cancellationToken);
                    await db.Database.CloseConnectionAsync();
                }

                return;
            }
            catch (PostgresException ex) when (ex.SqlState is "42P07" or "23505")
            {
                // Concurrent creation by the sibling API container is harmless.
                return;
            }
            catch when (attempt < maxAttempts)
            {
                await Task.Delay(TimeSpan.FromSeconds(1.5), cancellationToken);
            }
        }
    }
}

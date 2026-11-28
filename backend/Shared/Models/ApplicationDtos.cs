namespace Shared.Models;

public record CreateApplicationRequest(
    string FullName,
    string Email,
    string Phone,
    string ProjectTitle,
    string Category,
    string City,
    string Sector,
    List<string> Tags,
    DateTimeOffset PlannedStartAt,
    DateOnly TargetEndDate,
    decimal RequestedBudget,
    int PriorityLevel,
    int ReadinessScore,
    string SupportType,
    bool IsUrgent,
    bool AcceptedTerms,
    string Summary,
    string? AttachmentFileName,
    long? AttachmentSizeBytes
);

public record ApplicationResponse(
    Guid Id,
    string TrackingCode,
    string FullName,
    string Email,
    string Phone,
    string ProjectTitle,
    string Category,
    string City,
    string Sector,
    List<string> Tags,
    DateTimeOffset PlannedStartAt,
    DateOnly TargetEndDate,
    decimal RequestedBudget,
    decimal? ApprovedBudget,
    int PriorityLevel,
    int ReadinessScore,
    string SupportType,
    bool IsUrgent,
    bool AcceptedTerms,
    string Summary,
    string? AttachmentFileName,
    long? AttachmentSizeBytes,
    ApplicationStatus Status,
    string? DecisionReasonCode,
    string? ReviewerNote,
    string? ReviewedBy,
    bool NotifyApplicant,
    DateTimeOffset CreatedAt,
    DateTimeOffset? ReviewedAt
)
{
    public static ApplicationResponse FromEntity(ApplicationRecord entity) => new(
        entity.Id,
        entity.TrackingCode,
        entity.FullName,
        entity.Email,
        entity.Phone,
        entity.ProjectTitle,
        entity.Category,
        entity.City,
        entity.Sector,
        entity.Tags,
        entity.PlannedStartAt,
        entity.TargetEndDate,
        entity.RequestedBudget,
        entity.ApprovedBudget,
        entity.PriorityLevel,
        entity.ReadinessScore,
        entity.SupportType,
        entity.IsUrgent,
        entity.AcceptedTerms,
        entity.Summary,
        entity.AttachmentFileName,
        entity.AttachmentSizeBytes,
        entity.Status,
        entity.DecisionReasonCode,
        entity.ReviewerNote,
        entity.ReviewedBy,
        entity.NotifyApplicant,
        entity.CreatedAt,
        entity.ReviewedAt
    );
}

public record PublicApplicationSummary(
    string TrackingCode,
    string ProjectTitle,
    string Category,
    string City,
    ApplicationStatus Status,
    bool IsUrgent,
    DateTimeOffset CreatedAt
);

public record ReviewDecisionRequest(
    string ReasonCode,
    string ReviewerNote,
    decimal? ApprovedBudget,
    bool NotifyApplicant
);

public record LoginRequest(string Email, string Password);

public record LoginResponse(string Token, string FullName, string Email, string Role);

public record SummaryStatsResponse(
    int Total,
    int Pending,
    int Approved,
    int Rejected,
    int UrgentCount,
    decimal TotalRequestedBudget,
    decimal TotalApprovedBudget
);

public record CatalogOption(string Label, string Value);

public record CatalogOptionsResponse(
    List<CatalogOption> Categories,
    List<CatalogOption> Cities,
    List<string> Sectors,
    List<CatalogOption> Technologies,
    List<CatalogOption> SupportTypes,
    List<CatalogOption> ApprovalReasons,
    List<CatalogOption> RejectionReasons
);

public record UploadResponse(
    string FileName,
    long SizeBytes,
    string ContentType,
    DateTimeOffset UploadedAt
);

using System.Text.Json.Serialization;

namespace Shared.Models;

[JsonConverter(typeof(JsonStringEnumConverter))]
public enum ApplicationStatus
{
    Pending = 0,
    Approved = 1,
    Rejected = 2
}

public class ApplicationRecord
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string TrackingCode { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string ProjectTitle { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public string City { get; set; } = string.Empty;
    public string Sector { get; set; } = string.Empty;
    public List<string> Tags { get; set; } = [];
    public DateTimeOffset PlannedStartAt { get; set; }
    public DateOnly TargetEndDate { get; set; }
    public decimal RequestedBudget { get; set; }
    public decimal? ApprovedBudget { get; set; }
    public int PriorityLevel { get; set; }
    public int ReadinessScore { get; set; }
    public string SupportType { get; set; } = string.Empty;
    public bool IsUrgent { get; set; }
    public bool AcceptedTerms { get; set; }
    public string Summary { get; set; } = string.Empty;
    public string? AttachmentFileName { get; set; }
    public long? AttachmentSizeBytes { get; set; }
    public ApplicationStatus Status { get; set; } = ApplicationStatus.Pending;
    public string? DecisionReasonCode { get; set; }
    public string? ReviewerNote { get; set; }
    public string? ReviewedBy { get; set; }
    public bool NotifyApplicant { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset? ReviewedAt { get; set; }
}

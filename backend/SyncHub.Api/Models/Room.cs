using System.ComponentModel.DataAnnotations;

namespace SyncHub.Api.Models;

public class Room
{
    public Guid Id { get; set; } = Guid.NewGuid();

    [Required, MaxLength(100)]
    public string Name { get; set; } = string.Empty;

    public string? Description { get; set; }

    public Guid CreatedById { get; set; }
    public User CreatedBy { get; set; } = null!;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Navigation
    public ICollection<RoomParticipant> Participants { get; set; } = new List<RoomParticipant>();
}

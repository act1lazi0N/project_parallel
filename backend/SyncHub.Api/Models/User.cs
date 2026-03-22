using System.ComponentModel.DataAnnotations;

namespace SyncHub.Api.Models;

public class User
{
    public Guid Id { get; set; } = Guid.NewGuid();

    [Required, MaxLength(50)]
    public string Username { get; set; } = string.Empty;

    [Required, MaxLength(100)]
    public string Email { get; set; } = string.Empty;

    [Required]
    public string PasswordHash { get; set; } = string.Empty;

    public string? AvatarUrl { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Navigation
    public ICollection<Room> CreatedRooms { get; set; } = new List<Room>();
    public ICollection<RoomParticipant> RoomParticipants { get; set; } = new List<RoomParticipant>();
}

namespace SyncHub.Api.DTOs;

// Auth DTOs
public record RegisterDto(string Username, string Email, string Password);
public record LoginDto(string Email, string Password);
public record AuthResponseDto(string Token, UserDto User);

// User DTOs
public record UserDto(Guid Id, string Username, string Email, string? AvatarUrl);

// Room DTOs
public record CreateRoomDto(string Name, string? Description);
public record RoomDto(Guid Id, string Name, string? Description, UserDto CreatedBy, DateTime CreatedAt, int ParticipantCount);
public record RoomDetailDto(Guid Id, string Name, string? Description, UserDto CreatedBy, DateTime CreatedAt, List<ParticipantDto> Participants);

// Participant DTOs
public record ParticipantDto(Guid UserId, string Username, string? AvatarUrl, DateTime JoinedAt);

// Message DTOs
public record SendMessageDto(string Content, string Type = "Text");
public record MessageDto(string Id, string RoomId, string SenderId, string SenderName, string Content, string Type, DateTime SentAt);

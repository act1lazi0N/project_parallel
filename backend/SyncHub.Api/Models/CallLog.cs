using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace SyncHub.Api.Models;

public class CallLog
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string? Id { get; set; }

    public string RoomId { get; set; } = string.Empty;
    public string InitiatorId { get; set; } = string.Empty;
    public List<string> Participants { get; set; } = new();
    public DateTime StartedAt { get; set; } = DateTime.UtcNow;
    public DateTime? EndedAt { get; set; }

    [BsonRepresentation(BsonType.String)]
    public CallType Type { get; set; } = CallType.Video;
}

public enum CallType
{
    Video,
    Audio,
    Screen
}

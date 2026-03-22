using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace SyncHub.Api.Models;

public class ChatMessage
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string? Id { get; set; }

    public string RoomId { get; set; } = string.Empty;
    public string SenderId { get; set; } = string.Empty;
    public string SenderName { get; set; } = string.Empty;
    public string Content { get; set; } = string.Empty;

    [BsonRepresentation(BsonType.String)]
    public MessageType Type { get; set; } = MessageType.Text;

    public DateTime SentAt { get; set; } = DateTime.UtcNow;
}

public enum MessageType
{
    Text,
    System,
    File
}

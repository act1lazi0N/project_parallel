using System.Collections.Concurrent;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using SyncHub.Api.Data;
using SyncHub.Api.Models;

namespace SyncHub.Api.Hubs;

[Authorize]
public class ChatHub : Hub
{
    private readonly MongoDbContext _mongoDb;

    // Track online users: ConnectionId -> (UserId, Username)
    private static readonly ConcurrentDictionary<string, (string UserId, string Username)> _onlineUsers = new();

    public ChatHub(MongoDbContext mongoDb)
    {
        _mongoDb = mongoDb;
    }

    public override async Task OnConnectedAsync()
    {
        var userId = Context.User?.FindFirstValue(ClaimTypes.NameIdentifier) ?? "";
        var username = Context.User?.FindFirstValue(ClaimTypes.Name) ?? "Unknown";

        _onlineUsers.TryAdd(Context.ConnectionId, (userId, username));

        await Clients.All.SendAsync("UserConnected", new
        {
            userId,
            username,
            onlineCount = _onlineUsers.Count
        });

        await base.OnConnectedAsync();
    }

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        if (_onlineUsers.TryRemove(Context.ConnectionId, out var user))
        {
            await Clients.All.SendAsync("UserDisconnected", new
            {
                user.UserId,
                user.Username,
                onlineCount = _onlineUsers.Count
            });
        }

        await base.OnDisconnectedAsync(exception);
    }

    // ===== WebSocket: Chat Messaging =====

    public async Task JoinRoom(string roomId)
    {
        await Groups.AddToGroupAsync(Context.ConnectionId, roomId);

        var username = _onlineUsers.TryGetValue(Context.ConnectionId, out var u) ? u.Username : "Unknown";

        // System message
        var systemMsg = new ChatMessage
        {
            RoomId = roomId,
            SenderId = "system",
            SenderName = "System",
            Content = $"{username} joined the room",
            Type = MessageType.System
        };
        await _mongoDb.Messages.InsertOneAsync(systemMsg);

        await Clients.Group(roomId).SendAsync("ReceiveMessage", new
        {
            id = systemMsg.Id,
            roomId = systemMsg.RoomId,
            senderId = systemMsg.SenderId,
            senderName = systemMsg.SenderName,
            content = systemMsg.Content,
            type = systemMsg.Type.ToString(),
            sentAt = systemMsg.SentAt
        });
    }

    public async Task LeaveRoom(string roomId)
    {
        await Groups.RemoveFromGroupAsync(Context.ConnectionId, roomId);

        var username = _onlineUsers.TryGetValue(Context.ConnectionId, out var u) ? u.Username : "Unknown";

        var systemMsg = new ChatMessage
        {
            RoomId = roomId,
            SenderId = "system",
            SenderName = "System",
            Content = $"{username} left the room",
            Type = MessageType.System
        };
        await _mongoDb.Messages.InsertOneAsync(systemMsg);

        await Clients.Group(roomId).SendAsync("ReceiveMessage", new
        {
            id = systemMsg.Id,
            roomId = systemMsg.RoomId,
            senderId = systemMsg.SenderId,
            senderName = systemMsg.SenderName,
            content = systemMsg.Content,
            type = systemMsg.Type.ToString(),
            sentAt = systemMsg.SentAt
        });
    }

    public async Task SendMessage(string roomId, string content)
    {
        var userId = Context.User?.FindFirstValue(ClaimTypes.NameIdentifier) ?? "";
        var username = _onlineUsers.TryGetValue(Context.ConnectionId, out var u) ? u.Username : "Unknown";

        var message = new ChatMessage
        {
            RoomId = roomId,
            SenderId = userId,
            SenderName = username,
            Content = content,
            Type = MessageType.Text
        };

        // Persist to MongoDB
        await _mongoDb.Messages.InsertOneAsync(message);

        await Clients.Group(roomId).SendAsync("ReceiveMessage", new
        {
            id = message.Id,
            roomId = message.RoomId,
            senderId = message.SenderId,
            senderName = message.SenderName,
            content = message.Content,
            type = message.Type.ToString(),
            sentAt = message.SentAt
        });
    }

    public async Task UserTyping(string roomId)
    {
        var username = _onlineUsers.TryGetValue(Context.ConnectionId, out var u) ? u.Username : "Unknown";
        await Clients.OthersInGroup(roomId).SendAsync("UserTyping", new { username, roomId });
    }

    // ===== WebRTC: Signaling =====

    public async Task SendOffer(string roomId, string targetUserId, object offer)
    {
        var userId = Context.User?.FindFirstValue(ClaimTypes.NameIdentifier) ?? "";
        var username = _onlineUsers.TryGetValue(Context.ConnectionId, out var u) ? u.Username : "Unknown";

        await Clients.Group(roomId).SendAsync("ReceiveOffer", new
        {
            fromUserId = userId,
            fromUsername = username,
            offer
        });
    }

    public async Task SendAnswer(string roomId, string targetUserId, object answer)
    {
        var userId = Context.User?.FindFirstValue(ClaimTypes.NameIdentifier) ?? "";

        await Clients.Group(roomId).SendAsync("ReceiveAnswer", new
        {
            fromUserId = userId,
            answer
        });
    }

    public async Task SendIceCandidate(string roomId, string targetUserId, object candidate)
    {
        var userId = Context.User?.FindFirstValue(ClaimTypes.NameIdentifier) ?? "";

        await Clients.Group(roomId).SendAsync("ReceiveIceCandidate", new
        {
            fromUserId = userId,
            candidate
        });
    }

    public async Task StartCall(string roomId, string callType)
    {
        var userId = Context.User?.FindFirstValue(ClaimTypes.NameIdentifier) ?? "";
        var username = _onlineUsers.TryGetValue(Context.ConnectionId, out var u) ? u.Username : "Unknown";

        // Log call to MongoDB
        var callLog = new CallLog
        {
            RoomId = roomId,
            InitiatorId = userId,
            Type = Enum.Parse<CallType>(callType, true)
        };
        await _mongoDb.CallLogs.InsertOneAsync(callLog);

        await Clients.Group(roomId).SendAsync("CallStarted", new
        {
            callId = callLog.Id,
            initiatorId = userId,
            initiatorName = username,
            callType,
            roomId
        });
    }

    public async Task EndCall(string roomId, string callId)
    {
        var userId = Context.User?.FindFirstValue(ClaimTypes.NameIdentifier) ?? "";

        await Clients.Group(roomId).SendAsync("CallEnded", new
        {
            callId,
            endedBy = userId,
            roomId
        });
    }

    // Get online users list
    public Task<List<object>> GetOnlineUsers()
    {
        var users = _onlineUsers.Values
            .Select(u => (object)new { u.UserId, u.Username })
            .ToList();
        return Task.FromResult(users);
    }
}

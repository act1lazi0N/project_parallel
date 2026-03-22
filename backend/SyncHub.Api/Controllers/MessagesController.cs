using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MongoDB.Driver;
using SyncHub.Api.Data;
using SyncHub.Api.DTOs;

namespace SyncHub.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class MessagesController : ControllerBase
{
    private readonly MongoDbContext _mongoDb;

    public MessagesController(MongoDbContext mongoDb)
    {
        _mongoDb = mongoDb;
    }

    [HttpGet("{roomId}")]
    public async Task<ActionResult<List<MessageDto>>> GetMessages(
        string roomId,
        [FromQuery] int limit = 50,
        [FromQuery] int skip = 0)
    {
        var messages = await _mongoDb.Messages
            .Find(m => m.RoomId == roomId)
            .SortByDescending(m => m.SentAt)
            .Skip(skip)
            .Limit(limit)
            .ToListAsync();

        var dtos = messages.Select(m => new MessageDto(
            m.Id!,
            m.RoomId,
            m.SenderId,
            m.SenderName,
            m.Content,
            m.Type.ToString(),
            m.SentAt)).Reverse().ToList();

        return Ok(dtos);
    }
}

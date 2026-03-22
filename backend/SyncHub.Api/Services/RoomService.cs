using Microsoft.EntityFrameworkCore;
using SyncHub.Api.Data;
using SyncHub.Api.DTOs;
using SyncHub.Api.Models;

namespace SyncHub.Api.Services;

public class RoomService
{
    private readonly AppDbContext _dbContext;

    public RoomService(AppDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<List<RoomDto>> GetAllRoomsAsync()
    {
        return await _dbContext.Rooms
            .Include(r => r.CreatedBy)
            .Include(r => r.Participants)
            .OrderByDescending(r => r.CreatedAt)
            .Select(r => new RoomDto(
                r.Id,
                r.Name,
                r.Description,
                new UserDto(r.CreatedBy.Id, r.CreatedBy.Username, r.CreatedBy.Email, r.CreatedBy.AvatarUrl),
                r.CreatedAt,
                r.Participants.Count))
            .ToListAsync();
    }

    public async Task<RoomDetailDto?> GetRoomByIdAsync(Guid roomId)
    {
        var room = await _dbContext.Rooms
            .Include(r => r.CreatedBy)
            .Include(r => r.Participants)
                .ThenInclude(p => p.User)
            .FirstOrDefaultAsync(r => r.Id == roomId);

        if (room is null) return null;

        return new RoomDetailDto(
            room.Id,
            room.Name,
            room.Description,
            new UserDto(room.CreatedBy.Id, room.CreatedBy.Username, room.CreatedBy.Email, room.CreatedBy.AvatarUrl),
            room.CreatedAt,
            room.Participants.Select(p => new ParticipantDto(
                p.UserId,
                p.User.Username,
                p.User.AvatarUrl,
                p.JoinedAt)).ToList());
    }

    public async Task<RoomDto> CreateRoomAsync(Guid userId, CreateRoomDto dto)
    {
        var user = await _dbContext.Users.FindAsync(userId)
            ?? throw new InvalidOperationException("User not found.");

        var room = new Room
        {
            Name = dto.Name,
            Description = dto.Description,
            CreatedById = userId
        };

        // Add creator as participant
        room.Participants.Add(new RoomParticipant
        {
            RoomId = room.Id,
            UserId = userId
        });

        _dbContext.Rooms.Add(room);
        await _dbContext.SaveChangesAsync();

        return new RoomDto(
            room.Id,
            room.Name,
            room.Description,
            new UserDto(user.Id, user.Username, user.Email, user.AvatarUrl),
            room.CreatedAt,
            1);
    }

    public async Task<bool> JoinRoomAsync(Guid roomId, Guid userId)
    {
        var exists = await _dbContext.RoomParticipants
            .AnyAsync(rp => rp.RoomId == roomId && rp.UserId == userId);

        if (exists) return false;

        _dbContext.RoomParticipants.Add(new RoomParticipant
        {
            RoomId = roomId,
            UserId = userId
        });

        await _dbContext.SaveChangesAsync();
        return true;
    }

    public async Task LeaveRoomAsync(Guid roomId, Guid userId)
    {
        var participant = await _dbContext.RoomParticipants
            .FirstOrDefaultAsync(rp => rp.RoomId == roomId && rp.UserId == userId);

        if (participant is not null)
        {
            _dbContext.RoomParticipants.Remove(participant);
            await _dbContext.SaveChangesAsync();
        }
    }
}

using Microsoft.EntityFrameworkCore;
using SyncHub.Api.Models;

namespace SyncHub.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<User> Users => Set<User>();
    public DbSet<Room> Rooms => Set<Room>();
    public DbSet<RoomParticipant> RoomParticipants => Set<RoomParticipant>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<User>(entity =>
        {
            entity.HasIndex(u => u.Username).IsUnique();
            entity.HasIndex(u => u.Email).IsUnique();
        });

        modelBuilder.Entity<Room>(entity =>
        {
            entity.HasOne(r => r.CreatedBy)
                  .WithMany(u => u.CreatedRooms)
                  .HasForeignKey(r => r.CreatedById)
                  .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<RoomParticipant>(entity =>
        {
            entity.HasOne(rp => rp.Room)
                  .WithMany(r => r.Participants)
                  .HasForeignKey(rp => rp.RoomId)
                  .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(rp => rp.User)
                  .WithMany(u => u.RoomParticipants)
                  .HasForeignKey(rp => rp.UserId)
                  .OnDelete(DeleteBehavior.Cascade);

            entity.HasIndex(rp => new { rp.RoomId, rp.UserId }).IsUnique();
        });
    }
}

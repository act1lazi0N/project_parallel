using MongoDB.Driver;
using SyncHub.Api.Models;

namespace SyncHub.Api.Data;

public class MongoDbContext
{
    private readonly IMongoDatabase _database;

    public MongoDbContext(IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("MongoDb")
            ?? "mongodb://localhost:27017";
        var databaseName = configuration["MongoDb:DatabaseName"] ?? "synchub";

        var client = new MongoClient(connectionString);
        _database = client.GetDatabase(databaseName);

        // Create indexes
        CreateIndexes();
    }

    public IMongoCollection<ChatMessage> Messages =>
        _database.GetCollection<ChatMessage>("messages");

    public IMongoCollection<CallLog> CallLogs =>
        _database.GetCollection<CallLog>("callLogs");

    private void CreateIndexes()
    {
        // Index messages by roomId + sentAt for efficient room message queries
        var messageIndexBuilder = Builders<ChatMessage>.IndexKeys;
        var messageIndex = messageIndexBuilder
            .Ascending(m => m.RoomId)
            .Descending(m => m.SentAt);
        Messages.Indexes.CreateOne(new CreateIndexModel<ChatMessage>(messageIndex));

        // Index call logs by roomId
        var callLogIndexBuilder = Builders<CallLog>.IndexKeys;
        var callLogIndex = callLogIndexBuilder.Ascending(c => c.RoomId);
        CallLogs.Indexes.CreateOne(new CreateIndexModel<CallLog>(callLogIndex));
    }
}

# ===== Build Stage =====
FROM mcr.microsoft.com/dotnet/sdk:9.0 AS build
WORKDIR /src

# Copy project file and restore dependencies
COPY SyncHub.Api/SyncHub.Api.csproj SyncHub.Api/
RUN dotnet restore SyncHub.Api/SyncHub.Api.csproj

# Copy everything and build
COPY . .
RUN dotnet publish SyncHub.Api/SyncHub.Api.csproj -c Release -o /app/publish

# ===== Runtime Stage =====
FROM mcr.microsoft.com/dotnet/aspnet:9.0 AS runtime
WORKDIR /app

COPY --from=build /app/publish .

EXPOSE 8080

ENTRYPOINT ["dotnet", "SyncHub.Api.dll"]

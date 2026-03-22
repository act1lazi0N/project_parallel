<p align="center">
  <img src="https://img.shields.io/badge/.NET-9.0-512BD4?style=for-the-badge&logo=dotnet" alt=".NET 9" />
  <img src="https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=nextdotjs" alt="Next.js" />
  <img src="https://img.shields.io/badge/PostgreSQL-16-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/MongoDB-7-47A248?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB" />
  <img src="https://img.shields.io/badge/SignalR-WebSocket-512BD4?style=for-the-badge" alt="SignalR" />
  <img src="https://img.shields.io/badge/WebRTC-P2P-333333?style=for-the-badge&logo=webrtc" alt="WebRTC" />
</p>

# 🔗 Parallel

**Real-time collaboration & video chat platform** built with WebSocket (SignalR) and WebRTC.

> Chat in real-time, make peer-to-peer video/audio calls, and share your screen — all in one place.

---

## ✨ Features

| Feature | Technology | Description |
|---------|-----------|-------------|
| 💬 **Real-time Chat** | SignalR (WebSocket) | Instant messaging with typing indicators and presence |
| 📹 **Video & Audio Calls** | WebRTC (P2P) | Peer-to-peer video/audio calls with no relay server |
| 🖥️ **Screen Sharing** | WebRTC | Share your screen during calls |
| 🔐 **Authentication** | JWT + BCrypt | Secure user registration & login |
| 🏠 **Room System** | REST API | Create, join, and manage collaboration rooms |
| 🔔 **Live Notifications** | SignalR | Real-time notifications for messages and calls |

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│                   Next.js Frontend                       │
│  ┌──────────┐  ┌───────────────┐  ┌──────────────────┐  │
│  │ React UI │  │ SignalR Client│  │  WebRTC Client   │  │
│  │ shadcn/ui│  │  (WebSocket)  │  │   (P2P Media)    │  │
│  └──────────┘  └───────┬───────┘  └────────┬─────────┘  │
└─────────────────────────┼──────────────────┼─────────────┘
                          │ WebSocket        │ Signaling
┌─────────────────────────┼──────────────────┼─────────────┐
│                  .NET 9 Backend             │             │
│  ┌──────────┐  ┌───────┴───────┐  ┌───────┴──────────┐  │
│  │ REST API │  │  SignalR Hub  │  │  WebRTC Signaling│  │
│  │Controllers│  │  (ChatHub)   │  │   (via SignalR)  │  │
│  └─────┬────┘  └───────┬───────┘  └──────────────────┘  │
│        │               │         ┌────────────────────┐  │
│        │               │         │ JWT Authentication │  │
│        │               │         └────────────────────┘  │
└────────┼───────────────┼─────────────────────────────────┘
         │               │
    ┌────┴────┐    ┌─────┴─────┐
    │PostgreSQL│    │  MongoDB  │
    │ Users,   │    │ Messages, │
    │ Rooms    │    │ CallLogs  │
    └─────────┘    └───────────┘
```

---

## 📁 Project Structure

```
project_parallel/
├── backend/                        # .NET 9 Web API
│   ├── SyncHub.Api/
│   │   ├── Controllers/            # REST API endpoints
│   │   │   ├── AuthController.cs   # Register & Login
│   │   │   ├── RoomsController.cs  # CRUD rooms
│   │   │   └── MessagesController.cs
│   │   ├── Hubs/
│   │   │   └── ChatHub.cs          # SignalR Hub (Chat + WebRTC Signaling)
│   │   ├── Models/                 # EF Core & MongoDB models
│   │   ├── Data/                   # Database contexts
│   │   ├── Services/               # Business logic (Auth, Room)
│   │   ├── DTOs/                   # Data transfer objects
│   │   ├── Program.cs              # App configuration
│   │   └── appsettings.json
│   └── Dockerfile
│
├── frontend/                       # Next.js 16 (App Router)
│   ├── src/
│   │   ├── app/                    # Pages
│   │   │   ├── page.tsx            # Landing (Login/Register)
│   │   │   ├── dashboard/page.tsx  # Room list dashboard
│   │   │   └── room/[id]/page.tsx  # Chat + Video room
│   │   ├── components/             # UI components
│   │   │   ├── ChatPanel.tsx       # Real-time chat panel
│   │   │   ├── VideoCall.tsx       # WebRTC video call controls
│   │   │   ├── RoomList.tsx        # Room cards with create dialog
│   │   │   ├── Navbar.tsx          # Navigation bar
│   │   │   ├── MessageBubble.tsx   # Chat message component
│   │   │   ├── ParticipantVideo.tsx
│   │   │   └── ui/                 # shadcn/ui components
│   │   ├── hooks/
│   │   │   ├── useSignalR.ts       # WebSocket connection hook
│   │   │   └── useWebRTC.ts        # WebRTC peer connection hook
│   │   ├── lib/                    # Utilities (API client, auth helpers)
│   │   └── types/                  # TypeScript interfaces
│   └── Dockerfile
│
└── docker-compose.yml              # Full-stack orchestration
```

---

## 🚀 Getting Started

### Prerequisites

- [.NET 9 SDK](https://dotnet.microsoft.com/download/dotnet/9.0)
- [Node.js 20+](https://nodejs.org/)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (for databases)

### 1. Start Databases

```bash
docker compose up -d postgres mongo
```

This starts:
- **PostgreSQL** on `localhost:5432` (auto-creates tables on first run)
- **MongoDB** on `localhost:27017` (auto-creates collections on first write)

### 2. Run Backend

```bash
cd backend
dotnet run --project SyncHub.Api
```

Backend starts on `http://localhost:5000` with Swagger UI at `/swagger`.

### 3. Run Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend starts on `http://localhost:3000`.

### Docker (Full Stack)

Or run everything with Docker:

```bash
docker compose up --build
```

This starts all services: PostgreSQL, MongoDB, .NET Backend, and Next.js Frontend.

---

## 🔧 Configuration

### Backend (`backend/SyncHub.Api/appsettings.json`)

| Setting | Default | Description |
|---------|---------|-------------|
| `ConnectionStrings:PostgreSql` | `localhost:5432` | PostgreSQL connection |
| `ConnectionStrings:MongoDb` | `localhost:27017` | MongoDB connection |
| `Jwt:Key` | `ParallelSuperSecret...` | JWT signing key |
| `Jwt:Issuer` | `Parallel` | JWT issuer |
| `Jwt:Audience` | `ParallelApp` | JWT audience |

### Frontend (`.env.local`)

| Variable | Default | Description |
|----------|---------|-------------|
| `NEXT_PUBLIC_API_URL` | `http://localhost:5000` | Backend API URL |

---

## 🔌 API Reference

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/auth/register` | Register a new user |
| `POST` | `/api/auth/login` | Login & receive JWT |

### Rooms

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/rooms` | List all rooms |
| `POST` | `/api/rooms` | Create a room |
| `GET` | `/api/rooms/{id}` | Get room details |
| `POST` | `/api/rooms/{id}/join` | Join a room |
| `POST` | `/api/rooms/{id}/leave` | Leave a room |

### Messages

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/messages/{roomId}` | Get message history |

### SignalR Hub (`/hubs/chat`)

| Event | Direction | Description |
|-------|-----------|-------------|
| `JoinRoom` | Client → Server | Join a chat room |
| `LeaveRoom` | Client → Server | Leave a chat room |
| `SendMessage` | Client → Server | Send a message |
| `ReceiveMessage` | Server → Client | Receive a message |
| `UserTyping` | Bidirectional | Typing indicator |
| `SendOffer` | Client → Server | WebRTC SDP offer |
| `SendAnswer` | Client → Server | WebRTC SDP answer |
| `SendIceCandidate` | Client → Server | WebRTC ICE candidate |
| `StartCall` | Client → Server | Initiate a call |
| `EndCall` | Client → Server | End a call |

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | Next.js 16, React 19, TypeScript, Tailwind CSS, shadcn/ui |
| **Backend** | .NET 9, ASP.NET Core, SignalR, Entity Framework Core |
| **Auth** | JWT (Bearer), BCrypt password hashing |
| **Database** | PostgreSQL 16 (relational), MongoDB 7 (documents) |
| **Real-time** | SignalR (WebSocket), WebRTC (peer-to-peer) |
| **DevOps** | Docker, Docker Compose |

---

## 📄 License

This project is for educational purposes.

import { AuthResponse, Room, RoomDetail, ChatMessage, User } from "@/types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

async function fetchApi<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("token") : null;

  const headers: HeadersInit = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: "Request failed" }));
    throw new Error(err.message || `HTTP ${res.status}`);
  }

  return res.json();
}

// ===== Auth =====
export const authApi = {
  register: (username: string, email: string, password: string) =>
    fetchApi<AuthResponse>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ username, email, password }),
    }),

  login: (email: string, password: string) =>
    fetchApi<AuthResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  me: () => fetchApi<User>("/api/auth/me"),
};

// ===== Rooms =====
export const roomsApi = {
  list: () => fetchApi<Room[]>("/api/rooms"),

  get: (id: string) => fetchApi<RoomDetail>(`/api/rooms/${id}`),

  create: (name: string, description?: string) =>
    fetchApi<Room>("/api/rooms", {
      method: "POST",
      body: JSON.stringify({ name, description }),
    }),

  join: (id: string) =>
    fetchApi<{ message: string }>(`/api/rooms/${id}/join`, {
      method: "POST",
    }),

  leave: (id: string) =>
    fetchApi<{ message: string }>(`/api/rooms/${id}/leave`, {
      method: "POST",
    }),
};

// ===== Messages =====
export const messagesApi = {
  getHistory: (roomId: string, limit = 50, skip = 0) =>
    fetchApi<ChatMessage[]>(
      `/api/messages/${roomId}?limit=${limit}&skip=${skip}`
    ),
};

// ===== User Types =====
export interface User {
  id: string;
  username: string;
  email: string;
  avatarUrl?: string | null;
}

export interface AuthResponse {
  token: string;
  user: User;
}

// ===== Room Types =====
export interface Room {
  id: string;
  name: string;
  description?: string | null;
  createdBy: User;
  createdAt: string;
  participantCount: number;
}

export interface RoomDetail {
  id: string;
  name: string;
  description?: string | null;
  createdBy: User;
  createdAt: string;
  participants: Participant[];
}

export interface Participant {
  userId: string;
  username: string;
  avatarUrl?: string | null;
  joinedAt: string;
}

// ===== Message Types =====
export interface ChatMessage {
  id: string;
  roomId: string;
  senderId: string;
  senderName: string;
  content: string;
  type: "Text" | "System" | "File";
  sentAt: string;
}

// ===== Call Types =====
export interface CallLog {
  id: string;
  roomId: string;
  initiatorId: string;
  participants: string[];
  startedAt: string;
  endedAt?: string;
  type: "Video" | "Audio" | "Screen";
}

// ===== WebRTC Signaling Types =====
export interface WebRTCOffer {
  fromUserId: string;
  fromUsername: string;
  offer: RTCSessionDescriptionInit;
}

export interface WebRTCAnswer {
  fromUserId: string;
  answer: RTCSessionDescriptionInit;
}

export interface WebRTCIceCandidate {
  fromUserId: string;
  candidate: RTCIceCandidateInit;
}

export interface CallStartedEvent {
  callId: string;
  initiatorId: string;
  initiatorName: string;
  callType: string;
  roomId: string;
}

export interface CallEndedEvent {
  callId: string;
  endedBy: string;
  roomId: string;
}

// ===== Online User Types =====
export interface OnlineUserEvent {
  userId: string;
  username: string;
  onlineCount: number;
}

export interface TypingEvent {
  username: string;
  roomId: string;
}

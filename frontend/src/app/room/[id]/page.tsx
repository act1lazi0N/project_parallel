"use client";

import { useEffect, useState, useCallback, use } from "react";
import { useRouter } from "next/navigation";
import { isAuthenticated, getUser } from "@/lib/auth";
import { messagesApi, roomsApi } from "@/lib/api";
import { useSignalR } from "@/hooks/useSignalR";
import { useWebRTC } from "@/hooks/useWebRTC";
import type { ChatMessage, RoomDetail, TypingEvent } from "@/types";
import Navbar from "@/components/Navbar";
import ChatPanel from "@/components/ChatPanel";
import VideoCall from "@/components/VideoCall";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";

interface RoomPageProps {
  params: Promise<{ id: string }>;
}

export default function RoomPage({ params }: RoomPageProps) {
  const { id: roomId } = use(params);
  const router = useRouter();
  const user = getUser();

  const [room, setRoom] = useState<RoomDetail | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [typingUser, setTypingUser] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // ===== SignalR (WebSocket) =====
  const signalR = useSignalR({
    onMessage: useCallback((msg: ChatMessage) => {
      setMessages((prev) => [...prev, msg]);
    }, []),
    onUserTyping: useCallback(
      (event: TypingEvent) => {
        if (event.roomId === roomId) {
          setTypingUser(event.username);
          setTimeout(() => setTypingUser(null), 3000);
        }
      },
      [roomId]
    ),
    onReceiveOffer: undefined, // Set below after webRTC hook
    onReceiveAnswer: undefined,
    onReceiveIceCandidate: undefined,
  });

  // ===== WebRTC =====
  const webRTC = useWebRTC({
    roomId,
    userId: user?.id ?? "",
    sendOffer: signalR.sendOffer,
    sendAnswer: signalR.sendAnswer,
    sendIceCandidate: signalR.sendIceCandidate,
  });

  // Load room data and join SignalR group
  useEffect(() => {
    if (!isAuthenticated()) {
      router.push("/");
      return;
    }

    const init = async () => {
      try {
        const [roomData, messageHistory] = await Promise.all([
          roomsApi.get(roomId),
          messagesApi.getHistory(roomId),
        ]);
        setRoom(roomData);
        setMessages(messageHistory);
      } catch (err) {
        console.error("Failed to load room:", err);
      } finally {
        setLoading(false);
      }
    };

    init();
  }, [roomId, router]);

  // Join/Leave SignalR room group
  useEffect(() => {
    if (signalR.isConnected) {
      signalR.joinRoom(roomId);
      return () => {
        signalR.leaveRoom(roomId);
      };
    }
  }, [signalR.isConnected, roomId, signalR.joinRoom, signalR.leaveRoom]);

  const handleSendMessage = useCallback(
    (content: string) => {
      signalR.sendMessage(roomId, content);
    },
    [signalR.sendMessage, roomId]
  );

  const handleTyping = useCallback(() => {
    signalR.sendTyping(roomId);
  }, [signalR.sendTyping, roomId]);

  const handleStartCall = useCallback(
    async (video: boolean) => {
      await signalR.startCall(roomId, video ? "Video" : "Audio");
      await webRTC.startCall(video);
    },
    [signalR.startCall, webRTC.startCall, roomId]
  );

  const handleHangUp = useCallback(() => {
    webRTC.hangUp();
  }, [webRTC.hangUp]);

  const handleLeaveRoom = useCallback(async () => {
    try {
      await roomsApi.leave(roomId);
      router.push("/dashboard");
    } catch (err) {
      console.error("Failed to leave room:", err);
    }
  }, [roomId, router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <svg
            className="w-8 h-8 animate-spin text-violet-500"
            viewBox="0 0 24 24"
          >
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <span className="text-sm text-zinc-400">Loading room...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col">
      <Navbar isConnected={signalR.isConnected} />

      {/* Room Header */}
      <div className="border-b border-white/5 bg-black/20 px-4 sm:px-6 lg:px-8 py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => router.push("/dashboard")}
              className="text-zinc-400 hover:text-white hover:bg-white/5"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18"
                />
              </svg>
            </Button>
            <div>
              <h2 className="text-lg font-semibold text-white">{room?.name}</h2>
              {room?.description && (
                <p className="text-xs text-zinc-400">{room.description}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge
              variant="outline"
              className="border-white/10 text-zinc-400 text-xs"
            >
              {room?.participants.length || 0} participants
            </Badge>
            <Button
              variant="outline"
              size="sm"
              onClick={handleLeaveRoom}
              className="border-red-500/30 text-red-400 hover:bg-red-500/10 hover:text-red-300"
            >
              Leave Room
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 h-[calc(100vh-200px)]">
          {/* Participants Sidebar */}
          <div className="hidden lg:block lg:col-span-2">
            <div className="bg-zinc-950/50 rounded-2xl border border-white/5 p-3 h-full">
              <h4 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-3">
                Participants
              </h4>
              <ScrollArea className="h-[calc(100%-30px)]">
                <div className="space-y-2">
                  {room?.participants.map((p) => (
                    <div
                      key={p.userId}
                      className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-white/5 transition-colors"
                    >
                      <div className="relative">
                        <Avatar className="h-7 w-7">
                          <AvatarFallback className="bg-gradient-to-br from-violet-600 to-indigo-600 text-white text-[10px] font-semibold">
                            {p.username.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <span className="absolute bottom-0 right-0 w-2 h-2 bg-emerald-400 rounded-full ring-2 ring-zinc-950" />
                      </div>
                      <span className="text-xs text-zinc-300 truncate">
                        {p.username}
                        {p.userId === user?.id && (
                          <span className="text-zinc-500 ml-1">(you)</span>
                        )}
                      </span>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>
          </div>

          {/* Chat Panel */}
          <div className="lg:col-span-5 h-full">
            <ChatPanel
              messages={messages}
              currentUserId={user?.id ?? ""}
              onSendMessage={handleSendMessage}
              onTyping={handleTyping}
              typingUser={typingUser}
            />
          </div>

          {/* Video Call Panel */}
          <div className="lg:col-span-5 h-full">
            <VideoCall
              localStream={webRTC.localStream}
              remoteStream={webRTC.remoteStream}
              isInCall={webRTC.isInCall}
              isMuted={webRTC.isMuted}
              isCameraOff={webRTC.isCameraOff}
              isScreenSharing={webRTC.isScreenSharing}
              onStartCall={handleStartCall}
              onHangUp={handleHangUp}
              onToggleMute={webRTC.toggleMute}
              onToggleCamera={webRTC.toggleCamera}
              onToggleScreenShare={webRTC.toggleScreenShare}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

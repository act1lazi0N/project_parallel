"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { isAuthenticated, getUser } from "@/lib/auth";
import { roomsApi } from "@/lib/api";
import { useSignalR } from "@/hooks/useSignalR";
import type { Room } from "@/types";
import Navbar from "@/components/Navbar";
import RoomList from "@/components/RoomList";

export default function DashboardPage() {
  const router = useRouter();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);

  const user = getUser();

  const { isConnected } = useSignalR();

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push("/");
      return;
    }
    loadRooms();
  }, [router]);

  const loadRooms = async () => {
    try {
      const data = await roomsApi.list();
      setRooms(data);
    } catch (err) {
      console.error("Failed to load rooms:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateRoom = useCallback(
    async (name: string, description?: string) => {
      try {
        const room = await roomsApi.create(name, description);
        setRooms((prev) => [room, ...prev]);
      } catch (err) {
        console.error("Failed to create room:", err);
      }
    },
    []
  );

  const handleJoinRoom = useCallback(
    async (roomId: string) => {
      try {
        await roomsApi.join(roomId);
        router.push(`/room/${roomId}`);
      } catch (err) {
        console.error("Failed to join room:", err);
      }
    },
    [router]
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <svg className="w-8 h-8 animate-spin text-violet-500" viewBox="0 0 24 24">
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
              fill="none"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
            />
          </svg>
          <span className="text-sm text-zinc-400">Loading...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950">
      <Navbar isConnected={isConnected} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <RoomList
          rooms={rooms}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
        />
      </main>
    </div>
  );
}

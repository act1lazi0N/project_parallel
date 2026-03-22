"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import {
  HubConnection,
  HubConnectionBuilder,
  LogLevel,
  HubConnectionState,
} from "@microsoft/signalr";
import { getToken } from "@/lib/auth";
import type {
  ChatMessage,
  OnlineUserEvent,
  TypingEvent,
  WebRTCOffer,
  WebRTCAnswer,
  WebRTCIceCandidate,
  CallStartedEvent,
  CallEndedEvent,
} from "@/types";

const HUB_URL = process.env.NEXT_PUBLIC_API_URL
  ? `${process.env.NEXT_PUBLIC_API_URL}/hubs/chat`
  : "http://localhost:5000/hubs/chat";

interface UseSignalROptions {
  onMessage?: (message: ChatMessage) => void;
  onUserConnected?: (event: OnlineUserEvent) => void;
  onUserDisconnected?: (event: OnlineUserEvent) => void;
  onUserTyping?: (event: TypingEvent) => void;
  // WebRTC signaling callbacks
  onReceiveOffer?: (data: WebRTCOffer) => void;
  onReceiveAnswer?: (data: WebRTCAnswer) => void;
  onReceiveIceCandidate?: (data: WebRTCIceCandidate) => void;
  onCallStarted?: (data: CallStartedEvent) => void;
  onCallEnded?: (data: CallEndedEvent) => void;
}

export function useSignalR(options: UseSignalROptions = {}) {
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const connectionRef = useRef<HubConnection | null>(null);
  const optionsRef = useRef(options);
  optionsRef.current = options;

  useEffect(() => {
    const token = getToken();
    if (!token) return;

    const connection = new HubConnectionBuilder()
      .withUrl(HUB_URL, {
        accessTokenFactory: () => token,
      })
      .withAutomaticReconnect([0, 2000, 5000, 10000, 30000])
      .configureLogging(LogLevel.Information)
      .build();

    // Register event handlers
    connection.on("ReceiveMessage", (message: ChatMessage) => {
      optionsRef.current.onMessage?.(message);
    });

    connection.on("UserConnected", (event: OnlineUserEvent) => {
      optionsRef.current.onUserConnected?.(event);
    });

    connection.on("UserDisconnected", (event: OnlineUserEvent) => {
      optionsRef.current.onUserDisconnected?.(event);
    });

    connection.on("UserTyping", (event: TypingEvent) => {
      optionsRef.current.onUserTyping?.(event);
    });

    // WebRTC signaling events
    connection.on("ReceiveOffer", (data: WebRTCOffer) => {
      optionsRef.current.onReceiveOffer?.(data);
    });

    connection.on("ReceiveAnswer", (data: WebRTCAnswer) => {
      optionsRef.current.onReceiveAnswer?.(data);
    });

    connection.on("ReceiveIceCandidate", (data: WebRTCIceCandidate) => {
      optionsRef.current.onReceiveIceCandidate?.(data);
    });

    connection.on("CallStarted", (data: CallStartedEvent) => {
      optionsRef.current.onCallStarted?.(data);
    });

    connection.on("CallEnded", (data: CallEndedEvent) => {
      optionsRef.current.onCallEnded?.(data);
    });

    connection.onreconnecting(() => {
      setIsConnected(false);
      setConnectionError("Reconnecting...");
    });

    connection.onreconnected(() => {
      setIsConnected(true);
      setConnectionError(null);
    });

    connection.onclose(() => {
      setIsConnected(false);
    });

    // Start connection
    connection
      .start()
      .then(() => {
        setIsConnected(true);
        setConnectionError(null);
        connectionRef.current = connection;
      })
      .catch((err) => {
        setConnectionError(err.message);
      });

    connectionRef.current = connection;

    return () => {
      connection.stop();
    };
  }, []);

  // ===== Chat Methods =====
  const joinRoom = useCallback(async (roomId: string) => {
    if (connectionRef.current?.state === HubConnectionState.Connected) {
      await connectionRef.current.invoke("JoinRoom", roomId);
    }
  }, []);

  const leaveRoom = useCallback(async (roomId: string) => {
    if (connectionRef.current?.state === HubConnectionState.Connected) {
      await connectionRef.current.invoke("LeaveRoom", roomId);
    }
  }, []);

  const sendMessage = useCallback(
    async (roomId: string, content: string) => {
      if (connectionRef.current?.state === HubConnectionState.Connected) {
        await connectionRef.current.invoke("SendMessage", roomId, content);
      }
    },
    []
  );

  const sendTyping = useCallback(async (roomId: string) => {
    if (connectionRef.current?.state === HubConnectionState.Connected) {
      await connectionRef.current.invoke("UserTyping", roomId);
    }
  }, []);

  // ===== WebRTC Signaling Methods =====
  const sendOffer = useCallback(
    async (
      roomId: string,
      targetUserId: string,
      offer: RTCSessionDescriptionInit
    ) => {
      if (connectionRef.current?.state === HubConnectionState.Connected) {
        await connectionRef.current.invoke(
          "SendOffer",
          roomId,
          targetUserId,
          offer
        );
      }
    },
    []
  );

  const sendAnswer = useCallback(
    async (
      roomId: string,
      targetUserId: string,
      answer: RTCSessionDescriptionInit
    ) => {
      if (connectionRef.current?.state === HubConnectionState.Connected) {
        await connectionRef.current.invoke(
          "SendAnswer",
          roomId,
          targetUserId,
          answer
        );
      }
    },
    []
  );

  const sendIceCandidate = useCallback(
    async (
      roomId: string,
      targetUserId: string,
      candidate: RTCIceCandidateInit
    ) => {
      if (connectionRef.current?.state === HubConnectionState.Connected) {
        await connectionRef.current.invoke(
          "SendIceCandidate",
          roomId,
          targetUserId,
          candidate
        );
      }
    },
    []
  );

  const startCall = useCallback(
    async (roomId: string, callType: string) => {
      if (connectionRef.current?.state === HubConnectionState.Connected) {
        await connectionRef.current.invoke("StartCall", roomId, callType);
      }
    },
    []
  );

  const endCall = useCallback(
    async (roomId: string, callId: string) => {
      if (connectionRef.current?.state === HubConnectionState.Connected) {
        await connectionRef.current.invoke("EndCall", roomId, callId);
      }
    },
    []
  );

  return {
    isConnected,
    connectionError,
    // Chat methods
    joinRoom,
    leaveRoom,
    sendMessage,
    sendTyping,
    // WebRTC signaling methods
    sendOffer,
    sendAnswer,
    sendIceCandidate,
    startCall,
    endCall,
  };
}

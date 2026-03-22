"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { WebRTCOffer, WebRTCAnswer, WebRTCIceCandidate } from "@/types";

const ICE_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ],
};

interface UseWebRTCOptions {
  roomId: string;
  userId: string;
  // SignalR signaling methods
  sendOffer: (
    roomId: string,
    targetUserId: string,
    offer: RTCSessionDescriptionInit
  ) => Promise<void>;
  sendAnswer: (
    roomId: string,
    targetUserId: string,
    answer: RTCSessionDescriptionInit
  ) => Promise<void>;
  sendIceCandidate: (
    roomId: string,
    targetUserId: string,
    candidate: RTCIceCandidateInit
  ) => Promise<void>;
}

export function useWebRTC(options: UseWebRTCOptions) {
  const { roomId, userId, sendOffer, sendAnswer, sendIceCandidate } = options;

  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [isInCall, setIsInCall] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);

  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);

  // Cleanup
  useEffect(() => {
    return () => {
      hangUp();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const createPeerConnection = useCallback(() => {
    const pc = new RTCPeerConnection(ICE_CONFIG);

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        sendIceCandidate(roomId, "all", event.candidate.toJSON());
      }
    };

    pc.ontrack = (event) => {
      const stream = event.streams[0];
      setRemoteStream(stream);
    };

    pc.onconnectionstatechange = () => {
      if (
        pc.connectionState === "disconnected" ||
        pc.connectionState === "failed"
      ) {
        hangUp();
      }
    };

    peerConnectionRef.current = pc;
    return pc;
  }, [roomId, sendIceCandidate]);

  const startLocalStream = useCallback(
    async (video = true, audio = true): Promise<MediaStream> => {
      const stream = await navigator.mediaDevices.getUserMedia({
        video,
        audio,
      });
      setLocalStream(stream);
      localStreamRef.current = stream;
      return stream;
    },
    []
  );

  // Start a call (create offer)
  const startCall = useCallback(
    async (video = true) => {
      try {
        const stream = await startLocalStream(video, true);
        const pc = createPeerConnection();

        stream.getTracks().forEach((track) => {
          pc.addTrack(track, stream);
        });

        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);

        await sendOffer(roomId, "all", offer);
        setIsInCall(true);
      } catch (err) {
        console.error("Failed to start call:", err);
      }
    },
    [createPeerConnection, startLocalStream, sendOffer, roomId]
  );

  // Handle incoming offer
  const handleOffer = useCallback(
    async (data: WebRTCOffer) => {
      if (data.fromUserId === userId) return;

      try {
        const stream = await startLocalStream(true, true);
        const pc = createPeerConnection();

        stream.getTracks().forEach((track) => {
          pc.addTrack(track, stream);
        });

        await pc.setRemoteDescription(new RTCSessionDescription(data.offer));

        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);

        await sendAnswer(roomId, data.fromUserId, answer);
        setIsInCall(true);
      } catch (err) {
        console.error("Failed to handle offer:", err);
      }
    },
    [userId, createPeerConnection, startLocalStream, sendAnswer, roomId]
  );

  // Handle incoming answer
  const handleAnswer = useCallback(
    async (data: WebRTCAnswer) => {
      if (data.fromUserId === userId) return;

      try {
        if (peerConnectionRef.current) {
          await peerConnectionRef.current.setRemoteDescription(
            new RTCSessionDescription(data.answer)
          );
        }
      } catch (err) {
        console.error("Failed to handle answer:", err);
      }
    },
    [userId]
  );

  // Handle incoming ICE candidate
  const handleIceCandidate = useCallback(
    async (data: WebRTCIceCandidate) => {
      if (data.fromUserId === userId) return;

      try {
        if (peerConnectionRef.current) {
          await peerConnectionRef.current.addIceCandidate(
            new RTCIceCandidate(data.candidate)
          );
        }
      } catch (err) {
        console.error("Failed to handle ICE candidate:", err);
      }
    },
    [userId]
  );

  // Toggle mute
  const toggleMute = useCallback(() => {
    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach((track) => {
        track.enabled = !track.enabled;
      });
      setIsMuted((prev) => !prev);
    }
  }, []);

  // Toggle camera
  const toggleCamera = useCallback(() => {
    if (localStreamRef.current) {
      localStreamRef.current.getVideoTracks().forEach((track) => {
        track.enabled = !track.enabled;
      });
      setIsCameraOff((prev) => !prev);
    }
  }, []);

  // Toggle screen sharing
  const toggleScreenShare = useCallback(async () => {
    if (isScreenSharing) {
      // Stop screen sharing, restore camera
      if (screenStreamRef.current) {
        screenStreamRef.current.getTracks().forEach((t) => t.stop());
        screenStreamRef.current = null;
      }

      if (peerConnectionRef.current && localStreamRef.current) {
        const videoTrack = localStreamRef.current.getVideoTracks()[0];
        if (videoTrack) {
          const sender = peerConnectionRef.current
            .getSenders()
            .find((s) => s.track?.kind === "video");
          sender?.replaceTrack(videoTrack);
        }
      }

      setIsScreenSharing(false);
    } else {
      try {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
        });
        screenStreamRef.current = screenStream;

        const screenTrack = screenStream.getVideoTracks()[0];

        if (peerConnectionRef.current) {
          const sender = peerConnectionRef.current
            .getSenders()
            .find((s) => s.track?.kind === "video");
          sender?.replaceTrack(screenTrack);
        }

        screenTrack.onended = () => {
          toggleScreenShare();
        };

        setIsScreenSharing(true);
      } catch (err) {
        console.error("Screen sharing failed:", err);
      }
    }
  }, [isScreenSharing]);

  // Hang up
  const hangUp = useCallback(() => {
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }

    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((track) => track.stop());
      screenStreamRef.current = null;
    }

    setLocalStream(null);
    setRemoteStream(null);
    setIsInCall(false);
    setIsMuted(false);
    setIsCameraOff(false);
    setIsScreenSharing(false);
  }, []);

  return {
    localStream,
    remoteStream,
    isInCall,
    isMuted,
    isCameraOff,
    isScreenSharing,
    startCall,
    handleOffer,
    handleAnswer,
    handleIceCandidate,
    toggleMute,
    toggleCamera,
    toggleScreenShare,
    hangUp,
  };
}

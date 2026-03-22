"use client";

import { useEffect, useRef } from "react";

interface ParticipantVideoProps {
  stream: MediaStream | null;
  label: string;
  isMuted?: boolean;
  isLocal?: boolean;
}

export default function ParticipantVideo({
  stream,
  label,
  isMuted = false,
  isLocal = false,
}: ParticipantVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  return (
    <div className="relative rounded-2xl overflow-hidden bg-zinc-900 border border-white/5 aspect-video group">
      {stream ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={isLocal || isMuted}
          className={`w-full h-full object-cover ${isLocal ? "scale-x-[-1]" : ""}`}
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-zinc-900 to-zinc-800">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-violet-500/30 to-cyan-500/30 flex items-center justify-center">
            <span className="text-2xl font-bold text-white/60">
              {label.charAt(0).toUpperCase()}
            </span>
          </div>
        </div>
      )}

      {/* Label overlay */}
      <div className="absolute bottom-2 left-2 flex items-center gap-1.5 bg-black/60 backdrop-blur-sm px-2.5 py-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
        <span className="text-xs text-white font-medium">
          {isLocal ? "You" : label}
        </span>
        {isMuted && (
          <svg
            className="w-3 h-3 text-red-400"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2}
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M19 19L17.591 17.591L5.409 5.409L4 4"
            />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 18.75C8.68629 18.75 6 16.0637 6 12.75V11.25M12 18.75C15.3137 18.75 18 16.0637 18 12.75V11.25M12 18.75V22.5"
            />
          </svg>
        )}
      </div>
    </div>
  );
}

"use client";

import React, { useEffect, useRef, useState } from "react";
import { Room, RoomEvent, Track, RemoteTrack } from "livekit-client";
import { Mic, MicOff, PhoneOff, Radio } from "lucide-react";

type Status = "connecting" | "live" | "unavailable" | "error";

/** Embedded WebRTC classroom (LiveKit). Faculty publish camera and microphone; learners listen and watch. */
export function LiveRoom({
  sessionId,
  title,
  onClose,
}: {
  sessionId: number;
  title: string;
  onClose: () => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const roomRef = useRef<Room | null>(null);
  const [status, setStatus] = useState<Status>("connecting");
  const [message, setMessage] = useState("");
  const [canPublish, setCanPublish] = useState(false);
  const [micOn, setMicOn] = useState(false);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const res = await fetch("/api/live/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId }),
      });
      const data = await res.json();
      if (cancelled) return;

      if (!res.ok || !data.configured) {
        setStatus("unavailable");
        setMessage(data.error || "Live video is not available right now.");
        return;
      }

      setCanPublish(Boolean(data.canPublish));
      const room = new Room({ adaptiveStream: true, dynacast: true });
      roomRef.current = room;

      room.on(RoomEvent.TrackSubscribed, (track: RemoteTrack) => {
        const element = track.attach();
        element.className = "w-full rounded-xl bg-black";
        containerRef.current?.appendChild(element);
      });
      room.on(RoomEvent.TrackUnsubscribed, (track: RemoteTrack) => {
        track.detach().forEach((el) => el.remove());
      });

      try {
        await room.connect(data.serverUrl, data.token);
        if (cancelled) {
          room.disconnect();
          return;
        }
        if (data.canPublish) {
          await room.localParticipant.setCameraEnabled(true);
          await room.localParticipant.setMicrophoneEnabled(true);
          setMicOn(true);
          const local = room.localParticipant.getTrackPublication(Track.Source.Camera)?.track;
          if (local && containerRef.current) {
            const element = local.attach();
            element.className = "w-full rounded-xl bg-black";
            containerRef.current.appendChild(element);
          }
        }
        setStatus("live");
      } catch {
        if (!cancelled) {
          setStatus("error");
          setMessage("Could not connect to the live room. Check camera and microphone permissions, then try again.");
        }
      }
    })();

    return () => {
      cancelled = true;
      roomRef.current?.disconnect();
      roomRef.current = null;
    };
  }, [sessionId]);

  const toggleMic = async () => {
    const next = !micOn;
    await roomRef.current?.localParticipant.setMicrophoneEnabled(next);
    setMicOn(next);
  };

  const leave = () => {
    roomRef.current?.disconnect();
    roomRef.current = null;
    onClose();
  };

  return (
    <div className="rounded-3xl border border-slate-800 bg-[#090D16] p-6 text-white">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-blue-400">
            <Radio className="h-3.5 w-3.5" />
            {status === "live" ? "Live now" : status === "connecting" ? "Connecting…" : "AIEA Live Classroom"}
          </span>
          <h3 className="font-heading mt-1 text-lg font-bold">{title}</h3>
        </div>
        <div className="flex gap-2">
          {canPublish && status === "live" && (
            <button
              type="button"
              onClick={toggleMic}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs hover:bg-white/20"
            >
              {micOn ? <Mic className="h-3.5 w-3.5" /> : <MicOff className="h-3.5 w-3.5" />}
              {micOn ? "Mute" : "Unmute"}
            </button>
          )}
          <button
            type="button"
            onClick={leave}
            className="inline-flex items-center gap-1.5 rounded-lg bg-red-600/80 px-3 py-1.5 text-xs hover:bg-red-600"
          >
            <PhoneOff className="h-3.5 w-3.5" />
            Leave
          </button>
        </div>
      </div>

      {(status === "unavailable" || status === "error") && (
        <p className="mt-4 rounded-xl bg-white/5 p-4 text-xs text-slate-300">{message}</p>
      )}

      <div ref={containerRef} className="mt-4 grid gap-3 md:grid-cols-2" />
    </div>
  );
}

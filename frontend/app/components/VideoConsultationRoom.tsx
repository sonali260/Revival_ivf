"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Camera,
  CameraOff,
  CheckCircle2,
  Loader2,
  MessageSquare,
  Mic,
  MicOff,
  Monitor,
  MonitorOff,
  PhoneCall,
  PhoneOff,
  RefreshCw,
  Send,
  ShieldCheck,
  UserRound,
  Video,
  Wifi,
  WifiOff,
  AlertTriangle,
} from "lucide-react";

const API_URL = "/api";

const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun2.l.google.com:19302" },
  ],
};

type Role = "doctor" | "patient";

type PeerInfo = {
  peer_id: string;
  name: string;
  role: Role;
};

type ChatMessage = {
  id: number;
  sender_role: Role;
  sender_name: string;
  message: string;
  created_at: string;
};

type CallState =
  | "idle"
  | "joining"
  | "waiting"
  | "connecting"
  | "connected"
  | "reconnecting"
  | "ended"
  | "error";

interface VideoConsultationRoomProps {
  roomId: string;
  appointmentId?: number | null;
  role: Role;
  displayName: string;
  remoteLabel?: string;
  token: string;
  onCallEnded?: () => void;
  showChatSidebar?: boolean;
}

export default function VideoConsultationRoom({
  roomId,
  appointmentId = null,
  role,
  displayName,
  remoteLabel,
  token,
  onCallEnded,
  showChatSidebar = true,
}: VideoConsultationRoomProps) {
  const remoteRole: Role = role === "doctor" ? "patient" : "doctor";

  const [callState, setCallState] = useState<CallState>("joining");
  const [statusMessage, setStatusMessage] = useState("Initializing secure video room...");
  const [mediaWarning, setMediaWarning] = useState("");
  const [remotePeer, setRemotePeer] = useState<PeerInfo | null>(null);
  const [remoteMediaState, setRemoteMediaState] = useState<{ muted: boolean; videoOff: boolean }>({
    muted: false,
    videoOff: false,
  });

  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [callSeconds, setCallSeconds] = useState(0);
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");

  // Real synced chat state
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [sendingMsg, setSendingMsg] = useState(false);
  const [chatOpen, setChatOpen] = useState(showChatSidebar);

  // Refs for WebRTC lifecycle
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const peerIdRef = useRef<string>("");
  const lastSeqRef = useRef<number>(0);
  const pendingIceRef = useRef<RTCIceCandidateInit[]>([]);
  const makingOfferRef = useRef<boolean>(false);
  const hasSentInitialOfferRef = useRef<boolean>(false);
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const msgTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const mountedRef = useRef<boolean>(true);
  const chatBottomRef = useRef<HTMLDivElement | null>(null);
  const callStateRef = useRef<CallState>("joining");
  const isMutedRef = useRef<boolean>(false);
  const isVideoOffRef = useRef<boolean>(false);

  useEffect(() => {
    callStateRef.current = callState;
  }, [callState]);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    isVideoOffRef.current = isVideoOff;
  }, [isVideoOff]);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const sendSignal = useCallback(
    async (type: string, payload: unknown) => {
      try {
        await fetch(`${API_URL}/telehealth/rooms/${encodeURIComponent(roomId)}/signal`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            to_role: remoteRole,
            type,
            payload,
            peer_id: peerIdRef.current,
          }),
        });
      } catch {
        // Transient network hiccup; next poll/signal will retry
      }
    },
    [roomId, token, remoteRole]
  );

  const attachLocalTracks = useCallback((pc: RTCPeerConnection) => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const existingTrackIds = new Set(
      pc
        .getSenders()
        .map((s) => s.track?.id)
        .filter(Boolean)
    );
    stream.getTracks().forEach((track) => {
      if (!existingTrackIds.has(track.id)) {
        pc.addTrack(track, stream);
      }
    });
  }, []);

  const closePeerConnection = useCallback(() => {
    if (pcRef.current) {
      try {
        pcRef.current.ontrack = null;
        pcRef.current.onicecandidate = null;
        pcRef.current.onconnectionstatechange = null;
        pcRef.current.oniceconnectionstatechange = null;
        pcRef.current.close();
      } catch {
        // ignore
      }
      pcRef.current = null;
    }
    hasSentInitialOfferRef.current = false;
    pendingIceRef.current = [];
  }, []);

  const ensurePeerConnection = useCallback(() => {
    if (pcRef.current && pcRef.current.signalingState !== "closed") {
      return pcRef.current;
    }

    const pc = new RTCPeerConnection(ICE_SERVERS);
    const remoteStream = new MediaStream();
    remoteStreamRef.current = remoteStream;

    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = remoteStream;
    }

    attachLocalTracks(pc);

    pc.ontrack = (event) => {
      if (event.streams && event.streams[0]) {
        event.streams[0].getTracks().forEach((t) => {
          if (!remoteStream.getTracks().some((et) => et.id === t.id)) {
            remoteStream.addTrack(t);
          }
        });
      } else if (event.track) {
        if (!remoteStream.getTracks().some((et) => et.id === event.track.id)) {
          remoteStream.addTrack(event.track);
        }
      }
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = remoteStream;
        void remoteVideoRef.current.play().catch(() => {});
      }
    };

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        void sendSignal("ice-candidate", event.candidate.toJSON());
      }
    };

    pc.onconnectionstatechange = () => {
      if (!mountedRef.current) return;
      const st = pc.connectionState;
      if (st === "connected") {
        setCallState("connected");
        setStatusMessage("Live encrypted video connected");
        void sendSignal("media-state", {
          muted: isMutedRef.current,
          videoOff: isVideoOffRef.current,
        });
      } else if (st === "connecting") {
        setCallState("connecting");
        setStatusMessage("Establishing peer-to-peer connection...");
      } else if (st === "disconnected") {
        setCallState("reconnecting");
        setStatusMessage("Network fluctuating — attempting to reconnect...");
      } else if (st === "failed") {
        setCallState("reconnecting");
        setStatusMessage("Connection lost — retrying...");
        // Doctor retries with ICE restart
        if (role === "doctor") {
          void (async () => {
            try {
              const offer = await pc.createOffer({ iceRestart: true });
              await pc.setLocalDescription(offer);
              await sendSignal("offer", pc.localDescription);
            } catch {
              // ignore
            }
          })();
        }
      }
    };

    pcRef.current = pc;
    return pc;
  }, [attachLocalTracks, sendSignal, role]);

  const flushPendingIce = useCallback(async (pc: RTCPeerConnection) => {
    while (pendingIceRef.current.length > 0) {
      const cand = pendingIceRef.current.shift();
      if (cand) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(cand));
        } catch {
          // ignore late/incompatible candidates
        }
      }
    }
  }, []);

  const createAndSendOffer = useCallback(async () => {
    if (makingOfferRef.current) return;
    try {
      makingOfferRef.current = true;
      const pc = ensurePeerConnection();
      // Ensure transceivers exist even if doctor has no camera
      if (pc.getTransceivers().length === 0) {
        pc.addTransceiver("video", { direction: "sendrecv" });
        pc.addTransceiver("audio", { direction: "sendrecv" });
      }
      setCallState("connecting");
      setStatusMessage("Calling remote participant...");
      const offer = await pc.createOffer({
        offerToReceiveAudio: true,
        offerToReceiveVideo: true,
      });
      await pc.setLocalDescription(offer);
      hasSentInitialOfferRef.current = true;
      await sendSignal("offer", pc.localDescription);
    } catch (err) {
      console.warn("Offer error:", err);
    } finally {
      makingOfferRef.current = false;
    }
  }, [ensurePeerConnection, sendSignal]);

  const handleSignal = useCallback(
    async (sig: { id: number; from: Role; type: string; payload: unknown }) => {
      if (!mountedRef.current || callStateRef.current === "ended") return;

      try {
        if (sig.type === "offer") {
          const pc = ensurePeerConnection();
          const desc = sig.payload as RTCSessionDescriptionInit;
          // Polite peer (patient) accepts offer; reset if already in bad state
          if (pc.signalingState !== "stable" && role === "patient") {
            await Promise.all([
              pc.setLocalDescription({ type: "rollback" } as RTCSessionDescriptionInit).catch(() => {}),
              pc.setRemoteDescription(new RTCSessionDescription(desc)),
            ]);
          } else {
            await pc.setRemoteDescription(new RTCSessionDescription(desc));
          }
          await flushPendingIce(pc);
          attachLocalTracks(pc);
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          await sendSignal("answer", pc.localDescription);
          setCallState("connecting");
          setStatusMessage("Connecting video & audio streams...");
        } else if (sig.type === "answer") {
          const pc = pcRef.current;
          if (pc && pc.signalingState === "have-local-offer") {
            const desc = sig.payload as RTCSessionDescriptionInit;
            await pc.setRemoteDescription(new RTCSessionDescription(desc));
            await flushPendingIce(pc);
          }
        } else if (sig.type === "ice-candidate") {
          const cand = sig.payload as RTCIceCandidateInit;
          const pc = pcRef.current;
          if (pc && pc.remoteDescription && pc.remoteDescription.type) {
            await pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
          } else {
            pendingIceRef.current.push(cand);
          }
        } else if (sig.type === "media-state") {
          const state = sig.payload as { muted?: boolean; videoOff?: boolean };
          setRemoteMediaState({
            muted: Boolean(state?.muted),
            videoOff: Boolean(state?.videoOff),
          });
        } else if (sig.type === "bye") {
          closePeerConnection();
          setRemotePeer(null);
          setCallState("waiting");
          setStatusMessage(
            `${remoteLabel || (remoteRole === "doctor" ? "Doctor" : "Patient")} left the call. Waiting to reconnect...`
          );
        }
      } catch (err) {
        console.warn("Signal handling error:", sig.type, err);
      }
    },
    [
      ensurePeerConnection,
      flushPendingIce,
      attachLocalTracks,
      sendSignal,
      closePeerConnection,
      role,
      remoteLabel,
      remoteRole,
    ]
  );

  const acquireLocalMedia = useCallback(
    async (camMode: "user" | "environment" = "user") => {
      setMediaWarning("");
      if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
        setMediaWarning(
          "Camera/microphone requires a secure browser context (localhost or HTTPS). You can still view the other participant and use live chat."
        );
        setIsVideoOff(true);
        setIsMuted(true);
        return null;
      }

      // Stop previous tracks if switching camera
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
      }

      let stream: MediaStream | null = null;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: camMode },
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        });
      } catch {
        // Try video-only or audio-only fallback
        try {
          stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
          setIsVideoOff(true);
          setMediaWarning("Camera unavailable — joined with audio only.");
        } catch {
          try {
            stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
            setIsMuted(true);
            setMediaWarning("Microphone unavailable — joined with video only.");
          } catch {
            setIsVideoOff(true);
            setIsMuted(true);
            setMediaWarning(
              "Camera & microphone permission denied. Allow access in browser settings or continue in chat/listen mode."
            );
            return null;
          }
        }
      }

      localStreamRef.current = stream;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
        void localVideoRef.current.play().catch(() => {});
      }
      return stream;
    },
    []
  );

  const loadMessages = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/telehealth/rooms/${encodeURIComponent(roomId)}/messages`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        if (mountedRef.current && Array.isArray(data.messages)) {
          setMessages(data.messages);
        }
      }
    } catch {
      // ignore transient error
    }
  }, [roomId, token]);

  const stopAllMedia = useCallback(() => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
    }
  }, []);

  // Main lifecycle: acquire media, join room, start signaling & message polls
  useEffect(() => {
    mountedRef.current = true;
    let cancelled = false;

    async function start() {
      setCallState("joining");
      setStatusMessage("Requesting camera & microphone...");
      await acquireLocalMedia("user");
      if (cancelled) return;

      setStatusMessage("Joining secure consultation room...");
      try {
        const res = await fetch(`${API_URL}/telehealth/rooms/${encodeURIComponent(roomId)}/join`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ display_name: displayName }),
        });

        if (!res.ok) {
          throw new Error("Could not join telehealth room. Please verify your session.");
        }

        const joinData = await res.json();
        if (cancelled) return;

        peerIdRef.current = joinData.peer_id;
        lastSeqRef.current = joinData.last_seq || 0;

        const otherPeer: PeerInfo | undefined = joinData.peers?.[remoteRole];
        if (otherPeer) {
          setRemotePeer(otherPeer);
          if (role === "doctor") {
            void createAndSendOffer();
          } else {
            setCallState("connecting");
            setStatusMessage(`${otherPeer.name} is in the room. Connecting...`);
          }
        } else {
          setCallState("waiting");
          setStatusMessage(
            `Waiting for ${remoteLabel || (remoteRole === "doctor" ? "Dr. Revival" : "the patient")} to join...`
          );
        }

        await loadMessages();

        // Poll signaling events every 1 second
        pollTimerRef.current = setInterval(async () => {
          if (!mountedRef.current || callStateRef.current === "ended") return;
          try {
            const evRes = await fetch(
              `${API_URL}/telehealth/rooms/${encodeURIComponent(roomId)}/events?since=${lastSeqRef.current}`,
              { headers: { Authorization: `Bearer ${token}` } }
            );
            if (!evRes.ok) return;
            const evData = await evRes.json();
            if (!mountedRef.current) return;

            const currentRemote: PeerInfo | undefined = evData.peers?.[remoteRole];
            if (currentRemote) {
              setRemotePeer((prev) => {
                // If peer just joined or rejoined with a new peer_id, doctor initiates call
                if (!prev || prev.peer_id !== currentRemote.peer_id) {
                  hasSentInitialOfferRef.current = false;
                  closePeerConnection();
                  if (role === "doctor") {
                    void createAndSendOffer();
                  } else {
                    setCallState("connecting");
                    setStatusMessage(`${currentRemote.name} joined. Connecting video...`);
                  }
                }
                return currentRemote;
              });
              // Safety: if doctor sees patient and hasn't sent offer yet
              if (role === "doctor" && !hasSentInitialOfferRef.current && callStateRef.current !== "connected") {
                void createAndSendOffer();
              }
            } else {
              setRemotePeer((prev) => {
                if (prev) {
                  closePeerConnection();
                  setCallState("waiting");
                  setStatusMessage(
                    `Waiting for ${remoteLabel || (remoteRole === "doctor" ? "Dr. Revival" : "the patient")} to reconnect...`
                  );
                }
                return null;
              });
            }

            const sigs = Array.isArray(evData.signals) ? evData.signals : [];
            for (const s of sigs) {
              if (s.id > lastSeqRef.current) {
                lastSeqRef.current = s.id;
              }
              await handleSignal(s);
            }
          } catch {
            // Keep polling on transient failures
          }
        }, 1000);

        // Poll chat messages every 2.5 seconds
        msgTimerRef.current = setInterval(() => {
          void loadMessages();
        }, 2500);
      } catch (err) {
        if (!cancelled) {
          setCallState("error");
          setStatusMessage(err instanceof Error ? err.message : "Failed to initialize video room.");
        }
      }
    }

    void start();

    return () => {
      cancelled = true;
      mountedRef.current = false;
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
      if (msgTimerRef.current) clearInterval(msgTimerRef.current);
      if (timerRef.current) clearInterval(timerRef.current);
      closePeerConnection();
      stopAllMedia();
      // Best-effort notify server we left
      fetch(`${API_URL}/telehealth/rooms/${encodeURIComponent(roomId)}/leave`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);

  // Call duration timer (runs ONLY while connected!)
  useEffect(() => {
    if (callState === "connected") {
      timerRef.current = setInterval(() => {
        setCallSeconds((s) => s + 1);
      }, 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [callState]);

  function toggleMute() {
    const next = !isMuted;
    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach((t) => {
        t.enabled = !next;
      });
    }
    setIsMuted(next);
    void sendSignal("media-state", { muted: next, videoOff: isVideoOff });
  }

  function toggleVideo() {
    const next = !isVideoOff;
    if (localStreamRef.current) {
      localStreamRef.current.getVideoTracks().forEach((t) => {
        t.enabled = !next;
      });
    }
    setIsVideoOff(next);
    void sendSignal("media-state", { muted: isMuted, videoOff: next });
  }

  async function switchCamera() {
    const nextMode = facingMode === "user" ? "environment" : "user";
    setFacingMode(nextMode);
    const newStream = await acquireLocalMedia(nextMode);
    if (!newStream || !pcRef.current) return;
    const videoTrack = newStream.getVideoTracks()[0];
    const sender = pcRef.current.getSenders().find((s) => s.track?.kind === "video");
    if (sender && videoTrack) {
      await sender.replaceTrack(videoTrack);
    }
  }

  async function toggleScreenShare() {
    if (!isScreenSharing) {
      try {
        if (!navigator.mediaDevices?.getDisplayMedia) {
          setMediaWarning("Screen sharing is not supported on this browser/device.");
          return;
        }
        const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        screenStreamRef.current = screenStream;
        const screenTrack = screenStream.getVideoTracks()[0];

        if (pcRef.current) {
          const sender = pcRef.current.getSenders().find((s) => s.track?.kind === "video");
          if (sender) {
            await sender.replaceTrack(screenTrack);
          }
        }
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = screenStream;
        }
        setIsScreenSharing(true);

        screenTrack.onended = () => {
          void stopScreenShare();
        };
      } catch {
        // User cancelled screen picker
      }
    } else {
      await stopScreenShare();
    }
  }

  async function stopScreenShare() {
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
    }
    const camTrack = localStreamRef.current?.getVideoTracks()[0] || null;
    if (pcRef.current && camTrack) {
      const sender = pcRef.current.getSenders().find((s) => s.track?.kind === "video");
      if (sender) {
        await sender.replaceTrack(camTrack);
      }
    }
    if (localVideoRef.current && localStreamRef.current) {
      localVideoRef.current.srcObject = localStreamRef.current;
    }
    setIsScreenSharing(false);
  }

  async function handleEndCall() {
    setCallState("ended");
    setStatusMessage("Call ended");
    if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    await sendSignal("bye", { reason: "ended" });
    fetch(`${API_URL}/telehealth/rooms/${encodeURIComponent(roomId)}/leave`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    }).catch(() => {});
    closePeerConnection();
    stopAllMedia();
    if (onCallEnded) onCallEnded();
  }

  async function handleSendChat(e: React.FormEvent) {
    e.preventDefault();
    if (!chatInput.trim() || sendingMsg) return;
    try {
      setSendingMsg(true);
      const res = await fetch(`${API_URL}/telehealth/rooms/${encodeURIComponent(roomId)}/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          message: chatInput.trim(),
          sender_name: displayName,
          appointment_id: appointmentId,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.message) {
          setMessages((prev) => [...prev, data.message]);
        }
        setChatInput("");
      }
    } finally {
      setSendingMsg(false);
    }
  }

  const fmtTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  if (callState === "ended") {
    return (
      <div className="rounded-3xl border border-white/10 bg-[#25203b] p-8 text-center text-white shadow-xl">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-400">
          <CheckCircle2 size={28} />
        </div>
        <h3 className="mt-4 text-xl font-bold">Video Consultation Ended</h3>
        <p className="mt-1 text-sm text-white/70">
          Connected duration: {fmtTime(callSeconds)} • Room ID: {roomId}
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-3xl border border-white/10 bg-[#1a1629] text-white shadow-2xl">
      {/* TOP BAR */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#221d37] px-5 py-3">
        <div className="flex items-center gap-3">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
              callState === "connected"
                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                : callState === "error"
                ? "bg-rose-500/20 text-rose-300 border border-rose-500/30"
                : "bg-amber-500/20 text-amber-200 border border-amber-500/30"
            }`}
          >
            {callState === "connected" ? (
              <Wifi size={13} />
            ) : callState === "error" ? (
              <WifiOff size={13} />
            ) : (
              <Loader2 size={13} className="animate-spin" />
            )}
            {callState === "connected"
              ? `Live HD • ${fmtTime(callSeconds)}`
              : callState === "waiting"
              ? "Waiting for peer"
              : callState === "connecting"
              ? "Connecting..."
              : callState === "reconnecting"
              ? "Reconnecting..."
              : callState === "error"
              ? "Error"
              : "Joining..."}
          </span>
          <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-white/60">
            <ShieldCheck size={13} className="text-emerald-400" />
            WebRTC Peer-to-Peer • Room: <code className="text-white/80">{roomId}</code>
          </span>
        </div>

        <div className="flex items-center gap-2">
          {role === "doctor" && remotePeer && callState !== "connected" && (
            <button
              type="button"
              onClick={() => void createAndSendOffer()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1 text-xs font-bold text-white hover:bg-emerald-500"
            >
              <PhoneCall size={12} />
              Reconnect Call
            </button>
          )}
          <button
            type="button"
            onClick={() => setChatOpen((o) => !o)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition ${
              chatOpen ? "bg-emerald-500/25 text-emerald-200" : "bg-white/10 text-white/80 hover:bg-white/20"
            }`}
          >
            <MessageSquare size={13} />
            Chat ({messages.length})
          </button>
        </div>
      </div>

      {/* MEDIA WARNING */}
      {mediaWarning && (
        <div className="flex items-center gap-2 border-b border-amber-500/30 bg-amber-500/15 px-5 py-2.5 text-xs text-amber-100">
          <AlertTriangle size={14} className="shrink-0 text-amber-300" />
          <span>{mediaWarning}</span>
        </div>
      )}

      {/* VIDEO + CHAT LAYOUT */}
      <div className={`grid ${chatOpen ? "lg:grid-cols-[1fr_320px]" : "grid-cols-1"}`}>
        {/* VIDEO STAGE */}
        <div className="relative flex flex-col">
          <div className="relative aspect-video w-full bg-[#0e0b18] overflow-hidden">
            {/* REMOTE VIDEO STREAM */}
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              className={`h-full w-full object-cover ${
                callState === "connected" && !remoteMediaState.videoOff ? "opacity-100" : "opacity-0"
              }`}
            />

            {/* WAITING / AVATAR OVERLAY */}
            {(callState !== "connected" || remoteMediaState.videoOff) && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-[#231d3b] to-[#131020] p-6 text-center">
                <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-white/15 bg-white/5 text-white/80 shadow-xl">
                  <UserRound size={38} />
                </div>
                <p className="mt-4 text-lg font-bold text-white">
                  {remotePeer?.name ||
                    remoteLabel ||
                    (remoteRole === "doctor" ? "Dr. Revival" : "Waiting for Patient")}
                </p>
                <p className="mt-1 max-w-md text-xs text-white/65">
                  {callState === "connected" && remoteMediaState.videoOff
                    ? "Camera is turned off by the other participant (audio is active)."
                    : statusMessage}
                </p>
                {callState === "waiting" && (
                  <p className="mt-3 rounded-full border border-white/10 bg-white/5 px-3.5 py-1 text-[11px] text-emerald-300">
                    Share or open the matching appointment on the other device to connect automatically.
                  </p>
                )}
              </div>
            )}

            {/* REMOTE STATUS BADGE */}
            {remotePeer && (
              <div className="absolute left-4 top-4 flex items-center gap-2 rounded-full bg-black/55 px-3 py-1 text-xs font-semibold backdrop-blur-xs">
                <span
                  className={`h-2 w-2 rounded-full ${
                    callState === "connected" ? "bg-emerald-400" : "bg-amber-400 animate-pulse"
                  }`}
                />
                <span>{remotePeer.name}</span>
                {remoteMediaState.muted && <MicOff size={12} className="text-rose-400" />}
              </div>
            )}

            {/* LOCAL CAMERA PiP */}
            <div className="absolute bottom-4 right-4 h-28 w-40 sm:h-36 sm:w-52 overflow-hidden rounded-2xl border-2 border-white/20 bg-[#25203b] shadow-2xl">
              <video
                ref={localVideoRef}
                autoPlay
                playsInline
                muted
                className={`h-full w-full object-cover ${
                  !isScreenSharing && facingMode === "user" ? "-scale-x-100" : ""
                } ${isVideoOff && !isScreenSharing ? "opacity-0" : "opacity-100"}`}
              />
              {isVideoOff && !isScreenSharing && (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-white/60">
                  <CameraOff size={20} />
                  <span className="mt-1 text-[10px]">Camera Off</span>
                </div>
              )}
              <span className="absolute bottom-1.5 left-2 rounded-md bg-black/60 px-1.5 py-0.5 text-[10px] font-semibold">
                You ({isScreenSharing ? "Screen" : role === "doctor" ? "Doctor" : "Patient"})
              </span>
            </div>
          </div>

          {/* CONTROLS DOCK */}
          <div className="flex flex-wrap items-center justify-center gap-3 border-t border-white/10 bg-[#221d37] px-4 py-3.5">
            <button
              type="button"
              onClick={toggleMute}
              className={`flex h-11 w-11 items-center justify-center rounded-2xl transition ${
                isMuted
                  ? "bg-rose-500/25 text-rose-300 border border-rose-500/40"
                  : "bg-white/10 text-white hover:bg-white/20"
              }`}
              title={isMuted ? "Unmute" : "Mute"}
            >
              {isMuted ? <MicOff size={18} /> : <Mic size={18} />}
            </button>

            <button
              type="button"
              onClick={toggleVideo}
              className={`flex h-11 w-11 items-center justify-center rounded-2xl transition ${
                isVideoOff
                  ? "bg-rose-500/25 text-rose-300 border border-rose-500/40"
                  : "bg-white/10 text-white hover:bg-white/20"
              }`}
              title={isVideoOff ? "Turn Camera On" : "Turn Camera Off"}
            >
              {isVideoOff ? <CameraOff size={18} /> : <Camera size={18} />}
            </button>

            <button
              type="button"
              onClick={() => void switchCamera()}
              className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 text-white hover:bg-white/20 transition"
              title="Switch Camera"
            >
              <RefreshCw size={17} />
            </button>

            <button
              type="button"
              onClick={() => void toggleScreenShare()}
              className={`flex h-11 w-11 items-center justify-center rounded-2xl transition ${
                isScreenSharing
                  ? "bg-emerald-500 text-white"
                  : "bg-white/10 text-white hover:bg-white/20"
              }`}
              title={isScreenSharing ? "Stop Screen Share" : "Share Screen"}
            >
              {isScreenSharing ? <MonitorOff size={18} /> : <Monitor size={18} />}
            </button>

            <button
              type="button"
              onClick={() => void handleEndCall()}
              className="inline-flex items-center gap-2 rounded-2xl bg-rose-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-rose-600/30 hover:bg-rose-700 transition"
            >
              <PhoneOff size={17} />
              End Call
            </button>
          </div>
        </div>

        {/* REAL-TIME DB-SYNCED CHAT */}
        {chatOpen && (
          <div className="flex h-[380px] lg:h-auto lg:max-h-[540px] flex-col border-t lg:border-l lg:border-t-0 border-white/10 bg-[#211c36]">
            <div className="border-b border-white/10 px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold">
                <Video size={14} className="text-emerald-400" />
                Live Consultation Chat
              </div>
              <span className="text-[10px] text-emerald-300">Synced</span>
            </div>

            <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 text-xs">
              {messages.length === 0 ? (
                <p className="py-8 text-center text-[11px] text-white/45">
                  No messages yet. Messages sent here appear instantly for both doctor and patient.
                </p>
              ) : (
                messages.map((m) => {
                  const mine = m.sender_role === role;
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${mine ? "items-end" : "items-start"}`}
                    >
                      <span className="mb-0.5 text-[10px] text-white/45">
                        {mine ? "You" : m.sender_name} • {m.created_at}
                      </span>
                      <div
                        className={`max-w-[85%] rounded-2xl px-3 py-2 leading-5 ${
                          mine
                            ? "bg-emerald-600 text-white"
                            : "bg-white/10 text-white/90"
                        }`}
                      >
                        {m.message}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={chatBottomRef} />
            </div>

            <form
              onSubmit={(e) => void handleSendChat(e)}
              className="flex gap-2 border-t border-white/10 p-3"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Type a message..."
                className="flex-1 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white placeholder:text-white/40 outline-none focus:border-emerald-400"
              />
              <button
                type="submit"
                disabled={sendingMsg || !chatInput.trim()}
                className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
              >
                <Send size={14} />
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

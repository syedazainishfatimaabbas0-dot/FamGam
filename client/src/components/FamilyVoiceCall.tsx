import React, { useCallback, useEffect, useRef, useState } from 'react';
import { PhoneCall, PhoneOff, Mic, MicOff, Volume2, AlertCircle } from 'lucide-react';
import type { PlayerId } from '../types';
import { getSocket } from '../utils/socket';
import { soundEngine } from '../utils/sound';

interface VoicePeer {
  socketId: string;
  playerId: PlayerId;
  playerName: string;
  muted: boolean;
  speaking: boolean;
}

interface FamilyVoiceCallProps {
  roomCode: string;
  playerId: PlayerId;
  playerName: string;
}

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' }
  ]
};

export const FamilyVoiceCall: React.FC<FamilyVoiceCallProps> = ({
  roomCode,
  playerId,
  playerName
}) => {
  const [inCall, setInCall] = useState(false);
  const [muted, setMuted] = useState(false);
  const [joining, setJoining] = useState(false);
  const [peers, setPeers] = useState<VoicePeer[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const localStreamRef = useRef<MediaStream | null>(null);
  const pcsRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const audioElsRef = useRef<Map<string, HTMLAudioElement>>(new Map());
  const audioCtxRef = useRef<AudioContext | null>(null);
  const speakingTimerRef = useRef<number | null>(null);
  const lastSpeakingRef = useRef<boolean>(false);
  const inCallRef = useRef<boolean>(false);

  const cleanupPeer = useCallback((remoteSocketId: string) => {
    const pc = pcsRef.current.get(remoteSocketId);
    if (pc) {
      pc.onicecandidate = null;
      pc.ontrack = null;
      pc.close();
      pcsRef.current.delete(remoteSocketId);
    }
    const audio = audioElsRef.current.get(remoteSocketId);
    if (audio) {
      audio.pause();
      audio.srcObject = null;
      audio.remove();
      audioElsRef.current.delete(remoteSocketId);
    }
  }, []);

  const leaveCall = useCallback(() => {
    const socket = getSocket();
    if (inCallRef.current) {
      socket.emit('voice:leave', { code: roomCode });
    }
    inCallRef.current = false;
    setInCall(false);
    setMuted(false);

    if (speakingTimerRef.current) {
      window.clearInterval(speakingTimerRef.current);
      speakingTimerRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }

    Array.from(pcsRef.current.keys()).forEach((sid) => cleanupPeer(sid));

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
  }, [roomCode, cleanupPeer]);

  const createPeerConnection = useCallback(
    (remoteSocketId: string): RTCPeerConnection => {
      cleanupPeer(remoteSocketId);
      const pc = new RTCPeerConnection(RTC_CONFIG);
      const socket = getSocket();

      // Attach local microphone track
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => {
          pc.addTrack(track, localStreamRef.current!);
        });
      }

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          socket.emit('voice:ice', {
            targetSocketId: remoteSocketId,
            candidate: event.candidate
          });
        }
      };

      pc.ontrack = (event) => {
        const remoteStream = event.streams[0];
        if (!remoteStream) return;
        let audio = audioElsRef.current.get(remoteSocketId);
        if (!audio) {
          audio = document.createElement('audio');
          audio.autoplay = true;
          audio.setAttribute('playsinline', 'true');
          audio.style.display = 'none';
          document.body.appendChild(audio);
          audioElsRef.current.set(remoteSocketId, audio);
        }
        audio.srcObject = remoteStream;
        audio.play().catch(() => {});
      };

      pcsRef.current.set(remoteSocketId, pc);
      return pc;
    },
    [cleanupPeer]
  );

  // Listen to Socket.IO WebRTC voice signaling events
  useEffect(() => {
    const socket = getSocket();

    socket.emit('voice:getPeers', { code: roomCode }, (resp?: { peers?: VoicePeer[] }) => {
      if (resp?.peers) setPeers(resp.peers);
    });

    const onPeers = (list: VoicePeer[]) => {
      setPeers(list || []);
    };

    const onPeerLeft = ({ socketId }: { socketId: string }) => {
      cleanupPeer(socketId);
    };

    const onOffer = async ({
      fromSocketId,
      sdp
    }: {
      fromSocketId: string;
      sdp: RTCSessionDescriptionInit;
    }) => {
      if (!inCallRef.current) return;
      try {
        const pc = createPeerConnection(fromSocketId);
        await pc.setRemoteDescription(new RTCSessionDescription(sdp));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit('voice:answer', { targetSocketId: fromSocketId, sdp: answer });
      } catch {
        // ignore transient signaling error
      }
    };

    const onAnswer = async ({
      fromSocketId,
      sdp
    }: {
      fromSocketId: string;
      sdp: RTCSessionDescriptionInit;
    }) => {
      const pc = pcsRef.current.get(fromSocketId);
      if (!pc) return;
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(sdp));
      } catch {
        // ignore
      }
    };

    const onIce = async ({
      fromSocketId,
      candidate
    }: {
      fromSocketId: string;
      candidate: RTCIceCandidateInit;
    }) => {
      const pc = pcsRef.current.get(fromSocketId);
      if (!pc || !candidate) return;
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch {
        // ignore
      }
    };

    socket.on('voice:peers', onPeers);
    socket.on('voice:peerLeft', onPeerLeft);
    socket.on('voice:offer', onOffer);
    socket.on('voice:answer', onAnswer);
    socket.on('voice:ice', onIce);

    return () => {
      socket.off('voice:peers', onPeers);
      socket.off('voice:peerLeft', onPeerLeft);
      socket.off('voice:offer', onOffer);
      socket.off('voice:answer', onAnswer);
      socket.off('voice:ice', onIce);
      leaveCall();
    };
  }, [roomCode, createPeerConnection, cleanupPeer, leaveCall]);

  const handleJoinCall = async () => {
    setErrorMsg(null);
    if (!window.isSecureContext && window.location.hostname !== 'localhost') {
      setErrorMsg('Microphone requires HTTPS (open your https://...onrender.com link in Chrome!).');
      soundEngine.playWrong();
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setErrorMsg('Open this link in Google Chrome (not inside WhatsApp in-app browser) to use Microphone!');
      soundEngine.playWrong();
      return;
    }

    setJoining(true);
    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true
          },
          video: false
        });
      } catch {
        // Fallback for Android devices that reject advanced audio constraints
        stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      }

      localStreamRef.current = stream;
      inCallRef.current = true;
      setInCall(true);
      setMuted(false);
      soundEngine.playCorrect();

      // Lightweight speaking volume detector for live green speaking ring!
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new AudioCtx();
        const src = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        src.connect(analyser);
        audioCtxRef.current = ctx;

        const dataArr = new Uint8Array(analyser.frequencyBinCount);
        speakingTimerRef.current = window.setInterval(() => {
          if (!inCallRef.current) return;
          const track = localStreamRef.current?.getAudioTracks()[0];
          if (!track || !track.enabled) {
            if (lastSpeakingRef.current) {
              lastSpeakingRef.current = false;
              getSocket().emit('voice:state', { code: roomCode, speaking: false });
            }
            return;
          }
          analyser.getByteFrequencyData(dataArr);
          let sum = 0;
          for (let i = 0; i < dataArr.length; i++) sum += dataArr[i];
          const avg = sum / dataArr.length;
          const isSpeakingNow = avg > 16;
          if (isSpeakingNow !== lastSpeakingRef.current) {
            lastSpeakingRef.current = isSpeakingNow;
            getSocket().emit('voice:state', { code: roomCode, speaking: isSpeakingNow });
          }
        }, 280);
      } catch {
        // speaking indicator optional
      }

      // Join room voice mesh & send offers to everyone already in call
      const socket = getSocket();
      socket.emit(
        'voice:join',
        { code: roomCode, playerId, playerName },
        async (resp?: { ok: boolean; peers?: VoicePeer[] }) => {
          if (!resp?.ok) return;
          for (const remote of resp.peers || []) {
            try {
              const pc = createPeerConnection(remote.socketId);
              const offer = await pc.createOffer();
              await pc.setLocalDescription(offer);
              socket.emit('voice:offer', {
                targetSocketId: remote.socketId,
                fromPlayerId: playerId,
                fromPlayerName: playerName,
                sdp: offer
              });
            } catch {
              // ignore individual peer failure
            }
          }
        }
      );
    } catch (err) {
      const errName = err instanceof Error ? err.name : '';
      let friendly = 'Please tap the 🔒 icon in Chrome address bar → Permissions → Microphone → Allow, then refresh!';
      if (errName === 'NotReadableError') {
        friendly = 'Microphone is busy in another app (e.g. WhatsApp call). End the other call and tap Join again!';
      } else if (errName === 'NotFoundError') {
        friendly = 'No microphone detected on this device.';
      }
      setErrorMsg(`Mic blocked (${errName || 'Permission'}): ${friendly}`);
      soundEngine.playWrong();
      leaveCall();
    } finally {
      setJoining(false);
    }
  };

  const handleToggleMute = () => {
    const track = localStreamRef.current?.getAudioTracks()[0];
    if (!track) return;
    const nextMuted = !muted;
    track.enabled = !nextMuted;
    setMuted(nextMuted);
    soundEngine.playPop();
    getSocket().emit('voice:state', { code: roomCode, muted: nextMuted, speaking: false });
  };

  return (
    <div className="rounded-3xl bg-gradient-to-r from-emerald-950/90 via-teal-950/90 to-indigo-950/90 border-2 border-emerald-400/50 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 shadow-lg">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-black text-emerald-300">
          <Volume2 className="w-4 h-4" />
          Family Voice Call:
        </span>

        {peers.length === 0 ? (
          <span className="text-xs font-bold text-indigo-300">
            Tap Join Call so Baba, Maheen &amp; Mahnoor can talk live!
          </span>
        ) : (
          <div className="flex flex-wrap items-center gap-1.5">
            {peers.map((p) => (
              <span
                key={p.socketId}
                className={`px-2.5 py-1 rounded-full text-xs font-black flex items-center gap-1 border transition ${
                  p.speaking && !p.muted
                    ? 'bg-emerald-400 text-indigo-950 border-white scale-105 shadow-[0_0_12px_rgba(52,211,153,0.8)]'
                    : p.muted
                      ? 'bg-slate-800 text-slate-300 border-slate-600'
                      : 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50'
                }`}
              >
                {p.muted ? '🔇' : p.speaking ? '🔊' : '🎙️'} {p.playerName}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {!inCall ? (
          <button
            disabled={joining}
            onClick={handleJoinCall}
            className="cartoon-btn px-4 py-2 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-400 border-white text-indigo-950 font-black text-xs sm:text-sm flex items-center gap-1.5 disabled:opacity-50"
          >
            <PhoneCall className="w-4 h-4" />
            {joining ? 'Connecting Mic…' : peers.length > 0 ? `📞 Join Voice Call (${peers.length} talking)` : '📞 Start Family Voice Call'}
          </button>
        ) : (
          <>
            <button
              onClick={handleToggleMute}
              className={`cartoon-btn px-3.5 py-2 rounded-2xl border-white font-black text-xs flex items-center gap-1.5 ${
                muted ? 'bg-amber-400 text-indigo-950' : 'bg-emerald-400 text-indigo-950'
              }`}
            >
              {muted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              {muted ? 'Unmute Mic' : 'Mic ON'}
            </button>
            <button
              onClick={() => {
                soundEngine.playPop();
                leaveCall();
              }}
              className="cartoon-btn px-3.5 py-2 rounded-2xl bg-rose-500 border-rose-200 text-white font-black text-xs flex items-center gap-1.5"
            >
              <PhoneOff className="w-4 h-4" /> End Call
            </button>
          </>
        )}
      </div>

      {errorMsg && (
        <div className="w-full text-[11px] font-bold text-amber-200 bg-rose-950/60 border border-rose-400/50 rounded-xl px-3 py-1.5 flex items-center gap-1.5">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-300" />
          <span>{errorMsg}</span>
        </div>
      )}
    </div>
  );
};

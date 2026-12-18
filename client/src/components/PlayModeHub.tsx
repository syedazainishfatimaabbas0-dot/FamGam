import React, { useEffect, useState } from 'react';
import {
  User,
  Users,
  Copy,
  Check,
  Share2,
  Play,
  ArrowLeft,
  CheckCircle2,
  Clock,
  LogOut,
  Wifi,
  WifiOff,
  Sparkles,
  Volume2
} from 'lucide-react';
import { ZONES } from '../data/gameContent';
import type { AiGeneratedItem, LiveRoomSummary, PlayerId, PlayerProfile, RoomState, ZoneId } from '../types';
import { soundEngine } from '../utils/sound';

interface PlayModeHubProps {
  activePlayer: PlayerId;
  profiles: Record<PlayerId, PlayerProfile>;
  aiApproved: AiGeneratedItem[];
  room: RoomState | null;
  liveRooms: LiveRoomSummary[];
  connected: boolean;
  initialStep?: 'choose' | 'together';
  onChooseSolo: () => void;
  onCreateWaitingRoom: (zone: ZoneId) => void;
  onJoinRoom: (code: string) => void;
  onLeaveRoom: () => void;
  onSelectRoomZone: (zone: ZoneId) => void;
  onSelectRoomAiGame: (item: AiGeneratedItem) => void;
  onToggleReady: () => void;
  onLaunchRoomGame: () => void;
}

export const PlayModeHub: React.FC<PlayModeHubProps> = ({
  activePlayer,
  profiles,
  aiApproved,
  room,
  liveRooms,
  connected,
  initialStep = 'choose',
  onChooseSolo,
  onCreateWaitingRoom,
  onJoinRoom,
  onLeaveRoom,
  onSelectRoomZone,
  onSelectRoomAiGame,
  onToggleReady,
  onLaunchRoomGame
}) => {
  const isMahnoor = activePlayer === 'mahnoor';
  const [step, setStep] = useState<'choose' | 'together'>(room ? 'together' : initialStep);
  const [joinCode, setJoinCode] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (room) setStep('together');
  }, [room]);

  useEffect(() => {
    if (isMahnoor && step === 'choose') {
      soundEngine.speak('Hello Mahnoor! Tap the blue box to play by yourself, or tap the green box to play with Baba and Maheen!');
    }
  }, [isMahnoor, step]);

  const handleCopyCode = () => {
    if (!room) return;
    navigator.clipboard?.writeText(room.code).catch(() => {});
    soundEngine.playPop();
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleWhatsAppShare = () => {
    if (!room) return;
    const link = `${window.location.origin}/?join=${room.code}`;
    const msg = `👑 Join our Baba & Daughters Family Game Room!\n🎮 Game: ${room.gameLabel}\n🔑 Room Code: ${room.code}\n👉 Tap to join: ${link}`;
    const waUrl = `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const isHost = room ? room.hostId === activePlayer : false;
  const connectedCount = room ? room.players.filter((p) => p.connected).length : 0;
  const myRoomPlayer = room?.players.find((p) => p.id === activePlayer);

  // ============================================================
  // VIEW 1: CLEAN MODE CHOICE — PLAY SOLO vs PLAY TOGETHER
  // ============================================================
  if (step === 'choose' && !room) {
    const activeLive = liveRooms[0] || null;

    return (
      <div className="max-w-4xl mx-auto py-4 sm:py-8 space-y-6 animate-pop">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-indigo-900 border border-indigo-400/50 text-xs font-black text-indigo-200">
            {connected ? <Wifi className="w-3.5 h-3.5 text-emerald-400" /> : <WifiOff className="w-3.5 h-3.5 text-amber-400" />}
            {connected ? 'Online Family Multiplayer Ready' : 'Offline Mode — Solo Available'}
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-white">
            How do you want to play, <span className="text-amber-300">{profiles[activePlayer].name}</span>?
          </h1>
          {isMahnoor && (
            <button
              onClick={() =>
                soundEngine.speak('Tap blue to play by yourself, or tap green to play with Baba and Maheen!')
              }
              className="mx-auto px-4 py-2 rounded-full bg-pink-500 text-white text-xs font-black inline-flex items-center gap-1.5"
            >
              <Volume2 className="w-4 h-4" /> 🔊 Listen Again
            </button>
          )}
        </div>

        {/* Instant Banner if Baba or Sister ALREADY opened a room! */}
        {activeLive && (
          <div className="cartoon-card bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 border-yellow-200 rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-2xl">
            <div className="flex items-center gap-3 text-left">
              <span className="text-4xl animate-bounce">👑</span>
              <div>
                <div className="text-indigo-950 font-black text-base sm:text-lg">
                  {activeLive.hostName} opened a Private Family Room ({activeLive.code})!
                </div>
                <div className="text-indigo-950/85 font-extrabold text-xs">
                  {activeLive.gameLabel} • Inside: {activeLive.playerNames.join(', ')}
                </div>
              </div>
            </div>
            <button
              onClick={() => {
                soundEngine.playCorrect();
                onJoinRoom(activeLive.code);
              }}
              className="cartoon-btn w-full sm:w-auto px-6 py-3 rounded-2xl bg-yellow-300 border-white text-indigo-950 font-black text-base shrink-0"
            >
              🚀 Join {activeLive.hostName} Now!
            </button>
          </div>
        )}

        {/* Two Professional Play Mode Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* PLAY SOLO CARD */}
          <button
            onClick={() => {
              soundEngine.playPop();
              onChooseSolo();
            }}
            className="cartoon-card bg-gradient-to-br from-sky-500 via-blue-600 to-indigo-700 border-cyan-200 rounded-3xl p-6 sm:p-7 text-left hover:scale-[1.02] active:scale-[0.98] transition-transform flex flex-col justify-between gap-6"
          >
            <div className="space-y-3">
              <div className="w-16 h-16 rounded-2xl bg-white/20 flex items-center justify-center text-4xl shadow-inner">
                🎮
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-white flex items-center gap-2">
                <User className="w-6 h-6 text-cyan-200" /> Play Solo
              </h2>
              <p className="text-sm text-sky-100 font-bold leading-relaxed">
                {isMahnoor
                  ? '🌟 Play fun picture games, puzzles, and decorate your room all by yourself!'
                  : 'Play & practice anytime on your own — no room code, no waiting for anyone!'}
              </p>
            </div>
            <div className="w-full py-3.5 rounded-2xl bg-white/20 text-center font-black text-white text-base backdrop-blur">
              Enter Solo Playground →
            </div>
          </button>

          {/* PLAY TOGETHER (PRIVATE ROOM) CARD */}
          <button
            onClick={() => {
              soundEngine.playPop();
              setStep('together');
            }}
            className="cartoon-card bg-gradient-to-br from-emerald-500 via-teal-600 to-cyan-700 border-yellow-200 rounded-3xl p-6 sm:p-7 text-left hover:scale-[1.02] active:scale-[0.98] transition-transform flex flex-col justify-between gap-6 relative"
          >
            {liveRooms.length > 0 && (
              <span className="absolute top-4 right-4 px-3 py-1 rounded-full bg-yellow-300 text-indigo-950 text-xs font-black animate-pulse shadow">
                🔴 {liveRooms.length} Live Room
              </span>
            )}
            <div className="space-y-3">
              <div className="w-16 h-16 rounded-2xl bg-white/20 flex items-center justify-center text-4xl shadow-inner">
                👨‍👧‍👧
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-white flex items-center gap-2">
                <Users className="w-6 h-6 text-yellow-200" /> Play Together
              </h2>
              <p className="text-sm text-emerald-50 font-bold leading-relaxed">
                {isMahnoor
                  ? '👑 Play live with Baba and Maheen together in one family room!'
                  : 'Play live with Baba & Sisters (2 or 3 players)! Create a Private Room Code or Join with Code.'}
              </p>
            </div>
            <div className="w-full py-3.5 rounded-2xl bg-yellow-300 text-center font-black text-indigo-950 text-base shadow">
              Open Private Family Room →
            </div>
          </button>
        </div>
      </div>
    );
  }

  // ============================================================
  // VIEW 2: CREATE OR JOIN PRIVATE ROOM (Before entering room)
  // ============================================================
  if (!room) {
    return (
      <div className="max-w-4xl mx-auto py-4 space-y-5 animate-pop">
        <div className="flex items-center justify-between gap-2">
          <button
            onClick={() => {
              soundEngine.playPop();
              setStep('choose');
            }}
            className="px-4 py-2 rounded-2xl bg-indigo-900 border border-indigo-500/50 text-indigo-200 hover:text-white font-black text-xs flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Solo / Together
          </button>
          <span className="px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-black">
            👨‍👧‍👧 Private Family Room Hub
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* CREATE A PRIVATE ROOM */}
          <div className="cartoon-card bg-gradient-to-b from-indigo-900 to-purple-950 border-amber-300/70 rounded-3xl p-6 space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="text-4xl">✨</div>
              <h2 className="text-2xl font-black text-amber-300">Create Private Room</h2>
              <p className="text-xs sm:text-sm text-indigo-200 font-bold">
                Start a private room and get a unique <strong>Room Code (e.g. FAM-482)</strong>. Share it so Baba, Maheen &amp; Mahnoor (2 or 3 players) can join together!
              </p>
            </div>
            <button
              disabled={!connected}
              onClick={() => {
                soundEngine.playCorrect();
                onCreateWaitingRoom('adventure-park');
              }}
              className="cartoon-btn w-full py-4 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-400 border-white text-indigo-950 font-black text-base disabled:opacity-40 flex items-center justify-center gap-2"
            >
              <Sparkles className="w-5 h-5" /> Create Room &amp; Get Code
            </button>
          </div>

          {/* JOIN WITH ROOM CODE OR 1-TAP LIVE ROOM */}
          <div className="cartoon-card bg-gradient-to-b from-indigo-900 to-slate-950 border-cyan-300/70 rounded-3xl p-6 space-y-4">
            <div className="text-4xl">🔑</div>
            <h2 className="text-2xl font-black text-cyan-300">Join Private Room</h2>

            {!isMahnoor && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (joinCode.trim()) onJoinRoom(joinCode.trim());
                }}
                className="space-y-3"
              >
                <input
                  type="text"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="Enter Code e.g. FAM-482"
                  className="w-full px-4 py-3.5 rounded-2xl bg-indigo-950 border-2 border-cyan-400/70 text-white text-center text-xl font-black tracking-widest uppercase placeholder:text-indigo-500 focus:outline-none focus:border-amber-400"
                />
                <button
                  type="submit"
                  disabled={!connected || !joinCode.trim()}
                  className="cartoon-btn w-full py-3.5 rounded-2xl bg-cyan-400 border-white text-indigo-950 font-black text-base disabled:opacity-40"
                >
                  🚀 Join with Code
                </button>
              </form>
            )}

            {/* Live Open Family Rooms (1-Tap Join — zero typing for 5-year-old Mahnoor!) */}
            <div className="pt-2 border-t border-white/10 space-y-2">
              <div className="text-xs font-black text-emerald-300">
                🔥 Open Family Rooms Right Now ({liveRooms.length}):
              </div>
              {liveRooms.length === 0 ? (
                <p className="text-xs text-indigo-300 font-semibold">
                  No open room yet. Tap <strong>Create Room</strong> or wait for Baba / Maheen to open one!
                </p>
              ) : (
                liveRooms.map((lr) => (
                  <button
                    key={lr.code}
                    onClick={() => {
                      soundEngine.playCorrect();
                      onJoinRoom(lr.code);
                    }}
                    className="cartoon-btn w-full p-3.5 rounded-2xl bg-emerald-400 border-white text-indigo-950 font-black text-sm flex items-center justify-between gap-2"
                  >
                    <div className="text-left">
                      <div>
                        👑 {lr.hostName}&apos;s Room • <span className="underline">{lr.code}</span>
                      </div>
                      <div className="text-[11px] font-extrabold opacity-80">
                        {lr.gameLabel} • Players: {lr.playerNames.join(', ')} ({lr.playerNames.length}/3)
                      </div>
                    </div>
                    <span className="px-3 py-1 rounded-xl bg-indigo-950 text-yellow-300 text-xs">JOIN →</span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================
  // VIEW 3: LUDO-KING-STYLE 3-PLAYER PRIVATE WAITING ROOM!
  // ============================================================
  const allThreeSlots: { id: PlayerId; emoji: string; color: string }[] = [
    { id: 'baba', emoji: '👑', color: 'from-blue-600 to-indigo-800 border-amber-300' },
    { id: 'maheen', emoji: '🔍', color: 'from-purple-600 to-fuchsia-800 border-cyan-300' },
    { id: 'mahnoor', emoji: '🌟', color: 'from-pink-500 to-rose-700 border-yellow-300' }
  ];

  return (
    <div className="max-w-4xl mx-auto py-3 space-y-5 animate-pop">
      {/* Big Professional Room Code Banner */}
      <div className="cartoon-card bg-gradient-to-r from-indigo-900 via-purple-900 to-indigo-950 border-amber-300 rounded-3xl p-5 sm:p-6 text-center space-y-4">
        <div className="flex items-center justify-between">
          <span className="px-3 py-1 rounded-full bg-emerald-500/25 border border-emerald-300/60 text-emerald-200 text-xs font-black">
            🔒 Private Family Waiting Room
          </span>
          <button
            onClick={onLeaveRoom}
            className="px-3 py-1.5 rounded-xl bg-rose-500/25 hover:bg-rose-500/40 text-rose-200 text-xs font-black flex items-center gap-1"
          >
            <LogOut className="w-3.5 h-3.5" /> Leave Room
          </button>
        </div>

        <div>
          <p className="text-xs font-black uppercase tracking-wider text-indigo-300">Share This Room Code</p>
          <div className="text-4xl sm:text-5xl font-black tracking-[0.2em] text-amber-300 mt-1 select-all">
            {room.code}
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-2.5">
          <button
            onClick={handleCopyCode}
            className="cartoon-btn px-4 py-2 rounded-2xl bg-amber-400 border-white text-indigo-950 font-black text-xs sm:text-sm flex items-center gap-1.5"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Code Copied!' : 'Copy Room Code'}
          </button>
          <button
            onClick={handleWhatsAppShare}
            className="cartoon-btn px-4 py-2 rounded-2xl bg-emerald-400 border-white text-indigo-950 font-black text-xs sm:text-sm flex items-center gap-1.5"
          >
            <Share2 className="w-4 h-4" /> Share on WhatsApp
          </button>
        </div>
      </div>

      {/* 3-Player Live Waiting Slots (Baba, Maheen, Mahnoor) */}
      <div className="space-y-2">
        <h3 className="text-sm font-black text-indigo-200 flex items-center justify-between">
          <span>👨‍👧‍👧 Family Players in Room ({connectedCount} / 3 Joined)</span>
          <span className="text-amber-300">Host: {room.hostName}</span>
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {allThreeSlots.map((slot) => {
            const joined = room.players.find((p) => p.id === slot.id && p.connected);
            return (
              <div
                key={slot.id}
                className={`rounded-3xl p-4 border-2 transition ${
                  joined
                    ? `cartoon-card bg-gradient-to-br ${slot.color}`
                    : 'bg-indigo-950/60 border-dashed border-indigo-600 text-indigo-400'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-4xl">{slot.emoji}</span>
                  {joined ? (
                    <span className="px-2.5 py-1 rounded-full bg-emerald-400 text-indigo-950 text-xs font-black flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> {joined.ready ? 'Ready!' : 'Joined'}
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 rounded-full bg-indigo-900 text-indigo-400 text-xs font-bold flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> Waiting…
                    </span>
                  )}
                </div>
                <div className="mt-3">
                  <div className="text-lg font-black text-white">
                    {profiles[slot.id].name} {room.hostId === slot.id && <span className="text-xs text-yellow-300">(Host)</span>}
                  </div>
                  <div className="text-xs font-bold opacity-85">
                    {joined ? `⭐ ${profiles[slot.id].totalPoints} total pts` : `Enter ${room.code} to join`}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Choose Which Game to Play Together (Core Games + Baba's Custom AI Games!) */}
      <div className="rounded-3xl bg-indigo-900/80 border-2 border-indigo-400/40 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-black text-white">
            🎮 Selected Game: <span className="text-amber-300">{room.gameLabel}</span>
          </h3>
          {!isHost && (
            <span className="text-xs font-bold text-indigo-300">
              {room.hostName} chooses the game for everyone
            </span>
          )}
        </div>

        {/* Custom AI Games created by Baba — shown as first-class selectable Game Cards! */}
        {aiApproved.length > 0 && (
          <div className="space-y-2">
            <div className="text-[11px] font-black uppercase tracking-wider text-fuchsia-300">
              ✨ Custom AI Games ({aiApproved.length})
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {aiApproved.map((item) => {
                const payload = (room.gamePayload || {}) as Record<string, unknown>;
                const isSelectedAi =
                  payload.selectedAdventureId === item.id ||
                  payload.selectedAiQuizId === item.id ||
                  payload.aiQuizTopic === item.title;
                return (
                  <button
                    key={item.id}
                    disabled={!isHost}
                    onClick={() => {
                      soundEngine.playPop();
                      onSelectRoomAiGame(item);
                    }}
                    className={`rounded-2xl p-3 text-left border-2 transition flex items-center gap-3 ${
                      isSelectedAi
                        ? 'bg-gradient-to-r from-fuchsia-600 to-amber-500 border-yellow-200 text-white scale-[1.02] shadow-lg ring-2 ring-yellow-300/60'
                        : 'bg-indigo-950/90 border-fuchsia-500/40 text-indigo-100 hover:border-fuchsia-300 disabled:opacity-75'
                    }`}
                  >
                    <span className="text-3xl shrink-0">{item.type === 'quiz' ? '🎯' : '🔍'}</span>
                    <div className="min-w-0">
                      <div className="text-xs font-black truncate">{item.title}</div>
                      <div className="text-[10px] font-bold opacity-85">
                        {item.type === 'quiz' ? `AI Quiz • ${item.questions.length} Qs` : `AI Adventure • ${item.stages.length} Stages`}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 7 Built-In Game Worlds */}
        <div className="space-y-2">
          <div className="text-[11px] font-black uppercase tracking-wider text-cyan-300">
            🌍 Built-In Family Worlds
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
            {ZONES.map((z) => {
              const payload = (room.gamePayload || {}) as Record<string, unknown>;
              const hasCustomAiSelected = Boolean(payload.selectedAdventureId || payload.selectedAiQuizId || payload.aiQuizTopic);
              const active = !hasCustomAiSelected && room.zone === z.id;
              return (
                <button
                  key={z.id}
                  disabled={!isHost}
                  onClick={() => {
                    soundEngine.playPop();
                    onSelectRoomZone(z.id);
                  }}
                  className={`rounded-2xl p-2.5 flex flex-col items-center gap-1 border-2 transition ${
                    active
                      ? `bg-gradient-to-b ${z.colorFrom} ${z.colorTo} border-yellow-200 text-white scale-[1.04] shadow-lg`
                      : 'bg-indigo-950/80 border-indigo-700 text-indigo-300 hover:border-indigo-400 disabled:opacity-70'
                  }`}
                >
                  <span className="text-3xl">{z.emoji}</span>
                  <span className="text-[11px] font-black text-center leading-tight">{z.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Giant Start / Ready Footer Button */}
      {isHost ? (
        <button
          onClick={() => {
            soundEngine.playVictory();
            onLaunchRoomGame();
          }}
          className="cartoon-btn w-full py-4 sm:py-5 rounded-3xl bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 border-white text-indigo-950 font-black text-base sm:text-xl flex items-center justify-center gap-3 shadow-2xl"
        >
          <Play className="w-6 h-6 fill-current shrink-0" />
          <span>
            START {room.gameLabel.replace(/^[^\w]+/, '').toUpperCase()} ({connectedCount}{' '}
            {connectedCount === 1 ? 'Player' : 'Players'})
          </span>
        </button>
      ) : (
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={() => {
              soundEngine.playPop();
              onToggleReady();
            }}
            className={`cartoon-btn flex-1 py-4 rounded-3xl border-white font-black text-base flex items-center justify-center gap-2 ${
              myRoomPlayer?.ready ? 'bg-emerald-400 text-indigo-950' : 'bg-amber-400 text-indigo-950'
            }`}
          >
            <CheckCircle2 className="w-5 h-5" />
            {myRoomPlayer?.ready
              ? `✅ Ready! Waiting for ${room.hostName} to press START…`
              : 'Tap to Mark Ready!'}
          </button>
        </div>
      )}
    </div>
  );
};

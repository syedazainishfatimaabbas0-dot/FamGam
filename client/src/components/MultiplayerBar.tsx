import React, { useState } from 'react';
import { Copy, Check, Shuffle, Users, Wifi, WifiOff, LogOut, Sparkles, BellRing, DoorOpen } from 'lucide-react';
import type { LiveRoomSummary, PlayerId, RoomState } from '../types';
import { soundEngine } from '../utils/sound';

interface MultiplayerBarProps {
  activePlayer: PlayerId;
  room: RoomState | null;
  liveRooms: LiveRoomSummary[];
  connected: boolean;
  onOpenRoomHub: () => void;
  onReturnToWaitingRoom: () => void;
  onJoinRoom: (code: string) => void;
  onLeaveRoom: () => void;
  onSurpriseShuffle: () => void;
}

export const MultiplayerBar: React.FC<MultiplayerBarProps> = ({
  activePlayer,
  room,
  liveRooms,
  connected,
  onOpenRoomHub,
  onReturnToWaitingRoom,
  onJoinRoom,
  onLeaveRoom,
  onSurpriseShuffle
}) => {
  const isBaba = activePlayer === 'baba';
  const isMahnoor = activePlayer === 'mahnoor';
  const isRoomHost = room ? room.hostId === activePlayer : false;
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!room) return;
    navigator.clipboard?.writeText(room.code).catch(() => {});
    soundEngine.playPop();
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  // Show glowing 1-tap invite ONLY when another family member has an active room you're not in yet
  const otherLiveRooms = liveRooms.filter((r) => !room || r.code !== room.code);
  const inviteBannerRoom =
    otherLiveRooms.find((r) => r.hostId === 'baba' || r.playerIds.includes('baba')) ||
    otherLiveRooms[0] ||
    null;

  return (
    <div className="space-y-2.5">
      {/* Instant 1-Tap Live Family Room Invite Banner */}
      {inviteBannerRoom && (
        <div className="cartoon-card bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 border-yellow-200 rounded-3xl p-3.5 sm:p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-pop shadow-xl">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-indigo-950/30 flex items-center justify-center shrink-0 animate-bounce text-2xl">
              {isMahnoor ? '👑' : <BellRing className="w-6 h-6 text-yellow-200" />}
            </div>
            <div>
              <div className="text-indigo-950 font-black text-sm sm:text-base leading-tight">
                👑 {inviteBannerRoom.hostName} opened Room {inviteBannerRoom.code} ({inviteBannerRoom.gameLabel})!
              </div>
              {!isMahnoor && (
                <div className="text-indigo-950/85 font-extrabold text-xs mt-0.5">
                  In room: {inviteBannerRoom.playerNames.join(', ')} ({inviteBannerRoom.playerNames.length}/3)
                </div>
              )}
            </div>
          </div>
          <button
            onClick={() => {
              soundEngine.playCorrect();
              onJoinRoom(inviteBannerRoom.code);
            }}
            className="cartoon-btn w-full sm:w-auto px-5 py-2.5 rounded-2xl bg-yellow-300 border-white text-indigo-950 font-black text-sm shrink-0 hover:bg-yellow-200"
          >
            🚀 {isMahnoor ? 'PLAY WITH FAMILY!' : `Join Room ${inviteBannerRoom.code}`}
          </button>
        </div>
      )}

      {/* Compact Professional Status Strip */}
      <div className="rounded-3xl bg-indigo-900/75 border-2 border-indigo-400/40 px-3.5 py-2.5 backdrop-blur flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold ${
              connected
                ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40'
                : 'bg-amber-500/20 text-amber-200 border border-amber-400/40'
            }`}
          >
            {connected ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            {room ? 'Together Mode' : 'Solo Mode'}
          </span>

          {room ? (
            <>
              <button
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400 text-indigo-950 font-black text-xs shadow hover:bg-amber-300"
                title="Copy Private Room Code"
              >
                🔒 {room.code}
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              </button>

              <div className="flex flex-wrap items-center gap-1.5">
                {room.players.map((p) => (
                  <span
                    key={p.id}
                    className={`px-2.5 py-1 rounded-full text-xs font-extrabold flex items-center gap-1 ${
                      p.connected
                        ? 'bg-indigo-800 text-white border border-indigo-400/50'
                        : 'bg-slate-800 text-slate-400 border border-slate-600'
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${p.connected ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                    {p.name} ({p.score})
                  </span>
                ))}
              </div>
            </>
          ) : (
            <span className="text-xs font-bold text-indigo-200">
              {isMahnoor ? '🌟 Playing Solo — Tap any picture!' : 'Playing Solo — No room code needed'}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {room ? (
            <>
              {isRoomHost && (
                <button
                  onClick={() => {
                    soundEngine.playPop();
                    onReturnToWaitingRoom();
                  }}
                  className="px-3 py-1.5 rounded-xl bg-cyan-400 text-indigo-950 font-black text-xs flex items-center gap-1"
                >
                  <DoorOpen className="w-3.5 h-3.5" /> Switch Game (Room Lobby)
                </button>
              )}
              {isBaba && (
                <button
                  onClick={() => {
                    soundEngine.playShuffle();
                    onSurpriseShuffle();
                  }}
                  className="px-3 py-1.5 rounded-xl bg-amber-400 text-indigo-950 font-black text-xs flex items-center gap-1"
                >
                  <Shuffle className="w-3.5 h-3.5" /> Shuffle
                </button>
              )}
              <button
                onClick={onLeaveRoom}
                className="px-3 py-1.5 rounded-xl bg-rose-500/25 hover:bg-rose-500/40 text-rose-200 font-black text-xs flex items-center gap-1"
              >
                <LogOut className="w-3.5 h-3.5" /> Leave
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => {
                  soundEngine.playPop();
                  onOpenRoomHub();
                }}
                className="cartoon-btn px-3.5 py-1.5 rounded-xl bg-emerald-400 border-white text-indigo-950 font-black text-xs flex items-center gap-1.5"
              >
                <Users className="w-3.5 h-3.5" />
                👨‍👧‍👧 Play Together (Room Code)
              </button>
              {isBaba && (
                <button
                  onClick={() => {
                    soundEngine.playShuffle();
                    onSurpriseShuffle();
                  }}
                  className="cartoon-btn px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-pink-400 border-white text-indigo-950 font-black text-xs flex items-center gap-1"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  <span>Random Game</span>
                  <Sparkles className="w-3.5 h-3.5" />
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { Trophy, Users, Shuffle, Medal, Crown, Flame } from 'lucide-react';
import type { HistoryEntry, PlayerId, PlayerProfile, RoomState } from '../../types';
import { soundEngine } from '../../utils/sound';

interface FamilyArenaGameProps {
  activePlayer: PlayerId;
  profiles: Record<PlayerId, PlayerProfile>;
  room: RoomState | null;
  history: HistoryEntry[];
  onSurpriseShuffle: () => void;
  onAwardQuickPoint: (playerId: PlayerId, pts: number) => void;
}

const TEAM_CHALLENGES = [
  '⚡ Girls vs Baba: Maheen & Mahnoor team up to invent a secret handshake in 30 seconds — Baba tries to copy it!',
  '🤝 Family Co-Op Mission: Together name 5 countries, 5 animals, and 5 fruits in 60 seconds!',
  '🏆 Crown Match: Jump into Quiz Arena and beat the family high score of 120 points!',
  '🎨 Creative Battle: Baba draws an animal in Creative Studio — first daughter to guess gets +30 bonus stars!',
  '🔍 Detective Sprint: Complete any Mystery Island rescue together with zero hints!'
];

export const FamilyArenaGame: React.FC<FamilyArenaGameProps> = ({
  activePlayer,
  profiles,
  room,
  history,
  onSurpriseShuffle,
  onAwardQuickPoint
}) => {
  const [teamMode, setTeamMode] = useState<'individual' | 'girls-vs-baba' | 'coop'>('individual');
  const [challengeIdx, setChallengeIdx] = useState(0);

  const sorted = Object.values(profiles).sort((a, b) => b.weeklyPoints - a.weeklyPoints);
  const girlsTotal = (profiles.maheen?.weeklyPoints || 0) + (profiles.mahnoor?.weeklyPoints || 0);
  const babaTotal = (profiles.baba?.weeklyPoints || 0) * 2; // balanced 1v2 multiplier

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-yellow-500/20 to-amber-500/20 border-2 border-yellow-400/60 rounded-3xl p-4">
        <div>
          <h2 className="text-2xl font-black text-amber-300 flex items-center gap-2">🏆 Family Arena</h2>
          <p className="text-xs text-amber-100/90 font-semibold">
            Baba vs Maheen vs Mahnoor • Weekly Tournaments • Team Missions &amp; Trophy Room!
          </p>
        </div>
        <button
          onClick={() => {
            soundEngine.playShuffle();
            onSurpriseShuffle();
          }}
          className="cartoon-btn px-4 py-2.5 rounded-2xl bg-amber-400 border-amber-200 text-indigo-950 font-black text-sm flex items-center gap-2"
        >
          <Shuffle className="w-4 h-4" />
          Shuffle Tournament Round!
        </button>
      </div>

      {/* Mode Pills */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'individual', label: '👑 Baba vs Maheen vs Mahnoor' },
          { id: 'girls-vs-baba', label: '⚡ Team Girls vs Baba' },
          { id: 'coop', label: '🤝 All-Together Family Team' }
        ].map((m) => (
          <button
            key={m.id}
            onClick={() => {
              soundEngine.playPop();
              setTeamMode(m.id as 'individual' | 'girls-vs-baba' | 'coop');
            }}
            className={`px-4 py-2 rounded-2xl font-black text-xs sm:text-sm ${
              teamMode === m.id ? 'bg-amber-400 text-indigo-950' : 'bg-indigo-900 text-indigo-200 border border-indigo-500/40'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* Leaderboard Cards */}
      {teamMode === 'girls-vs-baba' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="cartoon-card bg-gradient-to-br from-purple-700 to-pink-700 border-yellow-300 rounded-3xl p-5 text-center space-y-2">
            <span className="text-4xl">🔍🌟</span>
            <h3 className="text-2xl font-black text-white">Team Maheen &amp; Mahnoor</h3>
            <p className="text-4xl font-black text-yellow-300">{girlsTotal} pts</p>
            <p className="text-xs text-pink-100 font-bold">Combined Weekly Power!</p>
          </div>
          <div className="cartoon-card bg-gradient-to-br from-blue-700 to-indigo-800 border-amber-300 rounded-3xl p-5 text-center space-y-2">
            <span className="text-4xl">👑</span>
            <h3 className="text-2xl font-black text-white">Team Baba (2× Boss Mode)</h3>
            <p className="text-4xl font-black text-amber-300">{babaTotal} pts</p>
            <p className="text-xs text-blue-100 font-bold">Balanced 1 vs 2 Tournament Score</p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {sorted.map((p, rank) => (
            <div
              key={p.id}
              className={`cartoon-card rounded-3xl p-5 space-y-3 ${
                rank === 0
                  ? 'bg-gradient-to-br from-amber-500/40 to-indigo-900 border-amber-300'
                  : 'bg-indigo-900/90 border-indigo-400/50'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-2xl font-black text-amber-300 flex items-center gap-1">
                  {rank === 0 ? <Crown className="w-6 h-6" /> : <Medal className="w-5 h-5" />} #{rank + 1}
                </span>
                <span className="text-xs font-black px-2.5 py-1 rounded-full bg-indigo-950 text-cyan-300">
                  {p.gamesPlayed} games
                </span>
              </div>
              <div>
                <h3 className="text-2xl font-black text-white">{p.name}</h3>
                <p className="text-xs text-indigo-200 font-bold">{p.title}</p>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-3xl font-black text-amber-300">{p.weeklyPoints}</span>
                <span className="text-xs font-bold text-indigo-200">Total: {p.totalPoints} pts</span>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {p.badges.map((b) => (
                  <span key={b} className="px-2.5 py-1 rounded-full bg-white/15 text-xs font-extrabold text-white">
                    {b}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Live Shuffled Mission Card */}
      <div className="cartoon-card bg-indigo-900/90 border-amber-400/60 rounded-3xl p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-lg font-black text-amber-300 flex items-center gap-2">
            <Flame className="w-5 h-5" /> Bonus Family Mission
          </h3>
          <button
            onClick={() => {
              soundEngine.playShuffle();
              setChallengeIdx((i) => (i + 1) % TEAM_CHALLENGES.length);
            }}
            className="px-3 py-1.5 rounded-xl bg-amber-400 text-indigo-950 font-black text-xs flex items-center gap-1"
          >
            <Shuffle className="w-3.5 h-3.5" /> Shuffle Mission
          </button>
        </div>
        <p className="text-white font-extrabold text-base">{TEAM_CHALLENGES[challengeIdx]}</p>
        {activePlayer === 'baba' ? (
          <div className="flex flex-wrap gap-2 pt-1">
            {(['maheen', 'mahnoor', 'baba'] as PlayerId[]).map((pid) => (
              <button
                key={pid}
                onClick={() => {
                  soundEngine.playCorrect();
                  onAwardQuickPoint(pid, 30);
                }}
                className="cartoon-btn px-3.5 py-1.5 rounded-xl bg-emerald-400 border-emerald-200 text-indigo-950 font-black text-xs capitalize"
              >
                👑 Award +30 ⭐ {pid}
              </button>
            ))}
          </div>
        ) : (
          <p className="text-xs font-bold text-amber-200/90">
            👑 Complete this mission with Baba to earn +30 Bonus Stars!
          </p>
        )}
      </div>

      {/* Live Room Standings if in multiplayer */}
      {room && (
        <div className="rounded-3xl bg-emerald-950/60 border border-emerald-400/40 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-emerald-200 font-black text-sm">
            <Users className="w-4 h-4" /> Live Room {room.code} Scores:
          </div>
          <div className="flex flex-wrap gap-2">
            {room.players.map((p) => (
              <span key={p.id} className="px-3 py-1 rounded-full bg-emerald-500/20 text-white font-black text-xs">
                {p.name}: {p.score} pts
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Recent Family History */}
      <div className="rounded-3xl bg-indigo-900/60 border border-indigo-400/30 p-5 space-y-3">
        <h3 className="text-base font-black text-indigo-200 flex items-center gap-2">
          <Trophy className="w-4 h-4 text-amber-300" /> Recent Family Matches
        </h3>
        <div className="space-y-2 max-h-56 overflow-y-auto">
          {history.slice(0, 8).map((h) => (
            <div key={h.id} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-indigo-950/80 text-xs">
              <div>
                <span className="font-black text-white">{h.gameName}</span>
                <span className="text-indigo-300 ml-2">({h.zone})</span>
              </div>
              <span className="font-black text-amber-300">🏆 {h.winner}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

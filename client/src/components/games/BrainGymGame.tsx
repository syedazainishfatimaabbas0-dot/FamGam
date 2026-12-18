import React, { useEffect, useMemo, useState } from 'react';
import { Shuffle, Volume2, Sparkles, CheckCircle2 } from 'lucide-react';
import { MEMORY_ICON_POOLS, ODD_ONE_OUT_PUZZLES, PATTERN_PUZZLES } from '../../data/gameContent';
import type { PlayerId, RoomState } from '../../types';
import { makeFreshSeed, seededShuffle } from '../../utils/shuffle';
import { getServerBaseUrl } from '../../utils/socket';
import { soundEngine } from '../../utils/sound';

interface BrainGymGameProps {
  activePlayer: PlayerId;
  room: RoomState | null;
  onRequestShuffle: () => void;
  onSyncRoomState: (roundIndex: number | undefined, payload: Record<string, unknown>) => void;
  onSubmitAnswer: (roundIndex: number, answerIndex: number, isCorrect: boolean, pointsDelta: number) => void;
  onFinishSession: (score: number, gameName: string) => void;
}

interface MemCard {
  uid: number;
  icon: string;
  flipped: boolean;
  matched: boolean;
}

export const BrainGymGame: React.FC<BrainGymGameProps> = ({
  activePlayer,
  room,
  onRequestShuffle,
  onSyncRoomState,
  onSubmitAnswer,
  onFinishSession
}) => {
  const [localSubGame, setLocalSubGame] = useState<'memory' | 'odd' | 'pattern'>('odd');
  const [theme, setTheme] = useState<'animals' | 'treats' | 'space'>('animals');
  const [seed, setSeed] = useState(room?.shuffleSeed || makeFreshSeed());
  const [aiOddList, setAiOddList] = useState<typeof ODD_ONE_OUT_PUZZLES>([]);
  const [aiPatList, setAiPatList] = useState<typeof PATTERN_PUZZLES>([]);
  const [aiLoading, setAiLoading] = useState(false);

  const payload = (room?.gamePayload || {}) as Record<string, unknown>;
  const roomAiBrain = payload['aiDeck_brain-gym'] as
    | { oddOneOut?: typeof ODD_ONE_OUT_PUZZLES; patterns?: typeof PATTERN_PUZZLES }
    | undefined;
  const subGame: 'memory' | 'odd' | 'pattern' =
    room && (payload.subGame === 'memory' || payload.subGame === 'odd' || payload.subGame === 'pattern')
      ? payload.subGame
      : localSubGame;

  // Memory Match state
  const pairCount = activePlayer === 'mahnoor' && !room ? 4 : 6;
  const [cards, setCards] = useState<MemCard[]>([]);
  const [openIndices, setOpenIndices] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);

  // Odd One Out state (uses live AI-shuffled deck when generated!)
  const oddDeck = useMemo(() => {
    if (roomAiBrain?.oddOneOut?.length) return roomAiBrain.oddOneOut;
    if (aiOddList.length) return aiOddList;
    return seededShuffle(ODD_ONE_OUT_PUZZLES, room?.shuffleSeed || seed);
  }, [roomAiBrain, aiOddList, room?.shuffleSeed, seed]);
  const [localOddIdx, setLocalOddIdx] = useState(0);
  const oddIdx = room && typeof payload.oddIdx === 'number' ? payload.oddIdx : localOddIdx;
  const [oddPicked, setOddPicked] = useState<number | null>(null);
  const [oddScore, setOddScore] = useState(0);

  // Pattern Rush state (uses live AI-shuffled deck when generated!)
  const patDeck = useMemo(() => {
    if (roomAiBrain?.patterns?.length) return roomAiBrain.patterns;
    if (aiPatList.length) return aiPatList;
    return seededShuffle(PATTERN_PUZZLES, room?.shuffleSeed || seed);
  }, [roomAiBrain, aiPatList, room?.shuffleSeed, seed]);
  const [localPatIdx, setLocalPatIdx] = useState(0);
  const patIdx = room && typeof payload.patIdx === 'number' ? payload.patIdx : localPatIdx;
  const [patPicked, setPatPicked] = useState<number | null>(null);
  const [patScore, setPatScore] = useState(0);

  useEffect(() => {
    setOddPicked(null);
  }, [oddIdx, room?.shuffleSeed]);

  useEffect(() => {
    setPatPicked(null);
  }, [patIdx, room?.shuffleSeed]);

  useEffect(() => {
    const pool = seededShuffle(MEMORY_ICON_POOLS[theme], (room?.shuffleSeed || seed) + 7).slice(0, pairCount);
    const doubled = seededShuffle([...pool, ...pool], (room?.shuffleSeed || seed) + 99);
    setCards(doubled.map((icon, idx) => ({ uid: idx, icon, flipped: false, matched: false })));
    setOpenIndices([]);
    setMoves(0);
  }, [theme, pairCount, seed, room?.shuffleSeed]);

  const handleShuffle = async () => {
    soundEngine.playShuffle();
    setAiLoading(true);
    try {
      const res = await fetch(`${getServerBaseUrl()}/api/ai/shuffle-game`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gameType: 'brain-gym', playerId: activePlayer, roomCode: room?.code })
      });
      if (res.ok) {
        const json = await res.json();
        if (json.ok && json.data) {
          if (Array.isArray(json.data.oddOneOut) && json.data.oddOneOut.length) setAiOddList(json.data.oddOneOut);
          if (Array.isArray(json.data.patterns) && json.data.patterns.length) setAiPatList(json.data.patterns);
          setLocalOddIdx(0);
          setOddPicked(null);
          setLocalPatIdx(0);
          setPatPicked(null);
          setSeed(makeFreshSeed());
          soundEngine.playCorrect();
          return;
        }
      }
    } catch {
      // fallback below
    } finally {
      setAiLoading(false);
    }

    if (room) onRequestShuffle();
    else setSeed(makeFreshSeed());
    setLocalOddIdx(0);
    setOddPicked(null);
    setLocalPatIdx(0);
    setPatPicked(null);
  };

  const handleCardFlip = (idx: number) => {
    if (openIndices.length >= 2 || cards[idx].flipped || cards[idx].matched) return;
    soundEngine.playPop();
    const updated = cards.map((c, i) => (i === idx ? { ...c, flipped: true } : c));
    setCards(updated);
    const nextOpen = [...openIndices, idx];
    setOpenIndices(nextOpen);

    if (nextOpen.length === 2) {
      setMoves((m) => m + 1);
      const [a, b] = nextOpen;
      if (updated[a].icon === updated[b].icon) {
        soundEngine.playCorrect();
        const matchedDeck = updated.map((c, i) => (i === a || i === b ? { ...c, matched: true } : c));
        setCards(matchedDeck);
        setOpenIndices([]);
        if (matchedDeck.every((c) => c.matched)) {
          const pts = Math.max(40, 120 - moves * 5);
          setTimeout(() => onFinishSession(pts, 'Brain Gym: Memory Match'), 450);
        }
      } else {
        setTimeout(() => {
          setCards((prev) => prev.map((c, i) => (i === a || i === b ? { ...c, flipped: false } : c)));
          setOpenIndices([]);
        }, 750);
      }
    }
  };

  const currentOdd = oddDeck[oddIdx % oddDeck.length];
  const currentPat = patDeck[patIdx % patDeck.length];

  const connectedPlayers = room ? room.players.filter((p) => p.connected) : [];
  const oddRoundKey = 1000 + oddIdx;
  const patRoundKey = 2000 + patIdx;
  const oddWaiting = connectedPlayers.filter((p) => !p.lastAnswer || p.lastAnswer.roundIndex !== oddRoundKey);
  const patWaiting = connectedPlayers.filter((p) => !p.lastAnswer || p.lastAnswer.roundIndex !== patRoundKey);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-cyan-500/20 to-blue-500/20 border-2 border-cyan-400/50 rounded-3xl p-4">
        <div>
          <h2 className="text-2xl font-black text-cyan-300">🧠 Brain Gym</h2>
          <p className="text-xs text-cyan-100/90 font-semibold">
            Memory Match, Odd One Out &amp; Pattern Puzzles — freshly shuffled every tap!
          </p>
        </div>
        <button
          onClick={handleShuffle}
          disabled={aiLoading}
          className="cartoon-btn px-4 py-2.5 rounded-2xl bg-cyan-400 border-cyan-200 text-indigo-950 font-black text-sm flex items-center gap-2 disabled:opacity-60"
        >
          <Shuffle className="w-4 h-4" />
          {aiLoading ? 'AI Generating Puzzles…' : '✨ AI Shuffle Brain Puzzles'}
        </button>
      </div>

      {/* Subgame selector */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'memory', label: '🃏 Memory Match' },
          { id: 'odd', label: '👀 Odd One Out' },
          { id: 'pattern', label: '🔷 Pattern & Shapes' }
        ].map((g) => (
          <button
            key={g.id}
            onClick={() => {
              soundEngine.playPop();
              const nextG = g.id as 'memory' | 'odd' | 'pattern';
              setLocalSubGame(nextG);
              if (room) onSyncRoomState(undefined, { subGame: nextG });
            }}
            className={`px-4 py-2 rounded-2xl font-black text-sm ${
              subGame === g.id ? 'bg-cyan-400 text-indigo-950' : 'bg-indigo-900 text-indigo-200 border border-indigo-500/40'
            }`}
          >
            {g.label}
          </button>
        ))}
      </div>

      {subGame === 'memory' && (
        <div className="cartoon-card bg-indigo-900/90 border-cyan-400/60 rounded-3xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-2">
              {(['animals', 'treats', 'space'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTheme(t)}
                  className={`px-3 py-1 rounded-xl text-xs font-black capitalize ${
                    theme === t ? 'bg-amber-400 text-indigo-950' : 'bg-indigo-800 text-indigo-200'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            <span className="text-xs font-black text-cyan-200">Moves: {moves}</span>
          </div>

          <div className={`grid gap-3 ${pairCount === 4 ? 'grid-cols-4' : 'grid-cols-3 sm:grid-cols-4'}`}>
            {cards.map((card, idx) => (
              <button
                key={card.uid}
                onClick={() => handleCardFlip(idx)}
                className={`cartoon-btn aspect-square rounded-2xl flex items-center justify-center text-4xl sm:text-5xl transition-all duration-200 ${
                  card.matched
                    ? 'bg-emerald-500/80 border-emerald-200 scale-95'
                    : card.flipped
                      ? 'bg-white border-amber-300'
                      : 'bg-gradient-to-br from-cyan-500 to-indigo-600 border-cyan-200 hover:scale-[1.03]'
                }`}
              >
                {card.flipped || card.matched ? card.icon : '❓'}
              </button>
            ))}
          </div>
        </div>
      )}

      {subGame === 'odd' && currentOdd && (
        <div className="cartoon-card bg-indigo-900/90 border-cyan-400/60 rounded-3xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-black text-white">👀 Tap the Odd One Out! (Score: {oddScore})</h3>
            <button
              onClick={() => soundEngine.speak(currentOdd.audioText)}
              className="px-3 py-1.5 rounded-full bg-pink-500 text-white text-xs font-black flex items-center gap-1"
            >
              <Volume2 className="w-4 h-4" /> Listen
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {currentOdd.items.map((item, idx) => {
              const isOdd = idx === currentOdd.oddIndex;
              return (
                <button
                  key={idx}
                  disabled={oddPicked !== null}
                  onClick={() => {
                    setOddPicked(idx);
                    if (isOdd) {
                      soundEngine.playCorrect();
                      setOddScore((s) => s + 20);
                    } else {
                      soundEngine.playWrong();
                    }
                    onSubmitAnswer(oddRoundKey, idx, isOdd, isOdd ? 20 : 0);
                  }}
                  className={`cartoon-btn p-5 rounded-3xl font-black text-xl sm:text-2xl ${
                    oddPicked !== null && isOdd
                      ? 'bg-emerald-400 border-white text-indigo-950'
                      : oddPicked === idx
                        ? 'bg-rose-500 border-rose-200 text-white'
                        : 'bg-indigo-800 border-cyan-400/60 text-white hover:bg-indigo-700'
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>

          {oddPicked !== null && (
            <div className="space-y-3 animate-pop">
              <p className="p-3 rounded-2xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 font-bold text-sm flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 shrink-0" /> {currentOdd.reason}
              </p>
              {room && oddWaiting.length > 0 ? (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="px-4 py-2.5 rounded-2xl bg-amber-400/20 border border-amber-300/60 text-amber-200 font-black text-xs animate-pulse">
                    ⏳ Waiting for {oddWaiting.map((p) => p.name).join(' & ')} to solve…
                  </div>
                  {activePlayer === 'baba' && (
                    <button
                      onClick={() => {
                        onSyncRoomState(undefined, { oddIdx: oddIdx + 1 });
                        setOddPicked(null);
                      }}
                      className="px-3 py-2 rounded-xl bg-indigo-800 text-indigo-200 text-xs font-bold"
                    >
                      👑 Baba Skip →
                    </button>
                  )}
                </div>
              ) : (
                <button
                  onClick={() => {
                    if (room) onSyncRoomState(undefined, { oddIdx: oddIdx + 1 });
                    else setLocalOddIdx((i) => i + 1);
                    setOddPicked(null);
                  }}
                  className="cartoon-btn w-full py-3 rounded-2xl bg-cyan-400 border-cyan-200 text-indigo-950 font-black"
                >
                  {room ? '✅ Everyone Solved! Next Odd One Out →' : 'Next Odd One Out →'}
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {subGame === 'pattern' && currentPat && (
        <div className="cartoon-card bg-indigo-900/90 border-cyan-400/60 rounded-3xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-black text-white">🔷 Complete the Pattern! (Score: {patScore})</h3>
            <span className="text-xs font-bold text-amber-300">Hint: {currentPat.hint}</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 py-4 bg-indigo-950/80 rounded-2xl px-3">
            {currentPat.sequence.map((sym, i) => (
              <span
                key={i}
                className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center text-2xl sm:text-3xl font-black ${
                  sym === '?' ? 'bg-amber-400 text-indigo-950 animate-pulse' : 'bg-indigo-800 text-white'
                }`}
              >
                {sym}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-4 gap-3">
            {currentPat.options.map((opt, idx) => {
              const isRight = idx === currentPat.correctIndex;
              return (
                <button
                  key={idx}
                  disabled={patPicked !== null}
                  onClick={() => {
                    setPatPicked(idx);
                    if (isRight) {
                      soundEngine.playCorrect();
                      setPatScore((s) => s + 25);
                    } else {
                      soundEngine.playWrong();
                    }
                    onSubmitAnswer(patRoundKey, idx, isRight, isRight ? 25 : 0);
                  }}
                  className={`cartoon-btn py-4 rounded-2xl text-3xl font-black ${
                    patPicked !== null && isRight
                      ? 'bg-emerald-400 border-white text-indigo-950'
                      : patPicked === idx
                        ? 'bg-rose-500 border-rose-200 text-white'
                        : 'bg-indigo-800 border-indigo-400 text-white hover:bg-indigo-700'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>

          {patPicked !== null && (
            room && patWaiting.length > 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="px-4 py-2.5 rounded-2xl bg-amber-400/20 border border-amber-300/60 text-amber-200 font-black text-xs animate-pulse">
                  ⏳ Waiting for {patWaiting.map((p) => p.name).join(' & ')} to solve…
                </div>
                {activePlayer === 'baba' && (
                  <button
                    onClick={() => {
                      onSyncRoomState(undefined, { patIdx: patIdx + 1 });
                      setPatPicked(null);
                    }}
                    className="px-3 py-2 rounded-xl bg-indigo-800 text-indigo-200 text-xs font-bold"
                  >
                    👑 Baba Skip →
                  </button>
                )}
              </div>
            ) : (
              <button
                onClick={() => {
                  if (room) onSyncRoomState(undefined, { patIdx: patIdx + 1 });
                  else setLocalPatIdx((i) => i + 1);
                  setPatPicked(null);
                }}
                className="cartoon-btn w-full py-3 rounded-2xl bg-cyan-400 border-cyan-200 text-indigo-950 font-black flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4" /> {room ? '✅ Everyone Solved! Next Pattern →' : 'Next Pattern Puzzle →'}
              </button>
            )
          )}
        </div>
      )}
    </div>
  );
};

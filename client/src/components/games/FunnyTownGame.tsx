import React, { useEffect, useMemo, useState } from 'react';
import { Shuffle, Volume2, Timer, Laugh, Award } from 'lucide-react';
import { FUNNY_PARTY_CARDS, GUESS_THE_SOUND_ITEMS } from '../../data/gameContent';
import type { PlayerId, RoomState } from '../../types';
import { makeFreshSeed, seededShuffle } from '../../utils/shuffle';
import { getServerBaseUrl } from '../../utils/socket';
import { soundEngine } from '../../utils/sound';

interface FunnyTownGameProps {
  activePlayer: PlayerId;
  room: RoomState | null;
  onRequestShuffle: () => void;
  onSyncRoomState: (roundIndex: number | undefined, payload: Record<string, unknown>) => void;
  onSubmitAnswer: (roundIndex: number, answerIndex: number, isCorrect: boolean, pointsDelta: number) => void;
  onAwardQuickPoint: (playerId: PlayerId, pts: number) => void;
}

export const FunnyTownGame: React.FC<FunnyTownGameProps> = ({
  activePlayer,
  room,
  onRequestShuffle,
  onSyncRoomState,
  onSubmitAnswer,
  onAwardQuickPoint
}) => {
  const [localTab, setLocalTab] = useState<'sound' | 'party'>('sound');
  const [seed, setSeed] = useState(room?.shuffleSeed || makeFreshSeed());
  const [aiPartyCards, setAiPartyCards] = useState<typeof FUNNY_PARTY_CARDS>([]);
  const [aiLoading, setAiLoading] = useState(false);

  const payload = (room?.gamePayload || {}) as Record<string, unknown>;
  const roomAiParty = (payload['aiDeck_funny-town'] as { cards?: typeof FUNNY_PARTY_CARDS } | undefined)?.cards;
  const tab: 'sound' | 'party' = room && (payload.tab === 'sound' || payload.tab === 'party') ? payload.tab : localTab;

  // Guess the Sound state (synced!)
  const soundDeck = useMemo(() => seededShuffle(GUESS_THE_SOUND_ITEMS, room?.shuffleSeed || seed), [room?.shuffleSeed, seed]);
  const [localSoundIdx, setLocalSoundIdx] = useState(0);
  const soundIdx = room && typeof payload.soundIdx === 'number' ? payload.soundIdx : localSoundIdx;
  const [soundPicked, setSoundPicked] = useState<number | null>(null);
  const [soundScore, setSoundScore] = useState(0);

  // Party Prompt Deck state (uses live AI-shuffled deck when generated!)
  const partyDeck = useMemo(() => {
    if (roomAiParty && roomAiParty.length > 0) return roomAiParty;
    if (aiPartyCards.length > 0) return aiPartyCards;
    return seededShuffle(FUNNY_PARTY_CARDS, room?.shuffleSeed || seed);
  }, [roomAiParty, aiPartyCards, room?.shuffleSeed, seed]);
  const [localPartyIdx, setLocalPartyIdx] = useState(0);
  const partyIdx = room && typeof payload.partyIdx === 'number' ? payload.partyIdx : localPartyIdx;
  const [countdown, setCountdown] = useState<number | null>(null);

  useEffect(() => {
    setSoundPicked(null);
    setCountdown(null);
  }, [soundIdx, partyIdx, seed, room?.shuffleSeed]);

  useEffect(() => {
    if (countdown === null || countdown <= 0) return;
    const t = window.setTimeout(() => {
      soundEngine.playTimerTick();
      setCountdown((c) => (c !== null ? c - 1 : null));
    }, 1000);
    return () => window.clearTimeout(t);
  }, [countdown]);

  const handleShuffle = async () => {
    soundEngine.playShuffle();
    setAiLoading(true);
    try {
      const res = await fetch(`${getServerBaseUrl()}/api/ai/shuffle-game`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gameType: 'funny-town', playerId: activePlayer, roomCode: room?.code })
      });
      if (res.ok) {
        const json = await res.json();
        if (json.ok && Array.isArray(json.data?.cards) && json.data.cards.length > 0) {
          setAiPartyCards(json.data.cards);
          setLocalPartyIdx(0);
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
  };

  const currentSound = soundDeck[soundIdx % soundDeck.length];
  const currentParty = partyDeck[partyIdx % partyDeck.length];

  const connectedPlayers = room ? room.players.filter((p) => p.connected) : [];
  const soundRoundKey = 3000 + soundIdx;
  const soundWaiting = connectedPlayers.filter((p) => !p.lastAnswer || p.lastAnswer.roundIndex !== soundRoundKey);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-pink-500/20 to-rose-500/20 border-2 border-pink-400/50 rounded-3xl p-4">
        <div>
          <h2 className="text-2xl font-black text-pink-300">😂 Funny Town</h2>
          <p className="text-xs text-pink-100/90 font-semibold">
            Guess the Sound, Wrong Answers Only, Charades &amp; Crazy News — awesome alongside WhatsApp video!
          </p>
        </div>
        <button
          onClick={handleShuffle}
          disabled={aiLoading}
          className="cartoon-btn px-4 py-2.5 rounded-2xl bg-pink-400 border-pink-200 text-indigo-950 font-black text-sm flex items-center gap-2 disabled:opacity-60"
        >
          <Shuffle className="w-4 h-4" />
          {aiLoading ? 'AI Creating Funny Cards…' : '✨ AI Shuffle Funny Deck'}
        </button>
      </div>

      <div className="flex gap-2">
        <button
          onClick={() => {
            setLocalTab('sound');
            if (room) onSyncRoomState(undefined, { tab: 'sound' });
          }}
          className={`px-4 py-2 rounded-2xl font-black text-sm ${
            tab === 'sound' ? 'bg-pink-400 text-indigo-950' : 'bg-indigo-900 text-indigo-200 border border-indigo-500/40'
          }`}
        >
          🔊 Guess the Sound
        </button>
        <button
          onClick={() => {
            setLocalTab('party');
            if (room) onSyncRoomState(undefined, { tab: 'party' });
          }}
          className={`px-4 py-2 rounded-2xl font-black text-sm ${
            tab === 'party' ? 'bg-pink-400 text-indigo-950' : 'bg-indigo-900 text-indigo-200 border border-indigo-500/40'
          }`}
        >
          🎭 Laugh &amp; Act Party Box
        </button>
      </div>

      {tab === 'sound' && currentSound && (
        <div className="cartoon-card bg-indigo-900/90 border-pink-400/70 rounded-3xl p-6 space-y-5 text-center">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-pink-200">Sound #{(soundIdx % soundDeck.length) + 1}</span>
            <span className="text-xs font-black text-amber-300">⭐ Score: {soundScore}</span>
          </div>

          <h3 className="text-xl font-black text-white">{currentSound.prompt}</h3>

          <button
            onClick={() => soundEngine.playFunnySound(currentSound.soundId)}
            className="cartoon-btn mx-auto px-8 py-5 rounded-3xl bg-gradient-to-r from-amber-400 to-pink-400 border-white text-indigo-950 font-black text-xl flex items-center gap-3"
          >
            <Volume2 className="w-8 h-8 animate-pulse" />
            PLAY MYSTERY SOUND!
          </button>

          <div className="grid grid-cols-2 gap-3 pt-2">
            {currentSound.options.map((opt, idx) => {
              const isRight = idx === currentSound.correctIndex;
              return (
                <button
                  key={idx}
                  disabled={soundPicked !== null}
                  onClick={() => {
                    setSoundPicked(idx);
                    if (isRight) {
                      soundEngine.playCorrect();
                      setSoundScore((s) => s + 20);
                    } else {
                      soundEngine.playWrong();
                    }
                    onSubmitAnswer(soundRoundKey, idx, isRight, isRight ? 20 : 0);
                  }}
                  className={`cartoon-btn p-4 rounded-2xl font-black text-base sm:text-lg ${
                    soundPicked !== null && isRight
                      ? 'bg-emerald-400 border-white text-indigo-950'
                      : soundPicked === idx
                        ? 'bg-rose-500 border-rose-200 text-white'
                        : 'bg-indigo-800 border-pink-400/50 text-white hover:bg-indigo-700'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>

          {soundPicked !== null && (
            room && soundWaiting.length > 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="px-4 py-2.5 rounded-2xl bg-amber-400/20 border border-amber-300/60 text-amber-200 font-black text-xs animate-pulse">
                  ⏳ Waiting for {soundWaiting.map((p) => p.name).join(' & ')} to guess the sound…
                </div>
                {activePlayer === 'baba' && (
                  <button
                    onClick={() => {
                      onSyncRoomState(undefined, { soundIdx: soundIdx + 1 });
                      setSoundPicked(null);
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
                  if (room) onSyncRoomState(undefined, { soundIdx: soundIdx + 1 });
                  else setLocalSoundIdx((i) => i + 1);
                  setSoundPicked(null);
                }}
                className="cartoon-btn w-full py-3 rounded-2xl bg-pink-400 border-pink-200 text-indigo-950 font-black"
              >
                {room ? '✅ Everyone Guessed! Next Mystery Sound →' : 'Next Mystery Sound →'}
              </button>
            )
          )}
        </div>
      )}

      {tab === 'party' && currentParty && (
        <div className="cartoon-card bg-gradient-to-br from-fuchsia-900/90 to-indigo-950 border-pink-300 rounded-3xl p-6 space-y-5 text-center animate-pop">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-pink-400 text-indigo-950 font-black text-xs">
            <Laugh className="w-4 h-4" /> {currentParty.game}
          </div>

          <div className="text-6xl animate-float">{currentParty.emoji}</div>
          <p className="text-xl sm:text-2xl font-black text-white leading-snug max-w-2xl mx-auto">
            {currentParty.text}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => soundEngine.speak(`${currentParty.game}! ${currentParty.text}`)}
              className="px-4 py-2 rounded-2xl bg-indigo-800 text-white font-bold text-xs flex items-center gap-1.5"
            >
              <Volume2 className="w-4 h-4" /> Read Card Aloud
            </button>
            <button
              onClick={() => setCountdown(20)}
              className="px-4 py-2 rounded-2xl bg-amber-400 text-indigo-950 font-black text-xs flex items-center gap-1.5"
            >
              <Timer className="w-4 h-4" />
              {countdown !== null ? (countdown > 0 ? `⏱️ ${countdown}s left!` : '⏰ TIME UP!') : 'Start 20s Timer'}
            </button>
          </div>

          {/* ONLY Baba (Host) can award Laugh Stars — kids cannot give themselves infinite stars! */}
          {activePlayer === 'baba' ? (
            <div className="pt-2 border-t border-white/15 space-y-2">
              <p className="text-xs font-extrabold text-pink-200 flex items-center justify-center gap-1">
                <Award className="w-4 h-4" /> 👑 Baba Host: Award +20 Laugh Stars to the funniest daughter:
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {(['maheen', 'mahnoor', 'baba'] as PlayerId[]).map((pid) => (
                  <button
                    key={pid}
                    onClick={() => {
                      soundEngine.playCorrect();
                      onAwardQuickPoint(pid, 20);
                    }}
                    className="cartoon-btn px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 border-white/40 text-white font-black text-xs capitalize"
                  >
                    +20 ⭐ {pid}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-xs font-bold text-pink-200/90 pt-2 border-t border-white/15">
              👑 Make Baba laugh to earn +20 Laugh Stars!
            </p>
          )}

          <button
            onClick={() => {
              soundEngine.playPop();
              if (room) onSyncRoomState(undefined, { partyIdx: partyIdx + 1 });
              else setLocalPartyIdx((i) => i + 1);
              setCountdown(null);
            }}
            className="cartoon-btn w-full py-3.5 rounded-2xl bg-gradient-to-r from-pink-400 to-amber-400 border-white text-indigo-950 font-black text-base"
          >
            Draw Next Funny Card for Everyone →
          </button>
        </div>
      )}
    </div>
  );
};

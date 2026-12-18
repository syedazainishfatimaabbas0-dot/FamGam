import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Shuffle, Volume2, Lightbulb, Timer, ArrowRight, Sparkles, Users, Wand2 } from 'lucide-react';
import { QUIZ_QUESTIONS } from '../../data/gameContent';
import type { AiGeneratedItem, PlayerId, QuizQuestion, RoomState } from '../../types';
import { buildFreshShuffledDeck, makeFreshSeed, markSeenIds, seededShuffle, shuffleQuestionOptions } from '../../utils/shuffle';
import { getServerBaseUrl } from '../../utils/socket';
import { soundEngine } from '../../utils/sound';
import { VisualOptionCard } from '../VisualOptionCard';

interface QuizArenaGameProps {
  activePlayer: PlayerId;
  room: RoomState | null;
  customQuestions: QuizQuestion[];
  aiApproved: AiGeneratedItem[];
  externalSeed: number;
  onRequestShuffle: () => void;
  onChangeRoomMode: (mode: string) => void;
  onNextRoomRound: (nextRoundIndex: number, force?: boolean) => void;
  onSubmitAnswer: (roundIndex: number, answerIndex: number, isCorrect: boolean, pointsDelta: number) => void;
  onFinishSession: (score: number, gameName: string) => void;
}

type QuizMode = 'family-sync' | 'picture' | 'gk' | 'five-second' | 'baba-test';
const VALID_MODES: QuizMode[] = ['family-sync', 'picture', 'gk', 'five-second', 'baba-test'];

export const QuizArenaGame: React.FC<QuizArenaGameProps> = ({
  activePlayer,
  room,
  customQuestions,
  aiApproved,
  externalSeed,
  onRequestShuffle,
  onChangeRoomMode,
  onNextRoomRound,
  onSubmitAnswer,
  onFinishSession
}) => {
  const isMahnoor = activePlayer === 'mahnoor';
  const inRoom = Boolean(room);

  const [localMode, setLocalMode] = useState<QuizMode>(isMahnoor && !inRoom ? 'picture' : 'family-sync');
  const [localSeed, setLocalSeed] = useState<number>(externalSeed || makeFreshSeed());
  const [localQIndex, setLocalQIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [aiBatch, setAiBatch] = useState<QuizQuestion[]>([]);
  const [aiTopicLabel, setAiTopicLabel] = useState<string | null>(null);
  const [aiCustomTopic, setAiCustomTopic] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  const mode: QuizMode =
    room && VALID_MODES.includes(room.mode as QuizMode) ? (room.mode as QuizMode) : localMode;
  const effectiveSeed = room?.shuffleSeed || localSeed;
  const qIndex = room ? room.roundIndex : localQIndex;

  // Sync AI-generated unlimited question batch if Baba generated one for the room!
  const roomAiBatch = room?.gamePayload?.aiQuizBatch as QuizQuestion[] | undefined;
  const roomAiTopic = room?.gamePayload?.aiQuizTopic as string | undefined;
  const activeAiBatch = roomAiBatch && roomAiBatch.length > 0 ? roomAiBatch : aiBatch;
  const activeAiTopic = roomAiTopic || aiTopicLabel;

  // Merge live unlimited AI batch + built-in + Baba's custom questions + approved AI quiz packs!
  const allPool = useMemo(() => {
    if (activeAiBatch.length > 0) return activeAiBatch;
    const aiQuizQs: QuizQuestion[] = aiApproved
      .filter((item) => item.type === 'quiz')
      .flatMap((pack) => (pack.type === 'quiz' ? pack.questions : []));
    return [...customQuestions, ...aiQuizQs, ...QUIZ_QUESTIONS];
  }, [activeAiBatch, customQuestions, aiApproved]);

  const handleGenerateUnlimitedAiQuiz = async () => {
    setAiLoading(true);
    soundEngine.playShuffle();
    try {
      const res = await fetch(`${getServerBaseUrl()}/api/quiz/ai-batch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: aiCustomTopic.trim(), mode, count: 8, roomCode: room?.code })
      });
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json.questions) && json.questions.length > 0) {
          setAiBatch(json.questions);
          setAiTopicLabel(`${json.topic} (${json.source})`);
          if (!room) {
            setLocalSeed(makeFreshSeed());
            setLocalQIndex(0);
          }
          soundEngine.playCorrect();
        }
      }
    } catch {
      soundEngine.playWrong();
    } finally {
      setAiLoading(false);
    }
  };

  // BUG FIX: Depend ONLY on `inRoom` (boolean), NOT the whole `room` object!
  // Also ensure 5-year-old Mahnoor ALWAYS gets picture+voice questions even in family-sync multiplayer!
  const deck = useMemo(() => {
    let filtered = allPool;
    if (isMahnoor) {
      // 5-year-old Mahnoor cannot read English — ALWAYS serve visual picture + audio questions!
      filtered = allPool.filter((q) => q.mode === 'picture' || q.target === 'mahnoor');
    } else if (mode === 'picture') {
      filtered = allPool.filter((q) => q.mode === 'picture' || q.target === 'mahnoor');
    } else if (mode === 'gk') {
      filtered = allPool.filter((q) => q.mode === 'gk' || q.mode === 'character' || q.target === 'maheen');
    } else if (mode === 'five-second') {
      filtered = allPool.filter((q) => q.mode === 'five-second' || q.target === 'all');
    } else if (mode === 'baba-test') {
      filtered = allPool.filter((q) => q.mode === 'baba-test' || q.zone === 'quiz-arena');
    } else if (!inRoom && activePlayer === 'maheen') {
      filtered = allPool.filter((q) => q.target === 'maheen' || q.target === 'all');
    }
    if (filtered.length < 4) filtered = allPool;

    const picked = inRoom
      ? seededShuffle(filtered, effectiveSeed).slice(0, Math.min(10, filtered.length))
      : buildFreshShuffledDeck(`quiz-${mode}-${activePlayer}`, filtered, effectiveSeed, Math.min(8, filtered.length));

    return picked.map((q, idx) => shuffleQuestionOptions(q, effectiveSeed + idx * 31));
  }, [allPool, mode, activePlayer, isMahnoor, effectiveSeed, inRoom]);

  // Sync my answered state ONLY when round/seed/mode changes (not wiping hint when someone else answers!)
  const myRoomAnswer = room?.players.find((p) => p.id === activePlayer)?.lastAnswer;
  const myAnswerIndexForRound =
    myRoomAnswer && myRoomAnswer.roundIndex === qIndex ? myRoomAnswer.answerIndex : null;

  useEffect(() => {
    if (inRoom) {
      setSelected(myAnswerIndexForRound);
    } else {
      setSelected(null);
    }
    setShowHint(false);
  }, [qIndex, effectiveSeed, mode, inRoom, myAnswerIndexForRound]);

  useEffect(() => {
    if (!inRoom) {
      setLocalQIndex(0);
      setScore(0);
      setStreak(0);
    }
  }, [effectiveSeed, mode, inRoom]);

  const currentQ = deck[qIndex % deck.length];
  const lastSpokenKeyRef = useRef<string>('');

  // Auto voice read-aloud ONCE per question (fixes repeating speech bug!)
  useEffect(() => {
    if (!currentQ) return;
    const key = `${effectiveSeed}-${qIndex}-${currentQ.id}`;
    if (lastSpokenKeyRef.current === key) return;
    if (isMahnoor || mode === 'picture') {
      lastSpokenKeyRef.current = key;
      soundEngine.speak(currentQ.audioText || currentQ.question);
    }
  }, [currentQ, effectiveSeed, qIndex, isMahnoor, mode]);

  // 5-second countdown timer (no longer resets when other players answer!)
  useEffect(() => {
    if (mode !== 'five-second' || isMahnoor || !currentQ || selected !== null) {
      setTimeLeft(null);
      return;
    }
    setTimeLeft(6);
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          window.clearInterval(id);
          soundEngine.playWrong();
          setSelected(-1);
          onSubmitAnswer(qIndex, -1, false, 0);
          return 0;
        }
        soundEngine.playTimerTick();
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [mode, isMahnoor, qIndex, currentQ?.id, selected, onSubmitAnswer]);

  const handleShuffleNow = async () => {
    soundEngine.playShuffle();
    // Clicking Shuffle now automatically asks live Groq AI for a brand-new unlimited batch!
    await handleGenerateUnlimitedAiQuiz();
  };

  const handleModeSelect = (m: QuizMode) => {
    soundEngine.playPop();
    setLocalMode(m);
    if (inRoom) {
      onChangeRoomMode(m);
    }
  };

  const handleChoose = (idx: number) => {
    if (selected !== null || !currentQ) return;
    setSelected(idx);
    const isCorrect = idx === currentQ.correctIndex;
    const pts = isCorrect ? 20 + streak * 5 : 0;
    if (isCorrect) {
      soundEngine.playCorrect();
      setScore((s) => s + pts);
      setStreak((st) => st + 1);
      if (isMahnoor) soundEngine.speak('Yay! Great job Mahnoor! You got it right!');
    } else {
      soundEngine.playWrong();
      setStreak(0);
      if (isMahnoor) soundEngine.speak('Good try Mahnoor! Look at the green picture!');
    }
    onSubmitAnswer(qIndex, idx, isCorrect, pts);
  };

  const handleNext = (force = false) => {
    soundEngine.playPop();
    if (qIndex + 1 >= deck.length) {
      const myFinalScore = room ? room.players.find((p) => p.id === activePlayer)?.score || score : score;
      onFinishSession(myFinalScore, `Quiz Arena (${mode})`);
      handleShuffleNow();
    } else if (inRoom) {
      onNextRoomRound(qIndex + 1, force);
    } else {
      setLocalQIndex((i) => i + 1);
    }
  };

  const connectedPlayers = room ? room.players.filter((p) => p.connected) : [];
  const waitingPlayers = connectedPlayers.filter(
    (p) => !p.lastAnswer || p.lastAnswer.roundIndex !== qIndex
  );
  const allPlayersAnswered = connectedPlayers.length > 0 && waitingPlayers.length === 0;
  const pictureOnlyMode = isMahnoor || mode === 'picture';

  const modeButtons: { id: QuizMode; label: string }[] = [
    { id: 'family-sync', label: '👨‍👧‍👧 Family Sync Mix' },
    { id: 'picture', label: '🖼️ Picture Audio' },
    { id: 'gk', label: '🧠 Maheen GK' },
    { id: 'five-second', label: '⏱️ 5-Sec Rush' },
    { id: 'baba-test', label: '👑 Baba Test' }
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-amber-500/20 to-orange-500/20 border-2 border-amber-400/50 rounded-3xl p-4">
        <div>
          <h2 className="text-2xl font-black text-amber-300 flex items-center gap-2">
            🎯 Quiz Arena {room && <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-400 text-indigo-950">ROOM {room.code}</span>}
          </h2>
          <p className="text-xs text-amber-100/90 font-semibold">
            {isMahnoor
              ? '🌟 Mahnoor Picture & Voice Mode — Tap the big speaker to listen, then tap the picture!'
              : room
                ? 'Synced together! Mahnoor automatically sees Age-5 Picture & Voice cards while everyone plays the same round!'
                : 'Every shuffle mixes fresh questions AND randomizes answer positions!'}
          </p>
        </div>
        {/* Unlimited AI Topic Generator Bar (for Baba or Solo Maheen — truly unlimited fresh Groq AI questions!) */}
        {(!room || activePlayer === 'baba') && !isMahnoor && (
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={aiCustomTopic}
              onChange={(e) => setAiCustomTopic(e.target.value)}
              placeholder="Any topic (e.g. Space, Animals, Pakistan)…"
              className="w-56 px-3 py-2 rounded-2xl bg-indigo-950 border border-fuchsia-400/60 text-white text-xs font-bold placeholder:text-indigo-400 focus:outline-none focus:border-amber-400"
            />
            <button
              onClick={handleShuffleNow}
              disabled={aiLoading}
              className="cartoon-btn px-4 py-2.5 rounded-2xl bg-gradient-to-r from-amber-400 to-fuchsia-400 border-white text-indigo-950 font-black text-xs sm:text-sm flex items-center gap-1.5 disabled:opacity-60"
            >
              <Shuffle className="w-4 h-4" />
              {aiLoading ? 'AI Creating New Quiz…' : '✨ AI Shuffle (Unlimited)'}
            </button>
          </div>
        )}
      </div>

      {activeAiTopic && (
        <div className="px-4 py-2 rounded-2xl bg-fuchsia-500/20 border border-fuchsia-400/50 text-fuchsia-200 text-xs font-black flex items-center justify-between gap-2">
          <span>🤖 Active Unlimited AI Deck: {activeAiTopic}</span>
          {(!room || activePlayer === 'baba') && (
            <button
              onClick={() => {
                setAiBatch([]);
                setAiTopicLabel(null);
              }}
              className="underline text-amber-300"
            >
              Reset to Classic Deck
            </button>
          )}
        </div>
      )}

      {/* Only Baba changes quiz mode inside a live room (or Maheen in solo practice) */}
      {!isMahnoor && (!room || activePlayer === 'baba') && (
        <div className="flex flex-wrap gap-2">
          {modeButtons.map((m) => (
            <button
              key={m.id}
              onClick={() => handleModeSelect(m.id)}
              className={`px-3.5 py-2 rounded-2xl font-extrabold text-xs sm:text-sm transition ${
                mode === m.id
                  ? 'bg-amber-400 text-indigo-950 shadow-md scale-[1.03]'
                  : 'bg-indigo-900/80 text-indigo-200 border border-indigo-500/40 hover:bg-indigo-800'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      )}

      {room && (
        <div className="rounded-2xl bg-indigo-950/90 border-2 border-cyan-400/50 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-black text-cyan-300 flex items-center gap-1.5">
            <Users className="w-4 h-4" /> Round #{qIndex + 1}:
          </span>
          <div className="flex flex-wrap gap-2">
            {room.players.map((p) => {
              const answeredThisRound = p.lastAnswer && p.lastAnswer.roundIndex === qIndex;
              const revealResult = answeredThisRound && (selected !== null || allPlayersAnswered);
              return (
                <span
                  key={p.id}
                  className={`px-3 py-1 rounded-full text-xs font-black border ${
                    answeredThisRound
                      ? revealResult
                        ? p.lastAnswer?.isCorrect
                          ? 'bg-emerald-500/30 border-emerald-300 text-emerald-200'
                          : 'bg-rose-500/30 border-rose-300 text-rose-200'
                        : 'bg-amber-400/25 border-amber-300 text-amber-200'
                      : 'bg-indigo-900 border-indigo-600 text-indigo-300'
                  }`}
                >
                  {p.name}:{' '}
                  {answeredThisRound
                    ? revealResult
                      ? p.lastAnswer?.isCorrect
                        ? '✅'
                        : '❌'
                      : '🔒'
                    : '⏳'}{' '}
                  ({p.score})
                </span>
              );
            })}
          </div>
        </div>
      )}

      {currentQ && (
        <div className="cartoon-card bg-indigo-900/90 border-amber-300/70 rounded-3xl p-5 sm:p-6 space-y-5 animate-pop">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="px-3 py-1 rounded-full bg-indigo-950 text-amber-300 text-xs font-black">
              {(qIndex % deck.length) + 1} / {deck.length}
            </span>
            <div className="flex items-center gap-2">
              {timeLeft !== null && (
                <span className={`px-3 py-1 rounded-full text-xs font-black flex items-center gap-1 ${timeLeft <= 2 ? 'bg-rose-500 text-white animate-pulse' : 'bg-amber-400 text-indigo-950'}`}>
                  <Timer className="w-3.5 h-3.5" /> {timeLeft}s
                </span>
              )}
              <span className="px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-xs font-black">
                ⭐ {room ? room.players.find((p) => p.id === activePlayer)?.score ?? score : score}
              </span>
            </div>
          </div>

          {/* Giant Tap-to-Listen Button for 5-Year-Old Mahnoor! */}
          <div className="text-center space-y-3 py-1">
            {pictureOnlyMode ? (
              <button
                onClick={() => soundEngine.speak(currentQ.audioText || currentQ.question)}
                className="cartoon-btn mx-auto px-6 py-4 rounded-3xl bg-gradient-to-r from-pink-500 via-fuchsia-500 to-amber-400 border-white text-white font-black text-lg sm:text-xl flex items-center gap-3 shadow-xl"
              >
                <Volume2 className="w-8 h-8 animate-pulse shrink-0" />
                <span>🔊 LISTEN AGAIN!</span>
              </button>
            ) : (
              <div className="flex items-center justify-center gap-3">
                <div className="text-6xl sm:text-7xl animate-float inline-block">{currentQ.emoji}</div>
                <button
                  onClick={() => soundEngine.speak(currentQ.audioText || currentQ.question)}
                  className="p-3 rounded-full bg-pink-500 hover:bg-pink-400 text-white shadow"
                  title="Read aloud"
                >
                  <Volume2 className="w-5 h-5" />
                </button>
              </div>
            )}
            <h3 className={`font-black text-white leading-snug max-w-2xl mx-auto ${pictureOnlyMode ? 'text-lg sm:text-xl text-amber-100' : 'text-xl sm:text-2xl'}`}>
              {currentQ.question}
            </h3>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            {currentQ.options.map((opt, idx) => (
              <VisualOptionCard
                key={idx}
                text={opt}
                index={idx}
                pictureOnlyMode={pictureOnlyMode}
                disabled={selected !== null}
                isPicked={selected === idx}
                isCorrect={idx === currentQ.correctIndex}
                revealed={selected !== null}
                onClick={() => handleChoose(idx)}
              />
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            {showHint ? (
              <div className="px-4 py-2 rounded-2xl bg-amber-400/20 border border-amber-300/40 text-amber-200 text-xs sm:text-sm font-bold flex items-center gap-2">
                <Lightbulb className="w-4 h-4 shrink-0" />
                {currentQ.hint}
              </div>
            ) : (
              <button
                onClick={() => {
                  soundEngine.playPop();
                  setShowHint(true);
                  if (isMahnoor) soundEngine.speak(currentQ.hint);
                }}
                className="px-3.5 py-2 rounded-xl bg-indigo-800 hover:bg-indigo-700 text-amber-200 text-xs font-extrabold flex items-center gap-1.5"
              >
                <Lightbulb className="w-4 h-4" />
                {isMahnoor ? '💡 Voice Hint' : 'Need a Hint?'}
              </button>
            )}

            {room ? (
              <div className="flex flex-wrap items-center gap-2 ml-auto">
                {allPlayersAnswered ? (
                  <button
                    onClick={() => handleNext(false)}
                    className="cartoon-btn px-6 py-3 rounded-2xl bg-gradient-to-r from-emerald-400 to-cyan-400 border-white text-indigo-950 font-black text-sm sm:text-base flex items-center gap-2 animate-pop"
                  >
                    {qIndex + 1 >= deck.length ? (
                      <>
                        <Sparkles className="w-4 h-4" /> Claim Trophy!
                      </>
                    ) : (
                      <>
                        ✅ Next Question <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                ) : (
                  <>
                    {selected !== null && (
                      <div className="px-4 py-2.5 rounded-2xl bg-amber-400/20 border-2 border-amber-300/60 text-amber-200 font-black text-xs sm:text-sm animate-pulse">
                        ⏳ Waiting for {waitingPlayers.map((p) => p.name).join(' & ')}…
                      </div>
                    )}
                    {activePlayer === 'baba' && (
                      <button
                        onClick={() => handleNext(true)}
                        className="px-3.5 py-2 rounded-xl bg-indigo-800 hover:bg-indigo-700 border border-indigo-400/50 text-indigo-200 font-bold text-xs"
                      >
                        👑 Baba Force Skip →
                      </button>
                    )}
                  </>
                )}
              </div>
            ) : (
              selected !== null && (
                <button
                  onClick={() => handleNext(false)}
                  className="cartoon-btn px-6 py-3 rounded-2xl bg-gradient-to-r from-emerald-400 to-cyan-400 border-white text-indigo-950 font-black text-sm sm:text-base flex items-center gap-2 ml-auto"
                >
                  {qIndex + 1 >= deck.length ? (
                    <>
                      <Sparkles className="w-4 h-4" /> Finish &amp; Claim Trophy!
                    </>
                  ) : (
                    <>
                      Next <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
};

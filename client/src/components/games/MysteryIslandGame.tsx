import React, { useEffect, useMemo, useState } from 'react';
import { Shuffle, Volume2, Search, CheckCircle2, Sparkles, Eye } from 'lucide-react';
import { BUILTIN_MYSTERIES, WHO_AM_I_CARDS } from '../../data/gameContent';
import type { AiGeneratedItem, MysteryAdventure, PlayerId, RoomState } from '../../types';
import { makeFreshSeed, seededShuffle } from '../../utils/shuffle';
import { getServerBaseUrl } from '../../utils/socket';
import { soundEngine } from '../../utils/sound';

interface MysteryIslandGameProps {
  activePlayer: PlayerId;
  room: RoomState | null;
  aiApproved: AiGeneratedItem[];
  onRequestShuffle: () => void;
  onSyncRoomState: (roundIndex: number | undefined, payload: Record<string, unknown>) => void;
  onFinishSession: (score: number, gameName: string) => void;
}

export const MysteryIslandGame: React.FC<MysteryIslandGameProps> = ({
  activePlayer,
  room,
  aiApproved,
  onRequestShuffle,
  onSyncRoomState,
  onFinishSession
}) => {
  const [localTab, setLocalTab] = useState<'rescue' | 'whoami'>('rescue');
  const [localSeed, setLocalSeed] = useState(room?.shuffleSeed || makeFreshSeed());
  const [aiMysteriesExtra, setAiMysteriesExtra] = useState<MysteryAdventure[]>([]);
  const [aiWhoExtra, setAiWhoExtra] = useState<typeof WHO_AM_I_CARDS>([]);
  const [aiLoading, setAiLoading] = useState(false);

  const payload = (room?.gamePayload || {}) as Record<string, unknown>;
  const roomAiMystery = payload['aiDeck_mystery-rescue'] as MysteryAdventure | undefined;
  const roomAiWho = (payload['aiDeck_whoami'] as { cards?: typeof WHO_AM_I_CARDS } | undefined)?.cards;

  // Keep newest AI-shuffled & Baba-created adventures FIRST!
  const allAdventures = useMemo<MysteryAdventure[]>(() => {
    const aiMysteries = aiApproved.filter((a): a is MysteryAdventure => a.type === 'mystery');
    const combined = [
      ...(roomAiMystery ? [roomAiMystery] : []),
      ...aiMysteriesExtra,
      ...aiMysteries,
      ...BUILTIN_MYSTERIES
    ];
    const seen = new Set<string>();
    return combined.filter((a) => {
      if (!a?.id || seen.has(a.id)) return false;
      seen.add(a.id);
      return true;
    });
  }, [roomAiMystery, aiMysteriesExtra, aiApproved]);

  const [localAdvIdx, setLocalAdvIdx] = useState(0);
  const [localStageIdx, setLocalStageIdx] = useState(0);
  const [localMaheenSolved, setLocalMaheenSolved] = useState(false);
  const [localMahnoorSolved, setLocalMahnoorSolved] = useState(false);
  const [feedback, setFeedback] = useState('');

  // Who Am I state (uses live AI-shuffled deck when generated!)
  const whoDeck = useMemo(() => {
    if (roomAiWho && roomAiWho.length > 0) return roomAiWho;
    if (aiWhoExtra.length > 0) return aiWhoExtra;
    return seededShuffle(WHO_AM_I_CARDS, room?.shuffleSeed || localSeed);
  }, [roomAiWho, aiWhoExtra, room?.shuffleSeed, localSeed]);
  const [localWhoIdx, setLocalWhoIdx] = useState(0);
  const [revealedClues, setRevealedClues] = useState(1);
  const [whoAnswered, setWhoAnswered] = useState<number | null>(null);
  const [whoScore, setWhoScore] = useState(0);

  const tab: 'rescue' | 'whoami' = room && (payload.tab === 'rescue' || payload.tab === 'whoami') ? payload.tab : localTab;
  const selectedAdventureId = typeof payload.selectedAdventureId === 'string' ? payload.selectedAdventureId : null;
  const matchedIdxById = selectedAdventureId ? allAdventures.findIndex((a) => a.id === selectedAdventureId) : -1;
  const advIdx =
    matchedIdxById >= 0
      ? matchedIdxById
      : room && typeof payload.advIdx === 'number'
        ? payload.advIdx
        : localAdvIdx;
  const stageIdx = room && typeof payload.stageIdx === 'number' ? payload.stageIdx : localStageIdx;
  const maheenSolved = room ? Boolean(payload.maheenSolved) : localMaheenSolved;
  const mahnoorSolved = room ? Boolean(payload.mahnoorSolved) : localMahnoorSolved;
  const whoIdx = room && typeof payload.whoIdx === 'number' ? payload.whoIdx : localWhoIdx;

  const adventure = allAdventures[advIdx % allAdventures.length];
  const stage = adventure?.stages[stageIdx % (adventure?.stages.length || 1)];

  useEffect(() => {
    setFeedback('');
    setRevealedClues(1);
    setWhoAnswered(null);
  }, [stageIdx, advIdx, whoIdx, room?.shuffleSeed]);

  useEffect(() => {
    if (tab === 'rescue' && stage && activePlayer === 'mahnoor') {
      soundEngine.speak(stage.mahnoorClue.audioText || stage.mahnoorClue.question);
    }
  }, [tab, stage, activePlayer]);

  const handleShuffle = async () => {
    soundEngine.playShuffle();
    setAiLoading(true);
    try {
      const gameType = tab === 'rescue' ? 'mystery-rescue' : 'whoami';
      const res = await fetch(`${getServerBaseUrl()}/api/ai/shuffle-game`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gameType, playerId: activePlayer, roomCode: room?.code })
      });
      if (res.ok) {
        const json = await res.json();
        if (json.ok && json.data) {
          if (tab === 'rescue' && json.data.stages?.length) {
            setAiMysteriesExtra((prev) => [json.data as MysteryAdventure, ...prev]);
            setLocalAdvIdx(0);
            setLocalStageIdx(0);
            setLocalMaheenSolved(false);
            setLocalMahnoorSolved(false);
            soundEngine.playCorrect();
            return;
          }
          if (tab === 'whoami' && Array.isArray(json.data.cards) && json.data.cards.length > 0) {
            setAiWhoExtra(json.data.cards);
            setLocalWhoIdx(0);
            setRevealedClues(1);
            setWhoAnswered(null);
            soundEngine.playCorrect();
            return;
          }
        }
      }
    } catch {
      // fallback to local shuffle
    } finally {
      setAiLoading(false);
    }

    if (room) {
      onRequestShuffle();
    } else {
      setLocalSeed(makeFreshSeed());
      setLocalAdvIdx((i) => i + 1);
      setLocalStageIdx(0);
      setLocalMaheenSolved(false);
      setLocalMahnoorSolved(false);
    }
  };

  const handleSwitchTab = (nextTab: 'rescue' | 'whoami') => {
    soundEngine.playPop();
    setLocalTab(nextTab);
    if (room) onSyncRoomState(undefined, { tab: nextTab });
  };

  const handleAnswerClue = (who: 'maheen' | 'mahnoor', idx: number) => {
    if (!stage) return;
    const clue = who === 'maheen' ? stage.maheenClue : stage.mahnoorClue;
    if (idx === clue.correctIndex) {
      soundEngine.playCorrect();
      if (who === 'maheen') {
        setLocalMaheenSolved(true);
        setFeedback('🔍 Brilliant detective work, Maheen! Clue unlocked for the whole family!');
        if (room) onSyncRoomState(undefined, { maheenSolved: true });
      } else {
        setLocalMahnoorSolved(true);
        setFeedback('🌟 Amazing picture spot, Mahnoor! Clue unlocked for the whole family!');
        soundEngine.speak('Hooray Mahnoor! You found the right picture clue!');
        if (room) onSyncRoomState(undefined, { mahnoorSolved: true });
      }
    } else {
      soundEngine.playWrong();
      setFeedback(`💡 Hint: ${clue.hint}`);
    }
  };

  const handleAdvanceStage = () => {
    soundEngine.playPop();
    if (stageIdx + 1 >= adventure.stages.length) {
      onFinishSession(120, `Mystery Island: ${adventure.title}`);
      if (room) {
        onSyncRoomState(0, { advIdx: advIdx + 1, stageIdx: 0, maheenSolved: false, mahnoorSolved: false });
      } else {
        setLocalStageIdx(0);
        setLocalMaheenSolved(false);
        setLocalMahnoorSolved(false);
        setLocalAdvIdx((i) => i + 1);
      }
    } else if (room) {
      onSyncRoomState(stageIdx + 1, { stageIdx: stageIdx + 1, maheenSolved: false, mahnoorSolved: false });
    } else {
      setLocalStageIdx((s) => s + 1);
      setLocalMaheenSolved(false);
      setLocalMahnoorSolved(false);
      setFeedback('');
    }
  };

  const whoCard = whoDeck[whoIdx % whoDeck.length];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-emerald-500/20 to-teal-500/20 border-2 border-emerald-400/50 rounded-3xl p-4">
        <div>
          <h2 className="text-2xl font-black text-emerald-300 flex items-center gap-2">
            🔍 Mystery Island {room && <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-400 text-indigo-950">SYNCED ROOM {room.code}</span>}
          </h2>
          <p className="text-xs text-emerald-100/90 font-semibold">
            Team up live! When Maheen or Mahnoor solves a clue on their phone, everyone unlocks the door together!
          </p>
        </div>
        <button
          onClick={handleShuffle}
          disabled={aiLoading}
          className="cartoon-btn px-4 py-2.5 rounded-2xl bg-emerald-400 border-emerald-200 text-indigo-950 font-black text-sm flex items-center gap-2 disabled:opacity-60"
        >
          <Shuffle className="w-4 h-4" />
          {aiLoading ? 'AI Creating New Mystery…' : '✨ AI Shuffle Mystery'}
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => handleSwitchTab('rescue')}
          className={`px-4 py-2 rounded-2xl font-black text-sm ${
            tab === 'rescue' ? 'bg-emerald-400 text-indigo-950' : 'bg-indigo-900 text-indigo-200 border border-indigo-500/40'
          }`}
        >
          🐾 Detective Rescue Missions ({allAdventures.length})
        </button>
        <button
          onClick={() => handleSwitchTab('whoami')}
          className={`px-4 py-2 rounded-2xl font-black text-sm ${
            tab === 'whoami' ? 'bg-emerald-400 text-indigo-950' : 'bg-indigo-900 text-indigo-200 border border-indigo-500/40'
          }`}
        >
          🎭 Who Am I? Detective Cards
        </button>
      </div>

      {tab === 'rescue' && adventure && stage && (
        <div className="space-y-4">
          {/* Clear Adventure Picker Strip so Baba can pick ANY AI or built-in adventure by exact name! */}
          {(!room || activePlayer === 'baba') && allAdventures.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {allAdventures.map((adv, idx) => (
                <button
                  key={adv.id}
                  onClick={() => {
                    soundEngine.playPop();
                    setLocalAdvIdx(idx);
                    setLocalStageIdx(0);
                    setLocalMaheenSolved(false);
                    setLocalMahnoorSolved(false);
                    if (room) {
                      onSyncRoomState(0, {
                        selectedAdventureId: adv.id,
                        advIdx: idx,
                        stageIdx: 0,
                        maheenSolved: false,
                        mahnoorSolved: false
                      });
                    }
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black border transition ${
                    adv.id === adventure.id
                      ? 'bg-emerald-400 border-white text-indigo-950'
                      : 'bg-indigo-950/80 border-indigo-600 text-indigo-200 hover:border-emerald-300'
                  }`}
                >
                  {adv.source ? '🤖 ' : '📖 '}
                  {adv.title}
                </button>
              ))}
            </div>
          )}

          <div className="cartoon-card bg-indigo-900/90 border-emerald-400/60 rounded-3xl p-5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-3xl">{stage.emoji}</span>
                <div>
                  <h3 className="text-xl font-black text-white">{adventure.title}</h3>
                  <p className="text-xs font-bold text-emerald-300">
                    Stage {stageIdx + 1} of {adventure.stages.length}: {stage.location}
                  </p>
                </div>
              </div>
              {adventure.source && (
                <span className="px-3 py-1 rounded-full bg-fuchsia-500/30 border border-fuchsia-300/50 text-fuchsia-200 text-xs font-black">
                  ✨ AI Adventure
                </span>
              )}
            </div>
            <p className="text-sm text-indigo-100 font-semibold leading-relaxed">{adventure.storyIntro}</p>
            {feedback && (
              <div className="px-4 py-2 rounded-2xl bg-amber-400/20 border border-amber-300/50 text-amber-200 text-sm font-extrabold">
                {feedback}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Maheen's Detective Logic Clue */}
            <div className={`cartoon-card rounded-3xl p-5 space-y-4 ${maheenSolved ? 'bg-emerald-900/60 border-emerald-300' : 'bg-purple-950/90 border-cyan-300/70'}`}>
              <div className="flex items-center justify-between">
                <span className="px-3 py-1 rounded-full bg-cyan-400 text-indigo-950 font-black text-xs flex items-center gap-1">
                  <Search className="w-3.5 h-3.5" /> Maheen&apos;s Detective Clue
                </span>
                {maheenSolved && <CheckCircle2 className="w-6 h-6 text-emerald-300" />}
              </div>
              <p className="text-white font-extrabold text-base sm:text-lg">{stage.maheenClue.question}</p>
              <div className="grid grid-cols-2 gap-2.5">
                {stage.maheenClue.options.map((opt, idx) => (
                  <button
                    key={idx}
                    disabled={maheenSolved}
                    onClick={() => handleAnswerClue('maheen', idx)}
                    className={`cartoon-btn p-3 rounded-2xl font-black text-sm ${
                      maheenSolved && idx === stage.maheenClue.correctIndex
                        ? 'bg-emerald-400 border-white text-indigo-950'
                        : 'bg-purple-800 border-purple-400 text-white hover:bg-purple-700'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            {/* Mahnoor's Picture + Voice Clue */}
            <div className={`cartoon-card rounded-3xl p-5 space-y-4 ${mahnoorSolved ? 'bg-emerald-900/60 border-emerald-300' : 'bg-pink-950/90 border-yellow-300/70'}`}>
              <div className="flex items-center justify-between">
                <span className="px-3 py-1 rounded-full bg-yellow-300 text-indigo-950 font-black text-xs">
                  🌟 Mahnoor&apos;s Picture Clue
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => soundEngine.speak(stage.mahnoorClue.audioText || stage.mahnoorClue.question)}
                    className="px-3 py-1 rounded-full bg-pink-500 text-white text-xs font-black flex items-center gap-1"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> Listen
                  </button>
                  {mahnoorSolved && <CheckCircle2 className="w-6 h-6 text-emerald-300" />}
                </div>
              </div>
              <p className="text-white font-extrabold text-base sm:text-lg">{stage.mahnoorClue.question}</p>
              <div className="grid grid-cols-2 gap-2.5">
                {stage.mahnoorClue.options.map((opt, idx) => (
                  <button
                    key={idx}
                    disabled={mahnoorSolved}
                    onClick={() => handleAnswerClue('mahnoor', idx)}
                    className={`cartoon-btn p-3.5 rounded-2xl font-black text-base ${
                      mahnoorSolved && idx === stage.mahnoorClue.correctIndex
                        ? 'bg-emerald-400 border-white text-indigo-950'
                        : 'bg-pink-800 border-pink-400 text-white hover:bg-pink-700'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {maheenSolved && mahnoorSolved && (
            <button
              onClick={handleAdvanceStage}
              className="cartoon-btn w-full py-4 rounded-3xl bg-gradient-to-r from-amber-400 via-emerald-400 to-cyan-400 border-white text-indigo-950 font-black text-lg flex items-center justify-center gap-2 animate-pop"
            >
              <Sparkles className="w-5 h-5" />
              {stageIdx + 1 >= adventure.stages.length
                ? `🎉 Complete Mission: ${adventure.title}!`
                : 'Door Unlocked! Go to Next Location Together →'}
            </button>
          )}
        </div>
      )}

      {tab === 'whoami' && whoCard && (
        <div className="cartoon-card bg-indigo-900/90 border-emerald-400/70 rounded-3xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-black text-emerald-300">🎭 Who Am I? (Score: {whoScore})</h3>
            <button
              onClick={() => soundEngine.speak(whoCard.clues.slice(0, revealedClues).join('. '))}
              className="px-3 py-1.5 rounded-full bg-pink-500 text-white text-xs font-black flex items-center gap-1"
            >
              <Volume2 className="w-4 h-4" /> Read Clues
            </button>
          </div>

          <div className="space-y-2.5">
            {whoCard.clues.slice(0, revealedClues).map((c, i) => (
              <div key={i} className="p-3.5 rounded-2xl bg-indigo-950/90 border border-emerald-400/40 text-white font-bold text-sm sm:text-base animate-pop">
                Clue #{i + 1}: {c}
              </div>
            ))}
          </div>

          {revealedClues < whoCard.clues.length && whoAnswered === null && (
            <button
              onClick={() => {
                soundEngine.playPop();
                setRevealedClues((r) => r + 1);
              }}
              className="px-4 py-2 rounded-xl bg-amber-400/20 border border-amber-300/50 text-amber-200 font-black text-xs flex items-center gap-1.5"
            >
              <Eye className="w-4 h-4" /> Reveal Next Clue ({revealedClues}/{whoCard.clues.length})
            </button>
          )}

          <div className="grid grid-cols-2 gap-3">
            {whoCard.options.map((opt, idx) => {
              const isCorrect = idx === whoCard.correctIndex;
              return (
                <button
                  key={idx}
                  disabled={whoAnswered !== null}
                  onClick={() => {
                    setWhoAnswered(idx);
                    if (isCorrect) {
                      soundEngine.playCorrect();
                      setWhoScore((s) => s + (4 - revealedClues) * 10);
                    } else {
                      soundEngine.playWrong();
                    }
                  }}
                  className={`cartoon-btn p-4 rounded-2xl font-black text-base ${
                    whoAnswered !== null && isCorrect
                      ? 'bg-emerald-400 border-white text-indigo-950'
                      : whoAnswered === idx
                        ? 'bg-rose-500 border-rose-200 text-white'
                        : 'bg-indigo-800 border-indigo-400 text-white hover:bg-indigo-700'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>

          {whoAnswered !== null && (
            <button
              onClick={() => {
                soundEngine.playPop();
                if (room) onSyncRoomState(undefined, { whoIdx: whoIdx + 1 });
                else setLocalWhoIdx((i) => i + 1);
                setRevealedClues(1);
                setWhoAnswered(null);
              }}
              className="cartoon-btn w-full py-3 rounded-2xl bg-emerald-400 border-emerald-200 text-indigo-950 font-black"
            >
              Next Mystery Character for Everyone →
            </button>
          )}
        </div>
      )}
    </div>
  );
};

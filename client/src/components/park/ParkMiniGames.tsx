import React, { useEffect, useMemo, useState } from 'react';
import { Volume2, Lightbulb, Sparkles, Shuffle, CheckCircle2, RotateCcw, Wand2 } from 'lucide-react';
import {
  CROSSWORD_MAHEEN,
  CROSSWORD_MAHNOOR,
  FIND_DIFF_SCENES,
  HIDDEN_OBJECT_SCENES,
  LOGIC_MAHEEN,
  LOGIC_MAHNOOR,
  PARK_PICTURE_QUIZ,
  RIDDLES_MAHEEN,
  RIDDLES_MAHNOOR,
  SCRAMBLE_MAHEEN,
  SCRAMBLE_MAHNOOR,
  SPELLING_MAHEEN,
  SPELLING_MAHNOOR,
  VOCAB_MAHEEN,
  VOCAB_MAHNOOR,
  type ParkGameType
} from '../../data/parkContent';
import type { PlayerId } from '../../types';
import { makeFreshSeed, seededShuffle } from '../../utils/shuffle';
import { soundEngine } from '../../utils/sound';
import { VisualOptionCard } from '../VisualOptionCard';

interface ParkMiniGamesProps {
  activePlayer: PlayerId;
  gameType: ParkGameType;
  challengeId: string;
  challengeTitle: string;
  apiBase: string;
  streak: number;
  onCompleteChallenge: (challengeId: string, challengeTitle: string, starsEarned: number) => void;
}

interface McqItem {
  id: string;
  emoji: string;
  prompt: string;
  audioText?: string;
  options: string[];
  correctIndex: number;
  hint: string;
  level?: string;
}

export const ParkMiniGames: React.FC<ParkMiniGamesProps> = ({
  activePlayer,
  gameType,
  challengeId,
  challengeTitle,
  apiBase,
  streak,
  onCompleteChallenge
}) => {
  const isMahnoor = activePlayer === 'mahnoor';
  const [seed, setSeed] = useState(makeFreshSeed());
  const [aiLoading, setAiLoading] = useState(false);
  const [aiExtraItems, setAiExtraItems] = useState<McqItem[]>([]);
  const [aiScrambleItems, setAiScrambleItems] = useState<{ id: string; emoji: string; word: string; hint: string; audioText?: string }[]>([]);
  const [aiCwMahnoorItems, setAiCwMahnoorItems] = useState<typeof CROSSWORD_MAHNOOR>([]);
  const [aiCwMaheenList, setAiCwMaheenList] = useState<typeof CROSSWORD_MAHEEN>([]);

  // ---- Generic MCQ state (Riddle, Spelling, Picture Quiz, Vocab, Logic) ----
  const [mcqIdx, setMcqIdx] = useState(0);
  const [mcqPicked, setMcqPicked] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [mcqCorrectCount, setMcqCorrectCount] = useState(0);

  // ---- Word Scramble state ----
  const scramblePool = aiScrambleItems.length > 0 ? aiScrambleItems : isMahnoor ? SCRAMBLE_MAHNOOR : SCRAMBLE_MAHEEN;
  const scrambleDeck = useMemo(() => seededShuffle(scramblePool, seed), [scramblePool, seed]);
  const [scrIdx, setScrIdx] = useState(0);
  const currentScramble = scrambleDeck[scrIdx % scrambleDeck.length];
  const scrambledLetters = useMemo(() => {
    const letters = currentScramble.word.split('').map((ch, i) => ({ id: i, ch }));
    const mixed = seededShuffle(letters, seed + scrIdx * 19 + 3);
    // Avoid accidentally identical order for words > 2 letters
    if (mixed.map((m) => m.ch).join('') === currentScramble.word && mixed.length > 2) {
      [mixed[0], mixed[1]] = [mixed[1], mixed[0]];
    }
    return mixed;
  }, [currentScramble, seed, scrIdx]);
  const [pickedTileIds, setPickedTileIds] = useState<number[]>([]);
  const [scrambleSolved, setScrambleSolved] = useState(false);

  // ---- Crossword state ----
  const [cwIdx, setCwIdx] = useState(0);
  const [cwInputs, setCwInputs] = useState<Record<string, string>>({});
  const [cwMahnoorPicked, setCwMahnoorPicked] = useState<number[]>([]);
  const [cwSolved, setCwSolved] = useState(false);

  // ---- Find the Difference state ----
  const [diffSceneIdx, setDiffSceneIdx] = useState(0);
  const [foundDiffs, setFoundDiffs] = useState<string[]>([]);
  const currentDiffScene = FIND_DIFF_SCENES[diffSceneIdx % FIND_DIFF_SCENES.length];

  // ---- Hidden Objects state ----
  const [hidSceneIdx, setHidSceneIdx] = useState(0);
  const [foundHidden, setFoundHidden] = useState<string[]>([]);
  const currentHidScene = HIDDEN_OBJECT_SCENES[hidSceneIdx % HIDDEN_OBJECT_SCENES.length];

  // ---- Memory Game state ----
  const [memCards, setMemCards] = useState<{ uid: number; icon: string; open: boolean; matched: boolean }[]>([]);
  const [memOpen, setMemOpen] = useState<number[]>([]);

  useEffect(() => {
    setMcqIdx(0);
    setMcqPicked(null);
    setShowHint(false);
    setMcqCorrectCount(0);
    setAiExtraItems([]);
    setPickedTileIds([]);
    setScrambleSolved(false);
    setCwInputs({});
    setCwMahnoorPicked([]);
    setCwSolved(false);
    setFoundDiffs([]);
    setFoundHidden([]);

    if (gameType === 'memory') {
      const icons = isMahnoor ? ['🐶', '🦋', '🍓', '🌈'] : ['🐶', '🦋', '🍓', '🌈', '🦄', '🚀'];
      const doubled = seededShuffle([...icons, ...icons], seed);
      setMemCards(doubled.map((icon, uid) => ({ uid, icon, open: false, matched: false })));
      setMemOpen([]);
    }
  }, [gameType, seed, isMahnoor]);

  // Build MCQ pool based on gameType + player age
  const mcqPool: McqItem[] = useMemo(() => {
    let base: McqItem[] = [];
    if (gameType === 'riddle') base = isMahnoor ? RIDDLES_MAHNOOR : RIDDLES_MAHEEN;
    else if (gameType === 'spelling') base = isMahnoor ? SPELLING_MAHNOOR : SPELLING_MAHEEN;
    else if (gameType === 'picture-quiz') base = PARK_PICTURE_QUIZ;
    else if (gameType === 'vocab') base = isMahnoor ? VOCAB_MAHNOOR : VOCAB_MAHEEN;
    else if (gameType === 'logic') base = isMahnoor ? LOGIC_MAHNOOR : LOGIC_MAHEEN;

    const mixed = seededShuffle(base, seed).map((item, idx) => {
      const pairs = item.options.map((text, i) => ({ text, ok: i === item.correctIndex }));
      const sh = seededShuffle(pairs, seed + idx * 17);
      return {
        ...item,
        options: sh.map((p) => p.text),
        correctIndex: Math.max(0, sh.findIndex((p) => p.ok))
      };
    });
    return aiExtraItems.length > 0 ? [...aiExtraItems, ...mixed] : mixed;
  }, [gameType, isMahnoor, seed, aiExtraItems]);

  const currentMcq = mcqPool[mcqIdx % Math.max(1, mcqPool.length)];
  const cwMahnoorList = aiCwMahnoorItems.length > 0 ? aiCwMahnoorItems : CROSSWORD_MAHNOOR;
  const cwMaheenList = aiCwMaheenList.length > 0 ? aiCwMaheenList : CROSSWORD_MAHEEN;
  const currentCwMahnoor = cwMahnoorList[cwIdx % cwMahnoorList.length];
  const currentCwMaheen = cwMaheenList[cwIdx % cwMaheenList.length];

  // Auto-speak friendly instructions for 5-year-old Mahnoor!
  useEffect(() => {
    if (!isMahnoor) return;
    if (['riddle', 'spelling', 'picture-quiz', 'vocab', 'logic'].includes(gameType) && currentMcq) {
      soundEngine.speak(currentMcq.audioText || currentMcq.prompt);
    } else if (gameType === 'find-diff') {
      soundEngine.speak(currentDiffScene.audioText);
    } else if (gameType === 'hidden-objects') {
      const nextTarget = currentHidScene.targets.find((t) => !foundHidden.includes(t.id));
      if (nextTarget) {
        soundEngine.speak(`Mahnoor! Find and tap the hidden ${nextTarget.name} in the picture!`);
      }
    } else if (gameType === 'word-scramble') {
      soundEngine.speak((currentScramble as { audioText?: string }).audioText || `Let us build the word ${currentScramble.word}!`);
    } else if (gameType === 'crossword') {
      soundEngine.speak(currentCwMahnoor.audioText);
    } else if (gameType === 'memory') {
      soundEngine.speak('Mahnoor! Tap two cards to find matching cute pictures!');
    }
  }, [
    isMahnoor,
    gameType,
    currentMcq?.id,
    mcqIdx,
    diffSceneIdx,
    hidSceneIdx,
    foundHidden.length,
    scrIdx,
    cwIdx
  ]);

  // AI Shuffle for ANY Park game (MCQ, Word Scramble, Crossword!) -> Unlimited live Groq AI questions!
  const handleAiShufflePark = async () => {
    setAiLoading(true);
    soundEngine.playShuffle();
    try {
      const deckType =
        gameType === 'word-scramble'
          ? 'park-scramble'
          : gameType === 'crossword'
            ? 'park-crossword'
            : 'park-mcq';
      const res = await fetch(`${apiBase}/api/ai/shuffle-game`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gameType: deckType, playerId: activePlayer, subType: gameType })
      });
      if (res.ok) {
        const json = await res.json();
        if (json.ok && json.data) {
          if (deckType === 'park-mcq' && Array.isArray(json.data.items) && json.data.items.length) {
            setAiExtraItems(json.data.items);
            setMcqIdx(0);
            setMcqPicked(null);
            setShowHint(false);
            soundEngine.playCorrect();
            return;
          }
          if (deckType === 'park-scramble' && Array.isArray(json.data.items) && json.data.items.length) {
            setAiScrambleItems(
              json.data.items.map((it: { id: string; emoji: string; word: string; hint: string; audioText?: string }) => ({
                ...it,
                word: String(it.word || 'STAR').toUpperCase().replace(/[^A-Z]/g, '') || 'STAR'
              }))
            );
            setScrIdx(0);
            setPickedTileIds([]);
            setScrambleSolved(false);
            soundEngine.playCorrect();
            return;
          }
          if (deckType === 'park-crossword') {
            if (isMahnoor && Array.isArray(json.data.items) && json.data.items.length) {
              setAiCwMahnoorItems(
                json.data.items.map((it: { id: string; emoji: string; word: string; audioText: string }) => ({
                  ...it,
                  word: String(it.word || 'CAT').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4) || 'CAT'
                }))
              );
              setCwIdx(0);
              setCwMahnoorPicked([]);
              setCwSolved(false);
              soundEngine.playCorrect();
              return;
            }
            if (!isMahnoor && json.data.crossword?.clues?.length) {
              const cw = json.data.crossword;
              cw.clues = cw.clues.map((c: { id: string; dir: string; emoji: string; clue: string; answer: string }) => ({
                ...c,
                answer: String(c.answer || 'STAR').toUpperCase().replace(/[^A-Z]/g, '') || 'STAR'
              }));
              setAiCwMaheenList([cw]);
              setCwIdx(0);
              setCwInputs({});
              setCwSolved(false);
              soundEngine.playCorrect();
              return;
            }
          }
        }
      }
    } catch {
      // fallback below
    } finally {
      setAiLoading(false);
    }
    setSeed(makeFreshSeed());
    setScrIdx((i) => i + 1);
    setCwIdx((i) => i + 1);
  };

  // ============================================================
  // 1. MCQ GAMES: Riddle, Spelling Detective, Picture Quiz, Vocab, Logic
  // ============================================================
  if (['riddle', 'spelling', 'picture-quiz', 'vocab', 'logic'].includes(gameType) && currentMcq) {
    const pictureOnly = isMahnoor || gameType === 'picture-quiz';
    const targetWins = 2;

    return (
      <div className="cartoon-card bg-indigo-900/95 border-amber-300/70 rounded-3xl p-5 space-y-5 animate-pop">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="px-3 py-1 rounded-full bg-indigo-950 text-amber-300 text-xs font-black">
            {challengeTitle} • {mcqCorrectCount}/{targetWins} ⭐ to Win Gift!
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={handleAiShufflePark}
              disabled={aiLoading}
              className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-fuchsia-400 text-indigo-950 text-xs font-black flex items-center gap-1 disabled:opacity-60"
            >
              <Wand2 className="w-3.5 h-3.5" />
              {aiLoading ? 'AI Creating…' : '✨ AI Shuffle (Unlimited)'}
            </button>
          </div>
        </div>

        <div className="text-center space-y-3">
          {pictureOnly ? (
            <button
              onClick={() => soundEngine.speak(currentMcq.audioText || currentMcq.prompt)}
              className="cartoon-btn mx-auto px-6 py-3.5 rounded-3xl bg-gradient-to-r from-pink-500 via-fuchsia-500 to-amber-400 border-white text-white font-black text-lg flex items-center gap-2.5"
            >
              <Volume2 className="w-7 h-7 animate-pulse" />
              <span>🔊 LISTEN!</span>
            </button>
          ) : (
            <div className="text-6xl animate-float inline-block">{currentMcq.emoji}</div>
          )}
          {currentMcq.level && (
            <div>
              <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-300/40 text-cyan-200 text-[11px] font-black">
                Level: {currentMcq.level}
              </span>
            </div>
          )}
          <h3 className="text-lg sm:text-2xl font-black text-white max-w-2xl mx-auto">
            {currentMcq.prompt}
          </h3>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          {currentMcq.options.map((opt, idx) => (
            <VisualOptionCard
              key={idx}
              text={opt}
              index={idx}
              pictureOnlyMode={pictureOnly}
              disabled={mcqPicked !== null}
              isPicked={mcqPicked === idx}
              isCorrect={idx === currentMcq.correctIndex}
              revealed={mcqPicked !== null}
              onClick={() => {
                setMcqPicked(idx);
                const right = idx === currentMcq.correctIndex;
                if (right) {
                  soundEngine.playCorrect();
                  const nextWins = mcqCorrectCount + 1;
                  setMcqCorrectCount(nextWins);
                  if (isMahnoor) soundEngine.speak('Yay Mahnoor! Amazing job!');
                  if (nextWins >= targetWins) {
                    setTimeout(() => onCompleteChallenge(challengeId, challengeTitle, 25), 550);
                  }
                } else {
                  soundEngine.playWrong();
                  if (isMahnoor) soundEngine.speak('Good try! Look at the green picture!');
                }
              }}
            />
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          {showHint ? (
            <span className="px-3.5 py-2 rounded-2xl bg-amber-400/20 text-amber-200 text-xs font-bold flex items-center gap-1.5">
              <Lightbulb className="w-4 h-4" /> {currentMcq.hint}
            </span>
          ) : (
            <button
              onClick={() => {
                setShowHint(true);
                if (isMahnoor) soundEngine.speak(currentMcq.hint);
              }}
              className="px-3 py-1.5 rounded-xl bg-indigo-800 text-amber-200 text-xs font-bold flex items-center gap-1"
            >
              <Lightbulb className="w-4 h-4" /> Hint
            </button>
          )}

          {mcqPicked !== null && mcqCorrectCount < targetWins && (
            <button
              onClick={() => {
                soundEngine.playPop();
                setMcqIdx((i) => i + 1);
                setMcqPicked(null);
                setShowHint(false);
              }}
              className="cartoon-btn px-5 py-2.5 rounded-2xl bg-emerald-400 border-white text-indigo-950 font-black text-sm ml-auto"
            >
              Next Puzzle →
            </button>
          )}
        </div>
      </div>
    );
  }

  // ============================================================
  // 2. FIND THE DIFFERENCE (Colorful Interactive Side-by-Side Scenes!)
  // ============================================================
  if (gameType === 'find-diff') {
    const total = currentDiffScene.differences.length;
    const renderScene = (variant: 'A' | 'B') => (
      <div
        className="relative w-full h-56 sm:h-64 rounded-3xl overflow-hidden border-4 border-white/70 shadow-xl select-none"
        style={{ background: `linear-gradient(to bottom, ${currentDiffScene.skyFrom}, ${currentDiffScene.skyTo})` }}
      >
        <div
          className="absolute bottom-0 inset-x-0 h-24 sm:h-28"
          style={{ backgroundColor: currentDiffScene.groundColor }}
        />
        <span className="absolute top-2 left-2 px-2.5 py-0.5 rounded-full bg-indigo-950/75 text-white text-[11px] font-black">
          Picture {variant}
        </span>
        {currentDiffScene.staticProps.map((p, i) => (
          <span
            key={i}
            className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
            style={{ left: `${p.x}%`, top: `${p.y}%`, fontSize: `${p.size}px` }}
          >
            {p.emoji}
          </span>
        ))}
        {currentDiffScene.differences.map((d) => {
          const isFound = foundDiffs.includes(d.id);
          return (
            <button
              key={d.id}
              onClick={() => {
                if (isFound) return;
                soundEngine.playCorrect();
                const next = [...foundDiffs, d.id];
                setFoundDiffs(next);
                if (isMahnoor) soundEngine.speak(`Yay! You found a difference! ${next.length} of ${total}!`);
                if (next.length >= total) {
                  setTimeout(() => onCompleteChallenge(challengeId, `Find the Difference: ${currentDiffScene.title}`, 30), 600);
                }
              }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 w-14 h-14 rounded-full flex items-center justify-center text-4xl transition-transform hover:scale-110 ${
                isFound ? 'ring-4 ring-emerald-300 bg-emerald-400/40 scale-110' : 'hover:bg-white/25'
              }`}
              style={{ left: `${d.x}%`, top: `${d.y}%` }}
              title="Tap if different!"
            >
              {variant === 'A' ? d.emojiA : d.emojiB}
            </button>
          );
        })}
      </div>
    );

    return (
      <div className="cartoon-card bg-indigo-900/95 border-pink-300/70 rounded-3xl p-5 space-y-4 animate-pop">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xl font-black text-pink-200">🖼️ Find the Difference: {currentDiffScene.title}</h3>
            <p className="text-xs text-indigo-200 font-bold">
              Tap the {total} things that look DIFFERENT between Picture A and Picture B! Found: {foundDiffs.length}/{total}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => soundEngine.speak(currentDiffScene.audioText)}
              className="px-3 py-1.5 rounded-xl bg-pink-500 text-white text-xs font-black flex items-center gap-1"
            >
              <Volume2 className="w-4 h-4" /> Listen
            </button>
            <button
              onClick={() => {
                setDiffSceneIdx((i) => i + 1);
                setFoundDiffs([]);
              }}
              className="px-3 py-1.5 rounded-xl bg-amber-400 text-indigo-950 text-xs font-black flex items-center gap-1"
            >
              <Shuffle className="w-3.5 h-3.5" /> New Picture
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {renderScene('A')}
          {renderScene('B')}
        </div>

        <div className="flex flex-wrap gap-2">
          {currentDiffScene.differences.map((d) => {
            const done = foundDiffs.includes(d.id);
            return (
              <span
                key={d.id}
                className={`px-3 py-1 rounded-full text-xs font-black ${
                  done ? 'bg-emerald-400 text-indigo-950' : 'bg-indigo-950 text-indigo-300'
                }`}
              >
                {done ? `✅ ${d.emojiA} ↔ ${d.emojiB}` : '❓ Hidden Difference'}
              </span>
            );
          })}
        </div>
      </div>
    );
  }

  // ============================================================
  // 3. HIDDEN OBJECTS TREASURE HUNT (Illustrated Interactive Scene!)
  // ============================================================
  if (gameType === 'hidden-objects') {
    const total = currentHidScene.targets.length;
    return (
      <div className="cartoon-card bg-indigo-900/95 border-emerald-300/70 rounded-3xl p-5 space-y-4 animate-pop">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xl font-black text-emerald-300">🔎 {currentHidScene.title}</h3>
            <p className="text-xs text-emerald-100 font-bold">
              Tap all {total} hidden treasures inside the park picture! ({foundHidden.length}/{total} found)
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => {
                const next = currentHidScene.targets.find((t) => !foundHidden.includes(t.id));
                if (next) soundEngine.speak(`Find and tap the ${next.name}!`);
              }}
              className="px-3 py-1.5 rounded-xl bg-pink-500 text-white text-xs font-black flex items-center gap-1"
            >
              <Volume2 className="w-4 h-4" /> Voice Clue
            </button>
            <button
              onClick={() => {
                setHidSceneIdx((i) => i + 1);
                setFoundHidden([]);
              }}
              className="px-3 py-1.5 rounded-xl bg-amber-400 text-indigo-950 text-xs font-black flex items-center gap-1"
            >
              <Shuffle className="w-3.5 h-3.5" /> New Scene
            </button>
          </div>
        </div>

        {/* Visual Picture Checklist (Mahnoor just matches the pictures!) */}
        <div className="flex flex-wrap gap-2">
          {currentHidScene.targets.map((t) => {
            const found = foundHidden.includes(t.id);
            return (
              <span
                key={t.id}
                className={`px-3.5 py-1.5 rounded-2xl text-sm font-black flex items-center gap-1.5 border-2 ${
                  found
                    ? 'bg-emerald-400 border-white text-indigo-950 line-through'
                    : 'bg-indigo-950 border-amber-300/60 text-white'
                }`}
              >
                <span className="text-2xl">{t.emoji}</span>
                <span>{t.name}</span>
                {found && <CheckCircle2 className="w-4 h-4" />}
              </span>
            );
          })}
        </div>

        {/* Interactive Treasure Scene */}
        <div
          className={`relative w-full h-72 sm:h-80 rounded-3xl overflow-hidden border-4 border-emerald-200/70 bg-gradient-to-b ${currentHidScene.bgGradient} select-none shadow-2xl`}
        >
          {currentHidScene.decor.map((d, i) => (
            <span
              key={i}
              className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none opacity-90"
              style={{ left: `${d.x}%`, top: `${d.y}%`, fontSize: `${d.size}px` }}
            >
              {d.emoji}
            </span>
          ))}

          {currentHidScene.targets.map((t) => {
            const found = foundHidden.includes(t.id);
            return (
              <button
                key={t.id}
                onClick={() => {
                  if (found) return;
                  soundEngine.playCorrect();
                  const next = [...foundHidden, t.id];
                  setFoundHidden(next);
                  if (isMahnoor) soundEngine.speak(`Yay! You found the ${t.name}!`);
                  if (next.length >= total) {
                    setTimeout(() => onCompleteChallenge(challengeId, currentHidScene.title, 30), 600);
                  }
                }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 w-14 h-14 rounded-full flex items-center justify-center transition-all ${
                  found
                    ? 'text-5xl ring-4 ring-yellow-300 bg-yellow-400/30 scale-125'
                    : 'text-3xl sm:text-4xl hover:scale-125 opacity-95'
                }`}
                style={{ left: `${t.x}%`, top: `${t.y}%` }}
              >
                {t.emoji}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // ============================================================
  // 4. WORD SCRAMBLE (Interactive Tap-to-Assemble Letter Tiles!)
  // ============================================================
  if (gameType === 'word-scramble') {
    const builtWord = pickedTileIds.map((id) => scrambledLetters.find((l) => l.id === id)?.ch || '').join('');
    const handleTapTile = (tileId: number) => {
      if (scrambleSolved || pickedTileIds.includes(tileId)) return;
      soundEngine.playPop();
      const next = [...pickedTileIds, tileId];
      setPickedTileIds(next);
      const nextWord = next.map((id) => scrambledLetters.find((l) => l.id === id)?.ch || '').join('');
      if (nextWord.length === currentScramble.word.length) {
        if (nextWord === currentScramble.word) {
          soundEngine.playCorrect();
          setScrambleSolved(true);
          if (isMahnoor) soundEngine.speak(`Hooray! You spelled ${currentScramble.word}!`);
          setTimeout(() => onCompleteChallenge(challengeId, `Word Scramble: ${currentScramble.word}`, 25), 700);
        } else {
          soundEngine.playWrong();
          setTimeout(() => setPickedTileIds([]), 550);
        }
      }
    };

    return (
      <div className="cartoon-card bg-indigo-900/95 border-amber-300/70 rounded-3xl p-6 space-y-5 text-center animate-pop">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-black text-amber-300">🔤 Word Scramble</h3>
          <div className="flex gap-2">
            <button
              onClick={() => soundEngine.speak(`Build the word ${currentScramble.word}. ${currentScramble.hint}`)}
              className="px-3 py-1.5 rounded-xl bg-pink-500 text-white text-xs font-black flex items-center gap-1"
            >
              <Volume2 className="w-4 h-4" /> Listen
            </button>
            <button
              onClick={handleAiShufflePark}
              disabled={aiLoading}
              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-fuchsia-400 text-indigo-950 text-xs font-black flex items-center gap-1 disabled:opacity-60"
            >
              <Shuffle className="w-3.5 h-3.5" /> {aiLoading ? 'AI Creating…' : '✨ AI Shuffle Word'}
            </button>
          </div>
        </div>

        <div className="text-7xl animate-float inline-block">{currentScramble.emoji}</div>
        <p className="text-sm font-bold text-amber-100">💡 Hint: {currentScramble.hint}</p>

        {/* Answer Slots */}
        <div className="flex flex-wrap justify-center gap-2">
          {currentScramble.word.split('').map((targetCh, idx) => (
            <div
              key={idx}
              className={`w-12 h-14 sm:w-14 sm:h-16 rounded-2xl border-3 flex items-center justify-center text-2xl sm:text-3xl font-black ${
                scrambleSolved
                  ? 'bg-emerald-400 border-white text-indigo-950'
                  : builtWord[idx]
                    ? 'bg-amber-400 border-white text-indigo-950'
                    : 'bg-indigo-950 border-indigo-500 text-indigo-600'
              }`}
            >
              {builtWord[idx] || (isMahnoor ? targetCh : '_')}
            </div>
          ))}
        </div>

        {/* Scrambled Tap Tiles */}
        <div className="flex flex-wrap justify-center gap-2.5 pt-2">
          {scrambledLetters.map((tile) => {
            const used = pickedTileIds.includes(tile.id);
            return (
              <button
                key={tile.id}
                disabled={used || scrambleSolved}
                onClick={() => handleTapTile(tile.id)}
                className={`cartoon-btn w-14 h-14 rounded-2xl text-2xl font-black transition ${
                  used
                    ? 'bg-indigo-950 border-indigo-800 text-indigo-700 scale-90'
                    : 'bg-gradient-to-br from-amber-400 to-orange-500 border-white text-indigo-950 hover:scale-110'
                }`}
              >
                {tile.ch}
              </button>
            );
          })}
        </div>

        {pickedTileIds.length > 0 && !scrambleSolved && (
          <button
            onClick={() => setPickedTileIds([])}
            className="px-4 py-2 rounded-xl bg-indigo-800 text-indigo-200 text-xs font-bold inline-flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Clear Letters
          </button>
        )}
      </div>
    );
  }

  // ============================================================
  // 5. CROSSWORD PUZZLES (Interactive Grid for Maheen | 3-Letter Picture Builder for Mahnoor)
  // ============================================================
  if (gameType === 'crossword') {
    if (isMahnoor) {
      const letters = seededShuffle(
        currentCwMahnoor.word.split('').map((ch, idx) => ({ id: idx, ch })),
        seed + cwIdx * 13
      );
      const built = cwMahnoorPicked.map((id) => letters.find((l) => l.id === id)?.ch || '').join('');
      return (
        <div className="cartoon-card bg-indigo-900/95 border-violet-300/70 rounded-3xl p-6 space-y-5 text-center animate-pop">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-black text-violet-200">🏰 Picture Word Blocks</h3>
            <button
              onClick={() => soundEngine.speak(currentCwMahnoor.audioText)}
              className="px-4 py-2 rounded-2xl bg-pink-500 text-white text-xs font-black flex items-center gap-1"
            >
              <Volume2 className="w-4 h-4" /> Listen!
            </button>
          </div>
          <div className="text-7xl animate-float inline-block">{currentCwMahnoor.emoji}</div>
          <div className="flex justify-center gap-3">
            {currentCwMahnoor.word.split('').map((ch, i) => (
              <div
                key={i}
                className={`w-16 h-16 rounded-2xl border-3 flex items-center justify-center text-3xl font-black ${
                  cwSolved
                    ? 'bg-emerald-400 border-white text-indigo-950'
                    : built[i]
                      ? 'bg-amber-400 border-white text-indigo-950'
                      : 'bg-indigo-950 border-violet-400 text-violet-500/60'
                }`}
              >
                {built[i] || ch}
              </div>
            ))}
          </div>
          <div className="flex justify-center gap-3">
            {letters.map((item) => {
              const used = cwMahnoorPicked.includes(item.id);
              return (
                <button
                  key={item.id}
                  disabled={used || cwSolved}
                  onClick={() => {
                    soundEngine.playPop();
                    const next = [...cwMahnoorPicked, item.id];
                    setCwMahnoorPicked(next);
                    const nextWord = next.map((id) => letters.find((l) => l.id === id)?.ch || '').join('');
                    if (nextWord.length === currentCwMahnoor.word.length) {
                      if (nextWord === currentCwMahnoor.word) {
                        soundEngine.playCorrect();
                        setCwSolved(true);
                        soundEngine.speak(`Yay Mahnoor! You built ${currentCwMahnoor.word}!`);
                        setTimeout(() => onCompleteChallenge(challengeId, `Castle Words: ${currentCwMahnoor.word}`, 25), 700);
                      } else {
                        soundEngine.playWrong();
                        setTimeout(() => setCwMahnoorPicked([]), 500);
                      }
                    }
                  }}
                  className={`cartoon-btn w-16 h-16 rounded-2xl text-3xl font-black ${
                    used ? 'bg-indigo-950 text-indigo-700' : 'bg-violet-400 border-white text-indigo-950'
                  }`}
                >
                  {item.ch}
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    // Maheen & Baba Interactive Castle Crossword!
    const allCorrect = currentCwMaheen.clues.every(
      (c) => (cwInputs[c.id] || '').trim().toUpperCase() === c.answer
    );

    return (
      <div className="cartoon-card bg-indigo-900/95 border-violet-300/70 rounded-3xl p-5 space-y-4 animate-pop">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xl font-black text-violet-200">🏰 {currentCwMaheen.title}</h3>
          <button
            onClick={handleAiShufflePark}
            disabled={aiLoading}
            className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-fuchsia-400 text-indigo-950 text-xs font-black flex items-center gap-1 disabled:opacity-60"
          >
            <Shuffle className="w-3.5 h-3.5" /> {aiLoading ? 'AI Creating…' : '✨ AI Shuffle Crossword'}
          </button>
        </div>

        <div className="space-y-3">
          {currentCwMaheen.clues.map((c) => {
            const val = (cwInputs[c.id] || '').toUpperCase();
            const isRight = val.trim() === c.answer;
            return (
              <div
                key={c.id}
                className={`p-4 rounded-2xl border-2 space-y-2 ${
                  isRight ? 'bg-emerald-900/50 border-emerald-300' : 'bg-indigo-950/90 border-violet-400/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-amber-300">{c.dir}</span>
                  {isRight && <span className="text-xs font-black text-emerald-300">✅ Solved!</span>}
                </div>
                <p className="text-sm font-bold text-white flex items-center gap-2">
                  <span className="text-2xl">{c.emoji}</span> {c.clue}
                </p>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={c.answer.length}
                    value={val}
                    onChange={(e) => setCwInputs({ ...cwInputs, [c.id]: e.target.value.toUpperCase() })}
                    placeholder={`${c.answer.length} letters (e.g. ${c.answer[0]}...)`}
                    className="w-48 px-3.5 py-2 rounded-xl bg-indigo-900 border-2 border-violet-300/60 text-white font-black tracking-[0.35em] text-lg uppercase focus:outline-none focus:border-amber-400"
                  />
                  <div className="flex gap-1">
                    {c.answer.split('').map((_, i) => (
                      <span
                        key={i}
                        className={`w-8 h-9 rounded-lg flex items-center justify-center font-black text-base ${
                          isRight ? 'bg-emerald-400 text-indigo-950' : 'bg-indigo-800 text-amber-200'
                        }`}
                      >
                        {val[i] || ''}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <button
          disabled={!allCorrect || cwSolved}
          onClick={() => {
            soundEngine.playVictory();
            setCwSolved(true);
            onCompleteChallenge(challengeId, currentCwMaheen.title, 35);
          }}
          className="cartoon-btn w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-400 to-cyan-400 border-white text-indigo-950 font-black text-base disabled:opacity-40 flex items-center justify-center gap-2"
        >
          <Sparkles className="w-5 h-5" />
          {allCorrect ? '🎉 Unlock Castle Crossword Gift!' : 'Fill all 3 crossword clues to unlock gift!'}
        </button>
      </div>
    );
  }

  // ============================================================
  // 6. PARK PICTURE MEMORY GAME
  // ============================================================
  if (gameType === 'memory') {
    const handleFlip = (idx: number) => {
      if (memOpen.length >= 2 || memCards[idx].open || memCards[idx].matched) return;
      soundEngine.playPop();
      const updated = memCards.map((c, i) => (i === idx ? { ...c, open: true } : c));
      setMemCards(updated);
      const nextOpen = [...memOpen, idx];
      setMemOpen(nextOpen);
      if (nextOpen.length === 2) {
        const [a, b] = nextOpen;
        if (updated[a].icon === updated[b].icon) {
          soundEngine.playCorrect();
          const matched = updated.map((c, i) => (i === a || i === b ? { ...c, matched: true } : c));
          setMemCards(matched);
          setMemOpen([]);
          if (matched.every((c) => c.matched)) {
            setTimeout(() => onCompleteChallenge(challengeId, 'Playground Picture Memory', 25), 500);
          }
        } else {
          setTimeout(() => {
            setMemCards((prev) => prev.map((c, i) => (i === a || i === b ? { ...c, open: false } : c)));
            setMemOpen([]);
          }, 700);
        }
      }
    };

    return (
      <div className="cartoon-card bg-indigo-900/95 border-pink-300/70 rounded-3xl p-5 space-y-4 animate-pop">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-black text-pink-200">🃏 Playground Memory Match</h3>
          <button
            onClick={() => setSeed(makeFreshSeed())}
            className="px-3 py-1.5 rounded-xl bg-amber-400 text-indigo-950 text-xs font-black flex items-center gap-1"
          >
            <Shuffle className="w-3.5 h-3.5" /> Shuffle Cards
          </button>
        </div>
        <div className="grid grid-cols-4 gap-3">
          {memCards.map((c, idx) => (
            <button
              key={c.uid}
              onClick={() => handleFlip(idx)}
              className={`cartoon-btn aspect-square rounded-2xl text-4xl sm:text-5xl flex items-center justify-center transition ${
                c.matched
                  ? 'bg-emerald-400 border-white scale-95'
                  : c.open
                    ? 'bg-white border-amber-300'
                    : 'bg-gradient-to-br from-pink-500 to-purple-600 border-pink-200'
              }`}
            >
              {c.open || c.matched ? c.icon : '🎁'}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return null;
};

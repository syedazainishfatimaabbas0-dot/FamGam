import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Shuffle, Trash2, Volume2, Eye, EyeOff, Sparkles } from 'lucide-react';
import { CRAZY_STORY_TEMPLATES, DRAW_AND_GUESS_WORDS, DREAM_HOUSE_STICKERS } from '../../data/gameContent';
import type { RoomState } from '../../types';
import { makeFreshSeed, seededShuffle } from '../../utils/shuffle';
import { getServerBaseUrl, getSocket } from '../../utils/socket';
import { soundEngine } from '../../utils/sound';

interface CreativeStudioGameProps {
  room: RoomState | null;
  onRequestShuffle: () => void;
  onFinishSession: (score: number, gameName: string) => void;
}

const COLORS = ['#ffffff', '#facc15', '#fb7185', '#38bdf8', '#4ade80', '#c084fc', '#fb923c', '#0f172a'];

export const CreativeStudioGame: React.FC<CreativeStudioGameProps> = ({
  room,
  onRequestShuffle,
  onFinishSession
}) => {
  const [tab, setTab] = useState<'draw' | 'story' | 'house'>('draw');
  const [seed, setSeed] = useState(room?.shuffleSeed || makeFreshSeed());
  const [aiWords, setAiWords] = useState<typeof DRAW_AND_GUESS_WORDS>([]);
  const [aiStories, setAiStories] = useState<typeof CRAZY_STORY_TEMPLATES>([]);
  const [aiLoading, setAiLoading] = useState(false);

  const payload = (room?.gamePayload || {}) as Record<string, unknown>;
  const roomAiCreative = payload['aiDeck_creative-studio'] as
    | {
        words?: typeof DRAW_AND_GUESS_WORDS;
        stories?: { id: string; title: string; blanks: { key: string; label: string; placeholder: string }[]; templateText: string }[];
      }
    | undefined;

  // Draw & Guess state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPosRef = useRef<{ x: number; y: number } | null>(null);
  const [brushColor, setBrushColor] = useState('#facc15');
  const [brushSize, setBrushSize] = useState(6);
  const [wordIdx, setWordIdx] = useState(0);
  const [hideWord, setHideWord] = useState(false);

  const wordDeck = useMemo(() => {
    if (roomAiCreative?.words?.length) return roomAiCreative.words;
    if (aiWords.length) return aiWords;
    return seededShuffle(DRAW_AND_GUESS_WORDS, room?.shuffleSeed || seed);
  }, [roomAiCreative, aiWords, room?.shuffleSeed, seed]);
  const currentWord = wordDeck[wordIdx % wordDeck.length];

  // Crazy Story Builder state
  const storyDeck = useMemo(() => {
    if (roomAiCreative?.stories?.length) {
      return roomAiCreative.stories.map((st) => ({
        id: st.id,
        title: st.title,
        blanks: st.blanks,
        build: (v: Record<string, string>) =>
          st.blanks.reduce(
            (acc, b) => acc.replace(new RegExp(`\\{${b.key}\\}|\\[${b.key}\\]`, 'gi'), v[b.key] || b.placeholder),
            st.templateText || `${st.title}: Baba, Maheen and Mahnoor went on a wild adventure with ${Object.values(v).filter(Boolean).join(', ')}!`
          )
      }));
    }
    if (aiStories.length) return aiStories;
    return seededShuffle(CRAZY_STORY_TEMPLATES, room?.shuffleSeed || seed);
  }, [roomAiCreative, aiStories, room?.shuffleSeed, seed]);
  const [storyIdx, setStoryIdx] = useState(0);
  const [blanks, setBlanks] = useState<Record<string, string>>({});
  const [storyResult, setStoryResult] = useState('');

  // Dream House stickers
  const [selectedSticker, setSelectedSticker] = useState('🏰');
  const [placedStickers, setPlacedStickers] = useState<{ id: number; emoji: string; x: number; y: number }[]>([
    { id: 1, emoji: '🏰', x: 50, y: 55 },
    { id: 2, emoji: '🌈', x: 50, y: 20 },
    { id: 3, emoji: '🐶', x: 25, y: 74 }
  ]);

  const drawSegment = (x0: number, y0: number, x1: number, y1: number, color: string, size: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.strokeStyle = color;
    ctx.lineWidth = size;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  };

  // Real-time Draw & Guess Socket Sync!
  useEffect(() => {
    const socket = getSocket();
    const onStroke = (s: { x0: number; y0: number; x1: number; y1: number; color: string; size: number }) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      drawSegment(s.x0 * canvas.width, s.y0 * canvas.height, s.x1 * canvas.width, s.y1 * canvas.height, s.color, s.size);
    };
    const onClear = () => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
    socket.on('draw:stroke', onStroke);
    socket.on('draw:clear', onClear);
    return () => {
      socket.off('draw:stroke', onStroke);
      socket.off('draw:clear', onClear);
    };
  }, []);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    drawingRef.current = true;
    lastPosRef.current = getCanvasPoint(e);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !lastPosRef.current || !canvasRef.current) return;
    const next = getCanvasPoint(e);
    drawSegment(lastPosRef.current.x, lastPosRef.current.y, next.x, next.y, brushColor, brushSize);
    if (room) {
      getSocket().emit('draw:stroke', {
        code: room.code,
        stroke: {
          x0: lastPosRef.current.x / canvasRef.current.width,
          y0: lastPosRef.current.y / canvasRef.current.height,
          x1: next.x / canvasRef.current.width,
          y1: next.y / canvasRef.current.height,
          color: brushColor,
          size: brushSize
        }
      });
    }
    lastPosRef.current = next;
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
    lastPosRef.current = null;
  };

  const clearCanvas = () => {
    soundEngine.playPop();
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (room) getSocket().emit('draw:clear', { code: room.code });
  };

  const handleShuffle = async () => {
    soundEngine.playShuffle();
    setAiLoading(true);
    try {
      const res = await fetch(`${getServerBaseUrl()}/api/ai/shuffle-game`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gameType: 'creative-studio', roomCode: room?.code })
      });
      if (res.ok) {
        const json = await res.json();
        if (json.ok && json.data) {
          if (Array.isArray(json.data.words) && json.data.words.length) setAiWords(json.data.words);
          if (Array.isArray(json.data.stories) && json.data.stories.length) {
            setAiStories(
              json.data.stories.map((st: { id: string; title: string; blanks: { key: string; label: string; placeholder: string }[]; templateText: string }) => ({
                id: st.id,
                title: st.title,
                blanks: st.blanks,
                build: (v: Record<string, string>) =>
                  st.blanks.reduce(
                    (acc, b) => acc.replace(new RegExp(`\\{${b.key}\\}|\\[${b.key}\\]`, 'gi'), v[b.key] || b.placeholder),
                    st.templateText || `${st.title}: Baba, Maheen & Mahnoor had fun with ${Object.values(v).filter(Boolean).join(', ')}!`
                  )
              }))
            );
          }
          setWordIdx(0);
          setStoryIdx(0);
          setBlanks({});
          setStoryResult('');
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
    setWordIdx((w) => w + 1);
    setStoryIdx((s) => s + 1);
    setBlanks({});
    setStoryResult('');
  };

  const activeStory = storyDeck[storyIdx % storyDeck.length];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-violet-500/20 to-purple-500/20 border-2 border-violet-400/50 rounded-3xl p-4">
        <div>
          <h2 className="text-2xl font-black text-violet-300">🎨 Creative Studio</h2>
          <p className="text-xs text-violet-100/90 font-semibold">
            Live multiplayer Draw &amp; Guess, Crazy Story Maker &amp; Dream House Designer!
          </p>
        </div>
        <button
          onClick={handleShuffle}
          disabled={aiLoading}
          className="cartoon-btn px-4 py-2.5 rounded-2xl bg-violet-400 border-violet-200 text-indigo-950 font-black text-sm flex items-center gap-2 disabled:opacity-60"
        >
          <Shuffle className="w-4 h-4" />
          {aiLoading ? 'AI Creating Ideas…' : '✨ AI Shuffle Creative Ideas'}
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'draw', label: '🎨 Draw & Guess (Live Sync)' },
          { id: 'story', label: '📖 Crazy Story Maker' },
          { id: 'house', label: '🏰 Dream House Designer' }
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as 'draw' | 'story' | 'house')}
            className={`px-4 py-2 rounded-2xl font-black text-sm ${
              tab === t.id ? 'bg-violet-400 text-indigo-950' : 'bg-indigo-900 text-indigo-200 border border-indigo-500/40'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'draw' && currentWord && (
        <div className="cartoon-card bg-indigo-900/90 border-violet-400/70 rounded-3xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="px-3.5 py-1.5 rounded-2xl bg-amber-400 text-indigo-950 font-black text-sm">
                {hideWord ? '🙈 Secret Word Hidden' : `Draw: ${currentWord.emoji} ${currentWord.word}`}
              </span>
              <button
                onClick={() => setHideWord((h) => !h)}
                className="p-2 rounded-xl bg-indigo-800 text-white"
                title="Hide/show secret word"
              >
                {hideWord ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              </button>
              <button
                onClick={() => {
                  soundEngine.playShuffle();
                  setWordIdx((w) => w + 1);
                  clearCanvas();
                }}
                className="px-3 py-1.5 rounded-xl bg-violet-500 text-white text-xs font-black"
              >
                New Word
              </button>
            </div>
            <button
              onClick={() => onFinishSession(35, 'Creative Studio: Draw & Guess')}
              className="px-3 py-1.5 rounded-xl bg-emerald-400 text-indigo-950 text-xs font-black"
            >
              🎉 Guessed It! (+35 pts)
            </button>
          </div>

          <canvas
            ref={canvasRef}
            width={720}
            height={380}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            className="w-full h-64 sm:h-80 rounded-2xl bg-slate-900 border-4 border-violet-300/60 touch-none cursor-crosshair"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => setBrushColor(c)}
                  className={`w-8 h-8 rounded-full border-2 ${brushColor === c ? 'border-amber-300 scale-125' : 'border-white/40'}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
            <div className="flex items-center gap-2">
              <input
                type="range"
                min={3}
                max={20}
                value={brushSize}
                onChange={(e) => setBrushSize(Number(e.target.value))}
                className="w-24 accent-amber-400"
              />
              <button
                onClick={clearCanvas}
                className="px-3 py-1.5 rounded-xl bg-rose-500 text-white text-xs font-black flex items-center gap-1"
              >
                <Trash2 className="w-4 h-4" /> Clear
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === 'story' && activeStory && (
        <div className="cartoon-card bg-indigo-900/90 border-violet-400/70 rounded-3xl p-5 space-y-4">
          <h3 className="text-xl font-black text-amber-300">📖 {activeStory.title}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {activeStory.blanks.map((b) => (
              <label key={b.key} className="block space-y-1">
                <span className="text-xs font-extrabold text-violet-200">{b.label}</span>
                <input
                  type="text"
                  value={blanks[b.key] || ''}
                  onChange={(e) => setBlanks({ ...blanks, [b.key]: e.target.value })}
                  placeholder={b.placeholder}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-indigo-950 border border-violet-400/60 text-white text-sm font-bold"
                />
              </label>
            ))}
          </div>

          <button
            onClick={() => {
              const text = activeStory.build(blanks);
              setStoryResult(text);
              soundEngine.playVictory();
              soundEngine.speak(text);
            }}
            className="cartoon-btn w-full py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-pink-400 border-white text-indigo-950 font-black flex items-center justify-center gap-2"
          >
            <Sparkles className="w-5 h-5" /> Create &amp; Read Crazy Story Aloud!
          </button>

          {storyResult && (
            <div className="p-4 rounded-2xl bg-indigo-950 border-2 border-amber-300 space-y-3 animate-pop">
              <p className="text-white font-bold leading-relaxed text-base">{storyResult}</p>
              <button
                onClick={() => soundEngine.speak(storyResult)}
                className="px-3.5 py-1.5 rounded-xl bg-pink-500 text-white text-xs font-black flex items-center gap-1"
              >
                <Volume2 className="w-4 h-4" /> Listen Again
              </button>
            </div>
          )}
        </div>
      )}

      {tab === 'house' && (
        <div className="cartoon-card bg-indigo-900/90 border-violet-400/70 rounded-3xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-lg font-black text-amber-300">🏰 Tap anywhere in the garden to place stickers!</h3>
            <button
              onClick={() => setPlacedStickers([])}
              className="px-3 py-1 rounded-xl bg-rose-500/80 text-white text-xs font-black"
            >
              Reset Yard
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {DREAM_HOUSE_STICKERS.map((s) => (
              <button
                key={s}
                onClick={() => {
                  soundEngine.playPop();
                  setSelectedSticker(s);
                }}
                className={`w-10 h-10 rounded-xl text-2xl flex items-center justify-center ${
                  selectedSticker === s ? 'bg-amber-400 scale-110 shadow' : 'bg-indigo-800 hover:bg-indigo-700'
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          <div
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const x = ((e.clientX - rect.left) / rect.width) * 100;
              const y = ((e.clientY - rect.top) / rect.height) * 100;
              soundEngine.playPop();
              setPlacedStickers((prev) => [...prev, { id: Date.now(), emoji: selectedSticker, x, y }]);
            }}
            className="relative w-full h-72 rounded-3xl overflow-hidden border-4 border-emerald-300/70 cursor-pointer select-none bg-gradient-to-b from-sky-400 via-sky-300 to-emerald-500"
          >
            <div className="absolute bottom-0 inset-x-0 h-28 bg-emerald-500/90" />
            {placedStickers.map((st) => (
              <span
                key={st.id}
                className="absolute text-4xl sm:text-5xl -translate-x-1/2 -translate-y-1/2 drop-shadow animate-pop pointer-events-none"
                style={{ left: `${st.x}%`, top: `${st.y}%` }}
              >
                {st.emoji}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

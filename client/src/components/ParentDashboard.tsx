import React, { useState } from 'react';
import {
  Sparkles,
  Check,
  X,
  PlusCircle,
  Trash2,
  ShieldCheck,
  Smartphone,
  Sliders,
  History,
  Wand2
} from 'lucide-react';
import type { AiGeneratedItem, HistoryEntry, PlayerId, PlayerProfile, QuizQuestion } from '../types';
import { getServerBaseUrl, resetSocketConnection, setServerBaseUrl } from '../utils/socket';
import { soundEngine } from '../utils/sound';

interface ParentDashboardProps {
  profiles: Record<PlayerId, PlayerProfile>;
  customQuestions: QuizQuestion[];
  aiPending: AiGeneratedItem[];
  aiApproved: AiGeneratedItem[];
  history: HistoryEntry[];
  aiProviderConfigured: boolean;
  aiProviderName?: string;
  onGenerateAi: (prompt: string, mode: 'auto' | 'mystery' | 'quiz', autoApprove: boolean, customTitle?: string) => Promise<void>;
  onApproveAi: (id: string) => Promise<void>;
  onRejectAi: (id: string) => Promise<void>;
  onDeleteAi: (id: string) => Promise<void>;
  onPlayAiInRoom: (item: AiGeneratedItem) => void;
  onChangePin: (currentPin: string, newPin: string) => Promise<{ ok: boolean; error?: string }>;
  onAddCustomQuestion: (q: Omit<QuizQuestion, 'id'>) => Promise<void>;
  onDeleteCustomQuestion: (id: string) => Promise<void>;
  onUpdateProfile: (id: PlayerId, updates: Partial<PlayerProfile>) => Promise<void>;
}

const EXAMPLE_PROMPTS = [
  'Create a 15-minute detective adventure for Maheen and Mahnoor. Maheen should solve difficult clues, while Mahnoor should identify pictures. Both should work together to rescue a missing puppy.',
  'Create a 10-minute space rocket mystery where Maheen solves planet riddles and Mahnoor matches space pictures to find Captain Comet.',
  'Create a fun 10-minute animal and science family quiz with harder questions for Maheen and picture questions for Mahnoor.'
];

export const ParentDashboard: React.FC<ParentDashboardProps> = ({
  profiles,
  customQuestions,
  aiPending,
  aiApproved,
  history,
  aiProviderConfigured,
  aiProviderName,
  onGenerateAi,
  onApproveAi,
  onRejectAi,
  onDeleteAi,
  onPlayAiInRoom,
  onChangePin,
  onAddCustomQuestion,
  onDeleteCustomQuestion,
  onUpdateProfile
}) => {
  const [tab, setTab] = useState<'ai' | 'custom' | 'profiles' | 'safety'>('ai');
  const [customTitle, setCustomTitle] = useState('');
  const [prompt, setPrompt] = useState(EXAMPLE_PROMPTS[0]);
  const [aiMode, setAiMode] = useState<'auto' | 'mystery' | 'quiz'>('auto');
  const [saveAsDraft, setSaveAsDraft] = useState(false);
  const [generating, setGenerating] = useState(false);

  // Change PIN form
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [pinMsg, setPinMsg] = useState('');

  // Custom question form
  const [qText, setQText] = useState('');
  const [qEmoji, setQEmoji] = useState('🌟');
  const [qTarget, setQTarget] = useState<'all' | 'maheen' | 'mahnoor'>('all');
  const [opt0, setOpt0] = useState('');
  const [opt1, setOpt1] = useState('');
  const [opt2, setOpt2] = useState('');
  const [opt3, setOpt3] = useState('');
  const [correctIdx, setCorrectIdx] = useState(0);
  const [qHint, setQHint] = useState('');

  // Server URL config for Android APK
  const [serverUrl, setServerUrl] = useState(getServerBaseUrl());
  const [savedUrlNotice, setSavedUrlNotice] = useState(false);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    setGenerating(true);
    soundEngine.playShuffle();
    try {
      await onGenerateAi(prompt.trim(), aiMode, !saveAsDraft, customTitle.trim());
      setCustomTitle('');
      soundEngine.playCorrect();
    } finally {
      setGenerating(false);
    }
  };

  const handleAddQ = async (e: React.FormEvent) => {
    e.preventDefault();
    const opts = [opt0, opt1, opt2, opt3].map((s) => s.trim()).filter(Boolean);
    if (!qText.trim() || opts.length < 2) return;
    await onAddCustomQuestion({
      zone: 'quiz-arena',
      target: qTarget,
      difficulty: qTarget === 'mahnoor' ? 'picture-audio' : qTarget === 'maheen' ? 'advanced' : 'family',
      emoji: qEmoji || '🌟',
      question: qText.trim(),
      options: opts,
      correctIndex: Math.min(correctIdx, opts.length - 1),
      hint: qHint.trim() || 'Think carefully!'
    });
    soundEngine.playCorrect();
    setQText('');
    setOpt0('');
    setOpt1('');
    setOpt2('');
    setOpt3('');
    setQHint('');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-blue-600/30 to-indigo-700/30 border-2 border-amber-400/60 rounded-3xl p-4">
        <div>
          <h2 className="text-2xl font-black text-amber-300 flex items-center gap-2">👑 Baba&apos;s Parent Dashboard</h2>
          <p className="text-xs text-indigo-100 font-semibold">
            Generate AI adventures, approve content, add family questions, and control safety &amp; difficulty.
          </p>
        </div>
        <span className="px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-xs font-black uppercase">
          {aiProviderConfigured ? `🤖 Live ${aiProviderName || 'AI'} Connected` : '🤖 Built-in Safe AI Active'}
        </span>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'ai', label: `✨ AI Generator & Approvals (${aiPending.length})` },
          { id: 'custom', label: `✍️ Custom Questions (${customQuestions.length})` },
          { id: 'profiles', label: '👧 Profiles & History' },
          { id: 'safety', label: '🛡️ Safety & Android Server' }
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as 'ai' | 'custom' | 'profiles' | 'safety')}
            className={`px-4 py-2 rounded-2xl font-black text-xs sm:text-sm ${
              tab === t.id ? 'bg-amber-400 text-indigo-950' : 'bg-indigo-900 text-indigo-200 border border-indigo-500/40'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: AI GENERATOR & PARENTAL APPROVAL QUEUE */}
      {tab === 'ai' && (
        <div className="space-y-4">
          <form onSubmit={handleGenerate} className="cartoon-card bg-indigo-900/90 border-amber-400/60 rounded-3xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-black text-white flex items-center gap-2">
                <Wand2 className="w-5 h-5 text-amber-300" /> Request a Personalised Game in Ordinary Language
              </h3>
              <div className="flex gap-1.5">
                {(['auto', 'mystery', 'quiz'] as const).map((m) => (
                  <button
                    type="button"
                    key={m}
                    onClick={() => setAiMode(m)}
                    className={`px-3 py-1 rounded-xl text-xs font-black capitalize ${
                      aiMode === m ? 'bg-amber-400 text-indigo-950' : 'bg-indigo-800 text-indigo-200'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <input
              type="text"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="Game Name (optional — e.g. 'Space Kitten Rescue' or leave blank for AI to name it!)"
              className="w-full px-3.5 py-2.5 rounded-2xl bg-indigo-950 border-2 border-indigo-500/60 text-white text-sm font-bold focus:outline-none focus:border-amber-400"
            />

            <textarea
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe the adventure or quiz for Maheen and Mahnoor..."
              className="w-full p-3.5 rounded-2xl bg-indigo-950 border-2 border-indigo-500/60 text-white text-sm font-semibold focus:outline-none focus:border-amber-400"
            />

            <div className="flex flex-wrap gap-2">
              {EXAMPLE_PROMPTS.map((ex, i) => (
                <button
                  type="button"
                  key={i}
                  onClick={() => setPrompt(ex)}
                  className="px-3 py-1 rounded-xl bg-indigo-800 hover:bg-indigo-700 text-indigo-200 text-xs font-bold text-left"
                >
                  💡 Idea #{i + 1}
                </button>
              ))}
            </div>

            <label className="flex items-center gap-2 text-xs font-bold text-indigo-200 cursor-pointer">
              <input
                type="checkbox"
                checked={saveAsDraft}
                onChange={(e) => setSaveAsDraft(e.target.checked)}
                className="accent-amber-400 w-4 h-4"
              />
              Save as Draft to preview first (unchecked = Baba publishes directly to play right away!)
            </label>

            <button
              type="submit"
              disabled={generating}
              className="cartoon-btn w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 via-pink-400 to-cyan-400 border-white text-indigo-950 font-black text-base flex items-center justify-center gap-2"
            >
              <Sparkles className="w-5 h-5" />
              {generating
                ? 'Creating Child-Safe Adventure…'
                : saveAsDraft
                  ? 'Generate & Save Draft for Preview'
                  : '✨ Generate & Publish Directly for Family!'}
            </button>
          </form>

          {/* Daughters' Requests & Drafts Queue */}
          <div className="rounded-3xl bg-indigo-900/75 border-2 border-fuchsia-400/50 p-5 space-y-3">
            <h3 className="text-lg font-black text-fuchsia-300">
              🛡️ Daughters&apos; Requests &amp; Saved Drafts ({aiPending.length})
            </h3>
            {aiPending.length === 0 ? (
              <p className="text-xs text-indigo-300 font-semibold">
                No pending requests from Maheen or drafts right now. When Maheen requests a custom adventure from her phone, it appears here for Baba to Approve or Reject!
              </p>
            ) : (
              aiPending.map((item) => (
                <div key={item.id} className="p-4 rounded-2xl bg-indigo-950 border border-fuchsia-400/40 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-black uppercase text-amber-300">{item.type}</span>
                      <h4 className="text-base font-black text-white">{item.title}</h4>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => onApproveAi(item.id)}
                        className="px-3.5 py-1.5 rounded-xl bg-emerald-400 text-indigo-950 font-black text-xs flex items-center gap-1"
                      >
                        <Check className="w-4 h-4" /> Approve
                      </button>
                      <button
                        onClick={() => onRejectAi(item.id)}
                        className="px-3.5 py-1.5 rounded-xl bg-rose-500 text-white font-black text-xs flex items-center gap-1"
                      >
                        <X className="w-4 h-4" /> Reject
                      </button>
                    </div>
                  </div>
                  {item.type === 'mystery' ? (
                    <div className="text-xs text-indigo-200 space-y-1">
                      <p>{item.storyIntro}</p>
                      <p className="text-emerald-300 font-bold">
                        Stages: {item.stages.map((s) => s.location).join(' → ')}
                      </p>
                    </div>
                  ) : (
                    <p className="text-xs text-indigo-200">
                      {item.questions.length} adaptive questions ready for Quiz Arena!
                    </p>
                  )}
                </div>
              ))
            )}
          </div>

          {/* Created Family AI Games — Each with 1-Click "Create Room & Play Together" + Delete! */}
          <div className="rounded-3xl bg-indigo-900/70 border-2 border-emerald-400/50 p-5 space-y-3">
            <div>
              <h3 className="text-lg font-black text-emerald-300">
                🎮 Your Created AI Games ({aiApproved.length})
              </h3>
              <p className="text-xs text-indigo-200 font-semibold">
                Tap <strong>&quot;Create Room &amp; Play&quot;</strong> on ANY game below to open its Private Room Code &amp; share with Maheen &amp; Mahnoor!
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {aiApproved.map((a) => (
                <div
                  key={a.id}
                  className="p-4 rounded-2xl bg-indigo-950/95 border-2 border-emerald-400/40 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-400/20 text-amber-300 text-[11px] font-black uppercase">
                        {a.type === 'quiz' ? `🎯 AI Quiz (${a.questions.length} Qs)` : `🔍 AI Mystery (${a.stages.length} Stages)`}
                      </span>
                      <span className="text-[10px] font-bold text-indigo-400">{a.source || 'starter'}</span>
                    </div>
                    <h4 className="text-base font-black text-white leading-snug">{a.title}</h4>
                    {a.prompt && (
                      <p className="text-xs text-indigo-300 line-clamp-2">{a.prompt}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      onClick={() => {
                        soundEngine.playCorrect();
                        onPlayAiInRoom(a);
                      }}
                      className="cartoon-btn flex-1 py-2.5 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 border-white text-indigo-950 font-black text-xs"
                    >
                      🚀 Create Room &amp; Play!
                    </button>
                    <button
                      onClick={() => {
                        soundEngine.playPop();
                        onDeleteAi(a.id);
                      }}
                      className="p-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/40 text-rose-300"
                      title="Delete this game"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CUSTOM FAMILY QUESTIONS */}
      {tab === 'custom' && (
        <div className="space-y-4">
          <form onSubmit={handleAddQ} className="cartoon-card bg-indigo-900/90 border-cyan-400/60 rounded-3xl p-5 space-y-3">
            <h3 className="text-lg font-black text-cyan-300 flex items-center gap-2">
              <PlusCircle className="w-5 h-5" /> Add a Custom Family Question
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <input
                value={qEmoji}
                onChange={(e) => setQEmoji(e.target.value)}
                placeholder="Emoji"
                className="px-3 py-2 rounded-xl bg-indigo-950 border border-indigo-500 text-white text-center text-xl"
              />
              <select
                value={qTarget}
                onChange={(e) => setQTarget(e.target.value as 'all' | 'maheen' | 'mahnoor')}
                className="sm:col-span-3 px-3 py-2 rounded-xl bg-indigo-950 border border-indigo-500 text-white text-sm font-bold"
              >
                <option value="all">For Everyone (Family Mix)</option>
                <option value="maheen">For Maheen (Advanced)</option>
                <option value="mahnoor">For Mahnoor (Picture &amp; Voice)</option>
              </select>
            </div>
            <input
              value={qText}
              onChange={(e) => setQText(e.target.value)}
              placeholder="Question (e.g. What is Mahnoor's favorite ice cream flavor?)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-indigo-950 border border-indigo-500 text-white text-sm font-bold"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {[
                { val: opt0, set: setOpt0, label: 'Option A' },
                { val: opt1, set: setOpt1, label: 'Option B' },
                { val: opt2, set: setOpt2, label: 'Option C (optional)' },
                { val: opt3, set: setOpt3, label: 'Option D (optional)' }
              ].map((o, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="correctOpt"
                    checked={correctIdx === i}
                    onChange={() => setCorrectIdx(i)}
                    className="accent-emerald-400 w-4 h-4"
                    title="Mark as correct answer"
                  />
                  <input
                    value={o.val}
                    onChange={(e) => o.set(e.target.value)}
                    placeholder={o.label}
                    className="flex-1 px-3 py-2 rounded-xl bg-indigo-950 border border-indigo-500 text-white text-xs font-bold"
                  />
                </div>
              ))}
            </div>
            <input
              value={qHint}
              onChange={(e) => setQHint(e.target.value)}
              placeholder="Helpful hint (optional)"
              className="w-full px-3.5 py-2 rounded-xl bg-indigo-950 border border-indigo-500 text-white text-xs font-bold"
            />
            <button
              type="submit"
              className="cartoon-btn w-full py-3 rounded-2xl bg-cyan-400 border-cyan-200 text-indigo-950 font-black text-sm"
            >
              Save Question to Quiz Arena Shuffle Bank
            </button>
          </form>

          <div className="space-y-2">
            {customQuestions.map((q) => (
              <div key={q.id} className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-indigo-900/80 border border-indigo-500/40">
                <div>
                  <span className="text-lg mr-2">{q.emoji}</span>
                  <span className="font-bold text-sm text-white">{q.question}</span>
                  <span className="ml-2 text-xs text-amber-300 font-black">({q.target})</span>
                </div>
                <button
                  onClick={() => onDeleteCustomQuestion(q.id)}
                  className="p-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/40 text-rose-300"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: PROFILES & HISTORY */}
      {tab === 'profiles' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {(['baba', 'maheen', 'mahnoor'] as PlayerId[]).map((pid) => {
              const p = profiles[pid];
              return (
                <div key={pid} className="cartoon-card bg-indigo-900/90 border-indigo-400/60 rounded-3xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-lg font-black text-white">{p.name}</h4>
                    <Sliders className="w-4 h-4 text-amber-300" />
                  </div>
                  <div className="text-xs text-indigo-200 font-bold">
                    Total Points: <span className="text-amber-300">{p.totalPoints}</span> • Games: {p.gamesPlayed}
                  </div>
                  <label className="block space-y-1">
                    <span className="text-xs text-indigo-300 font-bold">Difficulty Level</span>
                    <select
                      value={p.difficulty}
                      onChange={(e) => onUpdateProfile(pid, { difficulty: e.target.value as PlayerProfile['difficulty'] })}
                      className="w-full px-3 py-2 rounded-xl bg-indigo-950 border border-indigo-500 text-white text-xs font-bold"
                    >
                      <option value="picture-audio">Picture &amp; Audio (Mahnoor)</option>
                      <option value="advanced">Advanced Detective &amp; GK (Maheen)</option>
                      <option value="host">Host &amp; Family Mix (Baba)</option>
                    </select>
                  </label>
                  <label className="flex items-center gap-2 text-xs font-bold text-white cursor-pointer">
                    <input
                      type="checkbox"
                      checked={p.audioAssist}
                      onChange={(e) => onUpdateProfile(pid, { audioAssist: e.target.checked })}
                      className="accent-pink-400 w-4 h-4"
                    />
                    Auto Voice Read-Aloud
                  </label>
                </div>
              );
            })}
          </div>

          <div className="rounded-3xl bg-indigo-900/70 border border-indigo-500/40 p-4 space-y-2">
            <h4 className="text-sm font-black text-amber-300 flex items-center gap-1.5">
              <History className="w-4 h-4" /> Family Gaming History
            </h4>
            {history.slice(0, 10).map((h) => (
              <div key={h.id} className="flex justify-between text-xs p-2.5 rounded-xl bg-indigo-950/80">
                <span className="font-bold text-white">{h.gameName}</span>
                <span className="text-emerald-300 font-black">🏆 {h.winner}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: PRIVACY SAFETY & ANDROID CONNECTION */}
      {tab === 'safety' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="cartoon-card bg-emerald-950/80 border-emerald-400/60 rounded-3xl p-5 space-y-3">
            <h3 className="text-lg font-black text-emerald-300 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5" /> Child Safety &amp; Privacy Lock
            </h3>
            <ul className="space-y-2 text-xs sm:text-sm font-bold text-emerald-100">
              <li>✅ Zero advertisements or tracking SDKs</li>
              <li>✅ Private invite-code rooms only — zero strangers or public matchmaking</li>
              <li>✅ Zero public chat facilities (designed for family WhatsApp video calls)</li>
              <li>✅ Mandatory Baba approval before AI-generated stories enter gameplay</li>
              <li>✅ Zero external downloads or in-app purchases</li>
            </ul>
          </div>

          <div className="cartoon-card bg-indigo-900/90 border-cyan-400/60 rounded-3xl p-5 space-y-3">
            <h3 className="text-lg font-black text-cyan-300 flex items-center gap-2">
              <Smartphone className="w-5 h-5" /> Android Multiplayer Server URL
            </h3>
            <p className="text-xs text-indigo-200 font-semibold">
              When running the installed Android APK on Baba, Maheen &amp; Mahnoor&apos;s phones, enter your cloud or Wi-Fi server URL (e.g. <code>https://your-famgam.onrender.com</code> or <code>http://192.168.1.5:4000</code>). Leave empty when using browser on same host.
            </p>
            <input
              value={serverUrl}
              onChange={(e) => setServerUrl(e.target.value)}
              placeholder="e.g. http://192.168.1.10:4000"
              className="w-full px-3.5 py-2.5 rounded-xl bg-indigo-950 border border-cyan-400/60 text-white text-xs font-bold"
            />
            <button
              onClick={() => {
                setServerBaseUrl(serverUrl);
                resetSocketConnection();
                setSavedUrlNotice(true);
                soundEngine.playCorrect();
                setTimeout(() => setSavedUrlNotice(false), 2500);
              }}
              className="cartoon-btn w-full py-2.5 rounded-xl bg-cyan-400 border-cyan-200 text-indigo-950 font-black text-xs"
            >
              {savedUrlNotice ? '✅ Saved & Reconnected!' : 'Save Android Server URL'}
            </button>

            {/* Change Baba Host PIN */}
            <div className="pt-4 mt-4 border-t border-white/15 space-y-2.5">
              <h4 className="text-sm font-black text-amber-300">🔐 Change Baba Host PIN</h4>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="password"
                  inputMode="numeric"
                  value={currentPin}
                  onChange={(e) => setCurrentPin(e.target.value)}
                  placeholder="Current PIN"
                  className="px-3 py-2 rounded-xl bg-indigo-950 border border-indigo-500 text-white text-xs font-bold"
                />
                <input
                  type="password"
                  inputMode="numeric"
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value)}
                  placeholder="New PIN (4+ digits)"
                  className="px-3 py-2 rounded-xl bg-indigo-950 border border-indigo-500 text-white text-xs font-bold"
                />
              </div>
              {pinMsg && <p className="text-xs font-bold text-amber-200">{pinMsg}</p>}
              <button
                type="button"
                onClick={async () => {
                  const res = await onChangePin(currentPin, newPin);
                  if (res.ok) {
                    setPinMsg('✅ Baba PIN updated successfully!');
                    setCurrentPin('');
                    setNewPin('');
                    soundEngine.playCorrect();
                  } else {
                    setPinMsg(`❌ ${res.error || 'Failed to update PIN'}`);
                    soundEngine.playWrong();
                  }
                }}
                className="cartoon-btn w-full py-2 rounded-xl bg-amber-400 border-amber-200 text-indigo-950 font-black text-xs"
              >
                Update Baba PIN
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

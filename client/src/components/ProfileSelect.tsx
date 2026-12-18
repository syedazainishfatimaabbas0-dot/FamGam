import React, { useState } from 'react';
import { Lock, Sparkles, Volume2, ShieldCheck } from 'lucide-react';
import type { PlayerId, PlayerProfile } from '../types';
import { soundEngine } from '../utils/sound';

interface ProfileSelectProps {
  profiles: Record<PlayerId, PlayerProfile>;
  onSelectProfile: (id: PlayerId) => void;
  onVerifyBabaPin: (pin: string) => Promise<boolean>;
}

export const ProfileSelect: React.FC<ProfileSelectProps> = ({
  profiles,
  onSelectProfile,
  onVerifyBabaPin
}) => {
  const [pinPrompt, setPinPrompt] = useState(false);
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [checking, setChecking] = useState(false);

  const handleChoose = (id: PlayerId) => {
    soundEngine.playPop();
    if (id === 'baba') {
      setPinPrompt(true);
      setPin('');
      setPinError('');
      return;
    }
    if (id === 'mahnoor') {
      soundEngine.speak('Hello Mahnoor! Welcome to our family playground! Let us play fun picture games!');
    }
    onSelectProfile(id);
  };

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setChecking(true);
    setPinError('');
    const ok = await onVerifyBabaPin(pin);
    setChecking(false);
    if (ok) {
      soundEngine.playCorrect();
      setPinPrompt(false);
      onSelectProfile('baba');
    } else {
      soundEngine.playWrong();
      setPinError('Incorrect PIN (default is 1234)');
    }
  };

  const cards: { id: PlayerId; emoji: string; gradient: string; perks: string[] }[] = [
    {
      id: 'baba',
      emoji: '👑',
      gradient: 'from-blue-500 to-indigo-700 border-amber-300',
      perks: ['Game Host & Admin PIN', 'AI Adventure Generator', 'Shuffle Quizzes & Games Anytime']
    },
    {
      id: 'maheen',
      emoji: '🔍',
      gradient: 'from-purple-500 to-fuchsia-700 border-cyan-300',
      perks: ['Advanced Quizzes & Riddles', 'Detective & Mystery Clues', 'Logic & Strategy Challenges']
    },
    {
      id: 'mahnoor',
      emoji: '🌟',
      gradient: 'from-pink-500 to-rose-600 border-yellow-300',
      perks: ['Big Picture Quizzes', 'Voice Read-Aloud Questions', 'Animals, Memory & Visual Fun']
    }
  ];

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-gradient-to-b from-indigo-950 via-purple-950 to-slate-950">
      <div className="max-w-4xl w-full text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-bold">
          <ShieldCheck className="w-4 h-4" />
          100% Private Family Playground • Zero Ads • Zero Strangers
        </div>

        <div>
          <h1 className="text-4xl sm:text-5xl font-black tracking-tight bg-gradient-to-r from-amber-300 via-pink-300 to-cyan-300 bg-clip-text text-transparent">
            Baba &amp; Daughters
          </h1>
          <p className="text-indigo-200 mt-2 text-base sm:text-lg font-semibold">
            Who is playing on this Android device right now?
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-2">
          {cards.map((c) => {
            const p = profiles[c.id];
            return (
              <button
                key={c.id}
                onClick={() => handleChoose(c.id)}
                className={`cartoon-card bg-gradient-to-br ${c.gradient} rounded-3xl p-6 text-left hover:scale-[1.03] active:scale-[0.98] transition-transform flex flex-col justify-between`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-5xl animate-float inline-block">{c.emoji}</span>
                    <span className="px-2.5 py-1 rounded-full bg-black/25 text-xs font-extrabold text-white">
                      ⭐ {p?.totalPoints ?? 0} pts
                    </span>
                  </div>
                  <h2 className="text-2xl font-black text-white mt-4 flex items-center gap-2">
                    {p?.name || c.id}
                    {c.id === 'baba' && <Lock className="w-4 h-4 text-amber-200" />}
                    {c.id === 'mahnoor' && <Volume2 className="w-4 h-4 text-yellow-200" />}
                  </h2>
                  <p className="text-white/85 text-xs font-bold mt-0.5">{p?.title}</p>
                  <ul className="mt-4 space-y-1.5">
                    {c.perks.map((perk) => (
                      <li key={perk} className="text-xs text-white/95 font-semibold flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-yellow-300 shrink-0" />
                        {perk}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-5 w-full py-2.5 rounded-2xl bg-white/20 text-center font-black text-white text-sm backdrop-blur">
                  Play as {p?.name} →
                </div>
              </button>
            );
          })}
        </div>

        {pinPrompt && (
          <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
            <form
              onSubmit={handlePinSubmit}
              className="cartoon-card bg-indigo-900 border-amber-400 rounded-3xl p-6 max-w-sm w-full space-y-4 animate-pop text-left"
            >
              <div className="flex items-center gap-3">
                <span className="text-3xl">👑</span>
                <div>
                  <h3 className="text-xl font-black text-white">Baba Host PIN</h3>
                  <p className="text-xs text-indigo-200">Protects Parent Dashboard &amp; AI approvals</p>
                </div>
              </div>
              <input
                type="password"
                inputMode="numeric"
                autoFocus
                maxLength={8}
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="Enter PIN (default: 1234)"
                className="w-full px-4 py-3 rounded-2xl bg-indigo-950 border-2 border-indigo-400 text-white text-center text-2xl font-black tracking-widest focus:outline-none focus:border-amber-400"
              />
              {pinError && <p className="text-rose-300 text-xs font-bold text-center">{pinError}</p>}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPinPrompt(false)}
                  className="flex-1 py-2.5 rounded-2xl bg-indigo-800 text-indigo-100 font-bold text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={checking}
                  className="cartoon-btn flex-1 py-2.5 rounded-2xl bg-amber-400 border-amber-200 text-indigo-950 font-black text-sm"
                >
                  {checking ? 'Checking…' : 'Unlock Baba'}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

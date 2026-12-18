import React, { useEffect } from 'react';
import { Trophy, Sparkles } from 'lucide-react';
import { soundEngine } from '../utils/sound';

interface CelebrationOverlayProps {
  visible: boolean;
  title: string;
  subtitle: string;
  onClose: () => void;
}

const CONFETTI_PIECES = Array.from({ length: 28 }, (_, i) => ({
  id: i,
  left: `${(i * 37) % 100}%`,
  delay: `${(i % 7) * 0.12}s`,
  duration: `${2 + (i % 4) * 0.4}s`,
  emoji: ['🎉', '⭐', '🏆', '🎈', '✨', '🌈'][i % 6]
}));

export const CelebrationOverlay: React.FC<CelebrationOverlayProps> = ({
  visible,
  title,
  subtitle,
  onClose
}) => {
  useEffect(() => {
    if (visible) {
      soundEngine.playVictory();
    }
  }, [visible]);

  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-50 bg-indigo-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-hidden">
      {CONFETTI_PIECES.map((c) => (
        <span
          key={c.id}
          className="pointer-events-none fixed top-0 text-2xl sm:text-3xl"
          style={{
            left: c.left,
            animation: `confettiFall ${c.duration} linear ${c.delay} infinite`
          }}
        >
          {c.emoji}
        </span>
      ))}

      <div className="cartoon-card relative z-10 bg-gradient-to-b from-indigo-800 to-purple-900 border-amber-300 rounded-3xl p-7 max-w-md w-full text-center space-y-4 animate-pop">
        <div className="mx-auto w-20 h-20 rounded-full bg-amber-400/20 border-4 border-amber-300 flex items-center justify-center animate-bounce">
          <Trophy className="w-10 h-10 text-amber-300" />
        </div>
        <h2 className="text-3xl font-black text-amber-300">{title}</h2>
        <p className="text-white font-bold text-sm sm:text-base">{subtitle}</p>
        <button
          onClick={onClose}
          className="cartoon-btn w-full py-3 rounded-2xl bg-amber-400 border-amber-200 text-indigo-950 font-black text-base flex items-center justify-center gap-2"
        >
          <Sparkles className="w-5 h-5" />
          Awesome! Continue Playing
        </button>
      </div>
    </div>
  );
};

import React from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';

/**
 * Picture-First Option Tile designed specifically so 5-year-old Mahnoor
 * can understand every answer visually WITHOUT needing to read English!
 */
const WORD_TO_VISUAL: [RegExp, string][] = [
  [/lion/i, '🦁'], [/elephant/i, '🐘'], [/panda/i, '🐼'], [/frog/i, '🐸'], [/puppy|dog/i, '🐶'],
  [/cat|kitty/i, '🐱'], [/duck/i, '🦆'], [/cow/i, '🐄'], [/bee|honey/i, '🐝'], [/butterfly/i, '🦋'],
  [/fish/i, '🐟'], [/dolphin/i, '🐬'], [/octopus/i, '🐙'], [/owl/i, '🦉'], [/penguin/i, '🐧'],
  [/giraffe/i, '🦒'], [/kangaroo/i, '🦘'], [/turtle/i, '🐢'], [/bunny|rabbit/i, '🐰'], [/monkey/i, '🐒'],
  [/banana/i, '🍌'], [/apple/i, '🍎'], [/strawberry|berry/i, '🍓'], [/grape/i, '🍇'], [/cake/i, '🎂'],
  [/ice cream/i, '🍦'], [/pizza/i, '🍕'], [/chocolate/i, '🍫'], [/bone/i, '🦴'], [/cupcake/i, '🧁'],
  [/sun/i, '☀️'], [/moon/i, '🌙'], [/star/i, '⭐'], [/rainbow/i, '🌈'], [/cloud|storm/i, '⛈️'],
  [/rocket|space/i, '🚀'], [/planet|saturn|mars/i, '🪐'], [/plane|airplane|jet/i, '✈️'], [/car/i, '🚗'],
  [/boat|ship/i, '🚢'], [/train/i, '🚂'], [/bike|bicycle/i, '🚲'], [/umbrella/i, '☂️'],
  [/clock|time/i, '⏰'], [/mirror/i, '🪞'], [/piano/i, '🎹'], [/sponge/i, '🧽'], [/map/i, '🗺️'],
  [/key/i, '🔑'], [/crown/i, '👑'], [/book/i, '📚'], [/balloon/i, '🎈'], [/candle/i, '🕯️'],
  [/diamond/i, '💎'], [/mountain|everest/i, '🏔️'], [/ocean|pacific|sea/i, '🌊'], [/plant|leaf/i, '🌿'],
  [/light/i, '💡'], [/sound|music/i, '🎵'], [/heart/i, '❤️'], [/family|baba|laugh|everyone/i, '👨‍👧‍👧']
];

const TILE_GRADIENTS = [
  'from-pink-500/85 to-rose-600/85 border-pink-200',
  'from-sky-500/85 to-blue-600/85 border-sky-200',
  'from-amber-400/90 to-orange-500/90 border-yellow-200',
  'from-violet-500/85 to-purple-600/85 border-violet-200'
];

export function extractVisualEmoji(text: string): { emoji: string; label: string } {
  const trimmed = (text || '').trim();
  // Check if starts with an emoji/pictograph
  const emojiMatch = trimmed.match(/^(\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*)\s*(.*)$/u);
  if (emojiMatch) {
    return { emoji: emojiMatch[1], label: emojiMatch[2] || '' };
  }
  for (const [regex, em] of WORD_TO_VISUAL) {
    if (regex.test(trimmed)) {
      return { emoji: em, label: trimmed };
    }
  }
  return { emoji: '✨', label: trimmed };
}

interface VisualOptionCardProps {
  text: string;
  index: number;
  pictureOnlyMode: boolean; // true for 5-year-old Mahnoor!
  disabled: boolean;
  isPicked: boolean;
  isCorrect: boolean;
  revealed: boolean;
  onClick: () => void;
}

export const VisualOptionCard: React.FC<VisualOptionCardProps> = ({
  text,
  index,
  pictureOnlyMode,
  disabled,
  isPicked,
  isCorrect,
  revealed,
  onClick
}) => {
  const { emoji, label } = extractVisualEmoji(text);

  let style = pictureOnlyMode
    ? `bg-gradient-to-br ${TILE_GRADIENTS[index % TILE_GRADIENTS.length]} text-white hover:scale-[1.03]`
    : 'bg-indigo-800/90 border-indigo-400/60 hover:bg-indigo-700 text-white';

  if (revealed) {
    if (isCorrect) {
      style = 'bg-emerald-500 border-emerald-100 text-indigo-950 scale-[1.04] ring-4 ring-emerald-300/60';
    } else if (isPicked) {
      style = 'bg-rose-500 border-rose-200 text-white';
    } else {
      style = 'bg-indigo-950/60 border-indigo-700 text-indigo-400 opacity-60';
    }
  }

  if (pictureOnlyMode) {
    return (
      <button
        disabled={disabled}
        onClick={onClick}
        className={`cartoon-btn relative rounded-3xl p-4 sm:p-5 flex flex-col items-center justify-center gap-2 min-h-[126px] transition-all ${style}`}
      >
        <span className="text-6xl sm:text-7xl drop-shadow-md leading-none select-none">{emoji}</span>
        {label && label.length <= 14 && (
          <span className="px-2.5 py-0.5 rounded-full bg-black/25 text-xs sm:text-sm font-black tracking-wide">
            {label}
          </span>
        )}
        {revealed && isCorrect && (
          <CheckCircle2 className="w-7 h-7 absolute top-2.5 right-2.5 text-indigo-950" />
        )}
        {revealed && isPicked && !isCorrect && (
          <XCircle className="w-7 h-7 absolute top-2.5 right-2.5 text-white" />
        )}
      </button>
    );
  }

  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className={`cartoon-btn rounded-2xl p-4 text-left font-black text-base sm:text-lg flex items-center justify-between gap-2 transition ${style}`}
    >
      <span className="flex items-center gap-2.5">
        <span className="text-2xl shrink-0">{emoji}</span>
        <span>{label || text}</span>
      </span>
      {revealed && isCorrect && <CheckCircle2 className="w-6 h-6 shrink-0" />}
      {revealed && isPicked && !isCorrect && <XCircle className="w-6 h-6 shrink-0" />}
    </button>
  );
};

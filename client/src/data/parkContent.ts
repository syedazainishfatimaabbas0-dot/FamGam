import type { ParkZoneId } from '../types';

export interface ParkZoneMeta {
  id: ParkZoneId;
  name: string;
  shortLabel: string;
  emoji: string;
  color: string;
  gradient: string;
  pos3d: [number, number]; // [x, z] inside 3D Adventure Park
  voiceWelcome: string;
  activities: { id: string; label: string; emoji: string; gameType: ParkGameType }[];
}

export type ParkGameType =
  | 'riddle'
  | 'hidden-objects'
  | 'find-diff'
  | 'memory'
  | 'picture-quiz'
  | 'logic'
  | 'word-scramble'
  | 'vocab'
  | 'spelling'
  | 'crossword'
  | 'treasure-chest'
  | 'gift-shop';

export const PARK_ZONES: ParkZoneMeta[] = [
  {
    id: 'enchanted-forest',
    name: 'Enchanted Forest',
    shortLabel: 'Forest',
    emoji: '🌲',
    color: '#10b981',
    gradient: 'from-emerald-500 to-green-700',
    pos3d: [-4.6, -2.6],
    voiceWelcome: 'Welcome to the Enchanted Forest! Let us find hidden objects and solve fun riddles!',
    activities: [
      { id: 'forest-hidden', label: 'Hidden Objects Hunt', emoji: '🔎', gameType: 'hidden-objects' },
      { id: 'forest-riddle', label: 'Mystery Riddles', emoji: '🦉', gameType: 'riddle' }
    ]
  },
  {
    id: 'mystery-playground',
    name: 'Mystery Playground',
    shortLabel: 'Playground',
    emoji: '🎠',
    color: '#ec4899',
    gradient: 'from-pink-500 to-rose-600',
    pos3d: [0, -4.4],
    voiceWelcome: 'Welcome to Mystery Playground! Spot the differences and match fun pictures!',
    activities: [
      { id: 'playground-diff', label: 'Find the Difference', emoji: '🖼️', gameType: 'find-diff' },
      { id: 'playground-memory', label: 'Picture Memory Game', emoji: '🃏', gameType: 'memory' }
    ]
  },
  {
    id: 'secret-lake',
    name: 'Secret Lake',
    shortLabel: 'Lake',
    emoji: '🌊',
    color: '#06b6d4',
    gradient: 'from-cyan-500 to-blue-700',
    pos3d: [4.6, -2.6],
    voiceWelcome: 'Splash! Welcome to Secret Lake! Play Picture Quiz and fun Logic Puzzles!',
    activities: [
      { id: 'lake-pic', label: 'Picture Quiz', emoji: '🐾', gameType: 'picture-quiz' },
      { id: 'lake-logic', label: 'Logic Puzzles', emoji: '🧩', gameType: 'logic' }
    ]
  },
  {
    id: 'word-garden',
    name: 'Word Puzzle Garden',
    shortLabel: 'Garden',
    emoji: '🌻',
    color: '#f59e0b',
    gradient: 'from-amber-400 to-orange-600',
    pos3d: [4.8, 2.2],
    voiceWelcome: 'Welcome to Word Puzzle Garden! Build words and match pictures!',
    activities: [
      { id: 'garden-scramble', label: 'Word Scramble', emoji: '🔤', gameType: 'word-scramble' },
      { id: 'garden-vocab', label: 'Vocabulary Match', emoji: '📖', gameType: 'vocab' }
    ]
  },
  {
    id: 'crossword-castle',
    name: 'Crossword Castle',
    shortLabel: 'Castle',
    emoji: '🏰',
    color: '#8b5cf6',
    gradient: 'from-violet-500 to-purple-700',
    pos3d: [0, 4.4],
    voiceWelcome: 'Welcome to Crossword Castle! Solve letter puzzles and spelling quests!',
    activities: [
      { id: 'castle-spelling', label: 'Spelling Detective', emoji: '✏️', gameType: 'spelling' },
      { id: 'castle-crossword', label: 'Crossword Puzzle', emoji: '🏰', gameType: 'crossword' }
    ]
  },
  {
    id: 'treasure-cave',
    name: 'Treasure Cave',
    shortLabel: 'Treasure',
    emoji: '💎',
    color: '#eab308',
    gradient: 'from-yellow-400 to-amber-600',
    pos3d: [-4.8, 2.2],
    voiceWelcome: 'Whoa! Welcome to Treasure Cave! Work together to open the giant family treasure chest!',
    activities: [
      { id: 'cave-chest', label: 'Shared Family Treasure Chest', emoji: '🧰', gameType: 'treasure-chest' }
    ]
  },
  {
    id: 'gift-shop',
    name: 'Magical Gift Shop',
    shortLabel: 'Gifts',
    emoji: '🎁',
    color: '#f43f5e',
    gradient: 'from-fuchsia-500 to-pink-600',
    pos3d: [0, 0],
    voiceWelcome: 'Hooray! Welcome to the Magical Gift Shop! Open mystery boxes and decorate your room!',
    activities: [
      { id: 'shop-gifts', label: 'Mystery Boxes & My Virtual Room', emoji: '🎁', gameType: 'gift-shop' }
    ]
  }
];

export const PARK_REACTIONS = [
  { emoji: '🎉', text: 'Yay!' },
  { emoji: '👏', text: 'Great job!' },
  { emoji: '💡', text: 'Help me!' },
  { emoji: '❤️', text: 'Love you!' },
  { emoji: '😂', text: 'Haha!' },
  { emoji: '🧰', text: 'Chest time!' }
];

// ============================================================
// A. SPELLING DETECTIVE (Maheen: typos | Mahnoor Age 5: Picture + Starting Letter!)
// ============================================================
export const SPELLING_MAHEEN = [
  { id: 'sp-m-1', emoji: '🦋', prompt: 'Spot the CORRECT spelling:', options: ['BUTERFLY', 'BUTTERFLY', 'BUTTERFLIE', 'BATTERFLY'], correctIndex: 1, hint: 'Two Ts + FLY!' },
  { id: 'sp-m-2', emoji: '🌈', prompt: 'Fix the spelling of "BEUTIFUL":', options: ['BEUTIFUL', 'BEAUTIFULL', 'BEAUTIFUL', 'BYUTIFUL'], correctIndex: 2, hint: 'B-E-A-U-T-I-F-U-L (one L!)' },
  { id: 'sp-m-3', emoji: '💎', prompt: 'Which spelling of the cave prize is right?', options: ['TRESURE', 'TREASURE', 'TREAZURE', 'TREASUR'], correctIndex: 1, hint: 'Has E-A in the middle!' },
  { id: 'sp-m-4', emoji: '🐘', prompt: 'Spot the CORRECT animal spelling:', options: ['ELEFANT', 'ELEPHANT', 'ELAPHANT', 'ELEPHENT'], correctIndex: 1, hint: 'Uses PH for the F sound!' },
  { id: 'sp-m-5', emoji: '🏰', prompt: 'Find the correctly spelled word:', options: ['ADVENTURE', 'ADVANTURE', 'ADVENCHER', 'ADVENTUR'], correctIndex: 0, hint: 'AD-VEN-TURE!' }
];

export const SPELLING_MAHNOOR = [
  { id: 'sp-n-1', emoji: '🍎', prompt: 'A for Apple! Tap A!', audioText: 'Mahnoor! Look at the yummy red Apple! A, A, Apple starts with letter A! Tap the letter A!', options: ['🅰️ A', '🅱️ B', '🐱 C', '🐶 D'], correctIndex: 0, hint: 'A is for Apple!' },
  { id: 'sp-n-2', emoji: '🍌', prompt: 'B for Banana! Tap B!', audioText: 'Mahnoor! B, B, Banana starts with letter B! Tap the letter B!', options: ['🍎 A', '🅱️ B', '☀️ S', '🐸 F'], correctIndex: 1, hint: 'B is for Banana!' },
  { id: 'sp-n-3', emoji: '🐱', prompt: 'C for Cat! Tap C!', audioText: 'Meow! C, C, Cat starts with letter C! Tap the letter C!', options: ['🐶 D', '🐟 F', '🐱 C', '🌙 M'], correctIndex: 2, hint: 'C is for Cat!' },
  { id: 'sp-n-4', emoji: '🐶', prompt: 'D for Dog! Tap D!', audioText: 'Woof woof! D, D, Dog starts with letter D! Tap the letter D!', options: ['🐶 D', '☀️ S', '🎈 B', '🍎 A'], correctIndex: 0, hint: 'D is for Dog!' },
  { id: 'sp-n-5', emoji: '☀️', prompt: 'S for Sun! Tap S!', audioText: 'Bright yellow Sun! S, S, Sun starts with letter S! Tap the letter S!', options: ['🌙 M', '🐸 F', '☀️ S', '🐱 C'], correctIndex: 2, hint: 'S is for Sun!' }
];

// ============================================================
// B. CROSSWORD PUZZLES (Maheen: Mini-Crossword | Mahnoor: 3-Letter Picture Word Builder)
// ============================================================
export const CROSSWORD_MAHEEN = [
  {
    id: 'cw-m-1',
    title: 'Castle Nature Crossword',
    clues: [
      { id: 'c1', dir: 'ACROSS 1', emoji: '☀️', clue: 'Bright yellow star that shines in our daytime sky (3 letters)', answer: 'SUN' },
      { id: 'c2', dir: 'DOWN 2', emoji: '🐝', clue: 'Striped insect that buzzes and makes honey (3 letters)', answer: 'BEE' },
      { id: 'c3', dir: 'ACROSS 3', emoji: '🗺️', clue: 'Treasure hunters follow this to find X (3 letters)', answer: 'MAP' }
    ]
  },
  {
    id: 'cw-m-2',
    title: 'Royal Park Crossword',
    clues: [
      { id: 'c4', dir: 'ACROSS 1', emoji: '👑', clue: 'Shiny golden hat worn by a king or queen (5 letters)', answer: 'CROWN' },
      { id: 'c5', dir: 'DOWN 2', emoji: '⭐', clue: 'Twinkles high in the night sky (4 letters)', answer: 'STAR' },
      { id: 'c6', dir: 'ACROSS 3', emoji: '🔑', clue: 'Opens a locked treasure chest (3 letters)', answer: 'KEY' }
    ]
  }
];

export const CROSSWORD_MAHNOOR = [
  { id: 'cw-n-1', emoji: '🐱', word: 'CAT', audioText: 'Mahnoor! Let us spell CAT! Tap C, then A, then T to build the kitty cat word!' },
  { id: 'cw-n-2', emoji: '🐶', word: 'DOG', audioText: 'Woof! Let us spell DOG! Tap D, then O, then G!' },
  { id: 'cw-n-3', emoji: '☀️', word: 'SUN', audioText: 'Bright yellow SUN! Tap S, then U, then N!' },
  { id: 'cw-n-4', emoji: '🐝', word: 'BEE', audioText: 'Buzz buzz! Let us spell BEE! Tap B, then E, then E!' }
];

// ============================================================
// C. WORD SCRAMBLE
// ============================================================
export const SCRAMBLE_MAHEEN = [
  { id: 'sc-m-1', emoji: '🏰', word: 'CASTLE', hint: 'A royal stone building with towers!' },
  { id: 'sc-m-2', emoji: '🌈', word: 'RAINBOW', hint: 'Colorful arc after the rain!' },
  { id: 'sc-m-3', emoji: '💎', word: 'TREASURE', hint: 'Hidden gold and jewels in the cave!' },
  { id: 'sc-m-4', emoji: '🦋', word: 'GARDEN', hint: 'Where colorful flowers grow!' },
  { id: 'sc-m-5', emoji: '🚀', word: 'PLANET', hint: 'Earth and Mars are examples!' }
];

export const SCRAMBLE_MAHNOOR = [
  { id: 'sc-n-1', emoji: '🚗', word: 'CAR', hint: 'Beep beep! C - A - R', audioText: 'Mahnoor! Tap the colorful letters to make CAR! C, A, R!' },
  { id: 'sc-n-2', emoji: '🎩', word: 'HAT', hint: 'Wear it on your head! H - A - T', audioText: 'Mahnoor! Build the word HAT! H, A, T!' },
  { id: 'sc-n-3', emoji: '🚌', word: 'BUS', hint: 'Big yellow ride! B - U - S', audioText: 'Mahnoor! Build the word BUS! B, U, S!' },
  { id: 'sc-n-4', emoji: '🐷', word: 'PIG', hint: 'Oink oink! P - I - G', audioText: 'Oink oink! Build the word PIG! P, I, G!' }
];

// ============================================================
// D. MYSTERY RIDDLES (Easy / Intermediate / Challenging)
// ============================================================
export const RIDDLES_MAHEEN = [
  { id: 'rd-m-1', level: 'Intermediate', emoji: '🗺️', prompt: 'I have cities without houses, mountains without trees, and rivers without water. What am I?', options: ['🗺️ A Map', '☁️ A Cloud', '🪞 A Mirror', '📚 A Book'], correctIndex: 0, hint: 'Explorers fold me in their pocket!' },
  { id: 'rd-m-2', level: 'Challenging', emoji: '🎹', prompt: 'I have 88 keys, yet I cannot open a single treasure lock. What am I?', options: ['🔑 A Keychain', '🎹 A Piano', '🏰 A Castle', '💻 A Clock'], correctIndex: 1, hint: 'You play sweet songs on me!' },
  { id: 'rd-m-3', level: 'Easy', emoji: '🕯️', prompt: 'I am tall when I am young, and I grow short when I am old. What am I?', options: ['🌳 A Tree', '🕯️ A Candle', '🦒 A Giraffe', '🚀 A Rocket'], correctIndex: 1, hint: 'I glow on birthday cakes!' },
  { id: 'rd-m-4', level: 'Challenging', emoji: '🧽', prompt: 'I am full of tiny holes, yet I can still hold lots of water. What am I?', options: ['🧽 A Sponge', '🪣 A Bucket', '☂️ An Umbrella', '🚢 A Ship'], correctIndex: 0, hint: 'Great for making soap bubbles!' }
];

export const RIDDLES_MAHNOOR = [
  { id: 'rd-n-1', level: 'Easy', emoji: '🐝', prompt: 'Who makes yummy honey?', audioText: 'Mahnoor! Listen to the riddle! I go buzz buzz around flowers and make sweet yellow honey! Tap my picture!', options: ['🐝', '🐳', '🚗', '👟'], correctIndex: 0, hint: 'Buzz buzz yellow bee!' },
  { id: 'rd-n-2', level: 'Easy', emoji: '🦁', prompt: 'Who says ROAR?', audioText: 'Mahnoor! I have a big fluffy mane and I say ROAR! Tap my picture!', options: ['🦆', '🦁', '🍎', '🚲'], correctIndex: 1, hint: 'King of the jungle!' },
  { id: 'rd-n-3', level: 'Easy', emoji: '☂️', prompt: 'What keeps you dry in rain?', audioText: 'Mahnoor! Raindrops are falling! What do you hold over your head to stay dry?', options: ['☂️', '🍦', '⚽', '🧸'], correctIndex: 0, hint: 'Purple umbrella!' },
  { id: 'rd-n-4', level: 'Easy', emoji: '🌙', prompt: 'What shines at bedtime?', audioText: 'Mahnoor! At night time when we go to sleep, what shines bright in the dark sky?', options: ['🚗', '🍕', '🌙', '🧦'], correctIndex: 2, hint: 'Yellow glowing moon!' }
];

// ============================================================
// E. PICTURE QUIZ (Visual Animals, Fruits, Objects, Characters)
// ============================================================
export const PARK_PICTURE_QUIZ = [
  { id: 'pq-1', emoji: '🍉', prompt: 'Tap the green & red Watermelon!', audioText: 'Mahnoor! Tap the juicy green and red watermelon!', options: ['🍉', '🚌', '⏰', '🎸'], correctIndex: 0, hint: 'Sweet summer fruit!' },
  { id: 'pq-2', emoji: '🦒', prompt: 'Tap the tall Giraffe!', audioText: 'Tap the super tall animal with spots and a long neck!', options: ['🐸', '🦒', '🐟', '🐝'], correctIndex: 1, hint: 'Long spotted neck!' },
  { id: 'pq-3', emoji: '🚂', prompt: 'Tap the Choo-Choo Train!', audioText: 'Choo choo! Tap the train that rides on tracks!', options: ['🚂', '🍓', '☂️', '🧸'], correctIndex: 0, hint: 'Choo choo!' },
  { id: 'pq-4', emoji: '🦄', prompt: 'Tap the Magical Unicorn!', audioText: 'Sparkle! Tap the magical unicorn with a horn!', options: ['🐢', '🦆', '🦄', '🍌'], correctIndex: 2, hint: 'Magical horse with a horn!' },
  { id: 'pq-5', emoji: '🧁', prompt: 'Tap the Yummy Cupcake!', audioText: 'Yum yum! Tap the sweet pink cupcake!', options: ['🔑', '🧁', '🚗', '🪨'], correctIndex: 1, hint: 'Sweet frosted treat!' }
];

// ============================================================
// F. FIND THE DIFFERENCE (Interactive Illustrated SVG Scenes!)
// ============================================================
export interface DiffSpot {
  id: string;
  label: string;
  x: number; // % in 0..100
  y: number; // % in 0..100
  emojiA: string;
  emojiB: string;
}

export interface FindDiffScene {
  id: string;
  title: string;
  audioText: string;
  skyFrom: string;
  skyTo: string;
  groundColor: string;
  staticProps: { emoji: string; x: number; y: number; size: number }[];
  differences: DiffSpot[];
}

export const FIND_DIFF_SCENES: FindDiffScene[] = [
  {
    id: 'diff-park',
    title: 'Sunny Park Picnic',
    audioText: 'Look closely at both park pictures! Tap the 3 things that are DIFFERENT on the picture!',
    skyFrom: '#38bdf8',
    skyTo: '#bae6fd',
    groundColor: '#22c55e',
    staticProps: [
      { emoji: '🌳', x: 16, y: 58, size: 46 },
      { emoji: '🏠', x: 50, y: 52, size: 48 },
      { emoji: '🌸', x: 28, y: 82, size: 26 },
      { emoji: '☁️', x: 30, y: 20, size: 36 }
    ],
    differences: [
      { id: 'd1', label: 'Sun vs Moon', x: 80, y: 20, emojiA: '☀️', emojiB: '🌙' },
      { id: 'd2', label: 'Puppy vs Kitty', x: 74, y: 76, emojiA: '🐶', emojiB: '🐱' },
      { id: 'd3', label: 'Red Balloon vs Rainbow', x: 18, y: 24, emojiA: '🎈', emojiB: '🌈' }
    ]
  },
  {
    id: 'diff-lake',
    title: 'Secret Lake Boats',
    audioText: 'Look at the two lake pictures! Find and tap the 3 things that changed!',
    skyFrom: '#60a5fa',
    skyTo: '#e0f2fe',
    groundColor: '#0284c7',
    staticProps: [
      { emoji: '⛵', x: 50, y: 58, size: 48 },
      { emoji: '🏔️', x: 22, y: 40, size: 44 },
      { emoji: '☁️', x: 72, y: 22, size: 34 }
    ],
    differences: [
      { id: 'd4', label: 'Duck vs Frog', x: 22, y: 78, emojiA: '🦆', emojiB: '🐸' },
      { id: 'd5', label: 'Fish vs Octopus', x: 78, y: 76, emojiA: '🐟', emojiB: '🐙' },
      { id: 'd6', label: 'Airplane vs Rocket', x: 46, y: 20, emojiA: '✈️', emojiB: '🚀' }
    ]
  }
];

// ============================================================
// G. HIDDEN OBJECTS (Illustrated Park Treasure Hunt Scenes!)
// ============================================================
export interface HiddenItem {
  id: string;
  name: string;
  emoji: string;
  x: number;
  y: number;
}

export interface HiddenObjectScene {
  id: string;
  title: string;
  bgGradient: string;
  decor: { emoji: string; x: number; y: number; size: number }[];
  targets: HiddenItem[];
}

export const HIDDEN_OBJECT_SCENES: HiddenObjectScene[] = [
  {
    id: 'hid-forest',
    title: 'Enchanted Forest Treasure Hunt',
    bgGradient: 'from-emerald-700 via-green-600 to-teal-800',
    decor: [
      { emoji: '🌲', x: 12, y: 45, size: 54 },
      { emoji: '🌳', x: 42, y: 38, size: 58 },
      { emoji: '🌲', x: 78, y: 42, size: 54 },
      { emoji: '🌿', x: 25, y: 80, size: 36 },
      { emoji: '🍄', x: 64, y: 78, size: 32 },
      { emoji: '☁️', x: 28, y: 15, size: 36 },
      { emoji: '☁️', x: 70, y: 14, size: 36 }
    ],
    targets: [
      { id: 'h1', name: 'Golden Key', emoji: '🔑', x: 20, y: 70 },
      { id: 'h2', name: 'Cute Bunny', emoji: '🐰', x: 54, y: 72 },
      { id: 'h3', name: 'Red Apple', emoji: '🍎', x: 46, y: 34 },
      { id: 'h4', name: 'Sparkle Crown', emoji: '👑', x: 84, y: 68 }
    ]
  },
  {
    id: 'hid-cave',
    title: 'Glowing Crystal Cave Hunt',
    bgGradient: 'from-indigo-900 via-purple-800 to-slate-900',
    decor: [
      { emoji: '🪨', x: 18, y: 74, size: 46 },
      { emoji: '🪨', x: 76, y: 74, size: 48 },
      { emoji: '✨', x: 30, y: 22, size: 28 },
      { emoji: '✨', x: 72, y: 26, size: 28 },
      { emoji: '🕯️', x: 50, y: 46, size: 34 }
    ],
    targets: [
      { id: 'h5', name: 'Blue Diamond', emoji: '💎', x: 24, y: 64 },
      { id: 'h6', name: 'Golden Star', emoji: '⭐', x: 62, y: 24 },
      { id: 'h7', name: 'Magic Ring', emoji: '💍', x: 82, y: 64 },
      { id: 'h8', name: 'Teddy Bear', emoji: '🧸', x: 44, y: 76 }
    ]
  }
];

// ============================================================
// H. VOCABULARY CHALLENGES
// ============================================================
export const VOCAB_MAHEEN = [
  { id: 'vc-m-1', emoji: '🦁', prompt: 'What does "COURAGEOUS" mean?', options: ['🦁 Brave and fearless', '😴 Very sleepy', '🧊 Freezing cold', '🐢 Super slow'], correctIndex: 0, hint: 'Like a brave lion!' },
  { id: 'vc-m-2', emoji: '🔍', prompt: 'What does "CURIOUS" mean?', options: ['😡 Angry', '🔍 Eager to explore & learn', '🌧️ Rainy', '🔇 Silent'], correctIndex: 1, hint: 'Detectives love asking questions!' },
  { id: 'vc-m-3', emoji: '🏰', prompt: 'What does "MAGNIFICENT" mean?', options: ['✨ Wonderful & grand', '🪨 Tiny & dull', '🧦 Old', '🍌 Yellow'], correctIndex: 0, hint: 'Like a sparkling royal castle!' },
  { id: 'vc-m-4', emoji: '🤝', prompt: 'What does "COOPERATE" mean?', options: ['🏃 Run away', '🤝 Work together as a team', '😴 Take a nap', '🎈 Pop balloons'], correctIndex: 1, hint: 'How Baba, Maheen & Mahnoor open the treasure chest!' }
];

export const VOCAB_MAHNOOR = [
  { id: 'vc-n-1', emoji: '🔥', prompt: 'Tap something HOT!', audioText: 'Mahnoor! Tap the picture that is HOT and warm!', options: ['☀️', '🧊', '⛄', '🍦'], correctIndex: 0, hint: 'The warm yellow sun!' },
  { id: 'vc-n-2', emoji: '🧊', prompt: 'Tap something COLD!', audioText: 'Brrr! Mahnoor, tap the yummy COLD treat!', options: ['🔥', '🍦', '☀️', '🌵'], correctIndex: 1, hint: 'Cold yummy ice cream!' },
  { id: 'vc-n-3', emoji: '🐘', prompt: 'Tap the BIGGEST animal!', audioText: 'Mahnoor! Which animal is the BIGGEST one?', options: ['🐜', '🐝', '🐘', '🐞'], correctIndex: 2, hint: 'Huge grey elephant!' },
  { id: 'vc-n-4', emoji: '🚀', prompt: 'Tap the FASTEST one!', audioText: 'Zoom! Mahnoor, tap the one that goes SUPER FAST!', options: ['🐌', '🐢', '🚀', '🦥'], correctIndex: 2, hint: 'Blast off rocket!' }
];

// ============================================================
// J. LOGIC PUZZLES
// ============================================================
export const LOGIC_MAHEEN = [
  { id: 'lg-m-1', emoji: '🔢', prompt: 'Number Logic: 5, 10, 20, 40, ___ ?', options: ['50', '60', '80', '70'], correctIndex: 2, hint: 'Each number doubles (×2)!' },
  { id: 'lg-m-2', emoji: '🔑', prompt: '3 Chests: Gold is empty. Silver has snacks. Where is the Diamond?', options: ['🟡 Gold Chest', '⚪ Silver Chest', '🔵 Blue Chest', '❌ Nowhere'], correctIndex: 2, hint: 'Not Gold, not Silver!' },
  { id: 'lg-m-3', emoji: '⏰', prompt: 'Our treasure hunt starts at 4:20 and lasts 35 minutes. When does it end?', options: ['4:45', '4:55', '5:00', '4:50'], correctIndex: 1, hint: '20 + 35 = 55!' }
];

export const LOGIC_MAHNOOR = [
  { id: 'lg-n-1', emoji: '🌈', prompt: 'What comes next? ⭐ 🌙 ⭐ 🌙 ⭐ ___', audioText: 'Mahnoor! Look at the pattern! Star, Moon, Star, Moon, Star — what comes next? Tap the Moon!', options: ['🌙', '🚗', '🍎', '🐶'], correctIndex: 0, hint: 'Star then Moon!' },
  { id: 'lg-n-2', emoji: '🔴', prompt: 'Tap the picture that is RED!', audioText: 'Mahnoor! Tap the bright RED picture!', options: ['🍓', '🍌', '🐸', '🐳'], correctIndex: 0, hint: 'Red strawberry!' },
  { id: 'lg-n-3', emoji: '🐾', prompt: 'Which one lives in WATER?', audioText: 'Splash splash! Mahnoor, tap the animal that swims in water!', options: ['🐟', '🦁', '🦒', '🐘'], correctIndex: 0, hint: 'Cute swimming fish!' }
];

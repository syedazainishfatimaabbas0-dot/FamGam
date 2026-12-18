import type { MysteryAdventure, QuizQuestion, ZoneId } from '../types';

export interface ZoneMeta {
  id: ZoneId;
  name: string;
  emoji: string;
  tagline: string;
  colorFrom: string;
  colorTo: string;
  islandColor: string;
  games: string[];
}

export const ZONES: ZoneMeta[] = [
  {
    id: 'adventure-park',
    name: "Baba's Adventure Park",
    emoji: '🎢',
    tagline: '3D Multiplayer Treasure Hunt • 7 Zones • 10 Games • Gifts & Shared Chest!',
    colorFrom: 'from-emerald-400',
    colorTo: 'to-sky-600',
    islandColor: '#22c55e',
    games: ['7 3D Park Zones', '10 Learning Games', 'Virtual Gift Rooms', 'Shared Treasure Chest']
  },
  {
    id: 'quiz-arena',
    name: 'Quiz Arena',
    emoji: '🎯',
    tagline: 'GK, Picture Audio Quizzes, 5-Sec Rush & Baba Test',
    colorFrom: 'from-amber-400',
    colorTo: 'to-orange-500',
    islandColor: '#f59e0b',
    games: ['Mega Family Quiz', 'Picture & Voice Quiz', '5-Second Challenge', 'Baba Personality Test']
  },
  {
    id: 'mystery-island',
    name: 'Mystery Island',
    emoji: '🔍',
    tagline: 'Detective Rescues, Hidden Clues & Who Am I?',
    colorFrom: 'from-emerald-400',
    colorTo: 'to-teal-600',
    islandColor: '#10b981',
    games: ['Detective Rescue Mission', 'Who Am I?', 'AI Custom Adventures']
  },
  {
    id: 'brain-gym',
    name: 'Brain Gym',
    emoji: '🧠',
    tagline: 'Memory Flip, Odd One Out & Pattern Puzzles',
    colorFrom: 'from-cyan-400',
    colorTo: 'to-blue-600',
    islandColor: '#06b6d4',
    games: ['Memory Match', 'Odd One Out', 'Pattern & Shape Rush']
  },
  {
    id: 'funny-town',
    name: 'Funny Town',
    emoji: '😂',
    tagline: 'Wrong Answers Only, Guess the Sound & Charades',
    colorFrom: 'from-pink-400',
    colorTo: 'to-rose-600',
    islandColor: '#ec4899',
    games: ['Guess the Sound', 'Wrong Answers Only', 'Charades & Crazy News']
  },
  {
    id: 'creative-studio',
    name: 'Creative Studio',
    emoji: '🎨',
    tagline: 'Live Draw & Guess, Crazy Stories & Dream House',
    colorFrom: 'from-violet-400',
    colorTo: 'to-purple-600',
    islandColor: '#8b5cf6',
    games: ['Draw & Guess', 'Crazy Story Maker', 'Dream House Designer']
  },
  {
    id: 'family-arena',
    name: 'Family Arena',
    emoji: '🏆',
    tagline: 'Baba vs Maheen vs Mahnoor, Teams & Badges',
    colorFrom: 'from-yellow-400',
    colorTo: 'to-amber-600',
    islandColor: '#eab308',
    games: ['Weekly Tournament', 'Girls vs Baba', 'Badge Trophy Room']
  }
];

// ============================================================
// A. QUIZ ARENA BANK (Adaptive per Maheen, Mahnoor, Baba)
// ============================================================
export const QUIZ_QUESTIONS: QuizQuestion[] = [
  // --- MAHEEN (Advanced GK, Logic, Science, Strategy) ---
  {
    id: 'q-m-1',
    mode: 'gk',
    target: 'maheen',
    difficulty: 'advanced',
    emoji: '🪐',
    question: 'Which planet in our solar system is known as the Red Planet?',
    options: ['Venus', 'Mars', 'Jupiter', 'Mercury'],
    correctIndex: 1,
    hint: 'It is named after rusty iron dust on its surface!'
  },
  {
    id: 'q-m-2',
    mode: 'gk',
    target: 'maheen',
    difficulty: 'advanced',
    emoji: '🐙',
    question: 'How many hearts does an octopus have?',
    options: ['1 Heart', '2 Hearts', '3 Hearts', '5 Hearts'],
    correctIndex: 2,
    hint: 'Two pump blood to the gills and one to the body!'
  },
  {
    id: 'q-m-3',
    mode: 'gk',
    target: 'maheen',
    difficulty: 'advanced',
    emoji: '⚡',
    question: 'Which travels faster through the air: light or sound?',
    options: ['Sound', 'Light', 'They travel at the exact same speed', 'Wind'],
    correctIndex: 1,
    hint: 'Think of lightning and thunder!'
  },
  {
    id: 'q-m-4',
    mode: 'gk',
    target: 'maheen',
    difficulty: 'advanced',
    emoji: '🌍',
    question: 'Which is the largest ocean on Earth?',
    options: ['Atlantic Ocean', 'Indian Ocean', 'Pacific Ocean', 'Arctic Ocean'],
    correctIndex: 2,
    hint: 'It covers almost one-third of the whole planet!'
  },
  {
    id: 'q-m-5',
    mode: 'gk',
    target: 'maheen',
    difficulty: 'advanced',
    emoji: '🔢',
    question: 'What is the next number in this secret pattern: 3, 6, 12, 24, ...?',
    options: ['36', '42', '48', '30'],
    correctIndex: 2,
    hint: 'Every number doubles!'
  },
  {
    id: 'q-m-6',
    mode: 'gk',
    target: 'maheen',
    difficulty: 'advanced',
    emoji: '🐝',
    question: 'What shape are the cells inside a honeybee hive?',
    options: ['Triangles', 'Squares', 'Hexagons (6 sides)', 'Circles'],
    correctIndex: 2,
    hint: 'Bees love 6-sided shapes because they fit together with zero wasted space!'
  },
  {
    id: 'q-m-7',
    mode: 'gk',
    target: 'maheen',
    difficulty: 'advanced',
    emoji: '🌿',
    question: 'What do we call the process plants use to make food from sunlight?',
    options: ['Photosynthesis', 'Magnetism', 'Evaporation', 'Hibernation'],
    correctIndex: 0,
    hint: 'Starts with "Photo" meaning light!'
  },
  {
    id: 'q-m-8',
    mode: 'character',
    target: 'maheen',
    difficulty: 'advanced',
    emoji: '🔎',
    question: 'Guess the Character: Famous fictional detective who lives at 221B Baker Street with Dr. Watson!',
    options: ['Sherlock Holmes', 'Harry Potter', 'Peter Pan', 'Simba'],
    correctIndex: 0,
    hint: 'Elementary, my dear Watson!'
  },
  {
    id: 'q-m-9',
    mode: 'gk',
    target: 'maheen',
    difficulty: 'advanced',
    emoji: '🏔️',
    question: 'What is the tallest mountain above sea level in the world?',
    options: ['K2', 'Mount Everest', 'Mount Fuji', 'Kilimanjaro'],
    correctIndex: 1,
    hint: 'Located in the Himalayas!'
  },
  {
    id: 'q-m-10',
    mode: 'gk',
    target: 'maheen',
    difficulty: 'advanced',
    emoji: '💎',
    question: 'What is the hardest natural substance found on Earth?',
    options: ['Gold', 'Iron', 'Diamond', 'Marble'],
    correctIndex: 2,
    hint: 'It sparkles brightly in jewelry!'
  },
  {
    id: 'q-m-11',
    mode: 'gk',
    target: 'maheen',
    difficulty: 'advanced',
    emoji: '🧭',
    question: 'If you face North and turn 90 degrees to your right, which direction are you facing?',
    options: ['West', 'South', 'East', 'North-West'],
    correctIndex: 2,
    hint: 'Remember: Never Eat Soggy Waffles!'
  },
  {
    id: 'q-m-12',
    mode: 'character',
    target: 'maheen',
    difficulty: 'advanced',
    emoji: '❄️',
    question: 'Guess the Character: Queen of Arendelle who can create sparkling ice castles with her hands!',
    options: ['Moana', 'Elsa', 'Rapunzel', 'Belle'],
    correctIndex: 1,
    hint: 'Let it go!'
  },

  // --- MAHNOOR (Picture-Based, Audio Read-Aloud, Animals & Objects, Minimal Reading) ---
  {
    id: 'q-n-1',
    mode: 'picture',
    target: 'mahnoor',
    difficulty: 'picture-audio',
    emoji: '🦁',
    question: 'Tap the animal that says ROAR!',
    audioText: 'Mahnoor! Tap the picture of the big animal that says ROAR!',
    options: ['🦁 Lion', '🦆 Duck', '🐟 Fish', '🐝 Bee'],
    correctIndex: 0,
    hint: 'It has a big fluffy golden mane!'
  },
  {
    id: 'q-n-2',
    mode: 'picture',
    target: 'mahnoor',
    difficulty: 'picture-audio',
    emoji: '🍌',
    question: 'Which yellow fruit do monkeys love?',
    audioText: 'Yum yum Mahnoor! Which yellow fruit do monkeys love to eat?',
    options: ['🥦 Broccoli', '🍌 Banana', '🍄 Mushroom', '🥕 Carrot'],
    correctIndex: 1,
    hint: 'It is long and bright yellow!'
  },
  {
    id: 'q-n-3',
    mode: 'picture',
    target: 'mahnoor',
    difficulty: 'picture-audio',
    emoji: '🐘',
    question: 'Find the big grey animal with a long trunk!',
    audioText: 'Look carefully, Mahnoor! Tap the big grey animal with a long trunk!',
    options: ['🐘 Elephant', '🐰 Bunny', '🐸 Frog', '🐢 Turtle'],
    correctIndex: 0,
    hint: 'It has big floppy ears and a long nose!'
  },
  {
    id: 'q-n-4',
    mode: 'picture',
    target: 'mahnoor',
    difficulty: 'picture-audio',
    emoji: '✈️',
    question: 'Which one flies high in the sky?',
    audioText: 'Zoom zoom! Tap the picture that flies high up in the clouds!',
    options: ['🚗 Car', '🚢 Boat', '✈️ Airplane', '🚲 Bike'],
    correctIndex: 2,
    hint: 'It has two big wings!'
  },
  {
    id: 'q-n-5',
    mode: 'picture',
    target: 'mahnoor',
    difficulty: 'picture-audio',
    emoji: '🐄',
    question: 'Which animal gives us yummy milk and says MOO?',
    audioText: 'Mahnoor! Tap the farm animal that says MOO and gives us milk!',
    options: ['🐶 Puppy', '🐄 Cow', '🦉 Owl', '🐙 Octopus'],
    correctIndex: 1,
    hint: 'Black and white spots on the farm!'
  },
  {
    id: 'q-n-6',
    mode: 'picture',
    target: 'mahnoor',
    difficulty: 'picture-audio',
    emoji: '🌈',
    question: 'Tap the colorful RAINBOW!',
    audioText: 'Hooray! Can you tap the colorful rainbow in the sky?',
    options: ['⛈️ Storm', '🌈 Rainbow', '🪨 Rock', '⏰ Clock'],
    correctIndex: 1,
    hint: 'Red, orange, yellow, green, blue, purple!'
  },
  {
    id: 'q-n-7',
    mode: 'picture',
    target: 'mahnoor',
    difficulty: 'picture-audio',
    emoji: '🐼',
    question: 'Find the cute black and white Panda!',
    audioText: 'Tap the cute black and white panda bear!',
    options: ['🦒 Giraffe', '🐼 Panda', '🦩 Flamingo', '🐊 Crocodile'],
    correctIndex: 1,
    hint: 'It loves eating green bamboo!'
  },
  {
    id: 'q-n-8',
    mode: 'picture',
    target: 'mahnoor',
    difficulty: 'picture-audio',
    emoji: '🍓',
    question: 'Tap the sweet RED strawberry!',
    audioText: 'Tap the sweet red strawberry picture!',
    options: ['🍇 Grapes', '🍋 Lemon', '🍓 Strawberry', '🥑 Avocado'],
    correctIndex: 2,
    hint: 'Bright red with tiny seeds!'
  },
  {
    id: 'q-n-9',
    mode: 'picture',
    target: 'mahnoor',
    difficulty: 'picture-audio',
    emoji: '🐸',
    question: 'Which green animal hops and says RIBBIT?',
    audioText: 'Hop hop! Tap the little green animal that says ribbit!',
    options: ['🐸 Frog', '🐧 Penguin', '🦊 Fox', '🐪 Camel'],
    correctIndex: 0,
    hint: 'It sits on lily pads in a pond!'
  },
  {
    id: 'q-n-10',
    mode: 'picture',
    target: 'mahnoor',
    difficulty: 'picture-audio',
    emoji: '🎂',
    question: 'Tap the birthday cake with candles!',
    audioText: 'Happy Birthday! Tap the yummy birthday cake with candles!',
    options: ['🧦 Sock', '🎂 Cake', '🔑 Key', '📚 Book'],
    correctIndex: 1,
    hint: 'We blow out candles on it!'
  },

  // --- FIVE-SECOND LIGHTNING CHALLENGE ---
  {
    id: 'q-5s-1',
    mode: 'five-second',
    target: 'all',
    difficulty: 'family',
    emoji: '⏱️',
    question: '5-SECOND RUSH! Name 3 yellow things before the timer hits zero! Which set is ALL yellow?',
    audioText: 'Quick! Tap the group where everything is yellow!',
    options: ['☀️ Sun, 🍌 Banana, 🍋 Lemon', '🍎 Apple, 🌊 Ocean, 🌿 Leaf', '🍇 Grape, 🐼 Panda, 🚗 Car', '🍓 Berry, 🐸 Frog, ☁️ Cloud'],
    correctIndex: 0,
    hint: 'Bright and sunny!'
  },
  {
    id: 'q-5s-2',
    mode: 'five-second',
    target: 'all',
    difficulty: 'family',
    emoji: '⚡',
    question: '5-SECOND RUSH! Tap the group of ONLY animals that can SWIM!',
    audioText: 'Fast! Tap the group of animals that swim in water!',
    options: ['🐬 Dolphin, 🐟 Fish, 🐙 Octopus', '🦅 Eagle, 🦁 Lion, 🦒 Giraffe', '🐱 Cat, 🐰 Rabbit, 🐒 Monkey', '🐘 Elephant, 🐫 Camel, 🦉 Owl'],
    correctIndex: 0,
    hint: 'Splash splash in the ocean!'
  },
  {
    id: 'q-5s-3',
    mode: 'five-second',
    target: 'all',
    difficulty: 'family',
    emoji: '🚀',
    question: '5-SECOND RUSH! Tap the fastest way to travel across the ocean!',
    audioText: 'Quick! Which one goes fastest across the sky and ocean?',
    options: ['🐢 Riding a turtle', '🚲 Riding a bicycle', '✈️ Flying in a jet plane', '🛼 Roller skating'],
    correctIndex: 2,
    hint: 'Zoom through the clouds!'
  },
  {
    id: 'q-5s-4',
    mode: 'five-second',
    target: 'all',
    difficulty: 'family',
    emoji: '🍦',
    question: '5-SECOND RUSH! Which snack melts super fast in the hot sun?',
    audioText: 'Quick! Tap the yummy treat that melts in the sun!',
    options: ['🍦 Ice Cream Cone', '🥨 Pretzel', '🍿 Popcorn', '🥜 Peanuts'],
    correctIndex: 0,
    hint: 'Cold and creamy!'
  },

  // --- BABA PERSONALITY TEST ---
  {
    id: 'q-baba-1',
    mode: 'baba-test',
    target: 'all',
    difficulty: 'family',
    emoji: '👨‍👧‍👧',
    question: 'BABA PERSONALITY TEST: If Baba finds a giant box of chocolates, what does he do first?',
    audioText: 'Baba test! What does Baba do with a giant box of chocolates?',
    options: ['Shares the best pieces with Maheen & Mahnoor! 🍫', 'Hides it on the moon 🚀', 'Feeds it to a dinosaur 🦖', 'Builds a chocolate house 🏠'],
    correctIndex: 0,
    hint: 'Baba always thinks of his daughters!'
  },
  {
    id: 'q-baba-2',
    mode: 'baba-test',
    target: 'all',
    difficulty: 'family',
    emoji: '🎤',
    question: 'BABA PERSONALITY TEST: What is Baba\'s secret superhero power?',
    audioText: 'What is Baba\'s secret superhero power?',
    options: ['Making Maheen & Mahnoor laugh anytime! 😄', 'Turning invisible during chores 👻', 'Talking to squirrels 🐿️', 'Flying on a flying carpet 🧞'],
    correctIndex: 0,
    hint: 'Best dad jokes in the universe!'
  },
  {
    id: 'q-baba-3',
    mode: 'baba-test',
    target: 'all',
    difficulty: 'family',
    emoji: '🍕',
    question: 'BABA PERSONALITY TEST: Who wins when Baba challenges Maheen & Mahnoor to a family game?',
    audioText: 'Who wins when our whole family plays together?',
    options: ['Everyone wins because family time is the best! 🏆', 'The neighbor\'s cat 🐱', 'A sleepy robot 🤖', 'Nobody!'],
    correctIndex: 0,
    hint: 'Team Baba & Daughters forever!'
  },
  {
    id: 'q-baba-4',
    mode: 'baba-test',
    target: 'all',
    difficulty: 'family',
    emoji: '☕',
    question: 'BABA PERSONALITY TEST: What wakes Baba up fastest in the morning?',
    audioText: 'What wakes Baba up fastest in the morning?',
    options: ['Maheen & Mahnoor shouting "Good Morning Baba!" ☀️', 'A quiet goldfish 🐠', 'A pillow fight on Mars 🪐', 'A sleepy turtle 🐢'],
    correctIndex: 0,
    hint: 'Best alarm clock ever!'
  }
];

// ============================================================
// B. MYSTERY ISLAND — BUILT-IN ADVENTURES + WHO AM I?
// ============================================================
export const BUILTIN_MYSTERIES: MysteryAdventure[] = [
  {
    id: 'mys-cake',
    type: 'mystery',
    title: 'The Vanished Birthday Cake',
    durationMinutes: 10,
    storyIntro: 'Surprise! Someone hid Baba\'s giant chocolate birthday cake right before the party! Follow the frosting footprints across Mystery Island before the candles melt!',
    stages: [
      {
        id: 'c1',
        location: 'The Frosting Kitchen',
        emoji: '🍰🔎',
        maheenClue: {
          question: 'A recipe note says: "Take 20 strawberries, eat 5, then divide the rest equally among Baba, Maheen, and Mahnoor." How many does each person get?',
          options: ['3', '5', '6', '4'],
          correctIndex: 1,
          hint: '20 - 5 = 15, and 15 ÷ 3 = ?'
        },
        mahnoorClue: {
          question: 'Tap the sweet red strawberry clue!',
          audioText: 'Mahnoor! Tap the sweet red strawberry picture from the kitchen!',
          options: ['🍓 Strawberry', '🥾 Boot', '⏰ Clock', '🚗 Car'],
          correctIndex: 0,
          hint: 'Look for the bright red berry!'
        }
      },
      {
        id: 'c2',
        location: 'The Balloon Hallway',
        emoji: '🎈🧁',
        maheenClue: {
          question: 'Riddle on the door: "I get shorter the longer I stand, and I glow bright on birthday cakes. What am I?"',
          options: ['A Spoon', 'A Candle', 'A Balloon', 'A Ribbon'],
          correctIndex: 1,
          hint: 'You make a wish and blow me out!'
        },
        mahnoorClue: {
          question: 'Tap the floating party balloon!',
          audioText: 'Tap the bright floating party balloon, Mahnoor!',
          options: ['📚 Book', '🎈 Balloon', '🪨 Rock', '🧦 Sock'],
          correctIndex: 1,
          hint: 'It floats up in the air!'
        }
      },
      {
        id: 'c3',
        location: 'The Secret Garden Tent',
        emoji: '⛺🎂',
        maheenClue: {
          question: 'Final Lock: A playful squirrel left 3 doors: Door A has nuts, Door B has pinecones, Door C smells like chocolate frosting! Which door hides the cake?',
          options: ['Door A', 'Door B', 'Door C', 'None'],
          correctIndex: 2,
          hint: 'Follow the chocolate frosting smell!'
        },
        mahnoorClue: {
          question: 'Open Door C by tapping the Birthday Cake!',
          audioText: 'Yay Mahnoor! Tap the yummy birthday cake to save the party!',
          options: ['🐢 Turtle', '🎂 Birthday Cake', '☂️ Umbrella', '✏️ Pencil'],
          correctIndex: 1,
          hint: 'Yummy cake with candles!'
        }
      }
    ],
    victoryMessage: '🎂 Party Saved! The cheeky squirrel just wanted a tiny bite of frosting! Best detectives ever!'
  },
  {
    id: 'mys-starlight',
    type: 'mystery',
    title: 'The Secret Starlight Map',
    durationMinutes: 12,
    storyIntro: 'A shooting star dropped a glowing treasure map on Mystery Island! Maheen decodes the star riddles while Mahnoor spots the sky pictures to unlock the Wishing Chest!',
    stages: [
      {
        id: 'st1',
        location: 'Moonlight Pier',
        emoji: '🌙✨',
        maheenClue: {
          question: 'Star Code: Which planet is closest to the Sun?',
          options: ['Earth', 'Mercury', 'Neptune', 'Saturn'],
          correctIndex: 1,
          hint: 'Starts with M and is the smallest planet!'
        },
        mahnoorClue: {
          question: 'Tap the glowing yellow Moon!',
          audioText: 'Mahnoor! Look at the night sky pictures and tap the bright yellow moon!',
          options: ['🌙 Moon', '🍎 Apple', '🚌 Bus', '🪑 Chair'],
          correctIndex: 0,
          hint: 'It shines at night!'
        }
      },
      {
        id: 'st2',
        location: 'Rocket Hill',
        emoji: '🚀🪐',
        maheenClue: {
          question: 'Rocket Countdown Puzzle: 100, 90, 80, 70, ... What are the next TWO numbers?',
          options: ['65 and 55', '60 and 50', '50 and 40', '60 and 45'],
          correctIndex: 1,
          hint: 'Count backwards by 10!'
        },
        mahnoorClue: {
          question: 'Launch the Rocket! Tap the Rocket Ship!',
          audioText: '3, 2, 1, Blast off! Tap the rocket ship, Mahnoor!',
          options: ['🐸 Frog', '🚀 Rocket', '🧁 Cupcake', '🧤 Glove'],
          correctIndex: 1,
          hint: 'Zoom into space!'
        }
      },
      {
        id: 'st3',
        location: 'Wishing Star Cave',
        emoji: '⭐👑',
        maheenClue: {
          question: 'Treasure Riddle: What has keys that open no locks, space without room, and lets you enter without going inside?',
          options: ['A Keyboard', 'A Castle', 'A Suitcase', 'A Piano Bench'],
          correctIndex: 0,
          hint: 'You type on it on a computer!'
        },
        mahnoorClue: {
          question: 'Tap the sparkling Golden Star to open the chest!',
          audioText: 'Tap the bright sparkling golden star to open the treasure chest!',
          options: ['⭐ Golden Star', '🥦 Broccoli', '👟 Shoe', '🐟 Fish'],
          correctIndex: 0,
          hint: 'Twinkle twinkle little star!'
        }
      }
    ],
    victoryMessage: '🌟 The Wishing Chest burst open with rainbow stardust and 3 golden trophies for Baba, Maheen & Mahnoor!'
  }
];

export const WHO_AM_I_CARDS = [
  { id: 'w1', emoji: '🦒', clues: ['I am the tallest animal on land.', 'I love eating leaves from tall trees.', 'I have brown spots and a super long neck!'], answer: 'Giraffe', options: ['🦒 Giraffe', '🐘 Elephant', '🦓 Zebra', '🦘 Kangaroo'], correctIndex: 0 },
  { id: 'w2', emoji: '🐧', clues: ['I wear a black and white tuxedo.', 'I am a bird, but I cannot fly!', 'I slide on my belly across icy snow!'], answer: 'Penguin', options: ['🦉 Owl', '🐧 Penguin', '🦜 Parrot', '🦆 Duck'], correctIndex: 1 },
  { id: 'w3', emoji: '🐙', clues: ['I live deep in the ocean.', 'I have 8 wiggly arms!', 'I can squirt ink and change colors!'], answer: 'Octopus', options: ['🦈 Shark', '🐋 Whale', '🐙 Octopus', '🦀 Crab'], correctIndex: 2 },
  { id: 'w4', emoji: '🦋', clues: ['I start my life as a tiny caterpillar.', 'I take a nap inside a cozy cocoon.', 'I wake up with colorful painted wings!'], answer: 'Butterfly', options: ['🐝 Bee', '🐞 Ladybug', '🦋 Butterfly', '🐜 Ant'], correctIndex: 2 },
  { id: 'w5', emoji: '🦘', clues: ['I live in sunny Australia.', 'I hop really high on strong back legs.', 'I carry my baby joey in a front pouch!'], answer: 'Kangaroo', options: ['🦘 Kangaroo', '🐰 Bunny', '🐨 Koala', '🐻 Bear'], correctIndex: 0 },
  { id: 'w6', emoji: '🐝', clues: ['I buzz from flower to flower.', 'I wear yellow and black stripes.', 'I make sweet golden honey!'], answer: 'Honeybee', options: ['🦋 Butterfly', '🐝 Honeybee', '🦗 Cricket', '🕷️ Spider'], correctIndex: 1 },
  { id: 'w7', emoji: '🦉', clues: ['I stay awake at night and sleep in the day.', 'I can turn my head almost all the way around.', 'I say WHOO WHOO in the trees!'], answer: 'Owl', options: ['🦅 Eagle', '🕊️ Dove', '🦉 Owl', '🦩 Flamingo'], correctIndex: 2 }
];

// ============================================================
// C. BRAIN GYM — ODD ONE OUT, PATTERNS, MEMORY DECKS
// ============================================================
export const ODD_ONE_OUT_PUZZLES = [
  { id: 'odd-1', items: ['🍎 Apple', '🍌 Banana', '🍇 Grapes', '🚗 Car'], oddIndex: 3, reason: 'A Car is a vehicle — the other three are yummy fruits!', audioText: 'Tap the one that does NOT belong! Apple, Banana, Grapes, or Car?' },
  { id: 'odd-2', items: ['🐶 Dog', '🐱 Cat', '🐰 Rabbit', '✈️ Airplane'], oddIndex: 3, reason: 'An Airplane is not a cute pet!', audioText: 'Which one is different? Dog, Cat, Rabbit, or Airplane?' },
  { id: 'odd-3', items: ['⚽ Soccer', '🏀 Basketball', '🎾 Tennis', '🧁 Cupcake'], oddIndex: 3, reason: 'Cupcake is a sweet treat, not a sports ball!', audioText: 'Find the odd one out! Which one is NOT a ball?' },
  { id: 'odd-4', items: ['🐟 Fish', '🐬 Dolphin', '🐙 Octopus', '🦁 Lion'], oddIndex: 3, reason: 'A Lion lives on land while the others swim in the sea!', audioText: 'Which animal does NOT live in the ocean?' },
  { id: 'odd-5', items: ['☀️ Sun', '🌙 Moon', '⭐ Star', '🧦 Sock'], oddIndex: 3, reason: 'You wear a Sock on your foot — it does not float in space!', audioText: 'Which picture does NOT belong in the sky?' },
  { id: 'odd-6', items: ['🔺 Triangle', '🟥 Square', '🔵 Circle', '🍕 Pizza'], oddIndex: 3, reason: 'Pizza is food, while the others are geometry shapes!', audioText: 'Which one is NOT a plain shape?' },
  { id: 'odd-7', items: ['🎸 Guitar', '🎹 Piano', '🥁 Drum', '🥦 Broccoli'], oddIndex: 3, reason: 'Broccoli is a veggie, not a musical instrument!', audioText: 'Which picture does NOT make music?' },
  { id: 'odd-8', items: ['🚌 Bus', '🚂 Train', '🚲 Bicycle', '🐼 Panda'], oddIndex: 3, reason: 'A Panda is an animal — the others are vehicles!', audioText: 'Find the odd one out! Which one is NOT a ride?' }
];

export const PATTERN_PUZZLES = [
  { id: 'pat-1', sequence: ['⭐', '🌙', '⭐', '🌙', '⭐', '?'], options: ['🌙', '☀️', '🍎', '🚗'], correctIndex: 0, hint: 'Star, Moon, Star, Moon...' },
  { id: 'pat-2', sequence: ['🔴', '🔵', '🟢', '🔴', '🔵', '?'], options: ['🔴', '🟢', '🟡', '🟣'], correctIndex: 1, hint: 'Red, Blue, Green repeats!' },
  { id: 'pat-3', sequence: ['🐶', '🐶', '🐱', '🐶', '🐶', '?'], options: ['🐶', '🐭', '🐱', '🐸'], correctIndex: 2, hint: 'Two puppies, then one kitty!' },
  { id: 'pat-4', sequence: ['2', '4', '6', '8', '10', '?'], options: ['11', '12', '14', '15'], correctIndex: 1, hint: 'Skip count by 2s!' },
  { id: 'pat-5', sequence: ['🌸', '🌻', '🌷', '🌸', '🌻', '?'], options: ['🌷', '🌵', '🍀', '🌳'], correctIndex: 0, hint: 'Cherry blossom, Sunflower, Tulip!' },
  { id: 'pat-6', sequence: ['5', '10', '15', '20', '25', '?'], options: ['28', '30', '35', '26'], correctIndex: 1, hint: 'Add 5 each step!' },
  { id: 'pat-7', sequence: ['🔺', '🟦', '🔺', '🟦', '🔺', '?'], options: ['🟢', '⭐', '🟦', '🔺'], correctIndex: 2, hint: 'Triangle, Square, Triangle, Square!' },
  { id: 'pat-8', sequence: ['🍎', '🍌', '🍌', '🍎', '🍌', '?'], options: ['🍎', '🍇', '🍌', '🍓'], correctIndex: 2, hint: 'One apple, two bananas!' }
];

export const MEMORY_ICON_POOLS: Record<string, string[]> = {
  animals: ['🐶', '🐱', '🐼', '🦁', '🐸', '🦋', '🐙', '🦄', '🐧', '🦊'],
  treats: ['🍦', '🎂', '🍩', '🍓', '🍉', '🍕', '🧁', '🍪', '🍌', '🍭'],
  space: ['🚀', '🪐', '🌙', '⭐', '☀️', '🌈', '🛸', '☄️', '🌍', '🔭']
};

// ============================================================
// D. FUNNY TOWN — SOUNDS, WRONG ANSWERS, CHARADES, CRAZY NEWS
// ============================================================
export const GUESS_THE_SOUND_ITEMS = [
  { id: 'snd-1', soundId: 'dog', prompt: 'Listen carefully! Who is making this sound?', options: ['🐶 Happy Puppy', '🚂 Choo-Choo Train', '🔔 School Bell', '🚀 Rocket'], correctIndex: 0 },
  { id: 'snd-2', soundId: 'cat', prompt: 'Tap Play Sound! Which cute friend says this?', options: ['🦆 Duck', '🐱 Kitty Cat', '🔫 Space Laser', '🐸 Frog'], correctIndex: 1 },
  { id: 'snd-3', soundId: 'duck', prompt: 'Quack quack! Who made that silly sound?', options: ['🦁 Lion', '🔔 Bell', '🦆 Funny Duck', '🚀 Rocket'], correctIndex: 2 },
  { id: 'snd-4', soundId: 'rocket', prompt: 'WHOOSH! What just blasted off?', options: ['🚀 Space Rocket', '🐱 Kitten', '🐶 Puppy', '🔔 Dinner Bell'], correctIndex: 0 },
  { id: 'snd-5', soundId: 'boing', prompt: 'BOING BOING! What bouncy thing is this?', options: ['🚂 Train', '🦘 Bouncy Spring!', '🦆 Duck', '🐱 Cat'], correctIndex: 1 },
  { id: 'snd-6', soundId: 'bell', prompt: 'DING DING! What is ringing?', options: ['🔔 Magic Bell', '🐶 Dog', '🚀 Rocket', '🔫 Laser'], correctIndex: 0 },
  { id: 'snd-7', soundId: 'train', prompt: 'Listen to the whistle! What is arriving?', options: ['🐱 Kitty', '🚂 Choo-Choo Train', '🦘 Spring', '🦆 Duck'], correctIndex: 1 },
  { id: 'snd-8', soundId: 'laser', prompt: 'PEW PEW! What sci-fi sound is that?', options: ['🔔 Bell', '🐶 Puppy', '⚡ Space Laser!', '🚂 Train'], correctIndex: 2 }
];

export const FUNNY_PARTY_CARDS = [
  { id: 'fun-1', game: 'Wrong Answers Only', emoji: '🤪', text: 'What do you use to brush your teeth? (Remember: ONLY hilarious WRONG answers allowed!)' },
  { id: 'fun-2', game: 'Wrong Answers Only', emoji: '🍕', text: 'Where do penguins go on summer vacation? (Wrong answers only — make Baba laugh!)' },
  { id: 'fun-3', game: 'Wrong Answers Only', emoji: '👑', text: 'Why is the sky blue? (Invent the silliest wrong answer!)' },
  { id: 'fun-4', game: 'Don\'t Laugh Challenge', emoji: '🤭', text: 'Stare at Baba on video call and make your funniest chipmunk face for 10 seconds — first to laugh loses!' },
  { id: 'fun-5', game: 'Charades', emoji: '🎭', text: 'Act like a sleepy T-Rex trying to tie its shoelaces — NO talking allowed!' },
  { id: 'fun-6', game: 'Charades', emoji: '🐘', text: 'Act like an elephant eating a giant melting ice cream cone!' },
  { id: 'fun-7', game: 'Charades', emoji: '🚀', text: 'Act like an astronaut floating in zero gravity while eating spaghetti!' },
  { id: 'fun-8', game: 'Opposite Game', emoji: '🔄', text: 'Baba says a command ("Sit down!", "Look happy!", "Be quiet!") — Maheen & Mahnoor must do the EXACT OPPOSITE!' },
  { id: 'fun-9', game: 'Forbidden Word', emoji: '🚫', text: 'Describe your favorite food in 20 seconds WITHOUT saying "yummy", "good", or "eat"!' },
  { id: 'fun-10', game: 'Crazy News Reporter', emoji: '📺', text: 'BREAKING NEWS! Report live on TV: "A giant friendly purple panda just opened an ice-cream shop on the roof!"' },
  { id: 'fun-11', game: 'Crazy News Reporter', emoji: '🎙️', text: 'BREAKING NEWS! Report live: "Baba\'s shoes started dancing by themselves and won a disco trophy!"' },
  { id: 'fun-12', game: 'Wrong Answers Only', emoji: '🦖', text: 'What does a smartphone eat for breakfast? (Silliest wrong answer wins points!)' }
];

// ============================================================
// E. CREATIVE STUDIO — DRAW & GUESS, CRAZY STORIES, DREAM HOUSE
// ============================================================
export const DRAW_AND_GUESS_WORDS = [
  { id: 'dr-1', word: 'Rainbow', emoji: '🌈', level: 'easy' },
  { id: 'dr-2', word: 'Ice Cream', emoji: '🍦', level: 'easy' },
  { id: 'dr-3', word: 'Rocket Ship', emoji: '🚀', level: 'easy' },
  { id: 'dr-4', word: 'Happy Puppy', emoji: '🐶', level: 'easy' },
  { id: 'dr-5', word: 'Birthday Cake', emoji: '🎂', level: 'easy' },
  { id: 'dr-6', word: 'Butterfly', emoji: '🦋', level: 'easy' },
  { id: 'dr-7', word: 'Treehouse', emoji: '🌳', level: 'medium' },
  { id: 'dr-8', word: 'Pirate Ship', emoji: '🏴‍☠️', level: 'medium' },
  { id: 'dr-9', word: 'Unicorn', emoji: '🦄', level: 'medium' },
  { id: 'dr-10', word: 'Robot Chef', emoji: '🤖', level: 'medium' },
  { id: 'dr-11', word: 'Castle', emoji: '🏰', level: 'medium' },
  { id: 'dr-12', word: 'Smiling Sun', emoji: '☀️', level: 'easy' },
  { id: 'dr-13', word: 'Pizza Slice', emoji: '🍕', level: 'easy' },
  { id: 'dr-14', word: 'Crown', emoji: '👑', level: 'easy' }
];

export const CRAZY_STORY_TEMPLATES = [
  {
    id: 'story-1',
    title: 'The Flying Sofa Adventure',
    blanks: [
      { key: 'animal', label: 'A Funny Animal (Mahnoor picks!)', placeholder: 'e.g. Purple Panda' },
      { key: 'food', label: 'A Yummy Food (Maheen picks!)', placeholder: 'e.g. Giant Mango Pizza' },
      { key: 'place', label: 'A Wild Place (Baba picks!)', placeholder: 'e.g. The Moon Playground' },
      { key: 'superpower', label: 'A Silly Superpower', placeholder: 'e.g. Shooting Rainbow Bubbles' }
    ],
    build: (v: Record<string, string>) =>
      `One sunny Saturday, Baba, Maheen, and Mahnoor sat on their living room sofa — and suddenly it blasted off to ${v.place || 'The Moon Playground'}! There, they met a giggling ${v.animal || 'Purple Panda'} who had the superpower of ${v.superpower || 'Shooting Rainbow Bubbles'}. Together, they threw the biggest ${v.food || 'Giant Mango Pizza'} party in galaxy history and flew home just in time for bedtime!`
  },
  {
    id: 'story-2',
    title: 'The Invisible Shopping Mall',
    blanks: [
      { key: 'toy', label: 'A Magical Toy (Mahnoor picks!)', placeholder: 'e.g. Talking Teddy Bear' },
      { key: 'color', label: 'Favorite Sparkly Color', placeholder: 'e.g. Glitter Gold' },
      { key: 'gadget', label: 'A Detective Gadget (Maheen picks!)', placeholder: 'e.g. X-Ray Glasses' },
      { key: 'snack', label: 'Baba\'s Secret Snack', placeholder: 'e.g. Chocolate Samosas' }
    ],
    build: (v: Record<string, string>) =>
      `Welcome to the Invisible Shopping Mall! Maheen put on her ${v.gadget || 'X-Ray Glasses'} and spotted a ${v.color || 'Glitter Gold'} aisle full of floating shelves! Mahnoor zoomed down a rainbow escalator and grabbed a ${v.toy || 'Talking Teddy Bear'}, while Baba discovered a secret bakery serving infinite ${v.snack || 'Chocolate Samosas'}. Best shopping trip ever!`
  },
  {
    id: 'story-3',
    title: 'Baba\'s Zoo Escape',
    blanks: [
      { key: 'animal', label: 'Cheeky Zoo Animal', placeholder: 'e.g. Dancing Penguin' },
      { key: 'vehicle', label: 'Silly Vehicle', placeholder: 'e.g. Banana Skateboard' },
      { key: 'song', label: 'A Fun Song or Sound', placeholder: 'e.g. BEEP BOOP CHA-CHA' },
      { key: 'prize', label: 'Golden Prize', placeholder: 'e.g. Giant Ice Cream Trophy' }
    ],
    build: (v: Record<string, string>) =>
      `Alert! A ${v.animal || 'Dancing Penguin'} zoomed out of the zoo riding a ${v.vehicle || 'Banana Skateboard'}! Maheen drew a genius trap map, Mahnoor sang "${v.song || 'BEEP BOOP CHA-CHA'}" so loudly the penguin started giggling, and Baba caught it with a giant tickle! The mayor awarded the family a ${v.prize || 'Giant Ice Cream Trophy'}!`
  }
];

export const DREAM_HOUSE_STICKERS = [
  '🏰', '🌈', '🌳', '🌸', '🐶', '🐱', '🦄', '🛏️', '🛋️', '📺',
  '🎮', '🎨', '📚', '🎂', '🍦', '🎈', '⭐', '☀️', '🏊', '🚗', '🚀', '👑'
];

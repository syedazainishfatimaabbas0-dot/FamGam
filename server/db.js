import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'famgam-db.json');

export const VIRTUAL_GIFT_CATALOG = [
  { id: 'gift-teddy', name: 'Cuddly Teddy Bear', emoji: '🧸', category: 'Toys', rarity: 'Common' },
  { id: 'gift-doll', name: 'Princess Star Doll', emoji: '🪆', category: 'Dolls', rarity: 'Common' },
  { id: 'gift-puppy', name: 'Fluffy Park Puppy', emoji: '🐶', category: 'Pets', rarity: 'Rare' },
  { id: 'gift-kitten', name: 'Rainbow Kitty', emoji: '🐱', category: 'Pets', rarity: 'Rare' },
  { id: 'gift-unicorn', name: 'Sparkle Unicorn', emoji: '🦄', category: 'Pets', rarity: 'Epic' },
  { id: 'gift-bike', name: 'Sunshine Bicycle', emoji: '🚲', category: 'Vehicles', rarity: 'Rare' },
  { id: 'gift-crown', name: 'Golden Crown', emoji: '👑', category: 'Accessories', rarity: 'Epic' },
  { id: 'gift-dress', name: 'Fairy Party Dress', emoji: '👗', category: 'Clothes', rarity: 'Common' },
  { id: 'gift-glasses', name: 'Cool Star Glasses', emoji: '🕶️', category: 'Accessories', rarity: 'Common' },
  { id: 'gift-guitar', name: 'Magic Music Guitar', emoji: '🎸', category: 'Toys', rarity: 'Rare' },
  { id: 'gift-castle', name: 'Mini Crystal Castle', emoji: '🏰', category: 'Decor', rarity: 'Epic' },
  { id: 'gift-rainbow', name: 'Glowing Rainbow Lamp', emoji: '🌈', category: 'Decor', rarity: 'Rare' },
  { id: 'gift-balloon', name: 'Floating Party Balloons', emoji: '🎈', category: 'Decor', rarity: 'Common' },
  { id: 'gift-scooter', name: 'Turbo Pink Scooter', emoji: '🛴', category: 'Vehicles', rarity: 'Rare' },
  { id: 'gift-rocket', name: 'Starlight Toy Rocket', emoji: '🚀', category: 'Toys', rarity: 'Epic' },
  { id: 'gift-butterfly', name: 'Fluttering Fairy Wings', emoji: '🦋', category: 'Accessories', rarity: 'Rare' },
  { id: 'gift-cupcake', name: 'Sparkle Bakery Stand', emoji: '🧁', category: 'Decor', rarity: 'Common' },
  { id: 'gift-trophy', name: 'Diamond Family Trophy', emoji: '🏆', category: 'Teamwork', rarity: 'Legendary' }
];

function createDefaultParkPlayer(starterGift) {
  return {
    level: 1,
    stars: 0,
    completedChallenges: [],
    gifts: [
      { ...starterGift, uid: `starter-${starterGift.id}`, x: 50, y: 65 }
    ],
    mysteryBoxesAvailable: 1,
    mysteryBoxesOpened: 0,
    certificates: [],
    currentParkZone: 'enchanted-forest',
    streak: 0
  };
}

const DEFAULT_DB = {
  settings: {
    parentPin: process.env.PARENT_PIN || '1234',
    aiStrictSafety: true,
    requireApproval: true,
    autoShuffleOnStart: true,
    soundEffects: true,
    backgroundMusic: true,
    familyName: 'Baba & Daughters'
  },
  profiles: {
    baba: {
      id: 'baba',
      name: 'Baba',
      role: 'host',
      title: 'Game Master & Dad',
      difficulty: 'host',
      audioAssist: false,
      avatarColor: '#3b82f6',
      accentColor: '#f59e0b',
      totalPoints: 250,
      weeklyPoints: 120,
      gamesPlayed: 4,
      badges: ['👑 Family Host', '🎯 Quiz Master']
    },
    maheen: {
      id: 'maheen',
      name: 'Maheen',
      role: 'player',
      title: 'Super Detective & Strategist',
      difficulty: 'advanced',
      audioAssist: false,
      avatarColor: '#a855f7',
      accentColor: '#22d3ee',
      totalPoints: 310,
      weeklyPoints: 165,
      gamesPlayed: 5,
      badges: ['🔍 Master Detective', '🧠 Brain Champion']
    },
    mahnoor: {
      id: 'mahnoor',
      name: 'Mahnoor',
      role: 'player',
      title: 'Picture Explorer (Age 5)',
      difficulty: 'picture-audio',
      audioAssist: true,
      avatarColor: '#ec4899',
      accentColor: '#facc15',
      totalPoints: 295,
      weeklyPoints: 155,
      gamesPlayed: 5,
      badges: ['🌟 Picture Genius', '🐾 Animal Friend']
    }
  },
  adventurePark: {
    players: {
      baba: createDefaultParkPlayer(VIRTUAL_GIFT_CATALOG[6]),
      maheen: createDefaultParkPlayer(VIRTUAL_GIFT_CATALOG[4]),
      mahnoor: createDefaultParkPlayer(VIRTUAL_GIFT_CATALOG[0])
    },
    sharedChest: {
      cycle: 1,
      locks: { baba: false, maheen: false, mahnoor: false },
      openedCount: 0,
      lastOpenedAt: null
    },
    familyCertificates: []
  },
  customQuestions: [
    {
      id: 'custom-1',
      zone: 'quiz-arena',
      target: 'all',
      difficulty: 'family',
      emoji: '👨‍👧‍👧',
      question: "What is Baba's number one favorite activity on weekends?",
      options: ['Playing games with Maheen & Mahnoor', 'Sleeping all day', 'Doing taxes', 'Cleaning the roof'],
      correctIndex: 0,
      hint: 'It involves laughing together!',
      createdAt: new Date().toISOString()
    }
  ],
  aiPending: [],
  aiApproved: [
    {
      id: 'ai-starter-puppy',
      type: 'mystery',
      title: 'The Missing Puppy of Sunny Park',
      prompt: 'Create a collaborative detective adventure where Maheen solves logical clues and Mahnoor matches picture clues to rescue a missing puppy.',
      durationMinutes: 15,
      approved: true,
      createdAt: new Date().toISOString(),
      storyIntro: 'Oh no! Little Coco the puppy chased a rainbow butterfly into Sunny Park and got lost! Baba, Maheen, and Mahnoor must work together to follow the paw prints and bring Coco safely home.',
      stages: [
        {
          id: 's1',
          location: 'The Flower Gate',
          emoji: '🌸🐾',
          maheenClue: {
            question: 'Detective Maheen! A garden sign says: "Coco ran past the gate whose number equals 3 × 4 + 2." Which gate number did Coco pass?',
            options: ['Gate 12', 'Gate 14', 'Gate 16', 'Gate 10'],
            correctIndex: 1,
            hint: 'First multiply 3 × 4, then add 2!'
          },
          mahnoorClue: {
            question: 'Tap the pretty butterfly!',
            audioText: 'Mahnoor! Tap the picture of the colorful butterfly that Coco the puppy was chasing!',
            options: ['🦋', '🚗', '☂️', '⏰'],
            correctIndex: 0,
            hint: 'Find the butterfly with pretty wings!'
          }
        },
        {
          id: 's2',
          location: 'The Whispering Bakery',
          emoji: '🧁🦴',
          maheenClue: {
            question: 'The baker saw Coco sniff a treat that starts with B, rhymes with "cone", and dogs love to chew it. What clue did Coco leave?',
            options: ['A Balloon', 'A Bone', 'A Book', 'A Boat'],
            correctIndex: 1,
            hint: 'Dogs bury this treat in the yard!'
          },
          mahnoorClue: {
            question: 'Tap the puppy bone!',
            audioText: 'Look at the pictures, Mahnoor! Tap the yummy white bone for Coco the puppy!',
            options: ['🍎', '🦴', '🧦', '✏️'],
            correctIndex: 1,
            hint: 'Find the white puppy bone!'
          }
        },
        {
          id: 's3',
          location: 'The Rainbow Treehouse',
          emoji: '🌳🐶',
          maheenClue: {
            question: 'Final Lock! Three boxes: Red is empty, Blue has toys, and Coco is NOT in Red or Blue. Which box hides the treehouse key?',
            options: ['Red Box', 'Blue Box', 'Green Box', 'No Box'],
            correctIndex: 2,
            hint: 'Use elimination — not Red, not Blue!'
          },
          mahnoorClue: {
            question: 'Tap the cute puppy!',
            audioText: 'Hooray Mahnoor! Tap the cute puppy picture to rescue Coco!',
            options: ['🐸', '🐙', '🐶', '🐧'],
            correctIndex: 2,
            hint: 'Woof woof! Find the cute puppy!'
          }
        }
      ],
      victoryMessage: 'Woof woof! 🎉 You rescued Coco the Puppy! Amazing teamwork by Baba, Maheen, and Mahnoor!'
    }
  ],
  history: [
    {
      id: 'hist-welcome',
      playedAt: new Date().toISOString(),
      zone: 'Family Arena',
      gameName: 'Welcome Warm-Up',
      winner: 'Team Baba & Daughters',
      scores: { baba: 120, maheen: 165, mahnoor: 155 }
    }
  ]
};

function ensureDb() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify(DEFAULT_DB, null, 2), 'utf8');
  }
}

export function readDb() {
  ensureDb();
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    const mergedPark = {
      ...DEFAULT_DB.adventurePark,
      ...(parsed.adventurePark || {}),
      players: {
        baba: { ...DEFAULT_DB.adventurePark.players.baba, ...(parsed.adventurePark?.players?.baba || {}) },
        maheen: { ...DEFAULT_DB.adventurePark.players.maheen, ...(parsed.adventurePark?.players?.maheen || {}) },
        mahnoor: { ...DEFAULT_DB.adventurePark.players.mahnoor, ...(parsed.adventurePark?.players?.mahnoor || {}) }
      },
      sharedChest: {
        ...DEFAULT_DB.adventurePark.sharedChest,
        ...(parsed.adventurePark?.sharedChest || {}),
        locks: {
          ...DEFAULT_DB.adventurePark.sharedChest.locks,
          ...(parsed.adventurePark?.sharedChest?.locks || {})
        }
      }
    };
    return {
      ...DEFAULT_DB,
      ...parsed,
      settings: { ...DEFAULT_DB.settings, ...(parsed.settings || {}) },
      profiles: { ...DEFAULT_DB.profiles, ...(parsed.profiles || {}) },
      adventurePark: mergedPark
    };
  } catch {
    fs.writeFileSync(DB_PATH, JSON.stringify(DEFAULT_DB, null, 2), 'utf8');
    return structuredClone(DEFAULT_DB);
  }
}

export function writeDb(data) {
  ensureDb();
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_PATH);
  return data;
}

export function awardSessionPoints(scores, zone, gameName, winnerName) {
  const db = readDb();
  const badgeRules = [
    { threshold: 300, badge: '🏆 Family Champion' },
    { threshold: 500, badge: '🚀 Super Star' },
    { threshold: 800, badge: '💎 Legend of FamGam' }
  ];

  for (const [playerId, pts] of Object.entries(scores || {})) {
    if (db.profiles[playerId] && typeof pts === 'number' && pts > 0) {
      db.profiles[playerId].totalPoints += pts;
      db.profiles[playerId].weeklyPoints += pts;
      db.profiles[playerId].gamesPlayed += 1;
      for (const rule of badgeRules) {
        if (
          db.profiles[playerId].totalPoints >= rule.threshold &&
          !db.profiles[playerId].badges.includes(rule.badge)
        ) {
          db.profiles[playerId].badges.push(rule.badge);
        }
      }
    }
  }

  db.history.unshift({
    id: `hist-${Date.now()}`,
    playedAt: new Date().toISOString(),
    zone,
    gameName,
    winner: winnerName || 'Family Team',
    scores
  });
  db.history = db.history.slice(0, 50);
  writeDb(db);
  return db;
}

export const DAD_TROPHY_CATALOG = [
  { id: 'dad-crown', name: 'Super Dad Crown', emoji: '👑', category: 'Dad Trophy', rarity: 'Epic' },
  { id: 'dad-compass', name: 'Park Captain Compass', emoji: '🧭', category: 'Dad Trophy', rarity: 'Rare' },
  { id: 'dad-cup', name: 'Game Master Cup', emoji: '🏆', category: 'Dad Trophy', rarity: 'Epic' },
  { id: 'dad-medal', name: 'Best Storyteller Medal', emoji: '🎖️', category: 'Dad Trophy', rarity: 'Rare' },
  { id: 'dad-star', name: 'Family Hero Star', emoji: '🌟', category: 'Dad Trophy', rarity: 'Rare' },
  { id: 'dad-shield', name: 'Protector Shield', emoji: '🛡️', category: 'Dad Trophy', rarity: 'Epic' }
];

function pickRandomGift(existingGifts = [], preferRare = false, playerId = 'maheen') {
  const sourceCatalog = playerId === 'baba' ? DAD_TROPHY_CATALOG : VIRTUAL_GIFT_CATALOG;
  const ownedIds = new Set(existingGifts.map((g) => g.id));
  let pool = sourceCatalog.filter((g) => !ownedIds.has(g.id) && g.rarity !== 'Legendary');
  if (preferRare) {
    const rarePool = pool.filter((g) => g.rarity === 'Rare' || g.rarity === 'Epic');
    if (rarePool.length > 0) pool = rarePool;
  }
  if (pool.length === 0) {
    pool = sourceCatalog.filter((g) => g.rarity !== 'Legendary');
  }
  const chosen = pool[Math.floor(Math.random() * pool.length)];
  return {
    ...chosen,
    uid: `g-${Date.now()}-${Math.floor(Math.random() * 9999)}`,
    x: 15 + Math.floor(Math.random() * 70),
    y: 35 + Math.floor(Math.random() * 48)
  };
}

export function recordParkChallenge(playerId, challengeId, parkZone, starsEarned = 15, challengeTitle = 'Park Challenge') {
  const db = readDb();
  const parkPlayer = db.adventurePark.players[playerId];
  if (!parkPlayer) return { db, gift: null, unlockedMysteryBox: false, leveledUp: false };

  const wasNew = !parkPlayer.completedChallenges.includes(challengeId);
  if (wasNew) {
    parkPlayer.completedChallenges.push(challengeId);
  }
  parkPlayer.stars += starsEarned;
  parkPlayer.streak = (parkPlayer.streak || 0) + 1;
  parkPlayer.currentParkZone = parkZone || parkPlayer.currentParkZone;

  const prevLevel = parkPlayer.level;
  parkPlayer.level = 1 + Math.floor(parkPlayer.completedChallenges.length / 2);
  const leveledUp = parkPlayer.level > prevLevel;

  // Reveal a virtual gift (or Dad Trophy for Baba!) for every completed challenge!
  const gift = pickRandomGift(parkPlayer.gifts, leveledUp, playerId);
  parkPlayer.gifts.push(gift);

  // Unlock a Mystery Box every 2 completed challenges!
  let unlockedMysteryBox = false;
  if (parkPlayer.streak % 2 === 0) {
    parkPlayer.mysteryBoxesAvailable += 1;
    unlockedMysteryBox = true;
  }

  // Unlock this player's lock on the Shared Teamwork Treasure Chest!
  db.adventurePark.sharedChest.locks[playerId] = true;

  // Award certificate on level milestones
  if (leveledUp) {
    const certTitle = `🌟 Park Explorer Level ${parkPlayer.level}`;
    if (!parkPlayer.certificates.includes(certTitle)) {
      parkPlayer.certificates.push(certTitle);
    }
  }

  // Also sync points into main family profile & history
  if (db.profiles[playerId]) {
    db.profiles[playerId].totalPoints += starsEarned;
    db.profiles[playerId].weeklyPoints += starsEarned;
    db.profiles[playerId].gamesPlayed += 1;
    const parkBadge = '🎢 Park Explorer';
    if (!db.profiles[playerId].badges.includes(parkBadge)) {
      db.profiles[playerId].badges.push(parkBadge);
    }
  }

  db.history.unshift({
    id: `hist-park-${Date.now()}`,
    playedAt: new Date().toISOString(),
    zone: "Baba's Adventure Park",
    gameName: challengeTitle,
    winner: db.profiles[playerId]?.name || playerId,
    scores: { [playerId]: starsEarned }
  });
  db.history = db.history.slice(0, 50);

  writeDb(db);
  return { db, gift, unlockedMysteryBox, leveledUp };
}

export function openParkMysteryBox(playerId) {
  const db = readDb();
  const parkPlayer = db.adventurePark.players[playerId];
  if (!parkPlayer || parkPlayer.mysteryBoxesAvailable <= 0) {
    return { ok: false, error: 'Complete 2 challenges to earn a Mystery Box!', db };
  }
  parkPlayer.mysteryBoxesAvailable -= 1;
  parkPlayer.mysteryBoxesOpened += 1;
  const gift = pickRandomGift(parkPlayer.gifts, true, playerId);
  parkPlayer.gifts.push(gift);
  parkPlayer.stars += 25;
  writeDb(db);
  return { ok: true, gift, db };
}

export function grantBonusMysteryBox(targetPlayerId) {
  const db = readDb();
  const target = db.adventurePark.players[targetPlayerId];
  if (!target) return { ok: false, db };
  target.mysteryBoxesAvailable += 1;
  writeDb(db);
  return { ok: true, db };
}

export function openSharedTreasureChest() {
  const db = readDb();
  const locks = db.adventurePark.sharedChest.locks;
  if (!locks.baba || !locks.maheen || !locks.mahnoor) {
    const missing = ['baba', 'maheen', 'mahnoor'].filter((id) => !locks[id]);
    return { ok: false, missing, db };
  }

  const cycle = db.adventurePark.sharedChest.cycle || 1;
  const certName = `🏆 Family Treasure Champions #${cycle}`;
  const megaGift = {
    ...VIRTUAL_GIFT_CATALOG[VIRTUAL_GIFT_CATALOG.length - 1],
    name: `Family Treasure Trophy #${cycle}`,
    uid: `chest-${Date.now()}`
  };

  for (const pid of ['baba', 'maheen', 'mahnoor']) {
    const p = db.adventurePark.players[pid];
    p.stars += 50;
    p.gifts.push({ ...megaGift, uid: `chest-${pid}-${Date.now()}`, x: 50, y: 40 });
    p.gifts.push(pickRandomGift(p.gifts, true, pid));
    if (!p.certificates.includes(certName)) p.certificates.push(certName);
    if (db.profiles[pid]) {
      db.profiles[pid].totalPoints += 50;
      db.profiles[pid].weeklyPoints += 50;
      const teamBadge = '💎 Treasure Team';
      if (!db.profiles[pid].badges.includes(teamBadge)) {
        db.profiles[pid].badges.push(teamBadge);
      }
    }
  }

  db.adventurePark.familyCertificates.unshift({
    id: `fcert-${Date.now()}`,
    title: certName,
    unlockedAt: new Date().toISOString()
  });
  db.adventurePark.sharedChest.openedCount += 1;
  db.adventurePark.sharedChest.cycle = cycle + 1;
  db.adventurePark.sharedChest.locks = { baba: false, maheen: false, mahnoor: false };
  db.adventurePark.sharedChest.lastOpenedAt = new Date().toISOString();

  writeDb(db);
  return { ok: true, certName, megaGift, db };
}

export function updateVirtualRoomGiftPosition(playerId, giftUid, x, y) {
  const db = readDb();
  const parkPlayer = db.adventurePark.players[playerId];
  if (!parkPlayer) return db;
  const target = parkPlayer.gifts.find((g) => g.uid === giftUid);
  if (target) {
    target.x = Math.max(8, Math.min(92, Number(x) || 50));
    target.y = Math.max(12, Math.min(88, Number(y) || 50));
    writeDb(db);
  }
  return db;
}

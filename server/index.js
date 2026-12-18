import dotenv from 'dotenv';
import express from 'express';
import http from 'http';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { Server } from 'socket.io';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

import {
  readDb,
  writeDb,
  awardSessionPoints,
  recordParkChallenge,
  openParkMysteryBox,
  grantBonusMysteryBox,
  openSharedTreasureChest,
  updateVirtualRoomGiftPosition
} from './db.js';
import {
  generateFamilyContent,
  generateParkChallenge,
  generateUnlimitedQuizBatch,
  generateUnlimitedGameDeck,
  getActiveAiProvider,
  testAiConnection
} from './aiGenerator.js';

const PORT = process.env.PORT || 4000;
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PATCH', 'DELETE']
  },
  pingTimeout: 20000,
  pingInterval: 10000
});

app.use(cors());
app.use(express.json({ limit: '2mb' }));

// ============================================================
// Per-Game Private Family Multiplayer Rooms + Live Discovery
// ============================================================
const rooms = new Map();

const ZONE_PREFIX = {
  'adventure-park': 'PARK',
  'quiz-arena': 'QUIZ',
  'mystery-island': 'MYST',
  'brain-gym': 'BRAIN',
  'funny-town': 'FUN',
  'creative-studio': 'DRAW',
  'family-arena': 'ARENA'
};

const ZONE_LABELS = {
  'adventure-park': "🎢 Baba's Adventure Park",
  'quiz-arena': '🎯 Quiz Arena',
  'mystery-island': '🔍 Mystery Island',
  'brain-gym': '🧠 Brain Gym',
  'funny-town': '😂 Funny Town',
  'creative-studio': '🎨 Creative Studio',
  'family-arena': '🏆 Family Arena'
};

function generateGameRoomCode(zone = 'adventure-park') {
  let code = '';
  do {
    const digits = Math.floor(100 + Math.random() * 900);
    code = `FAM-${digits}`;
  } while (rooms.has(code));
  return code;
}

function serializeRoom(room) {
  return {
    code: room.code,
    status: room.status || 'waiting', // 'waiting' | 'playing'
    zone: room.zone,
    gameLabel: room.gameLabel,
    hostId: room.hostId,
    hostName: room.hostName,
    createdAt: room.createdAt,
    players: Object.values(room.players).map((p) => ({
      id: p.id,
      name: p.name,
      connected: p.connected,
      score: p.score,
      lastAnswer: p.lastAnswer,
      ready: p.ready
    })),
    activeGame: room.activeGame,
    shuffleSeed: room.shuffleSeed,
    roundIndex: room.roundIndex,
    mode: room.mode,
    teamMode: room.teamMode,
    gamePayload: room.gamePayload
  };
}

function getLiveRoomsSummary() {
  const list = [];
  for (const room of rooms.values()) {
    const activePlayers = Object.values(room.players).filter((p) => p.connected);
    if (activePlayers.length > 0) {
      list.push({
        code: room.code,
        status: room.status || 'waiting',
        zone: room.zone,
        gameLabel: room.gameLabel,
        hostId: room.hostId,
        hostName: room.hostName,
        mode: room.mode,
        playerNames: activePlayers.map((p) => p.name),
        playerIds: activePlayers.map((p) => p.id),
        createdAt: room.createdAt
      });
    }
  }
  return list.sort((a, b) => b.createdAt - a.createdAt);
}

function broadcastLiveRooms() {
  io.emit('rooms:liveList', getLiveRoomsSummary());
}

function leaveCurrentSocketRoom(socket) {
  const prevCode = socket.data?.roomCode;
  const prevPlayerId = socket.data?.playerId;
  if (!prevCode || !prevPlayerId) return;
  const prevRoom = rooms.get(prevCode);
  socket.leave(prevCode);
  if (prevRoom && prevRoom.players[prevPlayerId]) {
    prevRoom.players[prevPlayerId].connected = false;
    io.to(prevCode).emit('room:update', serializeRoom(prevRoom));
  }
  if (prevRoom && prevRoom.voicePeers && prevRoom.voicePeers[socket.id]) {
    delete prevRoom.voicePeers[socket.id];
    io.to(prevCode).emit('voice:peerLeft', { socketId: socket.id, playerId: prevPlayerId });
    io.to(prevCode).emit('voice:peers', Object.values(prevRoom.voicePeers));
  }
  socket.data.roomCode = null;
}

// ============================================================
// REST APIs — Profiles, Settings, Custom Questions, AI & History
// ============================================================
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'Baba & Daughters Family Server', timestamp: Date.now() });
});

app.get('/api/rooms/live', (_req, res) => {
  res.json({ rooms: getLiveRoomsSummary() });
});

app.get('/api/bootstrap', (_req, res) => {
  const db = readDb();
  const safeSettings = { ...db.settings };
  delete safeSettings.parentPin;
  res.json({
    settings: safeSettings,
    profiles: db.profiles,
    adventurePark: db.adventurePark,
    customQuestions: db.customQuestions,
    aiPending: db.aiPending,
    aiApproved: db.aiApproved,
    history: db.history,
    aiProviderConfigured: Boolean(getActiveAiProvider()),
    aiProviderName: getActiveAiProvider()?.name || 'local'
  });
});

app.get('/api/ai/status', async (_req, res) => {
  const status = await testAiConnection();
  res.json(status);
});

// Unlimited AI Quiz Batch Generator (syncs fresh questions to all players in the room!)
app.post('/api/quiz/ai-batch', async (req, res) => {
  const { topic, mode, count, roomCode } = req.body || {};
  const batch = await generateUnlimitedQuizBatch({
    topic: topic || '',
    mode: mode || 'family-sync',
    count: Number(count) || 8
  });

  if (roomCode && rooms.has(roomCode)) {
    const room = rooms.get(roomCode);
    room.shuffleSeed = Math.floor(Math.random() * 1000000);
    room.roundIndex = 0;
    room.gamePayload = {
      ...room.gamePayload,
      aiQuizBatch: batch.questions,
      aiQuizTopic: batch.topic,
      aiQuizSource: batch.source
    };
    for (const p of Object.values(room.players)) {
      p.lastAnswer = null;
    }
    io.to(roomCode).emit('room:update', serializeRoom(room));
  }

  res.json(batch);
});

// Unified Unlimited AI Shuffle endpoint for EVERY game zone (Mystery, Brain Gym, Funny Town, Creative Studio, Adventure Park!)
app.post('/api/ai/shuffle-game', async (req, res) => {
  const { gameType, playerId, subType, roomCode } = req.body || {};
  const result = await generateUnlimitedGameDeck(gameType, { playerId, subType });

  if (result.ok && roomCode && rooms.has(roomCode)) {
    const room = rooms.get(roomCode);
    room.shuffleSeed = Math.floor(Math.random() * 1000000);
    room.gamePayload = {
      ...room.gamePayload,
      [`aiDeck_${gameType}`]: result.data,
      aiShuffleSource: result.source,
      aiShuffledAt: Date.now()
    };
    if (gameType === 'mystery-rescue' && result.data) {
      room.gamePayload.selectedAdventureId = result.data.id;
      room.gamePayload.stageIdx = 0;
      room.gamePayload.maheenSolved = false;
      room.gamePayload.mahnoorSolved = false;
    } else if (gameType === 'brain-gym') {
      room.gamePayload.oddIdx = 0;
      room.gamePayload.patIdx = 0;
    } else if (gameType === 'funny-town') {
      room.gamePayload.partyIdx = 0;
    }
    for (const p of Object.values(room.players)) {
      p.lastAnswer = null;
    }
    io.to(roomCode).emit('room:update', serializeRoom(room));
  }

  res.json(result);
});

// ============================================================
// Baba's Adventure Park REST APIs (Saved Progress, Gifts, Shared Chest, AI)
// ============================================================
app.get('/api/park/state', (_req, res) => {
  const db = readDb();
  res.json({ adventurePark: db.adventurePark, profiles: db.profiles });
});

app.post('/api/park/complete', (req, res) => {
  const { playerId, challengeId, parkZone, starsEarned, challengeTitle, roomCode } = req.body || {};
  if (!playerId || !challengeId) {
    return res.status(400).json({ error: 'playerId and challengeId required' });
  }
  const result = recordParkChallenge(playerId, challengeId, parkZone, Number(starsEarned) || 20, challengeTitle);
  if (roomCode) {
    io.to(roomCode).emit('park:progressUpdated', {
      adventurePark: result.db.adventurePark,
      profiles: result.db.profiles,
      event: { playerId, challengeTitle, gift: result.gift }
    });
  }
  res.json({
    ok: true,
    gift: result.gift,
    unlockedMysteryBox: result.unlockedMysteryBox,
    leveledUp: result.leveledUp,
    adventurePark: result.db.adventurePark,
    profiles: result.db.profiles,
    history: result.db.history
  });
});

app.post('/api/park/mystery-box', (req, res) => {
  const { playerId, roomCode } = req.body || {};
  const result = openParkMysteryBox(playerId);
  if (!result.ok) return res.status(400).json({ error: result.error });
  if (roomCode) {
    io.to(roomCode).emit('park:progressUpdated', {
      adventurePark: result.db.adventurePark,
      profiles: result.db.profiles
    });
  }
  res.json({ ok: true, gift: result.gift, adventurePark: result.db.adventurePark });
});

app.post('/api/park/shared-chest', (req, res) => {
  const { roomCode } = req.body || {};
  const result = openSharedTreasureChest();
  if (!result.ok) {
    return res.status(400).json({ ok: false, missing: result.missing, error: 'All 3 family members must unlock their locks first!' });
  }
  if (roomCode) {
    io.to(roomCode).emit('park:sharedChestOpened', {
      certName: result.certName,
      megaGift: result.megaGift,
      adventurePark: result.db.adventurePark,
      profiles: result.db.profiles
    });
  }
  res.json({
    ok: true,
    certName: result.certName,
    megaGift: result.megaGift,
    adventurePark: result.db.adventurePark,
    profiles: result.db.profiles
  });
});

app.post('/api/park/room-layout', (req, res) => {
  const { playerId, giftUid, x, y } = req.body || {};
  const db = updateVirtualRoomGiftPosition(playerId, giftUid, x, y);
  res.json({ ok: true, adventurePark: db.adventurePark });
});

app.post('/api/park/ai-challenge', async (req, res) => {
  const { playerId, challengeType, streak } = req.body || {};
  const challenge = await generateParkChallenge({
    playerId: playerId || 'maheen',
    challengeType: challengeType || 'riddle',
    streak: Number(streak) || 0
  });
  res.json({ ok: true, challenge });
});

app.post('/api/auth/verify-pin', (req, res) => {
  const { pin } = req.body || {};
  const db = readDb();
  const valid = String(pin || '') === String(db.settings.parentPin);
  res.json({ valid });
});

app.patch('/api/settings', (req, res) => {
  const { pin, updates } = req.body || {};
  const db = readDb();
  if (String(pin || '') !== String(db.settings.parentPin)) {
    return res.status(403).json({ error: 'Invalid Baba Parent PIN' });
  }
  db.settings = { ...db.settings, ...updates };
  writeDb(db);
  const safeSettings = { ...db.settings };
  delete safeSettings.parentPin;
  res.json({ settings: safeSettings });
});

app.patch('/api/profiles/:id', (req, res) => {
  const { id } = req.params;
  const { updates } = req.body || {};
  const db = readDb();
  if (!db.profiles[id]) {
    return res.status(404).json({ error: 'Profile not found' });
  }
  db.profiles[id] = { ...db.profiles[id], ...updates };
  writeDb(db);
  res.json({ profile: db.profiles[id] });
});

app.post('/api/custom-questions', (req, res) => {
  const { question, options, correctIndex, emoji, target, difficulty, hint } = req.body || {};
  if (!question || !Array.isArray(options) || options.length < 2) {
    return res.status(400).json({ error: 'Question and at least 2 options are required' });
  }
  const db = readDb();
  const item = {
    id: `custom-${Date.now()}`,
    zone: 'quiz-arena',
    target: target || 'all',
    difficulty: difficulty || 'family',
    emoji: emoji || '🌟',
    question,
    options,
    correctIndex: Number(correctIndex) || 0,
    hint: hint || 'Think carefully!',
    createdAt: new Date().toISOString()
  };
  db.customQuestions.unshift(item);
  writeDb(db);
  res.json({ item, customQuestions: db.customQuestions });
});

app.delete('/api/custom-questions/:id', (req, res) => {
  const db = readDb();
  db.customQuestions = db.customQuestions.filter((q) => q.id !== req.params.id);
  writeDb(db);
  res.json({ customQuestions: db.customQuestions });
});

app.post('/api/ai/generate', async (req, res) => {
  const { prompt, mode, customTitle, requestedBy, autoApprove } = req.body || {};
  if (!prompt || !String(prompt).trim()) {
    return res.status(400).json({ error: 'Please describe the adventure or quiz for Baba & Daughters!' });
  }
  const generated = await generateFamilyContent(String(prompt).trim(), mode || 'auto', String(customTitle || ''));
  generated.requestedBy = requestedBy || 'baba';
  const db = readDb();

  if (requestedBy === 'baba' && autoApprove !== false) {
    generated.approved = true;
    generated.approvedAt = new Date().toISOString();
    db.aiApproved.unshift(generated);
    writeDb(db);
    return res.json({ generated, autoPublished: true, aiPending: db.aiPending, aiApproved: db.aiApproved });
  }

  generated.approved = false;
  db.aiPending.unshift(generated);
  writeDb(db);
  res.json({ generated, autoPublished: false, aiPending: db.aiPending, aiApproved: db.aiApproved });
});

app.delete('/api/ai/:id', (req, res) => {
  const db = readDb();
  db.aiApproved = db.aiApproved.filter((item) => item.id !== req.params.id);
  db.aiPending = db.aiPending.filter((item) => item.id !== req.params.id);
  writeDb(db);
  res.json({ ok: true, aiApproved: db.aiApproved, aiPending: db.aiPending });
});

app.post('/api/auth/change-pin', (req, res) => {
  const { currentPin, newPin } = req.body || {};
  const db = readDb();
  if (String(currentPin || '') !== String(db.settings.parentPin)) {
    return res.status(403).json({ error: 'Current Baba PIN is incorrect.' });
  }
  if (!newPin || String(newPin).trim().length < 4) {
    return res.status(400).json({ error: 'New PIN must be at least 4 digits.' });
  }
  db.settings.parentPin = String(newPin).trim();
  writeDb(db);
  res.json({ ok: true });
});

app.post('/api/park/grant-box', (req, res) => {
  const { targetPlayerId, roomCode } = req.body || {};
  if (!targetPlayerId || targetPlayerId === 'baba') {
    return res.status(400).json({ error: 'Choose Maheen or Mahnoor to send a surprise Mystery Box!' });
  }
  const result = grantBonusMysteryBox(targetPlayerId);
  if (!result.ok) return res.status(404).json({ error: 'Player not found' });
  if (roomCode) {
    io.to(roomCode).emit('park:progressUpdated', {
      adventurePark: result.db.adventurePark,
      profiles: result.db.profiles
    });
  }
  res.json({ ok: true, adventurePark: result.db.adventurePark });
});

app.post('/api/ai/:id/approve', (req, res) => {
  const db = readDb();
  const idx = db.aiPending.findIndex((item) => item.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Pending AI content not found' });
  }
  const [approvedItem] = db.aiPending.splice(idx, 1);
  approvedItem.approved = true;
  approvedItem.approvedAt = new Date().toISOString();
  db.aiApproved.unshift(approvedItem);
  writeDb(db);
  res.json({ approvedItem, aiPending: db.aiPending, aiApproved: db.aiApproved });
});

app.post('/api/ai/:id/reject', (req, res) => {
  const db = readDb();
  db.aiPending = db.aiPending.filter((item) => item.id !== req.params.id);
  writeDb(db);
  res.json({ aiPending: db.aiPending });
});

app.post('/api/session/complete', (req, res) => {
  const { scores, zone, gameName, winner } = req.body || {};
  const db = awardSessionPoints(scores, zone || 'Family Arena', gameName || 'Family Game', winner);
  res.json({ profiles: db.profiles, history: db.history });
});

// ============================================================
// Socket.IO Real-Time Private Family Multiplayer (Per-Game Rooms)
// ============================================================
io.on('connection', (socket) => {
  // Immediately send any live family game rooms so Maheen & Mahnoor see if Baba is already playing!
  socket.emit('rooms:liveList', getLiveRoomsSummary());

  socket.on('rooms:list', (cb) => {
    if (typeof cb === 'function') cb({ rooms: getLiveRoomsSummary() });
  });

  // Create a clean Ludo-King-style Private Family Room (supports pre-selecting a specific AI game!)
  socket.on('room:create', ({ playerId, playerName, zone, mode, autoStart, gameLabelOverride, initialPayload }, cb) => {
    leaveCurrentSocketRoom(socket);
    const chosenZone = zone || 'adventure-park';
    const code = generateGameRoomCode(chosenZone);
    const gameLabel = gameLabelOverride || ZONE_LABELS[chosenZone] || chosenZone;
    const room = {
      code,
      status: autoStart ? 'playing' : 'waiting',
      zone: chosenZone,
      gameLabel,
      hostId: playerId || 'baba',
      hostName: playerName || 'Baba',
      createdAt: Date.now(),
      players: {
        [playerId || 'baba']: {
          id: playerId || 'baba',
          name: playerName || 'Baba',
          socketId: socket.id,
          connected: true,
          score: 0,
          lastAnswer: null,
          ready: true
        }
      },
      activeGame: autoStart
        ? { zone: chosenZone, gameId: chosenZone, mode: mode || 'family-sync', startedAt: Date.now() }
        : null,
      shuffleSeed: Math.floor(Math.random() * 1000000),
      roundIndex: 0,
      mode: mode || 'family-sync',
      teamMode: 'individual',
      gamePayload: initialPayload && typeof initialPayload === 'object' ? { ...initialPayload } : {}
    };
    rooms.set(code, room);
    socket.join(code);
    socket.data.roomCode = code;
    socket.data.playerId = playerId || 'baba';

    const serialized = serializeRoom(room);
    if (typeof cb === 'function') cb({ ok: true, room: serialized });
    io.to(code).emit('room:update', serialized);

    broadcastLiveRooms();
    socket.broadcast.emit('family:inviteAlert', {
      code,
      zone: chosenZone,
      gameLabel,
      hostId: room.hostId,
      hostName: room.hostName
    });
  });

  // Host picks a built-in zone while in the Waiting Room
  socket.on('room:selectZone', ({ code, zone }, cb) => {
    const room = rooms.get(code);
    if (!room || !zone) {
      if (typeof cb === 'function') cb({ ok: false });
      return;
    }
    room.zone = zone;
    room.gameLabel = ZONE_LABELS[zone] || zone;
    room.gamePayload = {};
    const serialized = serializeRoom(room);
    if (typeof cb === 'function') cb({ ok: true, room: serialized });
    io.to(code).emit('room:update', serialized);
    broadcastLiveRooms();
  });

  // Host picks one of Baba's Custom AI Games directly in the Waiting Room!
  socket.on('room:selectAiGame', ({ code, zone, gameLabel, initialPayload }, cb) => {
    const room = rooms.get(code);
    if (!room || !zone) {
      if (typeof cb === 'function') cb({ ok: false });
      return;
    }
    room.zone = zone;
    room.gameLabel = gameLabel || ZONE_LABELS[zone] || zone;
    room.gamePayload = initialPayload && typeof initialPayload === 'object' ? { ...initialPayload } : {};
    const serialized = serializeRoom(room);
    if (typeof cb === 'function') cb({ ok: true, room: serialized });
    io.to(code).emit('room:update', serialized);
    broadcastLiveRooms();
  });

  // Player toggles Ready status in the Waiting Room
  socket.on('room:toggleReady', ({ code, playerId }) => {
    const room = rooms.get(code);
    if (!room || !room.players[playerId]) return;
    room.players[playerId].ready = !room.players[playerId].ready;
    io.to(code).emit('room:update', serializeRoom(room));
  });

  // Host clicks "START GAME TOGETHER!" -> launches ALL joined players simultaneously into the chosen game!
  socket.on('room:launchGame', ({ code, zone }, cb) => {
    const room = rooms.get(code);
    if (!room) {
      if (typeof cb === 'function') cb({ ok: false });
      return;
    }
    if (zone && zone !== room.zone) {
      room.zone = zone;
      room.gameLabel = ZONE_LABELS[zone] || zone;
      room.gamePayload = {};
    }
    room.status = 'playing';
    room.shuffleSeed = Math.floor(Math.random() * 1000000);
    room.roundIndex = 0;
    room.activeGame = { zone: room.zone, gameId: room.zone, mode: room.mode || 'family-sync', startedAt: Date.now() };
    for (const p of Object.values(room.players)) {
      p.lastAnswer = null;
    }
    const serialized = serializeRoom(room);
    if (typeof cb === 'function') cb({ ok: true, room: serialized });
    io.to(code).emit('room:update', serialized);
    io.to(code).emit('room:launched', serialized);
    io.to(code).emit('game:started', serialized);
    broadcastLiveRooms();
  });

  // Return everyone cleanly back to the Room Waiting Lobby to pick the next game together!
  socket.on('room:returnWaiting', ({ code }) => {
    const room = rooms.get(code);
    if (!room) return;
    room.status = 'waiting';
    room.activeGame = null;
    const serialized = serializeRoom(room);
    io.to(code).emit('room:update', serialized);
    io.to(code).emit('room:returnedWaiting', serialized);
    broadcastLiveRooms();
  });

  socket.on('room:join', ({ code, playerId, playerName }, cb) => {
    const cleanCode = String(code || '').trim().toUpperCase();
    const room = rooms.get(cleanCode);
    if (!room) {
      if (typeof cb === 'function') cb({ ok: false, error: 'Room code not found. Tap a live family room or ask Baba!' });
      return;
    }

    if (socket.data?.roomCode && socket.data.roomCode !== cleanCode) {
      leaveCurrentSocketRoom(socket);
    }

    const existing = room.players[playerId];
    room.players[playerId] = {
      id: playerId,
      name: playerName || playerId,
      socketId: socket.id,
      connected: true,
      score: existing ? existing.score : 0,
      lastAnswer: existing ? existing.lastAnswer : null,
      ready: true
    };
    socket.join(cleanCode);
    socket.data.roomCode = cleanCode;
    socket.data.playerId = playerId;

    const serialized = serializeRoom(room);
    if (typeof cb === 'function') cb({ ok: true, room: serialized, recovered: Boolean(existing) });
    io.to(cleanCode).emit('room:update', serialized);
    broadcastLiveRooms();
  });

  socket.on('room:leave', () => {
    leaveCurrentSocketRoom(socket);
    broadcastLiveRooms();
  });

  socket.on('game:start', ({ code, zone, gameId, mode, teamMode, customPayload }) => {
    const room = rooms.get(code);
    if (!room) return;
    if (zone) {
      room.zone = zone;
      room.gameLabel = ZONE_LABELS[zone] || zone;
    }
    room.mode = mode || room.mode || 'family-sync';
    room.activeGame = { zone: room.zone, gameId: gameId || room.zone, mode: room.mode, startedAt: Date.now() };
    room.shuffleSeed = Math.floor(Math.random() * 1000000);
    room.roundIndex = 0;
    room.teamMode = teamMode || 'individual';
    room.gamePayload = customPayload || {};
    for (const p of Object.values(room.players)) {
      p.lastAnswer = null;
    }
    io.to(code).emit('room:update', serializeRoom(room));
    io.to(code).emit('game:started', serializeRoom(room));
    broadcastLiveRooms();
  });

  // Synchronized Shuffle across ALL players in the same game room!
  socket.on('game:shuffle', ({ code, mode }) => {
    const room = rooms.get(code);
    if (!room) return;
    room.shuffleSeed = Math.floor(Math.random() * 1000000);
    room.roundIndex = 0;
    if (mode) {
      room.mode = mode;
      if (room.activeGame) room.activeGame.mode = mode;
    }
    room.gamePayload = {};
    for (const p of Object.values(room.players)) {
      p.lastAnswer = null;
    }
    io.to(code).emit('room:update', serializeRoom(room));
    io.to(code).emit('game:shuffled', { shuffleSeed: room.shuffleSeed, mode: room.mode, activeGame: room.activeGame });
  });

  // Synchronized mode switch (e.g., Baba switches Quiz Arena to 5-Sec Rush or Picture Audio for everyone!)
  socket.on('game:setMode', ({ code, mode }) => {
    const room = rooms.get(code);
    if (!room || !mode) return;
    room.mode = mode;
    room.roundIndex = 0;
    room.shuffleSeed = Math.floor(Math.random() * 1000000);
    if (room.activeGame) room.activeGame.mode = mode;
    for (const p of Object.values(room.players)) {
      p.lastAnswer = null;
    }
    io.to(code).emit('room:update', serializeRoom(room));
  });

  // Independent Answer Submission — keeps everyone on the SAME question & shows live answered checkmarks!
  socket.on('game:answer', ({ code, playerId, roundIndex, answerIndex, isCorrect, pointsDelta }) => {
    const room = rooms.get(code);
    if (!room || !room.players[playerId]) return;
    const player = room.players[playerId];
    // Prevent double-scoring the exact same round
    if (player.lastAnswer && player.lastAnswer.roundIndex === roundIndex) return;
    player.lastAnswer = { roundIndex, answerIndex, isCorrect, at: Date.now() };
    if (typeof pointsDelta === 'number' && pointsDelta !== 0) {
      player.score = Math.max(0, player.score + pointsDelta);
    }
    io.to(code).emit('room:update', serializeRoom(room));
  });

  // Synchronized Next Round — ONLY advances when ALL connected players answered (unless Baba explicitly forces skip)!
  socket.on('game:nextRound', ({ code, nextRoundIndex, force }, cb) => {
    const room = rooms.get(code);
    if (!room) return;
    const connectedPlayers = Object.values(room.players).filter((p) => p.connected);
    const pendingPlayers = connectedPlayers.filter(
      (p) => !p.lastAnswer || p.lastAnswer.roundIndex !== room.roundIndex
    );

    const isBabaHost = socket.data?.playerId === 'baba' || socket.data?.playerId === room.hostId;
    if (pendingPlayers.length > 0 && !(force && isBabaHost)) {
      if (typeof cb === 'function') {
        cb({ ok: false, waitingFor: pendingPlayers.map((p) => p.name) });
      }
      return;
    }

    room.roundIndex = typeof nextRoundIndex === 'number' ? nextRoundIndex : room.roundIndex + 1;
    if (typeof cb === 'function') cb({ ok: true, roundIndex: room.roundIndex });
    io.to(code).emit('room:update', serializeRoom(room));
  });

  // Synchronized shared state (Mystery clues unlocked, Brain Gym tab, Funny Town card index, etc.)
  socket.on('game:syncState', ({ code, roundIndex, gamePayload }) => {
    const room = rooms.get(code);
    if (!room) return;
    if (typeof roundIndex === 'number') room.roundIndex = roundIndex;
    if (gamePayload && typeof gamePayload === 'object') {
      room.gamePayload = { ...room.gamePayload, ...gamePayload };
    }
    io.to(code).emit('room:update', serializeRoom(room));
  });

  socket.on('draw:stroke', ({ code, stroke }) => {
    if (!code) return;
    socket.to(code).emit('draw:stroke', stroke);
  });

  socket.on('draw:clear', ({ code }) => {
    if (!code) return;
    io.to(code).emit('draw:clear');
  });

  // Live Baba's Adventure Park 3D Multiplayer Exploration, Reactions & Turn-Taking!
  socket.on('park:move', ({ code, playerId, parkZone }) => {
    const room = rooms.get(code);
    if (!room || !playerId || !parkZone) return;
    const positions = { ...(room.gamePayload.parkPositions || {}), [playerId]: parkZone };
    room.gamePayload = { ...room.gamePayload, parkPositions: positions };
    io.to(code).emit('room:update', serializeRoom(room));
  });

  // Baba Host Control: Guide all family avatars together into Baba's chosen park zone!
  socket.on('park:summonAll', ({ code, parkZone }) => {
    const room = rooms.get(code);
    if (!room || !parkZone) return;
    room.gamePayload = {
      ...room.gamePayload,
      parkPositions: { baba: parkZone, maheen: parkZone, mahnoor: parkZone },
      summonedZone: { zone: parkZone, at: Date.now() }
    };
    io.to(code).emit('room:update', serializeRoom(room));
  });

  socket.on('park:react', ({ code, playerId, playerName, emoji, text }) => {
    if (!code) return;
    io.to(code).emit('park:reaction', {
      id: `rx-${Date.now()}-${Math.random()}`,
      playerId,
      playerName,
      emoji,
      text,
      at: Date.now()
    });
  });

  socket.on('park:turn', ({ code, nextTurnPlayerId }) => {
    const room = rooms.get(code);
    if (!room) return;
    room.gamePayload = { ...room.gamePayload, currentTurn: nextTurnPlayerId };
    io.to(code).emit('room:update', serializeRoom(room));
  });

  // ============================================================
  // Live 3-Way Family Voice Call Signaling (WebRTC Mesh — Free, Low-Latency!)
  // ============================================================
  socket.on('voice:getPeers', ({ code }, cb) => {
    const room = rooms.get(code);
    const list = room?.voicePeers ? Object.values(room.voicePeers) : [];
    if (typeof cb === 'function') cb({ peers: list });
  });

  socket.on('voice:join', ({ code, playerId, playerName }, cb) => {
    const room = rooms.get(code);
    if (!room) {
      if (typeof cb === 'function') cb({ ok: false, error: 'Room not found' });
      return;
    }
    if (!room.voicePeers) room.voicePeers = {};
    const existingPeers = Object.values(room.voicePeers).filter((p) => p.socketId !== socket.id);
    const peerInfo = {
      socketId: socket.id,
      playerId: playerId || socket.data?.playerId || 'guest',
      playerName: playerName || playerId || 'Player',
      muted: false,
      speaking: false
    };
    room.voicePeers[socket.id] = peerInfo;

    if (typeof cb === 'function') cb({ ok: true, peers: existingPeers });
    io.to(code).emit('voice:peers', Object.values(room.voicePeers));
  });

  socket.on('voice:leave', ({ code }) => {
    const room = rooms.get(code);
    if (!room || !room.voicePeers || !room.voicePeers[socket.id]) return;
    const leaving = room.voicePeers[socket.id];
    delete room.voicePeers[socket.id];
    io.to(code).emit('voice:peerLeft', { socketId: socket.id, playerId: leaving.playerId });
    io.to(code).emit('voice:peers', Object.values(room.voicePeers));
  });

  socket.on('voice:offer', ({ targetSocketId, fromPlayerId, fromPlayerName, sdp }) => {
    if (!targetSocketId || !sdp) return;
    io.to(targetSocketId).emit('voice:offer', {
      fromSocketId: socket.id,
      fromPlayerId,
      fromPlayerName,
      sdp
    });
  });

  socket.on('voice:answer', ({ targetSocketId, sdp }) => {
    if (!targetSocketId || !sdp) return;
    io.to(targetSocketId).emit('voice:answer', {
      fromSocketId: socket.id,
      sdp
    });
  });

  socket.on('voice:ice', ({ targetSocketId, candidate }) => {
    if (!targetSocketId || !candidate) return;
    io.to(targetSocketId).emit('voice:ice', {
      fromSocketId: socket.id,
      candidate
    });
  });

  socket.on('voice:state', ({ code, muted, speaking }) => {
    const room = rooms.get(code);
    if (!room || !room.voicePeers || !room.voicePeers[socket.id]) return;
    if (typeof muted === 'boolean') room.voicePeers[socket.id].muted = muted;
    if (typeof speaking === 'boolean') room.voicePeers[socket.id].speaking = speaking;
    io.to(code).emit('voice:peers', Object.values(room.voicePeers));
  });

  socket.on('disconnect', () => {
    const { roomCode, playerId } = socket.data || {};
    if (!roomCode || !playerId) return;
    const room = rooms.get(roomCode);
    if (!room || !room.players[playerId]) return;
    room.players[playerId].connected = false;
    if (room.voicePeers && room.voicePeers[socket.id]) {
      delete room.voicePeers[socket.id];
      io.to(roomCode).emit('voice:peerLeft', { socketId: socket.id, playerId });
      io.to(roomCode).emit('voice:peers', Object.values(room.voicePeers));
    }
    io.to(roomCode).emit('room:update', serializeRoom(room));
    broadcastLiveRooms();
  });
});

// Serve built client in production (single-server cloud deploy)
const distDir = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

server.listen(PORT, '0.0.0.0', () => {
  console.log(`🎮 Baba & Daughters Family Server running at http://localhost:${PORT}`);
});

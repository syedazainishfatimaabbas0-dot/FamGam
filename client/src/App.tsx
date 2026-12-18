import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import {
  Home,
  Volume2,
  VolumeX,
  Music,
  Shield,
  Users,
  Shuffle,
  Sparkles,
  ArrowLeft,
  Zap
} from 'lucide-react';
import { ZONES } from './data/gameContent';
import type {
  AdventureParkState,
  AiGeneratedItem,
  BootstrapData,
  LiveRoomSummary,
  PlayerId,
  PlayerProfile,
  QuizQuestion,
  RoomState,
  ZoneId
} from './types';
import { getServerBaseUrl, getSocket, loadRoomSession, saveRoomSession, clearRoomSession } from './utils/socket';
import { makeFreshSeed } from './utils/shuffle';
import { soundEngine } from './utils/sound';
import { ProfileSelect } from './components/ProfileSelect';
import { PlayModeHub } from './components/PlayModeHub';
import { MultiplayerBar } from './components/MultiplayerBar';
import { FamilyVoiceCall } from './components/FamilyVoiceCall';
import { CelebrationOverlay } from './components/CelebrationOverlay';

// Lazy-load 3D worlds & games so mobile web opens 4x faster!
const Lobby3D = lazy(() => import('./components/Lobby3D').then((m) => ({ default: m.Lobby3D })));
const ParentDashboard = lazy(() => import('./components/ParentDashboard').then((m) => ({ default: m.ParentDashboard })));
const BabasAdventurePark = lazy(() =>
  import('./components/park/BabasAdventurePark').then((m) => ({ default: m.BabasAdventurePark }))
);
const QuizArenaGame = lazy(() => import('./components/games/QuizArenaGame').then((m) => ({ default: m.QuizArenaGame })));
const MysteryIslandGame = lazy(() =>
  import('./components/games/MysteryIslandGame').then((m) => ({ default: m.MysteryIslandGame }))
);
const BrainGymGame = lazy(() => import('./components/games/BrainGymGame').then((m) => ({ default: m.BrainGymGame })));
const FunnyTownGame = lazy(() => import('./components/games/FunnyTownGame').then((m) => ({ default: m.FunnyTownGame })));
const CreativeStudioGame = lazy(() =>
  import('./components/games/CreativeStudioGame').then((m) => ({ default: m.CreativeStudioGame }))
);
const FamilyArenaGame = lazy(() =>
  import('./components/games/FamilyArenaGame').then((m) => ({ default: m.FamilyArenaGame }))
);

const DEFAULT_PARK_STATE: AdventureParkState = {
  players: {
    baba: {
      level: 1,
      stars: 0,
      completedChallenges: [],
      gifts: [{ id: 'gift-crown', uid: 'starter-baba', name: 'Golden Crown', emoji: '👑', category: 'Accessories', rarity: 'Epic', x: 50, y: 65 }],
      mysteryBoxesAvailable: 1,
      mysteryBoxesOpened: 0,
      certificates: [],
      currentParkZone: 'enchanted-forest',
      streak: 0
    },
    maheen: {
      level: 1,
      stars: 0,
      completedChallenges: [],
      gifts: [{ id: 'gift-unicorn', uid: 'starter-maheen', name: 'Sparkle Unicorn', emoji: '🦄', category: 'Pets', rarity: 'Epic', x: 50, y: 65 }],
      mysteryBoxesAvailable: 1,
      mysteryBoxesOpened: 0,
      certificates: [],
      currentParkZone: 'enchanted-forest',
      streak: 0
    },
    mahnoor: {
      level: 1,
      stars: 0,
      completedChallenges: [],
      gifts: [{ id: 'gift-teddy', uid: 'starter-mahnoor', name: 'Cuddly Teddy Bear', emoji: '🧸', category: 'Toys', rarity: 'Common', x: 50, y: 65 }],
      mysteryBoxesAvailable: 1,
      mysteryBoxesOpened: 0,
      certificates: [],
      currentParkZone: 'enchanted-forest',
      streak: 0
    }
  },
  sharedChest: {
    cycle: 1,
    locks: { baba: false, maheen: false, mahnoor: false },
    openedCount: 0,
    lastOpenedAt: null
  },
  familyCertificates: []
};

const FALLBACK_BOOTSTRAP: BootstrapData = {
  settings: {
    aiStrictSafety: true,
    requireApproval: true,
    autoShuffleOnStart: true,
    soundEffects: true,
    backgroundMusic: false,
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
  adventurePark: DEFAULT_PARK_STATE,
  customQuestions: [],
  aiPending: [],
  aiApproved: [],
  history: [],
  aiProviderConfigured: false
};

export function App() {
  const [data, setData] = useState<BootstrapData>(FALLBACK_BOOTSTRAP);
  const [activePlayer, setActivePlayer] = useState<PlayerId | null>(null);
  const [activeView, setActiveView] = useState<'mode-hub' | 'lobby' | ZoneId | 'dashboard'>('mode-hub');
  const [hubInitialStep, setHubInitialStep] = useState<'choose' | 'together'>('choose');
  const [room, setRoom] = useState<RoomState | null>(null);
  const [liveRooms, setLiveRooms] = useState<LiveRoomSummary[]>([]);
  const [socketConnected, setSocketConnected] = useState(false);
  const [globalSeed, setGlobalSeed] = useState<number>(makeFreshSeed());
  const [sfxOn, setSfxOn] = useState(true);
  const [musicOn, setMusicOn] = useState(false);
  // Default Fast Mode ON for small mobile screens so it loads instantly & feels snappy! Users can toggle 3D anytime!
  const [fastMode, setFastMode] = useState<boolean>(
    () => typeof window !== 'undefined' && window.innerWidth < 768
  );
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const pendingInviteCodeRef = useRef<string | null>(
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('join') : null
  );
  const [celebration, setCelebration] = useState<{ visible: boolean; title: string; subtitle: string }>({
    visible: false,
    title: '',
    subtitle: ''
  });
  const [maheenIdea, setMaheenIdea] = useState('');
  const [sendingIdea, setSendingIdea] = useState(false);

  const apiBase = getServerBaseUrl();

  // BUG FIX: Clear previous timer so back-to-back toasts never vanish prematurely
  const showToast = useCallback((msg: string) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast(msg);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const fetchBootstrap = useCallback(async () => {
    try {
      const res = await fetch(`${apiBase}/api/bootstrap`);
      if (res.ok) {
        const json = (await res.json()) as BootstrapData;
        setData({ ...json, adventurePark: json.adventurePark || DEFAULT_PARK_STATE });
      }
    } catch {
      // Offline fallback works seamlessly
    }
  }, [apiBase]);

  useEffect(() => {
    fetchBootstrap();
  }, [fetchBootstrap]);

  const handleJoinRoom = useCallback(
    (code: string) => {
      if (!activePlayer) return;
      const playerName = data.profiles[activePlayer].name;
      getSocket().emit(
        'room:join',
        { code, playerId: activePlayer, playerName },
        (resp: { ok: boolean; room?: RoomState; error?: string }) => {
          if (resp?.ok && resp.room) {
            setRoom(resp.room);
            saveRoomSession(resp.room.code, activePlayer, playerName);
            soundEngine.playCorrect();
            if (resp.room.status === 'playing' && resp.room.zone) {
              setActiveView(resp.room.zone);
              showToast(`✅ Joined ${resp.room.gameLabel} (${resp.room.code})!`);
            } else {
              setHubInitialStep('together');
              setActiveView('mode-hub');
              showToast(`✅ Joined Waiting Room ${resp.room.code}!`);
            }
          } else {
            soundEngine.playWrong();
            showToast(resp?.error || 'Room code not found!');
          }
        }
      );
    },
    [activePlayer, data.profiles, showToast]
  );

  // Socket.IO connection + live family room alerts + clean reconnect recovery (BUG FIX: no cross-profile rejoin & no view yanking!)
  useEffect(() => {
    const socket = getSocket();

    const onConnect = () => {
      setSocketConnected(true);
      socket.emit('rooms:list', (res: { rooms?: LiveRoomSummary[] }) => {
        if (res?.rooms) setLiveRooms(res.rooms);
      });

      if (!activePlayer) return;

      // Support WhatsApp invitation link ?join=PARK-123!
      if (pendingInviteCodeRef.current) {
        const inviteCode = pendingInviteCodeRef.current;
        pendingInviteCodeRef.current = null;
        handleJoinRoom(inviteCode);
        return;
      }

      // Auto-recover session ONLY for the currently selected profile
      const saved = loadRoomSession();
      if (saved && saved.playerId === activePlayer) {
        socket.emit('room:join', saved, (resp: { ok: boolean; room?: RoomState; recovered?: boolean }) => {
          if (resp?.ok && resp.room) {
            setRoom(resp.room);
            if (resp.recovered) {
              showToast(`🔄 Reconnected to ${resp.room.gameLabel} (${resp.room.code})!`);
            }
          } else {
            clearRoomSession();
          }
        });
      }
    };

    const onDisconnect = () => setSocketConnected(false);

    const onLiveList = (list: LiveRoomSummary[]) => {
      setLiveRooms(list || []);
    };

    const onInviteAlert = (alert: { code: string; gameLabel: string; hostName: string; hostId: PlayerId }) => {
      if (activePlayer && alert.hostId !== activePlayer) {
        soundEngine.playCorrect();
        showToast(`🔔 ${alert.hostName} joined ${alert.gameLabel} (${alert.code})! Tap "Join Now" above!`);
        if (activePlayer === 'mahnoor') {
          soundEngine.speak(`${alert.hostName} joined a fun game! Tap the big yellow button to play together!`);
        }
      }
    };

    const onRoomUpdate = (updatedRoom: RoomState) => {
      setRoom(updatedRoom);
      // If anyone is sitting in the Waiting Room and the room starts playing, enter the game immediately!
      if ((updatedRoom.status === 'playing' || updatedRoom.activeGame?.zone) && updatedRoom.zone) {
        setActiveView((prev) => (prev === 'mode-hub' ? updatedRoom.zone : prev));
      }
    };

    const onRoomLaunched = (launchedRoom: RoomState) => {
      setRoom(launchedRoom);
      const targetZone = launchedRoom.zone || launchedRoom.activeGame?.zone;
      if (targetZone) {
        setActiveView(targetZone);
        soundEngine.playVictory();
        showToast(`🚀 Starting ${launchedRoom.gameLabel || targetZone} together!`);
      }
    };

    const onReturnedWaiting = (waitingRoom: RoomState) => {
      setRoom(waitingRoom);
      setHubInitialStep('together');
      setActiveView('mode-hub');
      showToast(`🏠 Back in Room ${waitingRoom.code} Lobby — choose the next game!`);
    };

    const onShuffled = ({ shuffleSeed }: { shuffleSeed: number }) => {
      setGlobalSeed(shuffleSeed);
      soundEngine.playShuffle();
      showToast('🎲 Shuffled a fresh synchronized game deck for everyone!');
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('rooms:liveList', onLiveList);
    socket.on('family:inviteAlert', onInviteAlert);
    socket.on('room:update', onRoomUpdate);
    socket.on('room:launched', onRoomLaunched);
    socket.on('game:started', onRoomLaunched);
    socket.on('room:returnedWaiting', onReturnedWaiting);
    socket.on('game:shuffled', onShuffled);
    if (socket.connected) onConnect();

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('rooms:liveList', onLiveList);
      socket.off('family:inviteAlert', onInviteAlert);
      socket.off('room:update', onRoomUpdate);
      socket.off('room:launched', onRoomLaunched);
      socket.off('game:started', onRoomLaunched);
      socket.off('room:returnedWaiting', onReturnedWaiting);
      socket.off('game:shuffled', onShuffled);
    };
  }, [showToast, activePlayer, handleJoinRoom]);

  const verifyBabaPin = async (pin: string): Promise<boolean> => {
    try {
      const res = await fetch(`${apiBase}/api/auth/verify-pin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin })
      });
      if (res.ok) {
        const j = await res.json();
        return Boolean(j.valid);
      }
    } catch {
      // Offline PIN fallback
    }
    return pin === '1234';
  };

  // Creates a Ludo-King-style Private Waiting Room (FAM-xxx) where Baba / Sisters join first, then Start Together!
  const handleCreateWaitingRoom = useCallback(
    (zone: ZoneId = 'adventure-park') => {
      if (!activePlayer) return;
      const playerName = data.profiles[activePlayer].name;
      getSocket().emit(
        'room:create',
        { playerId: activePlayer, playerName, zone, mode: 'family-sync', autoStart: false },
        (resp: { ok: boolean; room?: RoomState }) => {
          if (resp?.ok && resp.room) {
            setRoom(resp.room);
            setHubInitialStep('together');
            setActiveView('mode-hub');
            saveRoomSession(resp.room.code, activePlayer, playerName);
            soundEngine.playCorrect();
            showToast(`🎉 Private Room ${resp.room.code} created! Share code so everyone can join!`);
          }
        }
      );
    },
    [activePlayer, data.profiles, showToast]
  );

  const handleSelectRoomZone = useCallback(
    (zone: ZoneId) => {
      if (!room) return;
      const meta = ZONES.find((z) => z.id === zone);
      setRoom((prev) =>
        prev ? { ...prev, zone, gameLabel: meta ? `${meta.emoji} ${meta.name}` : zone, gamePayload: {} } : prev
      );
      getSocket().emit('room:selectZone', { code: room.code, zone });
    },
    [room]
  );

  const handleSelectRoomAiGame = useCallback(
    (item: AiGeneratedItem) => {
      if (!room) return;
      const targetZone: ZoneId = item.type === 'quiz' ? 'quiz-arena' : 'mystery-island';
      const label = `${item.type === 'quiz' ? '🎯' : '🔍'} ${item.title}`;
      const initialPayload =
        item.type === 'quiz'
          ? { selectedAiQuizId: item.id, aiQuizBatch: item.questions, aiQuizTopic: item.title, aiQuizSource: item.source || 'ai' }
          : { selectedAdventureId: item.id, tab: 'rescue', stageIdx: 0, maheenSolved: false, mahnoorSolved: false };

      setRoom((prev) =>
        prev ? { ...prev, zone: targetZone, gameLabel: label, gamePayload: initialPayload } : prev
      );
      getSocket().emit('room:selectAiGame', {
        code: room.code,
        zone: targetZone,
        gameLabel: label,
        initialPayload
      });
    },
    [room]
  );

  const handleToggleReady = useCallback(() => {
    if (room && activePlayer) {
      getSocket().emit('room:toggleReady', { code: room.code, playerId: activePlayer });
    }
  }, [room, activePlayer]);

  const handleLaunchRoomGame = useCallback(() => {
    if (!room) return;
    const targetZone = room.zone || 'adventure-park';
    let acked = false;
    getSocket().emit('room:launchGame', { code: room.code, zone: targetZone }, (resp?: { ok: boolean }) => {
      if (resp?.ok) acked = true;
    });
    // Fallback for compatibility if server wasn't restarted yet: also emit game:start and enter the zone!
    window.setTimeout(() => {
      if (!acked) {
        getSocket().emit('game:start', { code: room.code, zone: targetZone, gameId: targetZone });
        setActiveView(targetZone);
      }
    }, 350);
  }, [room]);

  const handleReturnToWaitingRoom = useCallback(() => {
    if (room) {
      getSocket().emit('room:returnWaiting', { code: room.code });
    }
  }, [room]);

  const handleLeaveRoom = () => {
    clearRoomSession();
    getSocket().emit('room:leave');
    setRoom(null);
    setHubInitialStep('choose');
    setActiveView('mode-hub');
    showToast('Left private family room');
  };

  // Clean Solo vs Together Zone Selection:
  // - In SOLO mode (room === null): NEVER secretly creates a room! Simply plays solo cleanly!
  // - In TOGETHER mode (room !== null): Host launches everyone together into that game!
  const handleSelectZone = useCallback(
    (zone: ZoneId) => {
      soundEngine.playPop();
      if (room && room.hostId === activePlayer) {
        getSocket().emit('room:launchGame', { code: room.code, zone });
      } else {
        setActiveView(zone);
      }
    },
    [room, activePlayer]
  );

  const handleRequestShuffle = useCallback(() => {
    const nextSeed = makeFreshSeed();
    setGlobalSeed(nextSeed);
    if (room) {
      getSocket().emit('game:shuffle', { code: room.code });
    } else {
      showToast('🎲 Freshly shuffled!');
    }
  }, [room, showToast]);

  const handleChangeRoomMode = useCallback(
    (mode: string) => {
      if (room) {
        getSocket().emit('game:setMode', { code: room.code, mode });
      }
    },
    [room]
  );

  const handleNextRoomRound = useCallback(
    (nextRoundIndex: number, force = false) => {
      if (room) {
        getSocket().emit(
          'game:nextRound',
          { code: room.code, nextRoundIndex, force },
          (resp?: { ok: boolean; waitingFor?: string[] }) => {
            if (resp && !resp.ok && resp.waitingFor?.length) {
              showToast(`⏳ Waiting for ${resp.waitingFor.join(' & ')} to solve this question first!`);
            }
          }
        );
      }
    },
    [room, showToast]
  );

  const handleSyncRoomState = useCallback(
    (roundIndex: number | undefined, gamePayload: Record<string, unknown>) => {
      if (room) {
        getSocket().emit('game:syncState', { code: room.code, roundIndex, gamePayload });
      }
    },
    [room]
  );

  const handleSurpriseShuffle = useCallback(() => {
    const playableZones: ZoneId[] = ['adventure-park', 'quiz-arena', 'mystery-island', 'brain-gym', 'funny-town', 'creative-studio'];
    const pick = playableZones[Math.floor(Math.random() * playableZones.length)];
    const nextSeed = makeFreshSeed();
    setGlobalSeed(nextSeed);
    if (room && room.hostId === activePlayer) {
      getSocket().emit('room:launchGame', { code: room.code, zone: pick });
    } else {
      setActiveView(pick);
    }
    const meta = ZONES.find((z) => z.id === pick);
    showToast(`🎲 Surprise Shuffle! Playing ${meta?.emoji} ${meta?.name}!`);
  }, [room, activePlayer, showToast]);

  const handleSubmitAnswer = useCallback(
    (roundIndex: number, answerIndex: number, isCorrect: boolean, pointsDelta: number) => {
      if (room && activePlayer) {
        getSocket().emit('game:answer', {
          code: room.code,
          playerId: activePlayer,
          roundIndex,
          answerIndex,
          isCorrect,
          pointsDelta
        });
      }
    },
    [room, activePlayer]
  );

  const handleUpdateParkState = useCallback(
    (nextPark: AdventureParkState, nextProfiles?: Record<PlayerId, PlayerProfile>) => {
      setData((prev) => ({
        ...prev,
        adventurePark: nextPark,
        profiles: nextProfiles || prev.profiles
      }));
    },
    []
  );

  const handleAwardQuickPoint = async (playerId: PlayerId, pts: number) => {
    setData((prev) => ({
      ...prev,
      profiles: {
        ...prev.profiles,
        [playerId]: {
          ...prev.profiles[playerId],
          totalPoints: prev.profiles[playerId].totalPoints + pts,
          weeklyPoints: prev.profiles[playerId].weeklyPoints + pts
        }
      }
    }));
    showToast(`⭐ +${pts} stars awarded to ${data.profiles[playerId].name}!`);
    try {
      await fetch(`${apiBase}/api/session/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scores: { [playerId]: pts },
          zone: 'Family Bonus',
          gameName: 'Quick Star Award',
          winner: data.profiles[playerId].name
        })
      });
    } catch {
      // offline safe
    }
  };

  const handleFinishSession = async (score: number, gameName: string) => {
    if (!activePlayer) return;
    const playerName = data.profiles[activePlayer].name;
    setCelebration({
      visible: true,
      title: `Hooray, ${playerName}! 🎉`,
      subtitle: `You finished ${gameName} and earned +${score} Family Stars!`
    });
    const scoresObj: Record<string, number> = { [activePlayer]: score };
    try {
      const res = await fetch(`${apiBase}/api/session/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scores: scoresObj, zone: activeView, gameName, winner: playerName })
      });
      if (res.ok) {
        const updated = await res.json();
        setData((prev) => ({ ...prev, profiles: updated.profiles, history: updated.history }));
      }
    } catch {
      setData((prev) => ({
        ...prev,
        profiles: {
          ...prev.profiles,
          [activePlayer]: {
            ...prev.profiles[activePlayer],
            totalPoints: prev.profiles[activePlayer].totalPoints + score,
            weeklyPoints: prev.profiles[activePlayer].weeklyPoints + score,
            gamesPlayed: prev.profiles[activePlayer].gamesPlayed + 1
          }
        }
      }));
    }
  };

  // Parent Dashboard API actions — Baba publishes directly (or saves draft if checked!)
  const handleGenerateAi = async (
    prompt: string,
    mode: 'auto' | 'mystery' | 'quiz',
    autoApprove = true,
    customTitle = ''
  ) => {
    const res = await fetch(`${apiBase}/api/ai/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, mode, customTitle, requestedBy: 'baba', autoApprove })
    });
    if (res.ok) {
      const json = await res.json();
      setData((prev) => ({
        ...prev,
        aiPending: json.aiPending || prev.aiPending,
        aiApproved: json.aiApproved || prev.aiApproved
      }));
      if (json.autoPublished) {
        soundEngine.playVictory();
        showToast(`🎉 Created "${json.generated?.title}"! Tap "Create Room & Play!" to play together!`);
      } else {
        showToast('📝 Draft saved! Preview and approve below whenever ready.');
      }
    }
  };

  const handleDeleteAi = async (id: string) => {
    const res = await fetch(`${apiBase}/api/ai/${id}`, { method: 'DELETE' });
    if (res.ok) {
      const json = await res.json();
      setData((prev) => ({ ...prev, aiApproved: json.aiApproved, aiPending: json.aiPending }));
      showToast('🗑️ Deleted game from AI library.');
    }
  };

  // Opens a Private Family Room (FAM-xxx) pre-loaded with THIS EXACT custom AI Mystery or AI Quiz!
  const handlePlayAiInRoom = (item: AiGeneratedItem) => {
    if (!activePlayer) return;
    const playerName = data.profiles[activePlayer].name;
    const targetZone: ZoneId = item.type === 'quiz' ? 'quiz-arena' : 'mystery-island';
    const initialPayload =
      item.type === 'quiz'
        ? { selectedAiQuizId: item.id, aiQuizBatch: item.questions, aiQuizTopic: item.title, aiQuizSource: item.source || 'ai' }
        : { selectedAdventureId: item.id, tab: 'rescue', stageIdx: 0, maheenSolved: false, mahnoorSolved: false };

    if (!socketConnected) {
      setActiveView(targetZone);
      showToast(`🎮 Playing "${item.title}" in Solo Mode!`);
      return;
    }

    getSocket().emit(
      'room:create',
      {
        playerId: activePlayer,
        playerName,
        zone: targetZone,
        mode: 'family-sync',
        autoStart: false,
        gameLabelOverride: `${item.type === 'quiz' ? '🎯' : '🔍'} ${item.title}`,
        initialPayload
      },
      (resp: { ok: boolean; room?: RoomState }) => {
        if (resp?.ok && resp.room) {
          setRoom(resp.room);
          setHubInitialStep('together');
          setActiveView('mode-hub');
          saveRoomSession(resp.room.code, activePlayer, playerName);
          soundEngine.playVictory();
          showToast(`🚀 Room ${resp.room.code} ready for "${item.title}"! Share code with Maheen & Mahnoor!`);
        }
      }
    );
  };

  // Maheen suggests an adventure idea -> sends to Baba's Parental Approval Queue!
  const handleMaheenRequestIdea = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!maheenIdea.trim()) return;
    setSendingIdea(true);
    try {
      const res = await fetch(`${apiBase}/api/ai/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: maheenIdea.trim(), mode: 'mystery', requestedBy: 'maheen', autoApprove: false })
      });
      if (res.ok) {
        const json = await res.json();
        setData((prev) => ({ ...prev, aiPending: json.aiPending || prev.aiPending }));
        setMaheenIdea('');
        soundEngine.playCorrect();
        showToast('💌 Idea sent to Baba for approval! Ask Baba to check his Parent Dashboard!');
      }
    } finally {
      setSendingIdea(false);
    }
  };

  const handleChangePin = async (currentPin: string, newPin: string): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch(`${apiBase}/api/auth/change-pin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPin, newPin })
      });
      const json = await res.json();
      if (res.ok && json.ok) return { ok: true };
      return { ok: false, error: json.error || 'Could not update PIN' };
    } catch {
      return { ok: false, error: 'Server offline — connect to server to update PIN.' };
    }
  };

  const handleApproveAi = async (id: string) => {
    const res = await fetch(`${apiBase}/api/ai/${id}/approve`, { method: 'POST' });
    if (res.ok) {
      const json = await res.json();
      setData((prev) => ({ ...prev, aiPending: json.aiPending, aiApproved: json.aiApproved }));
      soundEngine.playVictory();
      showToast('✅ Approved! Now playable in Mystery Island & Quiz Arena!');
    }
  };

  const handleRejectAi = async (id: string) => {
    const res = await fetch(`${apiBase}/api/ai/${id}/reject`, { method: 'POST' });
    if (res.ok) {
      const json = await res.json();
      setData((prev) => ({ ...prev, aiPending: json.aiPending }));
      showToast('Removed from pending queue.');
    }
  };

  const handleAddCustomQuestion = async (q: Omit<QuizQuestion, 'id'>) => {
    const res = await fetch(`${apiBase}/api/custom-questions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(q)
    });
    if (res.ok) {
      const json = await res.json();
      setData((prev) => ({ ...prev, customQuestions: json.customQuestions }));
      showToast('🌟 Custom question added to Quiz Arena shuffle deck!');
    }
  };

  const handleDeleteCustomQuestion = async (id: string) => {
    const res = await fetch(`${apiBase}/api/custom-questions/${id}`, { method: 'DELETE' });
    if (res.ok) {
      const json = await res.json();
      setData((prev) => ({ ...prev, customQuestions: json.customQuestions }));
    }
  };

  const handleUpdateProfile = async (id: PlayerId, updates: Partial<PlayerProfile>) => {
    const res = await fetch(`${apiBase}/api/profiles/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ updates })
    });
    if (res.ok) {
      const json = await res.json();
      setData((prev) => ({ ...prev, profiles: { ...prev.profiles, [id]: json.profile } }));
      showToast(`Updated ${json.profile.name}'s settings!`);
    }
  };

  if (!activePlayer) {
    return (
      <ProfileSelect
        profiles={data.profiles}
        onSelectProfile={(id) => {
          setActivePlayer(id);
          setHubInitialStep('choose');
          setActiveView('mode-hub');
        }}
        onVerifyBabaPin={verifyBabaPin}
      />
    );
  }

  const profile = data.profiles[activePlayer];
  const parkState = data.adventurePark || DEFAULT_PARK_STATE;

  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-950 via-purple-950 to-slate-950 text-white pb-12">
      {/* Top App Navigation Header */}
      <header className="sticky top-0 z-30 bg-indigo-950/90 backdrop-blur border-b-2 border-indigo-500/30 px-3 sm:px-6 py-3">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            {activeView !== 'mode-hub' && (
              <button
                onClick={() => {
                  soundEngine.playPop();
                  if (activeView === 'lobby' || activeView === 'dashboard') {
                    setHubInitialStep(room ? 'together' : 'choose');
                    setActiveView('mode-hub');
                  } else if (room) {
                    if (room.hostId === activePlayer) handleReturnToWaitingRoom();
                    else {
                      setHubInitialStep('together');
                      setActiveView('mode-hub');
                    }
                  } else {
                    setActiveView('lobby');
                  }
                }}
                className="p-2 rounded-xl bg-indigo-800 hover:bg-indigo-700 text-amber-300"
                title="Back"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            )}
            <button
              onClick={() => {
                setHubInitialStep(room ? 'together' : 'choose');
                setActiveView('mode-hub');
              }}
              className="flex items-center gap-2 text-left"
            >
              <span className="text-2xl">👑</span>
              <div>
                <div className="font-black text-base sm:text-lg leading-tight bg-gradient-to-r from-amber-300 to-pink-300 bg-clip-text text-transparent">
                  Baba &amp; Daughters
                </div>
                <div className="text-[11px] text-indigo-300 font-bold">
                  Playing as <span className="text-white">{profile.name}</span> • ⭐ {profile.totalPoints} pts
                </div>
              </div>
            </button>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              onClick={() => {
                soundEngine.playPop();
                setFastMode((f) => !f);
                showToast(fastMode ? '🏝️ 3D World Enabled!' : '⚡ Fast Mobile Mode Enabled (Super Smooth!)');
              }}
              className={`px-2.5 py-2 rounded-xl border text-xs font-black flex items-center gap-1 ${
                fastMode
                  ? 'bg-emerald-400 border-white text-indigo-950'
                  : 'bg-indigo-900 border-indigo-500/40 text-indigo-200'
              }`}
              title="Toggle Fast 2D Mobile Mode vs 3D World"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>{fastMode ? 'Fast' : '3D'}</span>
            </button>
            <button
              onClick={() => {
                const next = !sfxOn;
                setSfxOn(next);
                soundEngine.setSfxEnabled(next);
              }}
              className="p-2 rounded-xl bg-indigo-900 border border-indigo-500/40 text-indigo-200 hover:text-white"
              title="Toggle Sound Effects"
            >
              {sfxOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              onClick={() => setMusicOn(soundEngine.toggleBackgroundMusic())}
              className={`p-2 rounded-xl border ${
                musicOn
                  ? 'bg-pink-500 border-pink-300 text-white'
                  : 'bg-indigo-900 border-indigo-500/40 text-indigo-200'
              }`}
              title="Toggle Cheerful Music"
            >
              <Music className="w-4 h-4" />
            </button>
            {activePlayer === 'baba' && (
              <button
                onClick={() => {
                  soundEngine.playPop();
                  setActiveView(activeView === 'dashboard' ? 'lobby' : 'dashboard');
                }}
                className={`px-3 py-2 rounded-xl font-black text-xs flex items-center gap-1.5 ${
                  activeView === 'dashboard'
                    ? 'bg-amber-400 text-indigo-950'
                    : 'bg-indigo-800 border border-amber-400/50 text-amber-300'
                }`}
              >
                <Shield className="w-4 h-4" />
                <span className="hidden sm:inline">Parent Dashboard</span>
                {data.aiPending.length > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px]">
                    {data.aiPending.length}
                  </span>
                )}
              </button>
            )}
            <button
              onClick={() => {
                soundEngine.playPop();
                handleLeaveRoom();
                setActivePlayer(null);
                setActiveView('mode-hub');
              }}
              className="px-3 py-2 rounded-xl bg-indigo-900 border border-indigo-500/40 text-xs font-extrabold text-indigo-200 hover:text-white flex items-center gap-1"
            >
              <Users className="w-4 h-4" /> Switch
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="max-w-6xl mx-auto px-3 sm:px-6 pt-4 space-y-4">
        {/* Persistent Live 3-Way Family Voice Call — stays connected across Waiting Room & ALL games! */}
        {room && (
          <FamilyVoiceCall
            roomCode={room.code}
            playerId={activePlayer}
            playerName={profile.name}
          />
        )}

        {activeView !== 'mode-hub' && (
          <MultiplayerBar
            activePlayer={activePlayer}
            room={room}
            liveRooms={liveRooms}
            connected={socketConnected}
            onOpenRoomHub={() => {
              setHubInitialStep('together');
              setActiveView('mode-hub');
            }}
            onReturnToWaitingRoom={handleReturnToWaitingRoom}
            onJoinRoom={handleJoinRoom}
            onLeaveRoom={handleLeaveRoom}
            onSurpriseShuffle={handleSurpriseShuffle}
          />
        )}

        {activeView === 'mode-hub' && (
          <PlayModeHub
            activePlayer={activePlayer}
            profiles={data.profiles}
            aiApproved={data.aiApproved}
            room={room}
            liveRooms={liveRooms}
            connected={socketConnected}
            initialStep={hubInitialStep}
            onChooseSolo={() => setActiveView('lobby')}
            onCreateWaitingRoom={handleCreateWaitingRoom}
            onJoinRoom={handleJoinRoom}
            onLeaveRoom={handleLeaveRoom}
            onSelectRoomZone={handleSelectRoomZone}
            onSelectRoomAiGame={handleSelectRoomAiGame}
            onToggleReady={handleToggleReady}
            onLaunchRoomGame={handleLaunchRoomGame}
          />
        )}

        {activeView === 'lobby' && (
          <div className="space-y-5">
            {/* FEATURED NEW HERO BANNER: Baba's Adventure Park 3D Treasure Hunt! */}
            <button
              onClick={() => handleSelectZone('adventure-park')}
              className="cartoon-card w-full bg-gradient-to-r from-emerald-500 via-sky-500 to-fuchsia-600 border-yellow-200 rounded-3xl p-5 sm:p-6 text-left hover:scale-[1.01] active:scale-[0.99] transition-transform flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-2xl"
            >
              <div className="flex items-center gap-4">
                <span className="text-6xl animate-float inline-block drop-shadow-lg">🎢</span>
                <div>
                  <span className="px-2.5 py-0.5 rounded-full bg-yellow-300 text-indigo-950 text-[11px] font-black uppercase">
                    ✨ NEW 3D MULTIPLAYER TREASURE HUNT
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-black text-white mt-1">
                    Baba&apos;s Adventure Park
                  </h2>
                  <p className="text-xs sm:text-sm text-white/95 font-bold mt-0.5">
                    7 3D Zones • 10 Learning Games (Picture + Voice for Mahnoor!) • Virtual Gift Rooms • Shared Treasure Chest!
                  </p>
                </div>
              </div>
              <span className="cartoon-btn px-5 py-3 rounded-2xl bg-yellow-300 border-white text-indigo-950 font-black text-sm shrink-0">
                🚀 Enter Park Now →
              </span>
            </button>

            {/* 3D Animated Family Playground Lobby (skipped in Fast Mobile Mode for ultra-snappy phones!) */}
            {!fastMode && (
              <Suspense
                fallback={
                  <div className="h-64 rounded-3xl bg-indigo-900/60 border-2 border-indigo-500/40 flex items-center justify-center text-sm font-black text-amber-200 animate-pulse">
                    🏝️ Loading 3D Family Island…
                  </div>
                }
              >
                <Lobby3D
                  activePlayer={activePlayer}
                  onSelectZone={handleSelectZone}
                  celebrating={celebration.visible}
                />
              </Suspense>
            )}

            {/* Gaming Zones Grid */}
            <div className="flex items-center justify-between">
              <h2 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2">
                <Home className="w-5 h-5 text-amber-300" /> Choose a Gaming Zone
              </h2>
              {activePlayer === 'baba' && (
                <button
                  onClick={handleSurpriseShuffle}
                  className="text-xs font-black text-amber-300 hover:text-amber-200 flex items-center gap-1"
                >
                  <Shuffle className="w-3.5 h-3.5" /> Host Pick Random Zone
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {ZONES.map((z) => {
                const liveInZone = liveRooms.find((lr) => lr.zone === z.id);
                return (
                  <button
                    key={z.id}
                    onClick={() => handleSelectZone(z.id)}
                    className={`cartoon-card bg-gradient-to-br ${z.colorFrom} ${z.colorTo} border-white/60 rounded-3xl p-5 text-left hover:scale-[1.02] active:scale-[0.98] transition-transform flex flex-col justify-between gap-3 relative`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-4xl drop-shadow">{z.emoji}</span>
                        {liveInZone ? (
                          <span className="px-2.5 py-1 rounded-full bg-emerald-400 text-indigo-950 text-[11px] font-black animate-pulse shadow">
                            🔴 LIVE: {liveInZone.playerNames.join(', ')} ({liveInZone.code})
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full bg-black/25 text-white text-[11px] font-black">
                            {z.games.length} Games
                          </span>
                        )}
                      </div>
                      <h3 className="text-2xl font-black text-white mt-2">{z.name}</h3>
                      <p className="text-xs text-white/95 font-bold mt-1">{z.tagline}</p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {z.games.map((g) => (
                        <span key={g} className="px-2 py-0.5 rounded-lg bg-black/20 text-[11px] font-extrabold text-white">
                          {g}
                        </span>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Custom AI Games created by Baba — displayed as real professional playable Game Cards in the Lobby! */}
            {data.aiApproved.length > 0 && (
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl sm:text-2xl font-black text-fuchsia-200 flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-amber-300" /> Custom AI Games ({data.aiApproved.length})
                  </h2>
                  {activePlayer === 'baba' && (
                    <button
                      onClick={() => setActiveView('dashboard')}
                      className="text-xs font-black text-amber-300 hover:text-amber-200"
                    >
                      + Create New AI Game
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {data.aiApproved.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => handlePlayAiInRoom(item)}
                      className="cartoon-card bg-gradient-to-br from-fuchsia-600 via-purple-700 to-indigo-800 border-yellow-200/70 rounded-3xl p-5 text-left hover:scale-[1.02] active:scale-[0.98] transition-transform flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-4xl drop-shadow">{item.type === 'quiz' ? '🎯' : '🔍'}</span>
                          <span className="px-2.5 py-1 rounded-full bg-yellow-300 text-indigo-950 text-[11px] font-black">
                            {item.type === 'quiz' ? `${item.questions.length} AI Qs` : `${item.stages.length} Stages`}
                          </span>
                        </div>
                        <h3 className="text-xl font-black text-white mt-2 leading-snug">{item.title}</h3>
                        {item.prompt && (
                          <p className="text-xs text-fuchsia-100/90 font-semibold mt-1 line-clamp-2">{item.prompt}</p>
                        )}
                      </div>
                      <span className="inline-block text-xs font-black text-yellow-300">
                        {socketConnected ? '🚀 Open Private Room & Play →' : '🎮 Play Solo →'}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {activePlayer === 'baba' && (
              <div className="rounded-3xl bg-gradient-to-r from-fuchsia-600/30 via-purple-600/30 to-indigo-600/30 border-2 border-fuchsia-400/50 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-black text-fuchsia-200 flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-amber-300" /> 👑 Baba&apos;s AI Adventure Studio
                  </h3>
                  <p className="text-xs text-indigo-100 font-semibold mt-0.5">
                    Create and publish a custom adventure directly for Maheen &amp; Mahnoor, or review Maheen&apos;s requests!
                  </p>
                </div>
                <button
                  onClick={() => setActiveView('dashboard')}
                  className="cartoon-btn px-5 py-2.5 rounded-2xl bg-amber-400 border-amber-200 text-indigo-950 font-black text-sm shrink-0"
                >
                  Open Parent Dashboard →
                </button>
              </div>
            )}

            {activePlayer === 'maheen' && (
              <form
                onSubmit={handleMaheenRequestIdea}
                className="rounded-3xl bg-gradient-to-r from-purple-600/30 to-cyan-600/30 border-2 border-cyan-300/50 p-5 space-y-3"
              >
                <div>
                  <h3 className="text-lg font-black text-cyan-200 flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-yellow-300" /> 💡 Maheen: Suggest an Adventure Idea to Baba!
                  </h3>
                  <p className="text-xs text-indigo-100 font-semibold mt-0.5">
                    Write a story idea you want to play — it goes straight to Baba&apos;s Parental Approval Queue!
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    value={maheenIdea}
                    onChange={(e) => setMaheenIdea(e.target.value)}
                    placeholder="e.g. Rescue a lost baby dragon inside a rainbow castle!"
                    className="flex-1 px-4 py-2.5 rounded-2xl bg-indigo-950 border border-cyan-300/60 text-white text-sm font-bold"
                  />
                  <button
                    type="submit"
                    disabled={sendingIdea || !maheenIdea.trim()}
                    className="cartoon-btn px-5 py-2.5 rounded-2xl bg-cyan-400 border-white text-indigo-950 font-black text-sm disabled:opacity-40 shrink-0"
                  >
                    {sendingIdea ? 'Sending…' : '💌 Ask Baba to Approve!'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        <Suspense
          fallback={
            <div className="py-16 text-center text-base font-black text-amber-300 animate-pulse">
              ✨ Loading game…
            </div>
          }
        >
        {activeView === 'adventure-park' && (
          <BabasAdventurePark
            activePlayer={activePlayer}
            profiles={data.profiles}
            parkState={parkState}
            room={room && room.zone === 'adventure-park' ? room : null}
            apiBase={apiBase}
            fastMode={fastMode}
            onUpdateParkState={handleUpdateParkState}
            onCelebrate={(title, subtitle) => setCelebration({ visible: true, title, subtitle })}
          />
        )}

        {activeView === 'quiz-arena' && (
          <QuizArenaGame
            activePlayer={activePlayer}
            room={room && room.zone === 'quiz-arena' ? room : null}
            customQuestions={data.customQuestions}
            aiApproved={data.aiApproved}
            externalSeed={globalSeed}
            onRequestShuffle={handleRequestShuffle}
            onChangeRoomMode={handleChangeRoomMode}
            onNextRoomRound={handleNextRoomRound}
            onSubmitAnswer={handleSubmitAnswer}
            onFinishSession={handleFinishSession}
          />
        )}

        {activeView === 'mystery-island' && (
          <MysteryIslandGame
            activePlayer={activePlayer}
            room={room && room.zone === 'mystery-island' ? room : null}
            aiApproved={data.aiApproved}
            onRequestShuffle={handleRequestShuffle}
            onSyncRoomState={handleSyncRoomState}
            onFinishSession={handleFinishSession}
          />
        )}

        {activeView === 'brain-gym' && (
          <BrainGymGame
            activePlayer={activePlayer}
            room={room && room.zone === 'brain-gym' ? room : null}
            onRequestShuffle={handleRequestShuffle}
            onSyncRoomState={handleSyncRoomState}
            onSubmitAnswer={handleSubmitAnswer}
            onFinishSession={handleFinishSession}
          />
        )}

        {activeView === 'funny-town' && (
          <FunnyTownGame
            activePlayer={activePlayer}
            room={room && room.zone === 'funny-town' ? room : null}
            onRequestShuffle={handleRequestShuffle}
            onSyncRoomState={handleSyncRoomState}
            onSubmitAnswer={handleSubmitAnswer}
            onAwardQuickPoint={handleAwardQuickPoint}
          />
        )}

        {activeView === 'creative-studio' && (
          <CreativeStudioGame
            room={room && room.zone === 'creative-studio' ? room : null}
            onRequestShuffle={handleRequestShuffle}
            onFinishSession={handleFinishSession}
          />
        )}

        {activeView === 'family-arena' && (
          <FamilyArenaGame
            activePlayer={activePlayer}
            profiles={data.profiles}
            room={room}
            history={data.history}
            onSurpriseShuffle={handleSurpriseShuffle}
            onAwardQuickPoint={handleAwardQuickPoint}
          />
        )}

        {activeView === 'dashboard' && activePlayer === 'baba' && (
          <ParentDashboard
            profiles={data.profiles}
            customQuestions={data.customQuestions}
            aiPending={data.aiPending}
            aiApproved={data.aiApproved}
            history={data.history}
            aiProviderConfigured={data.aiProviderConfigured}
            aiProviderName={data.aiProviderName}
            onGenerateAi={handleGenerateAi}
            onApproveAi={handleApproveAi}
            onRejectAi={handleRejectAi}
            onDeleteAi={handleDeleteAi}
            onPlayAiInRoom={handlePlayAiInRoom}
            onChangePin={handleChangePin}
            onAddCustomQuestion={handleAddCustomQuestion}
            onDeleteCustomQuestion={handleDeleteCustomQuestion}
            onUpdateProfile={handleUpdateProfile}
          />
        )}
        </Suspense>
      </main>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl bg-amber-400 text-indigo-950 font-black text-xs sm:text-sm shadow-2xl border-2 border-white animate-pop text-center max-w-[92%]">
          {toast}
        </div>
      )}

      {/* Animated Confetti Celebration Overlay */}
      <CelebrationOverlay
        visible={celebration.visible}
        title={celebration.title}
        subtitle={celebration.subtitle}
        onClose={() => setCelebration({ visible: false, title: '', subtitle: '' })}
      />
    </div>
  );
}

export default App;

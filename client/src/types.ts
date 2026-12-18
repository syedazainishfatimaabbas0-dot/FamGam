export type PlayerId = 'baba' | 'maheen' | 'mahnoor';

export type ZoneId =
  | 'adventure-park'
  | 'quiz-arena'
  | 'mystery-island'
  | 'brain-gym'
  | 'funny-town'
  | 'creative-studio'
  | 'family-arena';

export type ParkZoneId =
  | 'enchanted-forest'
  | 'mystery-playground'
  | 'secret-lake'
  | 'word-garden'
  | 'crossword-castle'
  | 'treasure-cave'
  | 'gift-shop';

export interface VirtualGift {
  id: string;
  uid: string;
  name: string;
  emoji: string;
  category: string;
  rarity: string;
  x: number;
  y: number;
}

export interface ParkPlayerProgress {
  level: number;
  stars: number;
  completedChallenges: string[];
  gifts: VirtualGift[];
  mysteryBoxesAvailable: number;
  mysteryBoxesOpened: number;
  certificates: string[];
  currentParkZone: ParkZoneId;
  streak: number;
}

export interface AdventureParkState {
  players: Record<PlayerId, ParkPlayerProgress>;
  sharedChest: {
    cycle: number;
    locks: Record<PlayerId, boolean>;
    openedCount: number;
    lastOpenedAt: string | null;
  };
  familyCertificates: { id: string; title: string; unlockedAt: string }[];
}

export interface PlayerProfile {
  id: PlayerId;
  name: string;
  role: 'host' | 'player';
  title: string;
  difficulty: 'host' | 'advanced' | 'picture-audio';
  audioAssist: boolean;
  avatarColor: string;
  accentColor: string;
  totalPoints: number;
  weeklyPoints: number;
  gamesPlayed: number;
  badges: string[];
}

export interface AppSettings {
  aiStrictSafety: boolean;
  requireApproval: boolean;
  autoShuffleOnStart: boolean;
  soundEffects: boolean;
  backgroundMusic: boolean;
  familyName: string;
}

export interface QuizQuestion {
  id: string;
  zone?: string;
  mode?: 'gk' | 'picture' | 'character' | 'five-second' | 'baba-test' | 'custom';
  target: 'baba' | 'maheen' | 'mahnoor' | 'all';
  difficulty: 'host' | 'advanced' | 'picture-audio' | 'family';
  emoji: string;
  question: string;
  audioText?: string;
  options: string[];
  correctIndex: number;
  hint: string;
}

export interface MysteryClue {
  question: string;
  audioText?: string;
  options: string[];
  correctIndex: number;
  hint: string;
}

export interface MysteryStage {
  id: string;
  location: string;
  emoji: string;
  maheenClue: MysteryClue;
  mahnoorClue: MysteryClue;
}

export interface MysteryAdventure {
  id: string;
  type: 'mystery';
  title: string;
  prompt?: string;
  durationMinutes?: number;
  approved?: boolean;
  source?: string;
  createdAt?: string;
  storyIntro: string;
  stages: MysteryStage[];
  victoryMessage: string;
}

export interface GeneratedQuizPack {
  id: string;
  type: 'quiz';
  title: string;
  prompt?: string;
  durationMinutes?: number;
  approved?: boolean;
  source?: string;
  createdAt?: string;
  questions: QuizQuestion[];
}

export type AiGeneratedItem = MysteryAdventure | GeneratedQuizPack;

export interface HistoryEntry {
  id: string;
  playedAt: string;
  zone: string;
  gameName: string;
  winner: string;
  scores: Record<string, number>;
}

export interface RoomPlayer {
  id: PlayerId;
  name: string;
  connected: boolean;
  score: number;
  lastAnswer: {
    roundIndex: number;
    answerIndex: number;
    isCorrect: boolean;
    at: number;
  } | null;
  ready: boolean;
}

export interface LiveRoomSummary {
  code: string;
  status?: 'waiting' | 'playing';
  zone: ZoneId;
  gameLabel: string;
  hostId: PlayerId;
  hostName: string;
  mode: string;
  playerNames: string[];
  playerIds: PlayerId[];
  createdAt: number;
}

export interface RoomState {
  code: string;
  status?: 'waiting' | 'playing';
  zone: ZoneId;
  gameLabel: string;
  hostId: PlayerId;
  hostName: string;
  createdAt: number;
  players: RoomPlayer[];
  activeGame: {
    zone: ZoneId;
    gameId: string;
    mode: string;
    startedAt: number;
  } | null;
  shuffleSeed: number;
  roundIndex: number;
  mode: string;
  teamMode: 'individual' | 'girls-vs-baba' | 'coop';
  gamePayload: Record<string, unknown>;
}

export interface BootstrapData {
  settings: AppSettings;
  profiles: Record<PlayerId, PlayerProfile>;
  adventurePark?: AdventureParkState;
  customQuestions: QuizQuestion[];
  aiPending: AiGeneratedItem[];
  aiApproved: AiGeneratedItem[];
  history: HistoryEntry[];
  aiProviderConfigured: boolean;
  aiProviderName?: string;
}

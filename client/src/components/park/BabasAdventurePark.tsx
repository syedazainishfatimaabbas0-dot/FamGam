import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import {
  Gift,
  Lock,
  Unlock,
  Trophy,
  Sparkles,
  Share2,
  Check,
  Award,
  Star,
  Home,
  ArrowRightCircle,
  BarChart3
} from 'lucide-react';
import { PARK_REACTIONS, PARK_ZONES } from '../../data/parkContent';
import type {
  AdventureParkState,
  ParkZoneId,
  PlayerId,
  PlayerProfile,
  RoomState,
  VirtualGift
} from '../../types';
import { getSocket } from '../../utils/socket';
import { soundEngine } from '../../utils/sound';
import { ParkMiniGames } from './ParkMiniGames';

const AdventurePark3D = lazy(() =>
  import('./AdventurePark3D').then((m) => ({ default: m.AdventurePark3D }))
);

interface BabasAdventureParkProps {
  activePlayer: PlayerId;
  profiles: Record<PlayerId, PlayerProfile>;
  parkState: AdventureParkState;
  room: RoomState | null;
  apiBase: string;
  fastMode?: boolean;
  onUpdateParkState: (nextPark: AdventureParkState, nextProfiles?: Record<PlayerId, PlayerProfile>) => void;
  onCelebrate: (title: string, subtitle: string) => void;
}

const TOTAL_PARK_CHALLENGES = 10;

export const BabasAdventurePark: React.FC<BabasAdventureParkProps> = ({
  activePlayer,
  profiles,
  parkState,
  room,
  apiBase,
  fastMode = false,
  onUpdateParkState,
  onCelebrate
}) => {
  const isBaba = activePlayer === 'baba';
  const isMahnoor = activePlayer === 'mahnoor';
  const [selectedZone, setSelectedZone] = useState<ParkZoneId>(
    parkState.players[activePlayer]?.currentParkZone || 'enchanted-forest'
  );
  const [selectedActivityIdx, setSelectedActivityIdx] = useState(0);
  const [showDashboard, setShowDashboard] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [lastSummonAt, setLastSummonAt] = useState(0);
  const [sentBoxNotice, setSentBoxNotice] = useState<string | null>(null);

  // Gift Reveal Modal
  const [revealedGift, setRevealedGift] = useState<{
    gift: VirtualGift;
    title: string;
    extra?: string;
  } | null>(null);

  // Virtual Room Decorator state
  const [viewingRoomOf, setViewingRoomOf] = useState<PlayerId>(activePlayer);
  const [selectedGiftUid, setSelectedGiftUid] = useState<string | null>(null);

  // Live Multiplayer Reaction Bubble
  const [recentReaction, setRecentReaction] = useState<{
    playerId: PlayerId;
    playerName: string;
    emoji: string;
    text: string;
  } | null>(null);

  // Live 3D Avatar Positions across all 3 phones!
  const syncedPositions = (room?.gamePayload?.parkPositions || {}) as Partial<Record<PlayerId, ParkZoneId>>;
  const playerPositions: Record<PlayerId, ParkZoneId> = {
    baba: syncedPositions.baba || (activePlayer === 'baba' ? selectedZone : parkState.players.baba.currentParkZone),
    maheen: syncedPositions.maheen || (activePlayer === 'maheen' ? selectedZone : parkState.players.maheen.currentParkZone),
    mahnoor: syncedPositions.mahnoor || (activePlayer === 'mahnoor' ? selectedZone : parkState.players.mahnoor.currentParkZone)
  };

  const currentTurn: PlayerId = (room?.gamePayload?.currentTurn as PlayerId) || 'baba';

  // When Baba uses "Bring Everyone Here!", Maheen & Mahnoor automatically walk to Baba's zone!
  const summonedZone = room?.gamePayload?.summonedZone as { zone?: ParkZoneId; at?: number } | undefined;
  useEffect(() => {
    if (!summonedZone?.zone || !summonedZone?.at || summonedZone.at <= lastSummonAt) return;
    setLastSummonAt(summonedZone.at);
    if (!isBaba) {
      setSelectedZone(summonedZone.zone);
      setSelectedActivityIdx(0);
      setShowDashboard(false);
      soundEngine.playPop();
      const zMeta = PARK_ZONES.find((z) => z.id === summonedZone.zone);
      if (isMahnoor && zMeta) {
        soundEngine.speak(`Baba brought us to ${zMeta.name}! ${zMeta.voiceWelcome}`);
      }
    }
  }, [summonedZone, lastSummonAt, isBaba, isMahnoor]);

  // Listen for live park reactions, progress updates & shared chest celebrations!
  useEffect(() => {
    const socket = getSocket();

    const onReaction = (rx: { playerId: PlayerId; playerName: string; emoji: string; text: string }) => {
      soundEngine.playPop();
      setRecentReaction(rx);
      window.setTimeout(() => setRecentReaction((prev) => (prev === rx ? null : prev)), 3200);
    };

    const onProgress = (payload: {
      adventurePark: AdventureParkState;
      profiles?: Record<PlayerId, PlayerProfile>;
    }) => {
      if (payload?.adventurePark) {
        onUpdateParkState(payload.adventurePark, payload.profiles);
      }
    };

    const onChestOpened = (payload: {
      certName: string;
      adventurePark: AdventureParkState;
      profiles?: Record<PlayerId, PlayerProfile>;
    }) => {
      if (payload?.adventurePark) {
        onUpdateParkState(payload.adventurePark, payload.profiles);
      }
      onCelebrate(
        '🧰 FAMILY TREASURE CHEST UNLOCKED! 🎉',
        `Amazing teamwork by Baba, Maheen & Mahnoor! Everyone won a Diamond Trophy, Rare Gift & "${payload.certName}"!`
      );
    };

    socket.on('park:reaction', onReaction);
    socket.on('park:progressUpdated', onProgress);
    socket.on('park:sharedChestOpened', onChestOpened);
    return () => {
      socket.off('park:reaction', onReaction);
      socket.off('park:progressUpdated', onProgress);
      socket.off('park:sharedChestOpened', onChestOpened);
    };
  }, [onUpdateParkState, onCelebrate]);

  const handleMoveToZone = useCallback(
    (zone: ParkZoneId) => {
      soundEngine.playPop();
      setSelectedZone(zone);
      setSelectedActivityIdx(0);
      setShowDashboard(false);
      const zMeta = PARK_ZONES.find((z) => z.id === zone);
      if (isMahnoor && zMeta) {
        soundEngine.speak(zMeta.voiceWelcome);
      }
      if (room) {
        getSocket().emit('park:move', { code: room.code, playerId: activePlayer, parkZone: zone });
      }
    },
    [room, activePlayer, isMahnoor]
  );

  const handleSendReaction = (emoji: string, text: string) => {
    soundEngine.playPop();
    const rx = { playerId: activePlayer, playerName: profiles[activePlayer].name, emoji, text };
    if (room) {
      getSocket().emit('park:react', { code: room.code, ...rx });
    } else {
      setRecentReaction(rx);
      window.setTimeout(() => setRecentReaction(null), 2600);
    }
  };

  const handlePassTurn = () => {
    const order: PlayerId[] = ['baba', 'maheen', 'mahnoor'];
    const next = order[(order.indexOf(currentTurn) + 1) % order.length];
    soundEngine.playPop();
    if (room) {
      getSocket().emit('park:turn', { code: room.code, nextTurnPlayerId: next });
    }
  };

  const handleSummonFamilyHere = () => {
    if (!room || !isBaba) return;
    soundEngine.playCorrect();
    getSocket().emit('park:summonAll', { code: room.code, parkZone: selectedZone });
  };

  const handleGrantMysteryBox = async (targetPlayerId: 'maheen' | 'mahnoor') => {
    soundEngine.playCorrect();
    try {
      const res = await fetch(`${apiBase}/api/park/grant-box`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetPlayerId, roomCode: room?.code })
      });
      if (res.ok) {
        const json = await res.json();
        onUpdateParkState(json.adventurePark);
        setSentBoxNotice(`🎁 Sent a Surprise Mystery Box to ${profiles[targetPlayerId].name}!`);
        window.setTimeout(() => setSentBoxNotice(null), 2600);
      }
    } catch {
      soundEngine.playWrong();
    }
  };

  const handleCopyInviteLink = () => {
    if (!room) return;
    const url = `${window.location.origin}/?join=${room.code}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    soundEngine.playPop();
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleCompleteChallenge = async (challengeId: string, challengeTitle: string, starsEarned: number) => {
    try {
      const res = await fetch(`${apiBase}/api/park/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerId: activePlayer,
          challengeId,
          parkZone: selectedZone,
          starsEarned,
          challengeTitle,
          roomCode: room?.code
        })
      });
      if (res.ok) {
        const json = await res.json();
        onUpdateParkState(json.adventurePark, json.profiles);
        soundEngine.playVictory();
        if (json.gift) {
          setRevealedGift({
            gift: json.gift,
            title: `🎁 You Won a ${json.gift.name}!`,
            extra: json.unlockedMysteryBox
              ? '✨ BONUS: You also unlocked a Mystery Box in the Gift Shop!'
              : '🔑 Your lock on the Shared Family Treasure Chest is now UNLOCKED!'
          });
          if (isMahnoor) {
            soundEngine.speak(`Hooray Mahnoor! You won a ${json.gift.name} for your room!`);
          }
        }
        return;
      }
    } catch {
      // Offline fallback update
    }
    // Local offline fallback gift reward so it works even without server
    const fallbackGift: VirtualGift = {
      id: `local-${Date.now()}`,
      uid: `local-${Date.now()}`,
      name: 'Sparkle Park Prize',
      emoji: '🧸',
      category: 'Toys',
      rarity: 'Rare',
      x: 30 + Math.floor(Math.random() * 40),
      y: 45 + Math.floor(Math.random() * 35)
    };
    const nextPark: AdventureParkState = structuredClone(parkState);
    const me = nextPark.players[activePlayer];
    if (!me.completedChallenges.includes(challengeId)) me.completedChallenges.push(challengeId);
    me.stars += starsEarned;
    me.level = 1 + Math.floor(me.completedChallenges.length / 2);
    me.gifts.push(fallbackGift);
    nextPark.sharedChest.locks[activePlayer] = true;
    onUpdateParkState(nextPark);
    setRevealedGift({ gift: fallbackGift, title: `🎁 You Won a ${fallbackGift.name}!` });
  };

  const handleOpenMysteryBox = async () => {
    try {
      const res = await fetch(`${apiBase}/api/park/mystery-box`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: activePlayer, roomCode: room?.code })
      });
      if (res.ok) {
        const json = await res.json();
        onUpdateParkState(json.adventurePark);
        soundEngine.playVictory();
        setRevealedGift({
          gift: json.gift,
          title: `🎉 Mystery Box Surprise: ${json.gift.name}!`,
          extra: `Rarity: ${json.gift.rarity} • Added to ${profiles[activePlayer].name}'s Virtual Room!`
        });
        if (isMahnoor) soundEngine.speak(`Surprise! You opened a ${json.gift.name}!`);
      }
    } catch {
      soundEngine.playWrong();
    }
  };

  const handleOpenSharedChest = async () => {
    try {
      const res = await fetch(`${apiBase}/api/park/shared-chest`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roomCode: room?.code })
      });
      if (res.ok) {
        const json = await res.json();
        onUpdateParkState(json.adventurePark, json.profiles);
        if (!room) {
          onCelebrate(
            '🧰 FAMILY TREASURE CHEST UNLOCKED! 🎉',
            `Everyone won "${json.certName}" and a Diamond Family Trophy!`
          );
        }
      }
    } catch {
      soundEngine.playWrong();
    }
  };

  const handlePlaceGiftInRoom = async (e: React.MouseEvent<HTMLDivElement>) => {
    if (!selectedGiftUid || viewingRoomOf !== activePlayer) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);
    soundEngine.playPop();

    const nextPark: AdventureParkState = structuredClone(parkState);
    const target = nextPark.players[activePlayer].gifts.find((g) => g.uid === selectedGiftUid);
    if (target) {
      target.x = x;
      target.y = y;
      onUpdateParkState(nextPark);
    }

    try {
      await fetch(`${apiBase}/api/park/room-layout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: activePlayer, giftUid: selectedGiftUid, x, y })
      });
    } catch {
      // local state already updated
    }
  };

  const myProgress = parkState.players[activePlayer];
  const zoneMeta = PARK_ZONES.find((z) => z.id === selectedZone) || PARK_ZONES[0];
  const currentActivity = zoneMeta.activities[selectedActivityIdx % zoneMeta.activities.length];
  const locks = parkState.sharedChest.locks;
  const allThreeUnlocked = locks.baba && locks.maheen && locks.mahnoor;

  const totalFamilyStars =
    parkState.players.baba.stars + parkState.players.maheen.stars + parkState.players.mahnoor.stars;
  const totalFamilyGifts =
    parkState.players.baba.gifts.length +
    parkState.players.maheen.gifts.length +
    parkState.players.mahnoor.gifts.length;

  return (
    <div className="space-y-4">
      {/* Park Top Banner: Progress, Invite Link, Dashboard Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-emerald-500/25 via-sky-500/25 to-fuchsia-500/25 border-2 border-emerald-300/60 rounded-3xl p-4">
        <div>
          <h2 className="text-2xl font-black text-yellow-200 flex items-center gap-2">
            🎢 Baba&apos;s Adventure Park
            {room && (
              <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-400 text-indigo-950">
                LIVE PARK {room.code}
              </span>
            )}
          </h2>
          <p className="text-xs text-sky-100 font-bold">
            Lvl {myProgress.level} • ⭐ {myProgress.stars} Park Stars • 🎁 {myProgress.gifts.length} Gifts • 🧰 Chest Locks:{' '}
            {locks.baba ? '👑✅' : '👑🔒'} {locks.maheen ? '🔍✅' : '🔍🔒'} {locks.mahnoor ? '🌟✅' : '🌟🔒'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {room && (
            <button
              onClick={handleCopyInviteLink}
              className="cartoon-btn px-3.5 py-2 rounded-2xl bg-cyan-400 border-white text-indigo-950 font-black text-xs flex items-center gap-1.5"
            >
              {copiedLink ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
              {copiedLink ? 'Link Copied!' : 'Share Invite Link'}
            </button>
          )}
          <button
            onClick={() => {
              soundEngine.playPop();
              setShowDashboard((s) => !s);
            }}
            className={`cartoon-btn px-3.5 py-2 rounded-2xl border-white font-black text-xs flex items-center gap-1.5 ${
              showDashboard ? 'bg-amber-400 text-indigo-950' : 'bg-indigo-800 text-amber-200'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            {showDashboard ? 'Back to Park' : 'Family Progress'}
          </button>
        </div>
      </div>

      {/* Interactive Virtual Park: Super-fast Colorful 2D Map in Fast Mobile Mode, or Full 3D Park in 3D Mode! */}
      {fastMode ? (
        <div className="relative w-full rounded-3xl overflow-hidden border-4 border-emerald-300/70 bg-gradient-to-b from-sky-400 via-emerald-400 to-green-600 p-4 shadow-xl space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="px-3 py-1 rounded-full bg-indigo-950/85 text-yellow-200 text-xs font-black">
              ⚡ Fast Park Map • Now at {zoneMeta.emoji} {zoneMeta.name}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {(['baba', 'maheen', 'mahnoor'] as PlayerId[]).map((pid) => {
                const z = PARK_ZONES.find((item) => item.id === playerPositions[pid]);
                return (
                  <span
                    key={pid}
                    className="px-2.5 py-1 rounded-full bg-indigo-950/85 text-white text-[11px] font-black capitalize"
                  >
                    {pid === 'baba' ? '👑' : pid === 'maheen' ? '🔍' : '🌟'} {pid}: {z?.emoji} {z?.shortLabel}
                  </span>
                );
              })}
            </div>
          </div>
          {recentReaction && (
            <div className="mx-auto w-fit px-4 py-2 rounded-2xl bg-white text-indigo-950 font-black text-sm shadow-lg border-2 border-amber-400 animate-pop">
              {recentReaction.emoji} {recentReaction.playerName}: {recentReaction.text}
            </div>
          )}
        </div>
      ) : (
        <Suspense
          fallback={
            <div className="h-64 rounded-3xl bg-sky-500/40 border-4 border-emerald-300/50 flex items-center justify-center text-sm font-black text-white animate-pulse">
              🎢 Loading 3D Adventure Park…
            </div>
          }
        >
          <AdventurePark3D
            activePlayer={activePlayer}
            selectedZone={selectedZone}
            playerPositions={playerPositions}
            recentReaction={recentReaction}
            onSelectParkZone={handleMoveToZone}
          />
        </Suspense>
      )}

      {/* Quick Reactions + Turn-Taking Bar (Ludo-King style family interaction!) */}
      <div className="rounded-2xl bg-indigo-900/80 border border-indigo-400/40 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-black text-indigo-200 mr-1">Cheer:</span>
          {PARK_REACTIONS.map((rx) => (
            <button
              key={rx.text}
              onClick={() => handleSendReaction(rx.emoji, rx.text)}
              className="px-2.5 py-1 rounded-full bg-indigo-800 hover:bg-amber-400 hover:text-indigo-950 text-white text-xs font-extrabold transition"
            >
              {rx.emoji} {!isMahnoor && rx.text}
            </button>
          ))}
        </div>
        {room && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/60 text-amber-200 text-xs font-black capitalize">
              🎲 Turn: {currentTurn}
            </span>
            {isBaba && (
              <>
                <button
                  onClick={handlePassTurn}
                  className="px-2.5 py-1 rounded-full bg-emerald-400 text-indigo-950 text-xs font-black flex items-center gap-1"
                >
                  👑 Next Turn <ArrowRightCircle className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={handleSummonFamilyHere}
                  className="px-3 py-1 rounded-full bg-amber-400 text-indigo-950 text-xs font-black"
                >
                  📣 Bring Girls to {zoneMeta.shortLabel}
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* 7 Park Zone Big Picture Navigation Buttons (Super easy for 5-year-old Mahnoor!) */}
      <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
        {PARK_ZONES.map((z) => {
          const isSelected = !showDashboard && selectedZone === z.id;
          const hasDone = z.activities.some((a) => myProgress.completedChallenges.includes(a.id));
          return (
            <button
              key={z.id}
              onClick={() => handleMoveToZone(z.id)}
              className={`cartoon-btn rounded-2xl p-2.5 flex flex-col items-center justify-center gap-1 transition relative ${
                isSelected
                  ? `bg-gradient-to-b ${z.gradient} border-yellow-200 text-white scale-[1.05] ring-2 ring-yellow-300`
                  : 'bg-indigo-900/85 border-indigo-500/40 text-indigo-100 hover:bg-indigo-800'
              }`}
            >
              <span className="text-3xl sm:text-4xl leading-none">{z.emoji}</span>
              <span className="text-[11px] font-black leading-tight text-center">{z.shortLabel}</span>
              {hasDone && (
                <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-emerald-400 text-indigo-950 text-[10px] font-black flex items-center justify-center">
                  ✓
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* VIEW A: SHARED & INDIVIDUAL FAMILY ADVENTURE DASHBOARD */}
      {showDashboard ? (
        <div className="space-y-4 animate-pop">
          <div className="cartoon-card bg-gradient-to-br from-indigo-900 to-purple-950 border-amber-300/70 rounded-3xl p-5 space-y-4">
            <h3 className="text-xl font-black text-amber-300 flex items-center gap-2">
              <Trophy className="w-6 h-6" /> Shared Family Adventure Dashboard
            </h3>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-2xl bg-indigo-950/90 border border-amber-400/40">
                <div className="text-2xl sm:text-3xl font-black text-amber-300">⭐ {totalFamilyStars}</div>
                <div className="text-xs font-bold text-indigo-200">Total Family Stars</div>
              </div>
              <div className="p-3 rounded-2xl bg-indigo-950/90 border border-pink-400/40">
                <div className="text-2xl sm:text-3xl font-black text-pink-300">🎁 {totalFamilyGifts}</div>
                <div className="text-xs font-bold text-indigo-200">Gifts Collected</div>
              </div>
              <div className="p-3 rounded-2xl bg-indigo-950/90 border border-emerald-400/40">
                <div className="text-2xl sm:text-3xl font-black text-emerald-300">
                  🧰 {parkState.sharedChest.openedCount}
                </div>
                <div className="text-xs font-bold text-indigo-200">Chests Opened</div>
              </div>
            </div>

            {parkState.familyCertificates.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-black text-emerald-300 uppercase">Family Achievement Certificates</h4>
                <div className="flex flex-wrap gap-2">
                  {parkState.familyCertificates.map((c) => (
                    <span
                      key={c.id}
                      className="px-3.5 py-1.5 rounded-2xl bg-amber-400/20 border border-amber-300 text-amber-200 text-xs font-black flex items-center gap-1.5"
                    >
                      <Award className="w-4 h-4" /> {c.title}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Individual Profiles Progress Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {(['baba', 'maheen', 'mahnoor'] as PlayerId[]).map((pid) => {
              const p = parkState.players[pid];
              const pct = Math.min(100, Math.round((p.completedChallenges.length / TOTAL_PARK_CHALLENGES) * 100));
              const remaining = Math.max(0, TOTAL_PARK_CHALLENGES - p.completedChallenges.length);
              return (
                <div key={pid} className="cartoon-card bg-indigo-900/90 border-indigo-400/60 rounded-3xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-lg font-black text-white flex items-center gap-1.5">
                      {pid === 'baba' ? '👑' : pid === 'maheen' ? '🔍' : '🌟'} {profiles[pid].name}
                    </h4>
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-indigo-950 text-xs font-black">
                      Lvl {p.level}
                    </span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-indigo-950 overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-emerald-400 to-cyan-400" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs font-bold text-indigo-200">
                    <div>✅ Done: {p.completedChallenges.length}</div>
                    <div>🎯 Left: {remaining}</div>
                    <div>⭐ Stars: {p.stars}</div>
                    <div>🎁 Gifts: {p.gifts.length}</div>
                  </div>
                  {p.certificates.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-1">
                      {p.certificates.slice(0, 3).map((cert) => (
                        <span key={cert} className="px-2 py-0.5 rounded-lg bg-white/10 text-[10px] font-black text-yellow-200">
                          {cert}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : selectedZone === 'treasure-cave' ? (
        /* VIEW B: ZONE 6 — SHARED FAMILY TEAMWORK TREASURE CHEST! */
        <div className="cartoon-card bg-gradient-to-b from-amber-900/70 via-indigo-950 to-purple-950 border-yellow-300 rounded-3xl p-6 space-y-5 text-center animate-pop">
          <div className="text-7xl animate-float inline-block">🧰</div>
          <h3 className="text-2xl sm:text-3xl font-black text-yellow-300">
            Shared Family Teamwork Treasure Chest #{parkState.sharedChest.cycle}
          </h3>
          <p className="text-sm text-amber-100 font-bold max-w-xl mx-auto">
            This magical chest ONLY opens when <strong>Baba</strong>, <strong>Maheen</strong>, AND{' '}
            <strong>Mahnoor</strong> each complete at least 1 park challenge to unlock their golden lock!
          </p>

          <div className="grid grid-cols-3 gap-3 max-w-lg mx-auto">
            {(['baba', 'maheen', 'mahnoor'] as PlayerId[]).map((pid) => {
              const unlocked = locks[pid];
              return (
                <div
                  key={pid}
                  className={`p-4 rounded-2xl border-2 flex flex-col items-center gap-2 ${
                    unlocked
                      ? 'bg-emerald-500/30 border-emerald-300 text-emerald-200'
                      : 'bg-indigo-950/90 border-indigo-600 text-indigo-300'
                  }`}
                >
                  {unlocked ? <Unlock className="w-8 h-8 text-emerald-300" /> : <Lock className="w-8 h-8 text-amber-400" />}
                  <span className="font-black text-sm capitalize">{profiles[pid].name}</span>
                  <span className="text-[11px] font-extrabold">{unlocked ? '✅ Unlocked!' : '🔒 Do 1 Challenge'}</span>
                </div>
              );
            })}
          </div>

          <button
            disabled={!allThreeUnlocked}
            onClick={handleOpenSharedChest}
            className="cartoon-btn px-8 py-4 rounded-3xl bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-400 border-white text-indigo-950 font-black text-lg disabled:opacity-40 inline-flex items-center gap-2"
          >
            <Sparkles className="w-6 h-6" />
            {allThreeUnlocked
              ? '🎉 OPEN THE SHARED TREASURE CHEST TOGETHER!'
              : 'Waiting for all 3 family locks to unlock!'}
          </button>
        </div>
      ) : selectedZone === 'gift-shop' ? (
        /* VIEW C: ZONE 7 — MAGICAL GIFT SHOP (Baba = Dad Reward Station & Trophy Hall | Daughters = Mystery Boxes & Virtual Rooms!) */
        <div className="space-y-4 animate-pop">
          {isBaba ? (
            <div className="cartoon-card bg-gradient-to-r from-blue-900/90 to-indigo-950 border-amber-300 rounded-3xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <span className="text-5xl">👑</span>
                <div>
                  <h3 className="text-xl font-black text-amber-300">Baba&apos;s Dad Reward Station</h3>
                  <p className="text-xs text-indigo-200 font-bold">
                    Reward your daughters for great teamwork or effort by sending them a surprise Mystery Box!
                  </p>
                  {sentBoxNotice && <p className="text-xs font-black text-emerald-300 mt-1">{sentBoxNotice}</p>}
                </div>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                <button
                  onClick={() => handleGrantMysteryBox('maheen')}
                  className="cartoon-btn px-4 py-2.5 rounded-2xl bg-purple-400 border-white text-indigo-950 font-black text-xs flex items-center gap-1.5"
                >
                  <Gift className="w-4 h-4" /> Send Box to Maheen
                </button>
                <button
                  onClick={() => handleGrantMysteryBox('mahnoor')}
                  className="cartoon-btn px-4 py-2.5 rounded-2xl bg-pink-400 border-white text-indigo-950 font-black text-xs flex items-center gap-1.5"
                >
                  <Gift className="w-4 h-4" /> Send Box to Mahnoor
                </button>
              </div>
            </div>
          ) : (
            <div className="cartoon-card bg-gradient-to-r from-fuchsia-900/85 to-pink-900/85 border-yellow-300 rounded-3xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <span className="text-6xl animate-bounce">🎁</span>
                <div>
                  <h3 className="text-xl font-black text-yellow-200">Magical Mystery Boxes</h3>
                  <p className="text-xs text-pink-100 font-bold">
                    You have <strong>{myProgress.mysteryBoxesAvailable}</strong> Mystery Box(es) ready to burst open!
                  </p>
                </div>
              </div>
              <button
                disabled={myProgress.mysteryBoxesAvailable <= 0}
                onClick={handleOpenMysteryBox}
                className="cartoon-btn px-6 py-3 rounded-2xl bg-yellow-300 border-white text-indigo-950 font-black text-sm disabled:opacity-40 flex items-center gap-2 shrink-0"
              >
                <Gift className="w-5 h-5" />
                Open Mystery Box! ({myProgress.mysteryBoxesAvailable})
              </button>
            </div>
          )}

          {/* Personal Virtual Room (Daughters) / Royal Dad Trophy Hall (Baba) */}
          <div className="cartoon-card bg-indigo-900/95 border-pink-300/70 rounded-3xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xl font-black text-white flex items-center gap-2">
                {viewingRoomOf === 'baba' ? (
                  <>
                    <Trophy className="w-5 h-5 text-amber-300" /> 👑 Baba&apos;s Royal Trophy Hall
                  </>
                ) : (
                  <>
                    <Home className="w-5 h-5 text-pink-300" /> {profiles[viewingRoomOf].name}&apos;s Virtual Room
                  </>
                )}
              </h3>
              <div className="flex gap-1.5">
                {(['baba', 'maheen', 'mahnoor'] as PlayerId[]).map((pid) => (
                  <button
                    key={pid}
                    onClick={() => {
                      setViewingRoomOf(pid);
                      setSelectedGiftUid(null);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black capitalize ${
                      viewingRoomOf === pid ? 'bg-pink-400 text-indigo-950' : 'bg-indigo-800 text-indigo-200'
                    }`}
                  >
                    {pid === 'baba' ? '👑 Baba Trophies' : `${profiles[pid].name}'s Room`} ({parkState.players[pid].gifts.length})
                  </button>
                ))}
              </div>
            </div>

            {viewingRoomOf === activePlayer && (
              <p className="text-xs text-pink-200 font-bold">
                {viewingRoomOf === 'baba'
                  ? '🏆 Tap any Dad Trophy below, then tap inside your Trophy Hall to arrange your display!'
                  : '✨ Tap any collected gift below, then tap anywhere inside your room to move & decorate it!'}
              </p>
            )}

            {/* Gift / Trophy Shelf */}
            <div className="flex flex-wrap gap-2">
              {parkState.players[viewingRoomOf].gifts.map((g) => (
                <button
                  key={g.uid}
                  onClick={() => {
                    if (viewingRoomOf === activePlayer) {
                      soundEngine.playPop();
                      setSelectedGiftUid(g.uid);
                    }
                  }}
                  className={`px-3 py-1.5 rounded-2xl text-xs font-black flex items-center gap-1.5 border-2 transition ${
                    selectedGiftUid === g.uid
                      ? 'bg-yellow-300 border-white text-indigo-950 scale-105'
                      : 'bg-indigo-950 border-pink-400/50 text-white'
                  }`}
                >
                  <span className="text-2xl">{g.emoji}</span>
                  <span>{g.name}</span>
                </button>
              ))}
            </div>

            {/* Interactive Virtual Room / Royal Trophy Hall Canvas */}
            <div
              onClick={handlePlaceGiftInRoom}
              className={`relative w-full h-72 rounded-3xl overflow-hidden border-4 cursor-pointer select-none shadow-inner ${
                viewingRoomOf === 'baba'
                  ? 'border-amber-300 bg-gradient-to-b from-slate-900 via-indigo-950 to-amber-950/80'
                  : 'border-yellow-200/80 bg-gradient-to-b from-purple-300 via-pink-200 to-amber-200'
              }`}
            >
              {viewingRoomOf === 'baba' ? (
                <>
                  <div className="absolute top-4 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full bg-amber-400/20 border border-amber-300 text-amber-200 text-xs font-black">
                    👑 BABA&apos;S FAMILY TROPHY HALL
                  </div>
                  <div className="absolute bottom-0 inset-x-0 h-20 bg-amber-900/50 border-t-4 border-amber-400/50" />
                </>
              ) : (
                <>
                  <div className="absolute top-4 left-1/2 -translate-x-1/2 w-28 h-20 rounded-2xl bg-sky-300 border-4 border-white flex items-center justify-center text-3xl shadow">
                    ☀️☁️
                  </div>
                  <div className="absolute bottom-0 inset-x-0 h-24 bg-amber-400/65 border-t-4 border-amber-500/40" />
                </>
              )}

              {parkState.players[viewingRoomOf].gifts.map((g) => (
                <div
                  key={g.uid}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none transition-all duration-300 ${
                    selectedGiftUid === g.uid ? 'scale-125 drop-shadow-[0_0_12px_rgba(250,204,21,0.9)]' : ''
                  }`}
                  style={{ left: `${g.x}%`, top: `${g.y}%` }}
                >
                  <span className="text-5xl drop-shadow-md">{g.emoji}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* VIEW D: ZONES 1-5 — ACTIVE EDUCATIONAL GAMES! */
        <div className="space-y-3">
          {/* Activity Switcher inside this Park Zone */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              {zoneMeta.activities.map((act, idx) => {
                const done = myProgress.completedChallenges.includes(act.id);
                return (
                  <button
                    key={act.id}
                    onClick={() => {
                      soundEngine.playPop();
                      setSelectedActivityIdx(idx);
                    }}
                    className={`cartoon-btn px-4 py-2.5 rounded-2xl font-black text-sm flex items-center gap-2 ${
                      selectedActivityIdx === idx
                        ? `bg-gradient-to-r ${zoneMeta.gradient} border-yellow-200 text-white`
                        : 'bg-indigo-900 border-indigo-500/50 text-indigo-200'
                    }`}
                  >
                    <span className="text-xl">{act.emoji}</span>
                    <span>{act.label}</span>
                    {done && <span className="text-xs px-1.5 py-0.5 rounded-full bg-emerald-400 text-indigo-950">✓</span>}
                  </button>
                );
              })}
            </div>
            <span className="text-xs font-black text-amber-300 flex items-center gap-1">
              <Star className="w-4 h-4" /> Complete to win a Surprise Gift!
            </span>
          </div>

          <ParkMiniGames
            activePlayer={activePlayer}
            gameType={currentActivity.gameType}
            challengeId={currentActivity.id}
            challengeTitle={currentActivity.label}
            apiBase={apiBase}
            streak={myProgress.streak}
            onCompleteChallenge={handleCompleteChallenge}
          />
        </div>
      )}

      {/* Surprise Gift Reveal Popup! */}
      {revealedGift && (
        <div className="fixed inset-0 z-50 bg-indigo-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="cartoon-card bg-gradient-to-b from-fuchsia-800 to-indigo-950 border-yellow-300 rounded-3xl p-7 max-w-sm w-full text-center space-y-4 animate-pop">
            <div className="text-8xl animate-bounce inline-block">{revealedGift.gift.emoji}</div>
            <h3 className="text-2xl font-black text-yellow-300">{revealedGift.title}</h3>
            <span className="inline-block px-3 py-1 rounded-full bg-white/15 text-xs font-black text-pink-200">
              {revealedGift.gift.category} • {revealedGift.gift.rarity}
            </span>
            {revealedGift.extra && <p className="text-xs sm:text-sm font-bold text-emerald-200">{revealedGift.extra}</p>}
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setRevealedGift(null);
                  handleMoveToZone('gift-shop');
                }}
                className="cartoon-btn flex-1 py-3 rounded-2xl bg-pink-400 border-white text-indigo-950 font-black text-sm"
              >
                🎁 View in My Room
              </button>
              <button
                onClick={() => setRevealedGift(null)}
                className="cartoon-btn flex-1 py-3 rounded-2xl bg-yellow-300 border-white text-indigo-950 font-black text-sm"
              >
                Keep Exploring!
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

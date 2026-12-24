import { useEffect, useRef, useState } from 'react';
import {
  Play,
  Users,
  Palette,
  Settings,
  Pause,
  RotateCcw,
  Home,
  Volume2,
  VolumeX,
  Trophy,
  Flag,
  Maximize2,
  Map as MapIcon,
  Star,
  Heart,
  Clock,
  ChevronLeft,
  AlertTriangle,
  Zap,
  Snowflake,
  KeyRound,
  EyeOff,
  Eye,
  Wind,
  Gift,
  Languages,
  Sparkles,
  User,
  Coins,
  Layers,
  ToggleRight,
  Crown,
} from 'lucide-react';
import { QafzatGameEngine } from './game/engine.ts';
import { MultiplayerClient } from './game/network.ts';
import { LanHostController, isNativeLanHostAvailable } from './game/lanBridge.ts';
import { LAN_DEFAULT_PORT } from './game/lanServerCore.ts';
import { enforceLandscapeOrientation, isViewportPortrait } from './game/orientation.ts';
import {
  getChallengeModeConfig,
  getDifficultyConfig,
  getNextStageId,
  getStageDef,
  sanitizeDifficulty,
  sanitizeMode,
  sanitizeStageId,
  sanitizeTargetPlayerCount,
  type ChallengeMode,
  type DifficultyId,
  type StageId,
} from './game/stages.ts';
import {
  getColorPreset,
  sanitizeAppearance,
  type ConnectionState,
  type GameScreen,
  type GameSettings,
  type HudSnapshot,
  type MultiplayerMode,
  type QualityPreset,
  type RoomRankingEntry,
  type RoomSnapshot,
  type TeamResultEntry,
} from './game/types.ts';
import {
  applyAppearanceWithOwnership,
  applyRaceResultToProfile,
  buyShopItem,
  claimDailyReward,
  claimMilestoneReward,
  createDefaultProfile,
  getActiveProfile,
  getClaimableRewardCount,
  getLevelInfo,
  loadProfileStore,
  saveProfileStore,
  type PlayerProfile,
  type ProfileStore,
  type RaceRewardSummary,
  type ShopCategory,
} from './game/profile.ts';
import { getUiText } from './game/i18n.ts';
import type { PartyMatchState } from './game/partyTypes.ts';
import {
  SQUID_PRIZE_XP_BASE,
  isSquidStageId,
  type SquidTournamentState,
} from './game/squidTypes.ts';
import { GameLogo } from './components/GameLogo.tsx';
import { PartyHudBar } from './components/PartyHudBar.tsx';
import { SquidMenuModal } from './components/SquidMenuModal.tsx';
import { SquidChallengeOverlay } from './components/SquidChallengeOverlay.tsx';
import { SharedBalloonHud } from './components/SharedBalloonHud.tsx';
import { isSharedBalloonStage, type SharedBalloonMatchState } from './game/sharedBalloonTypes.ts';
import { TouchControls } from './components/TouchControls.tsx';
import { CharacterModal } from './components/CharacterModal.tsx';
import { ProfileModal } from './components/ProfileModal.tsx';
import { RewardsModal } from './components/RewardsModal.tsx';
import { SettingsModal } from './components/SettingsModal.tsx';
import { JoinRoomModal } from './components/JoinRoomModal.tsx';
import { CreateRoomModal } from './components/CreateRoomModal.tsx';
import { MultiplayerMenuModal } from './components/MultiplayerMenuModal.tsx';
import { StageSelectModal } from './components/StageSelectModal.tsx';
import { LobbyPanel } from './components/LobbyPanel.tsx';
import { RotateGuide } from './components/RotateGuide.tsx';
import { EmotesOverlay } from './components/EmotesOverlay.tsx';
import { QuickSoundsOverlay } from './components/QuickSoundsOverlay.tsx';
import {
  EMOTE_COOLDOWN_MS,
  createEmoteEventId,
  type EmoteEventPayload,
  type EmoteId,
} from './game/emotes.ts';
import {
  DEFAULT_QUICK_SOUND_COOLDOWN_SEC,
  QuickSoundPlayer,
  createQuickSoundEventId,
  getQuickSoundDef,
  sanitizeQuickSoundCooldownSec,
  type QuickSoundEventPayload,
  type QuickSoundId,
} from './game/quickSounds.ts';

const SETTINGS_STORAGE_KEY = 'qafzat_alabtal_settings_v2';
const BEST_TIME_STORAGE_KEY = 'qafzat_alabtal_best_ms_v1';
const BEST_TIMES_MAP_KEY = 'qafzat_alabtal_best_times_v1';

function detectTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
}

function loadSettings(): GameSettings {
  const defaults: GameSettings = {
    muted: false,
    musicMuted: false,
    quickSoundsEnabled: true,
    quickSoundCooldownSec: DEFAULT_QUICK_SOUND_COOLDOWN_SEC,
    qualityPreset: 'medium',
    showTouchControls: detectTouchDevice(),
    cameraSensitivity: 1.0,
    language: 'ar',
    playerName: 'بطل السباق',
    appearance: { colorId: 'royal', outfit: 'vest', accessory: 'crest' },
    selectedStageId: 'hammers_hell',
    selectedDifficulty: 'medium',
    selectedMode: 'race',
    selectedTargetPlayers: 4,
  };
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    const stageId = sanitizeStageId(parsed.selectedStageId);
    const qualityPreset: QualityPreset =
      parsed.qualityPreset === 'low' || parsed.qualityPreset === 'medium' || parsed.qualityPreset === 'high'
        ? parsed.qualityPreset
        : 'medium';
    return {
      muted: Boolean(parsed.muted),
      musicMuted: Boolean(parsed.musicMuted),
      quickSoundsEnabled:
        typeof parsed.quickSoundsEnabled === 'boolean' ? parsed.quickSoundsEnabled : true,
      quickSoundCooldownSec: sanitizeQuickSoundCooldownSec(parsed.quickSoundCooldownSec),
      qualityPreset,
      showTouchControls:
        typeof parsed.showTouchControls === 'boolean'
          ? parsed.showTouchControls
          : defaults.showTouchControls,
      cameraSensitivity:
        typeof parsed.cameraSensitivity === 'number'
          ? parsed.cameraSensitivity
          : defaults.cameraSensitivity,
      language: parsed.language === 'en' ? 'en' : 'ar',
      playerName:
        typeof parsed.playerName === 'string' && parsed.playerName.trim()
          ? parsed.playerName.trim().slice(0, 18)
          : defaults.playerName,
      appearance: sanitizeAppearance(parsed.appearance),
      selectedStageId: stageId,
      selectedDifficulty: sanitizeDifficulty(parsed.selectedDifficulty),
      selectedMode: sanitizeMode(parsed.selectedMode),
      selectedTargetPlayers: sanitizeTargetPlayerCount(stageId, parsed.selectedTargetPlayers),
    };
  } catch {
    return defaults;
  }
}

function loadBestTimesMap(): Record<string, number> {
  const map: Record<string, number> = {};
  try {
    const raw = localStorage.getItem(BEST_TIMES_MAP_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      for (const [k, v] of Object.entries(parsed)) {
        const num = Number(v);
        if (Number.isFinite(num) && num > 0) map[k] = num;
      }
    }
    if (Object.keys(map).length === 0) {
      const legacy = Number(localStorage.getItem(BEST_TIME_STORAGE_KEY));
      if (Number.isFinite(legacy) && legacy > 0) {
        map['hammers_hell_medium'] = legacy;
      }
    }
  } catch {
    // ignore
  }
  return map;
}

function formatTime(ms: number): string {
  const totalSec = Math.max(0, ms) / 1000;
  const mins = Math.floor(totalSec / 60);
  const secs = Math.floor(totalSec % 60);
  const hundredths = Math.floor((totalSec % 1) * 100);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(
    hundredths
  ).padStart(2, '0')}`;
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<QafzatGameEngine | null>(null);
  const netRef = useRef<MultiplayerClient | null>(null);
  const lanHostRef = useRef<LanHostController | null>(null);
  const lanIpRefreshTimerRef = useRef<number | null>(null);
  const countdownTimerRef = useRef<number | null>(null);
  const quickSoundPlayerRef = useRef<QuickSoundPlayer | null>(null);
  if (!quickSoundPlayerRef.current) {
    quickSoundPlayerRef.current = new QuickSoundPlayer();
  }
  const emoteToastTimerRef = useRef<number | null>(null);
  const soundToastTimerRef = useRef<number | null>(null);
  const emoteSeenIdsRef = useRef<Set<string>>(new Set());

  const [initialSettings] = useState<GameSettings>(() => loadSettings());
  const [profileStore, setProfileStore] = useState<ProfileStore>(() =>
    loadProfileStore(
      initialSettings.playerName,
      initialSettings.appearance,
      loadBestTimesMap()
    )
  );
  const activeProfile = getActiveProfile(profileStore);

  const [settings, setSettings] = useState<GameSettings>(() => ({
    ...initialSettings,
    playerName: activeProfile.name,
    appearance: sanitizeAppearance(activeProfile.appearance),
    selectedStageId: activeProfile.selectedStageId,
  }));
  const [lastReward, setLastReward] = useState<RaceRewardSummary | null>(null);
  const [screen, setScreen] = useState<GameScreen>('menu');
  const [mpMode, setMpMode] = useState<MultiplayerMode>('online');
  const [nativeLanAvailable, setNativeLanAvailable] = useState(() => isNativeLanHostAvailable());
  const [activeModal, setActiveModal] = useState<
    | 'multiplayer'
    | 'squid'
    | 'stages'
    | 'characters'
    | 'shop'
    | 'rewards'
    | 'profile'
    | 'settings'
    | 'create'
    | 'join'
    | null
  >(null);
  const [inviteCode, setInviteCode] = useState('');
  const [webglLost, setWebglLost] = useState(false);
  const [isTouchDevice] = useState(() => detectTouchDevice());
  const [isPortraitNow, setIsPortraitNow] = useState(() => isViewportPortrait());
  const [rotateDismissed, setRotateDismissed] = useState(false);
  const [failedReason, setFailedReason] = useState<'time_up' | 'out_of_lives' | null>(null);
  const [partyState, setPartyState] = useState<PartyMatchState | null>(null);
  const [sharedBalloonState, setSharedBalloonState] = useState<SharedBalloonMatchState | null>(null);
  const [squidState, setSquidState] = useState<SquidTournamentState | null>(null);
  const [emotesOpen, setEmotesOpen] = useState(false);
  const [soundsOpen, setSoundsOpen] = useState(false);
  const [emoteToast, setEmoteToast] = useState<EmoteEventPayload | null>(null);
  const [emoteCooldownUntilMs, setEmoteCooldownUntilMs] = useState(0);
  const [soundToast, setSoundToast] = useState<QuickSoundEventPayload | null>(null);
  const [soundCooldownUntilMs, setSoundCooldownUntilMs] = useState(0);
  const [mutedSoundPlayerIds, setMutedSoundPlayerIds] = useState<string[]>([]);

  const [hud, setHud] = useState<HudSnapshot>({
    elapsedMs: 0,
    timeRemainingMs: null,
    progress: 0,
    checkpointIndex: 0,
    totalCheckpoints: 2,
    dashCooldownRatio: 0,
    punchCooldownRatio: 0,
    punchAllowed: true,
    rank: 1,
    totalPlayers: 1,
    finishTimeMs: null,
    speedKmh: 0,
    stumbling: false,
    bannerText: null,
    bonusCollected: 0,
    bonusTotal: 3,
    livesRemaining: null,
    maxLives: null,
    failedReason: null,
    boosted: false,
    onIce: false,
  });

  const [countdownNum, setCountdownNum] = useState<number | null>(null);
  const [room, setRoom] = useState<RoomSnapshot | null>(null);
  const [selfPlayerId, setSelfPlayerId] = useState<string | null>(null);
  const [connectionState, setConnectionState] = useState<ConnectionState>('disconnected');
  const [rankings, setRankings] = useState<RoomRankingEntry[]>([]);
  const [teamResults, setTeamResults] = useState<TeamResultEntry[]>([]);
  const [joinError, setJoinError] = useState<string | null>(null);

  const screenRef = useRef<GameScreen>('menu');
  screenRef.current = screen;

  const roomRef = useRef<RoomSnapshot | null>(null);
  roomRef.current = room;

  const settingsRef = useRef<GameSettings>(settings);
  settingsRef.current = settings;

  const hudRef = useRef<HudSnapshot>(hud);
  hudRef.current = hud;

  const profileStoreRef = useRef<ProfileStore>(profileStore);
  profileStoreRef.current = profileStore;

  const rewardRecordedRef = useRef<boolean>(false);
  const squidAwardedRef = useRef<string | null>(null);
  const squidStageRef = useRef<StageId | null>(null);

  const bestTimesMap = activeProfile.bestTimes;

  const commitProfileStore = (updater: (prev: ProfileStore) => ProfileStore) => {
    setProfileStore((prev) => {
      const next = updater(prev);
      saveProfileStore(next);
      return next;
    });
  };

  const recordRaceReward = (finished: boolean, finishMs?: number) => {
    if (rewardRecordedRef.current) return;
    rewardRecordedRef.current = true;
    const currentRoom = roomRef.current;
    const stageId = currentRoom?.stageId ?? settingsRef.current.selectedStageId;
    const difficulty = currentRoom?.difficulty ?? settingsRef.current.selectedDifficulty;
    const won = finished && (!currentRoom || hudRef.current.rank === 1);
    const starsCollected = hudRef.current.bonusCollected;

    let computedSummary: RaceRewardSummary | null = null;
    setProfileStore((prev) => {
      const current = getActiveProfile(prev);
      const { profile: updated, summary } = applyRaceResultToProfile(current, {
        finished,
        won,
        starsCollected,
        difficulty,
        stageId,
        finishMs,
      });
      computedSummary = summary;
      const nextStore: ProfileStore = {
        ...prev,
        profiles: prev.profiles.map((p) => (p.id === updated.id ? updated : p)),
      };
      saveProfileStore(nextStore);
      if (summary.isNewBest) {
        try {
          localStorage.setItem(BEST_TIMES_MAP_KEY, JSON.stringify(updated.bestTimes));
        } catch {
          // ignore
        }
      }
      return nextStore;
    });
    if (computedSummary) setLastReward(computedSummary);
  };

  const awardSquidPrizeIfWinner = (sq: SquidTournamentState | null) => {
    if (!sq || sq.phase !== 'champion' || !sq.winnerPlayerId) return;
    if (squidAwardedRef.current === sq.tournamentId) return;
    const myId = netRef.current?.getPlayerId() ?? 'solo_hero';
    if (sq.winnerPlayerId !== myId) return;
    squidAwardedRef.current = sq.tournamentId;
    commitProfileStore((prev) => {
      const current = getActiveProfile(prev);
      const updated: PlayerProfile = {
        ...current,
        coins: current.coins + sq.prizeCoins,
        xp: current.xp + SQUID_PRIZE_XP_BASE,
        wins: current.wins + 1,
        races: current.races + 1,
      };
      return {
        ...prev,
        profiles: prev.profiles.map((p) => (p.id === updated.id ? updated : p)),
      };
    });
  };

  const clearCountdownTimer = () => {
    if (countdownTimerRef.current !== null) {
      window.clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
  };

  const stopLanHost = () => {
    if (lanIpRefreshTimerRef.current !== null) {
      window.clearTimeout(lanIpRefreshTimerRef.current);
      lanIpRefreshTimerRef.current = null;
    }
    if (lanHostRef.current) {
      lanHostRef.current.stop();
      lanHostRef.current = null;
    }
  };

  const refreshNativeLanAvailability = () => {
    const available = isNativeLanHostAvailable();
    setNativeLanAvailable(available);
    return available;
  };

  const handleRefreshLanIp = () => {
    lanHostRef.current?.refreshIp();
  };

  useEffect(() => {
    const handleFocus = () => {
      setNativeLanAvailable(isNativeLanHostAvailable());
    };
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleFocus);
    return () => {
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleFocus);
    };
  }, []);

  useEffect(() => {
    if (activeModal === 'multiplayer' || activeModal === 'create') {
      setNativeLanAvailable(isNativeLanHostAvailable());
    }
  }, [activeModal]);

  const runCountdown = (endsAtMs: number, getNowMs: () => number, onGo: () => void) => {
    clearCountdownTimer();
    let lastTick = -1;
    const updateTick = () => {
      const rem = endsAtMs - getNowMs();
      const num = Math.ceil(rem / 1000);
      if (num > 0) {
        setCountdownNum(num);
        if (num !== lastTick) {
          lastTick = num;
          engineRef.current?.audio.countdownTick(false);
        }
      } else {
        clearCountdownTimer();
        setCountdownNum(0);
        engineRef.current?.audio.countdownTick(true);
        onGo();
        window.setTimeout(() => setCountdownNum(null), 550);
      }
    };
    updateTick();
    countdownTimerRef.current = window.setInterval(updateTick, 100);
  };

  // Detect invite room code from URL query (?room=ABCDE)
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const code = params.get('room');
      if (code && /^[A-Za-z0-9]{3,6}$/.test(code.trim())) {
        setInviteCode(code.trim().toUpperCase());
        setActiveModal('join');
      }
    } catch {
      // ignore
    }
  }, []);

  // Keep landscape enforced across reloads and track device orientation changes
  useEffect(() => {
    void enforceLandscapeOrientation(false);
    const updateOrientation = () => {
      const portrait = isViewportPortrait();
      setIsPortraitNow(portrait);
      if (!portrait) {
        setRotateDismissed(false);
      }
    };
    window.addEventListener('resize', updateOrientation);
    window.addEventListener('orientationchange', updateOrientation);
    return () => {
      window.removeEventListener('resize', updateOrientation);
      window.removeEventListener('orientationchange', updateOrientation);
    };
  }, []);

  // Mount Three.js engine & WebSocket multiplayer client ONCE
  useEffect(() => {
    if (!mountRef.current) return;

    const handleRoomUpdate = (nextRoom: RoomSnapshot) => {
      setRoom(nextRoom);
      setJoinError(null);
      setActiveModal((prev) => (prev === 'join' || prev === 'create' ? null : prev));
      setRankings(nextRoom.rankings);
      setTeamResults(nextRoom.teamResults ?? []);
      setFailedReason(null);
      engineRef.current?.setMultiplayerMode(true);
      engineRef.current?.setMirrorStates(nextRoom.mirrorStates);
      engineRef.current?.syncRemotePlayers(nextRoom.players, net.getPlayerId());
      if (nextRoom.squidState) {
        setSquidState(nextRoom.squidState);
        engineRef.current?.setSquidState(nextRoom.squidState);
        awardSquidPrizeIfWinner(nextRoom.squidState);
      } else if (nextRoom.phase === 'lobby') {
        setSquidState(null);
        engineRef.current?.setSquidState(null);
        squidStageRef.current = null;
      }
      if (nextRoom.sharedBalloonState) {
        setSharedBalloonState(nextRoom.sharedBalloonState);
        engineRef.current?.setSharedBalloonState(nextRoom.sharedBalloonState);
      } else if (nextRoom.phase === 'lobby') {
        setSharedBalloonState(null);
        engineRef.current?.setSharedBalloonState(null);
      }

      if (nextRoom.phase === 'lobby') {
        clearCountdownTimer();
        setCountdownNum(null);
        engineRef.current?.setSyncRaceStart(null);
        engineRef.current?.loadStage(nextRoom.stageId, nextRoom.difficulty, nextRoom.mode);
        setScreen('lobby');
        engineRef.current?.setScreen('lobby');
      } else if (nextRoom.phase === 'playing' && screenRef.current === 'lobby') {
        squidStageRef.current = nextRoom.stageId;
        engineRef.current?.loadStage(nextRoom.stageId, nextRoom.difficulty, nextRoom.mode);
        engineRef.current?.setSyncRaceStart(nextRoom.raceStartedAt);
        setScreen('playing');
        engineRef.current?.setScreen('playing');
      } else if (
        nextRoom.phase === 'playing' &&
        isSquidStageId(nextRoom.stageId) &&
        squidStageRef.current !== nextRoom.stageId
      ) {
        squidStageRef.current = nextRoom.stageId;
        engineRef.current?.loadStage(nextRoom.stageId, nextRoom.difficulty, nextRoom.mode);
        engineRef.current?.setScreen('playing');
      }
    };

    const net = new MultiplayerClient({
      onWelcome: (id) => {
        setSelfPlayerId(id);
      },
      onSessionResumed: (id, resumedRoom) => {
        setSelfPlayerId(id);
        if (resumedRoom) {
          handleRoomUpdate(resumedRoom);
        }
      },
      onConnectionState: (st) => {
        setConnectionState(st);
      },
      onRoomState: handleRoomUpdate,
      onRoomError: (messageAr) => {
        setJoinError(messageAr);
      },
      onRoomLeft: () => {
        stopLanHost();
        if (netRef.current?.getMode() === 'lan') {
          netRef.current.setOnlineMode();
        }
        setRoom(null);
        setRankings([]);
        setTeamResults([]);
        setFailedReason(null);
        setSquidState(null);
        squidStageRef.current = null;
        setSharedBalloonState(null);
        engineRef.current?.setSharedBalloonState(null);
        engineRef.current?.setMultiplayerMode(false);
        engineRef.current?.setMirrorStates(undefined);
        engineRef.current?.clearSoloSquidTournament();
        engineRef.current?.setSyncRaceStart(null);
        engineRef.current?.clearRemotePlayers();
        engineRef.current?.loadStage(
          settingsRef.current.selectedStageId,
          settingsRef.current.selectedDifficulty,
          settingsRef.current.selectedMode
        );
        setScreen('menu');
        engineRef.current?.setScreen('menu');
      },
      onPlayerUpdated: (_id, msg) => {
        engineRef.current?.updateRemotePlayer(msg.player);
      },
      onPlayerLeft: (id) => {
        engineRef.current?.removeRemotePlayer(id);
      },
      onMirrorState: (mirrorStates) => {
        engineRef.current?.setMirrorStates(mirrorStates);
      },
      onBalloonPuff: (_playerId, dirX, dirZ, power) => {
        engineRef.current?.applyRemoteBalloonPuff(dirX, dirZ, power);
      },
      onMansionKey: (_playerId, _keyId, collectedKeys) => {
        engineRef.current?.applyRemoteMansionKeys(collectedKeys);
      },
      onCountdown: (stageId, difficulty, mode, countdownEndsAt, raceStartedAt) => {
        rewardRecordedRef.current = false;
        setLastReward(null);
        setFailedReason(null);
        const def = getStageDef(stageId);
        const myId = net.getPlayerId();
        const me = roomRef.current?.players.find((p) => p.id === myId);
        engineRef.current?.loadStage(stageId, difficulty, mode);
        engineRef.current?.setSyncRaceStart(raceStartedAt);
        engineRef.current?.resetRace(me?.x ?? 0, me?.z ?? def.startZ);
        setScreen('countdown');
        engineRef.current?.setScreen('countdown');
        runCountdown(
          countdownEndsAt,
          () => net.getServerTimeMs(),
          () => {
            setScreen('playing');
            engineRef.current?.setScreen('playing');
          }
        );
      },
      onRaceStart: (raceStartedAt) => {
        engineRef.current?.setSyncRaceStart(raceStartedAt);
        if (screenRef.current === 'countdown') {
          setScreen('playing');
          engineRef.current?.setScreen('playing');
        }
      },
      onPartyState: (nextPartyState) => {
        setPartyState(nextPartyState);
        engineRef.current?.setPartyState(nextPartyState);
      },
      onSharedBalloonState: (nextBalloonState) => {
        setSharedBalloonState(nextBalloonState);
        engineRef.current?.setSharedBalloonState(nextBalloonState);
      },
      onSquidState: (nextSquidState) => {
        setSquidState(nextSquidState);
        engineRef.current?.setSquidState(nextSquidState);
        awardSquidPrizeIfWinner(nextSquidState);
        if (
          nextSquidState.active &&
          isSquidStageId(nextSquidState.stageId) &&
          squidStageRef.current !== nextSquidState.stageId
        ) {
          squidStageRef.current = nextSquidState.stageId;
          engineRef.current?.loadStage(
            nextSquidState.stageId,
            roomRef.current?.difficulty ?? settingsRef.current.selectedDifficulty,
            roomRef.current?.mode ?? settingsRef.current.selectedMode
          );
          if (screenRef.current !== 'playing') {
            setScreen('playing');
            engineRef.current?.setScreen('playing');
          }
        }
      },
      onPlayerPunch: (playerId, x, y, z, dirX, dirZ) => {
        engineRef.current?.applyRemotePunch(playerId, x, y, z, dirX, dirZ);
      },
      onEmote: (payload) => {
        // Dedupe strictly visual emote events (ZERO audio)
        const seen = emoteSeenIdsRef.current;
        if (seen.has(payload.eventId)) return;
        seen.add(payload.eventId);
        if (seen.size > 120) {
          const first = seen.values().next().value;
          if (first) seen.delete(first);
        }
        engineRef.current?.applyRemoteEmote(payload.playerId, payload.emoteId);
        setEmoteToast(payload);
        if (emoteToastTimerRef.current !== null) {
          window.clearTimeout(emoteToastTimerRef.current);
        }
        emoteToastTimerRef.current = window.setTimeout(() => {
          setEmoteToast((prev) => (prev?.eventId === payload.eventId ? null : prev));
        }, 2800);
      },
      onQuickSound: (payload) => {
        const sp = quickSoundPlayerRef.current;
        if (!sp) return;
        const result = sp.play(payload.soundId, {
          eventId: payload.eventId,
          playerId: payload.playerId,
        });
        // Never show a fake toast for unassigned, muted, disabled, or duplicate sounds
        if (result !== 'played') return;
        setSoundToast(payload);
        if (soundToastTimerRef.current !== null) {
          window.clearTimeout(soundToastTimerRef.current);
        }
        soundToastTimerRef.current = window.setTimeout(() => {
          setSoundToast((prev) => (prev?.eventId === payload.eventId ? null : prev));
        }, 3000);
      },
      onRankings: (nextRankings, nextTeamResults) => {
        setRankings(nextRankings);
        if (nextTeamResults) setTeamResults(nextTeamResults);
      },
    });
    netRef.current = net;

    const engine = new QafzatGameEngine(mountRef.current, settings.appearance, {
      getServerTimeMs: () => netRef.current?.getServerTimeMs() ?? Date.now(),
      onHudUpdate: (snapshot) => {
        setHud(snapshot);
      },
      onFinish: (finishMs) => {
        setFailedReason(null);
        if (roomRef.current) {
          net.sendFinish(finishMs);
        }
        recordRaceReward(true, finishMs);
        setScreen('finished');
        engineRef.current?.setScreen('finished');
      },
      onFail: (reason) => {
        setFailedReason(reason);
        recordRaceReward(false);
        setScreen('finished');
        engineRef.current?.setScreen('finished');
      },
      onNetworkSendState: (state) => {
        netRef.current?.sendPlayerState(state);
      },
      onWebGLContextLost: () => {
        setWebglLost(true);
      },
      onBalloonPuff: (dirX, dirZ, power) => {
        netRef.current?.sendBalloonPuff(dirX, dirZ, power);
      },
      onMansionKey: (keyId) => {
        netRef.current?.sendMansionKey(keyId);
      },
      onPartyAction: (payload) => {
        netRef.current?.sendPartyAction(payload);
      },
      onPartyStateUpdate: (nextState) => {
        setPartyState(nextState);
      },
      onSquidAction: (payload) => {
        netRef.current?.sendSquidAction(payload);
      },
      onSquidStateUpdate: (nextState) => {
        setSquidState(nextState);
        awardSquidPrizeIfWinner(nextState);
      },
      onSharedBalloonAction: (payload) => {
        netRef.current?.sendSharedBalloonAction(payload);
      },
      onSharedBalloonStateUpdate: (nextState) => {
        setSharedBalloonState(nextState);
      },
      onPunch: (dirX, dirZ) => {
        netRef.current?.sendPunch(dirX, dirZ);
      },
    });
    engine.audio.setMuted(settings.muted);
    engine.audio.setMusicMuted(settings.musicMuted);
    engine.setQualityPreset(settings.qualityPreset);
    engine.setCameraSensitivity(settings.cameraSensitivity);
    engine.loadStage(
      settings.selectedStageId,
      settings.selectedDifficulty,
      settings.selectedMode
    );
    engineRef.current = engine;

    return () => {
      clearCountdownTimer();
      stopLanHost();
      net.dispose();
      engine.dispose();
      engineRef.current = null;
      netRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist & live-sync settings and hero customization
  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // ignore
    }
    engineRef.current?.audio.setMuted(settings.muted);
    engineRef.current?.audio.setMusicMuted(settings.musicMuted);
    quickSoundPlayerRef.current?.setEnabled(
      settings.quickSoundsEnabled !== false && !settings.muted
    );
    engineRef.current?.setQualityPreset(settings.qualityPreset);
    engineRef.current?.setAppearance(settings.appearance);
    engineRef.current?.setCameraSensitivity(settings.cameraSensitivity);
    const lang = settings.language === 'en' ? 'en' : 'ar';
    engineRef.current?.setMenuHeroSide(lang === 'en' ? 'right' : 'left');
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'en' ? 'ltr' : 'rtl';
    if (roomRef.current) {
      netRef.current?.updateProfile(settings.playerName, settings.appearance);
    }
  }, [settings]);

  useEffect(() => {
    quickSoundPlayerRef.current?.setMutedPlayers(mutedSoundPlayerIds);
  }, [mutedSoundPlayerIds]);

  useEffect(() => {
    return () => {
      if (emoteToastTimerRef.current !== null) {
        window.clearTimeout(emoteToastTimerRef.current);
      }
      if (soundToastTimerRef.current !== null) {
        window.clearTimeout(soundToastTimerRef.current);
      }
      quickSoundPlayerRef.current?.stopAll();
    };
  }, []);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (activeModal) {
          setActiveModal(null);
          return;
        }
        if (screenRef.current === 'playing') {
          setScreen('paused');
          engineRef.current?.setScreen('paused');
        } else if (screenRef.current === 'paused') {
          setScreen('playing');
          engineRef.current?.setScreen('playing');
        }
      } else if (e.code === 'Enter' && screenRef.current === 'menu' && !activeModal) {
        startSoloPlay();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeModal]);

  const updateSettings = (next: Partial<GameSettings>) => {
    setSettings((prev) => ({ ...prev, ...next }));
  };

  const handleToggleMuteSoundPlayer = (playerId: string) => {
    setMutedSoundPlayerIds((prev) => {
      const exists = prev.includes(playerId);
      const next = exists ? prev.filter((id) => id !== playerId) : [...prev, playerId];
      quickSoundPlayerRef.current?.setMutedPlayers(next);
      return next;
    });
    setSoundToast((prev) => (prev?.playerId === playerId ? null : prev));
  };

  // System 1: EMOTES (visual animations & 3D FX ONLY — ZERO audio!)
  const handleSendEmote = (emoteId: EmoteId) => {
    const now = Date.now();
    if (now < emoteCooldownUntilMs) return;
    setEmoteCooldownUntilMs(now + EMOTE_COOLDOWN_MS);
    const senderId = selfPlayerId ?? 'local';
    const eventId = createEmoteEventId(senderId);

    // Immediate visual responsiveness on local hero (zero audio)
    engineRef.current?.triggerEmote(emoteId);

    if (roomRef.current && netRef.current?.isConnected()) {
      emoteSeenIdsRef.current.add(eventId);
      netRef.current.sendEmote(emoteId, eventId);
    }

    const localPayload: EmoteEventPayload = {
      eventId,
      playerId: senderId,
      playerName: activeProfile.name,
      emoteId,
      sentAtMs: now,
    };
    setEmoteToast(localPayload);
    if (emoteToastTimerRef.current !== null) {
      window.clearTimeout(emoteToastTimerRef.current);
    }
    emoteToastTimerRef.current = window.setTimeout(() => {
      setEmoteToast((prev) => (prev?.eventId === eventId ? null : prev));
    }, 2800);
  };

  // System 2: QUICK SOUNDS (independent audio slots صوت 1..9 — unassigned slots do nothing!)
  const handleSendQuickSound = (soundId: QuickSoundId) => {
    const def = getQuickSoundDef(soundId);
    if (!def.audioUrl) return;
    const now = Date.now();
    if (now < soundCooldownUntilMs) return;
    if (settingsRef.current.quickSoundsEnabled === false) return;
    const cooldownSec = sanitizeQuickSoundCooldownSec(settingsRef.current.quickSoundCooldownSec);
    setSoundCooldownUntilMs(now + Math.round(cooldownSec * 1000));
    const senderId = selfPlayerId ?? 'local';
    const eventId = createQuickSoundEventId(senderId);

    if (roomRef.current && netRef.current?.isConnected()) {
      netRef.current.sendQuickSound(soundId, eventId);
      return;
    }

    const localPayload: QuickSoundEventPayload = {
      eventId,
      playerId: senderId,
      playerName: activeProfile.name,
      soundId,
      sentAtMs: now,
    };
    const result = quickSoundPlayerRef.current?.play(soundId, {
      eventId,
      playerId: senderId,
    });
    if (result !== 'played') return;
    setSoundToast(localPayload);
    if (soundToastTimerRef.current !== null) {
      window.clearTimeout(soundToastTimerRef.current);
    }
    soundToastTimerRef.current = window.setTimeout(() => {
      setSoundToast((prev) => (prev?.eventId === eventId ? null : prev));
    }, 3000);
  };

  const handleBuyShopItem = (
    category: ShopCategory,
    itemId: string
  ): { ok: boolean; error?: string } => {
    const current = getActiveProfile(profileStoreRef.current);
    const result = buyShopItem(current, category, itemId);
    if (!result.ok) {
      return { ok: false, error: result.error };
    }
    engineRef.current?.audio.click();
    commitProfileStore((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) => (p.id === result.profile.id ? result.profile : p)),
    }));
    updateSettings({ appearance: result.profile.appearance });
    return { ok: true };
  };

  const handleClaimDailyReward = () => {
    const current = getActiveProfile(profileStoreRef.current);
    const res = claimDailyReward(current);
    if (!res.ok) return;
    engineRef.current?.audio.checkpoint();
    commitProfileStore((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) => (p.id === res.profile.id ? res.profile : p)),
    }));
  };

  const handleClaimMilestone = (milestoneId: string) => {
    const current = getActiveProfile(profileStoreRef.current);
    const res = claimMilestoneReward(current, milestoneId);
    if (!res.ok) return;
    engineRef.current?.audio.checkpoint();
    commitProfileStore((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) => (p.id === res.profile.id ? res.profile : p)),
    }));
  };

  const handleSaveCharacter = (candidateAppearance: GameSettings['appearance'], playerName: string) => {
    const cleanName = playerName.trim().slice(0, 18) || 'بطل السباق';
    const current = getActiveProfile(profileStoreRef.current);
    const safeAppearance = applyAppearanceWithOwnership(current, candidateAppearance);
    commitProfileStore((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) =>
        p.id === current.id ? { ...p, name: cleanName, appearance: safeAppearance } : p
      ),
    }));
    updateSettings({ playerName: cleanName, appearance: safeAppearance });
  };

  const handleSwitchProfile = (profileId: string) => {
    const target = profileStoreRef.current.profiles.find((p) => p.id === profileId);
    if (!target) return;
    engineRef.current?.audio.click();
    commitProfileStore((prev) => ({ ...prev, activeProfileId: profileId }));
    updateSettings({
      playerName: target.name,
      appearance: sanitizeAppearance(target.appearance),
      selectedStageId: target.selectedStageId,
    });
    if (!roomRef.current) {
      engineRef.current?.loadStage(
        target.selectedStageId,
        settingsRef.current.selectedDifficulty,
        settingsRef.current.selectedMode
      );
    }
  };

  const handleCreateProfile = (name: string) => {
    engineRef.current?.audio.click();
    const fresh = createDefaultProfile(name);
    commitProfileStore((prev) => ({
      activeProfileId: fresh.id,
      profiles: [...prev.profiles, fresh],
    }));
    updateSettings({
      playerName: fresh.name,
      appearance: sanitizeAppearance(fresh.appearance),
      selectedStageId: fresh.selectedStageId,
    });
  };

  const handleRenameProfile = (profileId: string, newName: string) => {
    const clean = newName.trim().slice(0, 18);
    if (!clean) return;
    commitProfileStore((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) => (p.id === profileId ? { ...p, name: clean } : p)),
    }));
    if (profileId === profileStoreRef.current.activeProfileId) {
      updateSettings({ playerName: clean });
    }
  };

  const handleDeleteProfile = (profileId: string) => {
    const prev = profileStoreRef.current;
    if (prev.profiles.length <= 1) return;
    const remaining = prev.profiles.filter((p) => p.id !== profileId);
    const nextActive =
      prev.activeProfileId === profileId
        ? remaining[0]
        : remaining.find((p) => p.id === prev.activeProfileId) ?? remaining[0];
    commitProfileStore(() => ({ activeProfileId: nextActive.id, profiles: remaining }));
    updateSettings({
      playerName: nextActive.name,
      appearance: sanitizeAppearance(nextActive.appearance),
      selectedStageId: nextActive.selectedStageId,
    });
  };

  const requestLandscapeLock = () => {
    void enforceLandscapeOrientation(isTouchDevice);
  };

  const startSoloPlay = (
    overrideStageId?: StageId,
    overrideDifficulty?: DifficultyId,
    overrideMode?: ChallengeMode
  ) => {
    requestLandscapeLock();
    engineRef.current?.audio.click();
    engineRef.current?.audio.unlock();
    const sId = overrideStageId ?? settingsRef.current.selectedStageId;
    const diff = overrideDifficulty ?? settingsRef.current.selectedDifficulty;
    const md = overrideMode ?? settingsRef.current.selectedMode;
    // Team challenges REQUIRE real multiplayer friends — open Multiplayer mode selector!
    if (getStageDef(sId).teamMode) {
      setJoinError(null);
      setActiveModal('multiplayer');
      return;
    }
    if (isSquidStageId(sId)) {
      setActiveModal('squid');
      return;
    }
    if (overrideStageId || overrideDifficulty || overrideMode) {
      updateSettings({ selectedStageId: sId, selectedDifficulty: diff, selectedMode: md });
    }
    if (roomRef.current) {
      netRef.current?.leaveRoom();
      setRoom(null);
    }
    stopLanHost();
    rewardRecordedRef.current = false;
    setLastReward(null);
    setFailedReason(null);
    setTeamResults([]);
    engineRef.current?.setMultiplayerMode(false);
    engineRef.current?.setMirrorStates(undefined);
    engineRef.current?.setSyncRaceStart(null);
    engineRef.current?.clearRemotePlayers();
    engineRef.current?.loadStage(sId, diff, md);
    setRankings([]);
    setScreen('playing');
    engineRef.current?.setScreen('playing');
  };

  const handleRestartOrRematch = () => {
    engineRef.current?.audio.click();
    rewardRecordedRef.current = false;
    setLastReward(null);
    setFailedReason(null);
    if (roomRef.current) {
      netRef.current?.resetRoom();
      return;
    }
    engineRef.current?.loadStage(
      settingsRef.current.selectedStageId,
      settingsRef.current.selectedDifficulty,
      settingsRef.current.selectedMode
    );
    setScreen('playing');
    engineRef.current?.setScreen('playing');
  };

  const handleNextStage = () => {
    engineRef.current?.audio.click();
    const currentId = roomRef.current?.stageId ?? settingsRef.current.selectedStageId;
    const nextId = getNextStageId(currentId);
    if (!nextId) return;
    if (roomRef.current && selfPlayerId && roomRef.current.hostId === selfPlayerId) {
      netRef.current?.configureRoom(
        nextId,
        roomRef.current.difficulty,
        roomRef.current.mode,
        sanitizeTargetPlayerCount(nextId, settingsRef.current.selectedTargetPlayers)
      );
      netRef.current?.resetRoom();
      return;
    }
    startSoloPlay(nextId, settingsRef.current.selectedDifficulty, settingsRef.current.selectedMode);
  };

  const handleSelectStage = (
    stageId: StageId,
    difficulty: DifficultyId,
    mode: ChallengeMode,
    targetPlayerCount: number
  ) => {
    engineRef.current?.audio.click();
    const cleanCount = sanitizeTargetPlayerCount(stageId, targetPlayerCount);
    commitProfileStore((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) =>
        p.id === prev.activeProfileId ? { ...p, selectedStageId: stageId } : p
      ),
    }));
    updateSettings({
      selectedStageId: stageId,
      selectedDifficulty: difficulty,
      selectedMode: mode,
      selectedTargetPlayers: cleanCount,
    });
    if (roomRef.current && selfPlayerId && roomRef.current.hostId === selfPlayerId) {
      netRef.current?.configureRoom(stageId, difficulty, mode, cleanCount);
    } else if (!roomRef.current) {
      engineRef.current?.setSyncRaceStart(null);
      engineRef.current?.loadStage(stageId, difficulty, mode);
    }
    setActiveModal(null);
  };

  const handleReturnMenu = () => {
    engineRef.current?.audio.click();
    clearCountdownTimer();
    setCountdownNum(null);
    setFailedReason(null);
    if (roomRef.current) {
      netRef.current?.leaveRoom();
      setRoom(null);
    }
    stopLanHost();
    if (netRef.current?.getMode() === 'lan') {
      netRef.current.setOnlineMode();
    }
    setRankings([]);
    setTeamResults([]);
    setSquidState(null);
    squidStageRef.current = null;
    engineRef.current?.setMultiplayerMode(false);
    engineRef.current?.setMirrorStates(undefined);
    engineRef.current?.clearSoloSquidTournament();
    engineRef.current?.setSyncRaceStart(null);
    engineRef.current?.clearRemotePlayers();
    engineRef.current?.loadStage(
      settingsRef.current.selectedStageId,
      settingsRef.current.selectedDifficulty,
      settingsRef.current.selectedMode
    );
    setScreen('menu');
    engineRef.current?.setScreen('menu');
  };

  const handleStartSoloSquid = (startAtRound = 0, singleRound = false) => {
    requestLandscapeLock();
    engineRef.current?.audio.click();
    engineRef.current?.audio.unlock();
    if (roomRef.current) {
      netRef.current?.leaveRoom();
      setRoom(null);
    }
    stopLanHost();
    setActiveModal(null);
    squidAwardedRef.current = null;
    squidStageRef.current = null;
    setRankings([]);
    setTeamResults([]);
    setFailedReason(null);
    engineRef.current?.setMultiplayerMode(false);
    engineRef.current?.clearRemotePlayers();
    engineRef.current?.startSoloSquidTournament(startAtRound, singleRound);
    setScreen('playing');
  };

  const handleOpenSquidRoomCreate = (mode: MultiplayerMode, stageId: StageId = 'squid_dorm') => {
    engineRef.current?.audio.click();
    if (mode === 'lan') {
      refreshNativeLanAvailability();
    }
    updateSettings({ selectedStageId: stageId });
    setMpMode(mode);
    setJoinError(null);
    setActiveModal('create');
  };

  const handleCreateRoom = (roomName: string) => {
    engineRef.current?.audio.click();
    setJoinError(null);
    if (mpMode === 'lan') {
      stopLanHost();
      refreshNativeLanAvailability();
      const host = new LanHostController(LAN_DEFAULT_PORT);
      const started = host.start();
      if (!started.ok) {
        host.stop();
        setJoinError(started.errorAr ?? 'تعذّر تشغيل خادم Hotspot المحلي.');
        return;
      }
      lanHostRef.current = host;
      netRef.current?.attachLanHost(host);
      netRef.current?.createRoom(
        roomName,
        settings.playerName,
        settings.appearance,
        settings.selectedStageId,
        settings.selectedDifficulty,
        settings.selectedMode,
        sanitizeTargetPlayerCount(settings.selectedStageId, settings.selectedTargetPlayers)
      );
      lanIpRefreshTimerRef.current = window.setTimeout(() => {
        lanIpRefreshTimerRef.current = null;
        lanHostRef.current?.refreshIp();
      }, 1200);
      return;
    }

    stopLanHost();
    netRef.current?.setOnlineMode();
    netRef.current?.createRoom(
      roomName,
      settings.playerName,
      settings.appearance,
      settings.selectedStageId,
      settings.selectedDifficulty,
      settings.selectedMode,
      sanitizeTargetPlayerCount(settings.selectedStageId, settings.selectedTargetPlayers)
    );
  };

  const handleJoinRoom = (code: string, hostWsUrl?: string) => {
    engineRef.current?.audio.click();
    setJoinError(null);
    stopLanHost();
    if (mpMode === 'lan' && hostWsUrl) {
      netRef.current?.setLanClientMode(hostWsUrl);
      netRef.current?.joinRoom(code, settings.playerName, settings.appearance);
      return;
    }
    netRef.current?.setOnlineMode();
    netRef.current?.joinRoom(code, settings.playerName, settings.appearance);
  };

  const handleCopyCode = () => {
    if (!room) return;
    navigator.clipboard?.writeText(room.code).catch(() => {});
  };

  const handleShareInvite = async (): Promise<boolean> => {
    if (!room) return false;
    const isLanRoom = Boolean(room.isLan);
    const lanAddr = `${room.lanHostIp || '192.168.43.1'}:${room.lanPort || LAN_DEFAULT_PORT}`;
    const url = isLanRoom
      ? ''
      : `${window.location.origin}${window.location.pathname}?room=${room.code}`;
    const text = isLanRoom
      ? `انضم إليّ محلياً بدون إنترنت (Hotspot) في قفزة الأبطال!\nعنوان IP: ${lanAddr}\nرمز الغرفة: ${room.code}`
      : `انضم إليّ في سباق قفزة الأبطال! رمز الغرفة: ${room.code}`;
    try {
      if (navigator.share) {
        await navigator.share(
          isLanRoom
            ? { title: 'قفزة الأبطال – Hotspot LAN', text }
            : { title: 'قفزة الأبطال – Qafzat AlAbtal', text, url }
        );
        return true;
      }
    } catch {
      // Fall back to clipboard
    }
    try {
      await navigator.clipboard.writeText(isLanRoom ? text : `${text}\n${url}`);
      return true;
    } catch {
      return false;
    }
  };

  const isHost = Boolean(room && selfPlayerId && room.hostId === selfPlayerId);
  const currentColor = getColorPreset(settings.appearance.colorId);
  const activeLevelInfo = getLevelInfo(activeProfile.xp);
  const activeStageId: StageId = room?.stageId ?? settings.selectedStageId;
  const activeDifficulty: DifficultyId = room?.difficulty ?? settings.selectedDifficulty;
  const activeMode: ChallengeMode = room?.mode ?? settings.selectedMode;
  const activeStageDef = getStageDef(activeStageId);
  const activeDifficultyDef = getDifficultyConfig(activeDifficulty);
  const activeModeDef = getChallengeModeConfig(activeMode);
  const nextStageId = getNextStageId(activeStageId);
  const activeBestKey = `${activeStageId}_${activeDifficulty}`;
  const activeBestTimeMs = bestTimesMap[activeBestKey] ?? null;
  const effectiveFailedReason = failedReason ?? hud.failedReason;
  const isTimedStage = activeMode === 'time_trial' || Boolean(activeStageDef.alwaysTimed);
  const isTimeLow = isTimedStage && hud.timeRemainingMs !== null && hud.timeRemainingMs < 15000;

  return (
    <div className="w-full h-full flex items-center justify-center bg-[#060b1d]">
      <div className="landscape-stage">
        {/* Isolated WebGL Canvas Container */}
        <div ref={mountRef} className="absolute inset-0 z-0" />

        {webglLost && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#0b1633] p-6 text-center text-white">
            <div className="max-w-sm">
              <h2 className="font-display text-2xl font-bold mb-2">
                تعذر تشغيل الرسومات ثلاثية الأبعاد
              </h2>
              <p className="text-sm text-slate-300 mb-4">يرجى تحديث الصفحة لإعادة تشغيل المحرك.</p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="btn-arena px-6 py-2.5 rounded-2xl bg-[#ea580c] text-white font-bold border-2 border-[#0b1633]"
              >
                إعادة التحميل
              </button>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* TITLE SCREEN (MAIN MENU - LANDSCAPE 16:9)                         */}
        {/* ================================================================ */}
        {screen === 'menu' && (() => {
          const lang = settings.language === 'en' ? 'en' : 'ar';
          const isEn = lang === 'en';
          const ui = getUiText(lang);
          const claimableRewards = getClaimableRewardCount(activeProfile);
          return (
            <div
              dir={isEn ? 'ltr' : 'rtl'}
              className="absolute inset-0 z-10 pointer-events-none flex flex-col justify-between pt-[max(0.45rem,env(safe-area-inset-top))] pb-[max(0.45rem,env(safe-area-inset-bottom))] pl-[max(0.65rem,env(safe-area-inset-left))] pr-[max(0.65rem,env(safe-area-inset-right))]"
            >
              {/* Directional soft scrim strictly behind the menu side panel for crisp contrast without hiding the 3D hero */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-y-0 w-[56%] max-w-[440px] ${
                  isEn
                    ? 'left-0 bg-gradient-to-r from-[#060d20]/82 via-[#060d20]/48 to-transparent'
                    : 'right-0 bg-gradient-to-l from-[#060d20]/82 via-[#060d20]/48 to-transparent'
                }`}
              />

              {/* Subtle tap-to-dance zone over the open 3D hero side */}
              <button
                type="button"
                aria-label={ui.tapHeroHint}
                onClick={() => engineRef.current?.triggerMenuDance()}
                className={`pointer-events-auto absolute top-12 bottom-10 w-[48%] ${
                  isEn ? 'right-3' : 'left-3'
                } cursor-pointer bg-transparent focus:outline-none`}
              />

              {/* Top Utility Bar */}
              <div className="relative z-20 w-full flex items-center justify-between gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    engineRef.current?.audio.click();
                    setActiveModal('profile');
                  }}
                  className="pointer-events-auto btn-arena hud-arena flex items-center gap-2 px-2.5 py-1 rounded-2xl border border-[#ffd166]/45 min-h-[36px] [@media(min-height:460px)]:min-h-[42px]"
                >
                  <span
                    className="w-6 h-6 [@media(min-height:460px)]:w-7 [@media(min-height:460px)]:h-7 rounded-full border-2 border-white/80 shrink-0"
                    style={{
                      background: `linear-gradient(135deg, ${currentColor.primaryColor} 55%, ${currentColor.secondaryColor} 55%)`,
                    }}
                  />
                  <div className={`leading-tight min-w-0 ${isEn ? 'text-left' : 'text-right'}`}>
                    <div className="text-[11px] [@media(min-height:460px)]:text-xs font-extrabold text-white truncate max-w-[110px] sm:max-w-[140px]">
                      {activeProfile.name}
                    </div>
                    <div className="text-[9.5px] [@media(min-height:460px)]:text-[10px] font-bold text-sky-300 tabular-nums whitespace-nowrap">
                      {ui.levelShort} {activeLevelInfo.level} · {activeProfile.wins} {ui.winsShort}
                    </div>
                  </div>
                </button>

                <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      engineRef.current?.audio.click();
                      updateSettings({ language: isEn ? 'ar' : 'en' });
                    }}
                    className="btn-arena hud-arena flex items-center gap-1 px-2.5 rounded-2xl border border-sky-400/50 text-sky-200 text-[11px] [@media(min-height:460px)]:text-xs font-extrabold min-h-[36px] [@media(min-height:460px)]:min-h-[42px] whitespace-nowrap"
                    title={ui.languageTitle}
                  >
                    <Languages className="w-3.5 h-3.5 [@media(min-height:460px)]:w-4 [@media(min-height:460px)]:h-4" />
                    <span>{ui.langSwitch}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      engineRef.current?.audio.click();
                      setActiveModal('shop');
                    }}
                    className="btn-arena hud-arena flex items-center gap-1 px-2.5 rounded-2xl border border-amber-400/65 text-amber-300 text-[11px] [@media(min-height:460px)]:text-xs sm:text-sm font-extrabold tabular-nums min-h-[36px] [@media(min-height:460px)]:min-h-[42px]"
                  >
                    <Coins className="w-3.5 h-3.5 [@media(min-height:460px)]:w-4 [@media(min-height:460px)]:h-4" />
                    <span>{activeProfile.coins}</span>
                  </button>
                </div>
              </div>

              {/* Main Side Command Panel (scrollable on ultra-short screens, leaves open half clear for 3D hero) */}
              <div className="relative z-20 flex-1 min-h-0 flex items-center justify-start py-1 overflow-hidden">
                <div className="pointer-events-auto animate-menu-rise menu-scroll max-h-full w-full max-w-[268px] sm:max-w-[308px] [@media(min-height:520px)]:max-w-[336px] flex flex-col gap-1.5 [@media(min-height:460px)]:gap-2 pe-1 ps-0.5 py-0.5">
                  <GameLogo language={lang} align="start" />

                  {/* Active World Quick Selector */}
                  <button
                    type="button"
                    onClick={() => {
                      engineRef.current?.audio.click();
                      setActiveModal('stages');
                    }}
                    className="btn-arena hud-arena w-full shrink-0 px-2.5 py-1 [@media(min-height:460px)]:py-1.5 rounded-xl [@media(min-height:460px)]:rounded-2xl border border-white/20 hover:border-amber-400/70 flex items-center justify-between gap-2 text-[11px] [@media(min-height:460px)]:text-xs font-bold"
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <MapIcon className="w-3.5 h-3.5 shrink-0" style={{ color: activeStageDef.accentColor }} />
                      <span className="truncate text-white">
                        {activeStageDef.order}. {activeStageDef.nameAr}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0 text-[9.5px] [@media(min-height:460px)]:text-[10px]">
                      <span style={{ color: activeDifficultyDef.color }}>
                        {activeDifficultyDef.nameAr}
                      </span>
                      {activeBestTimeMs !== null && (
                        <span className="flex items-center gap-0.5 text-amber-300 tabular-nums">
                          <Trophy className="w-2.5 h-2.5 [@media(min-height:460px)]:w-3 [@media(min-height:460px)]:h-3" />
                          {formatTime(activeBestTimeMs)}
                        </span>
                      )}
                    </div>
                  </button>

                  {/* 1. Primary Hero CTA: PLAY */}
                  <button
                    type="button"
                    onClick={() => startSoloPlay()}
                    className="btn-arena w-full shrink-0 flex items-center justify-center gap-2 h-10 [@media(min-height:460px)]:h-12 [@media(min-height:580px)]:h-[54px] px-4 rounded-xl [@media(min-height:460px)]:rounded-2xl bg-[#d92652] text-white font-display font-extrabold text-base [@media(min-height:460px)]:text-xl tracking-wide border-2 [@media(min-height:460px)]:border-[3px] border-[#0b1633] shadow-[0_3px_0_#0b1633] [@media(min-height:460px)]:shadow-[0_5px_0_#0b1633] whitespace-nowrap"
                  >
                    <Play className="w-4 h-4 [@media(min-height:460px)]:w-5 [@media(min-height:460px)]:h-5 fill-current shrink-0" />
                    <span>{ui.play}</span>
                  </button>

                  {/* 1b. Standalone Championship Section (🏆 بطولة) */}
                  <button
                    type="button"
                    onClick={() => {
                      requestLandscapeLock();
                      engineRef.current?.audio.click();
                      setActiveModal('squid');
                    }}
                    className="btn-arena w-full shrink-0 flex items-center justify-center gap-1.5 h-9 [@media(min-height:460px)]:h-11 px-3 rounded-xl [@media(min-height:460px)]:rounded-2xl bg-gradient-to-l from-amber-500 via-pink-600 to-teal-600 text-white font-display font-extrabold text-xs [@media(min-height:460px)]:text-sm sm:text-base border-2 border-amber-300/90 shadow-[0_3px_0_#060d20] whitespace-nowrap"
                  >
                    <Trophy className="w-3.5 h-3.5 [@media(min-height:460px)]:w-4 [@media(min-height:460px)]:h-4 text-amber-200 shrink-0" />
                    <span>{isEn ? 'Championship' : 'بطولة'}</span>
                  </button>

                  {/* 2–5. Crisp 2x2 Action Grid */}
                  <div className="grid grid-cols-2 gap-1.5 [@media(min-height:460px)]:gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        requestLandscapeLock();
                        engineRef.current?.audio.click();
                        setJoinError(null);
                        setActiveModal('multiplayer');
                      }}
                      className="btn-arena flex items-center justify-center gap-1.5 h-9 [@media(min-height:460px)]:h-11 px-2.5 rounded-xl [@media(min-height:460px)]:rounded-2xl bg-[#ea580c] text-white font-display font-extrabold text-[11px] [@media(min-height:460px)]:text-xs sm:text-sm border-2 border-[#0b1633] shadow-[0_3px_0_#0b1633] whitespace-nowrap"
                    >
                      <Users className="w-3.5 h-3.5 [@media(min-height:460px)]:w-4 [@media(min-height:460px)]:h-4 shrink-0" strokeWidth={2.6} />
                      <span>{ui.multiplayer}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        engineRef.current?.audio.click();
                        setActiveModal('characters');
                      }}
                      className="btn-arena flex items-center justify-center gap-1.5 h-9 [@media(min-height:460px)]:h-11 px-2.5 rounded-xl [@media(min-height:460px)]:rounded-2xl bg-[#1e3a8a] text-white font-display font-extrabold text-[11px] [@media(min-height:460px)]:text-xs sm:text-sm border-2 border-sky-300/55 shadow-[0_3px_0_#060d20] whitespace-nowrap"
                    >
                      <Palette className="w-3.5 h-3.5 [@media(min-height:460px)]:w-4 [@media(min-height:460px)]:h-4 shrink-0" style={{ color: currentColor.secondaryColor }} />
                      <span>{ui.character}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        engineRef.current?.audio.click();
                        setActiveModal('stages');
                      }}
                      className="btn-arena flex items-center justify-center gap-1.5 h-9 [@media(min-height:460px)]:h-11 px-2.5 rounded-xl [@media(min-height:460px)]:rounded-2xl bg-[#059669] text-white font-display font-extrabold text-[11px] [@media(min-height:460px)]:text-xs sm:text-sm border-2 border-[#022c22] shadow-[0_3px_0_#022c22] whitespace-nowrap"
                    >
                      <MapIcon className="w-3.5 h-3.5 [@media(min-height:460px)]:w-4 [@media(min-height:460px)]:h-4 shrink-0" strokeWidth={2.6} />
                      <span>{ui.worlds}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        engineRef.current?.audio.click();
                        setActiveModal('rewards');
                      }}
                      className="btn-arena relative flex items-center justify-center gap-1.5 h-9 [@media(min-height:460px)]:h-11 px-2.5 rounded-xl [@media(min-height:460px)]:rounded-2xl bg-[#b45309] text-white font-display font-extrabold text-[11px] [@media(min-height:460px)]:text-xs sm:text-sm border-2 border-amber-300/65 shadow-[0_3px_0_#451a03] whitespace-nowrap"
                    >
                      <Gift className="w-3.5 h-3.5 [@media(min-height:460px)]:w-4 [@media(min-height:460px)]:h-4 text-amber-200 shrink-0" />
                      <span>{ui.rewards}</span>
                      {claimableRewards > 0 && (
                        <span className="absolute -top-1.5 -end-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-500 border-2 border-[#0b1633] text-white text-[9.5px] font-extrabold tabular-nums flex items-center justify-center">
                          {claimableRewards}
                        </span>
                      )}
                    </button>
                  </div>

                  {/* 6. SETTINGS */}
                  <button
                    type="button"
                    onClick={() => {
                      engineRef.current?.audio.click();
                      setActiveModal('settings');
                    }}
                    className="btn-arena w-full shrink-0 flex items-center justify-center gap-1.5 h-8 [@media(min-height:460px)]:h-10 px-3 rounded-xl [@media(min-height:460px)]:rounded-2xl bg-[#14224a]/95 text-slate-100 font-display font-bold text-[11px] [@media(min-height:460px)]:text-xs sm:text-sm border border-slate-400/45 shadow-[0_2px_0_#060d20] whitespace-nowrap"
                  >
                    <Settings className="w-3.5 h-3.5 [@media(min-height:460px)]:w-4 [@media(min-height:460px)]:h-4 text-slate-300 shrink-0" />
                    <span>{ui.settings}</span>
                  </button>
                </div>
              </div>

              {/* Bottom Hints Row */}
              <div className="relative z-20 flex items-center justify-between gap-2 shrink-0">
                {!isTouchDevice ? (
                  <p className="hidden sm:block text-[10px] [@media(min-height:460px)]:text-[11px] font-bold text-slate-200 hud-arena px-2.5 py-0.5 [@media(min-height:460px)]:py-1 rounded-xl whitespace-nowrap truncate max-w-[60%]">
                    {ui.controlsHint}
                  </p>
                ) : (
                  <span />
                )}

                <button
                  type="button"
                  onClick={() => engineRef.current?.triggerMenuDance()}
                  className="pointer-events-auto btn-arena hud-arena px-2.5 py-0.5 [@media(min-height:460px)]:py-1 rounded-xl border border-amber-400/45 text-amber-200 text-[10px] [@media(min-height:460px)]:text-[11px] font-bold flex items-center gap-1 whitespace-nowrap"
                >
                  <Sparkles className="w-3 h-3 [@media(min-height:460px)]:w-3.5 [@media(min-height:460px)]:h-3.5" />
                  <span>{ui.tapHeroHint}</span>
                </button>
              </div>
            </div>
          );
        })()}

      {/* ================================================================ */}
      {/* MULTIPLAYER LOBBY                                                 */}
      {/* ================================================================ */}
      {screen === 'lobby' && room && (
        <LobbyPanel
          room={room}
          selfPlayerId={selfPlayerId}
          connectionState={connectionState}
          isHost={isHost}
          errorMessage={joinError}
          onCopyCode={handleCopyCode}
          onRefreshLanIp={isHost && room.isLan ? handleRefreshLanIp : undefined}
          onShareInvite={handleShareInvite}
          onOpenCustomizer={() => setActiveModal('characters')}
          onOpenStages={() => setActiveModal('stages')}
          onStartRace={() => {
            requestLandscapeLock();
            netRef.current?.startRace();
          }}
          onLeave={handleReturnMenu}
        />
      )}

      {/* ================================================================ */}
      {/* COUNTDOWN OVERLAY                                                 */}
      {/* ================================================================ */}
      {countdownNum !== null && (
        <div className="absolute inset-0 z-30 pointer-events-none flex items-center justify-center">
          <div
            className="font-display font-extrabold text-8xl text-[#f59e0b]"
            style={{
              WebkitTextStroke: '5px #0b1633',
              paintOrder: 'stroke fill',
              textShadow: '0 10px 0 #0b1633',
            }}
          >
            {countdownNum > 0 ? countdownNum : 'انطلق!'}
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* ACTIVE GAME HUD (16:9 LANDSCAPE SINGLE TOP BAR)                   */}
      {/* ================================================================ */}
      {(screen === 'playing' || screen === 'countdown') && !activeStageDef.isSquidArena && (
        <div className="absolute inset-0 z-10 pointer-events-none">
          <div className="flex items-center justify-between gap-2.5 pl-[max(0.85rem,env(safe-area-inset-left))] pr-[max(0.85rem,env(safe-area-inset-right))] pt-[max(0.6rem,env(safe-area-inset-top))]">
            {/* Right in RTL: Timer/Countdown + Lives + Stars + Rank */}
            <div className="flex items-center gap-1.5 shrink-0">
              <div
                className={`hud-arena rounded-xl px-2.5 py-1.5 flex items-center gap-1.5 ${
                  isTimeLow
                    ? 'text-rose-400 border-rose-500/60'
                    : isTimedStage
                    ? 'text-amber-300'
                    : 'text-white'
                }`}
              >
                {isTimedStage && <Clock className="w-3.5 h-3.5 shrink-0" />}
                <span className="font-display font-extrabold text-sm sm:text-base tabular-nums">
                  {formatTime(
                    isTimedStage && hud.timeRemainingMs !== null
                      ? hud.timeRemainingMs
                      : hud.elapsedMs
                  )}
                </span>
              </div>

              {activeMode === 'survival' && hud.livesRemaining !== null && (
                <div className="hud-arena rounded-xl px-2 py-1.5 flex items-center gap-0.5 text-rose-400">
                  <Heart className="w-3.5 h-3.5 fill-current" />
                  <span className="font-display font-extrabold text-xs tabular-nums">
                    {hud.livesRemaining}
                  </span>
                </div>
              )}

              <div className="hud-arena rounded-xl px-2 py-1.5 flex items-center gap-1 text-[#f59e0b]">
                <Star className="w-3.5 h-3.5 fill-current" />
                <span className="font-display font-bold text-xs tabular-nums">
                  {hud.bonusCollected}/{hud.bonusTotal}
                </span>
              </div>

              {room && (
                <div className="hud-arena rounded-xl px-2.5 py-1.5 text-[#f59e0b] font-display font-bold text-xs tabular-nums">
                  {hud.rank}/{hud.totalPlayers}
                </div>
              )}
            </div>

            {/* Center: Wide Horizontal Race Progress Bar */}
            <div className="flex-1 max-w-sm flex items-center gap-2 hud-arena rounded-xl px-3 py-1.5">
              <span className="text-[11px] font-bold text-slate-200 tabular-nums shrink-0">
                {hud.progress}%
              </span>
              <div className="flex-1 h-2.5 rounded-full bg-[#060b1d] border border-slate-500/40 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-100 origin-right"
                  style={{
                    width: `${Math.max(4, hud.progress)}%`,
                    backgroundColor: activeStageDef.accentColor,
                  }}
                />
              </div>
              <span className="text-[10px] font-bold text-slate-300 shrink-0 tabular-nums">
                {hud.checkpointIndex}/{hud.totalCheckpoints}
              </span>
              <Flag className="w-3.5 h-3.5 text-[#f97316] shrink-0" />
            </div>

            {/* Left in RTL: Mute + Fullscreen Landscape + Pause */}
            <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => updateSettings({ muted: !settings.muted })}
                aria-label={settings.muted ? 'تشغيل الصوت' : 'كتم الصوت'}
                className="btn-arena hud-arena flex items-center justify-center w-9 h-9 rounded-xl text-white"
              >
                {settings.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              {isTouchDevice && (
                <button
                  type="button"
                  onClick={requestLandscapeLock}
                  aria-label="ملء الشاشة الأفقي"
                  className="btn-arena hud-arena flex items-center justify-center w-9 h-9 rounded-xl text-white"
                >
                  <Maximize2 className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setScreen('paused');
                  engineRef.current?.setScreen('paused');
                }}
                aria-label="إيقاف مؤقت"
                className="btn-arena hud-arena flex items-center justify-center w-9 h-9 rounded-xl text-white"
              >
                <Pause className="w-4 h-4" />
              </button>
            </div>
          </div>

          {connectionState === 'reconnecting' && (
            <div className="flex justify-center mt-2 px-4">
              <div className="px-3.5 py-1 rounded-full bg-amber-600/95 text-white text-[11px] font-bold border border-amber-300/40">
                جارٍ إعادة الاتصال بالخادم...
              </div>
            </div>
          )}

          {partyState && activeStageDef.partyMode && screen === 'playing' && (
            <PartyHudBar
              partyState={partyState}
              selfPlayerId={netRef.current?.getPlayerId() ?? null}
              selfTeamId={room?.players.find((p) => p.id === netRef.current?.getPlayerId())?.teamId ?? null}
              totalPlayers={room ? room.players.length : 1}
              language={settings.language ?? 'ar'}
              onToggleHide={() => engineRef.current?.triggerPartyHideToggle()}
            />
          )}

          {sharedBalloonState &&
            isSharedBalloonStage(activeStageDef.id) &&
            screen === 'playing' && (
              <SharedBalloonHud
                state={sharedBalloonState}
                selfPlayerId={netRef.current?.getPlayerId() ?? 'solo_hero'}
              />
            )}

          {hud.bannerText && (
            <div className="flex justify-center mt-2.5 px-4">
              <div className="px-4 py-1.5 rounded-2xl bg-[#ea580c] text-white font-display font-extrabold text-base border-2 border-[#0b1633] shadow-[0_4px_0_#0b1633]">
                {hud.bannerText}
              </div>
            </div>
          )}

          {(hud.boosted ||
            hud.onIce ||
            activeStageDef.teamMode === 'mirror' ||
            activeStageDef.teamMode === 'chain' ||
            activeStageId === 'balloon_slide' ||
            activeStageId === 'monster_mansion' ||
            activeStageId === 'space_escape') && (
            <div className="flex justify-center mt-1.5 gap-2 px-4 flex-wrap">
              {hud.boosted && (
                <div className="hud-arena px-3 py-0.5 rounded-full text-[11px] font-extrabold text-amber-300 flex items-center gap-1 border border-amber-400/50">
                  <Zap className="w-3 h-3 fill-current" />
                  <span>سرعة فائقة</span>
                </div>
              )}
              {hud.onIce && activeStageId !== 'balloon_slide' && (
                <div className="hud-arena px-3 py-0.5 rounded-full text-[11px] font-extrabold text-sky-300 flex items-center gap-1 border border-sky-400/50">
                  <Snowflake className="w-3 h-3" />
                  <span>{activeStageId === 'giant_kitchen' ? 'أرضية زبدية زلقة' : 'جليد زلق'}</span>
                </div>
              )}
              {activeStageId === 'space_escape' && (
                <div className="hud-arena px-3 py-0.5 rounded-full text-[11px] font-extrabold text-cyan-200 flex items-center gap-1 border border-cyan-400/50">
                  <Sparkles className="w-3 h-3" />
                  <span>جاذبية منخفضة</span>
                </div>
              )}
              {activeStageId === 'balloon_slide' && (
                <div className="hud-arena px-3 py-0.5 rounded-full text-[11px] font-extrabold text-cyan-200 flex items-center gap-1.5 border border-cyan-400/50 tabular-nums">
                  <Wind className="w-3 h-3" />
                  <span>دفعات الهواء: {hud.balloonPuffs ?? 0}</span>
                </div>
              )}
              {activeStageId === 'monster_mansion' && (
                <>
                  <div className="hud-arena px-3 py-0.5 rounded-full text-[11px] font-extrabold text-purple-200 flex items-center gap-1 border border-purple-400/50 tabular-nums">
                    <Layers className="w-3 h-3" />
                    <span>الطابق: {hud.mansionFloor ?? 1}/2</span>
                  </div>
                  <div
                    className={`hud-arena px-3 py-0.5 rounded-full text-[11px] font-extrabold flex items-center gap-1 border tabular-nums ${
                      (hud.mansionSwitches ?? 0) >= (hud.mansionSwitchesTotal ?? 2)
                        ? 'text-emerald-300 border-emerald-400/60'
                        : 'text-sky-200 border-sky-400/50'
                    }`}
                  >
                    <ToggleRight className="w-3 h-3" />
                    <span>
                      الأزرار: {hud.mansionSwitches ?? 0}/{hud.mansionSwitchesTotal ?? 2}
                    </span>
                  </div>
                  <div
                    className={`hud-arena px-3 py-0.5 rounded-full text-[11px] font-extrabold flex items-center gap-1 border tabular-nums ${
                      (hud.mansionKeys ?? 0) >= (hud.mansionKeysTotal ?? 4)
                        ? 'text-emerald-300 border-emerald-400/60'
                        : 'text-amber-200 border-amber-400/50'
                    }`}
                  >
                    <KeyRound className="w-3 h-3" />
                    <span>
                      المفاتيح: {hud.mansionKeys ?? 0}/{hud.mansionKeysTotal ?? 4}
                    </span>
                  </div>
                  {hud.mansionHidden && (
                    <div className="hud-arena px-3 py-0.5 rounded-full text-[11px] font-extrabold text-emerald-300 flex items-center gap-1 border border-emerald-400/60">
                      <EyeOff className="w-3 h-3" />
                      <span>مختبئ!</span>
                    </div>
                  )}
                  {hud.monsterChasing && !hud.mansionHidden ? (
                    <div className="hud-arena px-3 py-0.5 rounded-full text-[11px] font-extrabold text-rose-200 bg-rose-900/80 flex items-center gap-1 border border-rose-400">
                      <AlertTriangle className="w-3 h-3" />
                      <span>مطاردة! اهرب الآن</span>
                    </div>
                  ) : (
                    hud.monsterAlert &&
                    !hud.mansionHidden && (
                      <div className="hud-arena px-3 py-0.5 rounded-full text-[11px] font-extrabold text-amber-300 flex items-center gap-1 border border-amber-400/70">
                        <Eye className="w-3 h-3" />
                        <span>احذر! الوحش قريب</span>
                      </div>
                    )
                  )}
                </>
              )}
              {activeStageDef.teamMode === 'mirror' && (
                <div
                  className={`hud-arena px-3 py-0.5 rounded-full text-[11px] font-extrabold border tabular-nums ${
                    (hud.mirrorTiltDeg ?? 0) >= 22
                      ? 'text-rose-300 border-rose-400/60'
                      : 'text-sky-200 border-sky-400/40'
                  }`}
                >
                  ميلان المرآة: {hud.mirrorTiltDeg ?? 0}° · الفريق: {hud.teamFinishedCount ?? 0}/2
                </div>
              )}
              {activeStageDef.teamMode === 'chain' && (
                <div
                  className={`hud-arena px-3 py-0.5 rounded-full text-[11px] font-extrabold border tabular-nums ${
                    (hud.chainTensionRatio ?? 0) >= 0.7
                      ? 'text-orange-300 border-orange-400/60'
                      : 'text-amber-200 border-amber-400/40'
                  }`}
                >
                  شد السلسلة: {Math.round((hud.chainTensionRatio ?? 0) * 100)}% · النهاية:{' '}
                  {hud.teamFinishedCount ?? 0}/{hud.teamTotalCount ?? room?.targetPlayerCount ?? 4}
                </div>
              )}
            </div>
          )}

          {settings.showTouchControls &&
            screen === 'playing' &&
            !squidState?.active &&
            activeStageId !== 'squid_dorm' && (
              <TouchControls
                resetKey={`${screen}_${activeModal ?? ''}_${activeStageId}`}
                punchCooldownRatio={hud.punchCooldownRatio ?? 0}
                punchAllowed={hud.punchAllowed ?? true}
                onMove={(x, y) => {
                  if (!engineRef.current) return;
                  engineRef.current.touchInput.moveX = x;
                  engineRef.current.touchInput.moveY = y;
                }}
                onJumpStart={() => engineRef.current?.triggerJump()}
                onJumpEnd={() => engineRef.current?.releaseJump()}
                onPunch={() => engineRef.current?.triggerPunch()}
              />
            )}
        </div>
      )}

      {/* ================================================================ */}
      {/* SQUID CHALLENGE TOURNAMENT HUD & TOUCH CONTROLS                  */}
      {/* ================================================================ */}
      {(screen === 'playing' || screen === 'lobby') &&
        (squidState?.active || room?.stageId === 'squid_dorm') && (
          <>
            <SquidChallengeOverlay
              squidState={squidState}
              room={room}
              selfPlayerId={selfPlayerId}
              isHost={!room || isHost}
              onAction={(payload) => engineRef.current?.dispatchSquidAction(payload)}
              onStartFromDorm={() => netRef.current?.startSquidTournament(0, false)}
              onCycleSpectator={(dir) => engineRef.current?.cycleSpectator(dir)}
              onExitToMenu={handleReturnMenu}
              onReplaySolo={() =>
                handleStartSoloSquid(
                  squidState?.singleRound ? squidState.roundIndex : 0,
                  Boolean(squidState?.singleRound)
                )
              }
              onResetRoom={() => netRef.current?.resetRoom()}
            />
            {settings.showTouchControls &&
              screen === 'playing' &&
              squidState?.phase === 'playing' &&
              (squidState.roundId === 'red_green' ||
                squidState.roundId === 'final_arena' ||
                squidState.roundId === 'cannon_arena' ||
                squidState.roundId === 'coop_relay') && (
                <TouchControls
                  resetKey={`${screen}_${activeModal ?? ''}_${squidState.roundId}_${squidState.phase}`}
                  punchCooldownRatio={hud.punchCooldownRatio ?? 0}
                  punchAllowed={squidState.roundId === 'final_arena'}
                  hideJump={squidState.roundId === 'red_green'}
                  onMove={(x, y) => {
                    if (!engineRef.current) return;
                    engineRef.current.touchInput.moveX = x;
                    engineRef.current.touchInput.moveY = y;
                  }}
                  onJumpStart={() => engineRef.current?.triggerJump()}
                  onJumpEnd={() => engineRef.current?.releaseJump()}
                  onPunch={() => engineRef.current?.triggerPunch()}
                />
              )}
          </>
        )}

      {/* ================================================================ */}
      {/* TWO INDEPENDENT SYSTEMS: EMOTES (visual) & QUICK SOUNDS (audio)   */}
      {/* ================================================================ */}
      {screen === 'playing' && (
        <>
          <EmotesOverlay
            language={settings.language === 'en' ? 'en' : 'ar'}
            open={emotesOpen}
            onToggleOpen={() => {
              setEmotesOpen((prev) => {
                const next = !prev;
                if (next) setSoundsOpen(false);
                return next;
              });
            }}
            cooldownUntilMs={emoteCooldownUntilMs}
            activeToast={emoteToast}
            onSendEmote={handleSendEmote}
          />
          <QuickSoundsOverlay
            language={settings.language === 'en' ? 'en' : 'ar'}
            open={soundsOpen}
            onToggleOpen={() => {
              setSoundsOpen((prev) => {
                const next = !prev;
                if (next) setEmotesOpen(false);
                return next;
              });
            }}
            enabled={settings.quickSoundsEnabled !== false && !settings.muted}
            cooldownSec={sanitizeQuickSoundCooldownSec(settings.quickSoundCooldownSec)}
            isMultiplayer={Boolean(room)}
            selfPlayerId={selfPlayerId}
            players={room?.players ?? []}
            mutedPlayerIds={mutedSoundPlayerIds}
            cooldownUntilMs={soundCooldownUntilMs}
            activeToast={soundToast}
            onSendSound={handleSendQuickSound}
            onToggleGlobalMute={() =>
              updateSettings({ quickSoundsEnabled: settings.quickSoundsEnabled === false })
            }
            onToggleMutePlayer={handleToggleMuteSoundPlayer}
          />
        </>
      )}

      {/* ================================================================ */}
      {/* PAUSE MODAL                                                       */}
      {/* ================================================================ */}
      {screen === 'paused' && (
        <div className="modal-backdrop absolute inset-0 z-30 flex items-center justify-center bg-[#060d20]/75 p-2 sm:p-3">
          <div className="panel-arena modal-card menu-scroll w-full max-w-sm rounded-3xl p-4 sm:p-5 text-center">
            <h2 className="font-display text-2xl font-extrabold text-white mb-3.5">إيقاف مؤقت</h2>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setScreen('playing');
                  engineRef.current?.setScreen('playing');
                }}
                className="btn-arena w-full py-2.5 rounded-2xl bg-[#059669] text-white font-display font-extrabold text-base border-2 border-[#022c22] shadow-[0_4px_0_#022c22]"
              >
                متابعة اللعب
              </button>
              <button
                type="button"
                onClick={() => setActiveModal('settings')}
                className="btn-arena w-full py-2 rounded-2xl bg-[#1e2d5c] text-white font-bold text-sm border border-blue-400/35"
              >
                الإعدادات
              </button>
              <button
                type="button"
                onClick={handleRestartOrRematch}
                className="btn-arena w-full py-2 rounded-2xl bg-[#ea580c] text-white font-bold text-sm border border-orange-300/30"
              >
                {room ? 'العودة للغرفة' : 'إعادة السباق'}
              </button>
              <button
                type="button"
                onClick={handleReturnMenu}
                className="btn-arena w-full py-2 rounded-2xl bg-slate-800 text-slate-200 font-bold text-sm border border-slate-600"
              >
                القائمة الرئيسية
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* VICTORY / FAILED / FINISH MODAL                                   */}
      {/* ================================================================ */}
      {screen === 'finished' && (
        <div className="modal-backdrop absolute inset-0 z-30 flex items-center justify-center bg-[#060d20]/65 p-2 sm:p-3">
          <div className="panel-arena modal-card menu-scroll w-full max-w-md rounded-3xl p-4 sm:p-5 text-center">
            <div className="flex justify-center mb-2.5">
              {effectiveFailedReason ? (
                <div className="flex items-center justify-center w-14 h-14 rounded-full bg-rose-600 border-[3px] border-[#0b1633] shadow-[0_4px_0_#0b1633]">
                  <AlertTriangle className="w-8 h-8 text-white" />
                </div>
              ) : (
                <div className="flex items-center justify-center w-14 h-14 rounded-full bg-[#e6a817] border-[3px] border-[#0b1633] shadow-[0_4px_0_#0b1633]">
                  <Trophy className="w-8 h-8 text-[#0b1633]" />
                </div>
              )}
            </div>

            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
              {effectiveFailedReason === 'time_up'
                ? 'انتهى الوقت!'
                : effectiveFailedReason === 'out_of_lives'
                ? 'نفدت المحاولات!'
                : 'أحسنت! وصلت للنهاية'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 mb-3">
              {activeStageDef.nameAr} · {activeDifficultyDef.nameAr} · {activeModeDef.nameAr}
            </p>

            {room && teamResults.length > 0 && !effectiveFailedReason && (
              <div className="mb-3 space-y-1.5 text-right">
                {teamResults.find((t) => t.finished) && (
                  <div className="px-3 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-200 text-xs font-extrabold text-center">
                    الفريق الفائز: {teamResults.find((t) => t.finished)?.nameAr}
                  </div>
                )}
                {teamResults.map((tr) => (
                  <div
                    key={tr.teamId}
                    className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-[#0e1a3a] border border-slate-700 text-xs"
                  >
                    <span className="font-bold text-white">
                      #{tr.rank} · {tr.nameAr} ({tr.membersFinished}/{tr.membersTotal})
                    </span>
                    <span className="tabular-nums font-bold text-[#10b981]">
                      {tr.finished && tr.finishTimeMs !== null
                        ? formatTime(tr.finishTimeMs)
                        : 'في الطريق...'}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {partyState && activeStageDef.partyMode && (
              <div className="mb-3 px-3 py-2 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-100 text-xs font-extrabold">
                <div>{partyState.statusTextAr}</div>
                {(partyState.mode === 'team_war' || partyState.mode === 'giant_soccer') && (
                  <div className="mt-1 flex items-center justify-center gap-3 tabular-nums">
                    <span className="text-blue-300">الأزرق: {partyState.teamScores.teamA}</span>
                    <span>-</span>
                    <span className="text-orange-300">البرتقالي: {partyState.teamScores.teamB}</span>
                  </div>
                )}
              </div>
            )}

            {room && rankings.length > 0 && !teamResults.length && !effectiveFailedReason && !activeStageDef.partyMode && (
              <div className="mb-3 px-3 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-200 text-xs font-extrabold">
                الفائز: {rankings[0].name} ({formatTime(rankings[0].finishTimeMs)})
              </div>
            )}

            <div className="rounded-2xl bg-[#0b1633] border border-[#e6a817]/50 py-2.5 px-4 mb-2.5 flex items-center justify-around gap-3">
              <div>
                <div className="text-[11px] font-bold text-[#f59e0b]">
                  {effectiveFailedReason ? 'الوقت المستغرق' : 'زمنك المسجل'}
                </div>
                <div className="font-display text-2xl sm:text-3xl font-extrabold text-white tabular-nums">
                  {formatTime(hud.finishTimeMs ?? hud.elapsedMs)}
                </div>
                {!room && activeBestTimeMs !== null && !effectiveFailedReason && (
                  <div className="text-[11px] font-bold text-slate-300 tabular-nums">
                    الأفضل: {formatTime(activeBestTimeMs)}
                  </div>
                )}
              </div>

              <div className="w-px h-10 bg-slate-700" />

              <div>
                <div className="text-[11px] font-bold text-slate-300">النجوم</div>
                <div className="font-display text-xl sm:text-2xl font-extrabold text-[#f59e0b] flex items-center justify-center gap-1 tabular-nums">
                  <Star className="w-5 h-5 fill-current" />
                  <span>
                    {hud.bonusCollected}/{hud.bonusTotal}
                  </span>
                </div>
              </div>
            </div>

            {lastReward && (
              <div className="flex flex-wrap items-center justify-center gap-2 mb-3">
                <div className="px-3 py-1 rounded-xl bg-amber-500/15 border border-amber-400/50 text-amber-300 text-xs font-extrabold flex items-center gap-1 tabular-nums">
                  <Coins className="w-3.5 h-3.5" />
                  <span>+{lastReward.coinsEarned} عملة</span>
                </div>
                <div className="px-3 py-1 rounded-xl bg-sky-500/15 border border-sky-400/50 text-sky-300 text-xs font-extrabold flex items-center gap-1 tabular-nums">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>+{lastReward.xpEarned} XP</span>
                </div>
                {lastReward.isNewBest && (
                  <div className="px-3 py-1 rounded-xl bg-emerald-500/20 border border-emerald-400/60 text-emerald-300 text-xs font-extrabold">
                    رقم قياسي جديد!
                  </div>
                )}
                {lastReward.leveledUp && (
                  <div className="px-3 py-1 rounded-xl bg-purple-500/25 border border-purple-400/60 text-purple-200 text-xs font-extrabold">
                    مستوى جديد: {lastReward.newLevel}!
                  </div>
                )}
              </div>
            )}

            {room && rankings.length > 0 && (
              <div className="text-right space-y-1.5 mb-3.5 max-h-32 overflow-y-auto">
                <div className="text-xs font-bold text-slate-300 mb-1">ترتيب الغرفة</div>
                {rankings.map((entry) => {
                  const preset = getColorPreset(entry.appearance.colorId);
                  return (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-[#0e1a3a] border border-slate-700 text-xs sm:text-sm"
                    >
                      <span className="font-bold text-white flex items-center gap-2">
                        <span
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: preset.primaryColor }}
                        />
                        #{entry.rank} · {entry.name}
                      </span>
                      <span className="tabular-nums font-bold text-[#10b981]">
                        {formatTime(entry.finishTimeMs)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleReturnMenu}
                className="btn-arena flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-slate-800 text-slate-200 font-bold text-xs sm:text-sm border border-slate-600"
              >
                <Home className="w-4 h-4" />
                <span>القائمة</span>
              </button>
              <button
                type="button"
                onClick={handleRestartOrRematch}
                className="btn-arena flex items-center justify-center gap-1.5 flex-1 py-2.5 rounded-xl bg-[#ea580c] text-white font-display font-extrabold text-sm sm:text-base border-2 border-[#7c2d12] shadow-[0_4px_0_#7c2d12]"
              >
                <RotateCcw className="w-4 h-4" />
                <span>
                  {room ? 'العودة للغرفة' : effectiveFailedReason ? 'حاول مجدداً' : 'إعادة'}
                </span>
              </button>
              {!effectiveFailedReason && nextStageId && (!room || isHost) && (
                <button
                  type="button"
                  onClick={handleNextStage}
                  className="btn-arena flex items-center justify-center gap-1 flex-1 py-2.5 rounded-xl bg-[#059669] text-white font-display font-extrabold text-sm sm:text-base border-2 border-[#022c22] shadow-[0_4px_0_#022c22]"
                >
                  <span>المرحلة التالية</span>
                  <ChevronLeft className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* SECONDARY MODALS                                                  */}
      {/* ================================================================ */}
      {activeModal === 'stages' && (
        <StageSelectModal
          selectedStageId={activeStageId}
          selectedDifficulty={activeDifficulty}
          selectedMode={activeMode}
          selectedTargetPlayers={room?.targetPlayerCount ?? settings.selectedTargetPlayers}
          bestTimes={bestTimesMap}
          confirmLabel={room && isHost ? 'تطبيق على الغرفة' : 'اعتماد الاختيار'}
          onSelect={handleSelectStage}
          onClose={() => setActiveModal(null)}
        />
      )}

      {(activeModal === 'characters' || activeModal === 'shop') && (
        <CharacterModal
          key={activeModal}
          profile={activeProfile}
          profiles={profileStore.profiles}
          initialTab={activeModal === 'shop' ? 'outfit' : 'color'}
          initialUnownedOnly={activeModal === 'shop'}
          onSave={handleSaveCharacter}
          onBuyItem={handleBuyShopItem}
          onSwitchProfile={handleSwitchProfile}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'rewards' && (
        <RewardsModal
          profile={activeProfile}
          language={settings.language === 'en' ? 'en' : 'ar'}
          onClaimDaily={handleClaimDailyReward}
          onClaimMilestone={handleClaimMilestone}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'profile' && (
        <ProfileModal
          profiles={profileStore.profiles}
          activeProfile={activeProfile}
          onSwitchProfile={handleSwitchProfile}
          onCreateProfile={handleCreateProfile}
          onRenameProfile={handleRenameProfile}
          onDeleteProfile={handleDeleteProfile}
          onOpenShop={() => setActiveModal('shop')}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'settings' && (
        <SettingsModal
          settings={settings}
          onUpdate={updateSettings}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'multiplayer' && (
        <MultiplayerMenuModal
          initialMode={mpMode}
          nativeLanHostAvailable={nativeLanAvailable}
          onRefreshNativeLan={refreshNativeLanAvailability}
          onCreateRoom={(mode) => {
            engineRef.current?.audio.click();
            if (mode === 'lan') {
              refreshNativeLanAvailability();
            }
            setMpMode(mode);
            setJoinError(null);
            setActiveModal('create');
          }}
          onJoinRoom={(mode) => {
            engineRef.current?.audio.click();
            setMpMode(mode);
            setJoinError(null);
            setActiveModal('join');
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'squid' && (
        <SquidMenuModal
          open={true}
          language={settings.language === 'en' ? 'en' : 'ar'}
          onClose={() => setActiveModal(null)}
          onStartSolo={(startAtRound, singleRound) =>
            handleStartSoloSquid(startAtRound ?? 0, Boolean(singleRound))
          }
          onCreateOnlineRoom={(stageId) =>
            handleOpenSquidRoomCreate('online', stageId ?? 'squid_dorm')
          }
          onCreateLanRoom={(stageId) =>
            handleOpenSquidRoomCreate('lan', stageId ?? 'squid_dorm')
          }
          onOpenJoinRoom={() => {
            setJoinError(null);
            setActiveModal('join');
          }}
        />
      )}

      {activeModal === 'create' && (
        <CreateRoomModal
          defaultPlayerName={settings.playerName}
          mpMode={mpMode}
          nativeLanHostAvailable={nativeLanAvailable}
          errorMessage={joinError}
          onCreate={handleCreateRoom}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'join' && (
        <JoinRoomModal
          mpMode={mpMode}
          initialCode={inviteCode}
          errorMessage={joinError}
          onJoin={handleJoinRoom}
          onClose={() => setActiveModal(null)}
        />
      )}
      </div>

      {isTouchDevice && isPortraitNow && !rotateDismissed && (
        <RotateGuide
          onLockLandscape={requestLandscapeLock}
          onDismiss={() => setRotateDismissed(true)}
        />
      )}
    </div>
  );
}

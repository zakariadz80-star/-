import { useEffect, useRef, useState } from 'react';
import {
  Play,
  Users,
  LogIn,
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
import { GameLogo } from './components/GameLogo.tsx';
import { TouchControls } from './components/TouchControls.tsx';
import { CharacterModal } from './components/CharacterModal.tsx';
import { SettingsModal } from './components/SettingsModal.tsx';
import { JoinRoomModal } from './components/JoinRoomModal.tsx';
import { CreateRoomModal } from './components/CreateRoomModal.tsx';
import { MultiplayerMenuModal } from './components/MultiplayerMenuModal.tsx';
import { StageSelectModal } from './components/StageSelectModal.tsx';
import { LobbyPanel } from './components/LobbyPanel.tsx';
import { RotateGuide } from './components/RotateGuide.tsx';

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
    qualityPreset: 'medium',
    showTouchControls: detectTouchDevice(),
    cameraSensitivity: 1.0,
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
      qualityPreset,
      showTouchControls:
        typeof parsed.showTouchControls === 'boolean'
          ? parsed.showTouchControls
          : defaults.showTouchControls,
      cameraSensitivity:
        typeof parsed.cameraSensitivity === 'number'
          ? parsed.cameraSensitivity
          : defaults.cameraSensitivity,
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

  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [bestTimesMap, setBestTimesMap] = useState<Record<string, number>>(() =>
    loadBestTimesMap()
  );
  const [screen, setScreen] = useState<GameScreen>('menu');
  const [mpMode, setMpMode] = useState<MultiplayerMode>('online');
  const [nativeLanAvailable, setNativeLanAvailable] = useState(() => isNativeLanHostAvailable());
  const [activeModal, setActiveModal] = useState<
    'multiplayer' | 'stages' | 'characters' | 'settings' | 'create' | 'join' | null
  >(null);
  const [inviteCode, setInviteCode] = useState('');
  const [webglLost, setWebglLost] = useState(false);
  const [isTouchDevice] = useState(() => detectTouchDevice());
  const [isPortraitNow, setIsPortraitNow] = useState(() => isViewportPortrait());
  const [rotateDismissed, setRotateDismissed] = useState(false);
  const [failedReason, setFailedReason] = useState<'time_up' | 'out_of_lives' | null>(null);

  const [hud, setHud] = useState<HudSnapshot>({
    elapsedMs: 0,
    timeRemainingMs: null,
    progress: 0,
    checkpointIndex: 0,
    totalCheckpoints: 2,
    dashCooldownRatio: 0,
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

      if (nextRoom.phase === 'lobby') {
        clearCountdownTimer();
        setCountdownNum(null);
        engineRef.current?.setSyncRaceStart(null);
        engineRef.current?.loadStage(nextRoom.stageId, nextRoom.difficulty, nextRoom.mode);
        setScreen('lobby');
        engineRef.current?.setScreen('lobby');
      } else if (nextRoom.phase === 'playing' && screenRef.current === 'lobby') {
        engineRef.current?.loadStage(nextRoom.stageId, nextRoom.difficulty, nextRoom.mode);
        engineRef.current?.setSyncRaceStart(nextRoom.raceStartedAt);
        setScreen('playing');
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
        engineRef.current?.setMultiplayerMode(false);
        engineRef.current?.setMirrorStates(undefined);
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
        } else {
          const key = `${settingsRef.current.selectedStageId}_${settingsRef.current.selectedDifficulty}`;
          setBestTimesMap((prev) => {
            const current = prev[key];
            if (current === undefined || finishMs < current) {
              const updated = { ...prev, [key]: finishMs };
              try {
                localStorage.setItem(BEST_TIMES_MAP_KEY, JSON.stringify(updated));
              } catch {
                // ignore
              }
              return updated;
            }
            return prev;
          });
        }
        setScreen('finished');
        engineRef.current?.setScreen('finished');
      },
      onFail: (reason) => {
        setFailedReason(reason);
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
    engineRef.current?.setQualityPreset(settings.qualityPreset);
    engineRef.current?.setAppearance(settings.appearance);
    engineRef.current?.setCameraSensitivity(settings.cameraSensitivity);
    if (roomRef.current) {
      netRef.current?.updateProfile(settings.playerName, settings.appearance);
    }
  }, [settings]);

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
    if (overrideStageId || overrideDifficulty || overrideMode) {
      updateSettings({ selectedStageId: sId, selectedDifficulty: diff, selectedMode: md });
    }
    if (roomRef.current) {
      netRef.current?.leaveRoom();
      setRoom(null);
    }
    stopLanHost();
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
    engineRef.current?.setMultiplayerMode(false);
    engineRef.current?.setMirrorStates(undefined);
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
        {screen === 'menu' && (
          <div className="absolute inset-0 z-10 pointer-events-none flex flex-col items-center justify-between pt-[max(0.9rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))]">
            <div className="flex flex-col items-center">
              <div className="scale-[0.82] sm:scale-95 md:scale-100 origin-top">
                <GameLogo />
              </div>
              <div className="mt-1 flex flex-wrap items-center justify-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    engineRef.current?.audio.click();
                    setActiveModal('stages');
                  }}
                  className="pointer-events-auto hud-arena px-3 py-1 rounded-full text-slate-100 text-[11px] font-bold flex items-center gap-1.5 border border-white/15 hover:border-amber-400/60"
                >
                  <MapIcon className="w-3.5 h-3.5" style={{ color: activeStageDef.accentColor }} />
                  <span>{activeStageDef.order}. {activeStageDef.nameAr}</span>
                  <span className="text-slate-400">·</span>
                  <span style={{ color: activeDifficultyDef.color }}>{activeDifficultyDef.nameAr}</span>
                  <span className="text-slate-400">·</span>
                  <span className="text-sky-300">{activeModeDef.nameAr}</span>
                </button>
                {activeBestTimeMs !== null && (
                  <div className="hud-arena px-3 py-1 rounded-full text-slate-100 text-[11px] font-bold flex items-center gap-1.5">
                    <Trophy className="w-3.5 h-3.5 text-[#f59e0b]" />
                    <span className="tabular-nums text-[#f59e0b]">{formatTime(activeBestTimeMs)}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="pointer-events-auto flex flex-col items-center gap-2 w-full max-w-[580px]">
              <div className="flex items-stretch justify-center gap-2 w-full">
                <button
                  type="button"
                  onClick={() => startSoloPlay()}
                  className="btn-arena flex-1 flex items-center justify-center gap-2 py-2.5 px-5 rounded-2xl bg-[#d92652] text-white font-display font-extrabold text-lg sm:text-xl border-[3px] border-[#0b1633] shadow-[0_5px_0_#0b1633] whitespace-nowrap"
                >
                  <Play className="w-5 h-5 fill-current" />
                  <span>العب الآن</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    requestLandscapeLock();
                    engineRef.current?.audio.click();
                    setJoinError(null);
                    setActiveModal('multiplayer');
                  }}
                  className="btn-arena flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-2xl bg-[#ea580c] text-white font-display font-extrabold text-sm sm:text-base border-2 border-[#0b1633] shadow-[0_4px_0_#0b1633] whitespace-nowrap"
                >
                  <Users className="w-4 h-4" strokeWidth={2.6} />
                  <span>لعب جماعي</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    requestLandscapeLock();
                    engineRef.current?.audio.click();
                    setMpMode('online');
                    setJoinError(null);
                    setActiveModal('join');
                  }}
                  className="btn-arena flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-2xl bg-[#059669] text-white font-display font-extrabold text-sm sm:text-base border-2 border-[#0b1633] shadow-[0_4px_0_#0b1633] whitespace-nowrap"
                >
                  <LogIn className="w-4 h-4" strokeWidth={2.6} />
                  <span>انضم برمز</span>
                </button>
              </div>

              <div className="flex items-center justify-center gap-2 w-full max-w-[520px]">
                <button
                  type="button"
                  onClick={() => {
                    engineRef.current?.audio.click();
                    setActiveModal('stages');
                  }}
                  className="btn-arena flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-2xl bg-[#1e2d5c] text-white font-bold text-xs sm:text-sm border border-[#e6a817]/50 shadow-[0_4px_0_#060d20] whitespace-nowrap"
                >
                  <MapIcon className="w-4 h-4 text-[#f59e0b]" />
                  <span>المراحل والتحديات</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    engineRef.current?.audio.click();
                    setActiveModal('characters');
                  }}
                  className="btn-arena flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-2xl bg-[#14224a] text-slate-100 font-bold text-xs sm:text-sm border border-[#e6a817]/40 shadow-[0_4px_0_#060d20] whitespace-nowrap"
                >
                  <Palette className="w-4 h-4" style={{ color: currentColor.secondaryColor }} />
                  <span>تخصيص البطل</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    engineRef.current?.audio.click();
                    setActiveModal('settings');
                  }}
                  className="btn-arena flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-2xl bg-[#14224a] text-slate-100 font-bold text-xs sm:text-sm border border-slate-600/60 shadow-[0_4px_0_#060d20] whitespace-nowrap"
                >
                  <Settings className="w-4 h-4 text-slate-300" />
                  <span>الإعدادات</span>
                </button>
              </div>

              {!isTouchDevice && (
                <p className="text-center text-[11px] font-bold text-slate-200 hud-arena px-3.5 py-1 rounded-xl">
                  WASD أو الأسهم للحركة · مسافة للقفز · Shift للاندفاع · Esc إيقاف
                </p>
              )}
            </div>
          </div>
        )}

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
      {(screen === 'playing' || screen === 'countdown') && (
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
            activeStageId === 'monster_mansion') && (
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
                  <span>جليد زلق</span>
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
                  <div
                    className={`hud-arena px-3 py-0.5 rounded-full text-[11px] font-extrabold flex items-center gap-1 border tabular-nums ${
                      (hud.mansionKeys ?? 0) >= (hud.mansionKeysTotal ?? 3)
                        ? 'text-emerald-300 border-emerald-400/60'
                        : 'text-amber-200 border-amber-400/50'
                    }`}
                  >
                    <KeyRound className="w-3 h-3" />
                    <span>
                      المفاتيح: {hud.mansionKeys ?? 0}/{hud.mansionKeysTotal ?? 3}
                    </span>
                  </div>
                  {hud.mansionHidden && (
                    <div className="hud-arena px-3 py-0.5 rounded-full text-[11px] font-extrabold text-emerald-300 flex items-center gap-1 border border-emerald-400/60">
                      <EyeOff className="w-3 h-3" />
                      <span>مختبئ!</span>
                    </div>
                  )}
                  {hud.monsterAlert && !hud.mansionHidden && (
                    <div className="hud-arena px-3 py-0.5 rounded-full text-[11px] font-extrabold text-rose-300 flex items-center gap-1 border border-rose-500/70">
                      <Eye className="w-3 h-3" />
                      <span>احذر! الوحش رآك</span>
                    </div>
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

          {settings.showTouchControls && screen === 'playing' && (
            <TouchControls
              dashCooldownRatio={hud.dashCooldownRatio}
              onMove={(x, y) => {
                if (!engineRef.current) return;
                engineRef.current.touchInput.moveX = x;
                engineRef.current.touchInput.moveY = y;
              }}
              onJumpStart={() => engineRef.current?.triggerJump()}
              onJumpEnd={() => engineRef.current?.releaseJump()}
              onDash={() => engineRef.current?.triggerDash()}
            />
          )}
        </div>
      )}

      {/* ================================================================ */}
      {/* PAUSE MODAL                                                       */}
      {/* ================================================================ */}
      {screen === 'paused' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#060d20]/75 p-3">
          <div className="panel-arena w-full max-w-sm rounded-3xl p-5 text-center max-h-[94%] overflow-y-auto">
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
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#060d20]/65 p-3">
          <div className="panel-arena w-full max-w-md rounded-3xl p-4 sm:p-5 text-center max-h-[95%] overflow-y-auto">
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

            {room && rankings.length > 0 && !teamResults.length && !effectiveFailedReason && (
              <div className="mb-3 px-3 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-200 text-xs font-extrabold">
                الفائز: {rankings[0].name} ({formatTime(rankings[0].finishTimeMs)})
              </div>
            )}

            <div className="rounded-2xl bg-[#0b1633] border border-[#e6a817]/50 py-2.5 px-4 mb-3 flex items-center justify-around gap-3">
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

      {activeModal === 'characters' && (
        <CharacterModal
          currentAppearance={settings.appearance}
          currentName={settings.playerName}
          onSave={(appearance, playerName) => updateSettings({ appearance, playerName })}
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

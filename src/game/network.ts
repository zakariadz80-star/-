import type {
  CharacterAppearance,
  ClientMessage,
  ConnectionState,
  MirrorTeamState,
  PlayerAnimState,
  RoomRankingEntry,
  RoomSnapshot,
  ServerMessage,
  TeamId,
  TeamResultEntry,
} from './types.ts';

const TOKEN_STORAGE_KEY = 'qafzat_alabtal_ws_token';

import type { ChallengeMode, DifficultyId, StageId } from './stages.ts';

export interface NetworkCallbacks {
  onWelcome?: (playerId: string) => void;
  onSessionResumed?: (playerId: string, room: RoomSnapshot | null) => void;
  onRoomState?: (room: RoomSnapshot) => void;
  onRoomError?: (messageAr: string) => void;
  onRoomLeft?: () => void;
  onPlayerUpdated?: (playerId: string, state: ServerMessage & { type: 'player:updated' }) => void;
  onPlayerLeft?: (playerId: string) => void;
  onMirrorState?: (mirrorStates: Record<TeamId, MirrorTeamState>) => void;
  onCountdown?: (
    stageId: StageId,
    difficulty: DifficultyId,
    mode: ChallengeMode,
    countdownEndsAt: number,
    raceStartedAt: number,
    targetPlayerCount: number
  ) => void;
  onRaceStart?: (raceStartedAt: number) => void;
  onRankings?: (rankings: RoomRankingEntry[], teamResults?: TeamResultEntry[]) => void;
  onConnectionState?: (state: ConnectionState) => void;
}

export class MultiplayerClient {
  private ws: WebSocket | null = null;
  private callbacks: NetworkCallbacks;
  private playerId: string | null = null;
  private reconnectToken: string | null = null;
  private pendingMessages: ClientMessage[] = [];
  private disposed = false;
  private hasConnectedOnce = false;
  private reconnectTimer: number | null = null;
  private serverClockOffsetMs = 0;

  constructor(callbacks: NetworkCallbacks) {
    this.callbacks = callbacks;
    try {
      this.reconnectToken = sessionStorage.getItem(TOKEN_STORAGE_KEY);
    } catch {
      this.reconnectToken = null;
    }
  }

  public getPlayerId(): string | null {
    return this.playerId;
  }

  public getServerTimeMs(): number {
    return Date.now() + this.serverClockOffsetMs;
  }

  public isConnected(): boolean {
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN;
  }

  private resolveWsUrl(): string {
    const win = window as unknown as { __QAFZAT_WS_URL__?: string };
    if (typeof win.__QAFZAT_WS_URL__ === 'string' && /^wss?:\/\//i.test(win.__QAFZAT_WS_URL__)) {
      return win.__QAFZAT_WS_URL__;
    }
    const envUrl = import.meta.env?.VITE_WS_URL as string | undefined;
    if (typeof envUrl === 'string' && /^wss?:\/\//i.test(envUrl.trim())) {
      return envUrl.trim();
    }
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${protocol}//${window.location.host}/ws`;
  }

  public connect(): void {
    if (this.disposed) return;
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    this.callbacks.onConnectionState?.(this.hasConnectedOnce ? 'reconnecting' : 'connecting');

    try {
      const ws = new WebSocket(this.resolveWsUrl());
      this.ws = ws;

      ws.onopen = () => {
        this.hasConnectedOnce = true;
        this.callbacks.onConnectionState?.('connected');
        // Resume existing room session if token exists
        if (this.reconnectToken) {
          ws.send(JSON.stringify({ type: 'session:resume', reconnectToken: this.reconnectToken }));
        }
        while (this.pendingMessages.length > 0) {
          const next = this.pendingMessages.shift();
          if (next) ws.send(JSON.stringify(next));
        }
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data) as ServerMessage;
          this.handleMessage(msg);
        } catch {
          // Ignore malformed packet
        }
      };

      ws.onclose = () => {
        this.ws = null;
        if (!this.disposed) {
          this.callbacks.onConnectionState?.(this.hasConnectedOnce ? 'reconnecting' : 'disconnected');
          this.reconnectTimer = window.setTimeout(() => this.connect(), 2000);
        }
      };

      ws.onerror = () => {
        // triggers onclose
      };
    } catch {
      this.callbacks.onConnectionState?.('disconnected');
    }
  }

  private syncClock(serverTimeMs?: number): void {
    if (typeof serverTimeMs === 'number' && Number.isFinite(serverTimeMs)) {
      this.serverClockOffsetMs = serverTimeMs - Date.now();
    }
  }

  private handleMessage(msg: ServerMessage): void {
    switch (msg.type) {
      case 'welcome':
        this.syncClock(msg.serverTimeMs);
        this.playerId = msg.playerId;
        if (!this.reconnectToken) {
          this.reconnectToken = msg.reconnectToken;
          try {
            sessionStorage.setItem(TOKEN_STORAGE_KEY, msg.reconnectToken);
          } catch {
            // ignore
          }
        }
        this.callbacks.onWelcome?.(msg.playerId);
        break;
      case 'session:resumed':
        this.syncClock(msg.serverTimeMs);
        this.playerId = msg.playerId;
        this.callbacks.onSessionResumed?.(msg.playerId, msg.room);
        break;
      case 'room:state':
        this.syncClock(msg.room.serverTimeMs);
        this.callbacks.onRoomState?.(msg.room);
        break;
      case 'room:error':
        this.callbacks.onRoomError?.(msg.messageAr);
        break;
      case 'room:left':
        this.callbacks.onRoomLeft?.();
        break;
      case 'player:updated':
        this.callbacks.onPlayerUpdated?.(msg.player.id, msg);
        break;
      case 'player:left':
        this.callbacks.onPlayerLeft?.(msg.playerId);
        break;
      case 'room:mirror_state':
        this.callbacks.onMirrorState?.(msg.mirrorStates);
        break;
      case 'room:countdown':
        this.syncClock(msg.serverTimeMs);
        this.callbacks.onCountdown?.(
          msg.stageId,
          msg.difficulty,
          msg.mode,
          msg.countdownEndsAt,
          msg.raceStartedAt,
          msg.targetPlayerCount
        );
        break;
      case 'room:race_start':
        this.syncClock(msg.serverTimeMs);
        this.callbacks.onRaceStart?.(msg.raceStartedAt);
        break;
      case 'room:rankings':
        this.callbacks.onRankings?.(msg.rankings, msg.teamResults);
        break;
    }
  }

  private send(msg: ClientMessage): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    } else if (msg.type !== 'player:state') {
      this.pendingMessages.push(msg);
      this.connect();
    }
  }

  public createRoom(
    roomName: string,
    name: string,
    appearance: CharacterAppearance,
    stageId: StageId,
    difficulty: DifficultyId,
    mode: ChallengeMode,
    targetPlayerCount?: number
  ): void {
    this.connect();
    this.send({
      type: 'room:create',
      roomName,
      name,
      appearance,
      stageId,
      difficulty,
      mode,
      targetPlayerCount,
    });
  }

  public joinRoom(code: string, name: string, appearance: CharacterAppearance): void {
    this.connect();
    this.send({ type: 'room:join', code: code.trim().toUpperCase(), name, appearance });
  }

  public leaveRoom(): void {
    this.send({ type: 'room:leave' });
  }

  public updateProfile(name: string, appearance: CharacterAppearance): void {
    if (this.isConnected()) {
      this.send({ type: 'room:update_profile', name, appearance });
    }
  }

  public configureRoom(
    stageId: StageId,
    difficulty: DifficultyId,
    mode: ChallengeMode,
    targetPlayerCount?: number
  ): void {
    if (this.isConnected()) {
      this.send({ type: 'room:configure', stageId, difficulty, mode, targetPlayerCount });
    }
  }

  public startRace(): void {
    this.send({ type: 'room:start' });
  }

  public resetRoom(): void {
    this.send({ type: 'room:reset' });
  }

  public sendPlayerState(state: {
    x: number;
    y: number;
    z: number;
    rotY: number;
    vx: number;
    vy: number;
    vz: number;
    anim: PlayerAnimState;
    progress: number;
  }): void {
    if (!this.isConnected()) return;
    this.send({ type: 'player:state', ...state });
  }

  public sendFinish(finishTimeMs: number): void {
    this.send({ type: 'player:finish', finishTimeMs });
  }

  public dispose(): void {
    this.disposed = true;
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
    }
    this.ws?.close();
    this.ws = null;
  }
}

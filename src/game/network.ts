import type {
  CharacterAppearance,
  ClientMessage,
  ConnectionState,
  MirrorTeamState,
  MultiplayerMode,
  PlayerAnimState,
  RoomRankingEntry,
  RoomSnapshot,
  ServerMessage,
  TeamId,
  TeamResultEntry,
} from './types.ts';
import type { ChallengeMode, DifficultyId, StageId } from './stages.ts';
import type { LanHostController } from './lanBridge.ts';
import type { PartyActionPayload, PartyMatchState } from './partyTypes.ts';
import type { SquidActionPayload, SquidTournamentState } from './squidTypes.ts';
import type { SharedBalloonActionPayload, SharedBalloonMatchState } from './sharedBalloonTypes.ts';
import type { EmoteEventPayload, EmoteId } from './emotes.ts';
import type { QuickSoundEventPayload, QuickSoundId } from './quickSounds.ts';

const ONLINE_TOKEN_STORAGE_KEY = 'qafzat_alabtal_ws_token';
const LAN_TOKEN_STORAGE_KEY = 'qafzat_alabtal_lan_token';

type TransportKind = 'online' | 'lan_client' | 'lan_host';

export interface NetworkCallbacks {
  onWelcome?: (playerId: string) => void;
  onSessionResumed?: (playerId: string, room: RoomSnapshot | null) => void;
  onRoomState?: (room: RoomSnapshot) => void;
  onRoomError?: (messageAr: string) => void;
  onRoomLeft?: () => void;
  onPlayerUpdated?: (playerId: string, state: ServerMessage & { type: 'player:updated' }) => void;
  onPlayerLeft?: (playerId: string) => void;
  onMirrorState?: (mirrorStates: Record<TeamId, MirrorTeamState>) => void;
  onBalloonPuff?: (playerId: string, dirX: number, dirZ: number, power: number) => void;
  onMansionKey?: (playerId: string, keyId: string, collectedKeys: string[]) => void;
  onCountdown?: (
    stageId: StageId,
    difficulty: DifficultyId,
    mode: ChallengeMode,
    countdownEndsAt: number,
    raceStartedAt: number,
    targetPlayerCount: number
  ) => void;
  onRaceStart?: (raceStartedAt: number) => void;
  onPartyState?: (partyState: PartyMatchState) => void;
  onSquidState?: (squidState: SquidTournamentState) => void;
  onSharedBalloonState?: (balloonState: SharedBalloonMatchState) => void;
  onPlayerPunch?: (
    playerId: string,
    x: number,
    y: number,
    z: number,
    dirX: number,
    dirZ: number
  ) => void;
  onRankings?: (rankings: RoomRankingEntry[], teamResults?: TeamResultEntry[]) => void;
  onEmote?: (payload: EmoteEventPayload) => void;
  onQuickSound?: (payload: QuickSoundEventPayload) => void;
  onConnectionState?: (state: ConnectionState) => void;
}

export class MultiplayerClient {
  private ws: WebSocket | null = null;
  private localHostHandle: { send: (json: string) => void; close: () => void } | null = null;
  private transportKind: TransportKind = 'online';
  private customLanWsUrl: string | null = null;
  private callbacks: NetworkCallbacks;
  private playerId: string | null = null;
  private onlineToken: string | null = null;
  private lanToken: string | null = null;
  private pendingMessages: ClientMessage[] = [];
  private disposed = false;
  private manualDisconnect = false;
  private hasConnectedOnce = false;
  private reconnectTimer: number | null = null;
  private serverClockOffsetMs = 0;

  constructor(callbacks: NetworkCallbacks) {
    this.callbacks = callbacks;
    try {
      this.onlineToken = sessionStorage.getItem(ONLINE_TOKEN_STORAGE_KEY);
      this.lanToken = sessionStorage.getItem(LAN_TOKEN_STORAGE_KEY);
    } catch {
      this.onlineToken = null;
      this.lanToken = null;
    }
  }

  public getMode(): MultiplayerMode {
    return this.transportKind === 'online' ? 'online' : 'lan';
  }

  public isLanHost(): boolean {
    return this.transportKind === 'lan_host';
  }

  public getPlayerId(): string | null {
    return this.playerId;
  }

  public getServerTimeMs(): number {
    return Date.now() + this.serverClockOffsetMs;
  }

  public isConnected(): boolean {
    if (this.transportKind === 'lan_host') {
      return this.localHostHandle !== null;
    }
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN;
  }

  private getActiveToken(): string | null {
    return this.transportKind === 'online' ? this.onlineToken : this.lanToken;
  }

  private setActiveToken(token: string): void {
    if (this.transportKind === 'online') {
      this.onlineToken = token;
      try {
        sessionStorage.setItem(ONLINE_TOKEN_STORAGE_KEY, token);
      } catch {
        // ignore
      }
    } else {
      this.lanToken = token;
      try {
        sessionStorage.setItem(LAN_TOKEN_STORAGE_KEY, token);
      } catch {
        // ignore
      }
    }
  }

  private clearActiveToken(): void {
    if (this.transportKind === 'online') {
      this.onlineToken = null;
      try {
        sessionStorage.removeItem(ONLINE_TOKEN_STORAGE_KEY);
      } catch {
        // ignore
      }
    } else {
      this.lanToken = null;
      try {
        sessionStorage.removeItem(LAN_TOKEN_STORAGE_KEY);
      } catch {
        // ignore
      }
    }
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private tearDownTransport(): void {
    this.clearReconnectTimer();
    this.pendingMessages = [];
    this.playerId = null;
    if (this.localHostHandle) {
      const h = this.localHostHandle;
      this.localHostHandle = null;
      h.close();
    }
    if (this.ws) {
      const oldWs = this.ws;
      this.ws = null;
      oldWs.onopen = null;
      oldWs.onmessage = null;
      oldWs.onclose = null;
      oldWs.onerror = null;
      try {
        oldWs.close();
      } catch {
        // ignore
      }
    }
  }

  /**
   * Switch back to the live Online WebSocket server (wss://...).
   */
  public setOnlineMode(): void {
    if (this.transportKind === 'online' && !this.manualDisconnect) return;
    this.manualDisconnect = true;
    this.tearDownTransport();
    this.transportKind = 'online';
    this.customLanWsUrl = null;
    this.hasConnectedOnce = false;
    this.manualDisconnect = false;
    this.callbacks.onConnectionState?.('disconnected');
  }

  /**
   * Switch to LAN client mode connecting to a Host phone's Hotspot WebSocket URL.
   */
  public setLanClientMode(wsUrl: string): void {
    this.manualDisconnect = true;
    this.tearDownTransport();
    this.transportKind = 'lan_client';
    this.customLanWsUrl = wsUrl;
    this.hasConnectedOnce = false;
    this.manualDisconnect = false;
    this.serverClockOffsetMs = 0;
    // Fresh LAN session avoids colliding with a previous Hotspot host's token
    this.clearActiveToken();
  }

  /**
   * Attach directly in-process to the Host phone's LanServerCore (zero latency).
   */
  public attachLanHost(hostController: LanHostController): void {
    this.manualDisconnect = true;
    this.tearDownTransport();
    this.transportKind = 'lan_host';
    this.customLanWsUrl = null;
    this.hasConnectedOnce = true;
    this.manualDisconnect = false;
    this.serverClockOffsetMs = 0;
    this.playerId = null;
    this.clearActiveToken();

    this.localHostHandle = hostController.attachLocalClient((jsonPayload) => {
      try {
        const msg = JSON.parse(jsonPayload) as ServerMessage;
        this.handleMessage(msg);
      } catch {
        // ignore malformed packet
      }
    });
    this.callbacks.onConnectionState?.('connected');
  }

  public disconnect(): void {
    this.manualDisconnect = true;
    this.tearDownTransport();
    this.callbacks.onConnectionState?.('disconnected');
  }

  private resolveWsUrl(): string {
    if (this.transportKind === 'lan_client' && this.customLanWsUrl) {
      return this.customLanWsUrl;
    }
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
    if (this.disposed || this.manualDisconnect) return;
    if (this.transportKind === 'lan_host') return;
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    const url = this.resolveWsUrl();
    this.callbacks.onConnectionState?.(this.hasConnectedOnce ? 'reconnecting' : 'connecting');

    try {
      const ws = new WebSocket(url);
      this.ws = ws;

      ws.onopen = () => {
        if (this.ws !== ws) return;
        this.hasConnectedOnce = true;
        this.callbacks.onConnectionState?.('connected');
        const token = this.getActiveToken();
        if (token) {
          ws.send(JSON.stringify({ type: 'session:resume', reconnectToken: token }));
        }
        while (this.pendingMessages.length > 0) {
          const next = this.pendingMessages.shift();
          if (next) ws.send(JSON.stringify(next));
        }
      };

      ws.onmessage = (event) => {
        if (this.ws !== ws) return;
        try {
          const msg = JSON.parse(event.data) as ServerMessage;
          this.handleMessage(msg);
        } catch {
          // Ignore malformed packet
        }
      };

      ws.onclose = () => {
        if (this.ws !== ws) return;
        this.ws = null;
        if (!this.disposed && !this.manualDisconnect) {
          if (this.transportKind === 'lan_client' && !this.hasConnectedOnce) {
            this.callbacks.onConnectionState?.('disconnected');
            this.callbacks.onRoomError?.(
              'تعذّر الاتصال بخادم Hotspot على هذا العنوان. تأكد من اتصالك بشبكة المضيف وصحة عنوان IP والمنفذ.'
            );
            return;
          }
          this.callbacks.onConnectionState?.(this.hasConnectedOnce ? 'reconnecting' : 'disconnected');
          this.reconnectTimer = window.setTimeout(() => this.connect(), 2000);
        }
      };

      ws.onerror = () => {
        // triggers onclose
      };
    } catch {
      this.callbacks.onConnectionState?.('disconnected');
      if (this.transportKind === 'lan_client') {
        this.callbacks.onRoomError?.('عنوان IP المحلي غير صالح. مثال صحيح: 192.168.43.1:8787');
      }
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
        if (!this.getActiveToken() && this.transportKind !== 'lan_host') {
          this.setActiveToken(msg.reconnectToken);
        }
        // Flush any queued messages for in-process LAN host once playerId is assigned
        if (this.transportKind === 'lan_host' && this.localHostHandle) {
          while (this.pendingMessages.length > 0) {
            const next = this.pendingMessages.shift();
            if (next) this.localHostHandle.send(JSON.stringify(next));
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
      case 'room:balloon_puff':
        this.callbacks.onBalloonPuff?.(msg.playerId, msg.dirX, msg.dirZ, msg.power);
        break;
      case 'room:mansion_key':
        this.callbacks.onMansionKey?.(msg.playerId, msg.keyId, msg.collectedKeys);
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
      case 'room:party_state':
        this.callbacks.onPartyState?.(msg.partyState);
        break;
      case 'room:squid_state':
        this.callbacks.onSquidState?.(msg.squidState);
        break;
      case 'room:balloon_state':
        this.callbacks.onSharedBalloonState?.(msg.balloonState);
        break;
      case 'room:player_punch':
        this.callbacks.onPlayerPunch?.(
          msg.playerId,
          msg.x,
          msg.y,
          msg.z,
          msg.dirX,
          msg.dirZ
        );
        break;
      case 'room:emote':
        this.callbacks.onEmote?.({
          eventId: msg.eventId,
          playerId: msg.playerId,
          playerName: msg.playerName,
          emoteId: msg.emoteId,
          sentAtMs: msg.sentAtMs,
        });
        break;
      case 'room:sound_play':
        this.callbacks.onQuickSound?.({
          eventId: msg.eventId,
          playerId: msg.playerId,
          playerName: msg.playerName,
          soundId: msg.soundId,
          sentAtMs: msg.sentAtMs,
        });
        break;
      case 'room:rankings':
        this.callbacks.onRankings?.(msg.rankings, msg.teamResults);
        break;
    }
  }

  private send(msg: ClientMessage): void {
    if (this.transportKind === 'lan_host') {
      if (this.localHostHandle && this.playerId) {
        this.localHostHandle.send(JSON.stringify(msg));
      } else if (msg.type !== 'player:state') {
        this.pendingMessages.push(msg);
      }
      return;
    }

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
    this.manualDisconnect = false;
    if (this.transportKind !== 'lan_host') {
      this.connect();
    }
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
    this.manualDisconnect = false;
    if (this.transportKind !== 'lan_host') {
      this.connect();
    }
    this.send({ type: 'room:join', code: code.trim().toUpperCase(), name, appearance });
  }

  public leaveRoom(): void {
    if (this.isConnected()) {
      this.send({ type: 'room:leave' });
    } else {
      this.callbacks.onRoomLeft?.();
    }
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

  public sendBalloonPuff(dirX: number, dirZ: number, power = 1): void {
    if (!this.isConnected()) return;
    this.send({ type: 'balloon:puff', dirX, dirZ, power });
  }

  public sendMansionKey(keyId: string): void {
    if (!this.isConnected()) return;
    this.send({ type: 'mansion:key', keyId });
  }

  public sendPunch(dirX: number, dirZ: number): void {
    if (!this.isConnected()) return;
    this.send({ type: 'player:punch', dirX, dirZ });
  }

  public sendPartyAction(payload: PartyActionPayload): void {
    if (!this.isConnected()) return;
    this.send({ type: 'party:action', ...payload });
  }

  public startSquidTournament(startAtRound = 0, singleRound = false): void {
    this.send({ type: 'squid:start', startAtRound, singleRound });
  }

  public sendSquidAction(payload: SquidActionPayload): void {
    if (!this.isConnected()) return;
    this.send({ type: 'squid:action', ...payload });
  }

  public sendSharedBalloonAction(payload: SharedBalloonActionPayload): void {
    if (!this.isConnected()) return;
    this.send({ type: 'balloon:action', ...payload });
  }

  public sendEmote(emoteId: EmoteId, eventId: string): void {
    if (!this.isConnected()) return;
    this.send({ type: 'emote:send', emoteId, eventId });
  }

  public sendQuickSound(soundId: QuickSoundId, eventId: string): void {
    if (!this.isConnected()) return;
    this.send({ type: 'sound:play', soundId, eventId });
  }

  public dispose(): void {
    this.disposed = true;
    this.manualDisconnect = true;
    this.tearDownTransport();
  }
}

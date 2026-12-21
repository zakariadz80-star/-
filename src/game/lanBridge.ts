import { LAN_DEFAULT_PORT, LanServerCore } from './lanServerCore.ts';

interface AndroidLanServerNative {
  startServer: (port: number) => boolean;
  stopServer: () => void;
  isRunning: () => boolean;
  getPort: () => number;
  getLocalIp: () => string;
  isIpDetected?: () => boolean;
  getLastError?: () => string;
  getClientCount: () => number;
  sendToClient: (clientId: string, jsonPayload: string) => void;
  broadcast: (jsonPayload: string) => void;
}

interface LanBridgeCallbacks {
  onOpen: (clientId: string) => void;
  onMessage: (clientId: string, jsonPayload: string) => void;
  onClose: (clientId: string) => void;
}

declare global {
  interface Window {
    AndroidLanServer?: AndroidLanServerNative;
    __qafzatLanBridge?: LanBridgeCallbacks;
  }
}

export interface ParsedLanEndpoint {
  host: string;
  port: number;
  wsUrl: string;
  displayAddress: string;
}

const LOCAL_HOST_CLIENT_ID = '__local_host__';

export function isNativeLanHostAvailable(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.AndroidLanServer === 'object' &&
    window.AndroidLanServer !== null &&
    typeof window.AndroidLanServer.startServer === 'function'
  );
}

export function getNativeLanIp(): string {
  try {
    const ip = window.AndroidLanServer?.getLocalIp?.();
    if (ip && /^\d{1,3}(\.\d{1,3}){3}$/.test(ip.trim())) {
      return ip.trim();
    }
  } catch {
    // ignore
  }
  return '192.168.43.1';
}

export function isNativeLanIpDetected(): boolean {
  try {
    const fn = window.AndroidLanServer?.isIpDetected;
    if (typeof fn === 'function') {
      return Boolean(fn.call(window.AndroidLanServer));
    }
    const ip = window.AndroidLanServer?.getLocalIp?.();
    return Boolean(ip && /^\d{1,3}(\.\d{1,3}){3}$/.test(ip.trim()));
  } catch {
    return false;
  }
}

export function getNativeLanLastError(): string {
  try {
    const raw = window.AndroidLanServer?.getLastError?.();
    return typeof raw === 'string' ? raw.trim() : '';
  } catch {
    return '';
  }
}

function formatLanStartErrorAr(port: number, rawDetail: string): string {
  const detail = rawDetail.trim();
  const lower = detail.toLowerCase();

  if (!detail) {
    return `تعذّر تشغيل خادم Hotspot المحلي على المنفذ ${port} (لم يبلّغ النظام عن سبب محدد). أغلق التطبيق تماماً ثم افتحه وتأكد من تشغيل نقطة الاتصال (Hotspot).`;
  }
  if (lower.includes('bindexception') || lower.includes('address already in use') || lower.includes('eaddrinuse')) {
    return `تعذّر تشغيل الخادم المحلي لأن المنفذ ${port} مستخدم حالياً (${detail}). أغلق أي نسخة أخرى من اللعبة ثم أعد المحاولة.`;
  }
  if (lower.includes('securityexception') || lower.includes('permission') || lower.includes('eacces')) {
    return `رفض النظام صلاحية فتح الخادم المحلي على المنفذ ${port} (${detail}). تأكد من تثبيت أحدث نسخة APK بصلاحيات الشبكة.`;
  }
  if (lower.includes('not initialized') || lower.includes('null')) {
    return `خادم Android المحلي غير مهيّأ بعد (${detail}). أغلق التطبيق وافتحه مرة أخرى ثم جرّب إنشاء الغرفة.`;
  }
  return `تعذّر تشغيل خادم Hotspot المحلي على المنفذ ${port}. السبب: ${detail}`;
}

/**
 * Parses user-entered Hotspot/LAN address:
 * - "192.168.43.1"           -> ws://192.168.43.1:8787/ws
 * - "192.168.43.1:8787"      -> ws://192.168.43.1:8787/ws
 * - "ws://192.168.43.1:9000" -> ws://192.168.43.1:9000/ws
 * - "ws://192.168.43.1:8787/ws" -> ws://192.168.43.1:8787/ws
 */
export function parseLanEndpoint(
  rawInput: string,
  defaultPort: number = LAN_DEFAULT_PORT
): ParsedLanEndpoint | null {
  const cleaned = String(rawInput || '').trim();
  if (!cleaned) return null;

  let candidate = cleaned;
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(candidate)) {
    candidate = `ws://${candidate}`;
  } else if (/^https?:\/\//i.test(candidate)) {
    candidate = candidate.replace(/^https?:\/\//i, 'ws://');
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'ws:' && parsed.protocol !== 'wss:') {
    return null;
  }

  const host = parsed.hostname.trim();
  if (!host || !/^[a-zA-Z0-9._-]+$|^\[[0-9a-fA-F:]+\]$/.test(host)) {
    return null;
  }

  const portNum = parsed.port ? Number(parsed.port) : defaultPort;
  if (!Number.isInteger(portNum) || portNum < 1 || portNum > 65535) {
    return null;
  }

  const path = parsed.pathname && parsed.pathname !== '/' ? parsed.pathname : '/ws';
  const wsUrl = `${parsed.protocol}//${host}:${portNum}${path}`;
  return {
    host,
    port: portNum,
    wsUrl,
    displayAddress: `${host}:${portNum}`,
  };
}

/**
 * Coordinates the Host phone's embedded Android WebSocket server (AndroidLanServer)
 * with the pure TypeScript LanServerCore room/race engine, while allowing the Host
 * player itself to connect with zero latency via in-process loopback.
 */
export class LanHostController {
  private core: LanServerCore;
  private native: AndroidLanServerNative | null;
  private port: number;
  private localIp: string;
  private running = false;
  private localClientListener: ((jsonPayload: string) => void) | null = null;

  constructor(port: number = LAN_DEFAULT_PORT) {
    this.native = isNativeLanHostAvailable() ? window.AndroidLanServer! : null;
    this.port = port;
    this.localIp = this.native ? getNativeLanIp() : '192.168.43.1';

    this.core = new LanServerCore(
      {
        send: (clientId, payloadJson) => {
          if (clientId === LOCAL_HOST_CLIENT_ID) {
            this.localClientListener?.(payloadJson);
            return;
          }
          try {
            this.native?.sendToClient(clientId, payloadJson);
          } catch {
            // ignore closed socket race
          }
        },
      },
      this.localIp,
      this.port
    );
  }

  public start(): {
    ok: boolean;
    ip: string;
    port: number;
    ipDetected: boolean;
    nativeServerActive: boolean;
    errorAr?: string;
    errorDetail?: string;
  } {
    if (this.running) {
      return {
        ok: true,
        ip: this.localIp,
        port: this.port,
        ipDetected: isNativeLanIpDetected(),
        nativeServerActive: Boolean(this.native),
      };
    }

    if (!this.native) {
      return {
        ok: false,
        ip: this.localIp,
        port: this.port,
        ipDetected: false,
        nativeServerActive: false,
        errorDetail: 'AndroidLanServer bridge missing',
        errorAr:
          'لا يمكن تشغيل خادم Hotspot المحلي لأن جسر خادم Android (AndroidLanServer) غير متوفر. ثبّت أحدث نسخة APK من اللعبة على هاتف Android ثم أعد المحاولة (داخل المتصفح يمكنك الانضمام فقط عبر IP).',
      };
    }

    window.__qafzatLanBridge = {
      onOpen: (clientId: string) => {
        this.core.handleClientOpen(clientId);
      },
      onMessage: (clientId: string, jsonPayload: string) => {
        this.core.handleClientMessage(clientId, jsonPayload);
      },
      onClose: (clientId: string) => {
        this.core.handleClientClose(clientId);
      },
    };

    try {
      const started = this.native.startServer(this.port);
      if (!started) {
        const rawErr = getNativeLanLastError();
        delete window.__qafzatLanBridge;
        return {
          ok: false,
          ip: this.localIp,
          port: this.port,
          ipDetected: false,
          nativeServerActive: false,
          errorDetail: rawErr || 'startServer returned false',
          errorAr: formatLanStartErrorAr(this.port, rawErr),
        };
      }
      this.localIp = getNativeLanIp();
      const detected = isNativeLanIpDetected();
      this.port = this.native.getPort() || this.port;
      this.core.setHostEndpoint(this.localIp, this.port);
      this.running = true;
      return {
        ok: true,
        ip: this.localIp,
        port: this.port,
        ipDetected: detected,
        nativeServerActive: true,
      };
    } catch (err) {
      const msg = err instanceof Error ? `${err.name}: ${err.message}` : String(err || '');
      const rawErr = getNativeLanLastError() || msg;
      delete window.__qafzatLanBridge;
      return {
        ok: false,
        ip: this.localIp,
        port: this.port,
        ipDetected: false,
        nativeServerActive: false,
        errorDetail: rawErr,
        errorAr: formatLanStartErrorAr(this.port, rawErr),
      };
    }
  }

  public refreshIp(): string {
    if (this.native) {
      this.localIp = getNativeLanIp();
      this.core.setHostEndpoint(this.localIp, this.port);
    }
    return this.localIp;
  }

  public getEndpoint(): { ip: string; port: number } {
    return { ip: this.localIp, port: this.port };
  }

  public attachLocalClient(onServerMessage: (jsonPayload: string) => void): {
    send: (jsonPayload: string) => void;
    close: () => void;
  } {
    this.localClientListener = onServerMessage;
    // Defer welcome slightly so caller finishes wiring state
    queueMicrotask(() => {
      if (this.localClientListener === onServerMessage) {
        this.core.handleClientOpen(LOCAL_HOST_CLIENT_ID);
      }
    });
    return {
      send: (jsonPayload: string) => {
        this.core.handleClientMessage(LOCAL_HOST_CLIENT_ID, jsonPayload);
      },
      close: () => {
        if (this.localClientListener === onServerMessage) {
          this.localClientListener = null;
          this.core.handleClientClose(LOCAL_HOST_CLIENT_ID);
        }
      },
    };
  }

  public isRunning(): boolean {
    return this.running;
  }

  public stop(): void {
    this.running = false;
    this.localClientListener = null;
    try {
      this.native?.stopServer();
    } catch {
      // ignore
    }
    if (typeof window !== 'undefined' && window.__qafzatLanBridge) {
      delete window.__qafzatLanBridge;
    }
    this.core.dispose();
  }
}

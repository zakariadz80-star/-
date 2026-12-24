import { useEffect, useState } from 'react';
import { Globe, Wifi, X } from 'lucide-react';
import type { MultiplayerMode } from '../game/types.ts';
import { parseLanEndpoint } from '../game/lanBridge.ts';

interface JoinRoomModalProps {
  mpMode?: MultiplayerMode;
  initialCode?: string;
  initialHostAddress?: string;
  errorMessage: string | null;
  onJoin: (code: string, hostAddress?: string) => void;
  onClose: () => void;
}

export function JoinRoomModal({
  mpMode = 'online',
  initialCode = '',
  initialHostAddress = '192.168.43.1:8787',
  errorMessage,
  onJoin,
  onClose,
}: JoinRoomModalProps) {
  const isLan = mpMode === 'lan';
  const [code, setCode] = useState(initialCode.toUpperCase());
  const [hostAddress, setHostAddress] = useState(initialHostAddress);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (initialCode) setCode(initialCode.toUpperCase());
  }, [initialCode]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    if (isLan) {
      const parsed = parseLanEndpoint(hostAddress);
      if (!parsed) {
        setLocalError('أدخل عنوان IP صحيح للمضيف مثل 192.168.43.1:8787');
        return;
      }
      // Allow blank code on Hotspot (auto-joins host's active room) or valid 3-6 char code
      if (code.trim().length > 0 && code.trim().length < 3) {
        setLocalError('أدخل رمز الغرفة كاملاً أو اتركه فارغاً للانضمام لغرفة المضيف النشطة.');
        return;
      }
      onJoin(code.trim().toUpperCase(), parsed.wsUrl);
      return;
    }

    if (code.trim().length < 3) return;
    onJoin(code.trim().toUpperCase());
  };

  const shownError = localError || errorMessage;

  return (
    <div className="modal-backdrop absolute inset-0 z-40 flex items-center justify-center bg-[#060d20]/82 p-2 sm:p-3">
      <form
        onSubmit={handleSubmit}
        className="panel-arena modal-card menu-scroll w-full max-w-md rounded-3xl p-3.5 sm:p-5 text-right"
      >
        <div className="flex items-center justify-between gap-4 mb-3">
          <div>
            <h2 className="font-display text-2xl font-extrabold text-white">
              {isLan ? 'انضمام لغرفة Hotspot' : 'انضم إلى غرفة'}
            </h2>
            <div className="mt-1 inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-lg bg-[#0b1633] border border-slate-700 text-slate-200">
              {isLan ? (
                <>
                  <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                  <span>محلي (LAN / Hotspot)</span>
                </>
              ) : (
                <>
                  <Globe className="w-3.5 h-3.5 text-sky-400" />
                  <span>عبر الإنترنت (Online)</span>
                </>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="btn-arena flex items-center justify-center w-10 h-10 rounded-full bg-slate-800 text-slate-200 border border-slate-600 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isLan && (
          <label className="block mb-3.5">
            <span className="block text-xs font-bold text-emerald-300 mb-1">
              عنوان IP للمضيف (Hotspot)
            </span>
            <input
              type="text"
              dir="ltr"
              autoFocus={isLan}
              value={hostAddress}
              onChange={(e) => {
                setHostAddress(e.target.value);
                setLocalError(null);
              }}
              placeholder="192.168.43.1:8787"
              className="w-full text-center font-display text-lg font-extrabold rounded-2xl border-2 border-emerald-600/70 bg-[#0b1633] py-2.5 px-4 text-emerald-300 placeholder:text-slate-600 focus:border-emerald-400 focus:outline-none"
            />
          </label>
        )}

        <p className="text-xs sm:text-sm text-slate-300 mb-2">
          {isLan
            ? 'أدخل رمز الغرفة الظاهر عند المضيف (أو اتركه فارغاً للانضمام المباشر):'
            : 'أدخل رمز الغرفة المكون من 5 أحرف للانضمام إلى أصدقائك'}
        </p>

        <input
          type="text"
          maxLength={6}
          dir="ltr"
          autoFocus={!isLan}
          value={code}
          onChange={(e) => {
            setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''));
            setLocalError(null);
          }}
          placeholder="ABCDE"
          className="w-full text-center tracking-[0.28em] font-display text-2xl font-extrabold rounded-2xl border-2 border-slate-600 bg-[#0b1633] py-2.5 px-4 text-[#f59e0b] placeholder:text-slate-600 focus:border-[#ea580c] focus:outline-none"
        />

        {shownError && (
          <p className="mt-3 text-xs sm:text-sm font-bold text-[#fb7185] text-center">
            {shownError}
          </p>
        )}

        <div className="flex items-center gap-3 mt-5">
          <button
            type="button"
            onClick={onClose}
            className="btn-arena flex-1 py-2.5 rounded-xl bg-slate-800 text-slate-200 font-bold text-sm border border-slate-600"
          >
            إلغاء
          </button>
          <button
            type="submit"
            disabled={!isLan && code.trim().length < 3}
            className="btn-arena flex-1 py-2.5 rounded-xl bg-[#059669] text-white font-display font-extrabold text-base border-2 border-[#022c22] shadow-[0_4px_0_#022c22] disabled:opacity-50"
          >
            انضمام
          </button>
        </div>
      </form>
    </div>
  );
}

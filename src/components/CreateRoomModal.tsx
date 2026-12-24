import { useState } from 'react';
import { AlertCircle, Globe, Wifi, X } from 'lucide-react';
import type { MultiplayerMode } from '../game/types.ts';

interface CreateRoomModalProps {
  defaultPlayerName: string;
  mpMode?: MultiplayerMode;
  nativeLanHostAvailable?: boolean;
  errorMessage?: string | null;
  onCreate: (roomName: string) => void;
  onClose: () => void;
}

export function CreateRoomModal({
  defaultPlayerName,
  mpMode = 'online',
  nativeLanHostAvailable = true,
  errorMessage,
  onCreate,
  onClose,
}: CreateRoomModalProps) {
  const [roomName, setRoomName] = useState(`بطولة ${defaultPlayerName}`.slice(0, 26));
  const isLan = mpMode === 'lan';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCreate(roomName.trim() || `غرفة ${defaultPlayerName}`);
  };

  return (
    <div className="modal-backdrop absolute inset-0 z-40 flex items-center justify-center bg-[#060d20]/82 p-2 sm:p-3">
      <form
        onSubmit={handleSubmit}
        className="panel-arena modal-card menu-scroll w-full max-w-md rounded-3xl p-3.5 sm:p-5 text-right"
      >
        <div className="flex items-center justify-between gap-4 mb-3">
          <div>
            <h2 className="font-display text-2xl font-extrabold text-white">
              {isLan ? 'إنشاء غرفة Hotspot محلية' : 'إنشاء غرفة جديدة'}
            </h2>
            <div className="mt-1 inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-lg bg-[#0b1633] border border-slate-700 text-slate-200">
              {isLan ? (
                <>
                  <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                  <span>محلي (LAN / Hotspot) · بدون إنترنت · 2–8 لاعبين</span>
                </>
              ) : (
                <>
                  <Globe className="w-3.5 h-3.5 text-sky-400" />
                  <span>عبر الإنترنت (Online) · حتى 12 لاعباً</span>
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

        <label className="block mb-4">
          <span className="block text-sm font-bold text-slate-200 mb-1.5">اسم الغرفة</span>
          <input
            type="text"
            maxLength={28}
            autoFocus
            value={roomName}
            onChange={(e) => setRoomName(e.target.value)}
            placeholder="مثال: سباق الأبطال"
            className="w-full rounded-2xl border-2 border-slate-600 bg-[#0b1633] py-2.5 px-4 text-base font-bold text-white focus:border-[#f59e0b] focus:outline-none"
          />
        </label>

        {isLan && (
          <p className="mb-4 text-xs text-emerald-200 bg-emerald-950/50 border border-emerald-500/30 rounded-xl px-3 py-2">
            سيتم تشغيل خادم محلي على هاتفك على المنفذ 8787، وسيظهر عنوان IP ورمز الغرفة في شاشة
            الانتظار لتشاركه مع أصدقائك المتصلين بشبكة Hotspot بدون إنترنت.
          </p>
        )}

        {isLan && !nativeLanHostAvailable && !errorMessage && (
          <div className="mb-3 flex items-start gap-2 rounded-xl bg-amber-500/15 border border-amber-400/45 px-3 py-2.5 text-xs font-bold text-amber-200 leading-relaxed">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              جسر خادم Android المحلي (AndroidLanServer) غير متوفر حالياً. اضغط «تشغيل الخادم
              والإنشاء» لإعادة الفحص أو تأكد من تثبيت أحدث نسخة APK على هاتف Android.
            </span>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="mb-3 flex items-start gap-2 rounded-xl bg-rose-950/75 border border-rose-400/55 px-3 py-2.5 text-xs font-bold text-rose-100 leading-relaxed"
          >
            <AlertCircle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
            <div className="text-right">
              <div className="text-rose-200 font-extrabold mb-0.5">
                {isLan ? 'تعذّر إنشاء الغرفة المحلية' : 'تعذّر إنشاء الغرفة'}
              </div>
              <div className="select-text break-words">{errorMessage}</div>
            </div>
          </div>
        )}

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="btn-arena flex-1 py-2.5 rounded-xl bg-slate-800 text-slate-200 font-bold text-sm border border-slate-600"
          >
            إلغاء
          </button>
          <button
            type="submit"
            className={`btn-arena flex-1 py-2.5 rounded-xl text-white font-display font-extrabold text-base border-2 ${
              isLan
                ? 'bg-[#059669] border-[#022c22] shadow-[0_4px_0_#022c22]'
                : 'bg-[#ea580c] border-[#7c2d12] shadow-[0_4px_0_#7c2d12]'
            }`}
          >
            {isLan ? 'تشغيل الخادم والإنشاء' : 'إنشاء الغرفة'}
          </button>
        </div>
      </form>
    </div>
  );
}

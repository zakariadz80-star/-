import { useState } from 'react';
import { Globe, LogIn, Plus, RefreshCw, Wifi, X, Info } from 'lucide-react';
import type { MultiplayerMode } from '../game/types.ts';

interface MultiplayerMenuModalProps {
  initialMode?: MultiplayerMode;
  nativeLanHostAvailable: boolean;
  onRefreshNativeLan?: () => boolean;
  onCreateRoom: (mode: MultiplayerMode) => void;
  onJoinRoom: (mode: MultiplayerMode) => void;
  onClose: () => void;
}

export function MultiplayerMenuModal({
  initialMode = 'online',
  nativeLanHostAvailable,
  onRefreshNativeLan,
  onCreateRoom,
  onJoinRoom,
  onClose,
}: MultiplayerMenuModalProps) {
  const [selectedMode, setSelectedMode] = useState<MultiplayerMode>(initialMode);

  return (
    <div className="modal-backdrop absolute inset-0 z-40 flex items-center justify-center bg-[#060d20]/82 p-2 sm:p-3">
      <div className="panel-arena modal-card menu-scroll w-full max-w-lg rounded-3xl p-3.5 sm:p-5 text-right">
        <div className="flex items-center justify-between gap-4 mb-3">
          <h2 className="font-display text-2xl font-extrabold text-white">اللعب الجماعي</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="btn-arena flex items-center justify-center w-10 h-10 rounded-full bg-slate-800 text-slate-200 border border-slate-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Tabs: Online vs Local Hotspot LAN */}
        <div className="grid grid-cols-2 gap-2.5 mb-4">
          <button
            type="button"
            onClick={() => setSelectedMode('online')}
            className={`btn-arena flex flex-col items-center justify-center gap-1.5 py-3 px-3 rounded-2xl border-2 transition-colors ${
              selectedMode === 'online'
                ? 'bg-[#1e3a8a] border-[#f59e0b] text-white shadow-[0_4px_0_#0b1633]'
                : 'bg-[#0b1633] border-slate-700 text-slate-300'
            }`}
          >
            <Globe className="w-5 h-5 text-sky-300" />
            <span className="font-display font-extrabold text-sm">عبر الإنترنت</span>
            <span className="text-[10px] font-bold text-slate-300">Online · حتى 12 لاعباً</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedMode('lan');
              onRefreshNativeLan?.();
            }}
            className={`btn-arena flex flex-col items-center justify-center gap-1.5 py-3 px-3 rounded-2xl border-2 transition-colors ${
              selectedMode === 'lan'
                ? 'bg-[#065f46] border-[#10b981] text-white shadow-[0_4px_0_#022c22]'
                : 'bg-[#0b1633] border-slate-700 text-slate-300'
            }`}
          >
            <Wifi className="w-5 h-5 text-emerald-300" />
            <span className="font-display font-extrabold text-sm">محلي Hotspot / LAN</span>
            <span className="text-[10px] font-bold text-slate-300">بدون إنترنت · 2–8 لاعبين</span>
          </button>
        </div>

        {/* Mode Description & Honest Capability Guidance */}
        {selectedMode === 'online' ? (
          <div className="rounded-2xl bg-[#0b1633] border border-sky-500/35 p-3 mb-4 text-xs text-slate-200 leading-relaxed">
            <div className="font-extrabold text-sky-300 mb-1">خادم الإنترنت العالمي (WebSocket)</div>
            <p>
              أنشئ غرفة عامة أو انضم برمز الغرفة مع أصدقائك من أي مكان عبر الإنترنت مع مزامنة فورية
              للحركة والترتيب.
            </p>
          </div>
        ) : (
          <div className="rounded-2xl bg-[#0b1633] border border-emerald-500/40 p-3 mb-4 text-xs text-slate-200 leading-relaxed space-y-2">
            <div className="font-extrabold text-emerald-300">
              اللعب بدون إنترنت عبر نقطة اتصال الهاتف (Wi-Fi Hotspot)
            </div>
            <ol className="list-decimal list-inside space-y-1 text-slate-300">
              <li>يشغّل هاتف المضيف نقطة الاتصال (Hotspot) ويضغط «إنشاء غرفة محلية».</li>
              <li>يتصل الأصدقاء بشبكة Hotspot الخاصة بالمضيف (لا حاجة لبيانات الهاتف).</li>
              <li>يدخل الأصدقاء عنوان IP الظاهر لدى المضيف + رمز الغرفة للانضمام فوراً.</li>
            </ol>
            {!nativeLanHostAvailable && (
              <div className="flex flex-col gap-2 rounded-xl bg-amber-500/15 border border-amber-400/40 p-2.5 text-amber-200 font-bold">
                <div className="flex items-start gap-2">
                  <Info className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    ملاحظة: جسر خادم Hotspot المحلي (AndroidLanServer) غير مفعّل حالياً. يعمل داخل
                    نسخة تطبيق Android (APK) فقط؛ في المتصفح يمكنك الانضمام عبر IP.
                  </span>
                </div>
                {onRefreshNativeLan && (
                  <button
                    type="button"
                    onClick={() => onRefreshNativeLan()}
                    className="self-start inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/25 border border-amber-300/40 text-amber-100 text-[11px] font-bold"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>إعادة فحص خادم Android</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onCreateRoom(selectedMode)}
            className={`btn-arena flex items-center justify-center gap-2 py-3 px-4 rounded-2xl font-display font-extrabold text-sm sm:text-base border-2 whitespace-nowrap ${
              selectedMode === 'lan'
                ? nativeLanHostAvailable
                  ? 'bg-[#059669] text-white border-[#022c22] shadow-[0_4px_0_#022c22]'
                  : 'bg-[#065f46]/80 text-emerald-100 border-emerald-500/40 shadow-[0_4px_0_#022c22]'
                : 'bg-[#ea580c] text-white border-[#7c2d12] shadow-[0_4px_0_#7c2d12]'
            }`}
          >
            <Plus className="w-4 h-4" strokeWidth={2.8} />
            <span>{selectedMode === 'lan' ? 'إنشاء غرفة محلية' : 'إنشاء غرفة'}</span>
          </button>

          <button
            type="button"
            onClick={() => onJoinRoom(selectedMode)}
            className="btn-arena flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-[#1e2d5c] text-white font-display font-extrabold text-sm sm:text-base border-2 border-blue-400/40 shadow-[0_4px_0_#060d20] whitespace-nowrap"
          >
            <LogIn className="w-4 h-4" strokeWidth={2.6} />
            <span>{selectedMode === 'lan' ? 'انضمام عبر IP' : 'انضم لغرفة'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

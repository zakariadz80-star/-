import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

interface JoinRoomModalProps {
  initialCode?: string;
  errorMessage: string | null;
  onJoin: (code: string) => void;
  onClose: () => void;
}

export function JoinRoomModal({
  initialCode = '',
  errorMessage,
  onJoin,
  onClose,
}: JoinRoomModalProps) {
  const [code, setCode] = useState(initialCode.toUpperCase());

  useEffect(() => {
    if (initialCode) setCode(initialCode.toUpperCase());
  }, [initialCode]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (code.trim().length < 3) return;
    onJoin(code.trim().toUpperCase());
  };

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#060d20]/82 p-3">
      <form onSubmit={handleSubmit} className="panel-arena w-full max-w-md rounded-3xl p-4 sm:p-5 text-right max-h-[94%] overflow-y-auto">
        <div className="flex items-center justify-between gap-4 mb-4">
          <h2 className="font-display text-2xl font-extrabold text-white">انضم إلى غرفة</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="btn-arena flex items-center justify-center w-10 h-10 rounded-full bg-slate-800 text-slate-200 border border-slate-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-sm text-slate-300 mb-4">
          أدخل رمز الغرفة المكون من 5 أحرف للانضمام إلى أصدقائك
        </p>

        <input
          type="text"
          maxLength={6}
          dir="ltr"
          autoFocus
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
          placeholder="ABCDE"
          className="w-full text-center tracking-[0.28em] font-display text-2xl font-extrabold rounded-2xl border-2 border-slate-600 bg-[#0b1633] py-3 px-4 text-[#f59e0b] placeholder:text-slate-600 focus:border-[#ea580c] focus:outline-none"
        />

        {errorMessage && (
          <p className="mt-3 text-sm font-bold text-[#fb7185] text-center">{errorMessage}</p>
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
            disabled={code.trim().length < 3}
            className="btn-arena flex-1 py-2.5 rounded-xl bg-[#059669] text-white font-display font-extrabold text-base border-2 border-[#022c22] shadow-[0_4px_0_#022c22] disabled:opacity-50"
          >
            انضمام
          </button>
        </div>
      </form>
    </div>
  );
}

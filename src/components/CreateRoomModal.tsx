import { useState } from 'react';
import { X } from 'lucide-react';

interface CreateRoomModalProps {
  defaultPlayerName: string;
  onCreate: (roomName: string) => void;
  onClose: () => void;
}

export function CreateRoomModal({ defaultPlayerName, onCreate, onClose }: CreateRoomModalProps) {
  const [roomName, setRoomName] = useState(`بطولة ${defaultPlayerName}`.slice(0, 26));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCreate(roomName.trim() || `غرفة ${defaultPlayerName}`);
  };

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#060d20]/82 p-3">
      <form onSubmit={handleSubmit} className="panel-arena w-full max-w-md rounded-3xl p-4 sm:p-5 text-right max-h-[94%] overflow-y-auto">
        <div className="flex items-center justify-between gap-4 mb-4">
          <h2 className="font-display text-2xl font-extrabold text-white">إنشاء غرفة جديدة</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="btn-arena flex items-center justify-center w-10 h-10 rounded-full bg-slate-800 text-slate-200 border border-slate-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <label className="block mb-5">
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
            className="btn-arena flex-1 py-2.5 rounded-xl bg-[#ea580c] text-white font-display font-extrabold text-base border-2 border-[#7c2d12] shadow-[0_4px_0_#7c2d12]"
          >
            إنشاء الغرفة
          </button>
        </div>
      </form>
    </div>
  );
}

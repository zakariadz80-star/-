import { RotateCw, Maximize2 } from 'lucide-react';

interface RotateGuideProps {
  onLockLandscape: () => void;
  onDismiss: () => void;
}

export function RotateGuide({ onLockLandscape, onDismiss }: RotateGuideProps) {
  return (
    <div className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#060b1d]/94 p-3 sm:p-5 text-center">
      <div className="panel-arena modal-card menu-scroll w-full max-w-sm rounded-3xl p-4 sm:p-6">
        <div className="flex justify-center mb-4">
          <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-[#1e2d5c] border-2 border-[#e6a817]">
            <RotateCw className="w-8 h-8 text-[#f59e0b]" />
          </div>
        </div>
        <h2 className="font-display text-2xl font-extrabold text-white mb-2">
          أدِر هاتفك للوضع الأفقي
        </h2>
        <p className="text-sm text-slate-300 leading-relaxed mb-5">
          تعمل لعبة قفزة الأبطال بشكل أفضل بالوضع الأفقي 16:9. إذا لم يدُر المتصفح تلقائياً، أدر الجهاز أفقياً أو فعّل ملء الشاشة.
        </p>
        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onLockLandscape}
            className="btn-arena w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-[#ea580c] text-white font-display font-extrabold text-base border-2 border-[#7c2d12] shadow-[0_4px_0_#7c2d12]"
          >
            <Maximize2 className="w-4 h-4" />
            <span>تفعيل الوضع الأفقي بملء الشاشة</span>
          </button>
          <button
            type="button"
            onClick={onDismiss}
            className="btn-arena w-full py-2.5 rounded-2xl bg-slate-800 text-slate-200 font-bold text-sm border border-slate-600"
          >
            متابعة بالعرض الأفقي 16:9
          </button>
        </div>
      </div>
    </div>
  );
}

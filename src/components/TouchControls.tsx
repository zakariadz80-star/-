import { useRef, useState } from 'react';
import { ArrowUp, Zap } from 'lucide-react';

interface TouchControlsProps {
  onMove: (x: number, y: number) => void;
  onJumpStart: () => void;
  onJumpEnd: () => void;
  onDash: () => void;
  dashCooldownRatio: number;
}

const MAX_RADIUS = 42;

export function TouchControls({
  onMove,
  onJumpStart,
  onJumpEnd,
  onDash,
  dashCooldownRatio,
}: TouchControlsProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const knobRef = useRef<HTMLDivElement | null>(null);

  // Independent pointer IDs guarantee smooth multi-touch (move + jump + dash simultaneously!)
  const joyPointerId = useRef<number | null>(null);
  const jumpPointerId = useRef<number | null>(null);
  const dashPointerId = useRef<number | null>(null);
  const centerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const [joystickActive, setJoystickActive] = useState(false);
  const [jumpPressed, setJumpPressed] = useState(false);

  const updateKnob = (clientX: number, clientY: number) => {
    const dx = clientX - centerRef.current.x;
    const dy = clientY - centerRef.current.y;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(dist, MAX_RADIUS);
    const angle = Math.atan2(dy, dx);
    const ox = Math.cos(angle) * clampedDist;
    const oy = Math.sin(angle) * clampedDist;

    if (knobRef.current) {
      knobRef.current.style.transform = `translate3d(${ox}px, ${oy}px, 0)`;
    }
    onMove(ox / MAX_RADIUS, -oy / MAX_RADIUS);
  };

  const resetKnob = () => {
    joyPointerId.current = null;
    setJoystickActive(false);
    if (knobRef.current) {
      knobRef.current.style.transform = 'translate3d(0px, 0px, 0px)';
    }
    onMove(0, 0);
  };

  const handleJoystickDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (joyPointerId.current !== null || !baseRef.current) return;
    const rect = baseRef.current.getBoundingClientRect();
    centerRef.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    joyPointerId.current = e.pointerId;
    setJoystickActive(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    updateKnob(e.clientX, e.clientY);
  };

  const handleJoystickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== joyPointerId.current) return;
    e.stopPropagation();
    updateKnob(e.clientX, e.clientY);
  };

  const handleJoystickUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== joyPointerId.current) return;
    e.stopPropagation();
    resetKnob();
  };

  const handleJumpDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (jumpPointerId.current !== null) return;
    jumpPointerId.current = e.pointerId;
    setJumpPressed(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    onJumpStart();
  };

  const handleJumpUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerId !== jumpPointerId.current) return;
    e.stopPropagation();
    jumpPointerId.current = null;
    setJumpPressed(false);
    onJumpEnd();
  };

  const dashReady = dashCooldownRatio <= 0.02;

  const handleDashDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (!dashReady || dashPointerId.current !== null) return;
    dashPointerId.current = e.pointerId;
    onDash();
    // Reset immediately: dash disables itself right after firing, so mobile browsers may drop pointerup
    dashPointerId.current = null;
  };

  const handleDashUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerId === dashPointerId.current) {
      dashPointerId.current = null;
    }
  };

  return (
    <div
      dir="ltr"
      className="absolute inset-x-0 bottom-0 z-20 pointer-events-none flex items-end justify-between pl-[max(1.25rem,env(safe-area-inset-left))] pr-[max(1.25rem,env(safe-area-inset-right))] pb-[max(0.9rem,env(safe-area-inset-bottom))]"
    >
      {/* Bottom-Left: Virtual Movement Joystick */}
      <div
        ref={baseRef}
        onPointerDown={handleJoystickDown}
        onPointerMove={handleJoystickMove}
        onPointerUp={handleJoystickUp}
        onPointerCancel={handleJoystickUp}
        aria-label="عصا التحكم"
        className={`pointer-events-auto relative flex items-center justify-center w-[120px] h-[120px] rounded-full border-2 touch-none ${
          joystickActive
            ? 'bg-[#0b1633]/78 border-[#f59e0b]'
            : 'bg-[#0b1633]/56 border-slate-400/50'
        }`}
      >
        <div className="w-[72px] h-[72px] rounded-full border border-slate-300/20 pointer-events-none" />
        <div
          ref={knobRef}
          className="absolute w-[50px] h-[50px] rounded-full bg-[#1e40af] border-[3px] border-[#f59e0b] shadow-[0_4px_0_rgba(6,13,32,0.75)] pointer-events-none"
          style={{ transform: 'translate3d(0px, 0px, 0px)' }}
        />
      </div>

      {/* Bottom-Right: Dash beside Jump */}
      <div className="pointer-events-auto flex items-end gap-3">
        <button
          type="button"
          onPointerDown={handleDashDown}
          onPointerUp={handleDashUp}
          onPointerCancel={handleDashUp}
          disabled={!dashReady}
          aria-label="اندفاع"
          className={`btn-arena relative flex flex-col items-center justify-center w-[72px] h-[72px] rounded-full border-[3px] border-[#0b1633] shadow-[0_5px_0_#0b1633] font-display font-bold text-xs touch-none ${
            dashReady
              ? 'bg-[#ea580c] text-white'
              : 'bg-slate-700 text-slate-300 opacity-75'
          }`}
        >
          <Zap className="w-5 h-5" strokeWidth={2.6} />
          <span>اندفاع</span>
        </button>

        <button
          type="button"
          onPointerDown={handleJumpDown}
          onPointerUp={handleJumpUp}
          onPointerCancel={handleJumpUp}
          aria-label="قفز"
          className={`btn-arena flex flex-col items-center justify-center w-[90px] h-[90px] rounded-full bg-[#d92652] text-white border-[3.5px] border-[#0b1633] shadow-[0_6px_0_#0b1633] font-display font-extrabold text-sm touch-none ${
            jumpPressed ? 'translate-y-[3px] brightness-110' : ''
          }`}
        >
          <ArrowUp className="w-7 h-7" strokeWidth={3} />
          <span>قفز</span>
        </button>
      </div>
    </div>
  );
}

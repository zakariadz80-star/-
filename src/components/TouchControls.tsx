import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUp, Hand } from 'lucide-react';

interface TouchControlsProps {
  onMove: (x: number, y: number) => void;
  onJumpStart: () => void;
  onJumpEnd: () => void;
  onPunch: () => void;
  punchCooldownRatio: number;
  punchAllowed?: boolean;
  hideJump?: boolean;
  /** Change this key whenever screen, modal, round, or orientation shifts to guarantee clean input reset */
  resetKey?: string | number;
}

const MAX_RADIUS = 44;
const DEADZONE = 0.14;

export function TouchControls({
  onMove,
  onJumpStart,
  onJumpEnd,
  onPunch,
  punchCooldownRatio,
  punchAllowed = true,
  hideJump = false,
  resetKey,
}: TouchControlsProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const knobRef = useRef<HTMLDivElement | null>(null);

  // Independent pointer IDs guarantee multi-touch works cleanly with zero overlap
  const joyPointerId = useRef<number | null>(null);
  const jumpPointerId = useRef<number | null>(null);
  const punchPointerId = useRef<number | null>(null);
  const punchTimeoutRef = useRef<number | null>(null);
  const centerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const lastSentMoveRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Latest callbacks in refs so unmount/global cancel listeners never call stale closures
  const onMoveRef = useRef(onMove);
  const onJumpEndRef = useRef(onJumpEnd);
  onMoveRef.current = onMove;
  onJumpEndRef.current = onJumpEnd;

  const [joystickActive, setJoystickActive] = useState(false);
  const [jumpPressed, setJumpPressed] = useState(false);
  const [punchPressed, setPunchPressed] = useState(false);

  const emitMove = useCallback((x: number, y: number) => {
    const prev = lastSentMoveRef.current;
    if (prev.x === x && prev.y === y) return;
    lastSentMoveRef.current = { x, y };
    onMoveRef.current(x, y);
  }, []);

  const resetJoystick = useCallback(() => {
    joyPointerId.current = null;
    setJoystickActive(false);
    if (knobRef.current) {
      knobRef.current.style.transform = 'translate3d(0px, 0px, 0px)';
    }
    lastSentMoveRef.current = { x: 0, y: 0 };
    onMoveRef.current(0, 0);
  }, []);

  const resetJump = useCallback(() => {
    const wasActive = jumpPointerId.current !== null;
    jumpPointerId.current = null;
    setJumpPressed(false);
    if (wasActive) {
      onJumpEndRef.current();
    } else {
      onJumpEndRef.current();
    }
  }, []);

  const resetPunch = useCallback(() => {
    punchPointerId.current = null;
    if (punchTimeoutRef.current !== null) {
      window.clearTimeout(punchTimeoutRef.current);
      punchTimeoutRef.current = null;
    }
    setPunchPressed(false);
  }, []);

  const resetAll = useCallback(() => {
    resetJoystick();
    resetJump();
    resetPunch();
  }, [resetJoystick, resetJump, resetPunch]);

  // Reset immediately whenever resetKey changes (menu opened, round changed, pause toggled, etc.)
  useEffect(() => {
    resetAll();
  }, [resetKey, resetAll]);

  // Global safety nets: guarantee controls NEVER stick on cancel, focus loss, rotation, or unmount
  useEffect(() => {
    const onGlobalPointerEnd = (e: PointerEvent) => {
      if (joyPointerId.current !== null && e.pointerId === joyPointerId.current) {
        resetJoystick();
      }
      if (jumpPointerId.current !== null && e.pointerId === jumpPointerId.current) {
        resetJump();
      }
      if (punchPointerId.current !== null && e.pointerId === punchPointerId.current) {
        resetPunch();
      }
    };

    const onGlobalTouchEnd = (e: TouchEvent) => {
      // If zero active touches remain on screen, force reset EVERYTHING immediately
      if (e.touches.length === 0) {
        resetAll();
      }
    };

    const onVisibilityOrBlur = () => {
      resetAll();
    };

    window.addEventListener('pointerup', onGlobalPointerEnd, true);
    window.addEventListener('pointercancel', onGlobalPointerEnd, true);
    window.addEventListener('touchend', onGlobalTouchEnd, { passive: true, capture: true });
    window.addEventListener('touchcancel', onGlobalTouchEnd, { passive: true, capture: true });
    window.addEventListener('blur', onVisibilityOrBlur);
    window.addEventListener('pagehide', onVisibilityOrBlur);
    window.addEventListener('orientationchange', onVisibilityOrBlur);
    document.addEventListener('visibilitychange', onVisibilityOrBlur);

    return () => {
      window.removeEventListener('pointerup', onGlobalPointerEnd, true);
      window.removeEventListener('pointercancel', onGlobalPointerEnd, true);
      window.removeEventListener('touchend', onGlobalTouchEnd, true);
      window.removeEventListener('touchcancel', onGlobalTouchEnd, true);
      window.removeEventListener('blur', onVisibilityOrBlur);
      window.removeEventListener('pagehide', onVisibilityOrBlur);
      window.removeEventListener('orientationchange', onVisibilityOrBlur);
      document.removeEventListener('visibilitychange', onVisibilityOrBlur);
      resetAll();
    };
  }, [resetAll, resetJoystick, resetJump, resetPunch]);

  const updateKnob = (clientX: number, clientY: number) => {
    const dx = clientX - centerRef.current.x;
    const dy = clientY - centerRef.current.y;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(dist, MAX_RADIUS);
    const angle = Math.atan2(dy, dx);
    const ox = dist > 0.001 ? Math.cos(angle) * clampedDist : 0;
    const oy = dist > 0.001 ? Math.sin(angle) * clampedDist : 0;

    if (knobRef.current) {
      knobRef.current.style.transform = `translate3d(${ox}px, ${oy}px, 0)`;
    }

    const normMag = clampedDist / MAX_RADIUS;
    if (normMag < DEADZONE) {
      emitMove(0, 0);
      return;
    }

    // Smoothly rescale past the deadzone so movement feels responsive and zero-drift
    const scaledMag = (normMag - DEADZONE) / (1 - DEADZONE);
    const nx = Math.cos(angle) * scaledMag;
    const ny = -Math.sin(angle) * scaledMag;
    emitMove(nx, ny);
  };

  const isClaimedByOtherButton = (pointerId: number) =>
    jumpPointerId.current === pointerId || punchPointerId.current === pointerId;

  const handleJoystickDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (
      joyPointerId.current !== null ||
      isClaimedByOtherButton(e.pointerId) ||
      !baseRef.current
    ) {
      return;
    }
    const rect = baseRef.current.getBoundingClientRect();
    centerRef.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    joyPointerId.current = e.pointerId;
    setJoystickActive(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic/non-capturable pointer errors
    }
    updateKnob(e.clientX, e.clientY);
  };

  const handleJoystickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== joyPointerId.current) return;
    e.preventDefault();
    e.stopPropagation();
    updateKnob(e.clientX, e.clientY);
  };

  const handleJoystickUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== joyPointerId.current) return;
    e.preventDefault();
    e.stopPropagation();
    try {
      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release errors
    }
    resetJoystick();
  };

  const handleJumpDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (
      jumpPointerId.current !== null ||
      e.pointerId === joyPointerId.current ||
      e.pointerId === punchPointerId.current
    ) {
      return;
    }
    jumpPointerId.current = e.pointerId;
    setJumpPressed(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors
    }
    onJumpStart();
  };

  const handleJumpUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerId !== jumpPointerId.current) return;
    e.preventDefault();
    e.stopPropagation();
    try {
      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release errors
    }
    resetJump();
  };

  const clampedCd = Math.max(0, Math.min(1, punchCooldownRatio));
  const punchReady = punchAllowed && clampedCd <= 0.02;

  const handlePunchDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (
      !punchReady ||
      punchPointerId.current !== null ||
      e.pointerId === joyPointerId.current ||
      e.pointerId === jumpPointerId.current
    ) {
      return;
    }
    punchPointerId.current = e.pointerId;
    setPunchPressed(true);
    onPunch();
    if (punchTimeoutRef.current !== null) window.clearTimeout(punchTimeoutRef.current);
    punchTimeoutRef.current = window.setTimeout(() => {
      punchTimeoutRef.current = null;
      setPunchPressed(false);
    }, 140);
  };

  const handlePunchUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerId === punchPointerId.current) {
      punchPointerId.current = null;
    }
    setPunchPressed(false);
  };

  // Cooldown ring SVG geometry
  const ringR = 34;
  const ringCirc = 2 * Math.PI * ringR;
  const ringOffset = ringCirc * (1 - clampedCd);

  return (
    <div
      dir="ltr"
      onContextMenu={(e) => e.preventDefault()}
      className="absolute inset-x-0 bottom-0 z-20 pointer-events-none select-none flex items-end justify-between pl-[max(1.25rem,env(safe-area-inset-left))] pr-[max(1.25rem,env(safe-area-inset-right))] pb-[max(0.9rem,env(safe-area-inset-bottom))]"
    >
      {/* Bottom-Left: Virtual Movement Joystick */}
      <div
        ref={baseRef}
        onPointerDown={handleJoystickDown}
        onPointerMove={handleJoystickMove}
        onPointerUp={handleJoystickUp}
        onPointerCancel={handleJoystickUp}
        onLostPointerCapture={handleJoystickUp}
        onTouchStart={(e) => e.stopPropagation()}
        onTouchMove={(e) => e.stopPropagation()}
        onTouchEnd={(e) => {
          e.stopPropagation();
          if (e.targetTouches.length === 0) resetJoystick();
        }}
        onTouchCancel={(e) => {
          e.stopPropagation();
          resetJoystick();
        }}
        onContextMenu={(e) => e.preventDefault()}
        aria-label="عصا التحكم"
        className={`pointer-events-auto relative flex items-center justify-center w-[124px] h-[124px] rounded-full border-2 touch-none select-none ${
          joystickActive
            ? 'bg-[#0b1633]/82 border-[#f59e0b]'
            : 'bg-[#0b1633]/58 border-slate-400/50'
        }`}
      >
        <div className="w-[74px] h-[74px] rounded-full border border-slate-300/20 pointer-events-none" />
        <div
          ref={knobRef}
          className="absolute w-[52px] h-[52px] rounded-full bg-[#1e40af] border-[3px] border-[#f59e0b] shadow-[0_4px_0_rgba(6,13,32,0.75)] pointer-events-none will-change-transform"
          style={{ transform: 'translate3d(0px, 0px, 0px)' }}
        />
      </div>

      {/* Bottom-Right: Punch ("ضرب") beside Jump ("قفز") — hidden on pure-run rounds */}
      {(!hideJump || punchAllowed) && (
        <div className="pointer-events-auto flex items-end gap-3 touch-none select-none">
          {punchAllowed && (
            <button
              type="button"
              onPointerDown={handlePunchDown}
              onPointerUp={handlePunchUp}
              onPointerCancel={handlePunchUp}
              onLostPointerCapture={handlePunchUp}
              onTouchCancel={resetPunch}
              onContextMenu={(e) => e.preventDefault()}
              disabled={!punchReady}
              aria-label="ضرب"
              className={`btn-arena relative flex flex-col items-center justify-center w-[80px] h-[80px] rounded-full border-[3.5px] border-[#0b1633] shadow-[0_5px_0_#0b1633] font-display font-extrabold text-xs touch-none select-none transition-transform ${
                punchReady
                  ? 'bg-gradient-to-b from-amber-400 via-orange-500 to-rose-600 text-white active:scale-95'
                  : 'bg-slate-800 text-slate-300 opacity-80'
              } ${punchPressed ? 'translate-y-[3px] scale-95 brightness-110' : ''}`}
            >
              {clampedCd > 0.02 && (
                <svg
                  className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
                  viewBox="0 0 76 76"
                >
                  <circle
                    cx="38"
                    cy="38"
                    r={ringR}
                    fill="none"
                    stroke="rgba(15,23,42,0.55)"
                    strokeWidth="5"
                  />
                  <circle
                    cx="38"
                    cy="38"
                    r={ringR}
                    fill="none"
                    stroke="#fbbf24"
                    strokeWidth="5"
                    strokeDasharray={ringCirc}
                    strokeDashoffset={ringOffset}
                    strokeLinecap="round"
                  />
                </svg>
              )}
              <Hand className="relative z-10 w-6 h-6" strokeWidth={2.6} />
              <span className="relative z-10 leading-tight">ضرب</span>
            </button>
          )}

          {!hideJump && (
            <button
              type="button"
              onPointerDown={handleJumpDown}
              onPointerUp={handleJumpUp}
              onPointerCancel={handleJumpUp}
              onLostPointerCapture={handleJumpUp}
              onTouchEnd={(e) => {
                e.stopPropagation();
                if (e.targetTouches.length === 0) resetJump();
              }}
              onTouchCancel={(e) => {
                e.stopPropagation();
                resetJump();
              }}
              onContextMenu={(e) => e.preventDefault()}
              aria-label="قفز"
              className={`btn-arena flex flex-col items-center justify-center w-[92px] h-[92px] rounded-full bg-[#d92652] text-white border-[3.5px] border-[#0b1633] shadow-[0_6px_0_#0b1633] font-display font-extrabold text-sm touch-none select-none ${
                jumpPressed ? 'translate-y-[3px] brightness-110' : ''
              }`}
            >
              <ArrowUp className="w-7 h-7" strokeWidth={3} />
              <span>قفز</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

import React, { useEffect, useRef, useState } from 'react';
import { CANDY_SHAPE_META, type CandyShape } from '../game/squidTypes.ts';

interface Point {
  x: number;
  y: number;
}

interface ShardPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  size: number;
}

interface CandyCarveCanvasProps {
  shape: CandyShape;
  mistakes: number;
  maxMistakes: number;
  completed: boolean;
  onProgress: (progress: number) => void;
  onMistake: (fatal?: boolean) => void;
  onComplete: () => void;
}

const LOGICAL_SIZE = 280;
const CX = LOGICAL_SIZE / 2;
const CY = LOGICAL_SIZE / 2;

function samplePolyline(vertices: Point[], samplesPerSeg: number, close = true): Point[] {
  const pts: Point[] = [];
  const count = close ? vertices.length : vertices.length - 1;
  for (let i = 0; i < count; i++) {
    const a = vertices[i];
    const b = vertices[(i + 1) % vertices.length];
    for (let s = 0; s < samplesPerSeg; s++) {
      const t = s / samplesPerSeg;
      pts.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    }
  }
  return pts;
}

function buildShapeWaypoints(shape: CandyShape): Point[] {
  if (shape === 'circle') {
    const r = 74;
    const pts: Point[] = [];
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * Math.PI * 2 - Math.PI / 2;
      pts.push({ x: CX + Math.cos(a) * r, y: CY + Math.sin(a) * r });
    }
    return pts;
  }
  if (shape === 'triangle') {
    const r = 82;
    const verts: Point[] = [0, 1, 2].map((i) => {
      const a = (i / 3) * Math.PI * 2 - Math.PI / 2;
      return { x: CX + Math.cos(a) * r, y: CY + 10 + Math.sin(a) * r };
    });
    return samplePolyline(verts, 20, true);
  }
  if (shape === 'star') {
    const verts: Point[] = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 === 0 ? 84 : 38;
      verts.push({ x: CX + Math.cos(a) * r, y: CY + 2 + Math.sin(a) * r });
    }
    return samplePolyline(verts, 8, true);
  }
  // Umbrella canopy + handle shaft + curved hook
  const canopy: Point[] = [];
  for (let i = 0; i <= 18; i++) {
    const a = Math.PI + (i / 18) * Math.PI;
    canopy.push({ x: CX + Math.cos(a) * 76, y: CY - 12 + Math.sin(a) * 62 });
  }
  const rimPts: Point[] = [
    { x: CX + 50, y: CY - 22 },
    { x: CX + 26, y: CY - 12 },
    { x: CX + 6, y: CY - 20 },
    { x: CX + 6, y: CY + 54 },
    { x: CX + 14, y: CY + 68 },
    { x: CX + 26, y: CY + 68 },
    { x: CX + 32, y: CY + 58 },
    { x: CX + 22, y: CY + 58 },
    { x: CX - 6, y: CY + 54 },
    { x: CX - 6, y: CY - 20 },
    { x: CX - 26, y: CY - 12 },
    { x: CX - 50, y: CY - 22 },
  ];
  return samplePolyline([...canopy, ...rimPts], 4, true);
}

function distToSegment(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  if (len2 <= 0.0001) return Math.hypot(p.x - a.x, p.y - a.y);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
  return Math.hypot(p.x - (a.x + dx * t), p.y - (a.y + dy * t));
}

function minDistanceToOutline(p: Point, outline: Point[]): { dist: number; idx: number } {
  let best = Infinity;
  let bestIdx = 0;
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i];
    const b = outline[(i + 1) % outline.length];
    const d = distToSegment(p, a, b);
    if (d < best) {
      best = d;
      bestIdx = i;
    }
  }
  return { dist: best, idx: bestIdx };
}

function drawOutlinePath(ctx: CanvasRenderingContext2D, pts: Point[]): void {
  if (pts.length === 0) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }
  ctx.closePath();
}

export const CandyCarveCanvas: React.FC<CandyCarveCanvasProps> = ({
  shape,
  mistakes,
  maxMistakes,
  completed,
  onProgress,
  onMistake,
  onComplete,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const outlineRef = useRef<Point[]>(buildShapeWaypoints(shape));
  const hitSetRef = useRef<Set<number>>(new Set());
  const traceRef = useRef<Point[]>([]);
  const draggingRef = useRef(false);
  const pointerIdRef = useRef<number | null>(null);
  const crackFlashRef = useRef(0);
  const cracksRef = useRef<Point[][]>([]);
  const shardsRef = useRef<ShardPiece[]>([]);
  const goodSamplesRef = useRef(0);
  const totalSamplesRef = useRef(0);
  const lastEmitProgRef = useRef(0);
  const separateAnimRef = useRef(0);
  const shatterAnimRef = useRef(0);
  const finishedReportedRef = useRef(false);
  const brokenRef = useRef(false);
  const fatalReportedRef = useRef(false);
  const startedOnLineRef = useRef(false);

  const [progressPct, setProgressPct] = useState(0);
  const [accuracyPct, setAccuracyPct] = useState(100);
  const [separating, setSeparating] = useState(false);
  const [broken, setBroken] = useState(false);

  // Tight, fair, STRICT borders based on real finger/cursor path!
  const tolerance =
    shape === 'circle' ? 13 : shape === 'triangle' ? 12 : shape === 'star' ? 10.5 : 10;
  const strictFatalDist = tolerance * 1.18;

  useEffect(() => {
    outlineRef.current = buildShapeWaypoints(shape);
    hitSetRef.current = new Set();
    traceRef.current = [];
    cracksRef.current = [];
    shardsRef.current = [];
    goodSamplesRef.current = 0;
    totalSamplesRef.current = 0;
    lastEmitProgRef.current = 0;
    separateAnimRef.current = 0;
    shatterAnimRef.current = 0;
    finishedReportedRef.current = false;
    brokenRef.current = false;
    fatalReportedRef.current = false;
    startedOnLineRef.current = false;
    setProgressPct(0);
    setAccuracyPct(100);
    setSeparating(false);
    setBroken(false);
  }, [shape]);

  const spawnCrackAndShatter = (pt: Point) => {
    // Dramatic jagged cracks radiating across the whole honeycomb
    for (let ray = 0; ray < 5; ray++) {
      const segs: Point[] = [pt];
      let cur = pt;
      const baseAngle = (ray / 5) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      for (let i = 0; i < 5; i++) {
        const a = baseAngle + (Math.random() - 0.5) * 0.65;
        const nxt = {
          x: cur.x + Math.cos(a) * (18 + Math.random() * 18),
          y: cur.y + Math.sin(a) * (18 + Math.random() * 18),
        };
        segs.push(nxt);
        cur = nxt;
      }
      cracksRef.current.push(segs);
    }

    // Falling golden sugar shards
    const shards: ShardPiece[] = [];
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 110;
      shards.push({
        x: CX + (Math.random() - 0.5) * 90,
        y: CY + (Math.random() - 0.5) * 90,
        vx: Math.cos(a) * spd,
        vy: -55 + Math.sin(a) * 50,
        rot: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 9,
        size: 8 + Math.random() * 14,
      });
    }
    shardsRef.current = shards;
  };

  const triggerFatalBreak = (pt: Point) => {
    if (fatalReportedRef.current || finishedReportedRef.current) return;
    fatalReportedRef.current = true;
    brokenRef.current = true;
    draggingRef.current = false;
    pointerIdRef.current = null;
    crackFlashRef.current = 1.0;
    spawnCrackAndShatter(pt);
    setBroken(true);
    // Notify parent immediately so server eliminates player & syncs shatter SFX to everyone
    onMistake(true);
  };

  useEffect(() => {
    let raf = 0;
    let lastT = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          if (canvas.width !== Math.round(LOGICAL_SIZE * dpr)) {
            canvas.width = Math.round(LOGICAL_SIZE * dpr);
            canvas.height = Math.round(LOGICAL_SIZE * dpr);
          }
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, LOGICAL_SIZE, LOGICAL_SIZE);

          const outline = outlineRef.current;
          crackFlashRef.current = Math.max(0, crackFlashRef.current - dt * 1.8);

          if (separating || completed) {
            separateAnimRef.current = Math.min(1, separateAnimRef.current + dt * 1.5);
          }
          if (brokenRef.current || mistakes >= maxMistakes) {
            shatterAnimRef.current = Math.min(1, shatterAnimRef.current + dt * 1.35);
          }

          const sep = separateAnimRef.current;
          const shat = shatterAnimRef.current;

          const shakeX = crackFlashRef.current > 0 ? Math.sin(now * 0.095) * 7 * crackFlashRef.current : 0;
          const shakeY = crackFlashRef.current > 0 ? Math.cos(now * 0.11) * 5 * crackFlashRef.current : 0;
          ctx.save();
          ctx.translate(shakeX, shakeY);

          // Outer tin tray
          ctx.fillStyle = '#334155';
          ctx.beginPath();
          ctx.arc(CX, CY, 128, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = shat > 0 ? '#ef4444' : '#94a3b8';
          ctx.lineWidth = 4;
          ctx.stroke();

          // Main honeycomb disc (falls & fades when shattered!)
          ctx.save();
          if (shat > 0) {
            ctx.translate(0, shat * shat * 85);
            ctx.globalAlpha = Math.max(0.18, 1 - shat * 0.8);
          } else if (sep > 0) {
            ctx.globalAlpha = 1 - sep * 0.48;
            ctx.translate(CX, CY);
            ctx.scale(1 + sep * 0.06, 1 + sep * 0.06);
            ctx.translate(-CX, -CY);
          }

          const discGrad = ctx.createRadialGradient(CX - 28, CY - 32, 18, CX, CY, 118);
          discGrad.addColorStop(0, '#fcd34d');
          discGrad.addColorStop(0.55, '#d97706');
          discGrad.addColorStop(1, '#92400e');
          ctx.fillStyle = discGrad;
          ctx.beginPath();
          ctx.arc(CX, CY, 116, 0, Math.PI * 2);
          ctx.fill();

          // Sugar texture bubbles
          ctx.fillStyle = 'rgba(255, 247, 205, 0.2)';
          for (let i = 0; i < 24; i++) {
            const a = i * 2.4;
            const r = 18 + (i % 5) * 19;
            ctx.beginPath();
            ctx.arc(CX + Math.cos(a) * r, CY + Math.sin(a) * r, 2.2 + (i % 3), 0, Math.PI * 2);
            ctx.fill();
          }

          // Strict target border ribbon (shows exact legal cutting zone!)
          drawOutlinePath(ctx, outline);
          ctx.strokeStyle = 'rgba(120, 53, 15, 0.72)';
          ctx.lineWidth = strictFatalDist * 1.95;
          ctx.lineJoin = 'round';
          ctx.lineCap = 'round';
          ctx.stroke();

          ctx.strokeStyle = shat > 0 ? '#ef4444' : 'rgba(254, 243, 199, 0.9)';
          ctx.lineWidth = 3;
          ctx.setLineDash([6, 6]);
          ctx.stroke();
          ctx.setLineDash([]);

          // Carved progress markers
          ctx.fillStyle = '#10b981';
          hitSetRef.current.forEach((idx) => {
            const p = outline[idx];
            if (!p) return;
            ctx.beginPath();
            ctx.arc(p.x, p.y, 4.4, 0, Math.PI * 2);
            ctx.fill();
          });

          // Player's actual finger/cursor trail
          const tr = traceRef.current;
          if (tr.length > 1) {
            ctx.beginPath();
            ctx.moveTo(tr[0].x, tr[0].y);
            for (let i = 1; i < tr.length; i++) ctx.lineTo(tr[i].x, tr[i].y);
            ctx.strokeStyle = shat > 0 ? '#ef4444' : 'rgba(255, 255, 255, 0.9)';
            ctx.lineWidth = 3.2;
            ctx.lineJoin = 'round';
            ctx.lineCap = 'round';
            ctx.stroke();
          }

          // Shatter cracks
          if (cracksRef.current.length > 0) {
            ctx.strokeStyle = '#1c0a00';
            ctx.lineWidth = 3.2;
            for (const line of cracksRef.current) {
              ctx.beginPath();
              ctx.moveTo(line[0].x, line[0].y);
              for (let i = 1; i < line.length; i++) ctx.lineTo(line[i].x, line[i].y);
              ctx.stroke();
            }
          }

          if (crackFlashRef.current > 0.02) {
            ctx.fillStyle = `rgba(239, 68, 68, ${crackFlashRef.current * 0.45})`;
            ctx.beginPath();
            ctx.arc(CX, CY, 116, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();

          // Falling broken candy shards animation
          if (shardsRef.current.length > 0) {
            for (const s of shardsRef.current) {
              s.vy += 320 * dt;
              s.x += s.vx * dt;
              s.y += s.vy * dt;
              s.rot += s.vRot * dt;
              ctx.save();
              ctx.translate(s.x, s.y);
              ctx.rotate(s.rot);
              ctx.fillStyle = '#f59e0b';
              ctx.strokeStyle = '#451a03';
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.moveTo(-s.size * 0.5, -s.size * 0.3);
              ctx.lineTo(s.size * 0.5, -s.size * 0.2);
              ctx.lineTo(s.size * 0.2, s.size * 0.5);
              ctx.lineTo(-s.size * 0.4, s.size * 0.4);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
              ctx.restore();
            }
          }

          // Success pop-out separation animation
          if (sep > 0 && shat === 0) {
            ctx.save();
            const lift = Math.sin(sep * Math.PI * 0.5);
            const scale = 1 + lift * 0.14;
            ctx.translate(CX, CY - lift * 18);
            ctx.scale(scale, scale);
            ctx.translate(-CX, -CY);
            drawOutlinePath(ctx, outline);
            const winGrad = ctx.createLinearGradient(CX - 60, CY - 60, CX + 60, CY + 60);
            winGrad.addColorStop(0, '#fef08a');
            winGrad.addColorStop(1, '#f59e0b');
            ctx.fillStyle = winGrad;
            ctx.shadowColor = 'rgba(250, 204, 21, 0.85)';
            ctx.shadowBlur = 18;
            ctx.fill();
            ctx.strokeStyle = '#10b981';
            ctx.lineWidth = 4.5;
            ctx.stroke();
            ctx.restore();
          }

          ctx.restore();
        }
      }

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [separating, completed, mistakes, maxMistakes]);

  const getLocalPoint = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * LOGICAL_SIZE,
      y: ((e.clientY - rect.top) / rect.height) * LOGICAL_SIZE,
    };
  };

  const evaluatePoint = (pt: Point, isInitialDown: boolean) => {
    if (separating || completed || brokenRef.current || mistakes >= maxMistakes) return;

    const outline = outlineRef.current;
    const { dist, idx } = minDistanceToOutline(pt, outline);
    const trace = traceRef.current;
    if (
      trace.length === 0 ||
      Math.hypot(pt.x - trace[trace.length - 1].x, pt.y - trace[trace.length - 1].y) >= 2.5
    ) {
      trace.push(pt);
      if (trace.length > 320) trace.shift();
    }

    // Check if the player tried to cut directly outside the legal shape border!
    if (isInitialDown) {
      startedOnLineRef.current = dist <= strictFatalDist;
      if (!startedOnLineRef.current) {
        triggerFatalBreak(pt);
        return;
      }
    } else if (dist > strictFatalDist) {
      // ANY deviation outside the real border IMMEDIATELY shatters the candy & eliminates!
      triggerFatalBreak(pt);
      return;
    }

    totalSamplesRef.current += 1;
    if (dist <= tolerance) {
      goodSamplesRef.current += 1;
      const hit = hitSetRef.current;
      hit.add(idx);
      hit.add((idx + 1) % outline.length);
      hit.add((idx - 1 + outline.length) % outline.length);

      const rawProg = Math.round((hit.size / outline.length) * 100);
      const clampedProg = rawProg >= 95 ? 100 : Math.min(99, rawProg);
      setProgressPct(clampedProg);

      if (clampedProg - lastEmitProgRef.current >= 5 || clampedProg === 100) {
        lastEmitProgRef.current = clampedProg;
        if (clampedProg >= 100 && !finishedReportedRef.current && !brokenRef.current) {
          finishedReportedRef.current = true;
          setSeparating(true);
          onProgress(100);
          window.setTimeout(() => {
            if (!brokenRef.current) onComplete();
          }, 550);
        } else {
          onProgress(clampedProg);
        }
      }
    }

    if (totalSamplesRef.current > 0) {
      setAccuracyPct(Math.round((goodSamplesRef.current / totalSamplesRef.current) * 100));
    }
  };

  const handleDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (separating || completed || brokenRef.current || mistakes >= maxMistakes) return;
    e.preventDefault();
    e.stopPropagation();
    pointerIdRef.current = e.pointerId;
    draggingRef.current = true;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors
    }
    evaluatePoint(getLocalPoint(e), true);
  };

  const handleMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!draggingRef.current || e.pointerId !== pointerIdRef.current) return;
    e.preventDefault();
    e.stopPropagation();
    evaluatePoint(getLocalPoint(e), false);
  };

  const handleUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerId !== pointerIdRef.current) return;
    draggingRef.current = false;
    pointerIdRef.current = null;
  };

  const isBrokenNow = broken || mistakes >= maxMistakes;

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex w-full items-center justify-between text-[11px] font-black">
        <span className="text-amber-300">
          {CANDY_SHAPE_META[shape].nameAr} • التقدم: {progressPct}%
        </span>
        <span className={accuracyPct >= 85 ? 'text-emerald-300' : 'text-rose-300'}>
          الدقة: {accuracyPct}%
        </span>
        <span className="rounded-md bg-rose-600/30 px-1.5 py-0.5 text-rose-200">
          وضع صارم: {mistakes}/{maxMistakes}
        </span>
      </div>

      <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
        <div
          className={`h-full transition-all duration-75 ${
            isBrokenNow
              ? 'bg-rose-600'
              : 'bg-gradient-to-l from-emerald-400 via-amber-400 to-amber-500'
          }`}
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <canvas
        ref={canvasRef}
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        onPointerUp={handleUp}
        onPointerCancel={handleUp}
        onLostPointerCapture={handleUp}
        className={`w-[248px] h-[248px] sm:w-[272px] sm:h-[272px] rounded-2xl border-2 bg-slate-900 shadow-inner touch-none select-none ${
          isBrokenNow
            ? 'border-rose-500 cursor-not-allowed'
            : 'border-amber-400/70 cursor-crosshair'
        }`}
      />

      <div
        className={`text-center text-[11px] font-black ${
          isBrokenNow
            ? 'text-rose-400'
            : separating || completed
            ? 'text-emerald-300'
            : 'text-amber-100/90'
        }`}
      >
        {isBrokenNow
          ? 'انكسرت الحلوى! أي خطأ خارج الحدود يُقصيك فوراً!'
          : separating || completed
          ? 'ممتاز! تم استخراج الحلوى بدون أي خطأ!'
          : 'ابدأ من فوق الخط المنقّط واسحب بدقة — الخروج عنه يكسر الحلوى فوراً!'}
      </div>
    </div>
  );
};

export function GameLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex flex-col items-center text-center select-none pointer-events-none">
      <div className="flex items-center justify-center gap-3">
        <svg
          width={compact ? 42 : 62}
          height={compact ? 42 : 62}
          viewBox="0 0 64 64"
          fill="none"
          aria-hidden="true"
          className="drop-shadow-[0_6px_12px_rgba(4,10,26,0.65)]"
        >
          <path
            d="M10 44L6 18L21 30L32 10L43 30L58 18L54 44H10Z"
            fill="#E6A817"
            stroke="#0B1633"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <rect
            x="10"
            y="44"
            width="44"
            height="10"
            rx="5"
            fill="#D92652"
            stroke="#0B1633"
            strokeWidth="4"
          />
          <circle cx="32" cy="29" r="5" fill="#F8FAFC" stroke="#0B1633" strokeWidth="2.5" />
          <circle cx="19" cy="36" r="3" fill="#10B981" />
          <circle cx="45" cy="36" r="3" fill="#EA580C" />
        </svg>

        <h1
          className={`font-display font-extrabold text-[#f8fafc] tracking-tight leading-none ${
            compact ? 'text-2xl' : 'text-5xl sm:text-6xl'
          }`}
          style={{
            WebkitTextStroke: compact ? '1.2px #0b1633' : '2.2px #0b1633',
            paintOrder: 'stroke fill',
            textShadow: '0 6px 0 #0b1633',
          }}
        >
          قفزة الأبطال
        </h1>
      </div>

      {!compact && (
        <p
          className="font-display font-bold text-[#f59e0b] text-base sm:text-lg tracking-[0.08em] mt-1.5"
          style={{
            textShadow: '0 3px 0 #0b1633',
          }}
          dir="ltr"
        >
          Qafzat AlAbtal
        </p>
      )}
    </div>
  );
}

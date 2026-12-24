import type { AppLanguage } from '../game/types.ts';

export function GameLogo({
  compact = false,
  language = 'ar',
  align = 'center',
}: {
  compact?: boolean;
  language?: AppLanguage;
  align?: 'center' | 'start';
}) {
  const isEn = language === 'en';
  const primary = isEn ? 'Qafzat AlAbtal' : 'قفزة الأبطال';
  const secondary = isEn ? 'قفزة الأبطال' : 'Qafzat AlAbtal';

  return (
    <div
      className={`flex flex-col select-none pointer-events-none max-w-full ${
        align === 'start' ? 'items-start text-start' : 'items-center text-center'
      }`}
    >
      <div className="flex items-center gap-2 max-w-full">
        <svg
          width={compact ? 30 : 40}
          height={compact ? 30 : 40}
          viewBox="0 0 64 64"
          fill="none"
          aria-hidden="true"
          className={`shrink-0 drop-shadow-[0_4px_10px_rgba(4,10,26,0.65)] ${
            compact ? 'w-7 h-7' : 'w-8 h-8 [@media(min-height:460px)]:w-10 [@media(min-height:460px)]:h-10 [@media(min-height:600px)]:w-12 [@media(min-height:600px)]:h-12'
          }`}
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
          className={`font-display font-extrabold text-[#f8fafc] tracking-tight leading-tight whitespace-nowrap truncate ${
            compact
              ? 'text-lg sm:text-xl'
              : isEn
                ? 'text-[1.45rem] [@media(min-height:440px)]:text-[1.75rem] [@media(min-height:580px)]:text-4xl'
                : 'text-[1.6rem] [@media(min-height:440px)]:text-[2rem] [@media(min-height:580px)]:text-4xl'
          }`}
          style={{
            WebkitTextStroke: compact ? '1px #0b1633' : '1.5px #0b1633',
            paintOrder: 'stroke fill',
            textShadow: '0 3px 0 #0b1633',
          }}
        >
          {primary}
        </h1>
      </div>

      {!compact && (
        <p
          className="font-display font-bold text-[#fbbf24] text-[10px] [@media(min-height:460px)]:text-xs tracking-[0.06em] mt-0.5 leading-none"
          style={{
            textShadow: '0 1.5px 0 #0b1633',
          }}
          dir={isEn ? 'rtl' : 'ltr'}
        >
          {secondary}
        </p>
      )}
    </div>
  );
}

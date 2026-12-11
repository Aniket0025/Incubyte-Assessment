import { Music, Presentation, Trophy, Theater } from 'lucide-react';

const CATEGORY_THEMES = {
  concert: {
    gradient: 'from-[#3B1810] via-[#7A2C1D] to-[#C84B31]',
    label: 'Live Concert',
    icon: Music,
  },
  conference: {
    gradient: 'from-[#10261D] via-[#1A4332] to-[#2B6850]',
    label: 'Conference & Summit',
    icon: Presentation,
  },
  sports: {
    gradient: 'from-[#2F1D08] via-[#6B4310] to-[#B87314]',
    label: 'Sports & Arena',
    icon: Trophy,
  },
  theatre: {
    gradient: 'from-[#181513] via-[#342B26] to-[#594A40]',
    label: 'Stage & Theatre',
    icon: Theater,
  },
};

export default function EventBanner({
  event,
  heightClass = 'h-36',
  roundedClass = 'rounded-t-xl',
  showCategoryOverlay = true,
}) {
  const category = event?.category || 'concert';
  const theme = CATEGORY_THEMES[category] || CATEGORY_THEMES.concert;
  const Icon = theme.icon;
  const hasImage = Boolean(event?.bannerImage && event.bannerImage.trim());

  return (
    <div className={`relative w-full overflow-hidden bg-[#181615] ${heightClass} ${roundedClass}`}>
      {hasImage ? (
        <>
          <img
            src={event.bannerImage}
            alt={`${event.name || 'Event'} banner`}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#12100E]/75 via-[#12100E]/20 to-transparent" />
        </>
      ) : (
        <div className={`relative flex h-full w-full items-center justify-between bg-gradient-to-br px-5 ${theme.gradient}`}>
          {/* Architectural subtle pattern */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-15"
            style={{
              backgroundImage:
                'radial-gradient(circle at 20% 25%, rgba(255,255,255,0.45) 1px, transparent 1px), radial-gradient(circle at 80% 75%, rgba(255,255,255,0.3) 1px, transparent 1px)',
              backgroundSize: '22px 22px',
            }}
          />
          <div className="relative z-10 max-w-[75%]">
            <span className="font-mono block text-[10px] uppercase tracking-[0.2em] text-white/75">
              {theme.label}
            </span>
            <p className="font-display mt-1 line-clamp-1 text-base font-semibold text-white/95">
              {event?.name}
            </p>
          </div>
          <div className="relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-xs">
            <Icon className="h-5 w-5" />
          </div>
        </div>
      )}

      {showCategoryOverlay && (
        <div className="pointer-events-none absolute right-3 bottom-2.5 left-3 flex items-center justify-between gap-2">
          <span className="font-mono rounded-md bg-black/55 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-white backdrop-blur-xs">
            {category} &middot; {event?.eventCode || 'LIVE'}
          </span>
        </div>
      )}
    </div>
  );
}

import { Star } from 'lucide-react';

const RATING_LABELS = {
  1: 'Poor',
  2: 'Fair',
  3: 'Good',
  4: 'Very Good',
  5: 'Exceptional',
};

export default function StarRating({
  value = 0,
  interactive = false,
  onChange,
  size = 'sm',
  showLabel = false,
}) {
  const iconSize = size === 'lg' ? 'h-5 w-5' : size === 'md' ? 'h-4 w-4' : 'h-3.5 w-3.5';

  return (
    <div className="inline-flex items-center gap-1.5">
      <div className="inline-flex items-center gap-0.5" role={interactive ? 'group' : undefined} aria-label="Star rating">
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = star <= Math.round(value);
          if (!interactive) {
            return (
              <Star
                key={star}
                className={`${iconSize} ${
                  filled ? 'fill-[#B87314] text-[#B87314]' : 'text-[#D8CEBE]'
                }`}
              />
            );
          }

          return (
            <button
              key={star}
              type="button"
              onClick={() => onChange?.(star)}
              aria-label={`Rate ${star} ${star === 1 ? 'star' : 'stars'}`}
              aria-pressed={value === star}
              className="rounded p-0.5 transition-transform hover:scale-110 focus:outline-none"
            >
              <Star
                className={`${iconSize} ${
                  star <= value
                    ? 'fill-[#B87314] text-[#B87314]'
                    : 'text-[#C9BFAF] hover:text-[#B87314]'
                }`}
              />
            </button>
          );
        })}
      </div>

      {showLabel && value > 0 && (
        <span className="font-mono text-xs font-medium text-[#5C554E]">
          {RATING_LABELS[value] || ''}
        </span>
      )}
    </div>
  );
}

import React, { useState } from 'react';
import { Star } from 'lucide-react';

interface StarRatingProps {
  value: number;
  onChange?: (rating: number) => void;
  max?: number;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  readOnly?: boolean;
  showLabel?: boolean;
  className?: string;
  idPrefix?: string;
}

const RATING_LABELS: Record<number, string> = {
  1: 'Poor',
  2: 'Fair',
  3: 'Good',
  4: 'Very Good',
  5: 'Excellent',
};

export const StarRating: React.FC<StarRatingProps> = ({
  value,
  onChange,
  max = 5,
  size = 'md',
  readOnly = false,
  showLabel = false,
  className = '',
  idPrefix = 'star-rating',
}) => {
  const [hoverRating, setHoverRating] = useState<number | null>(null);

  const activeRating = hoverRating !== null ? hoverRating : value;

  const sizeClasses = {
    sm: 'w-3.5 h-3.5',
    md: 'w-5 h-5',
    lg: 'w-6 h-6',
    xl: 'w-8 h-8',
  };

  return (
    <div className={`flex items-center gap-1.5 ${className}`} id={`${idPrefix}-container`}>
      <div className="flex items-center gap-0.5">
        {Array.from({ length: max }, (_, index) => {
          const starNumber = index + 1;
          const isFilled = activeRating >= starNumber;
          const isHalf = !isFilled && activeRating >= starNumber - 0.5;

          return (
            <button
              key={starNumber}
              type="button"
              disabled={readOnly}
              id={`${idPrefix}-star-${starNumber}`}
              onClick={() => !readOnly && onChange?.(starNumber)}
              onMouseEnter={() => !readOnly && setHoverRating(starNumber)}
              onMouseLeave={() => !readOnly && setHoverRating(null)}
              className={`p-0.5 transition-all ${
                readOnly
                  ? 'cursor-default'
                  : 'cursor-pointer hover:scale-110 active:scale-95 focus:outline-none'
              }`}
              aria-label={`${starNumber} out of ${max} stars`}
            >
              <Star
                className={`${sizeClasses[size]} ${
                  isFilled
                    ? 'text-amber-400 fill-amber-400'
                    : isHalf
                    ? 'text-amber-400 fill-amber-400/50'
                    : 'text-slate-300 fill-transparent hover:text-amber-300'
                } transition-colors`}
              />
            </button>
          );
        })}
      </div>
      {showLabel && (
        <span
          className="text-xs font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200"
          id={`${idPrefix}-label`}
        >
          {RATING_LABELS[Math.round(activeRating)] || `${activeRating.toFixed(1)} / 5`}
        </span>
      )}
    </div>
  );
};

import React from 'react';
import { Star } from 'lucide-react';

export default function RatingStars({ rating = 0, reviewCount = 0, showText = true, size = 'sm' }) {
  const cls = size === 'md' ? 'w-4 h-4' : 'w-3.5 h-3.5';
  const hasReviews = reviewCount > 0;

  return (
    <div className="inline-flex items-center gap-1">
      <div className="flex items-center" aria-label={hasReviews ? `Rated ${rating} out of 5` : 'No reviews yet'}>
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`${cls} ${
              hasReviews && star <= Math.round(rating)
                ? 'fill-amber-400 text-amber-400'
                : 'fill-slate-200 text-slate-200'
            }`}
          />
        ))}
      </div>
      {showText && (
        <span className="text-xs text-store-muted">
          {hasReviews ? `${Number(rating).toFixed(1)} (${reviewCount})` : 'No reviews yet'}
        </span>
      )}
    </div>
  );
}

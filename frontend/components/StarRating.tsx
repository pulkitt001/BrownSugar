import React from 'react';

export default function StarRating({ rating, size = 12 }: { rating: number, size?: number }) {
  return (
    <div className="flex items-center gap-0.5" aria-label={`Rating: ${rating.toFixed(1)} out of 5`}>
      {[1, 2, 3, 4, 5].map((star) => {
        // Calculate the fill percentage for this specific star
        // e.g., if rating is 4.8:
        // star 1: (4.8 - 1 + 1) * 100 = 480% -> clamped to 100%
        // star 5: (4.8 - 5 + 1) * 100 = 80% -> clamped to 80%
        const fillPercentage = Math.max(0, Math.min(100, (rating - star + 1) * 100));
        
        return (
          <div key={star} className="relative leading-none shrink-0" style={{ width: size, height: size }}>
            {/* Background Empty Star */}
            <svg className="absolute top-0 left-0 text-[#e5e7eb]" width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
            </svg>
            {/* Foreground Partially or Fully Filled Star */}
            <div className="absolute top-0 left-0 overflow-hidden h-full" style={{ width: `${fillPercentage}%` }}>
              <svg className="text-black" width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
            </div>
          </div>
        );
      })}
    </div>
  );
}

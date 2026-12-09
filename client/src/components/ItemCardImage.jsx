import React, { memo } from 'react';
import { getCategoryFallbackImage } from '../lib/constants';

/**
 * Memoized item photo preview with automatic category-themed fallback.
 */
function ItemCardImage({
  src,
  title = 'Campus item',
  category = 'Accessories',
  type = 'found',
  className = 'w-20 h-20 rounded-xl object-cover border border-white/10 bg-[#070d1d] shrink-0',
}) {
  const fallback = getCategoryFallbackImage(category);
  const altText = `${type === 'lost' ? 'Lost' : 'Found'} ${category} item photo: ${title}`;

  return (
    <img
      src={src || fallback}
      onError={(e) => {
        if (e.currentTarget.src !== fallback) {
          e.currentTarget.src = fallback;
        }
      }}
      alt={altText}
      loading="lazy"
      className={className}
    />
  );
}

export default memo(ItemCardImage);

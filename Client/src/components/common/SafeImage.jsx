import React, { useState } from 'react';
import { Package } from 'lucide-react';

export default function SafeImage({ src, alt = 'Product image', className = '', loading = 'lazy' }) {
  const [errored, setErrored] = useState(false);

  if (!src || errored) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-slate-100 text-slate-400 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Package className="w-8 h-8 opacity-60" />
        <span className="text-[11px] mt-1 font-medium">No Image</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      onError={() => setErrored(true)}
      className={className}
    />
  );
}

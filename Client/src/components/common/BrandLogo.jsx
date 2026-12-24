import React from 'react';

export default function BrandLogo({ variant = 'light', compact = false }) {
  const textColor = variant === 'dark' ? 'text-white' : 'text-store-text';
  const subColor = variant === 'dark' ? 'text-slate-300' : 'text-store-muted';
  const bagFill = variant === 'white' ? '#FFFFFF' : '#4F46E5';
  const accentFill = variant === 'white' ? '#E0E7FF' : '#14B8A6';

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={compact ? 30 : 34}
        height={compact ? 30 : 34}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect width="36" height="36" rx="9" fill={bagFill} />
        <path
          d="M12.5 14V12C12.5 8.96243 14.9624 6.5 18 6.5C21.0376 6.5 23.5 8.96243 23.5 12V14"
          stroke={variant === 'white' ? '#4F46E5' : '#FFFFFF'}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M9.5 13.5H26.5L25.2 27.2C25.1 28.22 24.24 29 23.21 29H12.79C11.76 29 10.9 28.22 10.8 27.2L9.5 13.5Z"
          fill={variant === 'white' ? '#4F46E5' : '#FFFFFF'}
          fillOpacity={variant === 'white' ? '0.14' : '0.96'}
        />
        <path
          d="M14.5 21.2L17 23.7L22 18.2"
          stroke={accentFill}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="flex flex-col leading-none">
        <span
          className={`font-extrabold tracking-tight ${compact ? 'text-lg' : 'text-xl'} ${
            variant === 'white' ? 'text-white' : textColor
          }`}
        >
          Shop<span className={variant === 'white' ? 'text-amber-300' : 'text-indigo-400'}>EZ</span>
        </span>
        {!compact && (
          <span className={`text-[10px] font-medium mt-0.5 ${variant === 'white' ? 'text-indigo-100' : subColor}`}>
            One-Stop Online Shop
          </span>
        )}
      </span>
    </span>
  );
}

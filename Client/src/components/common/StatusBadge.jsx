import React from 'react';

const LIGHT_TONES = {
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  blue: 'bg-sky-50 text-sky-700 ring-sky-200',
  indigo: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  amber: 'bg-amber-50 text-amber-700 ring-amber-200',
  red: 'bg-rose-50 text-rose-700 ring-rose-200',
  slate: 'bg-slate-100 text-slate-700 ring-slate-200',
};

const DARK_TONES = {
  green: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30',
  blue: 'bg-sky-500/15 text-sky-300 ring-sky-500/30',
  indigo: 'bg-indigo-500/15 text-indigo-300 ring-indigo-500/30',
  amber: 'bg-amber-500/15 text-amber-300 ring-amber-500/30',
  red: 'bg-rose-500/15 text-rose-300 ring-rose-500/30',
  slate: 'bg-slate-700/60 text-slate-300 ring-slate-600',
};

export default function StatusBadge({ label, tone = 'slate', dark = false }) {
  const palette = dark ? DARK_TONES : LIGHT_TONES;
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ring-1 ring-inset whitespace-nowrap ${
        palette[tone] || palette.slate
      }`}
    >
      {label}
    </span>
  );
}

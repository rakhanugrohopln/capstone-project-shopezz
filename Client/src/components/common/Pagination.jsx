import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({ page, totalPages, onPageChange, dark = false }) {
  if (!totalPages || totalPages <= 1) return null;

  const btnBase = dark
    ? 'border-admin-border text-slate-200 hover:bg-slate-800 disabled:opacity-40'
    : 'border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-40';

  return (
    <nav className="flex items-center justify-center gap-2 mt-6" aria-label="Pagination">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-sm font-medium ${btnBase}`}
      >
        <ChevronLeft className="w-4 h-4" /> Prev
      </button>
      <span className={`px-3 text-sm ${dark ? 'text-admin-muted' : 'text-store-muted'}`}>
        Page <strong className={dark ? 'text-white' : 'text-store-text'}>{page}</strong> of {totalPages}
      </span>
      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-sm font-medium ${btnBase}`}
      >
        Next <ChevronRight className="w-4 h-4" />
      </button>
    </nav>
  );
}

import React, { useState, useEffect } from 'react';
import { Download, Printer, FileSpreadsheet } from 'lucide-react';
import { api } from '../../services/api.js';

export default function AdminReportsPage({ type = 'sales', heading = 'Sales Report' }) {
  const [range, setRange] = useState('last30');
  const [report, setReport] = useState(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = `${heading} — ShopEZ Administrator`;
    setLoading(true);
    api
      .get(`/admin/reports/${type}`, { params: { range } })
      .then((res) => setReport(res.data?.report || null))
      .catch(() => setReport(null))
      .finally(() => setLoading(false));
  }, [type, range, heading]);

  const rows = (report?.rows || []).filter((r) =>
    search ? Object.values(r).some((v) => String(v).toLowerCase().includes(search.toLowerCase())) : true
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <h2 className="text-xl font-bold text-white">{heading}</h2>
          <p className="text-xs text-admin-muted">ShopEZ: One-Stop Shop for Online Purchases &bull; Live MongoDB export dataset</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select value={range} onChange={(e) => setRange(e.target.value)} className="rounded-lg bg-admin-card border border-admin-border px-3 py-2 text-xs text-white">
            <option value="today">Today</option>
            <option value="last7">Last 7 Days</option>
            <option value="last30">Last 30 Days</option>
            <option value="thisMonth">This Month</option>
            <option value="thisYear">This Year</option>
            <option value="all">All Time</option>
          </select>
          <a
            href={`/api/admin/reports/${type}/export?format=csv&range=${range}`}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-admin-border bg-admin-card text-xs font-semibold text-slate-200 hover:bg-slate-800"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </a>
          <a
            href={`/api/admin/reports/${type}/export?format=xlsx&range=${range}`}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-xs font-bold text-white"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
          </a>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-admin-primary hover:bg-blue-600 text-xs font-bold text-white"
          >
            <Printer className="w-3.5 h-3.5" /> Print / PDF
          </button>
        </div>
      </div>

      <div className="print-area bg-admin-card border border-admin-border rounded-xl p-5 space-y-5">
        <div className="border-b border-admin-border pb-3">
          <h3 className="text-base font-extrabold text-white">ShopEZ: One-Stop Shop for Online Purchases</h3>
          <p className="text-xs text-admin-muted mt-0.5">
            {report?.title || heading} &bull; Period: {report?.periodLabel || '-'}
          </p>
        </div>

        {/* Summary Cards */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {(report?.summaryRows || []).map(([lbl, val]) => (
            <div key={lbl} className="bg-admin-secondary border border-admin-border rounded-lg p-3.5">
              <p className="text-[10px] uppercase tracking-wider text-admin-muted font-semibold">{lbl}</p>
              <p className="mt-1 text-lg font-extrabold text-white">
                {typeof val === 'number' && lbl.includes('(IDR)') ? `Rp ${val.toLocaleString('en-US')}` : val}
              </p>
            </div>
          ))}
        </div>

        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search inside report rows..."
          className="no-print w-full max-w-sm rounded-lg bg-admin-secondary border border-admin-border px-3 py-2 text-xs text-white"
        />

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-xs">
            <thead className="bg-admin-secondary text-admin-muted uppercase border-b border-admin-border">
              <tr>
                {(report?.columns || []).map((c) => (
                  <th key={c.key} className="text-left px-3 py-2.5 whitespace-nowrap">{c.label}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-admin-border/60">
              {loading ? (
                <tr><td colSpan={10} className="py-10 text-center text-admin-muted">Generating report...</td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan={10} className="py-10 text-center text-admin-muted">No rows match the selected filters.</td></tr>
              ) : (
                rows.map((r, i) => (
                  <tr key={i} className="hover:bg-slate-800/40">
                    {(report?.columns || []).map((c) => (
                      <td key={c.key} className="px-3 py-2.5 text-slate-200 whitespace-nowrap">
                        {String(r[c.key] ?? '-')}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

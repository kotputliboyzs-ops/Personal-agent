import { ArrowUpRight, Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { KatranRunRecord } from '../types/katran';

interface HistoryViewProps {
  runs: KatranRunRecord[];
  activeRunId: string | null;
  onOpenRun: (run: KatranRunRecord) => void;
  onDeleteRun: (id: string) => void;
  onStartNew: () => void;
}

export function HistoryView({
  runs,
  activeRunId,
  onOpenRun,
  onDeleteRun,
  onStartNew,
}: HistoryViewProps) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return runs;
    return runs.filter(
      (r) =>
        r.result.summary.pageOrNiche.toLowerCase().includes(q) ||
        r.result.summary.selectedIdeaTitle.toLowerCase().includes(q) ||
        r.result.stage4.status.toLowerCase().includes(q),
    );
  }, [runs, query]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold tracking-tight text-slate-900">
            Run History
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Past 5-stage Katran outputs saved locally in this browser.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by niche or status..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-md border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#c2410c]"
          />
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {runs.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <p className="text-sm font-medium text-slate-900">No saved runs yet</p>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              Execute your first 5-stage production brief and it will automatically appear here for future reference and export.
            </p>
            <button
              type="button"
              onClick={onStartNew}
              className="mt-2 inline-flex items-center px-4 py-2 text-sm font-medium rounded-md bg-[#c2410c] text-white hover:bg-[#9a3412] transition-colors cursor-pointer"
            >
              Run First Brief
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No runs match “{query}”.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-medium text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-6">Selected Idea / Niche</th>
                  <th className="py-2.5 px-4">Gatekeeper</th>
                  <th className="py-2.5 px-4 text-right">Format</th>
                  <th className="py-2.5 px-4">Mode</th>
                  <th className="py-2.5 px-4">Created</th>
                  <th className="py-2.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((run) => {
                  const statusColor =
                    run.result.stage4.status === 'APPROVED'
                      ? 'text-emerald-700'
                      : run.result.stage4.status === 'NEEDS_REVISION'
                        ? 'text-amber-700'
                        : 'text-red-700';

                  return (
                    <tr
                      key={run.id}
                      className={
                        run.id === activeRunId ? 'bg-[#c2410c]/[0.04]' : 'hover:bg-slate-50/70'
                      }
                    >
                      <td className="py-3.5 px-6">
                        <div className="font-medium text-slate-900 line-clamp-1">
                          {run.result.summary.selectedIdeaTitle}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                          {run.result.summary.pageOrNiche}
                        </div>
                      </td>
                      <td className={`py-3.5 px-4 font-mono text-xs font-semibold whitespace-nowrap ${statusColor}`}>
                        {run.result.stage4.status}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                        {run.result.stage3.durationSeconds}s · {run.result.stage3.aspectRatio}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {run.result.stage5.mode === 'METRICS_LOOP' ? 'Metrics Loop' : 'Pre-Publish'}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {new Date(run.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3.5 px-6">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenRun(run)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 bg-white text-slate-800 hover:bg-slate-100 whitespace-nowrap cursor-pointer"
                          >
                            <span>Open</span>
                            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteRun(run.id)}
                            aria-label="Delete run"
                            className="p-1.5 rounded-md text-slate-400 hover:text-red-700 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

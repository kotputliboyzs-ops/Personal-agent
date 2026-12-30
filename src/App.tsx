import { ChevronDown, ChevronUp, Film, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { BriefComposer } from './components/BriefComposer';
import { HistoryView } from './components/HistoryView';
import { MemoryView } from './components/MemoryView';
import { StageReportView } from './components/StageReportView';
import { apiUrl } from './lib/api';
import { DEFAULT_PRESETS, REFERENCE_FRAMES } from './lib/presets';
import type {
  GroundedSource,
  KatranInputs,
  KatranResult,
  KatranRunRecord,
  MemoryPreset,
} from './types/katran';

type NavSection = 'create' | 'history' | 'memory';

const STORAGE_RUNS_KEY = 'katran_runs_v1';
const STORAGE_PRESETS_KEY = 'katran_presets_v1';

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [nav, setNav] = useState<NavSection>('create');

  const [presets, setPresets] = useState<MemoryPreset[]>(() =>
    loadFromStorage<MemoryPreset[]>(STORAGE_PRESETS_KEY, DEFAULT_PRESETS),
  );
  const [runs, setRuns] = useState<KatranRunRecord[]>(() =>
    loadFromStorage<KatranRunRecord[]>(STORAGE_RUNS_KEY, []),
  );

  const firstPreset = presets[0] ?? DEFAULT_PRESETS[0];

  const [inputs, setInputs] = useState<KatranInputs>({
    pageOrNiche: firstPreset.pageOrNiche,
    languageAndTone: firstPreset.languageAndTone,
    sources: firstPreset.sources,
    memoryGuidelines: firstPreset.memoryGuidelines,
    recentMetrics: '',
    enableWebSearch: true,
  });

  const [activeRunId, setActiveRunId] = useState<string | null>(() => runs[0]?.id ?? null);
  const [composerExpanded, setComposerExpanded] = useState<boolean>(runs.length === 0);
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_PRESETS_KEY, JSON.stringify(presets));
    } catch {
      // ignore quota errors
    }
  }, [presets]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_RUNS_KEY, JSON.stringify(runs));
    } catch {
      // ignore quota errors
    }
  }, [runs]);

  const showNotice = (message: string) => {
    setNotice(message);
    window.setTimeout(() => {
      setNotice((prev) => (prev === message ? null : prev));
    }, 2600);
  };

  const activeRun = runs.find((r) => r.id === activeRunId) ?? null;

  const handleRunKatran = async () => {
    if (!inputs.pageOrNiche.trim()) {
      setError('Enter a Page / Niche before running.');
      return;
    }

    setError(null);
    setIsRunning(true);
    setNav('create');

    try {
      const response = await fetch(apiUrl('/api/katran/run'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(inputs),
      });

      const payload = (await response.json()) as {
        result?: KatranResult;
        sources?: GroundedSource[];
        modelUsed?: string;
        createdAt?: string;
        error?: string;
      };

      if (!response.ok || !payload.result) {
        throw new Error(payload.error || 'Could not complete the Katran run.');
      }

      const record: KatranRunRecord = {
        id: `run-${Date.now()}`,
        createdAt: payload.createdAt || new Date().toISOString(),
        inputs: { ...inputs },
        result: payload.result,
        sources: payload.sources ?? [],
        modelUsed: payload.modelUsed || 'gemini-helium',
      };

      setRuns((prev) => [record, ...prev].slice(0, 30));
      setActiveRunId(record.id);
      setComposerExpanded(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unexpected error during run.');
    } finally {
      setIsRunning(false);
    }
  };

  const handleApplyPreset = (preset: MemoryPreset) => {
    setInputs((prev) => ({
      ...prev,
      pageOrNiche: preset.pageOrNiche,
      languageAndTone: preset.languageAndTone,
      memoryGuidelines: preset.memoryGuidelines,
      sources: preset.sources,
    }));
    setComposerExpanded(true);
    setNav('create');
    showNotice(`Loaded "${preset.label}"`);
  };

  const handleSavePreset = () => {
    const cleanName = inputs.pageOrNiche.split('/')[0].trim().slice(0, 36) || 'Saved Page';
    const nextPreset: MemoryPreset = {
      id: `preset-${Date.now()}`,
      label: cleanName,
      pageOrNiche: inputs.pageOrNiche.trim(),
      languageAndTone: inputs.languageAndTone.trim(),
      memoryGuidelines: inputs.memoryGuidelines.trim(),
      sources: inputs.sources,
      sampleMetrics: inputs.recentMetrics.trim(),
    };
    setPresets((prev) => [nextPreset, ...prev]);
    showNotice(`Saved "${cleanName}"`);
  };

  const handleLoadSampleMetrics = () => {
    const matching =
      presets.find((p) => p.sampleMetrics && p.pageOrNiche === inputs.pageOrNiche) ??
      DEFAULT_PRESETS[0];
    setInputs((prev) => ({ ...prev, recentMetrics: matching.sampleMetrics }));
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f6f7f9] text-slate-900">
      {/* Compact 3-zone Top Bar */}
      <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 sm:gap-8">
        <button
          type="button"
          onClick={() => {
            setNav('create');
            setComposerExpanded(true);
          }}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
        >
          Katran
        </button>

        <nav className="flex items-center gap-4 sm:gap-6 text-sm font-medium">
          <button
            type="button"
            onClick={() => setNav('create')}
            className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              nav === 'create'
                ? 'text-slate-900 underline underline-offset-8 decoration-[#c2410c] decoration-2'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Create
          </button>
          <button
            type="button"
            onClick={() => setNav('history')}
            className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              nav === 'history'
                ? 'text-slate-900 underline underline-offset-8 decoration-[#c2410c] decoration-2'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            History{runs.length > 0 ? ` (${runs.length})` : ''}
          </button>
          <button
            type="button"
            onClick={() => setNav('memory')}
            className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              nav === 'memory'
                ? 'text-slate-900 underline underline-offset-8 decoration-[#c2410c] decoration-2'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Memory
          </button>
        </nav>

        <button
          type="button"
          onClick={() => {
            setNav('create');
            setComposerExpanded(true);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="px-3 sm:px-4 py-1.5 text-xs font-medium rounded-md bg-[#c2410c] text-white hover:bg-[#9a3412] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          New Brief
        </button>
      </header>

      {/* Inline Toast */}
      {notice && (
        <div className="px-4 sm:px-6 pt-3">
          <div className="max-w-[960px] mx-auto px-3.5 py-2 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-800 flex items-center justify-between">
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-slate-400 hover:text-slate-700 cursor-pointer"
              aria-label="Dismiss"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 px-4 sm:px-6 py-6 sm:py-8">
        <div className="max-w-[960px] mx-auto space-y-6">
          {nav === 'create' && (
            <>
              {!activeRun && (
                <div className="space-y-1">
                  <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 [text-wrap:balance]">
                    Shorts &amp; Reels Planner
                  </h1>
                  <p className="text-sm text-slate-600">
                    Pick a niche and tap Run 5 Stages to get ideas, script, prompts, QC check, and upload tags.
                  </p>
                </div>
              )}

              {activeRun && !composerExpanded ? (
                <div className="bg-white border border-slate-200 rounded-lg px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 truncate">
                      {activeRun.inputs.pageOrNiche}
                    </div>
                    <div className="text-xs text-slate-500 truncate">
                      {activeRun.inputs.languageAndTone || 'Default tone'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setComposerExpanded(true)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Edit</span>
                    <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {activeRun && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => setComposerExpanded(false)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
                      >
                        <span>Hide Brief</span>
                        <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                  <BriefComposer
                    inputs={inputs}
                    onChange={setInputs}
                    onRun={handleRunKatran}
                    onSavePreset={handleSavePreset}
                    isRunning={isRunning}
                    error={error}
                    presets={presets}
                    onApplyPreset={handleApplyPreset}
                    onLoadSampleMetrics={handleLoadSampleMetrics}
                  />
                </div>
              )}

              {isRunning && (
                <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
                  <div className="text-sm font-semibold text-slate-900">
                    Generating all 5 stages...
                  </div>
                  <div className="space-y-2 animate-pulse">
                    <div className="h-3.5 bg-slate-100 rounded w-3/4" />
                    <div className="h-3.5 bg-slate-100 rounded w-full" />
                    <div className="h-3.5 bg-slate-100 rounded w-2/3" />
                  </div>
                </section>
              )}

              {!isRunning && activeRun && <StageReportView run={activeRun} />}

              {!isRunning && !activeRun && (
                <section className="space-y-3 pt-2">
                  <div className="text-xs font-medium text-slate-500">
                    Sample 9:16 Visual Style — 3D CGI Indian Food
                  </div>
                  <div className="grid grid-cols-3 gap-3 sm:gap-4">
                    {REFERENCE_FRAMES.map((frame) => (
                      <div
                        key={frame.id}
                        className="aspect-[9/16] max-h-[260px] w-full rounded-lg overflow-hidden relative bg-slate-900 border border-slate-200"
                      >
                        {!brokenImages[frame.id] ? (
                          <img
                            src={frame.image}
                            alt={frame.title}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setBrokenImages((prev) => ({ ...prev, [frame.id]: true }))
                            }
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center p-3 text-center text-slate-300">
                            <Film className="w-5 h-5 mb-1 text-slate-400" aria-hidden="true" />
                            <span className="text-xs">{frame.title}</span>
                          </div>
                        )}
                        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/80 to-transparent pointer-events-none" />
                        <div className="absolute inset-x-0 bottom-0 p-2.5 text-white text-xs font-medium truncate">
                          {frame.title}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}

          {nav === 'history' && (
            <HistoryView
              runs={runs}
              activeRunId={activeRunId}
              onOpenRun={(run) => {
                setActiveRunId(run.id);
                setComposerExpanded(false);
                setNav('create');
              }}
              onDeleteRun={(id) => {
                setRuns((prev) => prev.filter((r) => r.id !== id));
                if (activeRunId === id) {
                  setActiveRunId(null);
                  setComposerExpanded(true);
                }
              }}
              onStartNew={() => {
                setComposerExpanded(true);
                setNav('create');
              }}
            />
          )}

          {nav === 'memory' && (
            <MemoryView
              presets={presets}
              onLoadPreset={handleApplyPreset}
              onAddPreset={(p) => {
                setPresets((prev) => [p, ...prev]);
                showNotice(`Added "${p.label}"`);
              }}
              onDeletePreset={(id) => {
                setPresets((prev) => prev.filter((p) => p.id !== id));
              }}
            />
          )}
        </div>
      </main>
    </div>
  );
}

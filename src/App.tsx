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
    enableWebSearch: false,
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
        warning?: string | null;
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
      if (payload.warning) {
        showNotice(payload.warning);
      }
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
    setNav('create');
    if (activeRun) setComposerExpanded(true);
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

  const isHeroHome = nav === 'create' && !activeRun && !isRunning;

  return (
    <div className="min-h-screen flex flex-col ambient-canvas text-[#1f1e1c]">
      {/* Minimal Frosted Glass Top Bar */}
      <header className="sticky top-0 z-30 h-14 bg-[#f4f2ee]/70 backdrop-blur-lg border-b border-stone-900/[0.06] px-4 sm:px-8 flex items-center justify-between gap-4 sm:gap-8">
        <button
          type="button"
          onClick={() => {
            setActiveRunId(null);
            setComposerExpanded(true);
            setNav('create');
          }}
          className="font-display text-xl font-medium tracking-tight text-[#1f1e1c] whitespace-nowrap shrink-0 cursor-pointer"
        >
          Katran
        </button>

        <nav className="flex items-center gap-5 sm:gap-7 text-sm font-medium">
          <button
            type="button"
            onClick={() => setNav('create')}
            className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              nav === 'create'
                ? 'text-[#1f1e1c] underline underline-offset-8 decoration-[#c2410c] decoration-2'
                : 'text-stone-500 hover:text-[#1f1e1c]'
            }`}
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => setNav('history')}
            className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              nav === 'history'
                ? 'text-[#1f1e1c] underline underline-offset-8 decoration-[#c2410c] decoration-2'
                : 'text-stone-500 hover:text-[#1f1e1c]'
            }`}
          >
            History{runs.length > 0 ? ` (${runs.length})` : ''}
          </button>
          <button
            type="button"
            onClick={() => setNav('memory')}
            className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              nav === 'memory'
                ? 'text-[#1f1e1c] underline underline-offset-8 decoration-[#c2410c] decoration-2'
                : 'text-stone-500 hover:text-[#1f1e1c]'
            }`}
          >
            Memory
          </button>
        </nav>

        <button
          type="button"
          onClick={() => {
            setActiveRunId(null);
            setComposerExpanded(true);
            setNav('create');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="px-3.5 py-1.5 text-xs font-medium rounded-lg glass-subtle text-[#1f1e1c] hover:bg-white/90 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          New Brief
        </button>
      </header>

      {/* Inline Glass Toast */}
      {notice && (
        <div className="px-4 sm:px-6 pt-3">
          <div className="max-w-[740px] mx-auto px-3.5 py-2 rounded-xl glass-panel text-xs font-medium text-stone-800 flex items-center justify-between">
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-stone-400 hover:text-stone-700 cursor-pointer"
              aria-label="Dismiss"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Viewport */}
      <main
        className={`flex-1 px-4 sm:px-6 ${
          isHeroHome ? 'flex flex-col justify-center py-10 sm:py-16' : 'py-6 sm:py-8'
        }`}
      >
        {isHeroHome ? (
          /* Serene Centered Claude-Inspired Home View */
          <div className="w-full max-w-[720px] mx-auto space-y-7">
            <div className="text-center space-y-2.5">
              <h1 className="font-display text-3xl sm:text-5xl font-normal tracking-tight text-[#1f1e1c] [text-wrap:balance]">
                What reel are we planning?
              </h1>
              <p className="text-sm sm:text-[15px] text-stone-600">
                Ideas, script, prompts, quality check, and upload tags — all in one quiet flow.
              </p>
            </div>

            <BriefComposer
              variant="hero"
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

            {/* Subtle Compact Glass Preview Strip */}
            <div className="pt-4 space-y-2.5">
              <div className="text-center text-xs text-stone-500">
                Sample 9:16 visual lock · 3D CGI Indian Food
              </div>
              <div className="grid grid-cols-3 gap-3 max-w-[540px] mx-auto">
                {REFERENCE_FRAMES.map((frame) => (
                  <button
                    key={frame.id}
                    type="button"
                    onClick={() => handleApplyPreset(DEFAULT_PRESETS[0])}
                    className="group p-1.5 rounded-2xl glass-subtle hover:bg-white/80 transition-all cursor-pointer text-left"
                  >
                    <div className="aspect-[9/16] max-h-[156px] w-full rounded-xl overflow-hidden relative bg-stone-900">
                      {!brokenImages[frame.id] ? (
                        <img
                          src={frame.image}
                          alt={frame.title}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenImages((prev) => ({ ...prev, [frame.id]: true }))
                          }
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center p-2 text-center text-stone-300">
                          <Film className="w-4 h-4 mb-1 text-stone-400" aria-hidden="true" />
                          <span className="text-[11px]">{frame.title}</span>
                        </div>
                      )}
                      <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/80 to-transparent pointer-events-none" />
                      <div className="absolute inset-x-0 bottom-0 p-2 text-white text-[11px] font-medium truncate">
                        {frame.title}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="max-w-[980px] mx-auto space-y-6">
            {nav === 'create' && (
              <>
                {activeRun && !composerExpanded ? (
                  <div className="glass-panel rounded-2xl px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[#1f1e1c] truncate">
                        {activeRun.inputs.pageOrNiche}
                      </div>
                      <div className="text-xs text-stone-500 truncate">
                        {activeRun.inputs.languageAndTone || 'Default tone'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setComposerExpanded(true)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg bg-white/70 border border-stone-900/10 text-stone-700 hover:bg-white whitespace-nowrap shrink-0 cursor-pointer"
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
                          className="inline-flex items-center gap-1 text-xs font-medium text-stone-500 hover:text-stone-900 cursor-pointer"
                        >
                          <span>Hide Brief</span>
                          <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                    <BriefComposer
                      variant="compact"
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
                  <section className="glass-panel rounded-2xl p-6 space-y-3">
                    <div className="font-display text-lg text-[#1f1e1c]">
                      Crafting all 5 stages...
                    </div>
                    <p className="text-xs text-stone-500">
                      Checking safety rules, scouting ideas, writing script &amp; prompts, auditing quality, and building the publish plan.
                    </p>
                    <div className="space-y-2 pt-1 animate-pulse">
                      <div className="h-3.5 bg-stone-900/10 rounded w-3/4" />
                      <div className="h-3.5 bg-stone-900/10 rounded w-full" />
                      <div className="h-3.5 bg-stone-900/10 rounded w-2/3" />
                    </div>
                  </section>
                )}

                {!isRunning && activeRun && <StageReportView run={activeRun} />}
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
                  setActiveRunId(null);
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
        )}
      </main>
    </div>
  );
}

import { ChevronDown, ChevronUp, Globe, Loader2, Play } from 'lucide-react';
import { useState } from 'react';
import type { KatranInputs, MemoryPreset, SourceChannel } from '../types/katran';
import { ALL_SOURCES } from '../types/katran';

interface BriefComposerProps {
  inputs: KatranInputs;
  onChange: (next: KatranInputs) => void;
  onRun: () => void;
  onSavePreset: () => void;
  isRunning: boolean;
  error: string | null;
  presets: MemoryPreset[];
  onApplyPreset: (preset: MemoryPreset) => void;
  onLoadSampleMetrics: () => void;
}

export function BriefComposer({
  inputs,
  onChange,
  onRun,
  onSavePreset,
  isRunning,
  error,
  presets,
  onApplyPreset,
  onLoadSampleMetrics,
}: BriefComposerProps) {
  const [showMore, setShowMore] = useState(false);

  const toggleSource = (source: SourceChannel) => {
    const exists = inputs.sources.includes(source);
    const nextSources = exists
      ? inputs.sources.filter((s) => s !== source)
      : [...inputs.sources, source];
    onChange({ ...inputs, sources: nextSources });
  };

  const canRun = inputs.pageOrNiche.trim().length > 0 && !isRunning;

  return (
    <section className="bg-white border border-slate-200 rounded-lg">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (canRun) onRun();
        }}
        className="p-4 sm:p-6 space-y-4"
      >
        {/* Quick Presets Row */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <span className="text-xs text-slate-500 whitespace-nowrap shrink-0">Presets:</span>
          {presets.slice(0, 4).map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onApplyPreset(preset)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                inputs.pageOrNiche === preset.pageOrNiche
                  ? 'border-[#c2410c] bg-[#c2410c]/5 text-[#c2410c]'
                  : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Core 2 Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="page-niche" className="block text-sm font-medium text-slate-900">
              Page / Niche
            </label>
            <input
              id="page-niche"
              type="text"
              required
              value={inputs.pageOrNiche}
              onChange={(e) => onChange({ ...inputs, pageOrNiche: e.target.value })}
              placeholder="e.g., 3D CGI Indian Food / Aloo Tikki"
              className="w-full px-3.5 py-2.5 text-sm rounded-md border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#c2410c] focus:ring-2 focus:ring-[#c2410c]/15"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="language-tone" className="block text-sm font-medium text-slate-900">
              Language &amp; Tone
            </label>
            <input
              id="language-tone"
              type="text"
              value={inputs.languageAndTone}
              onChange={(e) => onChange({ ...inputs, languageAndTone: e.target.value })}
              placeholder="e.g., Hinglish — crisp, funny, ASMR"
              className="w-full px-3.5 py-2.5 text-sm rounded-md border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#c2410c] focus:ring-2 focus:ring-[#c2410c]/15"
            />
          </div>
        </div>

        {/* Collapsible Extra Options */}
        {showMore && (
          <div className="pt-4 border-t border-slate-100 space-y-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-700">Sources to check</span>
                <button
                  type="button"
                  onClick={() => onChange({ ...inputs, enableWebSearch: !inputs.enableWebSearch })}
                  aria-pressed={inputs.enableWebSearch}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    inputs.enableWebSearch
                      ? 'border-[#c2410c] bg-[#c2410c]/5 text-[#c2410c]'
                      : 'border-slate-200 bg-slate-50 text-slate-600'
                  }`}
                >
                  <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{inputs.enableWebSearch ? 'Web Search: On' : 'Web Search: Off'}</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {ALL_SOURCES.map((source) => {
                  const active = inputs.sources.includes(source);
                  return (
                    <button
                      key={source}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleSource(source)}
                      className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {source}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="memory-guidelines" className="text-xs font-medium text-slate-700">
                    Rules / Banned Topics
                  </label>
                  <button
                    type="button"
                    onClick={onSavePreset}
                    disabled={!inputs.pageOrNiche.trim()}
                    className="text-xs font-medium text-slate-600 hover:text-slate-900 disabled:opacity-40 cursor-pointer"
                  >
                    Save Preset
                  </button>
                </div>
                <textarea
                  id="memory-guidelines"
                  rows={3}
                  value={inputs.memoryGuidelines}
                  onChange={(e) => onChange({ ...inputs, memoryGuidelines: e.target.value })}
                  placeholder="No logos, visual style lock, banned topics..."
                  className="w-full px-3 py-2 text-xs leading-relaxed rounded-md border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#c2410c] resize-y"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="recent-metrics" className="text-xs font-medium text-slate-700">
                    Last 7 Days Metrics (optional)
                  </label>
                  <button
                    type="button"
                    onClick={onLoadSampleMetrics}
                    className="text-xs font-medium text-[#c2410c] hover:text-[#9a3412] cursor-pointer"
                  >
                    Load Sample
                  </button>
                </div>
                <textarea
                  id="recent-metrics"
                  rows={3}
                  value={inputs.recentMetrics}
                  onChange={(e) => onChange({ ...inputs, recentMetrics: e.target.value })}
                  placeholder="Paste views/watch-time for winners/losers analysis..."
                  className="w-full px-3 py-2 text-xs font-mono leading-relaxed rounded-md border border-slate-300 bg-white text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:outline-none focus:border-[#c2410c] resize-y"
                />
              </div>
            </div>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="px-3.5 py-2.5 rounded-md border border-red-200 bg-red-50 text-xs sm:text-sm text-red-800"
          >
            {error}
          </div>
        )}

        {/* Action Bar */}
        <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setShowMore((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {showMore ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Hide Options</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                <span>More Options (Rules &amp; Metrics)</span>
              </>
            )}
          </button>

          <button
            type="submit"
            disabled={!canRun}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium rounded-md bg-[#c2410c] text-white hover:bg-[#9a3412] disabled:opacity-60 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c2410c]/40"
          >
            {isRunning ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Running...</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4" aria-hidden="true" />
                <span>Run 5 Stages</span>
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}

import { ArrowUp, Globe, Loader2, SlidersHorizontal, X } from 'lucide-react';
import { useState } from 'react';
import { getSavedServerUrl, isNativeApp, saveServerUrl } from '../lib/api';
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
  onServerUrlSaved?: (url: string) => void;
  variant?: 'hero' | 'compact';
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
  onServerUrlSaved,
  variant = 'hero',
}: BriefComposerProps) {
  const [showOptions, setShowOptions] = useState(false);
  const [serverUrl, setServerUrl] = useState(() => getSavedServerUrl());
  const [serverSaved, setServerSaved] = useState(false);

  const toggleSource = (source: SourceChannel) => {
    const exists = inputs.sources.includes(source);
    const nextSources = exists
      ? inputs.sources.filter((s) => s !== source)
      : [...inputs.sources, source];
    onChange({ ...inputs, sources: nextSources });
  };

  const canRun = inputs.pageOrNiche.trim().length > 0 && !isRunning;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (canRun) onRun();
    }
  };

  const needsServerHint = error === 'SERVER_NOT_CONNECTED';

  return (
    <div className="w-full space-y-3.5">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (canRun) onRun();
        }}
        className="glass-panel rounded-2xl overflow-hidden"
      >
        {/* Main Prompt Input */}
        <div className={variant === 'hero' ? 'px-4 pt-4 pb-2 sm:px-5 sm:pt-5' : 'px-4 pt-3.5 pb-1.5'}>
          <label htmlFor="page-niche" className="sr-only">
            Page or Niche
          </label>
          <textarea
            id="page-niche"
            rows={variant === 'hero' ? 2 : 1}
            value={inputs.pageOrNiche}
            onChange={(e) => onChange({ ...inputs, pageOrNiche: e.target.value })}
            onKeyDown={handleKeyDown}
            placeholder="Topic / Idea (e.g., 3D CGI Indian Food, Horror Village)..."
            className="w-full bg-transparent text-[15px] leading-snug text-[#1f1e1c] placeholder:text-stone-400 resize-none focus:outline-none"
          />
        </div>

        {/* Tone Input (Clean full-width single row on mobile, inline look) */}
        <div className="px-4 pb-2.5 sm:px-5">
          <input
            id="language-tone"
            type="text"
            aria-label="Language and Tone"
            value={inputs.languageAndTone}
            onChange={(e) => onChange({ ...inputs, languageAndTone: e.target.value })}
            placeholder="Language & tone (e.g., Hinglish — playful, scary, calm)"
            className="w-full px-3 py-2 text-xs rounded-xl bg-white/50 border border-white/70 text-stone-800 placeholder:text-stone-400 focus:outline-none focus:bg-white/80 focus:border-[#c2410c]/40"
          />
        </div>

        {/* Action Toolbar — Single tidy row, fits 360px phones */}
        <div className="px-4 pb-3.5 pt-0.5 sm:px-5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={() => setShowOptions((v) => !v)}
              aria-expanded={showOptions}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showOptions
                  ? 'bg-stone-900 text-white border-stone-900'
                  : 'bg-white/55 text-stone-700 border-stone-900/10 hover:bg-white/85'
              }`}
            >
              {showOptions ? (
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>Options</span>
            </button>

            <button
              type="button"
              onClick={() => onChange({ ...inputs, enableWebSearch: !inputs.enableWebSearch })}
              aria-pressed={inputs.enableWebSearch}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                inputs.enableWebSearch
                  ? 'bg-[#c2410c]/12 text-[#9a3412] border-[#c2410c]/25'
                  : 'bg-white/45 text-stone-600 border-stone-900/10 hover:bg-white/75'
              }`}
            >
              <Globe className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{inputs.enableWebSearch ? 'Web On' : 'Web Off'}</span>
            </button>
          </div>

          <button
            type="submit"
            disabled={!canRun}
            aria-label="Run 5 Stages"
            className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#c2410c] text-white text-xs font-medium hover:bg-[#9a3412] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
          >
            {isRunning ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <>
                <span>Run</span>
                <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
              </>
            )}
          </button>
        </div>

        {/* Expandable Glass Options Drawer */}
        {showOptions && (
          <div className="px-4 sm:px-5 py-4 border-t border-stone-900/[0.06] bg-white/30 space-y-4">
            <div className="space-y-2">
              <div className="text-xs font-medium text-stone-600">Sources to check</div>
              <div className="flex flex-wrap gap-1.5">
                {ALL_SOURCES.map((source) => {
                  const active = inputs.sources.includes(source);
                  return (
                    <button
                      key={source}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleSource(source)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'border-stone-900 bg-stone-900 text-white'
                          : 'border-stone-900/10 bg-white/55 text-stone-600 hover:bg-white'
                      }`}
                    >
                      {source}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="memory-guidelines" className="text-xs font-medium text-stone-600">
                    Page Rules
                  </label>
                  <button
                    type="button"
                    onClick={onSavePreset}
                    disabled={!inputs.pageOrNiche.trim()}
                    className="text-xs font-medium text-stone-700 hover:text-stone-950 disabled:opacity-40 cursor-pointer"
                  >
                    Save Preset
                  </button>
                </div>
                <textarea
                  id="memory-guidelines"
                  rows={3}
                  value={inputs.memoryGuidelines}
                  onChange={(e) => onChange({ ...inputs, memoryGuidelines: e.target.value })}
                  placeholder="Visual lock, banned topics, no logos..."
                  className="w-full px-3 py-2 text-xs leading-relaxed rounded-lg border border-stone-900/10 bg-white/65 text-stone-900 placeholder:text-stone-400 focus:outline-none focus:bg-white resize-y"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="recent-metrics" className="text-xs font-medium text-stone-600">
                    7-Day Metrics (optional)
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
                  placeholder="Paste views/watch-time for winner analysis..."
                  className="w-full px-3 py-2 text-xs font-mono leading-relaxed rounded-lg border border-stone-900/10 bg-white/65 text-stone-900 placeholder:font-sans placeholder:text-stone-400 focus:outline-none focus:bg-white resize-y"
                />
              </div>
            </div>

            {isNativeApp() && (
              <div className="pt-3 border-t border-stone-900/[0.06] space-y-1.5">
                <label htmlFor="server-url" className="block text-xs font-medium text-stone-600">
                  Server URL (for Android APK)
                </label>
                <div className="flex gap-2">
                  <input
                    id="server-url"
                    type="url"
                    value={serverUrl}
                    onChange={(e) => {
                      setServerUrl(e.target.value);
                      setServerSaved(false);
                    }}
                    placeholder="https://your-published-katran-url.run.app"
                    className="flex-1 min-w-0 px-3 py-1.5 text-xs rounded-lg border border-stone-900/10 bg-white/75 text-stone-900 placeholder:text-stone-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const cleaned = saveServerUrl(serverUrl);
                      setServerUrl(cleaned);
                      setServerSaved(true);
                      onServerUrlSaved?.(cleaned);
                    }}
                    className="px-3 py-1.5 text-xs font-medium rounded-lg bg-stone-900 text-white whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {serverSaved ? 'Saved' : 'Save'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </form>

      {/* Friendly Server-Connect Prompt instead of raw JSON crash */}
      {needsServerHint ? (
        <div
          role="alert"
          className="px-4 py-3.5 rounded-2xl glass-panel border-amber-300/60 bg-amber-50/75 text-xs text-stone-800 space-y-2.5"
        >
          <p className="font-medium text-amber-900">
            App server se connect nahi hua.
          </p>
          <p className="text-stone-700 leading-relaxed">
            AI Studio se app ko <strong>Publish</strong> karein aur uska live <span className="font-mono">https://...</span> URL neeche paste karke <strong>Save</strong> dabayein.
          </p>
          <div className="flex gap-2">
            <input
              type="url"
              aria-label="Published Katran Server URL"
              value={serverUrl}
              onChange={(e) => {
                setServerUrl(e.target.value);
                setServerSaved(false);
              }}
              placeholder="https://your-published-url.run.app"
              className="flex-1 min-w-0 px-3 py-2 text-xs rounded-lg border border-amber-300 bg-white text-stone-900 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                const cleaned = saveServerUrl(serverUrl);
                setServerUrl(cleaned);
                setServerSaved(true);
                onServerUrlSaved?.(cleaned);
              }}
              className="px-3.5 py-2 text-xs font-medium rounded-lg bg-[#c2410c] text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              {serverSaved ? 'Saved!' : 'Save URL'}
            </button>
          </div>
        </div>
      ) : error ? (
        <div
          role="alert"
          className="px-4 py-2.5 rounded-xl border border-red-200/80 bg-red-50/90 text-xs text-red-800"
        >
          {error}
        </div>
      ) : null}

      {/* Compact Quick Presets Row */}
      {variant === 'hero' && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          {presets.slice(0, 3).map((preset) => {
            const active = inputs.pageOrNiche === preset.pageOrNiche;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onApplyPreset(preset)}
                className={`px-3 py-1.5 text-xs font-medium rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white/85 text-[#9a3412] border border-[#c2410c]/30 shadow-xs'
                    : 'glass-subtle text-stone-700 hover:bg-white/75'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

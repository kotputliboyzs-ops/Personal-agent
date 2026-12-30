import { ArrowUpRight, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { MemoryPreset, SourceChannel } from '../types/katran';
import { ALL_SOURCES } from '../types/katran';

interface MemoryViewProps {
  presets: MemoryPreset[];
  onLoadPreset: (preset: MemoryPreset) => void;
  onAddPreset: (preset: MemoryPreset) => void;
  onDeletePreset: (id: string) => void;
}

export function MemoryView({
  presets,
  onLoadPreset,
  onAddPreset,
  onDeletePreset,
}: MemoryViewProps) {
  const [label, setLabel] = useState('');
  const [pageOrNiche, setPageOrNiche] = useState('');
  const [languageAndTone, setLanguageAndTone] = useState('');
  const [memoryGuidelines, setMemoryGuidelines] = useState('');
  const [sources, setSources] = useState<SourceChannel[]>([
    'YouTube',
    'Instagram Trends',
    'Google News',
    'Reddit',
  ]);
  const [showForm, setShowForm] = useState(false);

  const toggleSource = (s: SourceChannel) => {
    setSources((prev) => (prev.includes(s) ? prev.filter((item) => item !== s) : [...prev, s]));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim() || !pageOrNiche.trim()) return;
    onAddPreset({
      id: `preset-${Date.now()}`,
      label: label.trim(),
      pageOrNiche: pageOrNiche.trim(),
      languageAndTone: languageAndTone.trim() || 'English — sharp and concise',
      memoryGuidelines: memoryGuidelines.trim(),
      sources: sources.length > 0 ? sources : ALL_SOURCES,
      sampleMetrics: '',
    });
    setLabel('');
    setPageOrNiche('');
    setLanguageAndTone('');
    setMemoryGuidelines('');
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold tracking-tight text-slate-900">
            Page Memory
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Reusable niche guidelines, visual style locks, and banned-topic rules saved in this browser.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-md bg-slate-900 text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{showForm ? 'Close Form' : 'New Page Rulebook'}</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-lg p-6 space-y-5"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <label htmlFor="preset-label" className="block text-sm font-medium text-slate-900">
                Preset Label
              </label>
              <input
                id="preset-label"
                type="text"
                required
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="e.g., Street Food ASMR"
                className="w-full px-3.5 py-2 text-sm rounded-md border border-slate-300 bg-white focus:outline-none focus:border-[#c2410c]"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="preset-niche" className="block text-sm font-medium text-slate-900">
                Page / Niche
              </label>
              <input
                id="preset-niche"
                type="text"
                required
                value={pageOrNiche}
                onChange={(e) => setPageOrNiche(e.target.value)}
                placeholder="e.g., 3D CGI Street Food / Chaat & Desserts"
                className="w-full px-3.5 py-2 text-sm rounded-md border border-slate-300 bg-white focus:outline-none focus:border-[#c2410c]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="preset-tone" className="block text-sm font-medium text-slate-900">
              Language &amp; Tone
            </label>
            <input
              id="preset-tone"
              type="text"
              value={languageAndTone}
              onChange={(e) => setLanguageAndTone(e.target.value)}
              placeholder="e.g., Hinglish — fast, sensory, playful"
              className="w-full px-3.5 py-2 text-sm rounded-md border border-slate-300 bg-white focus:outline-none focus:border-[#c2410c]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="preset-rules" className="block text-sm font-medium text-slate-900">
              Memory / Banned Topics / Visual Lock
            </label>
            <textarea
              id="preset-rules"
              rows={3}
              value={memoryGuidelines}
              onChange={(e) => setMemoryGuidelines(e.target.value)}
              placeholder="Document recurring visual rules, prohibited topics, and claims to avoid..."
              className="w-full px-3.5 py-2 text-sm rounded-md border border-slate-300 bg-white focus:outline-none focus:border-[#c2410c]"
            />
          </div>

          <div className="space-y-2">
            <span className="text-sm font-medium text-slate-900">Default Sources</span>
            <div className="flex flex-wrap gap-2">
              {ALL_SOURCES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => toggleSource(s)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                    sources.includes(s)
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium rounded-md bg-[#c2410c] text-white hover:bg-[#9a3412] transition-colors cursor-pointer"
            >
              Save Rulebook
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
        {presets.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-medium text-slate-900">No page rulebooks saved yet</p>
            <p className="text-sm text-slate-500">Create one above to lock style rules and banned topics per page.</p>
          </div>
        ) : (
          presets.map((preset) => (
            <div
              key={preset.id}
              className="p-6 flex flex-col lg:flex-row lg:items-start justify-between gap-4 hover:bg-slate-50/50 transition-colors"
            >
              <div className="space-y-2 max-w-3xl">
                <div className="flex flex-wrap items-baseline gap-2">
                  <h3 className="font-display text-base font-semibold text-slate-900">
                    {preset.label}
                  </h3>
                  <span className="text-xs text-slate-500">{preset.pageOrNiche}</span>
                </div>
                <p className="text-xs text-slate-600">
                  Tone: <span className="text-slate-800">{preset.languageAndTone}</span>
                </p>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {preset.memoryGuidelines || 'No custom memory rules defined.'}
                </p>
                <div className="text-xs text-slate-500">
                  Sources: {preset.sources.join(' · ')}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onLoadPreset(preset)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 bg-white text-slate-800 hover:bg-slate-100 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <span>Load Brief</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeletePreset(preset.id)}
                  aria-label={`Delete ${preset.label}`}
                  className="inline-flex items-center justify-center p-1.5 rounded-md text-slate-400 hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

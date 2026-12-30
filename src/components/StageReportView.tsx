import {
  AlertTriangle,
  CheckCircle2,
  Download,
  ExternalLink,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { buildCompactJsonSummary, resultToMarkdown } from '../lib/markdown';
import type { GatekeeperStatus, KatranRunRecord } from '../types/katran';
import { CopyButton } from './CopyButton';
import { ShortVideoMaker } from './ShortVideoMaker';

type ReportTab =
  | 'all'
  | 'video'
  | 'stage1'
  | 'stage2'
  | 'stage3'
  | 'stage4'
  | 'stage5'
  | 'markdown'
  | 'json';

interface StageReportViewProps {
  run: KatranRunRecord;
}

function StatusLabel({ status }: { status: GatekeeperStatus }) {
  if (status === 'APPROVED') {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
        <span>APPROVED</span>
      </span>
    );
  }
  if (status === 'NEEDS_REVISION') {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-700">
        <AlertTriangle className="w-4 h-4" aria-hidden="true" />
        <span>NEEDS_REVISION</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-red-700">
      <XCircle className="w-4 h-4" aria-hidden="true" />
      <span>REJECTED</span>
    </span>
  );
}

function downloadFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function StageReportView({ run }: StageReportViewProps) {
  const [activeTab, setActiveTab] = useState<ReportTab>('all');
  const [jsonView, setJsonView] = useState<'compact' | 'full'>('compact');
  const { result, sources } = run;

  const markdown = useMemo(() => resultToMarkdown(result, sources), [result, sources]);
  const compactJson = useMemo(
    () => JSON.stringify(buildCompactJsonSummary(result, sources), null, 2),
    [result, sources],
  );
  const fullJson = useMemo(
    () => JSON.stringify({ ...result, sources }, null, 2),
    [result, sources],
  );

  const selectedIdea =
    result.stage2.ideas.find((i) => i.rank === result.stage2.selectedIdeaRank) ??
    result.stage2.ideas[0];

  const totalShotDuration = result.stage3.shotList.reduce((acc, s) => acc + s.durationSec, 0);
  const safeSlug = result.summary.pageOrNiche
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40) || 'katran-report';

  const tabs: Array<{ id: ReportTab; label: string }> = [
    { id: 'all', label: 'All Stages' },
    { id: 'video', label: 'Make Video' },
    { id: 'stage1', label: '1. Memory' },
    { id: 'stage2', label: '2. Scout' },
    { id: 'stage3', label: '3. Script' },
    { id: 'stage4', label: '4. Gatekeeper' },
    { id: 'stage5', label: '5. Loop' },
    { id: 'markdown', label: 'Markdown' },
    { id: 'json', label: 'JSON' },
  ];

  const show = (tab: Exclude<ReportTab, 'all' | 'video' | 'markdown' | 'json'>) =>
    activeTab === 'all' || activeTab === tab;

  return (
    <div className="space-y-6">
      {/* Summary Header Sheet */}
      <section className="bg-white border border-slate-200 rounded-lg">
        <div className="px-6 py-5 flex flex-wrap items-start justify-between gap-4 border-b border-slate-200">
          <div className="space-y-1.5 min-w-0 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>{result.summary.pageOrNiche}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {result.stage3.durationSeconds}s / {result.stage3.aspectRatio}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {result.summary.webGrounded
                  ? `Live web search (${sources.length} citations)`
                  : 'Creative scout mode'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{new Date(run.createdAt).toLocaleString()}</span>
            </div>
            <h2 className="font-display text-2xl font-semibold tracking-tight text-slate-900 [text-wrap:balance]">
              {selectedIdea ? selectedIdea.title : result.summary.selectedIdeaTitle}
            </h2>
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('video')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-[#c2410c] text-white hover:bg-[#9a3412] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Make 9:16 Video</span>
            </button>
            <CopyButton text={markdown} label="Copy Markdown" />
            <CopyButton text={compactJson} label="Copy JSON" />
            <button
              type="button"
              onClick={() => downloadFile(`${safeSlug}.md`, markdown, 'text/markdown;charset=utf-8')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
              <span>Export .md</span>
            </button>
          </div>
        </div>

        {/* 4-column unboxed summary strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          <div className="px-6 py-4">
            <div className="text-xs text-slate-500">Gatekeeper Status</div>
            <div className="mt-1">
              <StatusLabel status={result.stage4.status} />
            </div>
          </div>
          <div className="px-6 py-4">
            <div className="text-xs text-slate-500">Planned Shots</div>
            <div className="mt-1 text-base font-semibold text-slate-900 font-mono tabular-nums">
              {result.stage3.shotList.length} shots · {totalShotDuration}s
            </div>
          </div>
          <div className="px-6 py-4">
            <div className="text-xs text-slate-500">Winning Idea Score</div>
            <div className="mt-1 text-base font-semibold text-slate-900 font-mono tabular-nums">
              {selectedIdea
                ? `${
                    selectedIdea.hookScore +
                    selectedIdea.noveltyScore +
                    selectedIdea.shareabilityScore +
                    selectedIdea.policySafetyScore
                  } / 40`
                : '—'}
            </div>
          </div>
          <div className="px-6 py-4">
            <div className="text-xs text-slate-500">Stage 5 Mode</div>
            <div className="mt-1 text-sm font-medium text-slate-900">
              {result.stage5.mode === 'METRICS_LOOP' ? 'Metrics Analytics Loop' : 'Pre-Publish Checklist'}
            </div>
          </div>
        </div>

        {/* Segmented Stage Filter Bar */}
        <div className="px-6 py-3 border-t border-slate-200 bg-slate-50/70 overflow-x-auto">
          <div className="flex items-center gap-1 min-w-max">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c2410c]/40 ${
                  activeTab === tab.id
                    ? 'bg-white text-slate-900 border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900 border border-transparent'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* VIDEO STUDIO */}
      {activeTab === 'video' && <ShortVideoMaker run={run} />}

      {/* STAGE 1 */}
      {show('stage1') && (
        <section className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          <div className="px-6 py-4">
            <h3 className="font-display text-lg font-semibold text-slate-900">
              01. Memory &amp; Controller Check
            </h3>
            <p className="text-sm text-slate-500 mt-0.5">
              Global safety rules, page guideline alignment, and repetition risks.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-medium text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-6">Rule</th>
                  <th className="py-2.5 px-4 w-28">Result</th>
                  <th className="py-2.5 px-6">Controller Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {result.stage1.globalSafetyRules.map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/60">
                    <td className="py-3 px-6 font-medium text-slate-900">{item.rule}</td>
                    <td className="py-3 px-4 font-mono text-xs font-semibold whitespace-nowrap">
                      <span
                        className={
                          item.status === 'PASS'
                            ? 'text-emerald-700'
                            : item.status === 'WARNING'
                              ? 'text-amber-700'
                              : 'text-red-700'
                        }
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="py-3 px-6 text-slate-600">{item.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="px-6 py-5 grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-slate-500">Page Memory Alignment</div>
              <p className="text-sm leading-relaxed text-slate-700">{result.stage1.memoryAlignment}</p>
            </div>
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-slate-500">Repetition Check</div>
              <p className="text-sm leading-relaxed text-slate-700">{result.stage1.repetitionCheck}</p>
            </div>
          </div>

          {result.stage1.conflictsAndRisks.length > 0 && (
            <div className="px-6 py-5 space-y-3">
              <div className="text-xs font-medium text-slate-500">Conflicts &amp; Mitigations</div>
              <ul className="divide-y divide-slate-100">
                {result.stage1.conflictsAndRisks.map((c, idx) => (
                  <li key={idx} className="py-2.5 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4 text-sm">
                    <span
                      className={`font-mono text-xs font-semibold w-16 shrink-0 ${
                        c.severity === 'HIGH'
                          ? 'text-red-700'
                          : c.severity === 'MEDIUM'
                            ? 'text-amber-700'
                            : 'text-slate-600'
                      }`}
                    >
                      {c.severity}
                    </span>
                    <div className="text-slate-700">
                      <span className="font-medium text-slate-900">{c.issue}</span>
                      <span className="mx-2 text-slate-400">—</span>
                      <span>{c.mitigation}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* STAGE 2 */}
      {show('stage2') && (
        <section className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          <div className="px-6 py-4 space-y-1">
            <h3 className="font-display text-lg font-semibold text-slate-900">
              02. Idea &amp; Trend Scout
            </h3>
            <p className="text-sm text-slate-500">{result.stage2.searchWindowNote}</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-medium text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 pl-6 pr-2 w-10">#</th>
                  <th className="py-2.5 px-3">Idea &amp; Signal</th>
                  <th className="py-2.5 px-3 text-right">Hook</th>
                  <th className="py-2.5 px-3 text-right">Novelty</th>
                  <th className="py-2.5 px-3 text-right">Share</th>
                  <th className="py-2.5 px-3 text-right">Safety</th>
                  <th className="py-2.5 pl-3 pr-6 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {result.stage2.ideas.map((idea) => {
                  const isSelected = idea.rank === result.stage2.selectedIdeaRank;
                  const total =
                    idea.hookScore +
                    idea.noveltyScore +
                    idea.shareabilityScore +
                    idea.policySafetyScore;
                  return (
                    <tr
                      key={idea.rank}
                      className={isSelected ? 'bg-[#c2410c]/[0.04]' : 'hover:bg-slate-50/60'}
                    >
                      <td className="py-3.5 pl-6 pr-2 font-mono text-xs text-slate-500 tabular-nums align-top">
                        {idea.rank}
                      </td>
                      <td className="py-3.5 px-3 align-top">
                        <div className="flex flex-wrap items-baseline gap-2">
                          <span className="font-semibold text-slate-900">{idea.title}</span>
                          {isSelected && (
                            <span className="text-xs font-semibold text-[#c2410c]">Selected</span>
                          )}
                        </div>
                        <p className="text-xs text-slate-600 mt-1">{idea.angle}</p>
                        <p className="text-xs text-slate-500 mt-1">
                          Signal: {idea.sourceSignal}
                        </p>
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-700 align-top">
                        {idea.hookScore}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-700 align-top">
                        {idea.noveltyScore}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-700 align-top">
                        {idea.shareabilityScore}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-700 align-top">
                        {idea.policySafetyScore}
                      </td>
                      <td className="py-3.5 pl-3 pr-6 text-right font-mono font-semibold tabular-nums text-slate-900 align-top">
                        {total}/40
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="px-6 py-5 space-y-2">
            <div className="text-xs font-medium text-slate-500">Selection Justification</div>
            <p className="text-sm leading-relaxed text-slate-800 max-w-4xl">
              {result.stage2.selectionJustification}
            </p>
          </div>

          {sources.length > 0 && (
            <div className="px-6 py-4 space-y-2 bg-slate-50/50">
              <div className="text-xs font-medium text-slate-500">Cited Web Sources</div>
              <div className="flex flex-wrap gap-x-5 gap-y-2">
                {sources.map((src, idx) => (
                  <a
                    key={idx}
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#c2410c] hover:underline"
                  >
                    <span className="max-w-[260px] truncate">{src.title || src.url}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* STAGE 3 */}
      {show('stage3') && (
        <section className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          <div className="px-6 py-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-lg font-semibold text-slate-900">
                03. Script &amp; Production Plan
              </h3>
              <p className="text-sm text-slate-500 mt-0.5 font-mono tabular-nums">
                {result.stage3.durationSeconds}s · {result.stage3.aspectRatio} vertical
              </p>
            </div>
            <CopyButton
              text={[
                `HOOK (0-3s): ${result.stage3.script.hook3s}`,
                ...result.stage3.script.bodyBeats.map(
                  (b) => `${b.timeRange} [${b.beat}]: ${b.spokenOrOnScreen}`,
                ),
                `CTA: ${result.stage3.script.cta}`,
              ].join('\n')}
              label="Copy Script"
            />
          </div>

          <div className="px-6 py-5 space-y-2 bg-slate-50/50">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-slate-500">Visual Style Lock</span>
              <CopyButton text={result.stage3.visualStyleLock} label="Copy Lock" />
            </div>
            <p className="text-sm font-mono text-slate-800 leading-relaxed">
              {result.stage3.visualStyleLock}
            </p>
          </div>

          <div className="px-6 py-5 space-y-4">
            <div className="text-xs font-medium text-slate-500">Script Beats</div>
            <div className="divide-y divide-slate-100">
              <div className="py-3 grid grid-cols-1 sm:grid-cols-[120px_1fr] gap-2">
                <div className="font-mono text-xs font-semibold text-[#c2410c]">0–3s · Hook</div>
                <p className="text-sm text-slate-900 font-medium leading-relaxed">
                  {result.stage3.script.hook3s}
                </p>
              </div>
              {result.stage3.script.bodyBeats.map((beat, idx) => (
                <div key={idx} className="py-3 grid grid-cols-1 sm:grid-cols-[120px_1fr] gap-2">
                  <div className="font-mono text-xs text-slate-500 tabular-nums">
                    {beat.timeRange}
                    <div className="font-sans text-slate-700 font-medium mt-0.5">{beat.beat}</div>
                  </div>
                  <p className="text-sm text-slate-800 leading-relaxed">{beat.spokenOrOnScreen}</p>
                </div>
              ))}
              <div className="py-3 grid grid-cols-1 sm:grid-cols-[120px_1fr] gap-2">
                <div className="font-mono text-xs font-semibold text-slate-900">Outro · CTA</div>
                <p className="text-sm text-slate-900 font-medium leading-relaxed">
                  {result.stage3.script.cta}
                </p>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <div className="px-6 pt-5 pb-2 text-xs font-medium text-slate-500">
              Scene-by-Scene Shot List
            </div>
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-medium text-slate-500 border-y border-slate-200">
                <tr>
                  <th className="py-2.5 pl-6 pr-2 w-14">Shot</th>
                  <th className="py-2.5 px-3 w-16 text-right">Dur</th>
                  <th className="py-2.5 px-3 w-36">Framing</th>
                  <th className="py-2.5 px-3 w-40">Camera Motion</th>
                  <th className="py-2.5 px-3">Visual Action</th>
                  <th className="py-2.5 pl-3 pr-6 w-64">VO / SFX / ASMR</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {result.stage3.shotList.map((shot) => (
                  <tr key={shot.shotNumber} className="hover:bg-slate-50/60 align-top">
                    <td className="py-3 pl-6 pr-2 font-mono text-xs font-semibold text-slate-900 tabular-nums">
                      S{String(shot.shotNumber).padStart(2, '0')}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-xs text-slate-700 tabular-nums">
                      {shot.durationSec}s
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-700">{shot.framing}</td>
                    <td className="py-3 px-3 text-xs text-slate-700">{shot.cameraMotion}</td>
                    <td className="py-3 px-3 text-xs text-slate-800 leading-relaxed">
                      {shot.visualAction}
                    </td>
                    <td className="py-3 pl-3 pr-6 text-xs text-slate-600 leading-relaxed">
                      {shot.audioAsmrNotes}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="px-6 py-5 grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="space-y-4">
              <div className="text-xs font-medium text-slate-500">Image Generation Prompts</div>
              <div className="divide-y divide-slate-100">
                {result.stage3.imagePrompts.map((item) => (
                  <div key={item.shotNumber} className="py-3 space-y-2 first:pt-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 font-mono">
                        Shot {String(item.shotNumber).padStart(2, '0')} · {item.label}
                      </span>
                      <CopyButton text={item.prompt} />
                    </div>
                    <p className="text-xs font-mono leading-relaxed text-slate-700 bg-slate-50 border border-slate-200 rounded-md p-3">
                      {item.prompt}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <div className="text-xs font-medium text-slate-500">Video Generation Prompts</div>
              <div className="divide-y divide-slate-100">
                {result.stage3.videoPrompts.map((item) => (
                  <div key={item.shotNumber} className="py-3 space-y-2 first:pt-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 font-mono">
                        Shot {String(item.shotNumber).padStart(2, '0')} · {item.label}
                      </span>
                      <CopyButton text={item.prompt} />
                    </div>
                    <p className="text-xs font-mono leading-relaxed text-slate-700 bg-slate-50 border border-slate-200 rounded-md p-3">
                      {item.prompt}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* STAGE 4 */}
      {show('stage4') && (
        <section className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          <div className="px-6 py-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-lg font-semibold text-slate-900">
                04. Quality Control Gatekeeper
              </h3>
              <p className="text-sm text-slate-600 mt-0.5">{result.stage4.statusReason}</p>
            </div>
            <StatusLabel status={result.stage4.status} />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-medium text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-6 w-52">Dimension</th>
                  <th className="py-2.5 px-4 w-24">Verdict</th>
                  <th className="py-2.5 px-6">Audit Findings</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {result.stage4.audits.map((a, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/60">
                    <td className="py-3 px-6 font-medium text-slate-900">{a.dimension}</td>
                    <td className="py-3 px-4 font-mono text-xs font-semibold">
                      <span
                        className={
                          a.result === 'PASS'
                            ? 'text-emerald-700'
                            : a.result === 'FIX'
                              ? 'text-amber-700'
                              : 'text-red-700'
                        }
                      >
                        {a.result}
                      </span>
                    </td>
                    <td className="py-3 px-6 text-slate-700">{a.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {result.stage4.exactFixes.length > 0 && (
            <div className="px-6 py-5 space-y-2">
              <div className="text-xs font-medium text-slate-500">Exact Fixes Required</div>
              <ul className="list-disc list-inside space-y-1.5 text-sm text-slate-800">
                {result.stage4.exactFixes.map((fix, idx) => (
                  <li key={idx}>{fix}</li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* STAGE 5 */}
      {show('stage5') && (
        <section className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          <div className="px-6 py-4">
            <h3 className="font-display text-lg font-semibold text-slate-900">
              05. Publishing &amp; Analytics Loop
            </h3>
            <p className="text-sm text-slate-500 mt-0.5">
              {result.stage5.mode === 'METRICS_LOOP'
                ? 'Top winners, bottom losers, hypotheses, and next week’s queue from your supplied metrics.'
                : 'No metrics supplied — complete posting checklist, A/B hook tests, and ready-to-paste metadata.'}
            </p>
          </div>

          {result.stage5.mode === 'METRICS_LOOP' && result.stage5.metricsAnalysis ? (
            <>
              <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
                <div className="p-6 space-y-4">
                  <div className="text-xs font-semibold text-emerald-700">Top 2 Winners</div>
                  <div className="divide-y divide-slate-100">
                    {result.stage5.metricsAnalysis.topWinners.map((w, idx) => (
                      <div key={idx} className="py-3 first:pt-0 last:pb-0 space-y-1">
                        <div className="text-sm font-semibold text-slate-900">{w.title}</div>
                        <div className="text-xs font-mono text-slate-500 tabular-nums">
                          {w.metricSummary}
                        </div>
                        <p className="text-sm text-slate-700 leading-relaxed">{w.hypothesis}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-6 space-y-4">
                  <div className="text-xs font-semibold text-red-700">Bottom 2 Losers</div>
                  <div className="divide-y divide-slate-100">
                    {result.stage5.metricsAnalysis.bottomLosers.map((l, idx) => (
                      <div key={idx} className="py-3 first:pt-0 last:pb-0 space-y-1">
                        <div className="text-sm font-semibold text-slate-900">{l.title}</div>
                        <div className="text-xs font-mono text-slate-500 tabular-nums">
                          {l.metricSummary}
                        </div>
                        <p className="text-sm text-slate-700 leading-relaxed">{l.hypothesis}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200">
                <div className="p-6 space-y-2">
                  <div className="text-xs font-semibold text-slate-900">Keep</div>
                  <ul className="space-y-1.5 text-sm text-slate-700 list-disc list-inside">
                    {result.stage5.metricsAnalysis.keepQueue.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div className="p-6 space-y-2">
                  <div className="text-xs font-semibold text-emerald-700">Double-Down</div>
                  <ul className="space-y-1.5 text-sm text-slate-700 list-disc list-inside">
                    {result.stage5.metricsAnalysis.doubleDownQueue.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div className="p-6 space-y-2">
                  <div className="text-xs font-semibold text-red-700">Retire</div>
                  <ul className="space-y-1.5 text-sm text-slate-700 list-disc list-inside">
                    {result.stage5.metricsAnalysis.retireQueue.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </>
          ) : result.stage5.prePublishPlan ? (
            <>
              <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
                <div className="p-6 space-y-3">
                  <div className="text-xs font-medium text-slate-500">Posting Checklist</div>
                  <ul className="space-y-2">
                    {result.stage5.prePublishPlan.postingChecklist.map((item, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-sm text-slate-800">
                        <input
                          type="checkbox"
                          id={`chk-${i}`}
                          className="mt-1 rounded border-slate-300 text-[#c2410c] focus:ring-[#c2410c]"
                        />
                        <label htmlFor={`chk-${i}`} className="cursor-pointer leading-relaxed">
                          {item}
                        </label>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-6 space-y-3">
                  <div className="text-xs font-medium text-slate-500">A/B Hook Tests</div>
                  <div className="divide-y divide-slate-100">
                    {result.stage5.prePublishPlan.abHookTests.map((t, i) => (
                      <div key={i} className="py-3 first:pt-0 last:pb-0 space-y-1">
                        <div className="text-xs font-semibold font-mono text-[#c2410c]">
                          {t.variant}
                        </div>
                        <p className="text-sm font-medium text-slate-900">“{t.hookLine}”</p>
                        <p className="text-xs text-slate-500">Measure: {t.whatToMeasure}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="p-6 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="text-xs font-medium text-slate-500">Exact Publish Metadata</div>
                  <CopyButton
                    text={[
                      `Title: ${result.stage5.prePublishPlan.metadata.title}`,
                      `Description: ${result.stage5.prePublishPlan.metadata.description}`,
                      `Tags: ${result.stage5.prePublishPlan.metadata.tags.join(', ')}`,
                      `Schedule: ${result.stage5.prePublishPlan.metadata.scheduleWindow}`,
                    ].join('\n')}
                    label="Copy Metadata"
                  />
                </div>
                <dl className="grid grid-cols-1 md:grid-cols-[140px_1fr] gap-y-3 gap-x-4 text-sm">
                  <dt className="text-slate-500 font-medium">Title</dt>
                  <dd className="text-slate-900 font-semibold">
                    {result.stage5.prePublishPlan.metadata.title}
                  </dd>
                  <dt className="text-slate-500 font-medium">Description</dt>
                  <dd className="text-slate-700 leading-relaxed">
                    {result.stage5.prePublishPlan.metadata.description}
                  </dd>
                  <dt className="text-slate-500 font-medium">Tags</dt>
                  <dd className="text-slate-700 font-mono text-xs leading-relaxed">
                    {result.stage5.prePublishPlan.metadata.tags.join(' · ')}
                  </dd>
                  <dt className="text-slate-500 font-medium">Schedule Window</dt>
                  <dd className="text-slate-900 font-mono text-xs">
                    {result.stage5.prePublishPlan.metadata.scheduleWindow}
                  </dd>
                </dl>
              </div>
            </>
          ) : null}
        </section>
      )}

      {/* Markdown Export View */}
      {activeTab === 'markdown' && (
        <section className="bg-white border border-slate-200 rounded-lg">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <h3 className="font-display text-lg font-semibold text-slate-900">
              Clean Markdown Report
            </h3>
            <div className="flex items-center gap-2">
              <CopyButton text={markdown} label="Copy Markdown" />
              <button
                type="button"
                onClick={() => downloadFile(`${safeSlug}.md`, markdown, 'text/markdown;charset=utf-8')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                <span>Download .md</span>
              </button>
            </div>
          </div>
          <pre className="p-6 text-xs font-mono leading-relaxed text-slate-800 overflow-x-auto clean-scroll whitespace-pre-wrap">
            {markdown}
          </pre>
        </section>
      )}

      {/* Compact JSON Summary Block (always shown on All Stages + JSON tab) */}
      {(activeTab === 'all' || activeTab === 'json') && (
        <section className="bg-white border border-slate-200 rounded-lg">
          <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <h3 className="font-display text-base font-semibold text-slate-900">
                JSON Summary Block
              </h3>
              <div className="inline-flex items-center p-0.5 rounded-md bg-slate-100 border border-slate-200">
                <button
                  type="button"
                  onClick={() => setJsonView('compact')}
                  className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer transition-colors ${
                    jsonView === 'compact'
                      ? 'bg-white text-slate-900'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Compact
                </button>
                <button
                  type="button"
                  onClick={() => setJsonView('full')}
                  className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer transition-colors ${
                    jsonView === 'full'
                      ? 'bg-white text-slate-900'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Full Payload
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <CopyButton
                text={jsonView === 'compact' ? compactJson : fullJson}
                label="Copy JSON"
              />
              <button
                type="button"
                onClick={() =>
                  downloadFile(
                    `${safeSlug}-${jsonView}.json`,
                    jsonView === 'compact' ? compactJson : fullJson,
                    'application/json;charset=utf-8',
                  )
                }
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                <span>Download .json</span>
              </button>
            </div>
          </div>
          <pre className="p-6 text-xs font-mono leading-relaxed text-slate-800 bg-slate-50/60 overflow-x-auto clean-scroll rounded-b-lg">
            {jsonView === 'compact' ? compactJson : fullJson}
          </pre>
        </section>
      )}
    </div>
  );
}

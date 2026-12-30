import type { GroundedSource, KatranResult } from '../types/katran';

export function buildCompactJsonSummary(result: KatranResult, sources: GroundedSource[]) {
  const winningIdea =
    result.stage2.ideas.find((i) => i.rank === result.stage2.selectedIdeaRank) ??
    result.stage2.ideas[0];

  return {
    controller: 'Katran',
    niche: result.summary.pageOrNiche,
    language_tone: result.summary.languageAndTone,
    web_grounded: result.summary.webGrounded,
    cited_sources_count: sources.length,
    selected_idea: winningIdea
      ? {
          title: winningIdea.title,
          scores: {
            hook: winningIdea.hookScore,
            novelty: winningIdea.noveltyScore,
            shareability: winningIdea.shareabilityScore,
            policy_safety: winningIdea.policySafetyScore,
          },
        }
      : null,
    production: {
      duration_sec: result.stage3.durationSeconds,
      aspect_ratio: result.stage3.aspectRatio,
      shots: result.stage3.shotList.length,
    },
    gatekeeper: {
      status: result.stage4.status,
      fixes_required: result.stage4.exactFixes.length,
    },
    stage5_mode: result.stage5.mode,
  };
}

export function resultToMarkdown(result: KatranResult, sources: GroundedSource[]): string {
  const lines: string[] = [];

  lines.push(`# Katran Content Operations Report`);
  lines.push(`- **Page / Niche:** ${result.summary.pageOrNiche}`);
  lines.push(`- **Language & Tone:** ${result.summary.languageAndTone}`);
  lines.push(`- **Gatekeeper Status:** ${result.stage4.status}`);
  lines.push(`- **Format:** ${result.stage3.durationSeconds}s · ${result.stage3.aspectRatio}`);
  lines.push(`- **Trend Grounding:** ${result.summary.webGrounded ? `Live web search (${sources.length} citations)` : 'Creative scouting (no live search)'}`);
  lines.push('');

  lines.push(`## STAGE 1 — MEMORY & CONTROLLER CHECK`);
  lines.push('');
  lines.push(`### Global Safety Rules`);
  for (const rule of result.stage1.globalSafetyRules) {
    lines.push(`- **[${rule.status}] ${rule.rule}** — ${rule.note}`);
  }
  lines.push('');
  lines.push(`### Page Memory Alignment`);
  lines.push(result.stage1.memoryAlignment);
  lines.push('');
  lines.push(`### Repetition Check`);
  lines.push(result.stage1.repetitionCheck);
  lines.push('');
  if (result.stage1.conflictsAndRisks.length > 0) {
    lines.push(`### Conflicts & Risks`);
    for (const c of result.stage1.conflictsAndRisks) {
      lines.push(`- **[${c.severity}] ${c.issue}** — Mitigation: ${c.mitigation}`);
    }
    lines.push('');
  }

  lines.push(`## STAGE 2 — IDEA & TREND SCOUT`);
  lines.push('');
  lines.push(`> ${result.stage2.searchWindowNote}`);
  lines.push('');
  lines.push(`| # | Idea | Hook | Novelty | Share | Safety | Signal |`);
  lines.push(`| - | ---- | ---- | ------- | ----- | ------ | ------ |`);
  for (const idea of result.stage2.ideas) {
    lines.push(
      `| ${idea.rank} | **${idea.title}** (${idea.angle}) | ${idea.hookScore}/10 | ${idea.noveltyScore}/10 | ${idea.shareabilityScore}/10 | ${idea.policySafetyScore}/10 | ${idea.sourceSignal} |`,
    );
  }
  lines.push('');
  const winner = result.stage2.ideas.find((i) => i.rank === result.stage2.selectedIdeaRank);
  lines.push(`**Selected Idea (#${result.stage2.selectedIdeaRank}):** ${winner ? winner.title : result.summary.selectedIdeaTitle}`);
  lines.push('');
  lines.push(result.stage2.selectionJustification);
  lines.push('');

  if (sources.length > 0) {
    lines.push(`### Cited Web Sources`);
    for (const s of sources) {
      lines.push(`- [${s.title || s.url}](${s.url})`);
    }
    lines.push('');
  }

  lines.push(`## STAGE 3 — SCRIPT & PRODUCTION PLAN`);
  lines.push('');
  lines.push(`**Format:** ${result.stage3.durationSeconds}s (${result.stage3.aspectRatio})`);
  lines.push(`**Visual Style Lock:** ${result.stage3.visualStyleLock}`);
  lines.push('');
  lines.push(`### Script`);
  lines.push(`- **0–3s Hook:** ${result.stage3.script.hook3s}`);
  for (const b of result.stage3.script.bodyBeats) {
    lines.push(`- **${b.timeRange} — ${b.beat}:** ${b.spokenOrOnScreen}`);
  }
  lines.push(`- **CTA:** ${result.stage3.script.cta}`);
  lines.push('');
  lines.push(`### Scene-by-Scene Shot List`);
  lines.push(`| Shot | Dur | Framing | Camera Motion | Action | VO / SFX / ASMR |`);
  lines.push(`| ---- | --- | ------- | ------------- | ------ | --------------- |`);
  for (const s of result.stage3.shotList) {
    lines.push(
      `| ${s.shotNumber} | ${s.durationSec}s | ${s.framing} | ${s.cameraMotion} | ${s.visualAction} | ${s.audioAsmrNotes} |`,
    );
  }
  lines.push('');
  lines.push(`### Image Generation Prompts`);
  for (const p of result.stage3.imagePrompts) {
    lines.push(`- **Shot ${p.shotNumber} (${p.label}):** \`${p.prompt}\``);
  }
  lines.push('');
  lines.push(`### Video Generation Prompts`);
  for (const p of result.stage3.videoPrompts) {
    lines.push(`- **Shot ${p.shotNumber} (${p.label}):** \`${p.prompt}\``);
  }
  lines.push('');

  lines.push(`## STAGE 4 — QUALITY CONTROL GATEKEEPER`);
  lines.push('');
  lines.push(`**Status:** ${result.stage4.status}`);
  lines.push('');
  lines.push(result.stage4.statusReason);
  lines.push('');
  for (const a of result.stage4.audits) {
    lines.push(`- **[${a.result}] ${a.dimension}:** ${a.detail}`);
  }
  if (result.stage4.exactFixes.length > 0) {
    lines.push('');
    lines.push(`### Exact Fixes`);
    for (const f of result.stage4.exactFixes) {
      lines.push(`- ${f}`);
    }
  }
  lines.push('');

  lines.push(`## STAGE 5 — PUBLISHING & ANALYTICS LOOP`);
  lines.push('');
  if (result.stage5.mode === 'METRICS_LOOP' && result.stage5.metricsAnalysis) {
    const m = result.stage5.metricsAnalysis;
    lines.push(`### Top 2 Winners`);
    for (const w of m.topWinners) {
      lines.push(`- **${w.title}** (${w.metricSummary}) — Hypothesis: ${w.hypothesis}`);
    }
    lines.push('');
    lines.push(`### Bottom 2 Losers`);
    for (const l of m.bottomLosers) {
      lines.push(`- **${l.title}** (${l.metricSummary}) — Hypothesis: ${l.hypothesis}`);
    }
    lines.push('');
    lines.push(`### Next Week Queue`);
    lines.push(`- **Keep:** ${m.keepQueue.join(' · ') || 'None'}`);
    lines.push(`- **Double-Down:** ${m.doubleDownQueue.join(' · ') || 'None'}`);
    lines.push(`- **Retire:** ${m.retireQueue.join(' · ') || 'None'}`);
  } else if (result.stage5.prePublishPlan) {
    const p = result.stage5.prePublishPlan;
    lines.push(`### Posting Checklist`);
    for (const item of p.postingChecklist) {
      lines.push(`- [ ] ${item}`);
    }
    lines.push('');
    lines.push(`### A/B Hook Tests`);
    for (const t of p.abHookTests) {
      lines.push(`- **${t.variant}:** "${t.hookLine}" — Measure: ${t.whatToMeasure}`);
    }
    lines.push('');
    lines.push(`### Exact Publish Metadata`);
    lines.push(`- **Title:** ${p.metadata.title}`);
    lines.push(`- **Description:** ${p.metadata.description}`);
    lines.push(`- **Tags:** ${p.metadata.tags.join(', ')}`);
    lines.push(`- **Schedule Window:** ${p.metadata.scheduleWindow}`);
  }
  lines.push('');
  lines.push(`## JSON Summary`);
  lines.push('```json');
  lines.push(JSON.stringify(buildCompactJsonSummary(result, sources), null, 2));
  lines.push('```');

  return lines.join('\n');
}

export type SourceChannel =
  | 'YouTube'
  | 'Instagram Trends'
  | 'Google News'
  | 'X / Twitter'
  | 'LinkedIn'
  | 'Reddit';

export const ALL_SOURCES: SourceChannel[] = [
  'YouTube',
  'Instagram Trends',
  'Google News',
  'X / Twitter',
  'LinkedIn',
  'Reddit',
];

export type GatekeeperStatus = 'APPROVED' | 'NEEDS_REVISION' | 'REJECTED';

export interface KatranInputs {
  pageOrNiche: string;
  languageAndTone: string;
  sources: SourceChannel[];
  memoryGuidelines: string;
  recentMetrics: string;
  enableWebSearch: boolean;
}

export interface GroundedSource {
  url: string;
  title?: string;
}

export interface Stage1SafetyRule {
  rule: string;
  status: 'PASS' | 'FLAG' | 'WARNING';
  note: string;
}

export interface Stage1Conflict {
  issue: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH';
  mitigation: string;
}

export interface Stage2Idea {
  rank: number;
  title: string;
  angle: string;
  sourceSignal: string;
  hookScore: number;
  noveltyScore: number;
  shareabilityScore: number;
  policySafetyScore: number;
  whyItWorks: string;
}

export interface Stage3BodyBeat {
  timeRange: string;
  beat: string;
  spokenOrOnScreen: string;
}

export interface Stage3Shot {
  shotNumber: number;
  durationSec: number;
  framing: string;
  cameraMotion: string;
  visualAction: string;
  audioAsmrNotes: string;
}

export interface Stage3Prompt {
  shotNumber: number;
  label: string;
  prompt: string;
}

export interface Stage4AuditItem {
  dimension: 'Accuracy' | 'Pacing' | 'Aspect Ratio (9:16)' | 'Strike & Copyright Risk';
  result: 'PASS' | 'FIX' | 'FAIL';
  detail: string;
}

export interface Stage5MetricItem {
  title: string;
  metricSummary: string;
  hypothesis: string;
}

export interface Stage5AbHook {
  variant: string;
  hookLine: string;
  whatToMeasure: string;
}

export interface KatranResult {
  summary: {
    pageOrNiche: string;
    languageAndTone: string;
    selectedIdeaTitle: string;
    gatekeeperStatus: GatekeeperStatus;
    totalDurationSeconds: number;
    aspectRatio: string;
    mode: 'METRICS_LOOP' | 'PRE_PUBLISH_CHECKLIST';
    webGrounded: boolean;
  };
  stage1: {
    globalSafetyRules: Stage1SafetyRule[];
    memoryAlignment: string;
    conflictsAndRisks: Stage1Conflict[];
    repetitionCheck: string;
  };
  stage2: {
    searchWindowNote: string;
    ideas: Stage2Idea[];
    selectedIdeaRank: number;
    selectionJustification: string;
  };
  stage3: {
    durationSeconds: number;
    aspectRatio: string;
    visualStyleLock: string;
    script: {
      hook3s: string;
      bodyBeats: Stage3BodyBeat[];
      cta: string;
    };
    shotList: Stage3Shot[];
    imagePrompts: Stage3Prompt[];
    videoPrompts: Stage3Prompt[];
  };
  stage4: {
    status: GatekeeperStatus;
    statusReason: string;
    audits: Stage4AuditItem[];
    exactFixes: string[];
  };
  stage5: {
    mode: 'METRICS_LOOP' | 'PRE_PUBLISH_CHECKLIST';
    metricsAnalysis?: {
      topWinners: Stage5MetricItem[];
      bottomLosers: Stage5MetricItem[];
      keepQueue: string[];
      doubleDownQueue: string[];
      retireQueue: string[];
    } | null;
    prePublishPlan?: {
      postingChecklist: string[];
      abHookTests: Stage5AbHook[];
      metadata: {
        title: string;
        description: string;
        tags: string[];
        scheduleWindow: string;
      };
    } | null;
  };
}

export interface KatranRunRecord {
  id: string;
  createdAt: string;
  inputs: KatranInputs;
  result: KatranResult;
  sources: GroundedSource[];
  modelUsed: string;
}

export interface MemoryPreset {
  id: string;
  label: string;
  pageOrNiche: string;
  languageAndTone: string;
  memoryGuidelines: string;
  sources: SourceChannel[];
  sampleMetrics: string;
  referenceImage?: string;
}

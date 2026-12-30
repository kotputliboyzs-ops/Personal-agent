import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

// Allow packaged Android APK (Capacitor WebView) to call the hosted /api backend
app.use('/api', (req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    res.sendStatus(204);
    return;
  }
  next();
});

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-3.5-flash-lite';
const FALLBACK_MODELS = ['gemini-3.5-flash-lite', 'gemini-helium'];

async function runWithModelFallback(
  ai: GoogleGenAI,
  request: {
    input: string;
    system_instruction?: string;
    response_format?: { type: 'text'; mime_type: 'application/json'; schema: Record<string, unknown> };
  },
): Promise<{ outputText: string; modelUsed: string }> {
  let lastErr: unknown = null;

  for (let i = 0; i < FALLBACK_MODELS.length; i++) {
    const model = FALLBACK_MODELS[i];
    const maxAttempts = i === 0 ? 2 : 1;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const interaction = await ai.interactions.create({
          model,
          ...request,
          store: false,
        });
        const text = interaction.output_text?.trim();
        if (!text) {
          throw new Error('Model returned an empty response.');
        }
        return { outputText: text, modelUsed: model };
      } catch (err: unknown) {
        lastErr = err;
        const sdkErr = err as { status?: number; message?: string };
        const msg = sdkErr?.message || '';
        const isTransient =
          sdkErr?.status === 503 ||
          sdkErr?.status === 500 ||
          sdkErr?.status === 429 ||
          msg.includes('503') ||
          msg.includes('high demand') ||
          msg.includes('UNAVAILABLE');
        console.warn(
          `Katran model attempt failed (${model} #${attempt}, status=${sdkErr?.status ?? 'ERR'}): ${msg.slice(0, 140)}`,
        );
        if (!isTransient) throw err;
        if (attempt < maxAttempts) {
          await new Promise((resolve) => setTimeout(resolve, 900 * attempt));
        }
      }
    }
  }

  throw lastErr ?? new Error('Service is temporarily busy. Please try again in a moment.');
}

const ALLOWED_VOICES = new Set(['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr']);

// Audio TTS requires v1beta (SDK 3.0+ defaults to v1).
let cachedAudioAi: GoogleGenAI | null = null;
function getAudioAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in server environment secrets.');
  }
  if (!cachedAudioAi) {
    cachedAudioAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedAudioAi;
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in server environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

const KATRAN_JSON_SCHEMA = {
  type: 'object',
  properties: {
    summary: {
      type: 'object',
      properties: {
        pageOrNiche: { type: 'string' },
        languageAndTone: { type: 'string' },
        selectedIdeaTitle: { type: 'string' },
        gatekeeperStatus: { type: 'string', enum: ['APPROVED', 'NEEDS_REVISION', 'REJECTED'] },
        totalDurationSeconds: { type: 'integer' },
        aspectRatio: { type: 'string' },
        mode: { type: 'string', enum: ['METRICS_LOOP', 'PRE_PUBLISH_CHECKLIST'] },
        webGrounded: { type: 'boolean' },
      },
      required: [
        'pageOrNiche',
        'languageAndTone',
        'selectedIdeaTitle',
        'gatekeeperStatus',
        'totalDurationSeconds',
        'aspectRatio',
        'mode',
        'webGrounded',
      ],
    },
    stage1: {
      type: 'object',
      properties: {
        globalSafetyRules: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              rule: { type: 'string' },
              status: { type: 'string', enum: ['PASS', 'FLAG', 'WARNING'] },
              note: { type: 'string' },
            },
            required: ['rule', 'status', 'note'],
          },
        },
        memoryAlignment: { type: 'string' },
        conflictsAndRisks: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              issue: { type: 'string' },
              severity: { type: 'string', enum: ['LOW', 'MEDIUM', 'HIGH'] },
              mitigation: { type: 'string' },
            },
            required: ['issue', 'severity', 'mitigation'],
          },
        },
        repetitionCheck: { type: 'string' },
      },
      required: ['globalSafetyRules', 'memoryAlignment', 'conflictsAndRisks', 'repetitionCheck'],
    },
    stage2: {
      type: 'object',
      properties: {
        searchWindowNote: { type: 'string' },
        ideas: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              rank: { type: 'integer' },
              title: { type: 'string' },
              angle: { type: 'string' },
              sourceSignal: { type: 'string' },
              hookScore: { type: 'integer' },
              noveltyScore: { type: 'integer' },
              shareabilityScore: { type: 'integer' },
              policySafetyScore: { type: 'integer' },
              whyItWorks: { type: 'string' },
            },
            required: [
              'rank',
              'title',
              'angle',
              'sourceSignal',
              'hookScore',
              'noveltyScore',
              'shareabilityScore',
              'policySafetyScore',
              'whyItWorks',
            ],
          },
        },
        selectedIdeaRank: { type: 'integer' },
        selectionJustification: { type: 'string' },
      },
      required: ['searchWindowNote', 'ideas', 'selectedIdeaRank', 'selectionJustification'],
    },
    stage3: {
      type: 'object',
      properties: {
        durationSeconds: { type: 'integer' },
        aspectRatio: { type: 'string' },
        visualStyleLock: { type: 'string' },
        script: {
          type: 'object',
          properties: {
            hook3s: { type: 'string' },
            bodyBeats: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  timeRange: { type: 'string' },
                  beat: { type: 'string' },
                  spokenOrOnScreen: { type: 'string' },
                },
                required: ['timeRange', 'beat', 'spokenOrOnScreen'],
              },
            },
            cta: { type: 'string' },
          },
          required: ['hook3s', 'bodyBeats', 'cta'],
        },
        shotList: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              shotNumber: { type: 'integer' },
              durationSec: { type: 'integer' },
              framing: { type: 'string' },
              cameraMotion: { type: 'string' },
              visualAction: { type: 'string' },
              audioAsmrNotes: { type: 'string' },
            },
            required: [
              'shotNumber',
              'durationSec',
              'framing',
              'cameraMotion',
              'visualAction',
              'audioAsmrNotes',
            ],
          },
        },
        imagePrompts: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              shotNumber: { type: 'integer' },
              label: { type: 'string' },
              prompt: { type: 'string' },
            },
            required: ['shotNumber', 'label', 'prompt'],
          },
        },
        videoPrompts: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              shotNumber: { type: 'integer' },
              label: { type: 'string' },
              prompt: { type: 'string' },
            },
            required: ['shotNumber', 'label', 'prompt'],
          },
        },
      },
      required: [
        'durationSeconds',
        'aspectRatio',
        'visualStyleLock',
        'script',
        'shotList',
        'imagePrompts',
        'videoPrompts',
      ],
    },
    stage4: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: ['APPROVED', 'NEEDS_REVISION', 'REJECTED'] },
        statusReason: { type: 'string' },
        audits: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              dimension: {
                type: 'string',
                enum: ['Accuracy', 'Pacing', 'Aspect Ratio (9:16)', 'Strike & Copyright Risk'],
              },
              result: { type: 'string', enum: ['PASS', 'FIX', 'FAIL'] },
              detail: { type: 'string' },
            },
            required: ['dimension', 'result', 'detail'],
          },
        },
        exactFixes: {
          type: 'array',
          items: { type: 'string' },
        },
      },
      required: ['status', 'statusReason', 'audits', 'exactFixes'],
    },
    stage5: {
      type: 'object',
      properties: {
        mode: { type: 'string', enum: ['METRICS_LOOP', 'PRE_PUBLISH_CHECKLIST'] },
        metricsAnalysis: {
          type: 'object',
          properties: {
            topWinners: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  metricSummary: { type: 'string' },
                  hypothesis: { type: 'string' },
                },
                required: ['title', 'metricSummary', 'hypothesis'],
              },
            },
            bottomLosers: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  metricSummary: { type: 'string' },
                  hypothesis: { type: 'string' },
                },
                required: ['title', 'metricSummary', 'hypothesis'],
              },
            },
            keepQueue: { type: 'array', items: { type: 'string' } },
            doubleDownQueue: { type: 'array', items: { type: 'string' } },
            retireQueue: { type: 'array', items: { type: 'string' } },
          },
          required: ['topWinners', 'bottomLosers', 'keepQueue', 'doubleDownQueue', 'retireQueue'],
        },
        prePublishPlan: {
          type: 'object',
          properties: {
            postingChecklist: { type: 'array', items: { type: 'string' } },
            abHookTests: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  variant: { type: 'string' },
                  hookLine: { type: 'string' },
                  whatToMeasure: { type: 'string' },
                },
                required: ['variant', 'hookLine', 'whatToMeasure'],
              },
            },
            metadata: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                description: { type: 'string' },
                tags: { type: 'array', items: { type: 'string' } },
                scheduleWindow: { type: 'string' },
              },
              required: ['title', 'description', 'tags', 'scheduleWindow'],
            },
          },
          required: ['postingChecklist', 'abHookTests', 'metadata'],
        },
      },
      required: ['mode'],
    },
  },
  required: ['summary', 'stage1', 'stage2', 'stage3', 'stage4', 'stage5'],
};

function sanitizeString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'katran' });
});

app.post('/api/katran/tts', async (req, res) => {
  try {
    const text = sanitizeString(req.body?.text, 3000);
    const requestedVoice = sanitizeString(req.body?.voice, 32);
    const voice = ALLOWED_VOICES.has(requestedVoice) ? requestedVoice : 'Puck';
    const language = sanitizeString(req.body?.language, 16) || 'en-IN';
    const style =
      sanitizeString(req.body?.style, 200) ||
      'Natural, energetic short-form video narrator with crisp pacing and warm tone';

    if (!text) {
      res.status(400).json({ error: 'Script text is required to generate voiceover.' });
      return;
    }

    const audioAi = getAudioAiClient();
    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [
        {
          type: 'text',
          text,
          annotations: [
            {
              type: 'speech_metadata',
              style,
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language,
            voice,
          },
        ],
      },
      store: false,
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      throw new Error(`No audio returned by voice model (status: ${interaction.status ?? 'unknown'})`);
    }

    const wavBuffer = Buffer.from(audio.data, 'base64');
    res.setHeader('Content-Type', 'audio/wav');
    res.setHeader('Content-Length', String(wavBuffer.length));
    res.send(wavBuffer);
  } catch (err: unknown) {
    const sdkErr = err as { status?: number; message?: string; name?: string };
    const message = sdkErr?.message || (err instanceof Error ? err.message : 'Voice generation failed.');
    const rawStatus = typeof sdkErr?.status === 'number' ? sdkErr.status : undefined;
    console.error(`Katran TTS failed (${rawStatus ?? 'ERR'} ${sdkErr?.name ?? 'Error'}): ${message.slice(0, 260)}`);

    let status = 500;
    let userMessage = message;
    if (rawStatus === 403 || message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED')) {
      status = 403;
      userMessage = 'Please check your API key in Settings > Secrets and try again.';
    } else if (rawStatus === 429 || message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
      status = 429;
      userMessage = 'Voice API quota reached. Please wait a moment and try again.';
    } else if (message.includes('GEMINI_API_KEY')) {
      status = 503;
      userMessage = 'GEMINI_API_KEY is not configured yet.';
    }
    res.status(status).json({ error: userMessage });
  }
});

app.post('/api/katran/run', async (req, res) => {
  try {
    const pageOrNiche = sanitizeString(req.body?.pageOrNiche, 300);
    const languageAndTone = sanitizeString(req.body?.languageAndTone, 300);
    const memoryGuidelines = sanitizeString(req.body?.memoryGuidelines, 2500);
    const recentMetrics = sanitizeString(req.body?.recentMetrics, 4000);
    const enableWebSearch = Boolean(req.body?.enableWebSearch);
    const rawSources = Array.isArray(req.body?.sources) ? req.body.sources : [];
    const sourcesList = rawSources
      .filter((s: unknown): s is string => typeof s === 'string' && s.trim().length > 0)
      .slice(0, 8);

    if (!pageOrNiche) {
      res.status(400).json({ error: 'Page / Niche is required.' });
      return;
    }

    const ai = getAiClient();
    const hasMetrics = recentMetrics.length > 0;
    const sourcesLabel =
      sourcesList.length > 0
        ? sourcesList.join(', ')
        : 'YouTube, Instagram Trends, Google News, X / Twitter, LinkedIn, Reddit';

    // Step A (optional): live web trend scout using google_search grounding
    let groundedBrief = '';
    let webSearchUnavailableReason: string | null = null;
    const citedSources: Array<{ url: string; title?: string }> = [];
    const seenUrls = new Set<string>();

    if (enableWebSearch) {
      try {
        const todayIso = new Date().toISOString().slice(0, 10);
        const searchInteraction = await ai.interactions.create({
          model: MODEL_NAME,
          input: [
            `Today's date is ${todayIso}.`,
            `Research current short-form video angles, seasonal conversations, and trending topics from the last 24-72 hours (or current week if niche moves slower) across ${sourcesLabel} relevant to this vertical video niche: "${pageOrNiche}".`,
            `Rules: Only cite real signals you find in search results. Never invent view counts, viral percentages, or breaking news.`,
            `Summarize 6-8 concrete observations with source context, noting explicitly where no verified 24-72h breaking signal exists.`,
          ].join('\n'),
          tools: [{ type: 'google_search' }],
          store: false,
        });

        groundedBrief = searchInteraction.output_text?.trim() || '';

        for (const step of searchInteraction.steps ?? []) {
          if (step.type === 'model_output') {
            for (const block of step.content ?? []) {
              if (block.type === 'text') {
                for (const ann of block.annotations ?? []) {
                  if (ann.type === 'url_citation' && ann.url && !seenUrls.has(ann.url)) {
                    seenUrls.add(ann.url);
                    citedSources.push({ url: ann.url, title: ann.title });
                  }
                }
              }
            }
          }
        }
      } catch (searchErr: unknown) {
        const sErr = searchErr as { status?: number; message?: string };
        const sStatus = sErr?.status;
        const sMsg = sErr?.message || 'Live web search unavailable';
        console.warn(`Katran web search skipped (${sStatus ?? 'unknown'}): ${sMsg.slice(0, 180)}`);
        webSearchUnavailableReason =
          sStatus === 429 || sMsg.includes('429') || sMsg.includes('quota')
            ? 'Live web search quota limit reached on this API key — continued with evergreen creative scouting (no live breaking news claimed).'
            : 'Live web search was temporarily unavailable — continued with evergreen creative scouting.';
      }
    }

    const webUsedSuccessfully = enableWebSearch && !webSearchUnavailableReason && citedSources.length > 0;

    // Step B: Full 5-stage structured Katran synthesis
    const systemInstruction = [
      `You are "Katran", an all-in-one AI Content Operations Controller for vertical short-form video pages (YouTube Shorts & Instagram Reels).`,
      `Execute all 5 stages rigorously and return strictly valid JSON matching the schema.`,
      `Critical truthfulness rules:`,
      `- Never invent verified stats, view counts, engagement rates, or breaking news.`,
      `- If live web search notes are NOT provided, explicitly state in stage2.searchWindowNote that ideas are creative/evergreen format scouts (not verified 24-72h breaking news) and label sourceSignal transparently.`,
      `- If live web search notes ARE provided, only reference real signals present in those notes and note any gaps honestly.`,
      `- Always enforce 9:16 vertical framing, 30-60s pacing, crisp 0-3s hook, and strict visual consistency across all image and video generation prompts.`,
      `- In stage1.globalSafetyRules, always cover: (1) No copyright logos or watermarks, (2) No unverified claims, (3) No spam or reused-framing triggers.`,
      `- In stage2.ideas, return exactly 5 ranked ideas (rank 1 to 5) with integer scores from 1 to 10 for hookScore, noveltyScore, shareabilityScore, and policySafetyScore.`,
      `- In stage3, make sure the sum of shotList durationSec equals durationSeconds (between 30 and 60). Include matching detailed imagePrompts and videoPrompts repeating/anchoring the visualStyleLock.`,
      `- In stage4, audit ALL 4 dimensions: "Accuracy", "Pacing", "Aspect Ratio (9:16)", and "Strike & Copyright Risk". Be honest — if there is any risk or tightening needed, use NEEDS_REVISION with concrete exactFixes.`,
      hasMetrics
        ? `- In stage5, set mode to "METRICS_LOOP" and populate metricsAnalysis (topWinners: 2 items, bottomLosers: 2 items, keepQueue, doubleDownQueue, retireQueue) strictly derived from the user's supplied metrics. Do not invent numbers that aren't in the input.`
        : `- In stage5, set mode to "PRE_PUBLISH_CHECKLIST" and populate prePublishPlan (postingChecklist, abHookTests with 2-3 hook variants, and exact metadata: title, description, tags, scheduleWindow).`,
    ].join('\n');

    const userPrompt = [
      `INPUTS:`,
      `- Page / Niche: ${pageOrNiche}`,
      `- Language & Tone: ${languageAndTone || 'Conversational English, crisp and high-retention'}`,
      `- Sources to check: ${sourcesLabel}`,
      `- Memory / Guidelines: ${memoryGuidelines || 'None provided — apply standard brand safety and visual consistency rules.'}`,
      `- Recent Metrics (last 7 days): ${hasMetrics ? recentMetrics : 'NOT PROVIDED — output Pre-Publish Checklist & A/B Hook Test plan in Stage 5.'}`,
      enableWebSearch && !webSearchUnavailableReason
        ? `\nLIVE WEB SEARCH SCOUT NOTES:\n${groundedBrief || 'No strong live signals returned; be transparent and avoid inventing breaking news.'}`
        : `\nLIVE WEB SEARCH: ${webSearchUnavailableReason || 'Disabled by user.'} Scout evergreen high-retention angles and explicitly note that no live 24-72h news verification was performed.`,
    ].join('\n');

    const { outputText: jsonText, modelUsed } = await runWithModelFallback(ai, {
      input: userPrompt,
      system_instruction: systemInstruction,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: KATRAN_JSON_SCHEMA,
      },
    });

    const parsed = JSON.parse(jsonText);
    if (parsed.summary) {
      parsed.summary.webGrounded = webUsedSuccessfully;
      parsed.summary.mode = hasMetrics ? 'METRICS_LOOP' : 'PRE_PUBLISH_CHECKLIST';
    }
    if (parsed.stage5) {
      parsed.stage5.mode = hasMetrics ? 'METRICS_LOOP' : 'PRE_PUBLISH_CHECKLIST';
    }

    res.json({
      result: parsed,
      sources: citedSources,
      modelUsed,
      createdAt: new Date().toISOString(),
      warning: webSearchUnavailableReason,
    });
  } catch (err: unknown) {
    const sdkErr = err as { status?: number; message?: string; name?: string };
    const message = sdkErr?.message || (err instanceof Error ? err.message : 'Unexpected server error.');
    const rawStatus = typeof sdkErr?.status === 'number' ? sdkErr.status : undefined;
    console.error(`Katran run failed (${rawStatus ?? 'ERR'} ${sdkErr?.name ?? 'Error'}): ${message.slice(0, 300)}`);

    let status = 500;
    let userMessage = message;

    if (
      rawStatus === 403 ||
      message.includes('API_KEY_INVALID') ||
      message.includes('PERMISSION_DENIED') ||
      message.includes('403')
    ) {
      status = 403;
      userMessage = 'Please check your API key in Settings > Secrets and try again.';
    } else if (rawStatus === 503 || message.includes('503') || message.includes('high demand')) {
      status = 503;
      userMessage = 'Server is temporarily busy right now. Please tap Run again in a few seconds.';
    } else if (rawStatus === 429 || message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
      status = 429;
      userMessage = 'API quota reached. Wait a moment or check your API key tier in Settings > Secrets.';
    } else if (message.includes('GEMINI_API_KEY')) {
      status = 503;
      userMessage = 'GEMINI_API_KEY is not configured yet. Add it in Settings > Secrets.';
    }

    res.status(status).json({ error: userMessage });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Katran server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Katran server:', err);
  process.exit(1);
});

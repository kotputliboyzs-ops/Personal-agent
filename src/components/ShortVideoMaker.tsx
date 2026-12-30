import {
  Download,
  ImagePlus,
  Loader2,
  Mic,
  Music,
  Pause,
  Play,
  RotateCcw,
  Trash2,
  Video,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { apiUrl } from '../lib/api';
import { REFERENCE_FRAMES } from '../lib/presets';
import type { KatranRunRecord } from '../types/katran';
import { CopyButton } from './CopyButton';

interface ShortVideoMakerProps {
  run: KatranRunRecord;
}

interface SlideScene {
  label: string;
  text: string;
  durationSec: number;
  kind: 'hook' | 'beat' | 'cta';
}

const WIDTH = 720;
const HEIGHT = 1280;

const VOICES = [
  { id: 'Puck', label: 'Puck — Energetic Creator' },
  { id: 'Kore', label: 'Kore — Clear & Warm' },
  { id: 'Charon', label: 'Charon — Deep Narrator' },
  { id: 'Fenrir', label: 'Fenrir — Bold & Punchy' },
  { id: 'Zephyr', label: 'Zephyr — Calm & Soft' },
];

const LANGUAGES = [
  { id: 'en-IN', label: 'Hinglish / Indian English' },
  { id: 'hi-IN', label: 'Hindi' },
  { id: 'en-US', label: 'US English' },
];

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function chooseSupportedMime(): { mimeType: string; ext: 'mp4' | 'webm' } {
  const candidates: Array<{ mimeType: string; ext: 'mp4' | 'webm' }> = [
    { mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
    { mimeType: 'video/mp4', ext: 'mp4' },
    { mimeType: 'video/webm;codecs=vp9,opus', ext: 'webm' },
    { mimeType: 'video/webm;codecs=vp8,opus', ext: 'webm' },
    { mimeType: 'video/webm', ext: 'webm' },
  ];
  if (typeof MediaRecorder === 'undefined') {
    return { mimeType: 'video/webm', ext: 'webm' };
  }
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c.mimeType)) return c;
  }
  return { mimeType: '', ext: 'webm' };
}

export function ShortVideoMaker({ run }: ShortVideoMakerProps) {
  const { result } = run;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animRef = useRef<number | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const startTimeRef = useRef<number>(0);
  const imagesCacheRef = useRef<HTMLImageElement[]>([]);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioSourceNodeRef = useRef<MediaElementAudioSourceNode | null>(null);
  const audioDestNodeRef = useRef<MediaStreamAudioDestinationNode | null>(null);

  const isFoodPreset = /food|tikki|paneer|chai|recipe|indian|kitchen|chaat/i.test(
    result.summary.pageOrNiche,
  );
  const looksHinglish = /hinglish|hindi|desi/i.test(result.summary.languageAndTone);

  const defaultBgUrls = useMemo(
    () => (isFoodPreset ? REFERENCE_FRAMES.map((f) => f.image) : []),
    [isFoodPreset],
  );

  const [bgUrls, setBgUrls] = useState<string[]>(defaultBgUrls);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioName, setAudioName] = useState<string | null>(null);
  const [audioDurationSec, setAudioDurationSec] = useState<number | null>(null);
  const [voice, setVoice] = useState('Puck');
  const [voiceLang, setVoiceLang] = useState(looksHinglish ? 'en-IN' : 'en-US');
  const [isGeneratingVoice, setIsGeneratingVoice] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [progressSec, setProgressSec] = useState(0);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [downloadExt, setDownloadExt] = useState<'mp4' | 'webm'>('webm');
  const [statusError, setStatusError] = useState<string | null>(null);

  const fullNarrationText = useMemo(() => {
    const parts = [
      result.stage3.script.hook3s,
      ...result.stage3.script.bodyBeats.map((b) => b.spokenOrOnScreen),
      result.stage3.script.cta,
    ];
    return parts.filter(Boolean).join('. ').slice(0, 2800);
  }, [result.stage3.script]);

  const rawScenes: SlideScene[] = useMemo(() => {
    const list: SlideScene[] = [
      {
        label: 'HOOK',
        text: result.stage3.script.hook3s,
        durationSec: 3.5,
        kind: 'hook',
      },
    ];
    const beats = result.stage3.script.bodyBeats;
    const perBeatSec = beats.length > 0 ? Math.max(3, Math.min(6, 20 / beats.length)) : 4;
    for (const beat of beats) {
      list.push({
        label: beat.beat.toUpperCase(),
        text: beat.spokenOrOnScreen,
        durationSec: perBeatSec,
        kind: 'beat',
      });
    }
    list.push({
      label: 'CALL TO ACTION',
      text: result.stage3.script.cta,
      durationSec: 4,
      kind: 'cta',
    });
    return list;
  }, [result.stage3.script]);

  // Scale scene timings proportionally to match real voiceover duration when loaded
  const scenes: SlideScene[] = useMemo(() => {
    if (!audioDurationSec || audioDurationSec <= 1) return rawScenes;
    const rawTotal = rawScenes.reduce((s, item) => s + item.durationSec, 0);
    const scale = audioDurationSec / rawTotal;
    return rawScenes.map((item) => ({
      ...item,
      durationSec: item.durationSec * scale,
    }));
  }, [rawScenes, audioDurationSec]);

  const totalDurationSec = useMemo(
    () => scenes.reduce((sum, s) => sum + s.durationSec, 0),
    [scenes],
  );

  const meta = result.stage5.prePublishPlan?.metadata ?? {
    title: result.summary.selectedIdeaTitle,
    description: result.stage3.script.hook3s,
    tags: ['#Shorts', '#Reels', '#Katran'],
    scheduleWindow: '7:00 PM – 9:30 PM IST',
  };

  // Preload background images whenever list changes
  useEffect(() => {
    let active = true;
    const loaded: HTMLImageElement[] = [];

    if (bgUrls.length === 0) {
      imagesCacheRef.current = [];
      return;
    }

    bgUrls.forEach((url) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (!active) return;
        loaded.push(img);
        imagesCacheRef.current = [...loaded];
        drawFrame(progressSec);
      };
      img.src = url;
    });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bgUrls]);

  const drawFrame = (tSec: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const clamped = Math.max(0, Math.min(tSec, totalDurationSec));

    let acc = 0;
    let sceneIdx = 0;
    let sceneElapsed = 0;
    for (let i = 0; i < scenes.length; i++) {
      if (clamped <= acc + scenes[i].durationSec || i === scenes.length - 1) {
        sceneIdx = i;
        sceneElapsed = clamped - acc;
        break;
      }
      acc += scenes[i].durationSec;
    }

    const scene = scenes[sceneIdx];
    const sceneProgress = Math.max(0, Math.min(1, sceneElapsed / scene.durationSec));
    const overallProgress = totalDurationSec > 0 ? clamped / totalDurationSec : 0;

    // 1. Background (image with Ken Burns zoom OR moody warm studio gradient)
    const imgs = imagesCacheRef.current;
    if (imgs.length > 0) {
      const img = imgs[sceneIdx % imgs.length];
      const scale = 1.06 + sceneProgress * 0.08;
      const imgRatio = img.width / img.height;
      const canvasRatio = WIDTH / HEIGHT;
      let drawW = WIDTH * scale;
      let drawH = HEIGHT * scale;
      if (imgRatio > canvasRatio) {
        drawW = drawH * imgRatio;
      } else {
        drawH = drawW / imgRatio;
      }
      const dx = (WIDTH - drawW) / 2;
      const dy = (HEIGHT - drawH) / 2;
      ctx.drawImage(img, dx, dy, drawW, drawH);

      const grad = ctx.createLinearGradient(0, 0, 0, HEIGHT);
      grad.addColorStop(0, 'rgba(12, 10, 9, 0.55)');
      grad.addColorStop(0.5, 'rgba(12, 10, 9, 0.45)');
      grad.addColorStop(1, 'rgba(12, 10, 9, 0.85)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    } else {
      const grad = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
      const shift = sceneIdx % 2 === 0 ? 0 : 1;
      grad.addColorStop(0, shift ? '#1c1917' : '#291f1a');
      grad.addColorStop(0.55, '#181512');
      grad.addColorStop(1, '#0c0a09');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      const orb = ctx.createRadialGradient(
        WIDTH * (0.3 + 0.4 * sceneProgress),
        HEIGHT * 0.35,
        20,
        WIDTH * 0.5,
        HEIGHT * 0.4,
        420,
      );
      orb.addColorStop(0, 'rgba(194, 65, 12, 0.28)');
      orb.addColorStop(1, 'rgba(194, 65, 12, 0)');
      ctx.fillStyle = orb;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }

    // 2. Top progress bar
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fillRect(48, 56, WIDTH - 96, 6);
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(48, 56, (WIDTH - 96) * overallProgress, 6);

    // 3. Top niche label
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '500 22px "DM Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(result.summary.pageOrNiche.slice(0, 42), 48, 108);

    // 4. Scene kicker label (smooth slide-fade)
    const fadeIn = Math.min(1, sceneElapsed / 0.32);
    const yOffset = (1 - fadeIn) * 24;

    ctx.save();
    ctx.globalAlpha = fadeIn;
    ctx.textAlign = 'center';

    ctx.fillStyle = scene.kind === 'hook' ? '#fdba74' : scene.kind === 'cta' ? '#fb923c' : '#e7e5e4';
    ctx.font = '600 24px "IBM Plex Mono", monospace';
    ctx.fillText(
      `${sceneIdx + 1}/${scenes.length}  ·  ${scene.label.slice(0, 26)}`,
      WIDTH / 2,
      HEIGHT * 0.38 + yOffset,
    );

    // 5. Main caption text
    const fontSize = scene.kind === 'hook' ? 54 : scene.kind === 'cta' ? 48 : 44;
    ctx.font = `600 ${fontSize}px "DM Sans", sans-serif`;
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 18;
    const lines = wrapText(ctx, scene.text, WIDTH - 110);
    const lineHeight = fontSize * 1.24;
    const blockStartY = HEIGHT * 0.46 + yOffset;
    lines.slice(0, 7).forEach((line, idx) => {
      ctx.fillText(line, WIDTH / 2, blockStartY + idx * lineHeight);
    });
    ctx.restore();

    // 6. Bottom title
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.font = '500 22px "DM Sans", sans-serif';
    ctx.fillText(result.summary.selectedIdeaTitle.slice(0, 44), WIDTH / 2, HEIGHT - 84);
  };

  useEffect(() => {
    drawFrame(progressSec);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scenes, bgUrls]);

  const stopLoop = () => {
    if (animRef.current !== null) {
      cancelAnimationFrame(animRef.current);
      animRef.current = null;
    }
    if (audioElRef.current) {
      audioElRef.current.pause();
    }
    setIsPlaying(false);
  };

  const handleGenerateVoice = async () => {
    setVoiceError(null);
    setIsGeneratingVoice(true);
    stopLoop();

    try {
      const response = await fetch(apiUrl('/api/katran/tts'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: fullNarrationText,
          voice,
          language: voiceLang,
          style: `Natural, expressive, engaging short-form video voiceover matching this tone: ${result.summary.languageAndTone || 'crisp and playful'}`,
        }),
      });

      if (!response.ok) {
        const contentType = response.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
          throw new Error('Server URL not connected. Publish the app and set Server URL in Options.');
        }
        const errPayload = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(errPayload.error || 'Voiceover generation failed.');
      }

      const ct = response.headers.get('content-type') || '';
      if (!ct.includes('audio/')) {
        throw new Error('Server URL not connected. Publish the app and set Server URL in Options.');
      }

      const wavBlob = await response.blob();
      const nextUrl = URL.createObjectURL(wavBlob);
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      setAudioUrl(nextUrl);
      setAudioName(`AI Voiceover (${voice} · ${voiceLang})`);
      setProgressSec(0);
    } catch (err: unknown) {
      setVoiceError(err instanceof Error ? err.message : 'Could not generate voiceover.');
    } finally {
      setIsGeneratingVoice(false);
    }
  };

  const ensureAudioGraph = () => {
    const audioEl = audioElRef.current;
    if (!audioEl) return null;
    if (!audioCtxRef.current) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      audioCtxRef.current = new AudioCtx();
    }
    const ctx = audioCtxRef.current;
    if (!audioSourceNodeRef.current) {
      audioSourceNodeRef.current = ctx.createMediaElementSource(audioEl);
      audioDestNodeRef.current = ctx.createMediaStreamDestination();
      audioSourceNodeRef.current.connect(audioDestNodeRef.current);
      audioSourceNodeRef.current.connect(ctx.destination);
    }
    return { ctx, dest: audioDestNodeRef.current };
  };

  const handleTogglePreview = async () => {
    if (isRecording) return;
    if (isPlaying) {
      stopLoop();
      return;
    }
    const startOffset = progressSec >= totalDurationSec ? 0 : progressSec;
    startTimeRef.current = performance.now() - startOffset * 1000;
    setIsPlaying(true);

    if (audioElRef.current && audioUrl) {
      if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
        await audioCtxRef.current.resume().catch(() => {});
      }
      audioElRef.current.currentTime = Math.min(
        startOffset,
        Math.max(0, (audioDurationSec ?? startOffset) - 0.05),
      );
      audioElRef.current.play().catch(() => {});
    }

    const tick = (now: number) => {
      const elapsed = (now - startTimeRef.current) / 1000;
      if (elapsed >= totalDurationSec) {
        drawFrame(totalDurationSec);
        setProgressSec(totalDurationSec);
        stopLoop();
        return;
      }
      drawFrame(elapsed);
      setProgressSec(elapsed);
      animRef.current = requestAnimationFrame(tick);
    };
    animRef.current = requestAnimationFrame(tick);
  };

  const handleReset = () => {
    if (isRecording) return;
    stopLoop();
    setProgressSec(0);
    drawFrame(0);
  };

  const handleRecordAndExport = async () => {
    setStatusError(null);
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (typeof MediaRecorder === 'undefined' || !canvas.captureStream) {
      setStatusError('Your browser does not support video recording. Try Chrome on desktop or Android.');
      return;
    }

    stopLoop();
    if (downloadUrl) {
      URL.revokeObjectURL(downloadUrl);
      setDownloadUrl(null);
    }

    try {
      const stream = canvas.captureStream(30);

      // Mix generated or uploaded voiceover reliably through Web Audio API
      if (audioElRef.current && audioUrl) {
        const graph = ensureAudioGraph();
        if (graph?.ctx && graph.dest) {
          if (graph.ctx.state === 'suspended') {
            await graph.ctx.resume().catch(() => {});
          }
          for (const track of graph.dest.stream.getAudioTracks()) {
            stream.addTrack(track);
          }
          audioElRef.current.currentTime = 0;
          await audioElRef.current.play().catch(() => {});
        }
      }

      const { mimeType, ext } = chooseSupportedMime();
      setDownloadExt(ext);
      const chunks: BlobPart[] = [];
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 4_000_000 })
        : new MediaRecorder(stream);

      recorderRef.current = recorder;
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: mimeType || 'video/webm' });
        const url = URL.createObjectURL(blob);
        setDownloadUrl(url);
        setIsRecording(false);
        setIsPlaying(false);
        if (audioElRef.current) audioElRef.current.pause();
      };

      setIsRecording(true);
      setIsPlaying(true);
      setProgressSec(0);
      drawFrame(0);
      recorder.start(250);

      startTimeRef.current = performance.now();
      const tick = (now: number) => {
        const elapsed = (now - startTimeRef.current) / 1000;
        if (elapsed >= totalDurationSec) {
          drawFrame(totalDurationSec);
          setProgressSec(totalDurationSec);
          if (recorder.state === 'recording') recorder.stop();
          return;
        }
        drawFrame(elapsed);
        setProgressSec(elapsed);
        animRef.current = requestAnimationFrame(tick);
      };
      animRef.current = requestAnimationFrame(tick);
    } catch (err: unknown) {
      setIsRecording(false);
      setIsPlaying(false);
      setStatusError(err instanceof Error ? err.message : 'Failed to create video.');
    }
  };

  useEffect(() => {
    return () => {
      if (animRef.current !== null) cancelAnimationFrame(animRef.current);
      if (recorderRef.current && recorderRef.current.state === 'recording') {
        recorderRef.current.stop();
      }
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleUploadImages = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    const urls = files.map((file) => URL.createObjectURL(file));
    setBgUrls(urls);
    e.target.value = '';
  };

  const handleUploadAudio = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl(URL.createObjectURL(file));
    setAudioName(file.name);
    setAudioDurationSec(null);
    e.target.value = '';
  };

  const safeFileName =
    result.summary.selectedIdeaTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 36) || 'katran-short';

  return (
    <section className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
      <div className="px-6 py-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-semibold text-slate-900">
            9:16 Short Video Studio with AI Voiceover
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Generate a realistic voiceover from your script, sync slides automatically, and export your vertical Short.
          </p>
        </div>
        <div className="text-xs font-mono text-slate-500 tabular-nums">
          {WIDTH}×{HEIGHT} · {totalDurationSec.toFixed(1)}s · {scenes.length} scenes
        </div>
      </div>

      <div className="p-6 grid grid-cols-1 md:grid-cols-[290px_1fr] gap-8 items-start">
        {/* Vertical 9:16 Preview Canvas */}
        <div className="mx-auto w-full max-w-[290px] space-y-3">
          <div className="aspect-[9/16] w-full rounded-xl overflow-hidden border border-slate-200 bg-stone-950 shadow-sm">
            <canvas
              ref={canvasRef}
              width={WIDTH}
              height={HEIGHT}
              className="w-full h-full block"
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleTogglePreview}
                disabled={isRecording}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 bg-white text-slate-800 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
              >
                {isPlaying && !isRecording ? (
                  <>
                    <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Preview</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleReset}
                disabled={isRecording}
                aria-label="Reset preview"
                className="p-1.5 rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              {progressSec.toFixed(1)}s / {totalDurationSec.toFixed(1)}s
            </span>
          </div>

          <audio
            ref={audioElRef}
            src={audioUrl ?? undefined}
            crossOrigin="anonymous"
            onLoadedMetadata={(e) => {
              const dur = e.currentTarget.duration;
              if (Number.isFinite(dur) && dur > 1) {
                setAudioDurationSec(dur);
              }
            }}
            className="hidden"
            preload="auto"
          />
        </div>

        {/* Controls */}
        <div className="space-y-6">
          {/* Step 1: Realistic AI Voiceover */}
          <div className="space-y-3">
            <div className="text-xs font-medium text-slate-500">
              1. Generate Realistic AI Voiceover
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="tts-voice" className="text-xs text-slate-600">
                  Voice
                </label>
                <select
                  id="tts-voice"
                  value={voice}
                  onChange={(e) => setVoice(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-[#c2410c]"
                >
                  {VOICES.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor="tts-lang" className="text-xs text-slate-600">
                  Accent / Language
                </label>
                <select
                  id="tts-lang"
                  value={voiceLang}
                  onChange={(e) => setVoiceLang(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-[#c2410c]"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleGenerateVoice}
                disabled={isGeneratingVoice || isRecording}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-60 cursor-pointer transition-colors"
              >
                {isGeneratingVoice ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    <span>Generating Voice...</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Generate Voiceover</span>
                  </>
                )}
              </button>

              {audioUrl && (
                <a
                  href={audioUrl}
                  download={`${safeFileName}-voice.wav`}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Download .wav</span>
                </a>
              )}
            </div>

            {voiceError && (
              <p className="text-xs text-red-700">{voiceError}</p>
            )}

            {audioUrl && (
              <div className="p-3 rounded-md border border-slate-200 bg-slate-50 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-slate-800 truncate">
                    {audioName}
                    {audioDurationSec ? ` · ${audioDurationSec.toFixed(1)}s` : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      stopLoop();
                      URL.revokeObjectURL(audioUrl);
                      setAudioUrl(null);
                      setAudioName(null);
                      setAudioDurationSec(null);
                    }}
                    aria-label="Remove audio"
                    className="text-slate-400 hover:text-red-700 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
                <audio controls src={audioUrl} className="w-full h-8" />
              </div>
            )}
          </div>

          {/* Step 2: Optional custom images or audio */}
          <div className="space-y-2.5 pt-4 border-t border-slate-100">
            <div className="text-xs font-medium text-slate-500">
              2. Background Photos or Custom Audio (optional)
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-slate-200 bg-white text-slate-800 hover:bg-slate-50 cursor-pointer">
                <ImagePlus className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                <span>Add Photos ({bgUrls.length})</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleUploadImages}
                  className="hidden"
                />
              </label>

              <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-slate-200 bg-white text-slate-800 hover:bg-slate-50 cursor-pointer">
                <Music className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                <span>Upload Audio File</span>
                <input
                  type="file"
                  accept="audio/*"
                  onChange={handleUploadAudio}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {/* Step 3: Render & Download Video */}
          <div className="space-y-3 pt-4 border-t border-slate-100">
            <div className="text-xs font-medium text-slate-500">
              3. Export 9:16 Video (with Voiceover)
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleRecordAndExport}
                disabled={isRecording}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-md bg-[#c2410c] text-white hover:bg-[#9a3412] disabled:opacity-60 cursor-pointer transition-colors"
              >
                <Video className="w-4 h-4" aria-hidden="true" />
                <span>
                  {isRecording
                    ? `Rendering ${Math.min(100, Math.round((progressSec / totalDurationSec) * 100))}%...`
                    : 'Generate Short Video'}
                </span>
              </button>

              {downloadUrl && (
                <a
                  href={downloadUrl}
                  download={`${safeFileName}.${downloadExt}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium rounded-md border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 transition-colors"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Download .{downloadExt}</span>
                </a>
              )}
            </div>
            {statusError && (
              <p className="text-xs text-red-700">{statusError}</p>
            )}
            <p className="text-xs text-slate-500">
              Recording captures the live video + voiceover audio in real time (~{totalDurationSec.toFixed(0)}s). Keep this tab open until complete.
            </p>
          </div>

          {/* Step 4: Upload to YouTube Shorts */}
          <div className="space-y-3 pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-medium text-slate-500">
                4. Upload to YouTube Shorts
              </div>
              <CopyButton
                text={`${meta.title}\n\n${meta.description}\n\n${meta.tags.join(' ')}`}
                label="Copy All"
              />
            </div>
            <dl className="space-y-2 text-xs">
              <div>
                <dt className="text-slate-500">Title</dt>
                <dd className="text-slate-900 font-medium mt-0.5">{meta.title}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Description</dt>
                <dd className="text-slate-700 mt-0.5 leading-relaxed">{meta.description}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Tags</dt>
                <dd className="font-mono text-slate-600 mt-0.5">{meta.tags.join(' · ')}</dd>
              </div>
            </dl>
            <a
              href="https://studio.youtube.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-900 hover:bg-slate-50 transition-colors"
            >
              <span>Open YouTube Studio to Upload</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

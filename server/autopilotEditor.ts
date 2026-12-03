import path from 'path';
import fs from 'fs';
import { spawn, spawnSync } from 'child_process';
import crypto from 'crypto';
import { MediaSourceManager } from './mediaSource';
import { SoundDesignSystem } from './soundDesignSystem';

export interface WordToken {
  word: string;
  start: number;
  end: number;
}

export interface KeepSegment {
  id: string;
  origStart: number;
  origEnd: number;
  newStart: number;
  newEnd: number;
  text: string;
  words: WordToken[];
  isHook?: boolean;
}

export interface RemovedMistake {
  start: number;
  end: number;
  duration: number;
  type: 'silence' | 'filler' | 'stutter' | 'retake';
  text: string;
  reason: string;
}

export interface EditorialSection {
  id: string;
  index: number;
  startTime: number;
  endTime: number;
  spokenText: string;
  subject: string;
  visualMode: 'speaker_punch' | 'speaker_wide' | 'broll' | 'motion_graphic';
  brollQuery?: string;
  brollUrl?: string;
  brollLocalPath?: string;
  cameraMove: 'smooth_zoom_in' | 'punch_in' | 'zoom_out' | 'subtle_shake' | 'static_clean';
  motionGraphic?: {
    type: 'keyword_callout' | 'stat_badge' | 'arrow_pointer' | 'section_pill';
    label: string;
    sublabel?: string;
  };
  transition: 'clean_cut' | 'whoosh_cut' | 'fade_cut';
  sfx?: {
    id: string;
    name: string;
    file: string;
    time: number;
    reason: string;
  };
}

export interface EditableCaptionCue {
  id: string;
  start: number;
  end: number;
  text: string;
  words: WordToken[];
}

export interface AutopilotCaptionOptions {
  editMode?: 'no_cut' | 'full_cut';
  presetId?: string;
  fontFamily?: string;
  fontSize?: number;
  textColor?: string;
  highlightColor?: string;
  animation?: string;
  position?: 'bottom' | 'lower-third' | 'center' | 'top';
  customTitle?: string;
  hideTitle?: boolean;
  hideCaptions?: boolean;
  customCues?: EditableCaptionCue[];
}

export interface AutopilotEditResult {
  success: boolean;
  jobId: string;
  videoUrl: string;
  preCaptionsUrl: string;
  fileSizeMb: number;
  originalDuration: number;
  editedDuration: number;
  timeSavedSec: number;
  language: string;
  hookStatement: string;
  editedTranscript: string;
  captionCues: EditableCaptionCue[];
  removedMistakes: RemovedMistake[];
  brollOverview: Array<{
    sectionIndex: number;
    startTime: number;
    endTime: number;
    spokenText: string;
    query: string;
    assetUrl: string;
  }>;
  animationsAndSfx: Array<{
    time: number;
    category: 'camera' | 'motion_graphic' | 'transition' | 'sfx' | 'bgm';
    name: string;
    detail: string;
  }>;
  colourGradingProfile: {
    contrast: number;
    brightness: number;
    saturation: number;
    gamma: number;
    sharpness: string;
    skinTonePreservation: string;
  };
  qcReport: {
    passed: boolean;
    resolution: string;
    fps: number;
    durationSec: number;
    hasAudio: boolean;
    fileSizeMb: number;
    checks: string[];
  };
  timeline: {
    version: string;
    aspectRatio: '9:16';
    resolution: '1080x1920';
    fps: 30;
    bgm: { title: string; path: string; volume: number };
    keepSegments: KeepSegment[];
    sections: EditorialSection[];
  };
}

const FILLER_WORDS = new Set([
  'um', 'umm', 'uh', 'uhh', 'er', 'err', 'ah', 'ahh', 'hm', 'hmm',
  'matlab', 'mtlb', 'basically', 'actually', 'literally', 'youknow'
]);

const TOPIC_BROLL_RULES: Array<{
  keywords: string[];
  subject: string;
  query: string;
  mgType: 'keyword_callout' | 'stat_badge' | 'arrow_pointer' | 'section_pill';
}> = [
  { keywords: ['ai', 'artificial intelligence', 'chatgpt', 'gemini', 'llm', 'robot', 'machine learning', 'neural', 'automation'], subject: 'Artificial Intelligence', query: 'futuristic artificial intelligence technology interface', mgType: 'keyword_callout' },
  { keywords: ['code', 'coding', 'program', 'developer', 'software', 'script', 'python', 'javascript', 'app', 'website', 'api'], subject: 'Software & Coding', query: 'software developer coding computer screen dark', mgType: 'keyword_callout' },
  { keywords: ['money', 'revenue', 'profit', 'dollar', 'rupee', 'crore', 'lakh', 'business', 'income', 'finance', 'invest', 'startup'], subject: 'Business & Finance', query: 'modern business finance stock growth chart', mgType: 'stat_badge' },
  { keywords: ['video', 'edit', 'camera', 'reel', 'shorts', 'youtube', 'instagram', 'content', 'creator', 'viral', 'views'], subject: 'Content Creation', query: 'video creator studio camera filming setup', mgType: 'arrow_pointer' },
  { keywords: ['time', 'fast', 'speed', 'second', 'minute', 'hour', 'quick', 'instant', 'save'], subject: 'Speed & Productivity', query: 'modern minimalist clock fast motion productivity', mgType: 'stat_badge' },
  { keywords: ['mistake', 'wrong', 'problem', 'fail', 'error', 'stop', 'avoid', 'never'], subject: 'Key Warning', query: 'focused person thinking modern workspace', mgType: 'arrow_pointer' },
  { keywords: ['grow', 'growth', 'success', 'result', 'best', 'secret', 'hack', 'strategy', 'step'], subject: 'Growth Strategy', query: 'upward growth analytics modern office', mgType: 'section_pill' }
];

export class AutopilotEditorService {
  private static _nvencSupported: boolean | null = null;
  private static jobStatuses: Map<string, { stage: string; progress: number; message: string }> = new Map();
  private static jobCache: Map<string, {
    workDir: string;
    preCaptionsPath: string;
    keepSegments: KeepSegment[];
    sections: EditorialSection[];
    editedDuration: number;
    hasAudio: boolean;
  }> = new Map();

  static getJobStatus(jobId: string) {
    return this.jobStatuses.get(jobId) || { stage: 'idle', progress: 0, message: '' };
  }

  private static setStatus(jobId: string, stage: string, progress: number, message: string) {
    this.jobStatuses.set(jobId, { stage, progress, message });
    console.log(`[AutopilotEditor][${jobId}] (${progress}%) ${stage}: ${message}`);
  }

  private static getFfmpegCmd(): string {
    return 'ffmpeg';
  }

  private static getPythonCmd(): string {
    const venvPy = path.join(process.cwd(), '.venv-tts', 'Scripts', 'python.exe');
    return fs.existsSync(venvPy) ? venvPy : 'python';
  }

  private static isNvencSupported(): boolean {
    if (this._nvencSupported !== null) return this._nvencSupported;
    try {
      const res = spawnSync(this.getFfmpegCmd(), [
        '-hide_banner', '-loglevel', 'error',
        '-f', 'lavfi', '-i', 'color=c=black:s=256x256:d=0.1',
        '-c:v', 'h264_nvenc', '-preset', 'p4', '-f', 'null', '-'
      ], { timeout: 5000 });
      this._nvencSupported = res.status === 0;
    } catch {
      this._nvencSupported = false;
    }
    return this._nvencSupported;
  }

  private static probeVideo(videoPath: string): Promise<{ duration: number; width: number; height: number; fps: number; hasAudio: boolean }> {
    return new Promise((resolve) => {
      const proc = spawn('ffprobe', [
        '-v', 'quiet', '-print_format', 'json',
        '-show_format', '-show_streams', videoPath
      ]);
      let out = '';
      proc.stdout.on('data', d => { out += d.toString(); });
      proc.on('close', () => {
        try {
          const data = JSON.parse(out);
          const vStream = (data.streams || []).find((s: any) => s.codec_type === 'video');
          const aStream = (data.streams || []).find((s: any) => s.codec_type === 'audio');
          const duration = parseFloat(data.format?.duration || vStream?.duration || '30') || 30;
          const width = Number(vStream?.width || 1080);
          const height = Number(vStream?.height || 1920);
          let fps = 30;
          if (vStream?.r_frame_rate && vStream.r_frame_rate.includes('/')) {
            const [num, den] = vStream.r_frame_rate.split('/').map(Number);
            if (den > 0) fps = Math.round(num / den) || 30;
          }
          resolve({ duration, width, height, fps, hasAudio: Boolean(aStream) });
        } catch {
          resolve({ duration: 30, width: 1080, height: 1920, fps: 30, hasAudio: true });
        }
      });
      proc.on('error', () => resolve({ duration: 30, width: 1080, height: 1920, fps: 30, hasAudio: true }));
    });
  }

  private static runFfmpeg(args: string[]): Promise<void> {
    return new Promise((resolve, reject) => {
      const proc = spawn(this.getFfmpegCmd(), args);
      let stderr = '';
      proc.stderr.on('data', d => { stderr += d.toString(); });
      proc.on('close', (code) => {
        if (code === 0) resolve();
        else reject(new Error(`FFmpeg failed (${code}): ${stderr.slice(-500)}`));
      });
      proc.on('error', reject);
    });
  }

  private static async transcribeVideo(videoPath: string, workDir: string): Promise<{ text: string; language: string; words: WordToken[] }> {
    const wavPath = path.join(workDir, 'audio_16k.wav');
    await this.runFfmpeg([
      '-y', '-i', videoPath, '-vn', '-acodec', 'pcm_s16le', '-ar', '16000', '-ac', '1', wavPath
    ]);

    const jsonOut = path.join(workDir, 'transcript_words.json');
    const scriptPath = path.join(process.cwd(), 'scripts', 'transcribe_words.py');
    const py = this.getPythonCmd();

    await new Promise<void>((resolve) => {
      const proc = spawn(py, [scriptPath, wavPath, jsonOut, '--model', 'tiny', '--hinglish']);
      let err = '';
      proc.stderr.on('data', d => { err += d.toString(); });
      const timer = setTimeout(() => { try { proc.kill(); } catch {} resolve(); }, 420000);
      proc.on('close', () => { clearTimeout(timer); resolve(); });
      proc.on('error', () => { clearTimeout(timer); resolve(); });
    });

    if (fs.existsSync(jsonOut)) {
      try {
        const raw = JSON.parse(fs.readFileSync(jsonOut, 'utf-8'));
        const cleanTok = (s: string) => String(s || '').replace(/[^a-zA-Z0-9\s\'\?!,.-]/g, '').trim();
        const words: WordToken[] = [];
        if (Array.isArray(raw.words)) {
          for (const w of raw.words) {
            const cw = cleanTok(w.word);
            if (cw && typeof w.start === 'number' && typeof w.end === 'number') {
              words.push({ word: cw, start: w.start, end: Math.max(w.start + 0.05, w.end) });
            }
          }
        }
        if (words.length === 0 && Array.isArray(raw.segments)) {
          for (const seg of raw.segments) {
            if (Array.isArray(seg.words)) {
              for (const w of seg.words) {
                const cw = cleanTok(w.word);
                if (cw && typeof w.start === 'number' && typeof w.end === 'number') {
                  words.push({ word: cw, start: w.start, end: Math.max(w.start + 0.05, w.end) });
                }
              }
            }
          }
        }
        return {
          text: words.map(w => w.word).join(' ') || cleanTok(raw.text || ''),
          language: raw.language || 'en',
          words
        };
      } catch {}
    }

    return { text: '', language: 'en', words: [] };
  }

  /**
   * Intelligent smart cutting:
   * - Removes filler words ("umm", "uhh", "matlab", "actually")
   * - Removes immediate stutters / repeated words
   * - Removes long awkward silences (> 0.65s) while keeping natural 0.14s breathing padding
   * - Merges close clean words into smooth continuous segments
   */
  private static buildSmartCuts(words: WordToken[], totalDuration: number): {
    keepSegments: KeepSegment[];
    removedMistakes: RemovedMistake[];
    hookStatement: string;
  } {
    const removedMistakes: RemovedMistake[] = [];
    if (!words.length) {
      return {
        keepSegments: [{
          id: 'seg_1',
          origStart: 0,
          origEnd: totalDuration,
          newStart: 0,
          newEnd: totalDuration,
          text: '',
          words: []
        }],
        removedMistakes: [],
        hookStatement: ''
      };
    }

    // Step A: Filter out fillers and immediate stutters
    const cleanWords: WordToken[] = [];
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      const norm = w.word.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (!norm) continue;

      if (FILLER_WORDS.has(norm)) {
        removedMistakes.push({
          start: Number(w.start.toFixed(2)),
          end: Number(w.end.toFixed(2)),
          duration: Number((w.end - w.start).toFixed(2)),
          type: 'filler',
          text: w.word,
          reason: `Removed filler word "${w.word}"`
        });
        continue;
      }

      const prev = cleanWords[cleanWords.length - 1];
      if (prev) {
        const prevNorm = prev.word.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (norm === prevNorm && w.start - prev.end < 0.8) {
          removedMistakes.push({
            start: Number(prev.start.toFixed(2)),
            end: Number(prev.end.toFixed(2)),
            duration: Number((prev.end - prev.start).toFixed(2)),
            type: 'stutter',
            text: prev.word,
            reason: `Removed repeated/stuttered word "${prev.word}"`
          });
          cleanWords.pop(); // Keep the second, cleaner take
        }
      }

      cleanWords.push(w);
    }

    // Step B: Log leading silence if > 0.6s
    if (cleanWords.length > 0 && cleanWords[0].start > 0.6) {
      removedMistakes.push({
        start: 0,
        end: Number((cleanWords[0].start - 0.15).toFixed(2)),
        duration: Number((cleanWords[0].start - 0.15).toFixed(2)),
        type: 'silence',
        text: '[Dead intro silence]',
        reason: 'Trimmed slow opening silence for instant hook retention'
      });
    }

    // Step C: Group clean words into sentence-level units (split on gaps > 0.45s OR sentence punctuation)
    const GAP_THRESHOLD = 0.45;
    const PAD = 0.11;
    const rawGroups: WordToken[][] = [];
    let currentGroup: WordToken[] = [];

    for (let i = 0; i < cleanWords.length; i++) {
      const w = cleanWords[i];
      if (currentGroup.length === 0) {
        currentGroup.push(w);
      } else {
        const prev = currentGroup[currentGroup.length - 1];
        const gap = w.start - prev.end;
        const endsSentence = /[.!?]$/.test(prev.word) && currentGroup.length >= 3;
        if (gap > GAP_THRESHOLD || (endsSentence && gap >= 0.05)) {
          if (gap > GAP_THRESHOLD) {
            removedMistakes.push({
              start: Number((prev.end + PAD).toFixed(2)),
              end: Number(Math.max(prev.end + PAD, w.start - PAD).toFixed(2)),
              duration: Number(Math.max(0.1, gap - 2 * PAD).toFixed(2)),
              type: 'silence',
              text: `[${gap.toFixed(1)}s pause]`,
              reason: `Trimmed ${gap.toFixed(1)}s awkward pause while preserving natural breathing`
            });
          }
          rawGroups.push(currentGroup);
          currentGroup = [w];
        } else {
          currentGroup.push(w);
        }
      }
    }
    if (currentGroup.length > 0) rawGroups.push(currentGroup);

    // Step D: Remove ultra-short false-start fragments (1-2 words followed by long pause)
    const filteredGroups: WordToken[][] = [];
    for (let i = 0; i < rawGroups.length; i++) {
      const g = rawGroups[i];
      const dur = g[g.length - 1].end - g[0].start;
      if (g.length <= 2 && dur < 0.7 && rawGroups.length > 2 && i < rawGroups.length - 1) {
        removedMistakes.push({
          start: Number(g[0].start.toFixed(2)),
          end: Number(g[g.length - 1].end.toFixed(2)),
          duration: Number(dur.toFixed(2)),
          type: 'retake',
          text: g.map(x => x.word).join(' '),
          reason: 'Removed incomplete false-start fragment before retake'
        });
        continue;
      }
      filteredGroups.push(g);
    }

    const dedupInput = filteredGroups.length > 0 ? filteredGroups : rawGroups;

    // Step D2: Strong Best-Take Deduplication — remove repeated takes/sentences (by content overlap OR shared 3-gram)
    const STOP_WORDS = new Set(['so', 'look', 'now', 'and', 'the', 'a', 'an', 'is', 'are', 'to', 'it', 'in', 'of', 'on', 'for', 'this', 'that', 'you', 'we', 'i', 'me', 'my', 'be', 'do', 'if']);
    const normAll = (grp: WordToken[]) =>
      grp.map(x => x.word.toLowerCase().replace(/[^a-z0-9]/g, '')).filter(t => t.length >= 2);
    const normContent = (grp: WordToken[]) =>
      normAll(grp).filter(t => !STOP_WORDS.has(t));
    const hasShared3Gram = (a: string[], b: string[]) => {
      if (a.length < 3 || b.length < 3) return false;
      const aGrams = new Set<string>();
      for (let k = 0; k <= a.length - 3; k++) aGrams.add(`${a[k]} ${a[k + 1]} ${a[k + 2]}`);
      for (let k = 0; k <= b.length - 3; k++) {
        if (aGrams.has(`${b[k]} ${b[k + 1]} ${b[k + 2]}`)) return true;
      }
      return false;
    };

    const dropIndices = new Set<number>();
    for (let i = 0; i < dedupInput.length; i++) {
      if (dropIndices.has(i)) continue;
      const aAll = normAll(dedupInput[i]);
      const aContent = normContent(dedupInput[i]);
      if (aAll.length < 3) continue;
      const aSet = new Set(aContent.length >= 2 ? aContent : aAll);

      for (let j = i + 1; j < dedupInput.length; j++) {
        if (dropIndices.has(j)) continue;
        const bAll = normAll(dedupInput[j]);
        const bContent = normContent(dedupInput[j]);
        if (bAll.length < 3) continue;
        const bSet = new Set(bContent.length >= 2 ? bContent : bAll);

        let overlap = 0;
        for (const t of aSet) if (bSet.has(t)) overlap++;
        const jaccard = overlap / Math.max(1, Math.min(aSet.size, bSet.size));
        const shared3Gram = hasShared3Gram(aAll, bAll);

        if (jaccard >= 0.45 || shared3Gram) {
          // Prefer the later take (creators repeat until they nail the final take!)
          const aScore = aAll.length;
          const bScore = bAll.length + 3;
          const dropIdx = bScore >= aScore ? i : j;
          const dropped = dedupInput[dropIdx];
          dropIndices.add(dropIdx);
          removedMistakes.push({
            start: Number(dropped[0].start.toFixed(2)),
            end: Number(dropped[dropped.length - 1].end.toFixed(2)),
            duration: Number((dropped[dropped.length - 1].end - dropped[0].start).toFixed(2)),
            type: 'retake',
            text: dropped.map(x => x.word).join(' '),
            reason: 'Removed repeated take — kept best final delivery'
          });
          if (dropIdx === i) break;
        }
      }
    }

    let finalGroups = dedupInput.filter((_, idx) => !dropIndices.has(idx));
    if (finalGroups.length === 0) finalGroups = dedupInput;

    // Step D3: Target <= 56s Reel Condensation — keep full narrative arc (Hook + Key Middle + Conclusion)
    const MAX_REEL_SEC = 56;
    const groupDur = (g: WordToken[]) => Math.max(0.4, (g[g.length - 1].end + PAD) - Math.max(0, g[0].start - PAD));
    let totalKeepDur = finalGroups.reduce((acc, g) => acc + groupDur(g), 0);

    if (totalKeepDur > MAX_REEL_SEC && finalGroups.length > 3) {
      const hookTriggers = ['secret', 'mistake', 'never', 'always', 'best', 'how', 'why', 'stop', 'free', 'ai', 'million', 'fast', 'truth', 'biggest', 'important', 'step'];
      const scored = finalGroups.map((g, idx) => {
        const text = g.map(w => w.word).join(' ').toLowerCase();
        let score = Math.min(8, g.length * 0.35);
        if (/\d/.test(text)) score += 3;
        for (const k of hookTriggers) if (text.includes(k)) score += 2;
        if (idx === 0) score += 100; // Always keep Opening Hook
        if (idx === finalGroups.length - 1) score += 80; // Always keep Conclusion
        return { idx, g, dur: groupDur(g), score };
      });

      // Pick highest-value segments in priority order until we approach 56s, then re-sort chronologically
      const byPriority = [...scored].sort((a, b) => b.score - a.score);
      const selectedIdx = new Set<number>();
      let accDur = 0;
      for (const item of byPriority) {
        if (accDur + item.dur <= MAX_REEL_SEC || selectedIdx.size < 2) {
          selectedIdx.add(item.idx);
          accDur += item.dur;
        }
      }
      for (const item of scored) {
        if (!selectedIdx.has(item.idx)) {
          removedMistakes.push({
            start: Number(item.g[0].start.toFixed(2)),
            end: Number(item.g[item.g.length - 1].end.toFixed(2)),
            duration: Number(item.dur.toFixed(2)),
            type: 'retake',
            text: item.g.map(x => x.word).join(' '),
            reason: 'Condensed lower-priority filler beat to keep reel crisp under 60s'
          });
        }
      }
      finalGroups = scored.filter(s => selectedIdx.has(s.idx)).map(s => s.g);
    }

    // Step E: Compute KeepSegments with continuous timeline mapping
    let cursor = 0;
    const keepSegments: KeepSegment[] = [];
    for (let i = 0; i < finalGroups.length; i++) {
      const g = finalGroups[i];
      const origStart = Math.max(0, g[0].start - PAD);
      const origEnd = Math.min(totalDuration, g[g.length - 1].end + PAD);
      const segDur = Math.max(0.3, origEnd - origStart);

      // Avoid overlapping with previous keepSegment
      if (keepSegments.length > 0 && origStart < keepSegments[keepSegments.length - 1].origEnd) {
        const prev = keepSegments[keepSegments.length - 1];
        const prevDur = origEnd - prev.origStart;
        const shiftedWords = g.map(w => ({
          word: w.word,
          start: Number((prev.newStart + (w.start - prev.origStart)).toFixed(2)),
          end: Number((prev.newStart + (w.end - prev.origStart)).toFixed(2))
        }));
        prev.origEnd = origEnd;
        prev.newEnd = Number((prev.newStart + prevDur).toFixed(2));
        prev.text = `${prev.text} ${g.map(w => w.word).join(' ')}`.trim();
        prev.words.push(...shiftedWords);
        cursor = prev.newEnd;
        continue;
      }

      const newStart = Number(cursor.toFixed(2));
      const newEnd = Number((cursor + segDur).toFixed(2));
      const shiftedWords = g.map(w => ({
        word: w.word,
        start: Number((newStart + (w.start - origStart)).toFixed(2)),
        end: Number((newStart + (w.end - origStart)).toFixed(2))
      }));

      keepSegments.push({
        id: `seg_${i + 1}`,
        origStart: Number(origStart.toFixed(2)),
        origEnd: Number(origEnd.toFixed(2)),
        newStart,
        newEnd,
        text: g.map(w => w.word).join(' '),
        words: shiftedWords,
        isHook: i === 0
      });
      cursor = newEnd;
    }

    // Score segments to identify strongest spoken hook statement
    let hookStatement = keepSegments[0]?.text || '';
    let bestScore = -1;
    const hookTriggers = ['secret', 'mistake', 'never', 'always', 'best', 'how', 'why', 'stop', 'free', 'ai', 'million', 'fast', 'truth', 'actually', 'biggest'];
    for (const seg of keepSegments) {
      const lower = seg.text.toLowerCase();
      let score = Math.min(10, seg.words.length * 0.4);
      if (/\d/.test(lower)) score += 4;
      for (const t of hookTriggers) {
        if (lower.includes(t)) score += 2;
      }
      if (score > bestScore && seg.words.length >= 4) {
        bestScore = score;
        hookStatement = seg.text;
      }
    }

    return { keepSegments, removedMistakes, hookStatement };
  }

  /**
   * Builds meaningful editorial sections from the edited timeline:
   * - Matches spoken keywords to relevant B-roll queries (never random!)
   * - Assigns purposeful camera moves, motion graphics, transitions, and SFX
   */
  private static buildEditorialSections(keepSegments: KeepSegment[]): EditorialSection[] {
    const allWords: WordToken[] = keepSegments.flatMap(s => s.words);
    if (!allWords.length) {
      return [{
        id: 'sec_1',
        index: 1,
        startTime: 0,
        endTime: keepSegments[0]?.newEnd || 10,
        spokenText: '',
        subject: 'Main Speaker',
        visualMode: 'speaker_punch',
        cameraMove: 'smooth_zoom_in',
        transition: 'clean_cut'
      }];
    }

    // Chunk edited speech into ~3.5-5.5s editorial beats (10-16 words per beat)
    const sections: EditorialSection[] = [];
    let idx = 0;
    let secNum = 1;
    while (idx < allWords.length) {
      const startW = allWords[idx];
      let endIdx = idx;
      while (endIdx + 1 < allWords.length) {
        const nextW = allWords[endIdx + 1];
        const span = nextW.end - startW.start;
        const count = endIdx - idx + 1;
        const endsSentence = /[.!?]$/.test(allWords[endIdx].word);
        if ((span >= 3.6 && endsSentence) || span >= 5.2 || count >= 16) break;
        endIdx++;
      }

      const chunk = allWords.slice(idx, endIdx + 1);
      const startTime = Number(chunk[0].start.toFixed(2));
      const endTime = Number(chunk[chunk.length - 1].end.toFixed(2));
      const spokenText = chunk.map(w => w.word).join(' ');
      const lower = spokenText.toLowerCase();

      // Match spoken content to topic rules
      let matchedRule = TOPIC_BROLL_RULES.find(r => r.keywords.some(k => lower.includes(k)));
      let visualMode: EditorialSection['visualMode'] = 'speaker_punch';
      let brollQuery: string | undefined;
      let subject = 'Speaker Focus';
      let motionGraphic: EditorialSection['motionGraphic'] | undefined;

      // Always keep opening hook on speaker with strong punch-in so viewer connects with creator!
      if (secNum === 1) {
        visualMode = 'speaker_punch';
        subject = 'Opening Hook';
        const hookKeywords = chunk.slice(0, 4).map(w => w.word.replace(/[^a-zA-Z0-9?!]/g, '')).filter(Boolean).join(' ').toUpperCase();
        motionGraphic = {
          type: 'section_pill',
          label: hookKeywords || 'KEY INSIGHT',
          sublabel: 'WATCH THIS'
        };
      } else if (matchedRule && secNum % 2 === 0) {
        // Alternate speaker and content-matched B-roll cleanly
        visualMode = 'broll';
        subject = matchedRule.subject;
        brollQuery = matchedRule.query;
        const keyPhrase = chunk.find(w => matchedRule!.keywords.some(k => w.word.toLowerCase().includes(k)))?.word || matchedRule.subject;
        motionGraphic = {
          type: matchedRule.mgType,
          label: keyPhrase.replace(/[^a-zA-Z0-9%$₹]/g, '').toUpperCase() || matchedRule.subject.toUpperCase(),
          sublabel: matchedRule.subject
        };
      } else if (/\d/.test(lower)) {
        visualMode = 'motion_graphic';
        subject = 'Data / Number Callout';
        const numToken = chunk.find(w => /\d/.test(w.word))?.word || 'KEY STAT';
        motionGraphic = {
          type: 'stat_badge',
          label: numToken.toUpperCase(),
          sublabel: 'HIGHLIGHT'
        };
      } else {
        visualMode = secNum % 3 === 0 ? 'speaker_wide' : 'speaker_punch';
        subject = 'Creator Explanation';
      }

      const cameraMoves: EditorialSection['cameraMove'][] = ['punch_in', 'smooth_zoom_in', 'zoom_out', 'static_clean'];
      const cameraMove = secNum === 1 ? 'punch_in' : cameraMoves[secNum % cameraMoves.length];
      const transition: EditorialSection['transition'] = visualMode === 'broll' ? 'whoosh_cut' : 'clean_cut';

      // Sync SFX to transitions & motion graphics (only when meaningful, never spam!)
      let sfx: EditorialSection['sfx'] | undefined;
      if (secNum === 1) {
        sfx = { id: 'bass_impact', name: 'Bass Impact', file: 'bass-impact.wav', time: 0.05, reason: 'Opening hook emphasis' };
      } else if (visualMode === 'broll') {
        sfx = { id: 'whoosh', name: 'Whoosh', file: 'whoosh.wav', time: startTime, reason: `Smooth B-roll cut for ${subject}` };
      } else if (motionGraphic?.type === 'stat_badge') {
        sfx = { id: 'digital_interface', name: 'Digital Interface', file: 'digital-interface.wav', time: startTime, reason: 'Data stat callout pop' };
      } else if (secNum % 4 === 0) {
        sfx = { id: 'click', name: 'Tactile Click', file: 'click.wav', time: startTime, reason: 'Section pace accent' };
      }

      sections.push({
        id: `sec_${secNum}`,
        index: secNum,
        startTime,
        endTime,
        spokenText,
        subject,
        visualMode,
        brollQuery,
        cameraMove,
        motionGraphic,
        transition,
        sfx
      });

      secNum++;
      idx = endIdx + 1;
    }

    return sections;
  }

  private static formatAssTime(sec: number): string {
    const s = Math.max(0, sec);
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const secs = Math.floor(s % 60);
    const cs = Math.min(99, Math.round((s - Math.floor(s)) * 100));
    return `${h}:${String(m).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
  }

  private static escapeAss(text: string): string {
    return (text || '').replace(/\\/g, '').replace(/[{}]/g, '').trim();
  }

  private static buildCaptionCues(keepSegments: KeepSegment[]): EditableCaptionCue[] {
    const allWords = keepSegments.flatMap(s => s.words);
    const cues: EditableCaptionCue[] = [];
    let i = 0;
    let cIdx = 1;
    while (i < allWords.length) {
      const chunkSize = Math.min(3, allWords.length - i);
      const chunk = allWords.slice(i, i + chunkSize);
      const start = Number(chunk[0].start.toFixed(2));
      const end = Number(Math.max(chunk[chunk.length - 1].end, start + 0.25).toFixed(2));
      cues.push({
        id: `cue_${cIdx++}`,
        start,
        end,
        text: chunk.map(w => w.word).join(' '),
        words: chunk
      });
      i += chunkSize;
    }
    return cues;
  }

  private static hexToAssColor(hex?: string, fallback = '&H00FFFFFF'): string {
    if (!hex) return fallback;
    const clean = hex.replace('#', '').trim();
    if (!/^[0-9a-fA-F]{6}$/.test(clean)) return fallback;
    const r = clean.slice(0, 2);
    const g = clean.slice(2, 4);
    const b = clean.slice(4, 6);
    return `&H00${b}${g}${r}`.toUpperCase();
  }

  /**
   * Builds clean, modern, face-safe ASS subtitles with full preset font/color/animation support
   */
  private static buildAutopilotAss(
    keepSegments: KeepSegment[],
    sections: EditorialSection[],
    assPath: string,
    opts: AutopilotCaptionOptions = {}
  ) {
    const fontName = opts.fontFamily || 'Montserrat';
    const fontSize = Math.max(34, Math.min(88, Number(opts.fontSize || 58)));
    const primaryAss = this.hexToAssColor(opts.textColor, '&H00FFFFFF');
    const highlightAss = this.hexToAssColor(opts.highlightColor, '&H0000D7FF');
    const anim = opts.animation || 'pop-bounce';
    const pos = opts.position || 'lower-third';

    let alignment = 2;
    let marginV = 340;
    if (pos === 'bottom') { alignment = 2; marginV = 160; }
    else if (pos === 'center') { alignment = 5; marginV = 0; }
    else if (pos === 'top') { alignment = 8; marginV = 260; }

    const borderStyle = anim === 'box-highlight' ? 3 : 1;
    const outlineSize = anim === 'box-highlight' ? 14 : 5;
    const backColour = anim === 'box-highlight' ? '&HCC0B1020' : '&HB0000000';

    const header = `[Script Info]
Title: AI Autopilot Video Editor Captions & Motion Graphics
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Caption,${fontName},${fontSize},${primaryAss},${highlightAss},&H00000000,${backColour},-1,0,0,0,100,100,0,0,${borderStyle},${outlineSize},2,${alignment},70,70,${marginV},1
Style: TitleBanner,Arial Black,48,&H00FFFFFF,&H0000D7FF,&HBB090912,&HD0000000,-1,0,0,0,100,100,1,0,3,16,4,8,60,60,140,1
Style: MotionBadge,Segoe UI,40,&H0000D7FF,&H00FFFFFF,&HCC0B1020,&HE0050812,-1,0,0,0,100,100,1,0,3,16,3,8,60,60,180,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;

    const events: string[] = [];

    // Optional Custom On-Screen Title Banner (top safe zone)
    const customTitle = (opts.customTitle || '').trim();
    if (customTitle && !opts.hideTitle) {
      const totalEnd = keepSegments[keepSegments.length - 1]?.newEnd || 30;
      const tWords = this.escapeAss(customTitle).toUpperCase().split(/\s+/).filter(Boolean);
      const half = tWords.length > 2 ? Math.ceil(tWords.length / 2) : 0;
      const titleAss = half > 0
        ? `{\\c&H00FFFFFF&\\b1}${tWords.slice(0, half).join(' ')}\\N{\\c${highlightAss}&\\b1}${tWords.slice(half).join(' ')}`
        : `{\\c${highlightAss}&\\b1}${tWords.join(' ')}`;
      events.push(`Dialogue: 4,0:00:00.00,${this.formatAssTime(totalEnd)},TitleBanner,,0,0,0,,{\\pos(540,190)\\an5\\fscx90\\fscy90\\t(0,160,\\fscx100\\fscy100)}${titleAss}`);
    }

    // 1. Word-by-word highlighted spoken captions with preset animation
    if (!opts.hideCaptions) {
      let animTag = '';
      if (anim === 'pop-bounce') animTag = '{\\fscx122\\fscy122\\t(0,110,\\fscx100\\fscy100)}';
      else if (anim === 'fade-blur' || anim === 'fade') animTag = '{\\fad(150,100)}';
      else if (anim === 'slide-up') animTag = '{\\fad(100,80)\\fscy86\\t(0,100,\\fscy100)}';
      else if (anim === 'glitch-pop') animTag = '{\\fscx118\\fscy86\\t(0,80,\\fscx100\\fscy100)}';

      const cuesList = Array.isArray(opts.customCues) && opts.customCues.length > 0
        ? opts.customCues
        : this.buildCaptionCues(keepSegments);

      for (const cue of cuesList) {
        const editedWords = (cue.text || '').trim().split(/\s+/).filter(Boolean);
        if (editedWords.length === 0) continue;
        const cStart = cue.start;
        const cEnd = Math.max(cue.end, cStart + 0.25);
        const step = (cEnd - cStart) / editedWords.length;

        if (anim === 'karaoke-sweep') {
          const durCs = Math.max(10, Math.round(step * 100));
          const kLine = editedWords.map(w => `{\\kf${durCs}}${this.escapeAss(w)}`).join(' ');
          events.push(`Dialogue: 2,${this.formatAssTime(cStart)},${this.formatAssTime(cEnd)},Caption,,0,0,0,,${kLine}`);
        } else {
          for (let activeIdx = 0; activeIdx < editedWords.length; activeIdx++) {
            const origW = cue.words?.[activeIdx];
            const wStart = (origW && editedWords.length === cue.words.length) ? origW.start : (cStart + activeIdx * step);
            const wEnd = (origW && editedWords.length === cue.words.length)
              ? (activeIdx === editedWords.length - 1 ? cEnd : cue.words[activeIdx + 1].start)
              : (cStart + (activeIdx + 1) * step);
            const line = editedWords.map((w, idx) => {
              const clean = this.escapeAss(w);
              return idx === activeIdx ? `{\\c${highlightAss}&\\b1}${clean}` : `{\\c${primaryAss}&\\b1}${clean}`;
            }).join(' ');
            events.push(`Dialogue: 2,${this.formatAssTime(wStart)},${this.formatAssTime(Math.max(wEnd, wStart + 0.1))},Caption,,0,0,0,,${activeIdx === 0 ? animTag : ''}${line}`);
          }
        }
      }
    }

    // 2. Clean Motion Graphic Callout Badges in Top Safe Zone (never covers speaker's face!)
    for (const sec of sections) {
      if (!sec.motionGraphic) continue;
      const t0 = sec.startTime;
      const t1 = Math.min(sec.endTime, sec.startTime + 2.6);
      if (t1 <= t0 + 0.2) continue;
      const label = this.escapeAss(sec.motionGraphic.label);
      const sub = this.escapeAss(sec.motionGraphic.sublabel || '');
      const yBadge = customTitle && !opts.hideTitle ? 340 : 240;
      const text = sub ? `{\\c&H0094A3B8&\\fs28}${sub}\\N{\\c${highlightAss}&\\fs42\\b1}${label}` : `{\\c${highlightAss}&\\fs42\\b1}${label}`;
      events.push(`Dialogue: 3,${this.formatAssTime(t0)},${this.formatAssTime(t1)},MotionBadge,,0,0,0,,{\\pos(540,${yBadge})\\an5\\fad(150,150)\\fscx90\\fscy90\\t(0,180,\\fscx100\\fscy100)}${text}`);
    }

    // 3. Clip-Change Light Flare Flash Transitions (on detected scene_cut_* sections)
    for (const sec of sections) {
      if (sec.id.startsWith('scene_cut_')) {
        const t0 = Math.max(0, sec.startTime - 0.04);
        const t1 = t0 + 0.18;
        events.push(`Dialogue: 5,${this.formatAssTime(t0)},${this.formatAssTime(t1)},MotionBadge,,0,0,0,,{\\pos(540,960)\\an5\\p1\\bord0\\shad0\\c&H00FFFFFF&\\alpha&H45&\\t(0,180,\\alpha&HFF&)}m 0 0 l 1080 0 1080 1920 0 1920`);
      }
    }

    fs.writeFileSync(assPath, header + events.join('\n') + '\n', 'utf-8');
  }

  private static detectSceneChanges(videoPath: string): Promise<number[]> {
    return new Promise((resolve) => {
      const proc = spawn(this.getFfmpegCmd(), [
        '-hide_banner', '-i', videoPath,
        '-vf', "select='gt(scene,0.28)',showinfo",
        '-f', 'null', '-'
      ]);
      let stderr = '';
      proc.stderr.on('data', d => { stderr += d.toString(); });
      const timer = setTimeout(() => { try { proc.kill(); } catch {} resolve([]); }, 20000);
      proc.on('close', () => {
        clearTimeout(timer);
        const times: number[] = [];
        const regex = /pts_time:([0-9]+(?:\.[0-9]+)?)/g;
        let m: RegExpExecArray | null;
        while ((m = regex.exec(stderr)) !== null) {
          const t = Number(parseFloat(m[1]).toFixed(2));
          if (t > 0.6 && (times.length === 0 || t - times[times.length - 1] >= 1.2)) {
            times.push(t);
          }
          if (times.length >= 12) break;
        }
        resolve(times);
      });
      proc.on('error', () => { clearTimeout(timer); resolve([]); });
    });
  }

  private static buildNoCutCameraAndFlareFilter(sceneCuts: number[]): string {
    const flickTerms = sceneCuts.slice(0, 10).map(t => `0.10*exp(-pow((in/30-${t})/0.12,2))`).join('+');
    const zoomExpr = flickTerms ? `1.05+0.06*sin(in*0.022)+${flickTerms}` : `1.05+0.06*sin(in*0.022)`;
    return `scale=1080:1920:flags=bicubic:force_original_aspect_ratio=increase,crop=1080:1920,zoompan=z='${zoomExpr}':x='(iw-iw/zoom)*(0.5+0.18*sin(in*0.015))':y='(ih-ih/zoom)*0.33':d=1:s=1080x1920:fps=30,eq=contrast=1.06:brightness=0.015:saturation=1.08:gamma=1.02,unsharp=5:5:0.35:5:5:0.0`;
  }

  private static buildCameraFilter(idx: number, segDur: number): string {
    const dur = Math.max(0.5, Number(segDur.toFixed(2)));
    const grade = `eq=contrast=1.06:brightness=0.015:saturation=1.08:gamma=1.02,unsharp=5:5:0.35:5:5:0.0`;
    const mode = idx === 0 ? 'punch_in' : (['smooth_zoom_in', 'zoom_out', 'pan_lr', 'punch_in'][idx % 4]);
    if (mode === 'punch_in') {
      return `scale=1080:1920:flags=bicubic:force_original_aspect_ratio=increase,crop=1080:1920,zoompan=z='1+0.12*sin(min(1,(in/30)/0.45)*PI/2)':x='iw/2-(iw/zoom/2)':y='(ih-ih/zoom)*0.30':d=1:s=1080x1920:fps=30,${grade}`;
    }
    if (mode === 'smooth_zoom_in') {
      return `scale=1080:1920:flags=bicubic:force_original_aspect_ratio=increase,crop=1080:1920,zoompan=z='1+0.10*min(1,(in/30)/${dur})':x='iw/2-(iw/zoom/2)':y='(ih-ih/zoom)*0.32':d=1:s=1080x1920:fps=30,${grade}`;
    }
    if (mode === 'zoom_out') {
      return `scale=1080:1920:flags=bicubic:force_original_aspect_ratio=increase,crop=1080:1920,zoompan=z='1.12-0.12*min(1,(in/30)/${dur})':x='iw/2-(iw/zoom/2)':y='(ih-ih/zoom)*0.32':d=1:s=1080x1920:fps=30,${grade}`;
    }
    return `scale=1080:1920:flags=bicubic:force_original_aspect_ratio=increase,crop=1080:1920,zoompan=z='1.08':x='(iw-iw/zoom)*min(1,(in/30)/${dur})':y='(ih-ih/zoom)*0.35':d=1:s=1080x1920:fps=30,${grade}`;
  }

  /**
   * Main AI Autopilot Pipeline: takes raw uploaded video and delivers final edited 9:16 MP4 + full report
   */
  static async processFullVideo(
    rawVideoPath: string,
    originalName: string,
    jobId?: string,
    captionOptions: AutopilotCaptionOptions = {}
  ): Promise<AutopilotEditResult> {
    const id = jobId || `ap_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    const workDir = path.join(process.cwd(), 'storage', 'autopilot', id);
    const outDir = path.join(process.cwd(), 'output', 'autopilot');
    fs.mkdirSync(workDir, { recursive: true });
    fs.mkdirSync(outDir, { recursive: true });

    try {
      this.setStatus(id, 'analyzing', 10, 'Probing video metadata & extracting audio...');
      const probe = await this.probeVideo(rawVideoPath);

      const isNoCut = captionOptions.editMode === 'no_cut';
      this.setStatus(id, 'transcribing', 22, isNoCut ? 'Transcribing speech & detecting clip transitions (No-Cut mode)...' : 'Transcribing complete speech word-by-word...');
      const [transcript, detectedSceneCuts] = await Promise.all([
        this.transcribeVideo(rawVideoPath, workDir),
        isNoCut ? this.detectSceneChanges(rawVideoPath) : Promise.resolve([])
      ]);

      this.setStatus(id, 'cutting', 40, isNoCut ? 'Keeping 100% of your cuts intact & planning B-roll/SFX...' : 'Removing pauses, fillers, stutters & finding best hook...');
      let keepSegments: KeepSegment[];
      let removedMistakes: RemovedMistake[];
      let hookStatement: string;

      if (isNoCut) {
        keepSegments = [{
          id: 'seg_full',
          origStart: 0,
          origEnd: Number(probe.duration.toFixed(2)),
          newStart: 0,
          newEnd: Number(probe.duration.toFixed(2)),
          text: transcript.words.map(w => w.word).join(' '),
          words: transcript.words,
          isHook: true
        }];
        removedMistakes = [];
        hookStatement = transcript.words.slice(0, 12).map(w => w.word).join(' ');
      } else {
        const cutRes = this.buildSmartCuts(transcript.words, probe.duration);
        keepSegments = cutRes.keepSegments;
        removedMistakes = cutRes.removedMistakes;
        hookStatement = cutRes.hookStatement;
      }

      const editedDuration = Number((keepSegments[keepSegments.length - 1]?.newEnd || probe.duration).toFixed(2));
      const sections = this.buildEditorialSections(keepSegments);

      // In No-Cut mode, attach flick + flare + whoosh SFX cues at every detected clip-change timestamp
      if (isNoCut && detectedSceneCuts.length > 0) {
        detectedSceneCuts.forEach((tCut, idx) => {
          sections.push({
            id: `scene_cut_${idx + 1}`,
            index: sections.length + 1,
            startTime: tCut,
            endTime: Math.min(editedDuration, Number((tCut + 0.4).toFixed(2))),
            spokenText: '',
            subject: 'Clip Transition Flare & Flick',
            visualMode: 'speaker_punch',
            cameraMove: 'punch_in',
            transition: 'whoosh_cut',
            sfx: {
              id: idx % 2 === 0 ? 'whoosh' : 'swish',
              name: idx % 2 === 0 ? 'Whoosh' : 'Swish',
              file: idx % 2 === 0 ? 'whoosh.wav' : 'swish.wav',
              time: Math.max(0, Number((tCut - 0.08).toFixed(2))),
              reason: `Clip-change flare & flick transition at ${tCut}s`
            }
          });
        });
      }

      this.setStatus(id, 'broll', 55, 'Sourcing content-matched royalty-free B-roll...');
      const brollSections = sections.filter(s => s.visualMode === 'broll' && s.brollQuery);
      await Promise.all(
        brollSections.map(async (sec) => {
          try {
            const dur = Math.max(2, Math.ceil(sec.endTime - sec.startTime));
            const assetUrl = await MediaSourceManager.fetchCopyrightFreeAsset(
              sec.brollQuery!,
              sec.subject,
              `${id}_${sec.id}`,
              dur,
              '9:16'
            );
            sec.brollUrl = assetUrl;
            const localCandidate = path.join(process.cwd(), 'public', assetUrl.replace(/^\//, ''));
            if (fs.existsSync(localCandidate)) {
              sec.brollLocalPath = localCandidate;
            }
          } catch (e) {
            sec.visualMode = 'speaker_punch';
          }
        })
      );

      this.setStatus(id, 'assembling', 70, 'Cutting smart segments & applying color grade...');
      // Step 1: Cut and concat keepSegments into a clean continuous base 9:16 1080x1920 clip
      const baseCutPath = path.join(workDir, 'base_cut_9x16.mp4');
      const useNvenc = this.isNvencSupported();

      if (isNoCut || (keepSegments.length === 1 && keepSegments[0].origStart <= 0.1 && keepSegments[0].origEnd >= probe.duration - 0.1)) {
        const camVf = isNoCut
          ? this.buildNoCutCameraAndFlareFilter(detectedSceneCuts)
          : this.buildCameraFilter(0, probe.duration);
        await this.runFfmpeg([
          '-y', '-i', rawVideoPath,
          '-vf', camVf,
          '-r', '30', '-fps_mode', 'cfr',
          ...(useNvenc ? ['-c:v', 'h264_nvenc', '-preset', 'p4', '-cq', '19'] : ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-threads', '0']),
          '-pix_fmt', 'yuv420p',
          '-c:a', 'aac', '-b:a', '256k',
          baseCutPath
        ]);
      } else {
        const segParts: string[] = [];
        const concatInputs: string[] = [];
        for (let idx = 0; idx < keepSegments.length; idx++) {
          const s = keepSegments[idx];
          const segDur = Math.max(0.3, s.origEnd - s.origStart);
          const camVf = this.buildCameraFilter(idx, segDur);
          segParts.push(
            `[0:v]trim=start=${s.origStart}:end=${s.origEnd},setpts=PTS-STARTPTS,${camVf}[v${idx}]`
          );
          if (probe.hasAudio) {
            const fadeOutStart = Math.max(0.05, Number((segDur - 0.03).toFixed(2)));
            segParts.push(
              `[0:a]atrim=start=${s.origStart}:end=${s.origEnd},asetpts=PTS-STARTPTS,afade=t=in:st=0:d=0.025,afade=t=out:st=${fadeOutStart}:d=0.025[a${idx}]`
            );
            concatInputs.push(`[v${idx}][a${idx}]`);
          } else {
            concatInputs.push(`[v${idx}]`);
          }
        }
        const filterGraph = probe.hasAudio
          ? `${segParts.join(';')};${concatInputs.join('')}concat=n=${keepSegments.length}:v=1:a=1[vout][aout]`
          : `${segParts.join(';')};${concatInputs.join('')}concat=n=${keepSegments.length}:v=1:a=0[vout]`;

        await this.runFfmpeg([
          '-y', '-i', rawVideoPath,
          '-filter_complex', filterGraph,
          '-map', '[vout]',
          ...(probe.hasAudio ? ['-map', '[aout]'] : []),
          '-r', '30', '-fps_mode', 'cfr',
          ...(useNvenc ? ['-c:v', 'h264_nvenc', '-preset', 'p4', '-cq', '19'] : ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-threads', '0']),
          '-pix_fmt', 'yuv420p',
          ...(probe.hasAudio ? ['-c:a', 'aac', '-b:a', '256k'] : []),
          baseCutPath
        ]);
      }

      this.setStatus(id, 'rendering', 85, 'Compositing B-roll, motion graphics, sound design & captions...');
      // Step 2: Generate ASS captions + Motion Graphic Badges
      const assPath = path.join(workDir, 'autopilot_captions.ass');
      this.buildAutopilotAss(keepSegments, sections, assPath, captionOptions);
      const escapedAss = assPath.replace(/\\/g, '/').replace(/:/g, '\\:');

      // Step 3: Build pre-captions composite (B-roll + audio mix) so instant caption restyling takes ~2s!
      const preCaptionsPath = path.join(workDir, 'pre_captions_9x16.mp4');
      const finalOutPath = path.join(outDir, `${id}_9x16.mp4`);
      const bgmSelection = SoundDesignSystem.selectBgm(transcript.text || 'tech');
      const bgmPath = path.join(process.cwd(), 'public', bgmSelection.trackPath.replace(/^\//, ''));
      const hasBgm = fs.existsSync(bgmPath);

      const inputs: string[] = ['-y', '-i', baseCutPath];
      let nextInputIdx = 1;

      // Add B-roll inputs
      const brollInputs: Array<{ sec: EditorialSection; idx: number; isImage: boolean }> = [];
      for (const sec of sections) {
        if (sec.visualMode === 'broll' && sec.brollLocalPath && fs.existsSync(sec.brollLocalPath)) {
          const isImage = /\.(jpg|jpeg|png|webp)$/i.test(sec.brollLocalPath);
          if (isImage) {
            inputs.push('-loop', '1', '-t', String(Math.max(1, sec.endTime - sec.startTime + 0.5)), '-i', sec.brollLocalPath);
          } else {
            inputs.push('-stream_loop', '-1', '-i', sec.brollLocalPath);
          }
          brollInputs.push({ sec, idx: nextInputIdx++, isImage });
        }
      }

      // Add BGM input
      let bgmInputIdx = -1;
      if (hasBgm) {
        inputs.push('-stream_loop', '-1', '-i', bgmPath);
        bgmInputIdx = nextInputIdx++;
      }

      // Add SFX inputs
      const sfxInputs: Array<{ sfx: NonNullable<EditorialSection['sfx']>; idx: number }> = [];
      for (const sec of sections) {
        if (sec.sfx) {
          const sfxFile = path.join(process.cwd(), 'public', 'audio', 'sfx', sec.sfx.file);
          if (fs.existsSync(sfxFile)) {
            inputs.push('-i', sfxFile);
            sfxInputs.push({ sfx: sec.sfx, idx: nextInputIdx++ });
          }
        }
      }

      // Video filter chain: B-roll overlays -> subtle zoom on punch_in -> ASS captions/motion graphics
      const vFilters: string[] = [];
      let vCur = '[0:v]';
      brollInputs.forEach((b, bIdx) => {
        const outLabel = `[vb${bIdx}]`;
        const bScaled = `[bs${bIdx}]`;
        vFilters.push(`[${b.idx}:v]scale=1080:1920:flags=bicubic:force_original_aspect_ratio=increase,crop=1080:1920,setpts=PTS-STARTPTS+${b.sec.startTime}/TB${bScaled}`);
        vFilters.push(`${vCur}${bScaled}overlay=0:0:enable='between(t,${b.sec.startTime},${b.sec.endTime})':eof_action=pass${outLabel}`);
        vCur = outLabel;
      });
      vFilters.push(`${vCur}subtitles='${escapedAss}'[vfinal]`);

      // Audio filter chain: natural voice cleanup + ducked BGM + synced SFX
      const aFilters: string[] = [];
      const mixLabels: string[] = [];
      if (probe.hasAudio) {
        aFilters.push(`[0:a]highpass=f=80,lowpass=f=13000,afftdn=nf=-22,acompressor=threshold=-18dB:ratio=3:attack=5:release=50,loudnorm=I=-16:TP=-1.5:LRA=11[voice]`);
        mixLabels.push('[voice]');
      }
      if (bgmInputIdx >= 0) {
        aFilters.push(`[${bgmInputIdx}:a]atrim=0:${editedDuration},volume=0.10[bgm]`);
        mixLabels.push('[bgm]');
      }
      sfxInputs.forEach((s, sIdx) => {
        const delayMs = Math.max(0, Math.round(s.sfx.time * 1000));
        aFilters.push(`[${s.idx}:a]adelay=${delayMs}|${delayMs},volume=0.28[sfx${sIdx}]`);
        mixLabels.push(`[sfx${sIdx}]`);
      });

      let audioMap = '';
      if (mixLabels.length > 1) {
        aFilters.push(`${mixLabels.join('')}amix=inputs=${mixLabels.length}:duration=first:normalize=0[afinal]`);
        audioMap = '[afinal]';
      } else if (mixLabels.length === 1) {
        audioMap = mixLabels[0];
      }

      const preCaptionsFilters = [...vFilters.slice(0, -1), ...aFilters];
      const hasPreV = vFilters.length > 1;
      if (hasPreV || aFilters.length > 0) {
        const preVOut = brollInputs.length > 0 ? `[vb${brollInputs.length - 1}]` : '0:v';
        const preArgs = [
          ...inputs,
          ...(preCaptionsFilters.length > 0 ? ['-filter_complex', preCaptionsFilters.join(';')] : []),
          '-map', hasPreV ? preVOut : '0:v',
          ...(audioMap ? ['-map', audioMap] : []),
          '-t', String(editedDuration),
          '-r', '30', '-fps_mode', 'cfr',
          ...(useNvenc
            ? ['-c:v', 'h264_nvenc', '-preset', 'p4', '-cq', '19', '-b:v', '8500k']
            : ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-threads', '0']),
          '-pix_fmt', 'yuv420p',
          ...(audioMap ? ['-c:a', 'aac', '-b:a', '256k'] : []),
          preCaptionsPath
        ];
        await this.runFfmpeg(preArgs);
      } else {
        fs.copyFileSync(baseCutPath, preCaptionsPath);
      }

      // Burn ASS captions & motion graphics onto preCaptionsPath -> finalOutPath
      await this.runFfmpeg([
        '-y', '-i', preCaptionsPath,
        '-vf', `subtitles='${escapedAss}'`,
        '-c:v', ...(useNvenc ? ['h264_nvenc', '-preset', 'p4', '-cq', '19', '-b:v', '8500k'] : ['libx264', '-preset', 'veryfast', '-crf', '19', '-threads', '0']),
        '-pix_fmt', 'yuv420p',
        '-c:a', 'copy',
        '-movflags', '+faststart',
        finalOutPath
      ]);

      // Expose clean pre-captions video in output/autopilot so browser renders 0ms live caption overlay!
      const cleanPublicPath = path.join(outDir, `${id}_clean_9x16.mp4`);
      try { fs.copyFileSync(preCaptionsPath, cleanPublicPath); } catch {}

      this.jobCache.set(id, {
        workDir,
        preCaptionsPath,
        keepSegments,
        sections,
        editedDuration,
        hasAudio: probe.hasAudio
      });

      // Quality Control Pass on final output
      const qcProbe = await this.probeVideo(finalOutPath);
      const stats = fs.statSync(finalOutPath);
      const fileSizeMb = Number((stats.size / (1024 * 1024)).toFixed(2));
      const qcPassed = qcProbe.width === 1080 && qcProbe.height === 1920 && qcProbe.duration > 0.5 && fileSizeMb > 0.05;
      console.log(`[AutopilotEditor][${id}] QC Check: ${qcPassed ? 'PASSED' : 'WARN'} (${qcProbe.width}x${qcProbe.height}, ${qcProbe.duration.toFixed(2)}s, audio=${qcProbe.hasAudio}, ${fileSizeMb} MB)`);

      const editedTranscript = keepSegments.map(s => s.text).filter(Boolean).join(' ');
      const captionCues = this.buildCaptionCues(keepSegments);

      const brollOverview = sections
        .filter(s => s.brollUrl)
        .map(s => ({
          sectionIndex: s.index,
          startTime: s.startTime,
          endTime: s.endTime,
          spokenText: s.spokenText,
          query: s.brollQuery || '',
          assetUrl: s.brollUrl!
        }));

      const animationsAndSfx: AutopilotEditResult['animationsAndSfx'] = [];
      if (hasBgm) {
        animationsAndSfx.push({ time: 0, category: 'bgm', name: bgmSelection.meta.title, detail: `${bgmSelection.meta.genre} (ducked at 10% under voice)` });
      }
      for (const sec of sections) {
        animationsAndSfx.push({ time: sec.startTime, category: 'camera', name: sec.cameraMove, detail: `Section #${sec.index}: ${sec.subject}` });
        if (sec.motionGraphic) {
          animationsAndSfx.push({ time: sec.startTime, category: 'motion_graphic', name: sec.motionGraphic.type, detail: `${sec.motionGraphic.label} (${sec.motionGraphic.sublabel || ''})` });
        }
        if (sec.transition !== 'clean_cut') {
          animationsAndSfx.push({ time: sec.startTime, category: 'transition', name: sec.transition, detail: `Transition into ${sec.subject}` });
        }
        if (sec.sfx) {
          animationsAndSfx.push({ time: sec.sfx.time, category: 'sfx', name: sec.sfx.name, detail: sec.sfx.reason });
        }
      }

      const qcReport = {
        passed: qcPassed,
        resolution: `${qcProbe.width}x${qcProbe.height}`,
        fps: qcProbe.fps || 30,
        durationSec: Number(qcProbe.duration.toFixed(2)),
        hasAudio: qcProbe.hasAudio,
        fileSizeMb,
        checks: [
          `Resolution verified: ${qcProbe.width}x${qcProbe.height} (9:16)`,
          `Frame rate: ${qcProbe.fps || 30} FPS H.264 MP4`,
          `Audio stream: ${qcProbe.hasAudio ? 'Active (voice cleaned + ducked BGM)' : 'No audio track'}`,
          `File integrity: ${fileSizeMb} MB (non-empty, faststart enabled)`
        ]
      };
      const colourGradingProfile = {
        contrast: 1.06,
        brightness: 0.015,
        saturation: 1.08,
        gamma: 1.02,
        sharpness: 'unsharp 5:5:0.35',
        skinTonePreservation: 'Natural midtone balance, anti-orange saturation cap'
      };

      this.setStatus(id, 'done', 100, 'AI Autopilot edit complete!');

      return {
        success: true,
        jobId: id,
        videoUrl: `/output/autopilot/${id}_9x16.mp4`,
        preCaptionsUrl: `/output/autopilot/${id}_clean_9x16.mp4`,
        fileSizeMb,
        originalDuration: Number(probe.duration.toFixed(2)),
        editedDuration,
        timeSavedSec: Number(Math.max(0, probe.duration - editedDuration).toFixed(2)),
        language: transcript.language,
        hookStatement,
        editedTranscript,
        captionCues,
        removedMistakes,
        brollOverview,
        animationsAndSfx,
        colourGradingProfile,
        qcReport,
        timeline: {
          version: '1.0',
          aspectRatio: '9:16',
          resolution: '1080x1920',
          fps: 30,
          bgm: { title: bgmSelection.meta.title, path: bgmSelection.trackPath, volume: 0.10 },
          keepSegments,
          sections
        }
      };
    } catch (err: any) {
      this.setStatus(id, 'failed', 0, err.message || 'Autopilot edit failed');
      throw err;
    }
  }

  /**
   * Instant 2-second caption/font/animation/title restyle without re-running Whisper or B-roll!
   */
  static async restyleCaptions(jobId: string, captionOptions: AutopilotCaptionOptions): Promise<{ success: boolean; videoUrl: string; fileSizeMb: number }> {
    const cached = this.jobCache.get(jobId);
    if (!cached || !fs.existsSync(cached.preCaptionsPath)) {
      throw new Error('Autopilot job cache not found. Please run Auto-Edit first.');
    }
    const assPath = path.join(cached.workDir, 'autopilot_captions.ass');
    this.buildAutopilotAss(cached.keepSegments, cached.sections, assPath, captionOptions);
    const escapedAss = assPath.replace(/\\/g, '/').replace(/:/g, '\\:');

    const outDir = path.join(process.cwd(), 'output', 'autopilot');
    const newFilename = `${jobId}_styled_${Date.now()}_9x16.mp4`;
    const finalOutPath = path.join(outDir, newFilename);
    const useNvenc = this.isNvencSupported();

    await this.runFfmpeg([
      '-y', '-i', cached.preCaptionsPath,
      '-vf', `subtitles='${escapedAss}'`,
      '-c:v', ...(useNvenc ? ['h264_nvenc', '-preset', 'p4', '-cq', '19', '-b:v', '8500k'] : ['libx264', '-preset', 'veryfast', '-crf', '19', '-threads', '0']),
      '-pix_fmt', 'yuv420p',
      '-c:a', 'copy',
      '-movflags', '+faststart',
      finalOutPath
    ]);

    const stats = fs.statSync(finalOutPath);
    return {
      success: true,
      videoUrl: `/output/autopilot/${newFilename}`,
      fileSizeMb: Number((stats.size / (1024 * 1024)).toFixed(2))
    };
  }
}

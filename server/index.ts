import express from 'express';
import http from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { spawn } from 'child_process';
import { initDatabase, runQuery, getQuery, allQuery } from './db';
import { VideoProject, SceneData } from './types';
import { PipelineManager } from './pipeline';
import { CaptionStudioService } from './captionStudio';
import { loadCustomDictionary, saveCustomDictionary, transformTranscriptLanguage, CaptionLanguageMode, FillerCleanupMode } from './hinglishIntelligence';
import { MediaSourceManager, QualityChecker } from './mediaSource';
import { ViralClipperService } from './viralClipper';
import { DocumentaryResearchService } from './documentaryResearch';
import { DocumentaryNarrativeEngine } from './documentaryNarrative';
import { VideoEnhancerService } from './videoEnhancer';
import { CinematicEditorialEngine } from './cinematicEditorialEngine';
import { CopyrightLicenseManager } from './copyrightService';
import { AudioPoliceService } from './audioPolice';
import { StreamClipFinderService } from './streamClipFinder';
import { ScenePlanningEngine } from './scenePlanningEngine';
import { SoundDesignSystem, SFX_CATALOG, BGM_CATALOG } from './soundDesignSystem';
import { QualityControlEngine } from './qualityControlEngine';
import { PerformanceResourceManager } from './resourceManager';
import { SocialPublishingService } from './social';
import { ReelStudioEngine, REEL_STYLE_PRESETS } from './reelStudioEngine';
import { ClipStudioEngine } from './clipStudioEngine';
import { ensureVideoH264, safeParseJson } from './viralClipper';
import { AutopilotEditorService } from './autopilotEditor';

// Load .env configuration
try {
  const envPath = path.join(process.cwd(), '.env');
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, 'utf-8').split('\n');
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#') || !line.includes('=')) continue;
      const eqIdx = line.indexOf('=');
      const k = line.slice(0, eqIdx).trim();
      const v = line.slice(eqIdx + 1).trim();
      if (k && !process.env[k]) {
        process.env[k] = v;
      }
    }
    console.log('[ENV] Loaded configuration from .env successfully');
  }
} catch (e) {
  console.warn('[ENV] Note loading .env:', e);
}

// Auto-inject local ffmpeg and python into process PATH
try {
  const localFfmpeg = path.join(process.cwd(), 'bin', 'ffmpeg');
  const venvScripts = path.join(process.cwd(), '.venv-tts', 'Scripts');
  const pathParts = [localFfmpeg, venvScripts, process.env.PATH || ''].filter(Boolean);
  process.env.PATH = pathParts.join(path.delimiter);
} catch (e) {}

// Global process resilience guards against uncaught errors and subprocess disconnects
process.on('uncaughtException', (err) => {
  console.error('[SERVER RESILIENCE] Uncaught Exception intercepted:', err?.message || err);
});
process.on('unhandledRejection', (reason) => {
  console.error('[SERVER RESILIENCE] Unhandled Promise Rejection intercepted:', reason);
});

const app = express();
const server = http.createServer(app);

// Configure persistent timeouts for long-running video clipping and downloads
server.timeout = 600000; // 10 minutes
server.keepAliveTimeout = 610000;
server.headersTimeout = 620000;

const wss = new WebSocketServer({ server });

const PORT = 3000;

app.use(cors());

// Resilient JSON parser middleware: gracefully handles malformed/truncated payloads from network interruptions or terminal escapes
app.use((req, res, next) => {
  express.json({ limit: '100mb' })(req, res, (err) => {
    if (err) {
      if (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && 'body' in err)) {
        console.warn(`[HTTP RESILIENCE] Intercepted malformed/truncated JSON payload on ${req.method} ${req.url} (raw body was: ${JSON.stringify((err as any).body || '')}). Providing safe fallback.`);
        req.body = {};
        return next();
      }
      return next(err);
    }
    next();
  });
});
app.use(express.urlencoded({ extended: true, limit: '100mb' }));

// Serve static frontend assets and generated project assets
app.use(express.static(path.join(process.cwd(), 'public')));
app.use('/output', express.static(path.join(process.cwd(), 'output')));
app.use('/storage', express.static(path.join(process.cwd(), 'storage')));

// WebSocket connections for real-time progress
const wsClients = new Set<WebSocket>();

wss.on('connection', (ws) => {
  wsClients.add(ws);
  ws.on('close', () => wsClients.delete(ws));
});

PipelineManager.subscribe((update) => {
  const msg = JSON.stringify({ type: 'PIPELINE_UPDATE', data: update });
  wsClients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(msg);
    }
  });
});

CaptionStudioService.subscribe((update) => {
  const msg = JSON.stringify({ type: 'CAPTION_STUDIO_UPDATE', data: update });
  wsClients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(msg);
    }
  });
});

ViralClipperService.subscribe((update) => {
  const msg = JSON.stringify({ type: 'CLIPPER_UPDATE', data: update });
  wsClients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(msg);
    }
  });
});

ReelStudioEngine.subscribe((update) => {
  const msg = JSON.stringify({ type: 'REEL_STUDIO_UPDATE', data: update });
  wsClients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(msg);
    }
  });
});

// ======================== API ROUTES ======================== //

// 1. Get all projects
app.get('/api/projects', async (req, res) => {
  try {
    const projects = await allQuery('SELECT * FROM projects ORDER BY created_at DESC');
    res.json(projects.map(p => ({
      ...p,
      scene_data: p.scene_data ? JSON.parse(p.scene_data) : [],
      social_captions: p.social_captions ? JSON.parse(p.social_captions) : null,
      research_summary: p.research_summary ? JSON.parse(p.research_summary) : null
    })));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});



// 2. Get single project
app.get('/api/projects/:id', async (req, res) => {
  try {
    const p = await getQuery('SELECT * FROM projects WHERE id = ?', [req.params.id]);
    if (!p) return res.status(404).json({ error: 'Project not found' });
    res.json({
      ...p,
      scene_data: p.scene_data ? JSON.parse(p.scene_data) : [],
      social_captions: p.social_captions ? JSON.parse(p.social_captions) : null,
      research_summary: p.research_summary ? JSON.parse(p.research_summary) : null
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});



// 3. Create and trigger new project generation
app.post('/api/projects', async (req, res) => {
  try {
    const {
      title,
      category,
      topic,
      duration = 60,
      language = 'English',
      voice = 'af_heart',
      aspect_ratio = '16:9',
      resolution = '1080p',
      fps = 30,
      visual_style = 'documentary',
      caption_template = 'minimal-white'
    } = req.body;

    const id = `proj_${Date.now()}`;
    const projectTitle = title || `${topic.slice(0, 40)}`;

    await runQuery(`
      INSERT INTO projects (
        id, title, category, topic, duration, language, voice, aspect_ratio, resolution, fps, visual_style, caption_template, status, current_stage, progress
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'processing', 'JOB_CREATED', 5)
    `, [id, projectTitle, category, topic, duration, language, voice, aspect_ratio, resolution, fps, visual_style, caption_template]);

    // Start background asynchronous execution
    PipelineManager.startPipeline(id);

    res.json({ id, message: 'Generation started successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});



// 3b. Resume / retry project generation pipeline
app.post('/api/projects/:id/resume', async (req, res) => {
  try {
    const { id } = req.params;
    const project = await getQuery('SELECT * FROM projects WHERE id = ?', [id]);
    if (!project) return res.status(404).json({ error: 'Project not found' });

    PipelineManager.startPipeline(id);
    res.json({ id, message: 'Pipeline generation resumed successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});



// =========================================================================
// DOCUMENTARY STUDIO: RESEARCH, FACT-CHECKING & PRODUCTION ROUTES
// =========================================================================

// 1. Live Research on any topic or person
app.post('/api/documentary/research', async (req, res) => {
  try {
    const { topic } = req.body;
    if (!topic || !topic.trim()) {
      return res.status(400).json({ error: 'Topic or person name is required' });
    }
    const dossier = await DocumentaryResearchService.conductInvestigation(topic);
    res.json(dossier);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 1B. Mode B: Script to Documentary Analysis
app.post('/api/documentary/mode-b/analyze', async (req, res) => {
  try {
    const { script, style } = req.body;
    if (!script || !script.trim()) {
      return res.status(400).json({ error: 'Script text is required' });
    }
    const analysis = await DocumentaryResearchService.analyzeCustomScript(script, style || 'investigative');
    res.json(analysis);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 1C. Mode B: Create Documentary from Custom Script
app.post('/api/documentary/mode-b/create', async (req, res) => {
  try {
    const {
      script,
      title,
      language = 'English',
      voice = 'am_adam',
      visual_style = 'investigative',
      caption_template = 'modern-documentary',
      aspect_ratio = '16:9',
      resolution = '1080p',
      fps = 30,
      mode = 'one_click'
    } = req.body;

    if (!script || !script.trim()) {
      return res.status(400).json({ error: 'Narration script is required' });
    }

    const analysis = await DocumentaryResearchService.analyzeCustomScript(script, visual_style);
    const id = `doc_b_${Date.now()}`;
    const cleanTitle = title || script.split('\n')[0].slice(0, 70);

    await runQuery(`
      INSERT INTO projects (
        id, title, category, topic, duration, language, voice, aspect_ratio, resolution, fps, visual_style, caption_template, status, current_stage, progress, mode, review_approved,
        script, claim_ledger, timeline, entities, asset_manifest, documentary_chapters, scene_data
      ) VALUES (?, ?, 'Documentary Studio', ?, ?, ?, ?, ?, ?, ?, ?, ?, 'processing', 'RESEARCH_COMPLETED', 25, ?, 0, ?, ?, ?, ?, ?, ?, ?)
    `, [
      id,
      cleanTitle,
      cleanTitle,
      analysis.estimatedRuntimeSeconds,
      language,
      voice,
      aspect_ratio,
      resolution,
      Number(fps) || 30,
      visual_style,
      caption_template,
      mode,
      script,
      JSON.stringify(analysis.claims),
      JSON.stringify(analysis.timeline),
      JSON.stringify(analysis.entities),
      JSON.stringify(analysis.assets),
      JSON.stringify([]),
      JSON.stringify(analysis.storyboard)
    ]);

    // Launch pipeline
    PipelineManager.startPipeline(id);

    res.json({ id, message: 'Custom script documentary initialized successfully', analysis });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 1D. Fact-Checking & Source Ledger Inspection
app.get('/api/documentary/sources/:id', async (req, res) => {
  try {
    const p = await getQuery('SELECT id, title, topic, claim_ledger, timeline, entities, asset_manifest FROM projects WHERE id = ?', [req.params.id]);
    if (!p) return res.status(404).json({ error: 'Project not found' });
    res.json({
      id: p.id,
      title: p.title,
      topic: p.topic,
      claim_ledger: p.claim_ledger ? JSON.parse(p.claim_ledger) : [],
      timeline: p.timeline ? JSON.parse(p.timeline) : [],
      entities: p.entities ? JSON.parse(p.entities) : [],
      assets: p.asset_manifest ? JSON.parse(p.asset_manifest) : []
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Create and start autonomous documentary production
app.post('/api/documentary/create', async (req, res) => {
  try {
    const {
      topic,
      duration = 480, // 8 minutes default
      language = 'English',
      voice = 'am_adam',
      visual_style = 'investigative',
      caption_template = 'modern-documentary',
      mode = 'one_click', // 'one_click' | 'review'
      aspect_ratio = '16:9',
      resolution = '1080p',
      fps = 30
    } = req.body;

    if (!topic || !topic.trim()) {
      return res.status(400).json({ error: 'Topic is required' });
    }

    const id = `doc_${Date.now()}`;
    const cleanTitle = topic.split('\n')[0].slice(0, 70);

    await runQuery(`
      INSERT INTO projects (
        id, title, category, topic, duration, language, voice, aspect_ratio, resolution, fps, visual_style, caption_template, status, current_stage, progress, mode, review_approved
      ) VALUES (?, ?, 'Documentary Studio', ?, ?, ?, ?, ?, ?, ?, ?, ?, 'processing', 'JOB_CREATED', 5, ?, 0)
    `, [id, cleanTitle, topic, duration, language, voice, aspect_ratio, resolution, Number(fps) || 30, visual_style, caption_template, mode]);

    // Launch pipeline
    PipelineManager.startPipeline(id);

    res.json({ id, message: 'Documentary project created and research initiated successfully', mode });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Get complete documentary project dossier
app.get('/api/documentary/projects/:id', async (req, res) => {
  try {
    const p = await getQuery('SELECT * FROM projects WHERE id = ?', [req.params.id]);
    if (!p) return res.status(404).json({ error: 'Documentary project not found' });

    res.json({
      ...p,
      claim_ledger: p.claim_ledger ? JSON.parse(p.claim_ledger) : [],
      timeline: p.timeline ? JSON.parse(p.timeline) : [],
      entities: p.entities ? JSON.parse(p.entities) : [],
      asset_manifest: p.asset_manifest ? JSON.parse(p.asset_manifest) : [],
      documentary_chapters: p.documentary_chapters ? JSON.parse(p.documentary_chapters) : [],
      scene_data: p.scene_data ? JSON.parse(p.scene_data) : [],
      research_summary: p.research_summary ? JSON.parse(p.research_summary) : null,
      social_captions: p.social_captions ? JSON.parse(p.social_captions) : null
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Approve script in Review Mode to proceed with narration & video rendering
app.post('/api/documentary/projects/:id/approve', async (req, res) => {
  try {
    const { id } = req.params;
    const p = await getQuery('SELECT * FROM projects WHERE id = ?', [id]);
    if (!p) return res.status(404).json({ error: 'Project not found' });

    await runQuery(`
      UPDATE projects SET 
        review_approved = 1,
        status = 'processing',
        current_stage = 'ASSET_COLLECTION',
        progress = 50,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [id]);

    PipelineManager.startPipeline(id);
    res.json({ id, message: 'Review approved. Proceeding with voice synthesis and video assembly.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Update script and re-verify claims
app.put('/api/documentary/projects/:id/script', async (req, res) => {
  try {
    const { id } = req.params;
    const { script } = req.body;
    if (!script) return res.status(400).json({ error: 'Script text required' });

    await runQuery(`UPDATE projects SET script = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`, [script, id]);
    res.json({ message: 'Script updated successfully', id });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 6. Complete Deliverables Export Package
app.get('/api/documentary/projects/:id/export-package', async (req, res) => {
  try {
    const { id } = req.params;
    const p = await getQuery('SELECT * FROM projects WHERE id = ?', [id]);
    if (!p) return res.status(404).json({ error: 'Project not found' });

    const claims = p.claim_ledger ? JSON.parse(p.claim_ledger) : [];
    const timeline = p.timeline ? JSON.parse(p.timeline) : [];
    const entities = p.entities ? JSON.parse(p.entities) : [];
    const assets = p.asset_manifest ? JSON.parse(p.asset_manifest) : [];
    const chapters = p.documentary_chapters ? JSON.parse(p.documentary_chapters) : [];

    // Construct markdown research report
    const reportMd = [
      `# INVESTIGATIVE DOCUMENTARY DOSSIER: ${p.title.toUpperCase()}`,
      `**Generated by Local AI Video Studio** | **Date:** ${new Date().toISOString().split('T')[0]}`,
      `**Duration:** ~${Math.round((p.duration || 480) / 60)} Minutes | **Resolution:** ${p.resolution} (${p.aspect_ratio})`,
      `\n---\n`,
      `## 1. INVESTIGATIVE TIMELINE`,
      timeline.map((t: any) => `- **${t.date}:** ${t.headline} — ${t.description} *(Source: ${t.source})*`).join('\n'),
      `\n## 2. STRUCTURED CLAIM LEDGER & FACT-CHECK RECORD`,
      claims.map((c: any, i: number) => {
        return `### Claim ${i + 1} [${c.status.toUpperCase()}] (Confidence: ${(c.confidence * 100).toFixed(0)}%)
- **Claim:** ${c.claim_text}
- **Excerpt:** "${c.excerpt}"
- **Safe Narration Wording:** "${c.safe_narration_wording}"
- **Sources:** ${c.sources?.map((s: any) => `[${s.publisher}](${s.url})`).join(', ')}
${c.limitations ? `- **Limitations:** ${c.limitations}` : ''}`;
      }).join('\n\n'),
      `\n## 3. IDENTIFIED ENTITIES`,
      entities.map((e: any) => `- **${e.name}** (${e.type.toUpperCase()}): ${e.description}`).join('\n'),
      `\n## 4. ASSET MANIFEST & LEGAL LICENSES`,
      assets.map((a: any) => `- **${a.name}** (${a.type}): Licensed under *${a.license}* by ${a.creator}. Attribution: \`${a.attribution_required}\``).join('\n'),
      `\n## 5. FULL BROADCAST NARRATION SCRIPT`,
      p.script || 'No script generated yet.'
    ].join('\n\n');

    res.json({
      project_id: p.id,
      title: p.title,
      video_url: p.video_output ? `/${p.video_output.replace(/\\/g, '/')}` : null,
      subtitles_srt: p.subtitles_file || null,
      narration_audio: p.narration_file || null,
      dossier_markdown: reportMd,
      claim_ledger: claims,
      timeline,
      entities,
      assets,
      chapters,
      script: p.script
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});



// 4. Update project (for Editor changes: scenes, subtitles, music volume)
app.put('/api/projects/:id', async (req, res) => {
  try {
    const { title, scene_data, caption_template, script } = req.body;
    await runQuery(`
      UPDATE projects SET 
        title = COALESCE(?, title),
        scene_data = COALESCE(?, scene_data),
        caption_template = COALESCE(?, caption_template),
        script = COALESCE(?, script),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [title || null, scene_data ? JSON.stringify(scene_data) : null, caption_template || null, script || null, req.params.id]);

    res.json({ message: 'Project updated' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});



// 5. Re-render project from editor
app.post('/api/projects/:id/render', async (req, res) => {
  try {
    const projectId = req.params.id;
    PipelineManager.startPipeline(projectId);
    res.json({ message: 'Re-rendering initiated' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Sound design catalog & license metadata (Requirement 10)
app.get('/api/documentary/audio-catalog', (req, res) => {
  res.json({
    sfx: SFX_CATALOG,
    bgm: BGM_CATALOG,
    totalSfx: SFX_CATALOG.length,
    totalBgm: BGM_CATALOG.length
  });
});

// Scene planning structured JSON engine (Requirement 11)
app.post('/api/documentary/scene-plan', async (req, res) => {
  try {
    const { script, topic = 'Investigation', duration = 60 } = req.body;
    if (!script || !script.trim()) {
      return res.status(400).json({ error: 'Narration script is required' });
    }
    const plans = ScenePlanningEngine.planScenesFromScript(script, topic, duration);
    res.json({
      success: true,
      topic,
      totalScenes: plans.length,
      scenePlans: plans
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Get structured scene plan for existing project
app.get('/api/documentary/projects/:id/scene-plan', async (req, res) => {
  try {
    const p = await getQuery<any>('SELECT * FROM projects WHERE id = ?', [req.params.id]);
    if (!p) return res.status(404).json({ error: 'Project not found' });
    const plans = ScenePlanningEngine.planScenesFromScript(p.script || p.topic, p.topic, p.duration || 60);
    res.json({
      projectId: p.id,
      title: p.title,
      totalScenes: plans.length,
      scenePlans: plans
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Render cancellation endpoint (Requirement 12)
app.post('/api/pipeline/cancel/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const cancelled = PipelineManager.cancelPipeline(id);
    res.json({ success: true, message: `Pipeline job for project ${id} cancelled.`, cancelled });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Render preview endpoint (5-second draft preview) (Requirement 12)
app.post('/api/documentary/projects/:id/render-preview', async (req, res) => {
  try {
    const { id } = req.params;
    const p = await getQuery<any>('SELECT * FROM projects WHERE id = ?', [id]);
    if (!p) return res.status(404).json({ error: 'Project not found' });

    const previewPath = await PipelineManager.renderPreview(id);
    res.json({ success: true, message: 'Preview render complete', previewPath });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Exported video validation using FFprobe (Requirement 12)
app.get('/api/documentary/projects/:id/validate-export', async (req, res) => {
  try {
    const { id } = req.params;
    const p = await getQuery<any>('SELECT * FROM projects WHERE id = ?', [id]);
    if (!p) return res.status(404).json({ error: 'Project not found' });
    if (!p.video_output) return res.status(400).json({ error: 'No exported video found for this project. Please render first.' });

    const narrationPath = path.join(process.cwd(), 'public', 'audio', `narration_${id}.wav`);
    const validation = await PipelineManager.validateExportedFile(p.video_output, narrationPath);
    res.json({ projectId: id, ...validation });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Automatic Quality Control validation (Requirement 14)
app.get('/api/documentary/projects/:id/quality-control', async (req, res) => {
  try {
    const { id } = req.params;
    const report = await QualityControlEngine.validateProject(id);
    res.json(report);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Auto-fix quality control issues (Requirement 14)
app.post('/api/documentary/projects/:id/quality-control/autofix', async (req, res) => {
  try {
    const { id } = req.params;
    const report = await QualityControlEngine.autoFix(id);
    res.json(report);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Quality control override/bypass for warnings
app.post('/api/documentary/projects/:id/quality-control/approve-bypass', async (req, res) => {
  try {
    const { id } = req.params;
    await runQuery('UPDATE projects SET qc_approved_bypass = 1 WHERE id = ?', [id]);
    res.json({ success: true, message: 'Approved to render with warnings acknowledged' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Upload custom narration audio (Requirement 13)
app.post('/api/documentary/projects/:id/upload-narration', async (req, res) => {
  try {
    const { id } = req.params;
    const { audioData, fileName = 'custom_voiceover.wav' } = req.body;
    if (!audioData) return res.status(400).json({ error: 'Audio data is required' });

    const base64Data = audioData.replace(/^data:audio\/\w+;base64,/, '');
    const buffer = Buffer.from(base64Data, 'base64');
    const targetPath = path.join(process.cwd(), 'public', 'audio', `narration_${id}.wav`);
    fs.writeFileSync(targetPath, buffer);

    const dur = await PipelineManager.probeAudioDuration(targetPath);
    await runQuery('UPDATE projects SET narration_file = ?, duration = ? WHERE id = ?', [`/audio/narration_${id}.wav`, Math.round(dur), id]);
    res.json({ success: true, duration: dur, path: `/audio/narration_${id}.wav` });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Update project settings from Editor (Requirement 13)
app.put('/api/documentary/projects/:id/settings', async (req, res) => {
  try {
    const { id } = req.params;
    const { title, topic, script, duration, language, voice, aspect_ratio, resolution, research_notes } = req.body;
    await runQuery(`
      UPDATE projects SET
        title = COALESCE(?, title),
        topic = COALESCE(?, topic),
        script = COALESCE(?, script),
        duration = COALESCE(?, duration),
        language = COALESCE(?, language),
        voice = COALESCE(?, voice),
        aspect_ratio = COALESCE(?, aspect_ratio),
        resolution = COALESCE(?, resolution),
        research_notes = COALESCE(?, research_notes),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [title, topic, script, duration, language, voice, aspect_ratio, resolution, research_notes, id]);

    res.json({ success: true, message: 'Project settings updated' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Update specific scene visual controls (Requirement 13)
app.put('/api/documentary/projects/:id/scenes/:sceneIndex', async (req, res) => {
  try {
    const { id, sceneIndex } = req.params;
    const sIdx = parseInt(sceneIndex, 10);
    const updates = req.body;
    const p = await getQuery<any>('SELECT scene_data FROM projects WHERE id = ?', [id]);
    if (!p) return res.status(404).json({ error: 'Project not found' });

    let scenes = typeof p.scene_data === 'string' ? JSON.parse(p.scene_data || '[]') : (p.scene_data || []);
    if (sIdx >= 0 && sIdx < scenes.length) {
      scenes[sIdx] = { ...scenes[sIdx], ...updates };
      await runQuery('UPDATE projects SET scene_data = ? WHERE id = ?', [JSON.stringify(scenes), id]);
      res.json({ success: true, scene: scenes[sIdx] });
    } else {
      res.status(400).json({ error: 'Invalid scene index' });
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});



// 5b. Get granular scenes for a project
app.get('/api/projects/:id/scenes', async (req, res) => {
  try {
    const p = await getQuery<any>('SELECT scene_data, category FROM projects WHERE id = ?', [req.params.id]);
    if (!p) return res.status(404).json({ error: 'Project not found' });
    const scenes: SceneData[] = p.scene_data ? JSON.parse(p.scene_data) : [];
    res.json(scenes);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});



// 5c. Update individual shot/scene properties
app.put('/api/projects/:id/scenes/:sceneId', async (req, res) => {
  try {
    const { id, sceneId } = req.params;
    const updates = req.body;
    const p = await getQuery<any>('SELECT scene_data FROM projects WHERE id = ?', [id]);
    if (!p) return res.status(404).json({ error: 'Project not found' });

    let scenes: SceneData[] = p.scene_data ? JSON.parse(p.scene_data) : [];
    const idx = scenes.findIndex(s => s.id === sceneId);
    if (idx === -1) return res.status(404).json({ error: 'Scene not found' });

    scenes[idx] = { ...scenes[idx], ...updates };
    await runQuery('UPDATE projects SET scene_data = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [JSON.stringify(scenes), id]);

    res.json({ message: 'Scene updated', scene: scenes[idx] });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 5d. Master Editorial Timeline (Cuts, Kinetic Typography & Sound Design)
app.get('/api/projects/:id/editorial-timeline', async (req, res) => {
  try {
    const p = await getQuery<any>('SELECT * FROM projects WHERE id = ?', [req.params.id]);
    if (!p) return res.status(404).json({ error: 'Project not found' });
    const timeline = CinematicEditorialEngine.composeMasterTimeline(
      p,
      p.script || '',
      p.duration || 120,
      (p.visual_style as any) || 'cinematic_investigative'
    );
    res.json(timeline);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});



// 5d. Replace media for a specific shot
app.post('/api/projects/:id/scenes/:sceneId/replace-media', async (req, res) => {
  try {
    const { id, sceneId } = req.params;
    const { media_url, visual_type, badge, camera_movement } = req.body;
    const p = await getQuery<any>('SELECT scene_data FROM projects WHERE id = ?', [id]);
    if (!p) return res.status(404).json({ error: 'Project not found' });

    let scenes: SceneData[] = p.scene_data ? JSON.parse(p.scene_data) : [];
    const idx = scenes.findIndex(s => s.id === sceneId);
    if (idx === -1) return res.status(404).json({ error: 'Scene not found' });

    if (media_url) scenes[idx].media_url = media_url;
    if (visual_type) scenes[idx].visual_type = visual_type;
    if (badge) scenes[idx].badge = badge;
    if (camera_movement) scenes[idx].camera_movement = camera_movement;

    await runQuery('UPDATE projects SET scene_data = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [JSON.stringify(scenes), id]);
    res.json({ message: 'Scene media replaced successfully', scene: scenes[idx] });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 5d-2. Instant Single-Shot Visual Regeneration
app.post('/api/projects/:id/scenes/:sceneId/regenerate-visual', async (req, res) => {
  try {
    const { id, sceneId } = req.params;
    const { customPrompt } = req.body || {};
    const p = await getQuery<any>('SELECT * FROM projects WHERE id = ?', [id]);
    if (!p) return res.status(404).json({ error: 'Project not found' });

    let scenes: SceneData[] = p.scene_data ? JSON.parse(p.scene_data) : [];
    const idx = scenes.findIndex(s => s.id === sceneId);
    if (idx === -1) return res.status(404).json({ error: 'Scene not found' });

    const shot = scenes[idx];
    const query = customPrompt || shot.narration || shot.title || p.title;
    const freshShotId = `${id}_${shot.id}_${Date.now()}`;
    const newMediaUrl = await MediaSourceManager.fetchCopyrightFreeAsset(
      query,
      p.category || 'Technology',
      freshShotId,
      shot.duration || 4,
      p.aspect_ratio || '16:9',
      id
    );

    scenes[idx].media_url = newMediaUrl;
    await runQuery('UPDATE projects SET scene_data = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [JSON.stringify(scenes), id]);
    res.json({ success: true, message: 'Shot visual regenerated', scene: scenes[idx], media_url: newMediaUrl });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});



// 5e. Quality check & auto-upgrade static scenes
app.post('/api/projects/:id/quality-check', async (req, res) => {
  try {
    const p = await getQuery<any>('SELECT scene_data, category FROM projects WHERE id = ?', [req.params.id]);
    if (!p) return res.status(404).json({ error: 'Project not found' });

    const rawScenes: SceneData[] = p.scene_data ? JSON.parse(p.scene_data) : [];
    const { scenes: upgradedScenes, report } = QualityChecker.inspectAndUpgrade(rawScenes, p.category);

    await runQuery('UPDATE projects SET scene_data = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [JSON.stringify(upgradedScenes), req.params.id]);
    res.json({ report, scenes: upgradedScenes });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});



// 5f. Get catalog of available library video assets
app.get('/api/media/library', (req, res) => {
  const assets = MediaSourceManager.getAvailableLibraryAssets();
  res.json(assets);
});

// 5g. Get list of all rendered output videos and project clips
app.get('/api/media/outputs', (req, res) => {
  try {
    const outputDir = path.join(process.cwd(), 'output');
    if (!fs.existsSync(outputDir)) return res.json([]);
    const files = fs.readdirSync(outputDir)
      .filter(f => /\.(mp4|mov|webm)$/i.test(f))
      .map(f => {
        const fullPath = path.join(outputDir, f);
        const stat = fs.statSync(fullPath);
        return {
          filename: f,
          url: `/output/${f}`,
          sizeMb: (stat.size / (1024 * 1024)).toFixed(1),
          modified: stat.mtime
        };
      })
      .sort((a, b) => b.modified.getTime() - a.modified.getTime());
    res.json(files);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// 5h. Directly open any local clip or rendered video into Caption Studio
app.post('/api/caption-studio/open-clip', async (req, res) => {
  try {
    const { clipUrl, title } = req.body;
    if (!clipUrl) return res.status(400).json({ error: 'clipUrl required' });

    const cleanUrl = String(clipUrl).replace(/^\//, '');
    const fullPath = path.join(process.cwd(), cleanUrl);
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ error: 'File not found on disk: ' + cleanUrl });
    }

    const filename = path.basename(fullPath);
    const projTitle = title || filename.replace(/_/g, ' ').replace(/\.[^/.]+$/, '');
    const projectId = 'clip_' + Date.now();

    const probeInfo = await CaptionStudioService.probeMedia(fullPath);

    // Look for existing srt file for instant subtitle loading
    let initialTranscript: any = null;
    const baseName = path.parse(filename).name;
    const candidateSrts = [
      path.join(process.cwd(), 'public', `subtitles_${baseName}.srt`),
      path.join(process.cwd(), 'public', `${baseName}.srt`),
      path.join(process.cwd(), 'output', `${baseName}.srt`),
    ];
    for (const srtPath of candidateSrts) {
      if (fs.existsSync(srtPath)) {
        try {
          const srtContent = fs.readFileSync(srtPath, 'utf-8');
          const blocks = srtContent.trim().split(/\n\s*\r?\n/);
          const segments = blocks.map((b, idx) => {
            const lines = b.trim().split(/\r?\n/);
            const timeMatch = lines[1]?.match(/(\d+:\d+:\d+,\d+)\s*-->\s*(\d+:\d+:\d+,\d+)/);
            const parseTs = (s: string) => {
              const [h, m, secMs] = s.split(':');
              const [sec, ms] = secMs.split(',');
              return parseInt(h) * 3600 + parseInt(m) * 60 + parseInt(sec) + parseInt(ms) / 1000;
            };
            const start = timeMatch ? parseTs(timeMatch[1]) : idx * 3;
            const end = timeMatch ? parseTs(timeMatch[2]) : (idx + 1) * 3;
            const text = lines.slice(2).join(' ').trim();
            const wordsList = text.split(/\s+/).filter(Boolean);
            const words = wordsList.map((w, wIdx) => {
              const wDuration = (end - start) / Math.max(1, wordsList.length);
              return {
                word: w,
                start: start + wIdx * wDuration,
                end: start + (wIdx + 1) * wDuration,
                score: 0.95
              };
            });
            return { id: idx, start, end, text, words };
          });
          initialTranscript = { segments };
          break;
        } catch (e) {}
      }
    }

    await runQuery(`
      INSERT INTO caption_projects (
        id, title, video_path, audio_path, file_info, transcript_json, language, model, status, progress, caption_template, custom_style, video_settings
      ) VALUES (?, ?, ?, ?, ?, ?, 'auto', 'base', ?, 100, 'minimal-white', ?, ?)
    `, [
      projectId,
      projTitle,
      cleanUrl,
      cleanUrl,
      JSON.stringify(probeInfo),
      initialTranscript ? JSON.stringify(initialTranscript) : null,
      initialTranscript ? 'ready' : 'uploaded',
      JSON.stringify({
        fontFamily: 'Inter',
        fontSize: 48,
        color: '#FFFFFF',
        highlightColor: '#FFD700',
        outlineWidth: 3,
        outlineColor: '#000000',
        alignment: 'center',
        verticalOffset: 80
      }),
      JSON.stringify({
        aspect_ratio: probeInfo.width < probeInfo.height ? '9:16' : '16:9',
        resolution: '1080p',
        trim_start: 0,
        trim_end: probeInfo.durationSeconds,
        original_volume: 1.0,
        bgm_volume: 0.15
      })
    ]);

    const created = await getQuery<any>('SELECT * FROM caption_projects WHERE id = ?', [projectId]);
    res.json({
      project: {
        ...created,
        file_info: probeInfo,
        transcript_json: initialTranscript,
        custom_style: JSON.parse(created.custom_style),
        video_settings: JSON.parse(created.video_settings)
      }
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});



// 6. Curated Topics Discovery
app.get('/api/curated-topics', (req, res) => {
  res.json([
    {
      title: "Why the Strait of Hormuz is the World's Most Critical Chokepoint",
      category: "Geopolitics and Map Animation",
      explanation: "Over 20% of global petroleum transit flows through this 39km corridor, bordered by Iran and Oman.",
      hook: "If this one narrow waterway is blocked, global energy prices soar in 24 hours.",
      sources: ["https://www.eia.gov/international/overview/world"],
      freshness: "Verified 2026 Analysis"
    },
    {
      title: "How Fractional Reserve Banking Actually Works",
      category: "Finance and Economics",
      explanation: "An educational dive into liquidity, central banks, and money multiplier mechanics.",
      hook: "Did you know that when you deposit $1,000, the bank lends out $900 of it almost instantly?",
      sources: ["https://www.investopedia.com/terms/f/fractionalreservebanking.asp"],
      freshness: "Evergreen Educational"
    },
    {
      title: "The Mystery of the Mary Celeste: Solved by Modern Physics?",
      category: "True Crime and Mystery",
      explanation: "Exploring alcohol fumes and vacuum blast theories on the 1872 ghost ship mystery.",
      hook: "The crew vanished completely without touching the cargo or food on the table.",
      sources: ["https://www.history.com/news/what-happened-to-the-mary-celeste"],
      freshness: "Documentary Classic"
    },
    {
      title: "The Cognitive Architecture of Large Language Models",
      category: "AI, Technology and Innovation",
      explanation: "Explaining attention mechanisms, transformer architecture, and weights visually.",
      hook: "How does a mathematical tensor matrix generate human-like reasoning?",
      sources: ["https://arxiv.org/abs/1706.03762"],
      freshness: "Cutting-Edge AI"
    }
  ]);
});

// ======================== CAPTION STUDIO ROUTES ======================== //

// 1. Upload media (drag & drop or file picker)
app.post('/api/caption-studio/upload', async (req, res) => {
  try {
    const rawFilename = (req.query.filename as string) || `upload_${Date.now()}.mp4`;
    const cleanFilename = path.basename(rawFilename).replace(/[^a-zA-Z0-9._-]/g, '_');
    const projectId = `cap_${Date.now()}`;
    const uploadDir = path.join(process.cwd(), 'storage', 'uploads');
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

    const targetPath = path.join(uploadDir, `${projectId}_${cleanFilename}`);
    const writeStream = fs.createWriteStream(targetPath);

    req.pipe(writeStream);

    writeStream.on('finish', async () => {
      try {
        // Validate media signature via ffprobe
        const probeInfo = await CaptionStudioService.probeMedia(targetPath);

        // Extract audio for Whisper transcription
        const audioDir = path.join(process.cwd(), 'storage', 'audio');
        if (!fs.existsSync(audioDir)) fs.mkdirSync(audioDir, { recursive: true });
        const audioPath = path.join(audioDir, `${projectId}.wav`);
        await CaptionStudioService.extractAudio(targetPath, audioPath);

        const relVideoPath = path.relative(process.cwd(), targetPath).replace(/\\/g, '/');
        const relAudioPath = path.relative(process.cwd(), audioPath).replace(/\\/g, '/');
        const title = path.parse(cleanFilename).name.replace(/_/g, ' ');

        await runQuery(`
          INSERT INTO caption_projects (
            id, title, video_path, audio_path, file_info, language, model, status, progress, caption_template, custom_style, video_settings
          ) VALUES (?, ?, ?, ?, ?, 'auto', 'base', 'uploaded', 10, 'minimal-white', ?, ?)
        `, [
          projectId,
          title,
          relVideoPath,
          relAudioPath,
          JSON.stringify(probeInfo),
          JSON.stringify({
            fontFamily: 'Inter',
            fontSize: 48,
            color: '#FFFFFF',
            highlightColor: '#FFD700',
            outlineWidth: 3,
            outlineColor: '#000000',
            alignment: 'center',
            verticalOffset: 80
          }),
          JSON.stringify({
            aspect_ratio: probeInfo.width < probeInfo.height ? '9:16' : '16:9',
            resolution: '1080p',
            trim_start: 0,
            trim_end: probeInfo.durationSeconds,
            original_volume: 1.0,
            bgm_volume: 0.15
          })
        ]);

        const project = await getQuery('SELECT * FROM caption_projects WHERE id = ?', [projectId]);
        res.json({
          id: projectId,
          file_info: probeInfo,
          project: {
            ...project,
            file_info: probeInfo,
            custom_style: JSON.parse(project.custom_style),
            video_settings: JSON.parse(project.video_settings)
          }
        });
      } catch (err: any) {
        try { fs.unlinkSync(targetPath); } catch (e) { }
        res.status(400).json({ error: `Media validation failed: ${err.message}` });
      }
    });

    writeStream.on('error', (err) => {
      res.status(500).json({ error: `Upload stream failed: ${err.message}` });
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});



// 2. Trigger transcription
app.post(['/api/caption-studio/projects/:id/transcribe', '/api/caption-studio/:id/transcribe'], async (req, res) => {
  try {
    const { language = 'hinglish', model = 'base' } = req.body;
    CaptionStudioService.transcribeMedia(String(req.params.id), language, model).catch(console.error);
    res.json({ message: 'Transcription initiated' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 2b. Instant non-destructive language mode switch, Hinglish normalization & filler cleanup (0ms, no re-transcription)
app.post('/api/caption-studio/projects/:id/transform-language', async (req, res) => {
  try {
    const { languageMode = 'hinglish', fillerMode = 'preserve', bilingualLayout = 'together' } = req.body;
    const project = await getQuery<any>('SELECT * FROM caption_projects WHERE id = ?', [req.params.id]);
    if (!project) return res.status(404).json({ error: 'Project not found' });
    const transcript = project.transcript_json ? JSON.parse(project.transcript_json) : null;
    if (!transcript) return res.status(400).json({ error: 'No transcript found yet' });

    const transformed = transformTranscriptLanguage(transcript, languageMode as CaptionLanguageMode, {
      fillerMode: fillerMode as FillerCleanupMode,
      bilingualLayout
    });
    await runQuery('UPDATE caption_projects SET transcript_json = ?, language = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [
      JSON.stringify(transformed),
      languageMode,
      req.params.id
    ]);
    res.json({ success: true, transcript_json: transformed, language: languageMode });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 2c. Custom Hinglish & Technical Vocabulary Dictionary
app.get('/api/caption-studio/dictionary', (_req, res) => {
  res.json({ success: true, entries: loadCustomDictionary() });
});

app.post('/api/caption-studio/dictionary', (req, res) => {
  try {
    const { entries } = req.body;
    if (!Array.isArray(entries)) return res.status(400).json({ error: 'entries array required' });
    const saved = saveCustomDictionary(entries);
    res.json({ success: true, entries: saved });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});



// 3. List caption projects
app.get('/api/caption-studio/projects', async (req, res) => {
  try {
    const projects = await allQuery('SELECT * FROM caption_projects ORDER BY created_at DESC');
    res.json(projects.map(p => ({
      ...p,
      file_info: p.file_info ? JSON.parse(p.file_info) : null,
      transcript_json: p.transcript_json ? JSON.parse(p.transcript_json) : null,
      custom_style: p.custom_style ? JSON.parse(p.custom_style) : null,
      video_settings: p.video_settings ? JSON.parse(p.video_settings) : null
    })));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});



// 4. Get single caption project
app.get('/api/caption-studio/projects/:id', async (req, res) => {
  try {
    const p = await getQuery('SELECT * FROM caption_projects WHERE id = ?', [req.params.id]);
    if (!p) return res.status(404).json({ error: 'Caption project not found' });

    let transcriptData = p.transcript_json ? JSON.parse(p.transcript_json) : null;
    if (!transcriptData) {
      // Auto-fallback: look for existing SRT in public or storage
      const candidates = [
        path.join(process.cwd(), 'public', 'subtitles_ai_bubble.srt'),
        p.video_path ? path.join(process.cwd(), p.video_path.replace(/\.[^/.]+$/, '.srt')) : null,
        path.join(process.cwd(), 'storage', 'captions', `${p.id}.json`)
      ].filter(Boolean) as string[];

      for (const cand of candidates) {
        if (fs.existsSync(cand)) {
          try {
            if (cand.endsWith('.json')) {
              transcriptData = JSON.parse(fs.readFileSync(cand, 'utf-8'));
            } else if (cand.endsWith('.srt')) {
              const rawSrt = fs.readFileSync(cand, 'utf-8');
              const blocks = rawSrt.trim().split(/\r?\n\r?\n/);
              const segments = [];
              let idx = 1;
              for (const block of blocks) {
                const lines = block.split(/\r?\n/);
                if (lines.length >= 2) {
                  const timeMatch = lines[1]?.match(/(\d+):(\d+):(\d+),(\d+)\s*-->\s*(\d+):(\d+):(\d+),(\d+)/);
                  if (timeMatch) {
                    const startSec = parseInt(timeMatch[1]) * 3600 + parseInt(timeMatch[2]) * 60 + parseInt(timeMatch[3]) + parseInt(timeMatch[4]) / 1000;
                    const endSec = parseInt(timeMatch[5]) * 3600 + parseInt(timeMatch[6]) * 60 + parseInt(timeMatch[7]) + parseInt(timeMatch[8]) / 1000;
                    const text = lines.slice(2).join(' ').trim();
                    const words = text.split(/\s+/).map((w, wI, arr) => {
                      const dur = Math.max(0.1, (endSec - startSec) / arr.length);
                      return {
                        word: w,
                        start: +(startSec + wI * dur).toFixed(2),
                        end: +(startSec + (wI + 1) * dur).toFixed(2),
                        score: 0.99
                      };
                    });
                    segments.push({ id: idx++, start: startSec, end: endSec, text, words });
                  }
                }
              }
              if (segments.length > 0) {
                transcriptData = { segments };
              }
            }
            if (transcriptData) {
              await runQuery('UPDATE caption_projects SET transcript_json = ? WHERE id = ?', [
                JSON.stringify(transcriptData),
                p.id
              ]);
              break;
            }
          } catch (e) { }
        }
      }
    }

    res.json({
      ...p,
      file_info: p.file_info ? JSON.parse(p.file_info) : null,
      transcript_json: transcriptData,
      custom_style: p.custom_style ? JSON.parse(p.custom_style) : null,
      video_settings: p.video_settings ? JSON.parse(p.video_settings) : null
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});



// 5. Update caption project (transcript edits, styling, timing)
app.put('/api/caption-studio/projects/:id', async (req, res) => {
  try {
    const { title, transcript_json, caption_template, custom_style, video_settings } = req.body;
    await runQuery(`
      UPDATE caption_projects SET
        title = COALESCE(?, title),
        transcript_json = COALESCE(?, transcript_json),
        caption_template = COALESCE(?, caption_template),
        custom_style = COALESCE(?, custom_style),
        video_settings = COALESCE(?, video_settings),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [
      title || null,
      transcript_json ? (typeof transcript_json === 'string' ? transcript_json : JSON.stringify(transcript_json)) : null,
      caption_template || null,
      custom_style ? (typeof custom_style === 'string' ? custom_style : JSON.stringify(custom_style)) : null,
      video_settings ? (typeof video_settings === 'string' ? video_settings : JSON.stringify(video_settings)) : null,
      req.params.id
    ]);
    res.json({ message: 'Project updated successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});



// 6. Delete caption project
app.delete('/api/caption-studio/projects/:id', async (req, res) => {
  try {
    const p = await getQuery('SELECT * FROM caption_projects WHERE id = ?', [req.params.id]);
    if (p) {
      if (p.video_path) {
        try { fs.unlinkSync(path.join(process.cwd(), p.video_path)); } catch (e) { }
      }
      if (p.audio_path) {
        try { fs.unlinkSync(path.join(process.cwd(), p.audio_path)); } catch (e) { }
      }
      if (p.exported_video) {
        try { fs.unlinkSync(path.join(process.cwd(), p.exported_video)); } catch (e) { }
      }
      await runQuery('DELETE FROM caption_projects WHERE id = ?', [req.params.id]);
    }
    res.json({ message: 'Project deleted' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});



// 7. Duplicate caption project
app.post('/api/caption-studio/projects/:id/duplicate', async (req, res) => {
  try {
    const p = await getQuery('SELECT * FROM caption_projects WHERE id = ?', [req.params.id]);
    if (!p) return res.status(404).json({ error: 'Project not found' });

    const newId = `cap_${Date.now()}`;
    await runQuery(`
      INSERT INTO caption_projects (
        id, title, video_path, audio_path, file_info, language, model, status, progress, transcript_json, caption_template, custom_style, video_settings
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'ready', 100, ?, ?, ?, ?)
    `, [
      newId,
      `${p.title} (Copy)`,
      p.video_path,
      p.audio_path,
      p.file_info,
      p.language,
      p.model,
      p.transcript_json,
      p.caption_template,
      p.custom_style,
      p.video_settings
    ]);

    res.json({ id: newId, message: 'Project duplicated' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});



// 8. Export captioned video
app.post(['/api/caption-studio/projects/:id/export', '/api/caption-studio/:id/export'], async (req, res) => {
  try {
    const options = req.body || {};
    CaptionStudioService.exportVideo(String(req.params.id), options).catch(console.error);
    res.json({ message: 'Export started' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});



// 9. Auto-split long segments into punchy cards
app.post('/api/caption-studio/projects/:id/auto-split', async (req, res) => {
  try {
    const maxWords = parseInt(req.body.maxWords || '6', 10);
    const updated = await CaptionStudioService.autoSplitSegments(req.params.id, maxWords);
    res.json({ message: 'Transcript auto-split successfully', transcript: updated });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});



// 10. Dual batch export (16:9 + 9:16)
app.post('/api/caption-studio/projects/:id/batch-export', async (req, res) => {
  try {
    const resolution = req.body.resolution || '1080p';
    const bgmTrack = req.body.bgm_track;
    const bgmVolume = req.body.bgm_volume;
    const originalVolume = req.body.original_volume;

    // Start 16:9 then 9:16 asynchronously
    (async () => {
      try {
        await CaptionStudioService.exportVideo(req.params.id, {
          aspect_ratio: '16:9',
          resolution,
          bgm_track: bgmTrack,
          bgm_volume: bgmVolume,
          original_volume: originalVolume
        });
        await CaptionStudioService.exportVideo(req.params.id, {
          aspect_ratio: '9:16',
          resolution,
          bgm_track: bgmTrack,
          bgm_volume: bgmVolume,
          original_volume: originalVolume
        });
      } catch (e) {
        console.error('Batch export error:', e);
      }
    })();

    res.json({ message: 'Batch export started for 16:9 Landscape & 9:16 Vertical formats' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});



// 11. List available BGM mood tracks
app.get('/api/audio/bgm-list', (req, res) => {
  const tracks = [
    { id: 'ambient_documentary', name: 'Ambient Documentary', description: 'Calm warm harmonic drone for explainer videos', path: '/audio/bgm/ambient_documentary.wav' },
    { id: 'epic_geopolitics', name: 'Epic Geopolitics', description: 'Deep resonant brass & suspenseful cinematic weight', path: '/audio/bgm/epic_geopolitics.wav' },
    { id: 'mystery_investigation', name: 'Mystery & Investigation', description: 'Suspenseful low-register ambient drone', path: '/audio/bgm/mystery_investigation.wav' },
    { id: 'tech_cyber', name: 'Tech & Cyber', description: 'Futuristic electronic chord sweep for AI & tech topics', path: '/audio/bgm/tech_cyber.wav' }
  ];
  res.json(tracks);
});

// 12. Export sidecar subtitle file (SRT, VTT, ASS, TXT, JSON)
app.get('/api/caption-studio/projects/:id/export-captions/:format', async (req, res) => {
  try {
    const { id, format } = req.params;
    const p = await getQuery('SELECT * FROM caption_projects WHERE id = ?', [id]);
    if (!p || !p.transcript_json) return res.status(404).json({ error: 'Transcript not found' });

    const transcript = JSON.parse(p.transcript_json);
    const segments = transcript.segments || [];

    const formatTimeSrt = (sec: number) => {
      const h = Math.floor(sec / 3600);
      const m = Math.floor((sec % 3600) / 60);
      const s = Math.floor(sec % 60);
      const ms = Math.floor((sec - Math.floor(sec)) * 1000);
      return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')},${ms.toString().padStart(3, '0')}`;
    };

    const formatTimeVtt = (sec: number) => {
      const h = Math.floor(sec / 3600);
      const m = Math.floor((sec % 3600) / 60);
      const s = Math.floor(sec % 60);
      const ms = Math.floor((sec - Math.floor(sec)) * 1000);
      return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}.${ms.toString().padStart(3, '0')}`;
    };

    if (format === 'srt') {
      let content = '';
      segments.forEach((seg: any) => {
        content += `${seg.id}\n${formatTimeSrt(seg.start)} --> ${formatTimeSrt(seg.end)}\n${seg.text}\n\n`;
      });
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${p.title || 'subtitles'}.srt"`);
      return res.send(content);
    } else if (format === 'vtt') {
      let content = 'WEBVTT\n\n';
      segments.forEach((seg: any) => {
        content += `${seg.id}\n${formatTimeVtt(seg.start)} --> ${formatTimeVtt(seg.end)}\n${seg.text}\n\n`;
      });
      res.setHeader('Content-Type', 'text/vtt; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${p.title || 'subtitles'}.vtt"`);
      return res.send(content);
    } else if (format === 'txt') {
      const content = segments.map((s: any) => s.text).join('\n');
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${p.title || 'transcript'}.txt"`);
      return res.send(content);
    } else if (format === 'json') {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${p.title || 'transcript'}.json"`);
      return res.json(transcript);
    } else {
      res.status(400).json({ error: 'Unsupported format. Use srt, vtt, txt, or json' });
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});



// ==================== AI VIRAL CLIPPER API ROUTES ==================== //
// 1. Get all clipper projects
app.get('/api/clipper/projects', async (req, res) => {
  try {
    const projects = await allQuery(`
      SELECT p.*, 
        (SELECT COUNT(*) FROM clipper_clips WHERE project_id = p.id) as clip_count,
        (SELECT COUNT(*) FROM clipper_clips WHERE project_id = p.id AND status = 'ready') as ready_clip_count
      FROM clipper_projects p 
      ORDER BY p.created_at DESC
    `);
    res.json(projects);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Get single clipper project and its clips
app.get('/api/clipper/projects/:id', async (req, res) => {
  try {
    const project = await getQuery<any>('SELECT * FROM clipper_projects WHERE id = ?', [req.params.id]);
    if (!project) return res.status(404).json({ error: 'Clipper project not found' });

    const clips = await allQuery<any>('SELECT * FROM clipper_clips WHERE project_id = ? ORDER BY start_time ASC', [req.params.id]);

    res.json({
      ...project,
      transcript: project.transcript_json ? JSON.parse(project.transcript_json) : null,
      clips: clips.map(c => ({
        ...c,
        custom_style: c.custom_style ? JSON.parse(c.custom_style) : {},
        transcript_segments: c.transcript_segments ? JSON.parse(c.transcript_segments) : [],
        virality_metrics: c.virality_metrics ? JSON.parse(c.virality_metrics) : null,
        platform_metadata: c.platform_metadata ? JSON.parse(c.platform_metadata) : null,
        thumbnail_concepts: c.thumbnail_concepts ? JSON.parse(c.thumbnail_concepts) : null,
        broll_config: c.broll_config ? JSON.parse(c.broll_config) : null,
        retention_optimizations: c.retention_optimizations ? JSON.parse(c.retention_optimizations) : null,
        audio_settings: c.audio_settings ? JSON.parse(c.audio_settings) : null
      }))
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Create clipper project from YouTube URL, local path, or existing clip
app.post('/api/clipper/projects/create', async (req, res) => {
  try {
    const { sourceType, url, localPath, targetDuration, clipCountTarget, language, modelName } = req.body;
    const projectId = 'clip_proj_' + Date.now();

    let title = 'Clipping Project';
    let duration = 0;
    let thumbnailUrl = '';
    let videoPath = '';

    if (sourceType === 'youtube') {
      if (!url) return res.status(400).json({ error: 'YouTube URL is required' });
      const meta = await ViralClipperService.fetchUrlMetadata(url);
      title = meta.title;
      duration = meta.duration;
      thumbnailUrl = meta.thumbnail;
      videoPath = path.join('storage', 'videos', `clipper_${projectId}.mp4`);
    } else {
      if (!localPath) return res.status(400).json({ error: 'Local file path is required' });
      const full = path.isAbsolute(localPath) ? localPath : path.join(process.cwd(), String(localPath).replace(/^\//, ''));
      if (!fs.existsSync(full)) return res.status(404).json({ error: 'Local video file not found' });
      videoPath = path.relative(process.cwd(), full).replace(/\\/g, '/');
      title = path.basename(full).replace(/_/g, ' ').replace(/\.[^/.]+$/, '');
    }

    await runQuery(`
      INSERT INTO clipper_projects (
        id, title, source_type, source_url, video_path, thumbnail_url, duration,
        status, progress, target_duration, clip_count_target
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'downloading', 5, ?, ?)
    `, [
      projectId,
      title,
      sourceType || 'upload',
      url || null,
      videoPath,
      thumbnailUrl || null,
      duration || 0,
      targetDuration || '30-60',
      clipCountTarget || 5
    ]);

    ViralClipperService.processSource(projectId, {
      targetDuration: targetDuration || '30-60',
      clipCountTarget: clipCountTarget || 5,
      language: language || 'auto',
      modelName: modelName || 'tiny'
    }).catch(err => {
      console.error(`Clipper project ${projectId} background error:`, err);
    });

    const project = await getQuery('SELECT * FROM clipper_projects WHERE id = ?', [projectId]);
    res.json({ id: projectId, project });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Upload local long video file for clipping
app.post('/api/clipper/upload', async (req, res) => {
  try {
    const filename = String(req.query.filename || 'uploaded_video.mp4');
    const projectId = 'clip_proj_' + Date.now();
    const cleanFilename = filename.replace(/[^a-zA-Z0-9._-]/g, '_');

    const videoDir = path.join(process.cwd(), 'storage', 'videos');
    if (!fs.existsSync(videoDir)) fs.mkdirSync(videoDir, { recursive: true });

    const targetPath = path.join(videoDir, `clipper_${projectId}_${cleanFilename}`);
    const writeStream = fs.createWriteStream(targetPath);

    req.pipe(writeStream);

    writeStream.on('finish', async () => {
      try {
        const probeInfo = await CaptionStudioService.probeMedia(targetPath);
        const relPath = path.relative(process.cwd(), targetPath).replace(/\\/g, '/');
        const title = path.parse(cleanFilename).name.replace(/_/g, ' ');

        await runQuery(`
          INSERT INTO clipper_projects (
            id, title, source_type, source_url, video_path, duration, width, height, fps,
            status, progress, target_duration, clip_count_target
          ) VALUES (?, ?, 'upload', null, ?, ?, ?, ?, ?, 'ready', 0, '30-60', 5)
        `, [
          projectId,
          title,
          relPath,
          probeInfo.durationSeconds,
          probeInfo.width,
          probeInfo.height,
          probeInfo.fps
        ]);

        // Trigger processing immediately with accelerated CTranslate2
        ViralClipperService.processSource(projectId, {
          targetDuration: '30-60',
          clipCountTarget: 5,
          language: 'auto',
          modelName: 'tiny'
        }).catch(console.error);

        const project = await getQuery('SELECT * FROM clipper_projects WHERE id = ?', [projectId]);
        res.json({ id: projectId, project });
      } catch (err: any) {
        res.status(500).json({ error: err.message });
      }
    });

    writeStream.on('error', (err) => {
      res.status(500).json({ error: err.message });
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Reprocess / detect viral clips with new parameters
app.post('/api/clipper/projects/:id/reprocess', async (req, res) => {
  try {
    const { targetDuration, clipCountTarget, language } = req.body;
    const projectId = String(req.params.id);

    ViralClipperService.processSource(projectId, {
      targetDuration,
      clipCountTarget,
      language
    }).catch(console.error);

    res.json({ success: true, message: 'Reprocessing started' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 5b. Pause / Cancel clipper pipeline
app.post('/api/clipper/projects/:id/cancel', async (req, res) => {
  try {
    const projectId = String(req.params.id);
    await ViralClipperService.cancelProject(projectId);
    res.json({ success: true, message: 'Pipeline paused and cancelled successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 6. Update individual clip parameters
app.put('/api/clipper/clips/:clipId', async (req, res) => {
  try {
    const clipId = String(req.params.clipId);
    const clip = await getQuery<any>('SELECT * FROM clipper_clips WHERE id = ?', [clipId]);
    if (!clip) return res.status(404).json({ error: 'Clip not found' });

    const {
      title,
      hook,
      summary,
      start_time,
      end_time,
      category,
      aspect_ratio,
      reframing_mode,
      caption_template,
      caption_language,
      custom_style,
      transcript_segments,
      virality_metrics,
      platform_metadata,
      thumbnail_concepts,
      broll_config,
      retention_optimizations,
      audio_settings
    } = req.body;

    let currentCustomStyle: any = {};
    try {
      currentCustomStyle = clip.custom_style ? (typeof clip.custom_style === 'string' ? JSON.parse(clip.custom_style) : clip.custom_style) : {};
    } catch {
      currentCustomStyle = {};
    }
    const mergedCustomStyle = custom_style !== undefined
      ? (typeof custom_style === 'object' && custom_style !== null ? { ...currentCustomStyle, ...custom_style } : custom_style)
      : null;

    const start = start_time !== undefined ? parseFloat(start_time) : clip.start_time;
    const end = end_time !== undefined ? parseFloat(end_time) : clip.end_time;
    const duration = Math.max(1, Math.round(end - start));

    await runQuery(`
      UPDATE clipper_clips SET
        title = COALESCE(?, title),
        hook = COALESCE(?, hook),
        summary = COALESCE(?, summary),
        start_time = ?,
        end_time = ?,
        duration = ?,
        category = COALESCE(?, category),
        aspect_ratio = COALESCE(?, aspect_ratio),
        reframing_mode = COALESCE(?, reframing_mode),
        caption_template = COALESCE(?, caption_template),
        caption_language = COALESCE(?, caption_language),
        custom_style = COALESCE(?, custom_style),
        transcript_segments = COALESCE(?, transcript_segments),
        virality_metrics = COALESCE(?, virality_metrics),
        platform_metadata = COALESCE(?, platform_metadata),
        thumbnail_concepts = COALESCE(?, thumbnail_concepts),
        broll_config = COALESCE(?, broll_config),
        retention_optimizations = COALESCE(?, retention_optimizations),
        audio_settings = COALESCE(?, audio_settings),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [
      title !== undefined ? title : null,
      hook !== undefined ? hook : null,
      summary !== undefined ? summary : null,
      start,
      end,
      duration,
      category !== undefined ? category : null,
      aspect_ratio !== undefined ? aspect_ratio : null,
      reframing_mode !== undefined ? reframing_mode : null,
      caption_template !== undefined ? caption_template : null,
      caption_language !== undefined ? caption_language : null,
      mergedCustomStyle ? JSON.stringify(mergedCustomStyle) : null,
      transcript_segments ? JSON.stringify(transcript_segments) : null,
      virality_metrics ? JSON.stringify(virality_metrics) : null,
      platform_metadata ? JSON.stringify(platform_metadata) : null,
      thumbnail_concepts ? JSON.stringify(thumbnail_concepts) : null,
      broll_config ? JSON.stringify(broll_config) : null,
      retention_optimizations ? JSON.stringify(retention_optimizations) : null,
      audio_settings ? JSON.stringify(audio_settings) : null,
      clipId
    ]);

    const updated = await getQuery<any>('SELECT * FROM clipper_clips WHERE id = ?', [clipId]);
    res.json({
      clip: {
        ...updated,
        custom_style: updated.custom_style ? JSON.parse(updated.custom_style) : {},
        transcript_segments: updated.transcript_segments ? JSON.parse(updated.transcript_segments) : [],
        virality_metrics: updated.virality_metrics ? JSON.parse(updated.virality_metrics) : null,
        platform_metadata: updated.platform_metadata ? JSON.parse(updated.platform_metadata) : null,
        thumbnail_concepts: updated.thumbnail_concepts ? JSON.parse(updated.thumbnail_concepts) : null,
        broll_config: updated.broll_config ? JSON.parse(updated.broll_config) : null,
        retention_optimizations: updated.retention_optimizations ? JSON.parse(updated.retention_optimizations) : null,
        audio_settings: updated.audio_settings ? JSON.parse(updated.audio_settings) : null
      }
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 6b. Explicitly switch language or translate clip captions (e.g. Hindi <-> English)
app.post('/api/clipper/clips/:clipId/set-language', async (req, res) => {
  try {
    const clipId = String(req.params.clipId);
    const { language } = req.body;
    if (!language) return res.status(400).json({ error: 'language is required' });

    const updatedClip = await ViralClipperService.setClipLanguage(clipId, language);
    res.json({ success: true, clip: updatedClip });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 6c. Switch entire project's clips to target language (e.g. English)
app.post('/api/clipper/projects/:id/set-language', async (req, res) => {
  try {
    const projectId = String(req.params.id);
    const { language } = req.body;
    if (!language) return res.status(400).json({ error: 'language is required' });

    const clips = await allQuery<any>('SELECT id FROM clipper_clips WHERE project_id = ?', [projectId]);
    const updatedClips = [];
    for (const c of clips) {
      try {
        const u = await ViralClipperService.setClipLanguage(c.id, language);
        updatedClips.push(u);
      } catch (e) {
        console.warn(`Error setting language for clip ${c.id}:`, e);
      }
    }
    res.json({ success: true, count: updatedClips.length, clips: updatedClips });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 6d. Re-align and transcribe clip with exact Whisper word timestamps
app.post('/api/clipper/clips/:clipId/align-whisper', async (req, res) => {
  try {
    const clipId = String(req.params.clipId);
    const updatedClip = await ViralClipperService.alignClipWithWhisper(clipId);
    res.json({ success: true, clip: updatedClip });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 7. Render single clip
app.post('/api/clipper/clips/:clipId/render', async (req, res) => {
  try {
    const clipId = String(req.params.clipId);
    const outputRel = await ViralClipperService.renderClip(clipId);
    res.json({ success: true, videoUrl: `/${outputRel}`, exportedVideo: outputRel });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 8. Batch render all clips in a project
app.post('/api/clipper/projects/:id/batch-render', async (req, res) => {
  try {
    const projectId = String(req.params.id);
    const results = await ViralClipperService.batchRenderProject(projectId);
    res.json({ success: true, results: results.map(r => `/${r}`) });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 9. Export all rendered clips as ZIP
app.get('/api/clipper/projects/:id/export-zip', async (req, res) => {
  try {
    const projectId = String(req.params.id);
    const zipPath = await ViralClipperService.createProjectZip(projectId);
    res.download(zipPath, `clipper_${projectId}_reels.zip`);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 9b. Romanize Hindi / Devanagari to Roman Hinglish
app.post('/api/clipper/clips/:clipId/romanize-hinglish', async (req, res) => {
  try {
    const clipId = String(req.params.clipId);
    const result = await ViralClipperService.romanizeClip(clipId);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 9c. Inject Trending Viral Emojis into Subtitles
app.post('/api/clipper/clips/:clipId/inject-emojis', async (req, res) => {
  try {
    const clipId = String(req.params.clipId);
    const result = await ViralClipperService.injectEmojis(clipId);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 10. Open clip in Caption Studio bridge
app.post('/api/clipper/clips/:clipId/open-in-caption-studio', async (req, res) => {
  try {
    const clipId = String(req.params.clipId);
    const clip = await getQuery<any>('SELECT * FROM clipper_clips WHERE id = ?', [clipId]);
    if (!clip) return res.status(404).json({ error: 'Clip not found' });

    const project = await getQuery<any>('SELECT * FROM clipper_projects WHERE id = ?', [clip.project_id]);
    if (!project) return res.status(404).json({ error: 'Project not found' });

    const capProjId = 'clip_cap_' + Date.now();
    const sourceVideo = clip.exported_video || project.video_path;
    const fullPath = path.isAbsolute(sourceVideo) ? sourceVideo : path.join(process.cwd(), sourceVideo);
    const probe = await CaptionStudioService.probeMedia(fullPath);

    const segments = clip.transcript_segments ? JSON.parse(clip.transcript_segments) : [];

    await runQuery(`
      INSERT INTO caption_projects (
        id, title, video_path, audio_path, file_info, transcript_json, language, model,
        status, progress, caption_template, custom_style, video_settings
      ) VALUES (?, ?, ?, ?, ?, ?, 'auto', 'base', 'ready', 100, ?, ?, ?)
    `, [
      capProjId,
      clip.title,
      sourceVideo,
      project.audio_path,
      JSON.stringify(probe),
      JSON.stringify({ segments }),
      clip.caption_template || 'word-pop',
      clip.custom_style || JSON.stringify({
        fontFamily: 'Inter',
        fontSize: 68,
        fontWeight: '800',
        color: '#FFFFFF',
        highlightColor: '#FFD700',
        outlineWidth: 5,
        outlineColor: '#000000',
        alignment: 'center',
        verticalOffset: 480
      }),
      JSON.stringify({
        aspect_ratio: '9:16',
        resolution: '1080p',
        trim_start: clip.start_time,
        trim_end: clip.end_time,
        original_volume: 1.0,
        bgm_volume: 0.15
      })
    ]);

    const created = await getQuery<any>('SELECT * FROM caption_projects WHERE id = ?', [capProjId]);
    res.json({
      captionProject: {
        ...created,
        file_info: probe,
        transcript_json: { segments },
        custom_style: JSON.parse(created.custom_style),
        video_settings: JSON.parse(created.video_settings)
      }
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 10c. Open clip in AI Reel Studio bridge (with word-level transcript & auto-timeline)
app.post('/api/clipper/clips/:clipId/open-in-reel-studio', async (req, res) => {
  try {
    const clipId = String(req.params.clipId);
    const clip = await getQuery<any>('SELECT * FROM clipper_clips WHERE id = ?', [clipId]);
    if (!clip) return res.status(404).json({ error: 'Clip not found' });

    const project = await getQuery<any>('SELECT * FROM clipper_projects WHERE id = ?', [clip.project_id]);
    const sourceVideo = clip.exported_video || project?.video_path || '';
    const fullPath = path.isAbsolute(sourceVideo) ? sourceVideo : path.join(process.cwd(), sourceVideo);

    let duration = clip.duration || (clip.end_time - clip.start_time) || 30;
    try {
      if (fs.existsSync(fullPath)) {
        const probe = await CaptionStudioService.probeMedia(fullPath);
        if (probe?.durationSeconds) duration = probe.durationSeconds;
      }
    } catch (e) {}

    const rawSegments = clip.transcript_segments ? JSON.parse(clip.transcript_segments) : [];

    // Convert segments into captionsTrack with relative timestamps
    const clipStart = clip.start_time || 0;
    const captionsTrack: any[] = [];
    rawSegments.forEach((seg: any, idx: number) => {
      const segStart = Math.max(0, +(seg.start - (clip.exported_video ? clipStart : 0)).toFixed(2));
      const segEnd = Math.max(segStart + 0.5, +(seg.end - (clip.exported_video ? clipStart : 0)).toFixed(2));
      const words = (seg.words || []).map((w: any, wIdx: number) => ({
        word: w.word,
        start: Math.max(0, +(w.start - (clip.exported_video ? clipStart : 0)).toFixed(2)),
        end: Math.max(0, +(w.end - (clip.exported_video ? clipStart : 0)).toFixed(2)),
        isKeyword: wIdx === 1 || w.word.length >= 7
      }));
      captionsTrack.push({
        id: `cap_seg_${idx + 1}`,
        start: segStart,
        end: segEnd,
        text: seg.text,
        words
      });
    });

    // Pick a punchy climax word for behind-head text
    const sampleWords = (clip.title || 'THE UNREAL MOMENT').replace(/[^\w\s]/g, '').split(/\s+/).filter(Boolean);
    const behindHeadWord = sampleWords.length > 1 ? sampleWords[1].toUpperCase() : (sampleWords[0] || 'MIND BLOWN').toUpperCase();

    const reelProjId = `reel_clip_${clip.id}`;
    const initialTimeline: any = {
      videoTrack: {
        src: '/' + sourceVideo.replace(/\\/g, '/'),
        trimStart: 0,
        trimEnd: duration,
        volume: 1.0
      },
      behindHead: {
        enabled: true,
        text: behindHeadWord,
        startTime: 1.0,
        endTime: 4.5,
        font: 'Montserrat',
        fontSize: 100,
        fontWeight: '900',
        color: '#FFFFFF',
        glowColor: '#FFD700',
        shadow: true,
        depth: 18,
        posX: 50,
        posY: 38,
        scale: 1.0,
        rotation: 0,
        opacity: 0.95,
        maskMode: 'ai',
        feather: 15
      },
      captionsTrack,
      captionStyle: {
        preset: 'hormozi-bold',
        fontFamily: 'Montserrat',
        fontSize: 64,
        fontWeight: '900',
        color: '#FFFFFF',
        highlightColor: '#FFD700',
        position: 'lower-third',
        verticalOffset: 450,
        animation: 'word-pop',
        strokeWidth: 4,
        strokeColor: '#000000',
        bgBox: false
      },
      glassCardsTrack: [],
      cameraTrack: [
        { id: 'cam_1', type: 'punch-zoom', startTime: 1.5, duration: 2.5, scale: 1.15, anchorX: 50, anchorY: 38, easing: 'ease-out' }
      ],
      shakeTrack: [],
      sfxTrack: [
        { id: 'sfx_1', sfxId: 'bass-impact', name: 'Bass Impact', src: '/audio/sfx/bass-impact.wav', startTime: 1.5, volume: 0.5 }
      ],
      bgmTrack: {
        trackId: 'tech_cyber',
        src: '/audio/bgm/tech_cyber.wav',
        volume: 0.22,
        duckingEnabled: true,
        duckingDb: -14,
        fadeIn: 1.0,
        fadeOut: 1.5
      },
      overlaysTrack: [],
      keyframes: []
    };

    const existing = await getQuery<any>('SELECT id FROM reel_projects WHERE id = ?', [reelProjId]);
    if (!existing) {
      await runQuery(`
        INSERT INTO reel_projects (
          id, title, video_path, audio_path, file_info, aspect_ratio, duration, preset,
          status, progress, transcript_json, timeline_data, mask_mode, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      `, [
        reelProjId,
        clip.title,
        sourceVideo,
        project?.audio_path || '',
        null,
        '9:16',
        duration,
        'hormozi-bold',
        'editing',
        100,
        JSON.stringify({ segments: rawSegments }),
        JSON.stringify(initialTimeline),
        'ai'
      ]);
    } else {
      await runQuery(`
        UPDATE reel_projects SET
          title = ?,
          video_path = ?,
          duration = ?,
          timeline_data = ?,
          transcript_json = ?,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `, [clip.title, sourceVideo, duration, JSON.stringify(initialTimeline), JSON.stringify({ segments: rawSegments }), reelProjId]);
    }

    const created = await ReelStudioEngine.getProject(reelProjId);
    res.json({ success: true, project: created });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 10b. Open clip or project video directly in Concat Video Editor desktop app
app.post('/api/editor/open-concat', async (req, res) => {
  try {
    const { videoPath, clipId, projectId } = req.body;
    let targetFile = videoPath;

    if (!targetFile && clipId) {
      const clip = await getQuery<any>('SELECT exported_video FROM clipper_clips WHERE id = ?', [clipId]);
      if (clip?.exported_video) targetFile = clip.exported_video;
    }

    if (!targetFile && projectId) {
      const proj = await getQuery<any>('SELECT video_output FROM projects WHERE id = ?', [projectId]);
      if (proj?.video_output) targetFile = proj.video_output;
    }

    if (!targetFile) {
      return res.status(400).json({ error: 'No video file specified or clip is not rendered yet' });
    }

    const cleanPath = targetFile.replace(/^\//, '');
    const absPath = path.isAbsolute(cleanPath) ? cleanPath : path.join(process.cwd(), cleanPath);

    if (!fs.existsSync(absPath)) {
      return res.status(404).json({ error: `Video file not found at ${absPath}. Please render the clip first!` });
    }

    // Check Concat executable locations
    const localAppData = process.env.LOCALAPPDATA || path.join(process.env.USERPROFILE || '', 'AppData', 'Local');
    const concatInstalled = path.join(localAppData, 'Programs', 'Concat', 'concat.exe');
    const concatRepoCmd = path.join('E:', 'concat caput', 'Concat', 'launch-concat.cmd');

    let execPath = '';
    let args: string[] = [];

    if (fs.existsSync(concatInstalled)) {
      execPath = concatInstalled;
      args = [absPath];
    } else if (fs.existsSync(concatRepoCmd)) {
      execPath = 'cmd.exe';
      args = ['/c', concatRepoCmd, absPath];
    } else {
      return res.status(404).json({ error: 'Concat Video Editor executable not found on this system.' });
    }

    const child = spawn(execPath, args, {
      detached: true,
      stdio: 'ignore'
    });
    child.unref();

    res.json({
      success: true,
      message: `Opened "${path.basename(absPath)}" in Concat Video Editor successfully!`,
      filePath: absPath
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 11. Delete clipper project
app.delete('/api/clipper/projects/:id', async (req, res) => {
  try {
    const projectId = String(req.params.id);
    await runQuery('DELETE FROM clipper_clips WHERE project_id = ?', [projectId]);
    await runQuery('DELETE FROM clipper_projects WHERE id = ?', [projectId]);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// VIDEO QUALITY & CINEMATIC ENHANCEMENT API
// ==========================================

// 1. Analyze Image Quality (Resolution, compression, blur detection)
app.post('/api/enhancement/image-analyze', async (req, res) => {
  try {
    const { imagePath } = req.body;
    if (!imagePath) return res.status(400).json({ error: 'imagePath is required' });
    const fullPath = path.isAbsolute(imagePath) ? imagePath : path.join(process.cwd(), imagePath.replace(/^\//, ''));
    if (!fs.existsSync(fullPath)) return res.status(404).json({ error: 'Image file not found' });
    const metrics = await VideoEnhancerService.analyzeImageQuality(fullPath);
    res.json({ success: true, metrics });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Enhance Image (2x / 4x Super Resolution + Restoration)
app.post('/api/enhancement/image-enhance', async (req, res) => {
  try {
    const { imagePath, scale = 2, denoise = true, sharpen = true } = req.body;
    if (!imagePath) return res.status(400).json({ error: 'imagePath is required' });
    const fullPath = path.isAbsolute(imagePath) ? imagePath : path.join(process.cwd(), imagePath.replace(/^\//, ''));
    if (!fs.existsSync(fullPath)) return res.status(404).json({ error: 'Image file not found' });
    const result = await VideoEnhancerService.enhanceImage(fullPath, { scale, denoise, sharpen });
    res.json({ success: true, result });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Frame Interpolation (24 / 30 / 60 FPS motion-compensated)
app.post('/api/enhancement/video-interpolate', async (req, res) => {
  try {
    const { videoPath, targetFps = 60 } = req.body;
    if (!videoPath) return res.status(400).json({ error: 'videoPath is required' });
    const fullPath = path.isAbsolute(videoPath) ? videoPath : path.join(process.cwd(), videoPath.replace(/^\//, ''));
    if (!fs.existsSync(fullPath)) return res.status(404).json({ error: 'Video file not found' });
    
    const parsed = path.parse(fullPath);
    const outputPath = path.join(parsed.dir, `${parsed.name}_${targetFps}fps${parsed.ext}`);
    await VideoEnhancerService.interpolateVideo(fullPath, outputPath, targetFps);
    const webPath = outputPath.replace(process.cwd(), '').replace(/\\/g, '/');
    res.json({ success: true, outputPath: webPath, fps: targetFps });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Get Project QC Report
app.get('/api/projects/:id/qc-report', async (req, res) => {
  try {
    const projectId = String(req.params.id);
    const project = await getQuery<any>('SELECT qc_report, video_output, resolution, aspect_ratio FROM projects WHERE id = ?', [projectId]);
    if (!project) return res.status(404).json({ error: 'Project not found' });
    
    if (project.qc_report) {
      return res.json({ success: true, report: JSON.parse(project.qc_report) });
    }

    // Generate fresh QC report if video exists
    if (project.video_output && fs.existsSync(path.join(process.cwd(), project.video_output))) {
      const w = project.aspect_ratio === '9:16' ? 1080 : 1920;
      const h = project.aspect_ratio === '9:16' ? 1920 : 1080;
      const qc = await VideoEnhancerService.runQualityControl(
        path.join(process.cwd(), project.video_output),
        {
          targetResolution: `${w}x${h}`,
          targetFps: 30,
          renderDurationSec: 120
        }
      );
      await runQuery('UPDATE projects SET qc_report = ? WHERE id = ?', [JSON.stringify(qc), projectId]);
      return res.json({ success: true, report: qc });
    }

    res.json({ success: false, message: 'Video not rendered yet or QC not available' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Apply Enhancement Settings to Project
app.post('/api/projects/:id/apply-enhancements', async (req, res) => {
  try {
    const projectId = String(req.params.id);
    const { enhancementSettings, colorProfile, renderPreset } = req.body;
    
    await runQuery(
      `UPDATE projects SET 
        enhancement_settings = COALESCE(?, enhancement_settings),
        color_profile = COALESCE(?, color_profile),
        render_preset = COALESCE(?, render_preset)
      WHERE id = ?`,
      [
        enhancementSettings ? JSON.stringify(enhancementSettings) : null,
        colorProfile || null,
        renderPreset || null,
        projectId
      ]
    );

    res.json({ success: true, message: 'Enhancement settings saved successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// =========================================================================
// COPYRIGHT & ASSET LICENSING MANAGEMENT SYSTEM ENDPOINTS
// =========================================================================

// 1. Get YouTube Copyright & Licensing Report for a Project
app.get('/api/projects/:id/copyright-report', async (req, res) => {
  try {
    const projectId = String(req.params.id);
    const proj = await getQuery<any>('SELECT copyright_report FROM projects WHERE id = ?', [projectId]);
    if (!proj) return res.status(404).json({ error: 'Project not found' });

    let report = proj.copyright_report ? JSON.parse(proj.copyright_report) : null;
    if (!report) {
      report = await CopyrightLicenseManager.generateYouTubeCopyrightReport(projectId);
    }

    const mdPath = path.join(process.cwd(), 'output', `${projectId}_copyright_report.md`);
    const markdown = fs.existsSync(mdPath) ? fs.readFileSync(mdPath, 'utf-8') : '';

    res.json({ success: true, report, markdown });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Trigger fresh Copyright & Licensing Audit for a Project
app.post('/api/projects/:id/copyright-check', async (req, res) => {
  try {
    const projectId = String(req.params.id);
    const report = await CopyrightLicenseManager.generateYouTubeCopyrightReport(projectId);
    const mdPath = path.join(process.cwd(), 'output', `${projectId}_copyright_report.md`);
    const markdown = fs.existsSync(mdPath) ? fs.readFileSync(mdPath, 'utf-8') : '';

    res.json({ success: true, report, markdown, message: 'Copyright audit completed successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Query Persistent Asset Registry
app.get('/api/assets/registry', async (req, res) => {
  try {
    const { projectId, assetType, sourcePlatform, verifiedStatus } = req.query;
    let sql = 'SELECT * FROM asset_registry WHERE 1=1';
    const params: any[] = [];

    if (projectId) {
      sql += ' AND project_id = ?';
      params.push(String(projectId));
    }
    if (assetType) {
      sql += ' AND asset_type = ?';
      params.push(String(assetType));
    }
    if (sourcePlatform) {
      sql += ' AND source_platform = ?';
      params.push(String(sourcePlatform));
    }
    if (verifiedStatus) {
      sql += ' AND verified_status = ?';
      params.push(String(verifiedStatus));
    }

    sql += ' ORDER BY created_at DESC LIMIT 200';
    const rows = await allQuery(sql, params);
    res.json({ success: true, assets: rows });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Manually Register or Update Asset Licensing Metadata
app.post('/api/assets/register', async (req, res) => {
  try {
    const {
      assetId,
      projectId,
      assetType,
      sourcePlatform,
      originalUrl,
      downloadUrl,
      creatorName,
      creatorProfileUrl,
      licenseType,
      licenseUrl,
      commercialUse,
      attributionRequired,
      attributionText,
      usageRestrictions,
      verifiedStatus,
      rightsFlags
    } = req.body;

    if (!assetId || !assetType || !sourcePlatform) {
      return res.status(400).json({ error: 'assetId, assetType, and sourcePlatform are required fields.' });
    }

    const record = await CopyrightLicenseManager.registerAsset({
      assetId,
      projectId,
      assetType,
      sourcePlatform,
      originalUrl,
      downloadUrl,
      creatorName,
      creatorProfileUrl,
      licenseType,
      licenseUrl,
      commercialUse: commercialUse !== undefined ? !!commercialUse : true,
      attributionRequired: attributionRequired !== undefined ? !!attributionRequired : false,
      attributionText,
      usageRestrictions,
      verifiedStatus,
      rightsFlags
    });

    res.json({ success: true, asset: record });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// =========================================================================
// AUDIO COPYRIGHT POLICE — INSPECTION & ENFORCEMENT ENDPOINTS
// =========================================================================

// 1. Get Centralized Audio Asset Registry with Filters
app.get('/api/audio-police/registry', async (req, res) => {
  try {
    const { projectId, audioType, sourcePlatform, riskScore } = req.query;
    let sql = 'SELECT * FROM audio_asset_registry WHERE 1=1';
    const params: any[] = [];

    if (projectId) {
      sql += ' AND (project_id = ? OR project_id IS NULL)';
      params.push(String(projectId));
    }
    if (audioType) {
      sql += ' AND audio_type = ?';
      params.push(String(audioType));
    }
    if (sourcePlatform) {
      sql += ' AND source_platform = ?';
      params.push(String(sourcePlatform));
    }
    if (riskScore) {
      sql += ' AND risk_score = ?';
      params.push(String(riskScore));
    }

    sql += ' ORDER BY created_at DESC LIMIT 300';
    const assets = await allQuery(sql, params);

    // Compute summary stats
    const total = assets.length;
    const verified = assets.filter(a => a.verified_license === 1).length;
    const aiGenerated = assets.filter(a => a.audio_type === 'ai_generated' || a.source_platform === 'ai_synthesis' || a.source_platform === 'kokoro_tts').length;
    const unverified = assets.filter(a => a.verified_license === 0).length;
    const highRisk = assets.filter(a => a.risk_score === 'HIGH').length;
    const blocked = assets.filter(a => a.risk_score === 'BLOCKED').length;

    res.json({
      success: true,
      stats: { total, verified, aiGenerated, unverified, highRisk, blocked },
      assets
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Run / Get Audio Copyright Police Pre-Export Gate Report for a Project
app.get('/api/audio-police/projects/:id/report', async (req, res) => {
  try {
    const projectId = String(req.params.id);
    const report = await AudioPoliceService.runProjectPreExportGate(projectId);
    const mdPath = path.join(process.cwd(), 'output', `${projectId}_audio_police_report.md`);
    const markdown = fs.existsSync(mdPath) ? fs.readFileSync(mdPath, 'utf-8') : '';

    res.json({ success: true, report, markdown });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Trigger Live Pre-Export Gate Check
app.post('/api/audio-police/projects/:id/gate-check', async (req, res) => {
  try {
    const projectId = String(req.params.id);
    const report = await AudioPoliceService.runProjectPreExportGate(projectId);
    res.json({ success: true, report, message: 'Audio Copyright Police scan completed.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Smart Audio Replacement (Replaces High-Risk/Blocked track with pristine safe AI music)
app.post('/api/audio-police/replace', async (req, res) => {
  try {
    const { projectId, offendingAssetId, preferredMood } = req.body;
    if (!projectId || !offendingAssetId) {
      return res.status(400).json({ error: 'projectId and offendingAssetId are required.' });
    }

    const result = await AudioPoliceService.smartReplaceAudio(projectId, offendingAssetId, preferredMood);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Documented Manual Review Override (for creators with direct sync licenses)
app.post('/api/audio-police/override', async (req, res) => {
  try {
    const { assetId, projectId, reason } = req.body;
    if (!assetId || !projectId || !reason) {
      return res.status(400).json({ error: 'assetId, projectId, and reason are required.' });
    }

    await AudioPoliceService.applyManualOverride(assetId, projectId, reason);
    res.json({ success: true, message: 'Manual override logged with audit reason.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 6. Generate Original AI Music On Demand
app.post('/api/audio-police/generate-ai-music', async (req, res) => {
  try {
    const { mood, durationSec, projectId } = req.body;
    const moodKey = mood || 'cinematic_documentary';
    const dur = durationSec || 30;
    const filename = `ai_synth_${moodKey}_${Date.now()}.wav`;
    const relPath = path.join('public', 'audio', 'bgm', filename);
    const absPath = path.join(process.cwd(), relPath);

    const script = path.join(process.cwd(), 'scripts', 'generate_ai_audio.py');
    await new Promise<void>((resolve, reject) => {
      const p = spawn('python', [script, 'music', moodKey, absPath, '--duration', String(dur)]);
      p.on('close', (code: number | null) => {
        if (code === 0 && fs.existsSync(absPath)) resolve();
        else reject(new Error(`AI generation exited with code ${code}`));
      });
      p.on('error', reject);
    });

    const record = await AudioPoliceService.registerAudio({
      assetId: `ai_music_${Date.now()}`,
      projectId: projectId || null,
      audioType: 'ai_generated',
      filePath: relPath,
      sourcePlatform: 'ai_synthesis',
      creatorArtist: 'Content-Creation-Hub AI Synthesis Engine',
      audioTitle: `AI Generated: ${moodKey.replace(/_/g, ' ').toUpperCase()}`,
      licenseType: 'Studio Original Royalty-Free / Creative Commons CC0 1.0',
      licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
      commercialUseAllowed: true,
      attributionRequired: false,
      modificationAllowed: true,
      verifiedLicense: true
    });

    res.json({ success: true, asset: record, fileUrl: `/audio/bgm/${filename}` });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 7. PAPER STYLE ANIMATION STUDIO ROUTES
// ==========================================
import { PaperStudioService, paperRenderJobs } from './paperStudio';

app.all('/api/paper-studio/ideas', async (req, res) => {
  try {
    const query = req.body?.query || req.query?.query;
    const ideas = PaperStudioService.generate10FreshIdeas(typeof query === 'string' ? query : undefined);
    res.json({ success: true, count: ideas.length, ideas });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/paper-studio/plan', async (req, res) => {
  try {
    const { idea, duration, aspectRatio } = req.body;
    if (!idea) return res.status(400).json({ error: 'idea object is required' });
    const plan = PaperStudioService.generateProductionPlan(
      idea,
      parseInt(String(duration || 30), 10),
      aspectRatio || '9:16'
    );
    res.json({ success: true, plan });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/paper-studio/render', async (req, res) => {
  try {
    const { plan, voice, musicTrack, sfxEnabled } = req.body;
    if (!plan) return res.status(400).json({ error: 'plan object is required' });
    const job = await PaperStudioService.renderPaperExplainerVideo(plan, {
      voice,
      musicTrack,
      sfxEnabled
    });
    res.json({ success: true, job });
  } catch (err: any) {
    console.error('[PaperStudio] Render trigger error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/paper-studio/render-status/:jobId', (req, res) => {
  const { jobId } = req.params;
  const job = paperRenderJobs.get(jobId);
  if (!job) {
    return res.status(404).json({ error: 'Job not found' });
  }
  res.json({ success: true, job });
});

// ======================== STREAM CHAT VIRAL CLIPPER ROUTES ======================== //

// 1. Get Streamer Radar Presets (Top 10 Indian & Foreign Creators with Live Status)
app.get('/api/stream-clipper/presets', async (req, res) => {
  try {
    const refresh = req.query.refresh === 'true' || req.query.refresh === '1';
    const presets = await StreamClipFinderService.getRadarStreamers(refresh);
    res.json({ success: true, presets });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Analyze Stream Chat (YouTube / Twitch / Demo)
app.post('/api/stream-clipper/analyze', async (req, res) => {
  try {
    const { url, region = 'all', top = 5, before = 20, after = 10, gap = 90, multiplier = 3.0, isDemo, streamerName } = req.body;
    const result = await StreamClipFinderService.analyzeChat({
      url,
      region,
      top: Number(top) || 5,
      before: Number(before) || 20,
      after: Number(after) || 10,
      gap: Number(gap) || 90,
      multiplier: Number(multiplier) || 3.0,
      isDemo: Boolean(isDemo),
      streamerName
    });
    res.json(result);
  } catch (err: any) {
    console.error('[StreamClipper] Analysis error, activating graceful fallback:', err);
    try {
      const fallbackResult = await StreamClipFinderService.analyzeChat({
        url: req.body?.url,
        region: req.body?.region || 'all',
        top: Number(req.body?.top) || 5,
        isDemo: true,
        streamerName: req.body?.streamerName || 'Streamer'
      });
      (fallbackResult as any).fallback = true;
      (fallbackResult as any).fallbackReason = err.message;
      return res.json(fallbackResult);
    } catch (fallbackErr) {
      res.status(500).json({ error: err.message });
    }
  }
});

// 3. Render a single clip segment as 9:16 vertical video
app.post('/api/stream-clipper/render-clip', async (req, res) => {
  try {
    const { url, moment, streamerName, cropMode, blurIntensity, camPosition, customCamRect, captionStyle, isDemo, hideTitle, hideSubtitles } = req.body;
    if (!moment) return res.status(400).json({ error: 'moment object is required' });

    const result = await StreamClipFinderService.renderClip({
      url: url || '',
      moment,
      streamerName: streamerName || 'Creator',
      cropMode: cropMode || 'split_speed_60_40',
      blurIntensity: blurIntensity || 'medium',
      camPosition: camPosition || 'auto_detect',
      customCamRect,
      captionStyle: captionStyle || 'speed_center',
      isDemo: Boolean(isDemo),
      hideTitle: Boolean(hideTitle),
      hideSubtitles: Boolean(hideSubtitles)
    } as any);
    res.json(result);
  } catch (err: any) {
    console.error('[StreamClipper] Render clip error:', err);
    res.status(500).json({ error: err.message });
  }
});

// 4. Render all moments in batch
app.post('/api/stream-clipper/render-all', async (req, res) => {
  try {
    const { url, moments, streamerName, cropMode, blurIntensity, camPosition, captionStyle } = req.body;
    if (!moments || !Array.isArray(moments)) return res.status(400).json({ error: 'moments array is required' });

    const renderedClips = [];
    for (const moment of moments) {
      try {
        const result = await StreamClipFinderService.renderClip({
          url: url || '',
          moment,
          streamerName: streamerName || 'Creator',
          cropMode: moment.customCropMode || cropMode || 'split_speed_60_40',
          blurIntensity: moment.customBlurIntensity || blurIntensity || 'medium',
          camPosition: moment.customCamPosition || camPosition || 'auto_detect',
          captionStyle: moment.customCaptionStyle || captionStyle || 'speed_center'
        });
        renderedClips.push({ ...result, momentRank: moment.rank });
      } catch (clipErr: any) {
        console.warn(`[StreamClipper] Moment #${moment.rank} failed, continuing batch:`, clipErr.message);
        renderedClips.push({
          success: false,
          error: clipErr.message,
          momentRank: moment.rank
        });
      }
    }
    res.json({ success: true, clips: renderedClips });
  } catch (err: any) {
    console.error('[StreamClipper] Render all error:', err);
    res.status(500).json({ error: err.message });
  }
});

// 5. Multi-Streamer Batch Auto-Clip
app.post('/api/stream-clipper/batch-clip', async (req, res) => {
  try {
    const { streamers, topPerStreamer = 3, cropMode = 'blur_pad', isDemo } = req.body;
    if (!streamers || !Array.isArray(streamers) || streamers.length === 0) {
      return res.status(400).json({ error: 'streamers array is required' });
    }

    const batchResults = await StreamClipFinderService.batchClipStreamers({
      streamers,
      topPerStreamer: Number(topPerStreamer) || 3,
      cropMode,
      isDemo: Boolean(isDemo)
    });
    res.json({ success: true, count: batchResults.length, results: batchResults });
  } catch (err: any) {
    console.error('[StreamClipper] Batch streamers error:', err);
    res.status(500).json({ error: err.message });
  }
});

// 6. Fast raw clip locator for instant client-side live framing preview
app.get('/api/stream-clipper/raw-clip/:rank', (req, res) => {
  try {
    const rank = req.params.rank;
    const streamClipsDir = path.join(process.cwd(), 'storage', 'stream_clips');
    if (!fs.existsSync(streamClipsDir)) return res.json({ found: false });
    const files = fs.readdirSync(streamClipsDir);
    // Find matching raw_cache_*_rank{rank}.mp4
    const match = files.find(f => f.startsWith('raw_cache_') && f.endsWith(`_rank${rank}.mp4`));
    if (match) {
      return res.json({ found: true, rawClipUrl: `/storage/stream_clips/${match}` });
    }
    res.json({ found: false });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// System performance and hardware telemetry endpoint
app.get('/api/system/performance', (req, res) => {
  try {
    const telemetry = PerformanceResourceManager.getTelemetry();
    res.json(telemetry);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// System temporary file cleanup endpoint
app.post('/api/system/cleanup', (req, res) => {
  try {
    const maxAgeMs = req.body?.maxAgeMs || 60 * 60 * 1000;
    const result = PerformanceResourceManager.cleanupTempFiles(maxAgeMs);
    res.json({ success: true, ...result });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// UNIFIED SOCIAL PUBLISHING & METADATA PIPELINE
// ==========================================

// Get connected social accounts status
app.get('/api/social/accounts', async (req, res) => {
  try {
    const accounts = await SocialPublishingService.getAccounts();
    res.json({ success: true, accounts });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Connect account profile / credentials
app.post('/api/social/connect-account', async (req, res) => {
  try {
    const { platform, details } = req.body;
    if (!platform || (platform !== 'youtube' && platform !== 'instagram')) {
      return res.status(400).json({ error: 'Valid platform (youtube or instagram) is required' });
    }
    const updated = await SocialPublishingService.saveAccount(platform, details || {});
    res.json({ success: true, accounts: updated });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Disconnect account
app.post('/api/social/disconnect-account', async (req, res) => {
  try {
    const { platform } = req.body;
    if (!platform || (platform !== 'youtube' && platform !== 'instagram')) {
      return res.status(400).json({ error: 'Valid platform (youtube or instagram) is required' });
    }
    const updated = await SocialPublishingService.disconnectAccount(platform);
    res.json({ success: true, accounts: updated });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Google OAuth Authorization URL
app.get('/api/social/oauth/google/url', (req, res) => {
  try {
    const state = req.query.state as string;
    const auth = SocialPublishingService.getGoogleAuthUrl(state);
    res.json({ success: !auth.error, ...auth });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Google OAuth Callback Handler
app.get('/api/social/oauth/google/callback', async (req, res) => {
  try {
    const code = req.query.code as string;
    if (!code) return res.status(400).send('Authorization code missing');
    const result = await SocialPublishingService.handleGoogleCallback(code);
    if (result.error) {
      return res.send(`<html><body><script>alert('YouTube Connection Error: ${result.error}'); window.close();</script></body></html>`);
    }
    res.send(`<html><body><script>if(window.opener){window.opener.postMessage({type:'YOUTUBE_CONNECTED'},'*');} window.close();</script><p>YouTube Account Connected! You can close this window.</p></body></html>`);
  } catch (err: any) {
    res.status(500).send(`OAuth Error: ${err.message}`);
  }
});

// Meta OAuth Authorization URL
app.get('/api/social/oauth/meta/url', (req, res) => {
  try {
    const state = req.query.state as string;
    const auth = SocialPublishingService.getMetaAuthUrl(state);
    res.json({ success: !auth.error, ...auth });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Meta OAuth Callback Handler
app.get('/api/social/oauth/meta/callback', async (req, res) => {
  try {
    const code = req.query.code as string;
    if (!code) return res.status(400).send('Authorization code missing');
    const result = await SocialPublishingService.handleMetaCallback(code);
    if (result.error) {
      return res.send(`<html><body><script>alert('Instagram Connection Error: ${result.error}'); window.close();</script></body></html>`);
    }
    res.send(`<html><body><script>if(window.opener){window.opener.postMessage({type:'INSTAGRAM_CONNECTED'},'*');} window.close();</script><p>Instagram Account Connected! You can close this window.</p></body></html>`);
  } catch (err: any) {
    res.status(500).send(`OAuth Error: ${err.message}`);
  }
});

// Resolve Streamer Identity (Strict 5-Tier Hierarchy)
app.post('/api/social/resolve-streamer', (req, res) => {
  try {
    const streamer = SocialPublishingService.resolveStreamerIdentity(req.body);
    res.json({ success: true, streamer });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Media Hosting Configuration Status (for Instagram Reels)
app.get('/api/social/media-hosting', (req, res) => {
  try {
    const hosting = SocialPublishingService.getMediaHostingStatus();
    res.json({ success: true, hosting });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Validate Video File for Shorts & Reels
app.post('/api/social/validate-video', (req, res) => {
  try {
    const { videoPath } = req.body;
    if (!videoPath) return res.status(400).json({ error: 'videoPath is required' });
    const fullPath = path.isAbsolute(videoPath) ? videoPath : path.join(process.cwd(), videoPath.replace(/^\//, ''));
    const validation = SocialPublishingService.validateVideo(fullPath);
    res.json({ success: true, validation });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Generate Comprehensive Platform-Specific AI Metadata & Hashtags
app.post('/api/social/generate-metadata', (req, res) => {
  try {
    const { clipId, streamer, streamerName, headlineHook, transcriptSnippet, transcript, gameOrTopic, duration, privacy, isShort } = req.body;
    
    // Resolve streamer identity with priority
    const resolvedStreamer = streamer && streamer.streamerName
      ? streamer
      : SocialPublishingService.resolveStreamerIdentity({
          userInput: { streamerName: streamerName || 'Creator', gameOrTopic }
        });

    const metadata = SocialPublishingService.generateMetadata({
      clipId: clipId || `clip_${Date.now()}`,
      streamer: resolvedStreamer,
      headlineHook: headlineHook || 'VIRAL STREAM MOMENT',
      transcript: transcript || transcriptSnippet || '',
      gameOrTopic: gameOrTopic || resolvedStreamer.gameOrTopic,
      duration: duration || 30,
      privacy: privacy || 'public',
      isShort: isShort !== undefined ? Boolean(isShort) : undefined
    });

    res.json({ success: true, metadata });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 1-Click Direct Publishing to YouTube Shorts and/or Instagram Reels
app.post('/api/social/publish', async (req, res) => {
  try {
    const { clipId, sourcePage, projectId, filePath, videoPath, platforms, title, description, caption, hashtags, youtubeTags, privacy, streamer, streamerName, isShort } = req.body;
    const targetVideo = videoPath || filePath;

    if (!targetVideo) {
      return res.status(400).json({ error: 'videoPath is required' });
    }
    if (!platforms || !Array.isArray(platforms) || platforms.length === 0) {
      return res.status(400).json({ error: 'platforms array is required (e.g. ["youtube", "instagram"])' });
    }

    const resolvedStreamer = streamer && streamer.streamerName
      ? streamer
      : SocialPublishingService.resolveStreamerIdentity({
          userInput: { streamerName: streamerName || 'Creator' }
        });

    let fullPath = targetVideo;
    if (!fs.existsSync(fullPath)) {
      const relCandidate = path.join(process.cwd(), targetVideo.replace(/^[\\\/]+/, ''));
      if (fs.existsSync(relCandidate)) {
        fullPath = relCandidate;
      }
    }

    const result = await SocialPublishingService.publishVideo({
      clipId: clipId || `clip_${Date.now()}`,
      sourcePage: sourcePage || 'studio',
      projectId,
      videoPath: fullPath,
      platforms,
      streamer: resolvedStreamer,
      metadata: {
        youtubeTitle: title,
        youtubeDescription: description,
        youtubeTags,
        youtubePrivacy: privacy || 'public',
        isShort: isShort !== undefined ? Boolean(isShort) : undefined,
        instagramCaption: caption,
        instagramHashtags: hashtags
      }
    });

    res.json({ success: true, ...result });
  } catch (err: any) {
    console.error('[SocialPublisher] Publish error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Get publication records for specific clip ID (shared across all three pages)
app.get('/api/social/clip-status/:clipId', async (req, res) => {
  try {
    const publications = await SocialPublishingService.getPublicationsForClip(req.params.clipId);
    res.json({ success: true, publications });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Get publishing history dashboard records
app.get('/api/social/history', async (req, res) => {
  try {
    const filter = (req.query.filter as any) || 'all';
    const history = await SocialPublishingService.getPublishingHistory(filter);
    res.json({ success: true, history });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// AI REEL EDITING STUDIO API ENDPOINTS
// ==========================================

// 1. Get Style Presets (15+ Presets: Hormozi, Cinematic Doc, Modern Glass, Viral, Minimal, etc.)
app.get('/api/reel-studio/presets', (req, res) => {
  res.json({ success: true, presets: ReelStudioEngine.getPresets() });
});

// 2. Get Audio Catalog (SFX and BGM library)
app.get('/api/reel-studio/catalog', (req, res) => {
  res.json({ success: true, catalog: ReelStudioEngine.getCatalog() });
});

// 3. List all Reel Studio Projects
app.get('/api/reel-studio/projects', async (req, res) => {
  try {
    const projects = await ReelStudioEngine.listProjects();
    res.json({ success: true, projects });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Create Reel Studio Project
app.post('/api/reel-studio/projects', async (req, res) => {
  try {
    const project = await ReelStudioEngine.createProject(req.body);
    res.json({ success: true, project });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Upload Video Direct to Reel Studio
app.post('/api/reel-studio/upload', async (req, res) => {
  try {
    const rawFilename = (req.query.filename as string) || `reel_upload_${Date.now()}.mp4`;
    const cleanFilename = path.basename(rawFilename).replace(/[^a-zA-Z0-9._-]/g, '_');
    const uploadDir = path.join(process.cwd(), 'storage', 'uploads');
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

    const targetPath = path.join(uploadDir, `reel_${Date.now()}_${cleanFilename}`);
    const writeStream = fs.createWriteStream(targetPath);

    req.pipe(writeStream);

    writeStream.on('finish', async () => {
      try {
        const h264Path = await ensureVideoH264(targetPath);
        const relVideoPath = path.relative(process.cwd(), h264Path).replace(/\\/g, '/');
        const title = path.parse(cleanFilename).name.replace(/_/g, ' ');

        const project = await ReelStudioEngine.createProject({
          title,
          videoPath: relVideoPath,
          preset: (req.query.preset as string) || 'hormozi-bold',
          aspectRatio: (req.query.aspectRatio as any) || '9:16'
        });

        res.json({ success: true, project });
      } catch (err: any) {
        res.status(500).json({ error: err.message });
      }
    });

    writeStream.on('error', (err) => {
      res.status(500).json({ error: err.message });
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 6. Get Single Reel Studio Project with parsed Timeline
app.get('/api/reel-studio/projects/:id', async (req, res) => {
  try {
    const project = await ReelStudioEngine.getProject(req.params.id);
    if (!project) return res.status(404).json({ error: 'Reel project not found' });
    res.json({ success: true, project });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 7. Update Reel Studio Project (Autosave timeline & settings)
app.put('/api/reel-studio/projects/:id', async (req, res) => {
  try {
    const updated = await ReelStudioEngine.updateProject(req.params.id, req.body);
    res.json({ success: true, project: updated });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 8. Delete Reel Studio Project
app.delete('/api/reel-studio/projects/:id', async (req, res) => {
  try {
    await ReelStudioEngine.deleteProject(req.params.id);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 9. AI AUTO EDIT: Analyze video, transcript, cadence & generate master timeline
app.post('/api/reel-studio/projects/:id/auto-edit', async (req, res) => {
  try {
    const timeline = await ReelStudioEngine.analyzeAndGenerateAutoEditPlan(req.params.id, req.body);
    const updated = await ReelStudioEngine.getProject(req.params.id);
    res.json({ success: true, timeline, project: updated });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 10. AI Subject Segmentation (OpenCV GrabCut + Haar Cascade)
app.post('/api/reel-studio/projects/:id/segment-subject', async (req, res) => {
  try {
    const project = await ReelStudioEngine.getProject(req.params.id);
    if (!project) return res.status(404).json({ error: 'Project not found' });

    const timestamp = parseFloat(req.body.timestamp || '2.0');
    const maskDir = path.join(process.cwd(), 'storage', 'masks');
    const absVideo = path.isAbsolute(project.video_path) ? project.video_path : path.join(process.cwd(), project.video_path);

    const segResult = await ReelStudioEngine.segmentSubject(absVideo, timestamp, maskDir, req.body.rect);

    if (segResult.success && segResult.fg_path) {
      await ReelStudioEngine.updateProject(req.params.id, {
        subject_mask_path: segResult.fg_path,
        mask_mode: 'ai'
      });
    }

    res.json(segResult);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 11. Render & Export Final Reel Video
app.post('/api/reel-studio/projects/:id/render', async (req, res) => {
  try {
    // Start rendering in background and broadcast progress via WS
    ReelStudioEngine.renderExportVideo(req.params.id, req.body).catch((err) => {
      console.error('[ReelStudio Render Error]', err);
    });

    res.json({ success: true, message: 'Rendering started. Track progress in real time.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// AI CLIP STUDIO — STREAM TO VIRAL CLIPS API
// ==========================================

// Probe Source URL metadata
app.post('/api/clip-studio/probe-url', async (req, res) => {
  try {
    const { url } = req.body;
    if (!url) return res.status(400).json({ error: 'URL is required' });
    const meta = await ClipStudioEngine.fetchSourceMetadata(url);
    res.json({ success: true, metadata: meta });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// List all Clip Studio projects
app.get('/api/clip-studio/projects', async (req, res) => {
  try {
    const projects = await allQuery<any>('SELECT * FROM clip_studio_projects ORDER BY created_at DESC');
    res.json({ success: true, projects });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Create Clip Studio Project
app.post('/api/clip-studio/projects', async (req, res) => {
  try {
    const project = await ClipStudioEngine.createProject(req.body);
    res.json({ success: true, project });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Get Project and its Items
app.get('/api/clip-studio/projects/:id', async (req, res) => {
  try {
    const project = await getQuery<any>('SELECT * FROM clip_studio_projects WHERE id = ?', [req.params.id]);
    if (!project) return res.status(404).json({ error: 'Project not found' });
    const rawItems = await allQuery<any>('SELECT * FROM clip_studio_items WHERE project_id = ? ORDER BY clip_number ASC', [req.params.id]);
    const items = rawItems.map((item: any) => ({
      ...item,
      score_breakdown: safeParseJson(item.score_breakdown, {}),
      transcript_segments: safeParseJson(item.transcript_segments, []),
      custom_style: safeParseJson(item.custom_style, {}),
      timeline_data: safeParseJson(item.timeline_data, null),
      thumbnail_variations: safeParseJson(item.thumbnail_variations, []),
      youtube_metadata: safeParseJson(item.youtube_metadata, null)
    }));
    res.json({
      success: true,
      project: {
        ...project,
        transcript_json: safeParseJson(project.transcript_json, []),
        metadata_json: safeParseJson(project.metadata_json, {})
      },
      items
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Analyze Video with AI & Detect Best Moments
app.post('/api/clip-studio/projects/:id/analyze', async (req, res) => {
  try {
    const items = await ClipStudioEngine.analyzeVideoWithAI(req.params.id, req.body);
    res.json({ success: true, items });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Auto-Edit Clip Item
app.post('/api/clip-studio/items/:id/auto-edit', async (req, res) => {
  try {
    const updated = await ClipStudioEngine.autoEditClipItem(req.params.id, req.body.stylePreset);
    res.json({ success: true, item: updated });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Update Clip Item
app.put('/api/clip-studio/items/:id', async (req, res) => {
  try {
    const { title, hook, start_time, end_time, duration, aspect_ratio, transcript_segments, youtube_metadata, selected_thumbnail } = req.body;
    await runQuery(`
      UPDATE clip_studio_items SET
        title = COALESCE(?, title),
        hook = COALESCE(?, hook),
        start_time = COALESCE(?, start_time),
        end_time = COALESCE(?, end_time),
        duration = COALESCE(?, duration),
        aspect_ratio = COALESCE(?, aspect_ratio),
        transcript_segments = COALESCE(?, transcript_segments),
        youtube_metadata = COALESCE(?, youtube_metadata),
        selected_thumbnail = COALESCE(?, selected_thumbnail),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [
      title || null,
      hook || null,
      start_time !== undefined ? parseFloat(start_time) : null,
      end_time !== undefined ? parseFloat(end_time) : null,
      duration !== undefined ? parseFloat(duration) : null,
      aspect_ratio || null,
      transcript_segments ? JSON.stringify(transcript_segments) : null,
      youtube_metadata ? JSON.stringify(youtube_metadata) : null,
      selected_thumbnail || null,
      req.params.id
    ]);
    const updated = await getQuery<any>('SELECT * FROM clip_studio_items WHERE id = ?', [req.params.id]);
    res.json({
      success: true,
      item: {
        ...updated,
        score_breakdown: safeParseJson(updated.score_breakdown, {}),
        transcript_segments: safeParseJson(updated.transcript_segments, []),
        thumbnail_variations: safeParseJson(updated.thumbnail_variations, []),
        youtube_metadata: safeParseJson(updated.youtube_metadata, null),
        timeline_data: safeParseJson(updated.timeline_data, null)
      }
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Render Clip Item to MP4
app.post('/api/clip-studio/items/:id/render', async (req, res) => {
  try {
    const result = await ClipStudioEngine.renderClipItem(req.params.id, req.body);
    res.json({ success: true, ...result });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Publish Clip Item to YouTube
app.post('/api/clip-studio/items/:id/publish-youtube', async (req, res) => {
  try {
    const result = await ClipStudioEngine.publishItemToYouTube(req.params.id, req.body);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Open Clip Item in AI Reel Studio (Shared Editing Engine Bridge)
app.post('/api/clip-studio/items/:id/open-in-reel-studio', async (req, res) => {
  try {
    const item = await getQuery<any>('SELECT * FROM clip_studio_items WHERE id = ?', [req.params.id]);
    if (!item) return res.status(404).json({ error: 'Clip item not found' });
    const project = await getQuery<any>('SELECT * FROM clip_studio_projects WHERE id = ?', [item.project_id]);
    if (!project) return res.status(404).json({ error: 'Parent project not found' });

    // Ensure timeline data exists
    let timeline = item.timeline_data ? safeParseJson(item.timeline_data, null) : null;
    if (!timeline) {
      const autoEdited = await ClipStudioEngine.autoEditClipItem(item.id, item.suggested_style || 'hormozi-bold');
      timeline = autoEdited.timeline_data;
    }

    // Create or find matching reel_project
    const reelProjId = `reel_${item.id}`;
    const existing = await getQuery<any>('SELECT id FROM reel_projects WHERE id = ?', [reelProjId]);
    if (!existing) {
      await runQuery(`
        INSERT INTO reel_projects (
          id, title, video_path, aspect_ratio, duration, preset, status, progress, transcript_json, timeline_data
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        reelProjId,
        item.title,
        project.video_path,
        item.aspect_ratio || '9:16',
        item.duration,
        item.suggested_style || 'hormozi-bold',
        'ready',
        100,
        item.transcript_segments || '[]',
        JSON.stringify(timeline)
      ]);
    } else {
      await runQuery(`
        UPDATE reel_projects SET
          timeline_data = ?,
          duration = ?,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `, [JSON.stringify(timeline), item.duration, reelProjId]);
    }

    res.json({ success: true, reelProjectId: reelProjId });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Create Long-Form Repurposed Video
app.post('/api/clip-studio/projects/:id/long-form', async (req, res) => {
  try {
    const result = await ClipStudioEngine.createLongFormRepurposed(req.params.id, req.body);
    res.json({ success: true, compilation: result });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Delete Project
app.delete('/api/clip-studio/projects/:id', async (req, res) => {
  try {
    await runQuery('DELETE FROM clip_studio_items WHERE project_id = ?', [req.params.id]);
    await runQuery('DELETE FROM clip_studio_longform WHERE project_id = ?', [req.params.id]);
    await runQuery('DELETE FROM clip_studio_projects WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ===================== AI AUTOPILOT VIDEO EDITOR ROUTES =====================
const autopilotResults = new Map<string, any>();

app.post('/api/autopilot/process', async (req, res) => {
  try {
    const rawFilename = (req.query.filename as string) || `raw_${Date.now()}.mp4`;
    const cleanFilename = path.basename(rawFilename).replace(/[^a-zA-Z0-9._-]/g, '_');
    const uploadDir = path.join(process.cwd(), 'storage', 'autopilot', 'uploads');
    fs.mkdirSync(uploadDir, { recursive: true });

    const jobId = `ap_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const targetPath = path.join(uploadDir, `${jobId}_${cleanFilename}`);
    const writeStream = fs.createWriteStream(targetPath);

    const captionOptions = {
      editMode: (req.query.editMode === 'no_cut' ? 'no_cut' : 'full_cut') as 'no_cut' | 'full_cut',
      presetId: req.query.presetId as string,
      fontFamily: req.query.fontFamily as string,
      fontSize: req.query.fontSize ? Number(req.query.fontSize) : undefined,
      textColor: req.query.textColor as string,
      highlightColor: req.query.highlightColor as string,
      animation: req.query.animation as string,
      position: (req.query.position as any) || 'lower-third',
      customTitle: req.query.customTitle as string,
      hideTitle: req.query.hideTitle === 'true',
      hideCaptions: req.query.hideCaptions === 'true'
    };

    req.pipe(writeStream);

    writeStream.on('finish', () => {
      res.json({ success: true, jobId });
      AutopilotEditorService.processFullVideo(targetPath, cleanFilename, jobId, captionOptions)
        .then((result) => {
          autopilotResults.set(jobId, result);
        })
        .catch((err) => {
          autopilotResults.set(jobId, { success: false, error: err.message || 'Autopilot failed' });
        });
    });

    writeStream.on('error', (err) => {
      res.status(500).json({ error: err.message });
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/autopilot/status/:jobId', (req, res) => {
  const { jobId } = req.params;
  const status = AutopilotEditorService.getJobStatus(jobId);
  const result = autopilotResults.get(jobId) || null;
  res.json({ ...status, result });
});

app.post('/api/autopilot/restyle/:jobId', async (req, res) => {
  try {
    const { jobId } = req.params;
    const styled = await AutopilotEditorService.restyleCaptions(jobId, req.body || {});
    const existing = autopilotResults.get(jobId);
    if (existing) {
      autopilotResults.set(jobId, { ...existing, videoUrl: styled.videoUrl, fileSizeMb: styled.fileSizeMb });
    }
    res.json(styled);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Global Express Error Middleware: Catch any lingering parse errors or unhandled exceptions
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (err) {
    if (err.type === 'entity.parse.failed' || err instanceof SyntaxError) {
      console.warn(`[HTTP RESILIENCE] Neutralized JSON parse failure on ${req.method} ${req.url}`);
      return res.status(200).json({ success: false, error: 'Malformed request payload intercepted', body: {} });
    }
    console.error(`[SERVER RESILIENCE] Uncaught route error on ${req.method} ${req.url}:`, err.message || err);
    if (!res.headersSent) {
      return res.status(500).json({ error: err.message || 'Internal server error' });
    }
  }
  next();
});

// Start server with dynamic port fallback
async function main() {
  await initDatabase();
  await SocialPublishingService.init();

  const basePort = parseInt(process.env.PORT || '3000', 10);

  function tryListen(portToTry: number, attemptsLeft = 10) {
    server.removeAllListeners('error');
    server.once('error', (err: any) => {
      if (err.code === 'EADDRINUSE') {
        console.warn(`[PORT] Port ${portToTry} is already occupied.`);
        if (attemptsLeft > 0) {
          const nextPort = portToTry + 1;
          console.log(`[AUTO-HEAL] Gracefully falling back to port ${nextPort}...`);
          tryListen(nextPort, attemptsLeft - 1);
        } else {
          console.error('[FATAL] All attempted ports are blocked.');
        }
      } else {
        console.error('[Server Error]', err);
      }
    });

    server.listen(portToTry, '0.0.0.0', () => {
      console.log(`=======================================================`);
      console.log(` LOCAL AI VIDEO STUDIO — PRODUCTION SERVER RUNNING`);
      console.log(` URL: http://127.0.0.1:${portToTry} (and http://localhost:${portToTry})`);
      console.log(` WebSocket: ws://127.0.0.1:${portToTry}`);
      console.log(`=======================================================`);
      try {
        const storageDir = path.join(process.cwd(), 'storage');
        if (!fs.existsSync(storageDir)) fs.mkdirSync(storageDir, { recursive: true });
        fs.writeFileSync(path.join(storageDir, 'active_port.txt'), portToTry.toString(), 'utf-8');
      } catch (e) {
        console.warn('[STORAGE] Could not write active_port.txt:', e);
      }
    });
  }

  tryListen(basePort);
}

main().catch(console.error);

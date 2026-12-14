import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {execFile, spawn} from 'node:child_process';
import {promisify} from 'node:util';
import {VIDEO_SPEC} from './src/config/brand.ts';

const execFileAsync = promisify(execFile);

interface ProbeMetadata {
  width: number;
  height: number;
  fps: number;
  durationSec: number;
  codec: string;
  audioCodec: string | null;
  container: string;
  nbFrames: number;
}

interface RenderJobState {
  inProgress: boolean;
  progress: number;
  message: string;
  error: string | null;
}

const renderState: RenderJobState = {
  inProgress: false,
  progress: 0,
  message: 'Idle',
  error: null,
};

async function probeMp4(filePath: string): Promise<ProbeMetadata | null> {
  try {
    const {stdout} = await execFileAsync('ffprobe', [
      '-v',
      'error',
      '-show_entries',
      'format=format_name,duration:stream=codec_type,codec_name,width,height,r_frame_rate,nb_frames',
      '-of',
      'json',
      filePath,
    ]);
    const parsed = JSON.parse(stdout) as {
      format?: {format_name?: string; duration?: string};
      streams?: Array<{
        codec_type?: string;
        codec_name?: string;
        width?: number;
        height?: number;
        r_frame_rate?: string;
        nb_frames?: string;
      }>;
    };
    const videoStream = parsed.streams?.find((s) => s.codec_type === 'video');
    const audioStream = parsed.streams?.find((s) => s.codec_type === 'audio');
    if (!videoStream) return null;

    let fps = 30;
    if (videoStream.r_frame_rate && videoStream.r_frame_rate.includes('/')) {
      const [num, den] = videoStream.r_frame_rate.split('/').map(Number);
      if (den > 0) fps = Math.round((num / den) * 100) / 100;
    }

    return {
      width: videoStream.width ?? VIDEO_SPEC.width,
      height: videoStream.height ?? VIDEO_SPEC.height,
      fps,
      durationSec: Number(parsed.format?.duration ?? VIDEO_SPEC.durationInSeconds),
      codec: videoStream.codec_name ?? 'h264',
      audioCodec: audioStream?.codec_name ?? null,
      container: parsed.format?.format_name ?? 'mp4',
      nbFrames: Number(videoStream.nb_frames ?? VIDEO_SPEC.durationInFrames),
    };
  } catch {
    return null;
  }
}

async function startServer() {
  const app = express();
  const rootDir = process.cwd();
  const outputFile = path.resolve(rootDir, VIDEO_SPEC.outputPath);
  const audioDir = path.resolve(rootDir, 'public/audio');

  app.use(express.json({limit: '25mb'}));

  app.get('/api/video/status', async (_req, res) => {
    const exists = fs.existsSync(outputFile);
    let sizeBytes = 0;
    let updatedAt: string | null = null;
    let probe: ProbeMetadata | null = null;

    if (exists) {
      const stat = fs.statSync(outputFile);
      sizeBytes = stat.size;
      updatedAt = stat.mtime.toISOString();
      probe = await probeMp4(outputFile);
    }

    res.json({
      exists,
      outputPath: VIDEO_SPEC.outputPath,
      sizeBytes,
      updatedAt,
      probe,
      render: renderState,
    });
  });

  app.get('/api/video/stream', (req, res) => {
    if (!fs.existsSync(outputFile)) {
      res.status(404).json({error: 'Rendered MP4 not found'});
      return;
    }
    const stat = fs.statSync(outputFile);
    const total = stat.size;
    const rangeHeader = req.headers.range;

    if (rangeHeader) {
      const match = /bytes=(\d+)-(\d*)/.exec(rangeHeader);
      if (match) {
        const start = Number(match[1]);
        const end = match[2] ? Math.min(Number(match[2]), total - 1) : total - 1;
        res.writeHead(206, {
          'Content-Range': `bytes ${start}-${end}/${total}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': end - start + 1,
          'Content-Type': 'video/mp4',
        });
        fs.createReadStream(outputFile, {start, end}).pipe(res);
        return;
      }
    }

    res.writeHead(200, {
      'Content-Length': total,
      'Content-Type': 'video/mp4',
      'Accept-Ranges': 'bytes',
    });
    fs.createReadStream(outputFile).pipe(res);
  });

  app.get('/api/video/download', (_req, res) => {
    if (!fs.existsSync(outputFile)) {
      res.status(404).json({error: 'Rendered MP4 not found'});
      return;
    }
    res.download(outputFile, 'OijiStudio_Promo_9x16.mp4');
  });

  app.get('/api/audio/tracks', (_req, res) => {
    fs.mkdirSync(audioDir, {recursive: true});
    const files = fs
      .readdirSync(audioDir)
      .filter((f) => /\.(wav|mp3|ogg|m4a|aac)$/i.test(f))
      .map((name) => {
        const stat = fs.statSync(path.join(audioDir, name));
        return {
          name,
          relativePath: `audio/${name}`,
          sizeBytes: stat.size,
        };
      });
    res.json({tracks: files});
  });

  app.post('/api/audio/upload', (req, res) => {
    const {filename, dataBase64} = req.body as {
      filename?: string;
      dataBase64?: string;
    };
    if (!filename || !dataBase64) {
      res.status(400).json({error: 'Missing filename or audio payload'});
      return;
    }
    const safeName = path.basename(filename).replace(/[^a-zA-Z0-9._-]/g, '_');
    if (!/\.(wav|mp3|ogg|m4a|aac)$/i.test(safeName)) {
      res.status(400).json({error: 'Unsupported audio format'});
      return;
    }
    fs.mkdirSync(audioDir, {recursive: true});
    const cleanB64 = dataBase64.replace(/^data:[^;]+;base64,/, '');
    fs.writeFileSync(path.join(audioDir, safeName), Buffer.from(cleanB64, 'base64'));
    res.json({relativePath: `audio/${safeName}`, name: safeName});
  });

  app.post('/api/video/render', (req, res) => {
    if (renderState.inProgress) {
      res.status(409).json({error: 'Render already in progress'});
      return;
    }
    const {audioSrc, enableAudio} = (req.body ?? {}) as {
      audioSrc?: string;
      enableAudio?: boolean;
    };

    renderState.inProgress = true;
    renderState.progress = 0;
    renderState.message = 'Starting Remotion render';
    renderState.error = null;

    const env = {
      ...process.env,
      OIJI_AUDIO_SRC: audioSrc ?? '',
      OIJI_ENABLE_AUDIO: enableAudio === false ? 'false' : 'true',
    };

    const child = spawn('npx', ['tsx', 'scripts/render-video.ts'], {
      cwd: rootDir,
      env,
    });

    child.stdout.on('data', (chunk: Buffer) => {
      const text = chunk.toString();
      const match = /Render progress:\s*(\d+)%/.exec(text);
      if (match) {
        renderState.progress = Number(match[1]);
        renderState.message = `Rendering frames (${renderState.progress}%)`;
      } else if (text.includes('Bundling')) {
        renderState.message = 'Bundling Remotion project';
      } else if (text.includes('Selecting')) {
        renderState.message = 'Initializing composition';
      }
    });

    child.stderr.on('data', (chunk: Buffer) => {
      const msg = chunk.toString().trim();
      if (msg.includes('Error') || msg.includes('failed')) {
        renderState.error = msg.slice(0, 300);
      }
    });

    child.on('close', (code) => {
      renderState.inProgress = false;
      if (code === 0) {
        renderState.progress = 100;
        renderState.message = 'Render complete';
      } else {
        renderState.error = renderState.error ?? `Render exited with code ${code}`;
        renderState.message = 'Render failed';
      }
    });

    res.json({started: true});
  });

  // Vite dev middleware vs static production serving
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(rootDir, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT ?? 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`OijiStudio Production Server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});

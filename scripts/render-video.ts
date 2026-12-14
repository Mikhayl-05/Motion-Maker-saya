import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {bundle} from '@remotion/bundler';
import {renderMedia, selectComposition} from '@remotion/renderer';
import {DEFAULT_AUDIO_CONFIG, VIDEO_SPEC} from '../src/config/brand';
import {synthesizeStudioAudio} from './generate-audio';

async function main() {
  const rootDir = process.cwd();
  const audioFile = path.resolve(rootDir, 'public', DEFAULT_AUDIO_CONFIG.localTrackPath);
  if (!fs.existsSync(audioFile)) {
    console.log('Synthesizing procedural studio audio...');
    synthesizeStudioAudio(audioFile);
  }

  const entryPoint = path.resolve(rootDir, 'src/remotion-entry.ts');
  const outputLocation = path.resolve(rootDir, VIDEO_SPEC.outputPath);
  fs.mkdirSync(path.dirname(outputLocation), {recursive: true});

  console.log('Bundling Remotion composition...');
  const bundleLocation = await bundle({
    entryPoint,
    publicDir: path.resolve(rootDir, 'public'),
  });

  const inputProps = {
    audioSrc: process.env.OIJI_AUDIO_SRC || DEFAULT_AUDIO_CONFIG.localTrackPath,
    enableAudio: process.env.OIJI_ENABLE_AUDIO !== 'false',
    audioVolume: DEFAULT_AUDIO_CONFIG.volume,
  };

  console.log(`Selecting composition "${VIDEO_SPEC.id}"...`);
  const composition = await selectComposition({
    serveUrl: bundleLocation,
    id: VIDEO_SPEC.id,
    inputProps,
    chromiumOptions: {
      gl: 'swangle',
      flags: {
        'enable-unsafe-swiftshader': true,
      },
    },
  });

  console.log(
    `Rendering ${composition.width}x${composition.height} @ ${composition.fps}fps (${composition.durationInFrames} frames) to ${outputLocation}...`,
  );

  let lastLoggedPct = -2;
  await renderMedia({
    composition,
    serveUrl: bundleLocation,
    inputProps,
    codec: 'h264',
    outputLocation,
    imageFormat: 'jpeg',
    jpegQuality: 90,
    pixelFormat: 'yuv420p',
    concurrency: 2,
    timeoutInMilliseconds: 90000,
    chromiumOptions: {
      gl: 'swangle',
      enableMultiProcessOnLinux: true,
      flags: {
        'enable-unsafe-swiftshader': true,
      },
    },
    onProgress: ({progress, renderedFrames, encodedFrames}) => {
      const pct = Math.floor(progress * 100);
      if (pct >= lastLoggedPct + 2 || pct === 100) {
        lastLoggedPct = pct;
        console.log(`Render progress: ${pct}% (rendered ${renderedFrames}/600, encoded ${encodedFrames}/600)`);
      }
    },
  });

  const stats = fs.statSync(outputLocation);
  console.log(`Rendered MP4 saved: ${outputLocation} (${(stats.size / (1024 * 1024)).toFixed(2)} MB)`);

  // Verify container, resolution, fps, duration, and playability using ffprobe
  const ffprobeOut = execFileSync(
    'ffprobe',
    [
      '-v',
      'error',
      '-show_entries',
      'format=format_name,duration,size:stream=codec_type,codec_name,width,height,r_frame_rate,nb_frames',
      '-of',
      'json',
      outputLocation,
    ],
    {encoding: 'utf-8'},
  );
  console.log('ffprobe verification:\n', ffprobeOut);
}

main().catch((err) => {
  console.error('Remotion render failed:', err);
  process.exit(1);
});

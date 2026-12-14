import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {Player, PlayerRef} from '@remotion/player';
import {
  Download,
  Film,
  Pause,
  Play,
  RefreshCw,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  DEFAULT_AUDIO_CONFIG,
  SCENE_FRAMES,
  VIDEO_SPEC,
} from './config/brand';
import {OijiStudioVideo} from './Video';

interface ProbeInfo {
  width: number;
  height: number;
  fps: number;
  durationSec: number;
  codec: string;
  audioCodec: string | null;
  container: string;
  nbFrames: number;
}

interface VideoStatusResponse {
  exists: boolean;
  outputPath: string;
  sizeBytes: number;
  updatedAt: string | null;
  probe: ProbeInfo | null;
  render: {
    inProgress: boolean;
    progress: number;
    message: string;
    error: string | null;
  };
}

interface AudioTrackItem {
  name: string;
  relativePath: string;
  sizeBytes: number;
}

const STORYBOARD_SCENES = [
  {
    id: 'intro',
    number: '01',
    title: 'Atmospheric Intro',
    caption: 'IDEAS DESERVE MORE.',
    range: '00:00 – 00:04',
    fromFrame: SCENE_FRAMES.intro.from,
  },
  {
    id: 'reveal',
    number: '02',
    title: 'Brand Reveal',
    caption: 'OijiStudio',
    range: '00:04 – 00:08',
    fromFrame: SCENE_FRAMES.brandReveal.from,
  },
  {
    id: 'capabilities',
    number: '03',
    title: 'Creative Capabilities',
    caption: 'DESIGN. CREATE. INNOVATE.',
    range: '00:08 – 00:13',
    fromFrame: SCENE_FRAMES.services.from,
  },
  {
    id: 'statement',
    number: '04',
    title: 'Brand Statement',
    caption: 'TRANSFORMING IDEAS INTO DIGITAL EXPERIENCES.',
    range: '00:13 – 00:17',
    fromFrame: SCENE_FRAMES.brandStatement.from,
  },
  {
    id: 'outro',
    number: '05',
    title: 'Final Brand Frame',
    caption: 'CREATIVE DIGITAL STUDIO',
    range: '00:17 – 00:20',
    fromFrame: SCENE_FRAMES.outro.from,
  },
] as const;

function formatTimecode(frame: number, fps: number): string {
  const sec = Math.floor(frame / fps);
  const remFrames = frame % fps;
  const mins = Math.floor(sec / 60);
  const remSec = sec % 60;
  return `${String(mins).padStart(2, '0')}:${String(remSec).padStart(2, '0')}:${String(remFrames).padStart(2, '0')}`;
}

function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 B';
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(2)} MB`;
  return `${(bytes / 1024).toFixed(0)} KB`;
}

const PLAYER_STYLE: React.CSSProperties = {
  width: '100%',
  height: '100%',
};

export default function App() {
  const playerRef = useRef<PlayerRef>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [viewMode, setViewMode] = useState<'player' | 'mp4'>('player');
  const [currentFrame, setCurrentFrame] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [audioVolume, setAudioVolume] = useState<number>(DEFAULT_AUDIO_CONFIG.volume);
  const [selectedAudioSrc, setSelectedAudioSrc] = useState<string>(
    DEFAULT_AUDIO_CONFIG.localTrackPath,
  );
  const [tracks, setTracks] = useState<AudioTrackItem[]>([]);
  const [status, setStatus] = useState<VideoStatusResponse | null>(null);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);

  const fetchStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/video/status');
      if (res.ok) {
        const data = (await res.json()) as VideoStatusResponse;
        setStatus(data);
      }
    } catch {
      // ignore transient poll errors
    }
  }, []);

  const fetchTracks = useCallback(async () => {
    try {
      const res = await fetch('/api/audio/tracks');
      if (res.ok) {
        const data = (await res.json()) as {tracks: AudioTrackItem[]};
        setTracks(data.tracks);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    fetchStatus();
    fetchTracks();
  }, [fetchStatus, fetchTracks]);

  useEffect(() => {
    const intervalMs = status?.render.inProgress ? 1500 : 6000;
    const id = window.setInterval(fetchStatus, intervalMs);
    return () => window.clearInterval(id);
  }, [fetchStatus, status?.render.inProgress]);

  useEffect(() => {
    const player = playerRef.current;
    if (!player) return;

    const onFrame = (e: {detail: {frame: number}}) => {
      const nextFrame = e.detail.frame;
      setCurrentFrame((prev) => (prev === nextFrame ? prev : nextFrame));
    };
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);

    player.addEventListener('frameupdate', onFrame);
    player.addEventListener('play', onPlay);
    player.addEventListener('pause', onPause);

    return () => {
      player.removeEventListener('frameupdate', onFrame);
      player.removeEventListener('play', onPlay);
      player.removeEventListener('pause', onPause);
    };
  }, [viewMode]);

  const playerInputProps = useMemo(
    () => ({
      audioSrc: selectedAudioSrc,
      audioVolume,
      enableAudio: audioEnabled,
    }),
    [selectedAudioSrc, audioVolume, audioEnabled],
  );

  const jumpToFrame = (frame: number) => {
    setViewMode('player');
    setCurrentFrame(frame);
    window.requestAnimationFrame(() => {
      playerRef.current?.seekTo(frame);
    });
  };

  const togglePlay = () => {
    const player = playerRef.current;
    if (!player) return;
    if (isPlaying) player.pause();
    else player.play();
  };

  const triggerRender = async () => {
    try {
      const res = await fetch('/api/video/render', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          audioSrc: selectedAudioSrc,
          enableAudio: audioEnabled,
        }),
      });
      if (res.ok) {
        await fetchStatus();
      }
    } catch {
      // ignore
    }
  };

  const handleAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadStatus(`Uploading ${file.name}...`);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const result = typeof reader.result === 'string' ? reader.result : '';
        const res = await fetch('/api/audio/upload', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({
            filename: file.name,
            dataBase64: result,
          }),
        });
        if (res.ok) {
          const uploaded = (await res.json()) as {relativePath: string; name: string};
          setSelectedAudioSrc(uploaded.relativePath);
          setUploadStatus(`Loaded ${uploaded.name}`);
          await fetchTracks();
        } else {
          setUploadStatus('Upload failed');
        }
      } catch {
        setUploadStatus('Upload failed');
      }
    };
    reader.readAsDataURL(file);
  };

  const activeScene =
    [...STORYBOARD_SCENES]
      .reverse()
      .find((scene) => currentFrame >= scene.fromFrame) ?? STORYBOARD_SCENES[0];

  const mp4Ready = Boolean(status?.exists && status.sizeBytes > 10000);
  const probe = status?.probe;

  return (
    <div className="min-h-screen bg-[#09070F] text-[#F5F0FC] flex flex-col">
      {/* Three-Zone Top Bar */}
      <header className="h-16 px-8 border-b border-[#B99AE1]/15 flex items-center justify-between gap-8 shrink-0">
        <a
          href="/"
          className="text-lg font-semibold tracking-tight text-[#F5F0FC] whitespace-nowrap shrink-0"
          style={{fontFamily: "'Outfit', sans-serif"}}
        >
          OijiStudio
        </a>

        <nav className="hidden lg:flex items-center gap-7 text-sm text-[#B99AE1]/80">
          {STORYBOARD_SCENES.map((scene) => {
            const selected = activeScene.id === scene.id;
            return (
              <button
                key={scene.id}
                type="button"
                onClick={() => jumpToFrame(scene.fromFrame)}
                className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer pb-0.5 border-b ${
                  selected
                    ? 'text-[#F5F0FC] border-[#845CBC]'
                    : 'border-transparent hover:text-[#F5F0FC]'
                }`}
              >
                {scene.title}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-4 shrink-0">
          <a
            href={mp4Ready ? '/api/video/download' : undefined}
            aria-disabled={!mp4Ready}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              mp4Ready
                ? 'bg-[#6B3FA0] hover:bg-[#845CBC] text-[#F5F0FC]'
                : 'bg-[#2D1B69]/50 text-[#B99AE1]/50 cursor-not-allowed pointer-events-none'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download MP4</span>
          </a>
        </div>
      </header>

      {/* Main Production Workspace */}
      <main className="flex-1 max-w-[1380px] w-full mx-auto px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left / Center Stage: 9:16 Vertical Viewport */}
        <section className="lg:col-span-7 flex flex-col items-center">
          <div className="w-full flex items-center justify-between gap-4 mb-5">
            <div>
              <h1
                className="text-2xl font-semibold tracking-tight text-[#F5F0FC]"
                style={{fontFamily: "'Outfit', sans-serif"}}
              >
                OijiStudio Promotional Master
              </h1>
              <p className="text-xs text-[#B99AE1]/75 mt-1 font-mono tabular-nums">
                1080 × 1920 · 9:16 · 30 FPS · 20s · H.264 MP4
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 bg-[#140F24] border border-[#B99AE1]/15 rounded-lg shrink-0">
              <button
                type="button"
                onClick={() => setViewMode('player')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'player'
                    ? 'bg-[#4A2C8A] text-[#F5F0FC]'
                    : 'text-[#B99AE1]/75 hover:text-[#F5F0FC]'
                }`}
              >
                Live Composition
              </button>
              <button
                type="button"
                onClick={() => setViewMode('mp4')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'mp4'
                    ? 'bg-[#4A2C8A] text-[#F5F0FC]'
                    : 'text-[#B99AE1]/75 hover:text-[#F5F0FC]'
                }`}
              >
                Rendered MP4
              </button>
            </div>
          </div>

          {/* Vertical 9:16 Cinema Frame */}
          <div className="w-full max-w-[390px] aspect-[9/16] bg-[#05040A] border border-[#B99AE1]/20 rounded-xl overflow-hidden shadow-[0_24px_80px_rgba(45,27,105,0.35)] relative">
            {viewMode === 'player' ? (
              <Player
                ref={playerRef}
                component={OijiStudioVideo}
                compositionWidth={VIDEO_SPEC.width}
                compositionHeight={VIDEO_SPEC.height}
                durationInFrames={VIDEO_SPEC.durationInFrames}
                fps={VIDEO_SPEC.fps}
                inputProps={playerInputProps}
                style={PLAYER_STYLE}
                loop
                acknowledgeRemotionLicense
              />
            ) : mp4Ready ? (
              <video
                key={status?.updatedAt ?? 'mp4'}
                src={`/api/video/stream?t=${encodeURIComponent(status?.updatedAt ?? '')}`}
                controls
                playsInline
                className="w-full h-full object-contain bg-[#09070F]"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center px-6 text-center gap-3">
                <Film className="w-8 h-8 text-[#845CBC]" />
                <p className="text-sm text-[#F5F0FC]">
                  {status?.render.inProgress
                    ? `Rendering MP4 master (${status.render.progress}%)`
                    : 'MP4 file not yet rendered'}
                </p>
                <p className="text-xs text-[#B99AE1]/70">
                  Use the Live Composition view or trigger a render from the panel.
                </p>
              </div>
            )}
          </div>

          {/* Precision Transport Scrubber (for Live Composition) */}
          {viewMode === 'player' && (
            <div className="w-full max-w-[390px] mt-4 pt-4 border-t border-[#B99AE1]/15 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={togglePlay}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#1A1330] hover:bg-[#2D1B69] text-xs font-medium text-[#F5F0FC] transition-colors cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{isPlaying ? 'Pause' : 'Play'}</span>
                </button>

                <div className="text-xs font-mono tabular-nums text-[#B99AE1]">
                  {formatTimecode(currentFrame, VIDEO_SPEC.fps)} · Frame {currentFrame}/
                  {VIDEO_SPEC.durationInFrames}
                </div>

                <button
                  type="button"
                  onClick={() => setAudioEnabled((v) => !v)}
                  aria-label={audioEnabled ? 'Mute audio' : 'Unmute audio'}
                  className="p-2 rounded-lg bg-[#1A1330] hover:bg-[#2D1B69] text-[#B99AE1] hover:text-[#F5F0FC] transition-colors cursor-pointer"
                >
                  {audioEnabled ? (
                    <Volume2 className="w-4 h-4" />
                  ) : (
                    <VolumeX className="w-4 h-4" />
                  )}
                </button>
              </div>

              <input
                type="range"
                min={0}
                max={VIDEO_SPEC.durationInFrames - 1}
                value={currentFrame}
                onChange={(e) => jumpToFrame(Number(e.target.value))}
                className="w-full accent-[#845CBC] cursor-pointer"
              />
            </div>
          )}
        </section>

        {/* Right Architectural Inspector Column */}
        <aside className="lg:col-span-5 flex flex-col divide-y divide-[#B99AE1]/12 border-t lg:border-t-0 border-[#B99AE1]/12">
          {/* Deliverable Verification & Export */}
          <div className="pb-7">
            <div className="flex items-center justify-between gap-4 mb-4">
              <h2
                className="text-base font-semibold text-[#F5F0FC]"
                style={{fontFamily: "'Outfit', sans-serif"}}
              >
                Deliverable Output
              </h2>
              <span className="text-xs font-mono text-[#B99AE1]/80">
                {mp4Ready ? 'Verified MP4' : status?.render.inProgress ? 'Rendering' : 'Pending'}
              </span>
            </div>

            <dl className="grid grid-cols-2 gap-y-3 gap-x-6 text-xs">
              <div>
                <dt className="text-[#B99AE1]/60">Output Path</dt>
                <dd className="font-mono text-[#F5F0FC] mt-0.5 truncate">
                  {VIDEO_SPEC.outputPath}
                </dd>
              </div>
              <div>
                <dt className="text-[#B99AE1]/60">File Size</dt>
                <dd className="font-mono tabular-nums text-[#F5F0FC] mt-0.5">
                  {status ? formatBytes(status.sizeBytes) : 'Checking...'}
                </dd>
              </div>
              <div>
                <dt className="text-[#B99AE1]/60">Resolution & Rate</dt>
                <dd className="font-mono tabular-nums text-[#F5F0FC] mt-0.5">
                  {probe ? `${probe.width} × ${probe.height} @ ${probe.fps} fps` : '1080 × 1920 @ 30 fps'}
                </dd>
              </div>
              <div>
                <dt className="text-[#B99AE1]/60">Codec & Audio</dt>
                <dd className="font-mono text-[#F5F0FC] mt-0.5">
                  {probe ? `${probe.codec.toUpperCase()} / ${(probe.audioCodec ?? 'none').toUpperCase()}` : 'H264 / AAC'}
                </dd>
              </div>
            </dl>

            {status?.render.inProgress && (
              <div className="mt-4">
                <div className="flex justify-between text-xs text-[#B99AE1] mb-1.5 font-mono tabular-nums">
                  <span>{status.render.message}</span>
                  <span>{status.render.progress}%</span>
                </div>
                <div className="h-1.5 bg-[#1B1430] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#845CBC] transition-all duration-300"
                    style={{width: `${status.render.progress}%`}}
                  />
                </div>
              </div>
            )}

            {status?.render.error && (
              <p className="mt-3 text-xs text-red-400">{status.render.error}</p>
            )}

            <div className="mt-5 flex items-center gap-3">
              <button
                type="button"
                onClick={triggerRender}
                disabled={Boolean(status?.render.inProgress)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#B99AE1]/25 hover:border-[#845CBC] text-xs font-medium text-[#F5F0FC] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${status?.render.inProgress ? 'animate-spin' : ''}`}
                />
                <span>{status?.render.inProgress ? 'Rendering...' : 'Re-render MP4'}</span>
              </button>

              {mp4Ready && (
                <a
                  href="/api/video/download"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#6B3FA0] hover:bg-[#845CBC] text-xs font-semibold text-[#F5F0FC] transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Save OijiStudio_Promo_9x16.mp4</span>
                </a>
              )}
            </div>
          </div>

          {/* Storyboard Timeline */}
          <div className="py-7">
            <h2
              className="text-base font-semibold text-[#F5F0FC] mb-4"
              style={{fontFamily: "'Outfit', sans-serif"}}
            >
              Storyboard Sequence
            </h2>

            <div className="flex flex-col divide-y divide-[#B99AE1]/10">
              {STORYBOARD_SCENES.map((scene) => {
                const isCurrent = activeScene.id === scene.id;
                return (
                  <button
                    key={scene.id}
                    type="button"
                    onClick={() => jumpToFrame(scene.fromFrame)}
                    className={`py-3 px-2 -mx-2 rounded-lg flex items-baseline justify-between gap-4 text-left transition-colors cursor-pointer ${
                      isCurrent ? 'bg-[#2D1B69]/40' : 'hover:bg-[#140F24]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[#F5F0FC]">
                        {scene.number}. {scene.title}
                      </div>
                      <div className="text-xs text-[#B99AE1]/70 truncate mt-0.5">
                        {scene.caption}
                      </div>
                    </div>
                    <span className="text-xs font-mono tabular-nums text-[#B99AE1]/75 shrink-0">
                      {scene.range}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Configurable Local Audio Track */}
          <div className="pt-7">
            <div className="flex items-center justify-between gap-4 mb-4">
              <h2
                className="text-base font-semibold text-[#F5F0FC]"
                style={{fontFamily: "'Outfit', sans-serif"}}
              >
                Configurable Local Audio
              </h2>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 text-xs text-[#B99AE1] hover:text-[#F5F0FC] transition-colors cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Add Local Track</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".wav,.mp3,.ogg,.m4a,.aac"
                onChange={handleAudioUpload}
                className="hidden"
              />
            </div>

            <div className="flex flex-col gap-3">
              <select
                value={selectedAudioSrc}
                onChange={(e) => setSelectedAudioSrc(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#140F24] border border-[#B99AE1]/20 text-xs text-[#F5F0FC] focus:outline-none focus:border-[#845CBC]"
              >
                {tracks.length === 0 ? (
                  <option value={DEFAULT_AUDIO_CONFIG.localTrackPath}>
                    oijistudio_soundtrack.wav (Synthesized DSP)
                  </option>
                ) : (
                  tracks.map((track) => (
                    <option key={track.relativePath} value={track.relativePath}>
                      {track.name} ({formatBytes(track.sizeBytes)})
                    </option>
                  ))
                )}
              </select>

              <div className="flex items-center justify-between gap-4 text-xs text-[#B99AE1]/80">
                <span>Master Gain</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={audioVolume}
                  onChange={(e) => setAudioVolume(Number(e.target.value))}
                  className="w-40 accent-[#845CBC] cursor-pointer"
                />
                <span className="font-mono tabular-nums w-10 text-right">
                  {Math.round(audioVolume * 100)}%
                </span>
              </div>

              {uploadStatus && (
                <p className="text-xs text-[#B99AE1]">{uploadStatus}</p>
              )}
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}

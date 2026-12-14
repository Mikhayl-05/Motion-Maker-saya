import React, {useCallback, useMemo} from 'react';
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {
  BRAND_PALETTE,
  DEFAULT_AUDIO_CONFIG,
  SCENE_FRAMES,
} from './config/brand';
import {Lighting} from './components/Lighting';
import {GeometricObjects} from './components/GeometricObjects';
import {Particles} from './components/Particles';
import {PurpleFlashCut} from './components/Transitions';
import {Intro} from './scenes/Intro';
import {BrandReveal} from './scenes/BrandReveal';
import {Services} from './scenes/Services';
import {BrandStatement} from './scenes/BrandStatement';
import {Outro} from './scenes/Outro';

export interface OijiStudioPromoProps {
  /** Relative path under /public or URL/data URI for configurable local music */
  audioSrc?: string;
  audioVolume?: number;
  enableAudio?: boolean;
}

function resolveAudioSource(src: string): string {
  if (
    src.startsWith('http://') ||
    src.startsWith('https://') ||
    src.startsWith('data:') ||
    src.startsWith('blob:') ||
    src.startsWith('/')
  ) {
    return src;
  }
  return staticFile(src);
}

/**
 * Master 20-second (600-frame, 1080x1920 @ 30fps) composition for OijiStudio.
 * Combines procedural Three.js/R3F 3D geometry, HTML5 Canvas particles,
 * volumetric CSS/SVG lighting, custom layered SVG typography, and synthesized DSP audio.
 */
export const OijiStudioVideo: React.FC<OijiStudioPromoProps> = ({
  audioSrc = DEFAULT_AUDIO_CONFIG.localTrackPath,
  audioVolume = DEFAULT_AUDIO_CONFIG.volume,
  enableAudio = true,
}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();

  // Dynamic lighting intensity & focal vertical alignment across the 5 scenes
  const lightingIntensity = interpolate(
    frame,
    [0, 60, 120, 180, 240, 320, 390, 450, 510, 560, 600],
    [0.75, 1.05, 1.15, 1.0, 1.25, 1.35, 0.95, 1.05, 1.2, 1.32, 0.9],
    {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
  );

  const focalY = interpolate(
    frame,
    [0, 120, 240, 390, 510, 600],
    [48, 46, 40, 48, 46, 48],
    {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
  );

  const sweepProgress = interpolate(frame, [126, 175], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Subtle 3D layer opacity dimming during heavy statement typography for clean legibility
  const sculptureOpacity = interpolate(
    frame,
    [0, 15, 380, 405, 500, 525, 600],
    [0.0, 0.95, 0.95, 0.42, 0.42, 0.65, 0.55],
    {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
  );

  const resolvedAudioSrc = useMemo(
    () => (audioSrc ? resolveAudioSource(audioSrc) : ''),
    [audioSrc],
  );

  // Audio volume envelope
  const resolvedVolume = useCallback(
    (f: number) => {
      const fadeIn = interpolate(f, [0, DEFAULT_AUDIO_CONFIG.fadeInFrames], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      const fadeOut = interpolate(
        f,
        [durationInFrames - DEFAULT_AUDIO_CONFIG.fadeOutFrames, durationInFrames],
        [1, 0],
        {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
      );
      return audioVolume * Math.min(fadeIn, fadeOut);
    },
    [audioVolume, durationInFrames],
  );

  return (
    <AbsoluteFill style={{backgroundColor: BRAND_PALETTE.obsidian, overflow: 'hidden'}}>
      {/* Layer 1: Procedural Atmospheric Lighting & Architectural Coordinate Grid */}
      <Lighting
        intensity={lightingIntensity}
        focalY={focalY}
        driftSpeed={frame >= 240 && frame < 390 ? 1.65 : 1}
        sweepProgress={sweepProgress}
        showGrid
      />

      {/* Layer 2: Procedural 3D Sculpture Stage (Three.js / React Three Fiber) */}
      <GeometricObjects opacity={sculptureOpacity} />

      {/* Layer 3: Deterministic HTML5 Canvas Particle Field */}
      <Particles
        count={92}
        seed={4209}
        opacity={frame >= 390 && frame < 510 ? 0.52 : 0.88}
        speedMultiplier={frame >= 240 && frame < 390 ? 1.45 : 1}
        connectNearby
      />

      {/* Layer 4: Sequenced Storyboard Scenes */}
      <Sequence
        from={SCENE_FRAMES.intro.from}
        durationInFrames={SCENE_FRAMES.intro.duration}
        name="Scene 01 - Atmospheric Intro"
      >
        <Intro />
      </Sequence>

      <Sequence
        from={SCENE_FRAMES.brandReveal.from}
        durationInFrames={SCENE_FRAMES.brandReveal.duration}
        name="Scene 02 - Brand Reveal"
      >
        <BrandReveal />
      </Sequence>

      <Sequence
        from={SCENE_FRAMES.services.from}
        durationInFrames={SCENE_FRAMES.services.duration}
        name="Scene 03 - Creative Capabilities"
      >
        <Services />
      </Sequence>

      <Sequence
        from={SCENE_FRAMES.brandStatement.from}
        durationInFrames={SCENE_FRAMES.brandStatement.duration}
        name="Scene 04 - Brand Statement"
      >
        <BrandStatement />
      </Sequence>

      <Sequence
        from={SCENE_FRAMES.outro.from}
        durationInFrames={SCENE_FRAMES.outro.duration}
        name="Scene 05 - Final Brand Frame"
      >
        <Outro />
      </Sequence>

      {/* Layer 5: Luminous Purple Transition Accents at Scene Cuts */}
      <PurpleFlashCut peakFrame={120} durationFrames={16} />
      <PurpleFlashCut peakFrame={240} durationFrames={16} />
      <PurpleFlashCut peakFrame={390} durationFrames={16} />
      <PurpleFlashCut peakFrame={510} durationFrames={16} />

      {/* Layer 6: Configurable Synthesized Studio Audio */}
      {enableAudio && resolvedAudioSrc && (
        <Audio src={resolvedAudioSrc} volume={resolvedVolume} />
      )}
    </AbsoluteFill>
  );
};

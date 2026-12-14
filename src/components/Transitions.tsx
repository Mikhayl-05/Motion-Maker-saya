import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {BRAND_PALETTE} from '../config/brand';

interface SceneEnvelopeProps {
  children: React.ReactNode;
  fadeInFrames?: number;
  fadeOutFrames?: number;
  scaleIn?: boolean;
}

/**
 * Wraps each scene with smooth frame-accurate entry/exit luminance & subtle Z-scale transitions.
 */
export const SceneEnvelope: React.FC<SceneEnvelopeProps> = ({
  children,
  fadeInFrames = 14,
  fadeOutFrames = 14,
  scaleIn = true,
}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();

  const enterOpacity =
    fadeInFrames > 0
      ? interpolate(frame, [0, fadeInFrames], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : 1;

  const exitOpacity =
    fadeOutFrames > 0
      ? interpolate(
          frame,
          [durationInFrames - fadeOutFrames, durationInFrames],
          [1, 0],
          {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          },
        )
      : 1;

  const opacity = Math.min(enterOpacity, exitOpacity);

  const scale = scaleIn
    ? interpolate(frame, [0, Math.max(1, fadeInFrames + 10)], [1.03, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : 1;

  return (
    <AbsoluteFill
      style={{
        opacity,
        transform: `scale(${scale})`,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

interface PurpleFlashCutProps {
  /** Frame relative to parent at which the luminous cut peaks */
  peakFrame: number;
  durationFrames?: number;
}

/**
 * Brief radial amethyst/silk flare bridging major scene cuts.
 */
export const PurpleFlashCut: React.FC<PurpleFlashCutProps> = ({
  peakFrame,
  durationFrames = 18,
}) => {
  const frame = useCurrentFrame();
  const half = durationFrames / 2;
  const dist = Math.abs(frame - peakFrame);
  if (dist > half) return null;

  const progress = 1 - dist / half;
  const alpha = progress * progress * 0.42;

  return (
    <AbsoluteFill
      style={{
        pointerEvents: 'none',
        background: `radial-gradient(circle 780px at 50% 50%, rgba(245,240,252,${alpha}) 0%, rgba(185,154,225,${alpha * 0.72}) 32%, rgba(107,63,160,${alpha * 0.35}) 58%, rgba(9,7,15,0) 80%)`,
        mixBlendMode: 'screen',
      }}
    />
  );
};

interface IrisCurtainProps {
  progress: number; // 0 = closed, 1 = open
}

export const IrisCurtain: React.FC<IrisCurtainProps> = ({progress}) => {
  const radius = interpolate(progress, [0, 1], [0, 140], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  return (
    <AbsoluteFill
      style={{
        pointerEvents: 'none',
        background: BRAND_PALETTE.obsidian,
        WebkitMaskImage: `radial-gradient(circle at 50% 50%, transparent ${radius}%, black ${radius + 6}%)`,
        maskImage: `radial-gradient(circle at 50% 50%, transparent ${radius}%, black ${radius + 6}%)`,
      }}
    />
  );
};

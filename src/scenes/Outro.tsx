import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {BRAND_PALETTE} from '../config/brand';
import {OijiWordmark} from '../components/Typography';
import {SceneEnvelope} from '../components/Transitions';

/**
 * SCENE 05 — FINAL BRAND FRAME (17–20s, 90 frames)
 * Presents the OijiStudio wordmark + "CREATIVE DIGITAL STUDIO" subtitle
 * over an elegant animated purple luminous visual.
 */
export const Outro: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();

  const bloom = spring({
    frame,
    fps,
    config: {damping: 22, stiffness: 65},
  });

  const outerRadius = interpolate(bloom, [0, 1], [220, 440]);
  const midRadius = interpolate(bloom, [0, 1], [140, 310]);
  const waveShift = interpolate(frame, [0, 90], [0, 28]);

  // Subtle fade to deep obsidian on the very last 6 frames for clean loop/end
  const tailFade = interpolate(frame, [82, 90], [1, 0.92], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <SceneEnvelope fadeInFrames={14} fadeOutFrames={0} scaleIn={false}>
      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          opacity: tailFade,
        }}
      >
        {/* Elegant Animated Purple Aura Visual */}
        <svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
          }}
        >
          <defs>
            <radialGradient id="outroBloom" cx="50%" cy="48%" r="52%">
              <stop offset="0%" stopColor={BRAND_PALETTE.luminousViolet} stopOpacity="0.46" />
              <stop offset="40%" stopColor={BRAND_PALETTE.electricPlum} stopOpacity="0.26" />
              <stop offset="75%" stopColor={BRAND_PALETTE.deepIndigo} stopOpacity="0.1" />
              <stop offset="100%" stopColor={BRAND_PALETTE.obsidian} stopOpacity="0" />
            </radialGradient>
            <linearGradient id="outroRibbon" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={BRAND_PALETTE.electricPlum} stopOpacity="0" />
              <stop offset="50%" stopColor={BRAND_PALETTE.lavenderMist} stopOpacity="0.55" />
              <stop offset="100%" stopColor={BRAND_PALETTE.electricPlum} stopOpacity="0" />
            </linearGradient>
          </defs>

          <circle cx="540" cy="920" r="560" fill="url(#outroBloom)" />

          {/* Expanding concentric purple harmonics */}
          <circle
            cx="540"
            cy="920"
            r={outerRadius}
            fill="none"
            stroke={BRAND_PALETTE.lavenderMist}
            strokeOpacity="0.26"
            strokeWidth="1.5"
          />
          <circle
            cx="540"
            cy="920"
            r={midRadius}
            fill="none"
            stroke={BRAND_PALETTE.luminousViolet}
            strokeOpacity="0.34"
            strokeWidth="1.5"
            strokeDasharray="8 12"
            transform={`rotate(${waveShift} 540 920)`}
          />

          {/* Flowing lower purple horizon sine curve */}
          <path
            d={`M 0 1560 Q 270 ${1490 + Math.sin(frame * 0.06) * 28} 540 1560 T 1080 1560`}
            fill="none"
            stroke="url(#outroRibbon)"
            strokeWidth="2"
          />
          <path
            d={`M 0 1605 Q 270 ${1665 - Math.cos(frame * 0.05) * 26} 540 1605 T 1080 1605`}
            fill="none"
            stroke="url(#outroRibbon)"
            strokeWidth="1.4"
            opacity="0.7"
          />
        </svg>

        {/* Contrast backdrop for crisp final lockup */}
        <div
          style={{
            position: 'absolute',
            width: 940,
            height: 540,
            borderRadius: '50%',
            background:
              'radial-gradient(ellipse at center, rgba(9,7,15,0.78) 0%, rgba(9,7,15,0.34) 58%, rgba(9,7,15,0) 80%)',
          }}
        />

        {/* Final OijiStudio Wordmark + Subtitle */}
        <div style={{position: 'relative', zIndex: 2}}>
          <OijiWordmark
            delay={4}
            scale={1.04}
            showEmblem
            showSubtitle
            subtitleText="CREATIVE DIGITAL STUDIO"
            mode="static-final"
          />
        </div>
      </AbsoluteFill>
    </SceneEnvelope>
  );
};

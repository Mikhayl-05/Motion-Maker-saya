import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {BRAND_PALETTE} from '../config/brand';
import {OijiWordmark} from '../components/Typography';
import {SceneEnvelope} from '../components/Transitions';

/**
 * SCENE 02 — BRAND REVEAL (4–8s, 120 frames)
 * Layered SVG typography, dimensional motion, orbital vector geometry, and custom OijiStudio wordmark.
 */
export const BrandReveal: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();

  const auraSpring = spring({
    frame,
    fps,
    config: {damping: 20, stiffness: 75},
  });

  const orbitA = interpolate(frame, [0, 120], [0, 42]);
  const orbitB = interpolate(frame, [0, 120], [35, -28]);
  const ringScale = interpolate(auraSpring, [0, 1], [0.78, 1]);
  const ringOpacity = interpolate(frame, [4, 24, 102, 120], [0, 0.85, 0.85, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <SceneEnvelope fadeInFrames={12} fadeOutFrames={14}>
      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        {/* Procedural SVG concentric orbital halo */}
        <svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            opacity: ringOpacity,
          }}
        >
          <defs>
            <radialGradient id="revealHalo" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={BRAND_PALETTE.luminousViolet} stopOpacity="0.34" />
              <stop offset="55%" stopColor={BRAND_PALETTE.deepIndigo} stopOpacity="0.16" />
              <stop offset="100%" stopColor={BRAND_PALETTE.obsidian} stopOpacity="0" />
            </radialGradient>
          </defs>

          <circle cx="540" cy="940" r="460" fill="url(#revealHalo)" />

          <g transform={`translate(540 940) scale(${ringScale})`}>
            <circle
              r="340"
              fill="none"
              stroke={BRAND_PALETTE.lavenderMist}
              strokeOpacity="0.28"
              strokeWidth="1.4"
              strokeDasharray="4 14"
              transform={`rotate(${orbitA})`}
            />
            <ellipse
              rx="430"
              ry="175"
              fill="none"
              stroke={BRAND_PALETTE.luminousViolet}
              strokeOpacity="0.4"
              strokeWidth="1.6"
              transform={`rotate(${orbitB})`}
            />
            <ellipse
              rx="430"
              ry="175"
              fill="none"
              stroke={BRAND_PALETTE.electricPlum}
              strokeOpacity="0.3"
              strokeWidth="1.2"
              transform={`rotate(${-orbitB + 60})`}
            />
          </g>
        </svg>

        {/* Radial scrim ensuring crystal-clear wordmark readability */}
        <div
          style={{
            position: 'absolute',
            width: 960,
            height: 520,
            borderRadius: '50%',
            background:
              'radial-gradient(ellipse at center, rgba(9,7,15,0.78) 0%, rgba(9,7,15,0.36) 56%, rgba(9,7,15,0) 80%)',
          }}
        />

        {/* Custom Layered SVG OijiStudio Wordmark */}
        <div style={{position: 'relative', zIndex: 2}}>
          <OijiWordmark delay={8} scale={1.06} showEmblem mode="reveal" />
        </div>
      </AbsoluteFill>
    </SceneEnvelope>
  );
};

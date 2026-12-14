import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {BRAND_PALETTE} from '../config/brand';

interface LightingProps {
  /** Intensity multiplier for the atmospheric purple blooms (0..1.5) */
  intensity?: number;
  /** Vertical focal position percentage (0..100) */
  focalY?: number;
  /** Horizontal drift speed multiplier */
  driftSpeed?: number;
  /** Optional diagonal light sweep progress (0..1) */
  sweepProgress?: number;
  /** Show architectural hairline vignette grid */
  showGrid?: boolean;
}

/**
 * Procedural atmospheric lighting rig built purely with deterministic CSS radial gradients,
 * SVG architectural hairlines, and frame-interpolated volumetric sweeps.
 */
export const Lighting: React.FC<LightingProps> = ({
  intensity = 1,
  focalY = 48,
  driftSpeed = 1,
  sweepProgress = 0,
  showGrid = true,
}) => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const phase = frame * 0.025 * driftSpeed;
  const orb1X = 50 + Math.sin(phase) * 14;
  const orb1Y = focalY + Math.cos(phase * 0.8) * 6;
  const orb2X = 50 + Math.cos(phase * 0.7 + 1.4) * 20;
  const orb2Y = focalY + 14 + Math.sin(phase * 0.9) * 8;

  const pulse = 0.88 + 0.12 * Math.sin(frame * 0.055);
  const coreAlpha = Math.min(0.95, 0.58 * intensity * pulse);
  const haloAlpha = Math.min(0.85, 0.36 * intensity * pulse);

  const sweepX = interpolate(sweepProgress, [0, 1], [-65, 165], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const sweepOpacity = interpolate(
    sweepProgress,
    [0, 0.2, 0.8, 1],
    [0, 0.35, 0.35, 0],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    },
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor: BRAND_PALETTE.obsidian,
        pointerEvents: 'none',
        overflow: 'hidden',
      }}
    >
      {/* Deep ambient base wash */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 95% 75% at 50% ${focalY}%, ${BRAND_PALETTE.deepIndigo} 0%, #160E2E 42%, ${BRAND_PALETTE.obsidian} 88%)`,
          opacity: 0.92 * Math.min(1.15, intensity),
        }}
      />

      {/* Primary procedural amethyst bloom */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `radial-gradient(circle 680px at ${orb1X}% ${orb1Y}%, rgba(107, 63, 160, ${coreAlpha}) 0%, rgba(74, 44, 138, ${haloAlpha}) 38%, rgba(9, 7, 15, 0) 74%)`,
          mixBlendMode: 'screen',
        }}
      />

      {/* Secondary lavender rim glow */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `radial-gradient(circle 520px at ${orb2X}% ${orb2Y}%, rgba(185, 154, 225, ${0.26 * intensity}) 0%, rgba(132, 92, 188, ${0.14 * intensity}) 44%, rgba(9, 7, 15, 0) 75%)`,
          mixBlendMode: 'screen',
        }}
      />

      {/* Subtle architectural coordinate grid */}
      {showGrid && (
        <svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          style={{
            position: 'absolute',
            inset: 0,
            opacity: 0.14 * Math.min(1.2, intensity),
          }}
        >
          <defs>
            <radialGradient id="oijiGridMask" cx="50%" cy={`${focalY}%`} r="52%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
              <stop offset="65%" stopColor="#FFFFFF" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </radialGradient>
            <mask id="oijiGridFade">
              <rect width={width} height={height} fill="url(#oijiGridMask)" />
            </mask>
          </defs>
          <g mask="url(#oijiGridFade)" stroke={BRAND_PALETTE.lavenderMist} strokeWidth="1">
            {[180, 360, 540, 720, 900].map((x) => (
              <line key={`vx-${x}`} x1={x} y1={0} x2={x} y2={height} strokeOpacity={x === 540 ? 0.45 : 0.22} />
            ))}
            {[240, 480, 720, 960, 1200, 1440, 1680].map((y) => (
              <line key={`hy-${y}`} x1={0} y1={y} x2={width} y2={y} strokeOpacity={y === 960 ? 0.45 : 0.22} />
            ))}
          </g>
        </svg>
      )}

      {/* Optional cinematic anamorphic light sweep */}
      {sweepOpacity > 0.005 && (
        <div
          style={{
            position: 'absolute',
            inset: '-20%',
            background: `linear-gradient(112deg, rgba(185,154,225,0) 38%, rgba(185,154,225,${sweepOpacity}) 50%, rgba(245,240,252,${sweepOpacity * 0.7}) 52%, rgba(132,92,188,0) 64%)`,
            transform: `translateX(${sweepX}%)`,
            mixBlendMode: 'screen',
          }}
        />
      )}

      {/* Edge cinematic vignette */}
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(ellipse 88% 82% at 50% 50%, rgba(9,7,15,0) 52%, rgba(9,7,15,0.72) 100%)',
        }}
      />
    </AbsoluteFill>
  );
};

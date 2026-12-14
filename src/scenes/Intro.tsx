import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {BRAND_PALETTE} from '../config/brand';
import {KineticLine} from '../components/Typography';
import {SceneEnvelope} from '../components/Transitions';

/**
 * SCENE 01 — ATMOSPHERIC INTRO (0–4s, 120 frames)
 * Dark environment with procedural purple lighting, geometric SVG framing,
 * 3D monolith depth, and kinetic reveal of "IDEAS DESERVE MORE."
 */
export const Intro: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();

  const frameEntrance = spring({
    frame,
    fps,
    config: {damping: 24, stiffness: 80},
  });

  const lineDraw = interpolate(frame, [6, 54], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const ruleExpand = interpolate(frame, [18, 56], [0, 260], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const ringRotate = interpolate(frame, [0, 120], [0, 24]);

  return (
    <SceneEnvelope fadeInFrames={10} fadeOutFrames={14}>
      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        {/* Procedural SVG geometric prism framing */}
        <svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            opacity: interpolate(frameEntrance, [0, 1], [0, 0.72]),
          }}
        >
          <defs>
            <linearGradient id="introFrameGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={BRAND_PALETTE.lavenderMist} stopOpacity="0.55" />
              <stop offset="50%" stopColor={BRAND_PALETTE.luminousViolet} stopOpacity="0.2" />
              <stop offset="100%" stopColor={BRAND_PALETTE.electricPlum} stopOpacity="0.65" />
            </linearGradient>
          </defs>

          {/* Outer chamfered architectural frame */}
          <polygon
            points="120,160 960,160 1000,200 1000,1720 960,1760 120,1760 80,1720 80,200"
            fill="none"
            stroke="url(#introFrameGrad)"
            strokeWidth="1.5"
            strokeDasharray="5100"
            strokeDashoffset={5100 * lineDraw}
          />

          {/* Orbital geometric rings */}
          <g transform={`rotate(${ringRotate} 540 960)`}>
            <circle
              cx="540"
              cy="960"
              r="380"
              fill="none"
              stroke={BRAND_PALETTE.lavenderMist}
              strokeOpacity="0.22"
              strokeWidth="1.2"
              strokeDasharray="12 18"
            />
            <polygon
              points="540,510 920,960 540,1410 160,960"
              fill="none"
              stroke={BRAND_PALETTE.luminousViolet}
              strokeOpacity="0.3"
              strokeWidth="1.2"
              strokeDasharray="2400"
              strokeDashoffset={2400 * lineDraw}
            />
          </g>
        </svg>

        {/* Soft contrast radial scrim behind center typography */}
        <div
          style={{
            position: 'absolute',
            width: 860,
            height: 620,
            borderRadius: '50%',
            background:
              'radial-gradient(ellipse at center, rgba(9,7,15,0.72) 0%, rgba(9,7,15,0.32) 55%, rgba(9,7,15,0) 78%)',
          }}
        />

        {/* Hero Typography Lockup */}
        <div
          style={{
            position: 'relative',
            zIndex: 2,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 8,
            padding: '0 72px',
          }}
        >
          <KineticLine
            text="IDEAS"
            delay={12}
            fontSize={122}
            fontWeight={700}
            letterSpacing="-0.03em"
            lineHeight={0.98}
          />
          <KineticLine
            text="DESERVE"
            delay={22}
            fontSize={122}
            fontWeight={700}
            letterSpacing="-0.03em"
            lineHeight={0.98}
          />
          <KineticLine
            text="MORE."
            delay={32}
            fontSize={132}
            fontWeight={800}
            letterSpacing="-0.03em"
            lineHeight={0.98}
            accentWord="MORE."
          />

          {/* Expanding precision purple divider */}
          <div
            style={{
              marginTop: 36,
              width: ruleExpand,
              height: 2,
              background: `linear-gradient(90deg, transparent, ${BRAND_PALETTE.lavenderMist}, transparent)`,
              opacity: interpolate(frame, [20, 42], [0, 0.9], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              }),
            }}
          />
        </div>
      </AbsoluteFill>
    </SceneEnvelope>
  );
};

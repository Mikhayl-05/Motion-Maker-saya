import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {BRAND_PALETTE} from '../config/brand';
import {KineticLine} from '../components/Typography';
import {SceneEnvelope} from '../components/Transitions';

/**
 * SCENE 04 — BRAND STATEMENT (13–17s, 120 frames)
 * Strong editorial typography composition:
 * "TRANSFORMING IDEAS INTO DIGITAL EXPERIENCES."
 */
export const BrandStatement: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();

  const bracketSpring = spring({
    frame: Math.max(0, frame - 6),
    fps,
    config: {damping: 24, stiffness: 90},
  });

  const bracketWidth = interpolate(bracketSpring, [0, 1], [0, 160]);
  const framePulse = 0.42 + 0.18 * Math.sin(frame * 0.06);

  return (
    <SceneEnvelope fadeInFrames={14} fadeOutFrames={14}>
      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        {/* Architectural SVG light pillars & horizon accent */}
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
            <linearGradient id="pillarGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={BRAND_PALETTE.lavenderMist} stopOpacity="0" />
              <stop offset="50%" stopColor={BRAND_PALETTE.lavenderMist} stopOpacity={framePulse} />
              <stop offset="100%" stopColor={BRAND_PALETTE.lavenderMist} stopOpacity="0" />
            </linearGradient>
          </defs>

          <line x1="96" y1="360" x2="96" y2="1560" stroke="url(#pillarGrad)" strokeWidth="1.5" />
          <line x1="984" y1="360" x2="984" y2="1560" stroke="url(#pillarGrad)" strokeWidth="1.5" />
        </svg>

        {/* Deep obsidian contrast veil behind the 5-line statement */}
        <div
          style={{
            position: 'absolute',
            width: 960,
            height: 880,
            borderRadius: '50%',
            background:
              'radial-gradient(ellipse at center, rgba(9,7,15,0.84) 0%, rgba(9,7,15,0.52) 56%, rgba(9,7,15,0) 82%)',
          }}
        />

        {/* Editorial Typographic Stack */}
        <div
          style={{
            position: 'relative',
            zIndex: 2,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            padding: '0 84px',
            gap: 6,
          }}
        >
          <div
            style={{
              width: bracketWidth,
              height: 2,
              marginBottom: 34,
              background: `linear-gradient(90deg, transparent, ${BRAND_PALETTE.lavenderMist}, transparent)`,
            }}
          />

          <KineticLine
            text="TRANSFORMING"
            delay={6}
            fontSize={86}
            fontWeight={600}
            letterSpacing="0.02em"
            lineHeight={1.06}
            color={BRAND_PALETTE.lavenderMist}
          />
          <KineticLine
            text="IDEAS INTO"
            delay={14}
            fontSize={96}
            fontWeight={700}
            letterSpacing="-0.02em"
            lineHeight={1.06}
          />
          <KineticLine
            text="DIGITAL"
            delay={22}
            fontSize={120}
            fontWeight={800}
            letterSpacing="-0.03em"
            lineHeight={1.02}
            accentWord="DIGITAL"
          />
          <KineticLine
            text="EXPERIENCES."
            delay={30}
            fontSize={106}
            fontWeight={800}
            letterSpacing="-0.03em"
            lineHeight={1.04}
          />

          <div
            style={{
              width: bracketWidth,
              height: 2,
              marginTop: 34,
              background: `linear-gradient(90deg, transparent, ${BRAND_PALETTE.luminousViolet}, transparent)`,
            }}
          />
        </div>
      </AbsoluteFill>
    </SceneEnvelope>
  );
};

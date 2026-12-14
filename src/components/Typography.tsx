import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {BRAND_PALETTE} from '../config/brand';

interface KineticLineProps {
  text: string;
  delay?: number;
  fontSize?: number;
  fontWeight?: number;
  color?: string;
  letterSpacing?: string;
  lineHeight?: number;
  align?: 'center' | 'left' | 'right';
  accentWord?: string;
}

/**
 * Masked vertical kinetic text reveal with deterministic Remotion spring physics.
 */
export const KineticLine: React.FC<KineticLineProps> = ({
  text,
  delay = 0,
  fontSize = 84,
  fontWeight = 700,
  color = BRAND_PALETTE.silkWhite,
  letterSpacing = '-0.03em',
  lineHeight = 1.05,
  align = 'center',
  accentWord,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const progress = spring({
    frame: Math.max(0, frame - delay),
    fps,
    config: {
      damping: 22,
      mass: 0.9,
      stiffness: 110,
    },
  });

  const translateY = interpolate(progress, [0, 1], [68, 0]);
  const opacity = interpolate(frame - delay, [0, 10], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const renderContent = () => {
    if (!accentWord || !text.includes(accentWord)) {
      return text;
    }
    const parts = text.split(accentWord);
    return (
      <>
        {parts[0]}
        <span
          style={{
            background: `linear-gradient(135deg, ${BRAND_PALETTE.silkWhite} 0%, ${BRAND_PALETTE.lavenderMist} 55%, ${BRAND_PALETTE.luminousViolet} 100%)`,
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            textShadow: 'none',
          }}
        >
          {accentWord}
        </span>
        {parts.slice(1).join(accentWord)}
      </>
    );
  };

  return (
    <div
      style={{
        overflow: 'hidden',
        paddingBottom: 8,
        paddingTop: 4,
        textAlign: align,
      }}
    >
      <div
        style={{
          fontFamily: "'Outfit', 'Plus Jakarta Sans', system-ui, sans-serif",
          fontSize,
          fontWeight,
          color,
          letterSpacing,
          lineHeight,
          transform: `translate3d(0, ${translateY}px, 0)`,
          opacity,
          textShadow: '0 10px 40px rgba(9, 7, 15, 0.72)',
          willChange: 'transform, opacity',
        }}
      >
        {renderContent()}
      </div>
    </div>
  );
};

interface OijiWordmarkProps {
  /** Local frame inside the current scene */
  delay?: number;
  scale?: number;
  showSubtitle?: boolean;
  subtitleText?: string;
  showEmblem?: boolean;
  mode?: 'reveal' | 'static-final';
}

/**
 * Custom layered SVG + dimensional typography lockup for OijiStudio.
 * Combines a procedural geometric SVG emblem, outline stroke-draw pass,
 * dimensional amethyst depth layer, and luminous silk-white foreground wordmark.
 */
export const OijiWordmark: React.FC<OijiWordmarkProps> = ({
  delay = 0,
  scale = 1,
  showSubtitle = false,
  subtitleText = 'CREATIVE DIGITAL STUDIO',
  showEmblem = true,
  mode = 'reveal',
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const localFrame = Math.max(0, frame - delay);

  const entrance = spring({
    frame: localFrame,
    fps,
    config: {damping: 20, mass: 1, stiffness: 95},
  });

  const ringDraw = interpolate(localFrame, [0, 32], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const strokeDraw = interpolate(localFrame, [4, 34], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const fillOpacity =
    mode === 'static-final'
      ? interpolate(localFrame, [0, 18], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : interpolate(localFrame, [16, 36], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });

  const depthOffset = interpolate(entrance, [0, 1], [18, 6]);
  const wordmarkTracking = interpolate(entrance, [0, 1], [0.06, -0.025]);
  const shimmerPos = interpolate(localFrame, [24, 72], [-40, 140], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const subtitleProgress = spring({
    frame: Math.max(0, localFrame - 18),
    fps,
    config: {damping: 22, mass: 0.85, stiffness: 100},
  });

  const ruleWidth = interpolate(subtitleProgress, [0, 1], [0, 140]);
  const emblemRotation = interpolate(localFrame, [0, 120], [-28, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const ringCircumference = 2 * Math.PI * 58;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        transform: `scale(${scale})`,
      }}
    >
      {/* Procedural SVG Geometric Prism Mark */}
      {showEmblem && (
        <div
          style={{
            marginBottom: 42,
            opacity: interpolate(localFrame, [0, 14], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            }),
            transform: `scale(${interpolate(entrance, [0, 1], [0.84, 1])})`,
          }}
        >
          <svg width="160" height="160" viewBox="0 0 160 160" fill="none">
            <defs>
              <linearGradient id="oijiRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={BRAND_PALETTE.silkWhite} />
                <stop offset="50%" stopColor={BRAND_PALETTE.lavenderMist} />
                <stop offset="100%" stopColor={BRAND_PALETTE.electricPlum} />
              </linearGradient>
              <linearGradient id="oijiCoreGrad" x1="20%" y1="0%" x2="80%" y2="100%">
                <stop offset="0%" stopColor={BRAND_PALETTE.lavenderMist} stopOpacity="0.95" />
                <stop offset="100%" stopColor={BRAND_PALETTE.amethyst} stopOpacity="0.85" />
              </linearGradient>
            </defs>

            {/* Outer precision circle */}
            <circle
              cx="80"
              cy="80"
              r="58"
              stroke="url(#oijiRingGrad)"
              strokeWidth="2.5"
              strokeDasharray={ringCircumference}
              strokeDashoffset={ringCircumference * ringDraw}
              transform={`rotate(${emblemRotation - 90} 80 80)`}
            />

            {/* Inner offset architectural ellipse */}
            <ellipse
              cx="80"
              cy="80"
              rx="42"
              ry="24"
              stroke={BRAND_PALETTE.lavenderMist}
              strokeOpacity="0.7"
              strokeWidth="1.75"
              strokeDasharray="240"
              strokeDashoffset={240 * ringDraw}
              transform={`rotate(${-35 + emblemRotation * 0.5} 80 80)`}
            />

            {/* Central diamond aperture */}
            <polygon
              points="80,44 108,80 80,116 52,80"
              stroke={BRAND_PALETTE.silkWhite}
              strokeWidth="1.75"
              fill="url(#oijiCoreGrad)"
              fillOpacity={fillOpacity * 0.25}
              strokeDasharray="220"
              strokeDashoffset={220 * strokeDraw}
            />

            {/* Luminous center focal dot */}
            <circle
              cx="80"
              cy="80"
              r="5.5"
              fill={BRAND_PALETTE.silkWhite}
              opacity={fillOpacity}
            />
          </svg>
        </div>
      )}

      {/* Layered Dimensional Wordmark */}
      <div
        style={{
          position: 'relative',
          width: 900,
          height: 170,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <svg
          width="900"
          height="170"
          viewBox="0 0 900 170"
          style={{overflow: 'visible'}}
        >
          <defs>
            <linearGradient id="oijiWordFill" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={BRAND_PALETTE.silkWhite} />
              <stop offset="55%" stopColor={BRAND_PALETTE.silkWhite} />
              <stop offset="100%" stopColor={BRAND_PALETTE.lavenderMist} />
            </linearGradient>
            <linearGradient id="oijiSweep" x1={`${shimmerPos - 25}%`} y1="0%" x2={`${shimmerPos + 25}%`} y2="100%">
              <stop offset="0%" stopColor={BRAND_PALETTE.silkWhite} stopOpacity="0" />
              <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.85" />
              <stop offset="100%" stopColor={BRAND_PALETTE.silkWhite} stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Layer 1: Deep indigo dimensional shadow */}
          <text
            x="450"
            y="112"
            textAnchor="middle"
            fill={BRAND_PALETTE.deepIndigo}
            opacity={fillOpacity * 0.85}
            transform={`translate(${depthOffset * 0.8}, ${depthOffset * 1.4})`}
            style={{
              fontFamily: "'Outfit', sans-serif",
              fontSize: 126,
              fontWeight: 700,
              letterSpacing: `${wordmarkTracking}em`,
            }}
          >
            OijiStudio
          </text>

          {/* Layer 2: Mid luminous violet echo */}
          <text
            x="450"
            y="112"
            textAnchor="middle"
            fill={BRAND_PALETTE.electricPlum}
            opacity={fillOpacity * 0.55}
            transform={`translate(${depthOffset * 0.4}, ${depthOffset * 0.7})`}
            style={{
              fontFamily: "'Outfit', sans-serif",
              fontSize: 126,
              fontWeight: 700,
              letterSpacing: `${wordmarkTracking}em`,
            }}
          >
            OijiStudio
          </text>

          {/* Layer 3: Animated vector outline trace */}
          <text
            x="450"
            y="112"
            textAnchor="middle"
            fill="none"
            stroke={BRAND_PALETTE.lavenderMist}
            strokeWidth="2.2"
            strokeDasharray="680"
            strokeDashoffset={680 * strokeDraw}
            opacity={mode === 'static-final' ? 0.35 : 0.9}
            style={{
              fontFamily: "'Outfit', sans-serif",
              fontSize: 126,
              fontWeight: 700,
              letterSpacing: `${wordmarkTracking}em`,
            }}
          >
            OijiStudio
          </text>

          {/* Layer 4: Silk-white primary typography */}
          <text
            x="450"
            y="112"
            textAnchor="middle"
            fill="url(#oijiWordFill)"
            opacity={fillOpacity}
            style={{
              fontFamily: "'Outfit', sans-serif",
              fontSize: 126,
              fontWeight: 700,
              letterSpacing: `${wordmarkTracking}em`,
            }}
          >
            OijiStudio
          </text>

          {/* Layer 5: Specular light sweep over wordmark */}
          <text
            x="450"
            y="112"
            textAnchor="middle"
            fill="url(#oijiSweep)"
            opacity={fillOpacity * 0.7}
            style={{
              fontFamily: "'Outfit', sans-serif",
              fontSize: 126,
              fontWeight: 700,
              letterSpacing: `${wordmarkTracking}em`,
            }}
          >
            OijiStudio
          </text>
        </svg>
      </div>

      {/* Optional Subtitle Lockup */}
      {showSubtitle && (
        <div
          style={{
            marginTop: 28,
            display: 'flex',
            alignItems: 'center',
            gap: 24,
            opacity: interpolate(subtitleProgress, [0, 1], [0, 1]),
            transform: `translate3d(0, ${interpolate(subtitleProgress, [0, 1], [18, 0])}px, 0)`,
          }}
        >
          <div
            style={{
              width: ruleWidth,
              height: 1.5,
              background: `linear-gradient(90deg, transparent, ${BRAND_PALETTE.lavenderMist})`,
            }}
          />
          <span
            style={{
              fontFamily: "'Plus Jakarta Sans', sans-serif",
              fontSize: 24,
              fontWeight: 600,
              letterSpacing: '0.38em',
              color: BRAND_PALETTE.lavenderMist,
              whiteSpace: 'nowrap',
            }}
          >
            {subtitleText}
          </span>
          <div
            style={{
              width: ruleWidth,
              height: 1.5,
              background: `linear-gradient(270deg, transparent, ${BRAND_PALETTE.lavenderMist})`,
            }}
          />
        </div>
      )}
    </div>
  );
};

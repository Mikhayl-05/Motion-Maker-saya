import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {BRAND_PALETTE} from '../config/brand';
import {SceneEnvelope} from '../components/Transitions';

interface BeatSpec {
  word: string;
  start: number;
  end: number;
  index: number;
}

const BEATS: BeatSpec[] = [
  {word: 'DESIGN.', start: 0, end: 50, index: 0},
  {word: 'CREATE.', start: 50, end: 100, index: 1},
  {word: 'INNOVATE.', start: 100, end: 150, index: 2},
];

/**
 * Procedural SVG geometric composition unique to each beat.
 */
const BeatVectorArtwork: React.FC<{beatIndex: number; localFrame: number}> = ({
  beatIndex,
  localFrame,
}) => {
  const rot = interpolate(localFrame, [0, 50], [0, 36]);
  const expand = interpolate(localFrame, [0, 18], [0.7, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  if (beatIndex === 0) {
    // DESIGN.: Architectural golden-ratio grid + nested squares
    return (
      <g transform={`translate(540 820) scale(${expand}) rotate(${rot * 0.45})`}>
        {[260, 200, 140, 80].map((size, idx) => (
          <rect
            key={size}
            x={-size}
            y={-size}
            width={size * 2}
            height={size * 2}
            fill="none"
            stroke={idx % 2 === 0 ? BRAND_PALETTE.lavenderMist : BRAND_PALETTE.luminousViolet}
            strokeOpacity={0.38 - idx * 0.05}
            strokeWidth="1.5"
            transform={`rotate(${idx * 15 + rot * 0.4})`}
          />
        ))}
        <circle
          r="260"
          fill="none"
          stroke={BRAND_PALETTE.silkWhite}
          strokeOpacity="0.22"
          strokeWidth="1.2"
          strokeDasharray="6 12"
        />
      </g>
    );
  }

  if (beatIndex === 1) {
    // CREATE.: Dynamic generative concentric ellipses & prism petals
    return (
      <g transform={`translate(540 820) scale(${expand})`}>
        {[0, 30, 60, 90, 120, 150].map((angle, idx) => (
          <ellipse
            key={angle}
            rx="290"
            ry="110"
            fill="none"
            stroke={idx % 2 === 0 ? BRAND_PALETTE.lavenderMist : BRAND_PALETTE.electricPlum}
            strokeOpacity="0.34"
            strokeWidth="1.6"
            transform={`rotate(${angle + rot * 0.8})`}
          />
        ))}
        <polygon
          points="0,-240 208,120 -208,120"
          fill="none"
          stroke={BRAND_PALETTE.silkWhite}
          strokeOpacity="0.32"
          strokeWidth="1.5"
          transform={`rotate(${-rot * 0.6})`}
        />
      </g>
    );
  }

  // INNOVATE.: High-velocity octagonal burst & converging vectors
  const spokes = Array.from({length: 12}, (_, i) => (i / 12) * Math.PI * 2);
  return (
    <g transform={`translate(540 820) scale(${expand}) rotate(${rot * 0.7})`}>
      {spokes.map((ang, idx) => {
        const x1 = Math.cos(ang) * 90;
        const y1 = Math.sin(ang) * 90;
        const x2 = Math.cos(ang) * 320;
        const y2 = Math.sin(ang) * 320;
        return (
          <line
            key={idx}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={BRAND_PALETTE.lavenderMist}
            strokeOpacity="0.35"
            strokeWidth="1.5"
          />
        );
      })}
      <circle
        r="210"
        fill="none"
        stroke={BRAND_PALETTE.luminousViolet}
        strokeOpacity="0.45"
        strokeWidth="2"
      />
      <circle
        r="320"
        fill="none"
        stroke={BRAND_PALETTE.silkWhite}
        strokeOpacity="0.25"
        strokeWidth="1.2"
        strokeDasharray="10 14"
      />
    </g>
  );
};

/**
 * SCENE 03 — CREATIVE CAPABILITIES (8–13s, 150 frames)
 * Dynamic procedural showcase presenting "DESIGN.", "CREATE.", "INNOVATE."
 */
export const Services: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();

  const activeBeat =
    BEATS.find((b) => frame >= b.start && frame < b.end) ?? BEATS[BEATS.length - 1];
  const localFrame = frame - activeBeat.start;
  const beatDuration = activeBeat.end - activeBeat.start;

  const enterSpring = spring({
    frame: localFrame,
    fps,
    config: {damping: 18, mass: 0.85, stiffness: 150},
  });

  const exitOpacity = interpolate(
    localFrame,
    [beatDuration - 10, beatDuration],
    [1, 0],
    {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
  );
  const enterOpacity = interpolate(localFrame, [0, 8], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const opacity = Math.min(enterOpacity, exitOpacity);

  const translateY = interpolate(enterSpring, [0, 1], [72, 0]);
  const scale = interpolate(enterSpring, [0, 1], [0.92, 1]);

  // Kinetic progress bar across the 3 beats
  const progressRatio = interpolate(frame, [0, 150], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <SceneEnvelope fadeInFrames={10} fadeOutFrames={12}>
      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        {/* Procedural SVG geometric choreography synced to active beat */}
        <svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          style={{
            position: 'absolute',
            inset: 0,
            opacity: opacity * 0.9,
            pointerEvents: 'none',
          }}
        >
          <BeatVectorArtwork beatIndex={activeBeat.index} localFrame={localFrame} />
        </svg>

        {/* Lower-center editorial scrim for razor-sharp typographic contrast */}
        <div
          style={{
            position: 'absolute',
            bottom: 300,
            width: 920,
            height: 360,
            borderRadius: '50%',
            background:
              'radial-gradient(ellipse at center, rgba(9,7,15,0.82) 0%, rgba(9,7,15,0.42) 55%, rgba(9,7,15,0) 78%)',
          }}
        />

        {/* Beat Typography Lockup (anchored cleanly below 3D centerpiece) */}
        <div
          style={{
            position: 'absolute',
            bottom: 390,
            left: 0,
            right: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            opacity,
            transform: `translate3d(0, ${translateY}px, 0) scale(${scale})`,
          }}
        >
          <div
            style={{
              fontFamily: "'Outfit', sans-serif",
              fontSize: 138,
              fontWeight: 800,
              letterSpacing: '-0.03em',
              lineHeight: 0.95,
              background: `linear-gradient(135deg, ${BRAND_PALETTE.silkWhite} 20%, ${BRAND_PALETTE.lavenderMist} 95%)`,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              filter: 'drop-shadow(0 16px 36px rgba(9, 7, 15, 0.85))',
            }}
          >
            {activeBeat.word}
          </div>

          {/* Minimal beat progression indicator */}
          <div
            style={{
              marginTop: 42,
              display: 'flex',
              alignItems: 'center',
              gap: 18,
            }}
          >
            {BEATS.map((b) => {
              const isActive = b.index === activeBeat.index;
              return (
                <div
                  key={b.word}
                  style={{
                    width: isActive ? 56 : 18,
                    height: 3,
                    borderRadius: 2,
                    backgroundColor: isActive
                      ? BRAND_PALETTE.silkWhite
                      : BRAND_PALETTE.luminousViolet,
                    opacity: isActive ? 0.95 : 0.35,
                  }}
                />
              );
            })}
          </div>
        </div>

        {/* Continuous bottom hairline sweep */}
        <div
          style={{
            position: 'absolute',
            bottom: 180,
            left: 140,
            right: 140,
            height: 1,
            backgroundColor: 'rgba(185, 154, 225, 0.16)',
          }}
        >
          <div
            style={{
              width: `${progressRatio * 100}%`,
              height: '100%',
              background: `linear-gradient(90deg, ${BRAND_PALETTE.electricPlum}, ${BRAND_PALETTE.silkWhite})`,
            }}
          />
        </div>
      </AbsoluteFill>
    </SceneEnvelope>
  );
};

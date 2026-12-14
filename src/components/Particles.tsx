import React, {useEffect, useMemo, useRef} from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {BRAND_PALETTE} from '../config/brand';
import {createSeededRandom, seededRange} from '../utils/random';

interface ParticleSpec {
  x0: number;
  y0: number;
  z: number; // depth layer 0.2..1.0
  radius: number;
  vx: number;
  vy: number;
  phase: number;
  twinkleSpeed: number;
  color: string;
  hasCrosshair: boolean;
}

interface ParticlesProps {
  count?: number;
  seed?: number;
  opacity?: number;
  speedMultiplier?: number;
  connectNearby?: boolean;
}

const PARTICLE_COLORS = [
  BRAND_PALETTE.lavenderMist,
  BRAND_PALETTE.luminousViolet,
  BRAND_PALETTE.silkWhite,
  BRAND_PALETTE.electricPlum,
];

/**
 * Deterministic frame-accurate HTML5 Canvas particle system.
 * Computes every particle position analytically from `frame` so renders are 100% reproducible.
 */
export const Particles: React.FC<ParticlesProps> = ({
  count = 88,
  seed = 4209,
  opacity = 0.85,
  speedMultiplier = 1,
  connectNearby = true,
}) => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const particles = useMemo<ParticleSpec[]>(() => {
    const rand = createSeededRandom(seed);
    return Array.from({length: count}, (_, i) => {
      const z = seededRange(rand, 0.25, 1.0);
      return {
        x0: rand() * width,
        y0: rand() * height,
        z,
        radius: seededRange(rand, 1.1, 3.6) * z,
        vx: seededRange(rand, -0.35, 0.35) * z,
        vy: seededRange(rand, -0.95, -0.25) * z,
        phase: rand() * Math.PI * 2,
        twinkleSpeed: seededRange(rand, 0.04, 0.11),
        color: PARTICLE_COLORS[i % PARTICLE_COLORS.length],
        hasCrosshair: i % 11 === 0 && z > 0.72,
      };
    });
  }, [count, seed, width, height]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, width, height);
    if (opacity <= 0.001) return;

    const t = frame * speedMultiplier;
    const coords: Array<{x: number; y: number; z: number; alpha: number}> = [];

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const swayX = Math.sin(t * 0.028 + p.phase) * 26 * p.z;
      const swayY = Math.cos(t * 0.021 + p.phase) * 14 * p.z;

      let x = (p.x0 + p.vx * t + swayX) % width;
      let y = (p.y0 + p.vy * t + swayY) % height;
      if (x < 0) x += width;
      if (y < 0) y += height;

      const twinkle = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(frame * p.twinkleSpeed + p.phase));
      const alpha = opacity * twinkle * (0.35 + 0.65 * p.z);

      coords.push({x, y, z: p.z, alpha});

      // Soft outer halo
      const haloRadius = p.radius * 4.5;
      const grad = ctx.createRadialGradient(x, y, 0, x, y, haloRadius);
      grad.addColorStop(0, p.color);
      grad.addColorStop(1, 'rgba(9, 7, 15, 0)');
      ctx.globalAlpha = alpha * 0.32;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, haloRadius, 0, Math.PI * 2);
      ctx.fill();

      // Crisp particle core
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(x, y, p.radius, 0, Math.PI * 2);
      ctx.fill();

      // Precision reticle star on select foreground particles
      if (p.hasCrosshair) {
        ctx.globalAlpha = alpha * 0.65;
        ctx.strokeStyle = BRAND_PALETTE.silkWhite;
        ctx.lineWidth = 1;
        const arm = p.radius * 4.2;
        ctx.beginPath();
        ctx.moveTo(x - arm, y);
        ctx.lineTo(x + arm, y);
        ctx.moveTo(x, y - arm);
        ctx.lineTo(x, y + arm);
        ctx.stroke();
      }
    }

    // Subtle constellation links between nearby foreground particles
    if (connectNearby) {
      ctx.lineWidth = 0.9;
      for (let i = 0; i < coords.length; i++) {
        const a = coords[i];
        if (a.z < 0.62) continue;
        for (let j = i + 1; j < coords.length; j++) {
          const b = coords[j];
          if (b.z < 0.62) continue;
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < 190 * 190) {
            const distFactor = 1 - Math.sqrt(distSq) / 190;
            ctx.globalAlpha = Math.min(a.alpha, b.alpha) * distFactor * 0.24;
            ctx.strokeStyle = BRAND_PALETTE.lavenderMist;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }
    }

    ctx.globalAlpha = 1;
  }, [frame, particles, width, height, opacity, speedMultiplier, connectNearby]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
      }}
    />
  );
};

import React, {useEffect, useMemo} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {BRAND_PALETTE} from '../config/brand';
import {createSeededRandom, seededRange} from '../utils/random';

/**
 * Generates procedural studio environment reflections via Three.js RoomEnvironment
 * so metallic and glass surfaces catch realistic specular highlights.
 */
const StudioEnvironment: React.FC = () => {
  const {gl, scene} = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = new RoomEnvironment();
    const renderTarget = pmrem.fromScene(env, 0.04);
    scene.environment = renderTarget.texture;

    return () => {
      scene.environment = null;
      renderTarget.dispose();
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  return null;
};

const CAMERA_CONFIG = {
  fov: 42,
  near: 0.1,
  far: 100,
  position: [0, 0, 7.2] as [number, number, number],
};

const GL_CONFIG = {
  antialias: true,
  alpha: true,
  powerPreference: 'high-performance' as const,
  toneMapping: THREE.ACESFilmicToneMapping,
  toneMappingExposure: 1.15,
};

/**
 * Composite 7-part procedural 3D centerpiece + orbiting crystal lattice.
 * Every transform is computed deterministically from Remotion's current frame.
 */
const ProceduralSculpture: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {camera} = useThree();

  // 1. Custom beveled octagonal prism via ExtrudeGeometry
  const prismGeo = useMemo(() => {
    const shape = new THREE.Shape();
    const sides = 8;
    const radius = 0.85;
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2 + Math.PI / 8;
      const x = Math.cos(a) * radius;
      const y = Math.sin(a) * radius;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 1.5,
      bevelEnabled: true,
      bevelThickness: 0.16,
      bevelSize: 0.14,
      bevelSegments: 4,
    });
    geo.center();
    return geo;
  }, []);

  // 2. Sculpted polar spire caps via LatheGeometry
  const spireGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.42, 0.0),
      new THREE.Vector2(0.32, 0.22),
      new THREE.Vector2(0.14, 0.56),
      new THREE.Vector2(0.0, 0.92),
    ];
    return new THREE.LatheGeometry(pts, 24);
  }, []);

  // 3. Outer & inner gimbal rings + architectural torus knot
  const outerRingGeo = useMemo(() => new THREE.TorusGeometry(2.05, 0.042, 20, 120), []);
  const innerRingGeo = useMemo(() => new THREE.TorusGeometry(1.52, 0.032, 16, 96), []);
  const knotGeo = useMemo(() => new THREE.TorusKnotGeometry(1.12, 0.075, 160, 24, 2, 3), []);
  const facetGeo = useMemo(() => new THREE.OctahedronGeometry(0.14, 0), []);

  useEffect(() => {
    return () => {
      prismGeo.dispose();
      spireGeo.dispose();
      outerRingGeo.dispose();
      innerRingGeo.dispose();
      knotGeo.dispose();
      facetGeo.dispose();
    };
  }, [prismGeo, spireGeo, outerRingGeo, innerRingGeo, knotGeo, facetGeo]);

  // Deterministic orbital satellites
  const satellites = useMemo(() => {
    const rand = createSeededRandom(9017);
    return Array.from({length: 18}, (_, i) => ({
      radius: seededRange(rand, 2.35, 3.35),
      angleOffset: (i / 18) * Math.PI * 2 + seededRange(rand, -0.15, 0.15),
      yAmp: seededRange(rand, -0.95, 0.95),
      speed: seededRange(rand, 0.008, 0.022),
      scale: seededRange(rand, 0.65, 1.35),
    }));
  }, []);

  // Scene-by-scene deterministic camera choreography
  const camY = interpolate(
    frame,
    [0, 120, 240, 390, 510, 600],
    [-0.35, 0.15, 0.0, 0.25, -0.15, 0.0],
    {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
  );
  const camX = interpolate(
    frame,
    [0, 120, 240, 315, 390, 510, 600],
    [0.45, 0.0, -0.35, 0.42, 0.0, -0.2, 0.0],
    {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
  );
  const camZ = interpolate(
    frame,
    [0, 120, 240, 390, 510, 600],
    [7.2, 6.2, 7.6, 5.8, 7.8, 7.0],
    {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
  );

  camera.position.set(camX, camY, camZ);
  camera.lookAt(0, 0, 0);

  // Beat-reactive sculptural expansion during Scene 03 (frames 240..390)
  const beat1 = spring({frame: Math.max(0, frame - 242), fps, config: {damping: 16, stiffness: 120}});
  const beat2 = spring({frame: Math.max(0, frame - 292), fps, config: {damping: 16, stiffness: 120}});
  const beat3 = spring({frame: Math.max(0, frame - 342), fps, config: {damping: 16, stiffness: 120}});
  const settle4 = spring({frame: Math.max(0, frame - 392), fps, config: {damping: 24, stiffness: 80}});

  const explodeOffset =
    interpolate(beat1, [0, 1], [0, 0.55]) +
    interpolate(beat2, [0, 1], [0, 0.35]) -
    interpolate(beat3, [0, 1], [0, 0.25]) -
    interpolate(settle4, [0, 1], [0, 0.65]);

  // Overall sculpture scale modulation so typography always breathes cleanly
  const masterScale = interpolate(
    frame,
    [0, 110, 130, 230, 250, 380, 400, 505, 525, 600],
    [0.95, 1.04, 0.78, 0.84, 1.08, 1.12, 0.72, 0.76, 0.88, 0.92],
    {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
  );

  // Knot prominence in Scene 03 ("CREATIVE CAPABILITIES")
  const knotScale = interpolate(
    frame,
    [225, 252, 380, 410],
    [0.001, 1.0, 1.0, 0.001],
    {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
  );

  const coreRotY = frame * 0.011 + beat1 * 0.6 + beat2 * 0.8 + beat3 * 1.0;
  const coreRotX = Math.sin(frame * 0.015) * 0.28 + 0.32;

  return (
    <>
      <StudioEnvironment />
      <fogExp2 attach="fog" args={[BRAND_PALETTE.obsidian, 0.055]} />

      {/* Warm/cool 3-point + purple rim studio rig */}
      <hemisphereLight args={[BRAND_PALETTE.lavenderMist, '#120826', 0.85]} />
      <directionalLight position={[5, 7, 6]} intensity={2.1} color={BRAND_PALETTE.silkWhite} />
      <pointLight position={[-4.5, 2.5, 3.5]} intensity={18} distance={16} color={BRAND_PALETTE.luminousViolet} />
      <pointLight position={[4.0, -3.5, -2.5]} intensity={22} distance={18} color={BRAND_PALETTE.electricPlum} />
      <pointLight position={[0, 4.5, -4.5]} intensity={16} distance={16} color={BRAND_PALETTE.lavenderMist} />

      <group scale={masterScale} position={[0, 0.15, 0]}>
        {/* Part 1: Central beveled octagonal obsidian-amethyst core */}
        <mesh geometry={prismGeo} rotation={[coreRotX, coreRotY, frame * 0.004]}>
          <meshPhysicalMaterial
            color={BRAND_PALETTE.deepIndigo}
            emissive={BRAND_PALETTE.deepIndigo}
            emissiveIntensity={0.32}
            metalness={0.86}
            roughness={0.18}
            clearcoat={1}
            clearcoatRoughness={0.1}
          />
        </mesh>

        {/* Part 2 & 3: Top and bottom sculpted polar spires */}
        <mesh
          geometry={spireGeo}
          position={[0, 1.05 + explodeOffset * 0.9, 0]}
          rotation={[0, coreRotY * 1.3, 0]}
        >
          <meshStandardMaterial
            color={BRAND_PALETTE.lavenderMist}
            emissive={BRAND_PALETTE.amethyst}
            emissiveIntensity={0.28}
            metalness={0.94}
            roughness={0.12}
          />
        </mesh>
        <mesh
          geometry={spireGeo}
          position={[0, -1.05 - explodeOffset * 0.9, 0]}
          rotation={[Math.PI, -coreRotY * 1.3, 0]}
        >
          <meshStandardMaterial
            color={BRAND_PALETTE.lavenderMist}
            emissive={BRAND_PALETTE.amethyst}
            emissiveIntensity={0.28}
            metalness={0.94}
            roughness={0.12}
          />
        </mesh>

        {/* Part 4: Outer metallic gimbal ring */}
        <mesh
          geometry={outerRingGeo}
          rotation={[Math.PI * 0.36 + frame * 0.008, frame * 0.012, 0.2]}
          scale={1 + explodeOffset * 0.25}
        >
          <meshStandardMaterial
            color={BRAND_PALETTE.silkWhite}
            emissive={BRAND_PALETTE.electricPlum}
            emissiveIntensity={0.22}
            metalness={0.96}
            roughness={0.09}
          />
        </mesh>

        {/* Part 5: Inner amethyst ring */}
        <mesh
          geometry={innerRingGeo}
          rotation={[-Math.PI * 0.28 - frame * 0.01, -frame * 0.014, 0.65]}
          scale={1 + explodeOffset * 0.18}
        >
          <meshStandardMaterial
            color={BRAND_PALETTE.luminousViolet}
            emissive={BRAND_PALETTE.luminousViolet}
            emissiveIntensity={0.35}
            metalness={0.82}
            roughness={0.26}
          />
        </mesh>

        {/* Part 6: Procedural TorusKnot kinetic ribbon (Scene 03 showcase) */}
        {knotScale > 0.01 && (
          <mesh
            geometry={knotGeo}
            scale={knotScale * (1 + explodeOffset * 0.2)}
            rotation={[frame * 0.018, frame * 0.022, frame * 0.009]}
          >
            <meshPhysicalMaterial
              color={BRAND_PALETTE.lavenderMist}
              emissive={BRAND_PALETTE.electricPlum}
              emissiveIntensity={0.45}
              metalness={0.88}
              roughness={0.14}
              clearcoat={0.9}
            />
          </mesh>
        )}

        {/* Part 7: Deterministic orbital facet satellites */}
        {satellites.map((sat, idx) => {
          const theta = sat.angleOffset + frame * sat.speed;
          const r = sat.radius + explodeOffset * 0.8;
          const x = Math.cos(theta) * r;
          const z = Math.sin(theta) * r;
          const y = Math.sin(theta * 2 + idx) * sat.yAmp;
          return (
            <mesh
              key={idx}
              geometry={facetGeo}
              position={[x, y, z]}
              rotation={[frame * 0.02 + idx, frame * 0.015, 0]}
              scale={sat.scale}
            >
              <meshStandardMaterial
                color={idx % 2 === 0 ? BRAND_PALETTE.silkWhite : BRAND_PALETTE.lavenderMist}
                emissive={BRAND_PALETTE.luminousViolet}
                emissiveIntensity={0.45}
                metalness={0.9}
                roughness={0.18}
              />
            </mesh>
          );
        })}
      </group>
    </>
  );
};

const MemoizedThreeStage: React.FC<{width: number; height: number}> = React.memo(
  ({width, height}) => (
    <ThreeCanvas
      width={width}
      height={height}
      dpr={1}
      camera={CAMERA_CONFIG}
      gl={GL_CONFIG}
    >
      <ProceduralSculpture />
    </ThreeCanvas>
  ),
);

interface GeometricObjectsProps {
  opacity?: number;
}

/**
 * Full-frame Remotion ThreeCanvas housing the deterministic procedural 3D sculpture stage.
 */
export const GeometricObjects: React.FC<GeometricObjectsProps> = ({opacity = 1}) => {
  const {width, height} = useVideoConfig();

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        opacity,
        pointerEvents: 'none',
      }}
    >
      <MemoizedThreeStage width={width} height={height} />
    </div>
  );
};

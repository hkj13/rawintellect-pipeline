// 3D layers for DatanerdzAI reels: a slow, lit field of brand-coloured shapes behind the
// graphics, and an extruded 3D version of the logo for the end card.
// Every motion is driven by useCurrentFrame(), as Remotion's 3D rules require.
import {ThreeCanvas} from '@remotion/three';
import React, {useEffect, useMemo, useState} from 'react';
import {continueRender, delayRender, random, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';

const ORANGE = '#FB4625';

type Variant = {seed: number; count: number; spin: number; dolly: number; tilt: number};
const VARIANTS: Record<string, Variant> = {
  house: {seed: 1, count: 14, spin: 1, dolly: 1, tilt: 0.1},
  boombap: {seed: 2, count: 12, spin: -0.8, dolly: 0.6, tilt: -0.08},
  emotive: {seed: 3, count: 9, spin: 0.5, dolly: 0.4, tilt: 0.05},
  pop: {seed: 4, count: 16, spin: 1.2, dolly: 0.8, tilt: 0.12},
  ticking: {seed: 5, count: 12, spin: -1, dolly: 1.1, tilt: -0.1},
  synthwave: {seed: 6, count: 15, spin: 0.9, dolly: 1.3, tilt: 0.15},
  lofi: {seed: 7, count: 10, spin: 0.4, dolly: 0.5, tilt: 0.04},
  cinematic: {seed: 8, count: 13, spin: 0.7, dolly: 1.2, tilt: 0.08},
  smooth: {seed: 1, count: 12, spin: 0.6, dolly: 0.7, tilt: 0.06},
  tech: {seed: 9, count: 14, spin: 0.8, dolly: 0.9, tilt: 0.1},
};

const Shape: React.FC<{i: number; seed: number; frame: number; spin: number}> = ({i, seed, frame, spin}) => {
  const r = (k: string) => random(`${seed}-${i}-${k}`);
  const kind = Math.floor(r('k') * 4);
  const pos: [number, number, number] = [(r('x') - 0.5) * 9, (r('y') - 0.5) * 15, -2 - r('z') * 10];
  const s = 0.35 + r('s') * 0.9;
  const t = frame / 30;
  const rot: [number, number, number] = [r('a') * 6 + t * 0.15 * spin, r('b') * 6 + t * 0.22 * spin, r('c') * 6];
  const bob = Math.sin(t * 0.6 + i) * 0.25;
  const orange = r('o') < 0.45;
  const mat = orange ? (
    <meshPhysicalMaterial color={ORANGE} roughness={0.28} metalness={0.15} clearcoat={1} clearcoatRoughness={0.2} emissive={ORANGE} emissiveIntensity={0.08} />
  ) : r('w') < 0.5 ? (
    <meshPhysicalMaterial color="#2a2a2a" roughness={0.35} metalness={0.6} clearcoat={0.6} />
  ) : (
    <meshPhysicalMaterial color="#e9e9e9" roughness={0.25} metalness={0.05} clearcoat={1} />
  );
  return (
    <mesh position={[pos[0], pos[1] + bob, pos[2]]} rotation={rot} scale={s}>
      {kind === 0 && <boxGeometry args={[1, 1, 1]} />}
      {kind === 1 && <sphereGeometry args={[0.6, 48, 48]} />}
      {kind === 2 && <torusGeometry args={[0.55, 0.2, 32, 64]} />}
      {kind === 3 && <octahedronGeometry args={[0.7, 0]} />}
      {mat}
    </mesh>
  );
};

// Full-frame 3D backdrop. `dim` darkens it so foreground text always reads.
export const Field3D: React.FC<{variant: string; dim?: number}> = ({variant, dim = 0.55}) => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const v = VARIANTS[variant] ?? VARIANTS.house;
  const t = frame / 30;
  const camZ = 9 - t * 0.12 * v.dolly;
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <ThreeCanvas width={width} height={height} camera={{fov: 50, position: [0, 0, 9], near: 0.1, far: 60}}>
        <CameraRig z={camZ} tilt={v.tilt * Math.sin(t * 0.25)} pan={Math.sin(t * 0.15) * 0.4} />
        <color attach="background" args={['#141414']} />
        <fog attach="fog" args={['#141414', 7, 19]} />
        <ambientLight intensity={0.35} />
        <directionalLight position={[4, 6, 6]} intensity={1.4} color="#ffffff" />
        <pointLight position={[-5, -3, 2]} intensity={40} color={ORANGE} distance={20} />
        <pointLight position={[5, 4, -4]} intensity={25} color="#ff9a7a" distance={20} />
        {Array.from({length: v.count}).map((_, i) => (
          <Shape key={i} i={i} seed={v.seed} frame={frame} spin={v.spin} />
        ))}
      </ThreeCanvas>
      <div style={{position: 'absolute', inset: 0, background: `rgba(20,20,20,${dim})`}} />
    </div>
  );
};

const CameraRig: React.FC<{z: number; tilt: number; pan: number}> = ({z, tilt, pan}) => {
  return <perspectiveCamera position={[pan, 0, z]} rotation={[tilt, pan * 0.05, 0]} />;
};

// Load a texture before the frame renders.
const useTexture = (src: string) => {
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  const [handle] = useState(() => delayRender(`texture ${src}`));
  useEffect(() => {
    new THREE.TextureLoader().load(
      src,
      (t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 8;
        setTex(t);
        continueRender(handle);
      },
      undefined,
      () => continueRender(handle),
    );
  }, [src, handle]);
  return tex;
};

// The logo mark as a solid: the PNG is stacked in thin layers, darker towards the back,
// which reads as an extruded 3D badge when it turns.
export const Logo3D: React.FC<{progress: number; turn: number; width?: number; height?: number}> = ({progress, turn, width = 1080, height = 900}) => {
  const dn = useTexture(staticFile('dnz-brand/mark-dn-white.png'));
  const chev = useTexture(staticFile('dnz-brand/mark-chevron.png'));
  const layers = 22;
  const depth = 0.42;
  const w = 6.2;
  const h = w * (850 / 1560);
  const planes = useMemo(() => Array.from({length: layers}, (_, i) => i), []);
  if (!dn || !chev) return null;
  return (
    <ThreeCanvas flat width={width} height={height} camera={{fov: 35, position: [0, 0, 11]}}>
      <ambientLight intensity={1} />
      <group rotation={[0.08 * Math.sin(turn * 2), turn, 0]} scale={0.6 + 0.4 * progress} position={[0, 0, 0]}>
        {planes.map((i) => {
          const z = -i * (depth / layers);
          const front = i === 0;
          const shade = front ? 1 : 0.32 - (i / layers) * 0.18;
          return (
            <group key={i} position={[0, 0, z]}>
              <mesh>
                <planeGeometry args={[w, h]} />
                <meshBasicMaterial map={dn} transparent alphaTest={0.4} color={new THREE.Color(shade, shade, shade)} side={THREE.DoubleSide} />
              </mesh>
              <mesh position={[0, 0, 0.001]}>
                <planeGeometry args={[w, h]} />
                <meshBasicMaterial map={chev} transparent alphaTest={0.4} color={front ? new THREE.Color(1, 1, 1) : new THREE.Color(shade * 1.3, shade * 0.5, shade * 0.4)} side={THREE.DoubleSide} />
              </mesh>
            </group>
          );
        })}
      </group>
    </ThreeCanvas>
  );
};

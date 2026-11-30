import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { Center, Environment, Lightformer, useGLTF } from '@react-three/drei';

const MODEL_URL = '/models/logo.glb';
const SPIN_DURATION_MS = 500;
const MAX_LOOK_Y = 0.31; // ~17.8 deg
const MAX_LOOK_X = 0.24; // ~13.8 deg

function LogoMesh({ pointerRef, nearRef, hoveredRef, spinRef, onReady }) {
  // useDraco=false avoids any external gstatic CDN fetch; useMeshopt=true uses bundled MeshoptDecoder.
  const { scene } = useGLTF(MODEL_URL, false, true);
  const clonedScene = useMemo(() => scene.clone(true), [scene]);

  const groupRef = useRef(null);
  const rimLightRef = useRef(null);
  const readyNotifiedRef = useRef(false);

  useEffect(() => {
    let rafId = 0;
    if (!readyNotifiedRef.current && onReady) {
      rafId = requestAnimationFrame(() => {
        if (!readyNotifiedRef.current) {
          readyNotifiedRef.current = true;
          onReady();
        }
      });
    }
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [onReady]);

  useFrame((state, rawDelta) => {
    const group = groupRef.current;
    if (!group) return;

    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const spin = spinRef.current;

    if (spin && spin.active) {
      if (spin.startRotY === null) {
        spin.startRotY = group.rotation.y;
        spin.startRotX = group.rotation.x;
      }
      const p = Math.min(1, (performance.now() - spin.startTime) / SPIN_DURATION_MS);
      // Cubic ease-out for crisp Nintendo 3DS-style celebratory 360° spin
      const eased = 1 - Math.pow(1 - p, 3);
      group.rotation.y = spin.startRotY + eased * Math.PI * 2;
      group.rotation.x = THREE.MathUtils.lerp(spin.startRotX, 0, eased);
      group.position.y = Math.sin(p * Math.PI) * 0.14;

      const spinScale = 1 + Math.sin(p * Math.PI) * 0.12;
      group.scale.setScalar(spinScale);

      if (rimLightRef.current) {
        rimLightRef.current.intensity = THREE.MathUtils.damp(
          rimLightRef.current.intensity,
          1.9,
          12,
          delta
        );
      }
      return;
    }

    const pointer = pointerRef.current;
    const isNear = nearRef.current;
    const isHovered = hoveredRef.current;

    // Gentle idle float + soft ambient sway when pointer is idle or absent
    const idleFloatY = Math.sin(t * 1.15) * 0.08;
    const idleRotY = Math.sin(t * 0.55) * 0.12;
    const idleRotX = Math.cos(t * 0.4) * 0.035;

    const targetRotY = pointer.active ? pointer.x * MAX_LOOK_Y : idleRotY;
    const targetRotX = pointer.active ? -pointer.y * MAX_LOOK_X : idleRotX;
    const targetFloatY = idleFloatY + (isNear ? 0.07 : 0);
    const targetScale = isHovered ? 1.05 : isNear ? 1.02 : 1;

    // Soft damping so look-at trails smoothly and eases gently back to center
    const rotDamp = pointer.active ? 5.2 : 3.4;
    group.rotation.y = THREE.MathUtils.damp(group.rotation.y, targetRotY, rotDamp, delta);
    group.rotation.x = THREE.MathUtils.damp(group.rotation.x, targetRotX, rotDamp, delta);
    group.position.y = THREE.MathUtils.damp(group.position.y, targetFloatY, 5, delta);

    const nextScale = THREE.MathUtils.damp(group.scale.x, targetScale, 8, delta);
    group.scale.setScalar(nextScale);

    if (rimLightRef.current) {
      const targetIntensity = isHovered ? 1.65 : isNear ? 1.25 : 0.85;
      rimLightRef.current.intensity = THREE.MathUtils.damp(
        rimLightRef.current.intensity,
        targetIntensity,
        6,
        delta
      );
    }
  });

  return (
    <>
      <ambientLight intensity={0.85} color="#FFFBF4" />
      <directionalLight position={[4, 6, 8]} intensity={1.75} color="#FFF8EC" />
      <directionalLight
        ref={rimLightRef}
        position={[-5, 3, 5]}
        intensity={0.85}
        color="#F6BEA8"
      />
      {/* Procedural studio reflections (baked once, zero external HDR fetches) */}
      <Environment resolution={128} frames={1}>
        <Lightformer
          form="rect"
          intensity={2.2}
          color="#FFFBF4"
          position={[0, 4, 4]}
          scale={[6, 3, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="circle"
          intensity={1.4}
          color="#F7C7B2"
          position={[-4, 1, 3]}
          scale={3}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.0}
          color="#D8E5D7"
          position={[4, -2, 3]}
          scale={[4, 4, 1]}
          target={[0, 0, 0]}
        />
      </Environment>

      <group ref={groupRef}>
        <Center>
          <primitive object={clonedScene} />
        </Center>
      </group>
    </>
  );
}

export default function Logo3DCanvas({
  pointerRef,
  nearRef,
  hoveredRef,
  spinRef,
  isActive,
  onReady,
  onContextLost,
}) {
  return (
    <Canvas
      dpr={[1, 2]}
      frameloop={isActive ? 'always' : 'demand'}
      camera={{ position: [0, 0, 8.2], fov: 35, near: 0.1, far: 50 }}
      gl={{
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.15,
      }}
      style={{ width: '100%', height: '100%', display: 'block', pointerEvents: 'none' }}
      onCreated={({ gl }) => {
        const canvas = gl.domElement;
        const handleLost = (e) => {
          e.preventDefault();
          if (onContextLost) onContextLost();
        };
        canvas.addEventListener('webglcontextlost', handleLost, { once: true });
      }}
    >
      <LogoMesh
        pointerRef={pointerRef}
        nearRef={nearRef}
        hoveredRef={hoveredRef}
        spinRef={spinRef}
        onReady={onReady}
      />
    </Canvas>
  );
}

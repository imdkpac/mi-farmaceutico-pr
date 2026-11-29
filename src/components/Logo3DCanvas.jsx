import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { Center, Environment, Lightformer, useGLTF } from '@react-three/drei';

const MODEL_URL = '/models/logo.glb';

function LogoMesh({ pointerRef, hoveredRef, pressedRef, onReady }) {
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
    const isHovered = hoveredRef.current;
    const isPressed = pressedRef.current;

    // Gentle idle rotation and float
    const idleRotY = Math.sin(t * 0.65) * 0.2;
    const idleRotX = Math.cos(t * 0.45) * 0.05;
    const idleFloatY = Math.sin(t * 1.15) * 0.09;

    // Desktop hover tilts subtly toward the cursor
    const targetRotY = isHovered
      ? idleRotY * 0.25 + pointerRef.current.x * 0.42
      : idleRotY;
    const targetRotX = isHovered
      ? -pointerRef.current.y * 0.3
      : idleRotX;

    const targetScale = isPressed ? 0.93 : isHovered ? 1.04 : 1;

    group.rotation.y = THREE.MathUtils.damp(group.rotation.y, targetRotY, 7, delta);
    group.rotation.x = THREE.MathUtils.damp(group.rotation.x, targetRotX, 7, delta);
    group.position.y = THREE.MathUtils.damp(group.position.y, idleFloatY, 5, delta);

    const nextScale = THREE.MathUtils.damp(group.scale.x, targetScale, 16, delta);
    group.scale.setScalar(nextScale);

    if (rimLightRef.current) {
      const targetIntensity = isHovered ? 1.55 : 0.85;
      rimLightRef.current.intensity = THREE.MathUtils.damp(
        rimLightRef.current.intensity,
        targetIntensity,
        7,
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
  hoveredRef,
  pressedRef,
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
        hoveredRef={hoveredRef}
        pressedRef={pressedRef}
        onReady={onReady}
      />
    </Canvas>
  );
}

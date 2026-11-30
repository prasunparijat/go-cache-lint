import React, { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Text, Line } from '@react-three/drei';
import * as THREE from 'three';
import { CacheBucket } from '../types';

interface Props {
  caches: CacheBucket[];
}

const CacheNode3D: React.FC<{
  position: [number, number, number];
  name: string;
  hasHazard: boolean;
}> = ({ position, name, hasHazard }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  useFrame((_, delta) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += delta * 0.4;
    }
  });

  return (
    <group position={position}>
      <mesh ref={meshRef}>
        <octahedronGeometry args={[0.7, 0]} />
        <meshStandardMaterial
          color={hasHazard ? '#e11d48' : '#10b981'}
          roughness={0.25}
          metalness={0.15}
        />
      </mesh>
      <Text position={[0, 1.15, 0]} fontSize={0.28} color="#0f172a" anchorX="center">
        {name}
      </Text>
    </group>
  );
};

export const Topology3DView: React.FC<Props> = ({ caches }) => {
  return (
    <div className="h-full w-full bg-slate-50 relative">
      <div className="absolute top-3 left-3 z-10 bg-white/90 backdrop-blur border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-600">
        3D Cache Topology · Drag to orbit, scroll to zoom
      </div>
      <Canvas camera={{ position: [0, 3, 8], fov: 50 }}>
        <ambientLight intensity={0.8} />
        <directionalLight position={[5, 8, 5]} intensity={1.1} />
        <OrbitControls enableDamping />

        {caches.map((c, idx) => {
          const angle = (idx / Math.max(caches.length, 1)) * Math.PI * 2;
          const x = Math.cos(angle) * 3;
          const z = Math.sin(angle) * 3;
          const hasHazard = c.unprotectedWriters.length > 0;
          return (
            <React.Fragment key={c.name}>
              <CacheNode3D position={[x, 0, z]} name={c.name} hasHazard={hasHazard} />
              <Line
                points={[
                  [0, 0, 0],
                  [x, 0, z],
                ]}
                color={hasHazard ? '#e11d48' : '#94a3b8'}
                lineWidth={1.5}
              />
            </React.Fragment>
          );
        })}
      </Canvas>
    </div>
  );
};

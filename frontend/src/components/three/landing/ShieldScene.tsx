import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import * as THREE from 'three'

type ShieldSceneProps = {
  reducedMotion: boolean
}

function createShieldGeometry() {
  const shape = new THREE.Shape()
  shape.moveTo(0, 1.42)
  shape.bezierCurveTo(0.56, 1.34, 1.04, 1.0, 1.16, 0.4)
  shape.lineTo(1.16, -0.18)
  shape.bezierCurveTo(1.1, -0.84, 0.62, -1.28, 0, -1.56)
  shape.bezierCurveTo(-0.62, -1.28, -1.1, -0.84, -1.16, -0.18)
  shape.lineTo(-1.16, 0.4)
  shape.bezierCurveTo(-1.04, 1.0, -0.56, 1.34, 0, 1.42)

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.2,
    bevelEnabled: true,
    bevelSize: 0.055,
    bevelThickness: 0.055,
    bevelSegments: 4,
    steps: 1,
  })
  geometry.center()
  return geometry
}

function ShieldParticles() {
  const pointsRef = useRef<THREE.Points>(null)
  const positions = useMemo(() => {
    const array = new Float32Array(64 * 3)
    let seed = 421
    const random = () => {
      seed = (seed * 16807) % 2147483647
      return (seed - 1) / 2147483646
    }
    for (let index = 0; index < 64; index += 1) {
      const angle = random() * Math.PI * 2
      const radius = 1.45 + random() * 0.8
      array[index * 3] = Math.cos(angle) * radius
      array[index * 3 + 1] = (random() - 0.5) * 2.4
      array[index * 3 + 2] = Math.sin(angle) * radius * 0.45
    }
    return array
  }, [])

  useFrame((state) => {
    if (!pointsRef.current) return
    pointsRef.current.rotation.y = state.clock.elapsedTime * 0.045
    pointsRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.16) * 0.06
  })

  return (
    <points ref={pointsRef} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.025}
        color="#34d399"
        transparent
        opacity={0.7}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  )
}

function Scene({
  reducedMotion,
}: {
  reducedMotion: boolean
}) {
  const groupRef = useRef<THREE.Group>(null)
  const orbitRef = useRef<THREE.Group>(null)
  const geometry = useMemo(() => createShieldGeometry(), [])

  useEffect(() => {
    return () => geometry.dispose()
  }, [geometry])

  useFrame((state) => {
    if (reducedMotion) return
    const time = state.clock.elapsedTime
    if (groupRef.current) {
      groupRef.current.rotation.y = -0.24 + Math.sin(time * 0.24) * 0.16
      groupRef.current.rotation.x = 0.05 + Math.sin(time * 0.3) * 0.035
    }
    if (orbitRef.current) {
      orbitRef.current.rotation.z = time * 0.08
      orbitRef.current.rotation.y = time * 0.12
    }
  })

  return (
    <>
      <ambientLight intensity={0.22} />
      <directionalLight position={[3, 4, 4]} intensity={1.2} color="#d1fae5" />
      <pointLight position={[-3, 1, 2]} intensity={7} color="#10b981" distance={8} />
      <pointLight position={[2, -2, 1]} intensity={3} color="#34d399" distance={7} />

      <Environment resolution={64} frames={1}>
        <Lightformer
          form="rect"
          intensity={2.4}
          color="#10b981"
          position={[3, 2, 3]}
          scale={[2, 3, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.4}
          color="#d1fae5"
          position={[-3, 1, 1]}
          scale={[2, 2, 1]}
        />
        <Lightformer
          form="ring"
          intensity={1.8}
          color="#34d399"
          position={[0, -2, 2]}
          scale={2.4}
        />
      </Environment>

      <group ref={groupRef} rotation={[0.05, -0.24, 0]}>
        <mesh geometry={geometry}>
          <meshPhysicalMaterial
            color="#064e3b"
            metalness={0.86}
            roughness={0.18}
            clearcoat={1}
            clearcoatRoughness={0.12}
            emissive="#022c22"
            emissiveIntensity={0.8}
          />
        </mesh>

        <mesh geometry={geometry} scale={0.72}>
          <meshBasicMaterial
            color="#34d399"
            wireframe
            transparent
            opacity={0.3}
          />
        </mesh>

        <mesh position={[0, 0.22, 0.32]}>
          <ringGeometry args={[0.16, 0.2, 32]} />
          <meshBasicMaterial color="#a7f3d0" transparent opacity={0.95} />
        </mesh>
        <mesh position={[0, 0.05, 0.32]}>
          <boxGeometry args={[0.055, 0.2, 0.02]} />
          <meshBasicMaterial color="#a7f3d0" transparent opacity={0.9} />
        </mesh>
      </group>

      <group ref={orbitRef}>
        <mesh rotation={[Math.PI / 2.2, 0, 0]}>
          <torusGeometry args={[1.45, 0.004, 8, 120]} />
          <meshBasicMaterial color="#10b981" transparent opacity={0.4} />
        </mesh>
        <mesh rotation={[Math.PI / 1.7, 0.5, 0]}>
          <torusGeometry args={[1.64, 0.003, 8, 120]} />
          <meshBasicMaterial color="#34d399" transparent opacity={0.24} />
        </mesh>
      </group>

      <ShieldParticles />
    </>
  )
}

export default function ShieldScene({ reducedMotion }: ShieldSceneProps) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 0, 5], fov: 34, near: 0.1, far: 30 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      frameloop={reducedMotion ? 'demand' : 'always'}
      onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
    >
      <Scene reducedMotion={reducedMotion} />
    </Canvas>
  )
}

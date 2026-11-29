import { Suspense, useEffect, useMemo, useRef } from 'react'
import type { MutableRefObject } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import {
  ContactShadows,
  Edges,
  Environment,
  Lightformer,
  useTexture,
} from '@react-three/drei'
import * as THREE from 'three'

const PHOTO_URL = '/mountain.jpg'
const PHOTO_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const PHOTO_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform sampler2D uMap;
  uniform float uTime;
  uniform float uReveal;
  varying vec2 vUv;

  void main() {
    vec4 tex = texture2D(uMap, vUv);
    float luma = dot(tex.rgb, vec3(0.299, 0.587, 0.114));
    vec3 deep = vec3(0.012, 0.032, 0.027);
    vec3 emerald = vec3(0.12, 0.88, 0.62);
    vec3 color = mix(deep, emerald, smoothstep(0.06, 0.9, luma));
    color *= 0.7 + uReveal * 0.5;

    float scanline = 0.92 + 0.08 * sin(vUv.y * 210.0 - uTime * 1.4);
    color *= scanline;

    float pixel = mix(1.0, 0.88 + 0.12 * step(0.5, fract(vUv.y * 92.0)), 0.55);
    color *= pixel;

    float edge = smoothstep(0.0, 0.035, vUv.x) *
      smoothstep(0.0, 0.035, 1.0 - vUv.x) *
      smoothstep(0.0, 0.045, vUv.y) *
      smoothstep(0.0, 0.045, 1.0 - vUv.y);
    color *= 0.4 + 0.6 * edge;

    gl_FragColor = vec4(color, 1.0);
  }
`

type HeroSceneProps = {
  progressRef: MutableRefObject<number>
  mouseRef: MutableRefObject<{ x: number; y: number }>
  reducedMotion: boolean
  mobile: boolean
}

type ParticleData = {
  positions: Float32Array
  colors: Float32Array
  meta: Float32Array
}

function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function makeParticles(count: number): ParticleData {
  const random = mulberry32(1987)
  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  const meta = new Float32Array(count * 4)
  const green = new THREE.Color('#10b981')
  const pale = new THREE.Color('#d1fae5')

  for (let i = 0; i < count; i += 1) {
    const radius = 1.2 + random() * 1.5
    const angle = random() * Math.PI * 2
    const y = (random() - 0.5) * 1.5
    const speed = 0.06 + random() * 0.16

    positions[i * 3] = Math.cos(angle) * radius
    positions[i * 3 + 1] = y
    positions[i * 3 + 2] = Math.sin(angle) * radius

    const color = random() > 0.32 ? green : pale
    colors[i * 3] = color.r
    colors[i * 3 + 1] = color.g
    colors[i * 3 + 2] = color.b

    meta[i * 4] = radius
    meta[i * 4 + 1] = angle
    meta[i * 4 + 2] = y
    meta[i * 4 + 3] = speed
  }

  return { positions, colors, meta }
}

function OrbitParticles({
  count,
  progressRef,
  reducedMotion,
  mobile,
}: {
  count: number
  progressRef: MutableRefObject<number>
  reducedMotion: boolean
  mobile: boolean
}) {
  const pointsRef = useRef<THREE.Points>(null)
  const data = useMemo(() => makeParticles(count), [count])

  useFrame((state) => {
    if (!pointsRef.current || reducedMotion) return
    const attribute = pointsRef.current.geometry.getAttribute(
      'position',
    ) as THREE.BufferAttribute
    const array = attribute.array as Float32Array
    const progress = THREE.MathUtils.clamp(progressRef.current, 0, 1)
    const time = state.clock.elapsedTime

    for (let i = 0; i < count; i += 1) {
      const radius = data.meta[i * 4] * (1 - progress * 0.86)
      const angle = data.meta[i * 4 + 1] + time * data.meta[i * 4 + 3]
      const baseY = data.meta[i * 4 + 2] * (1 - progress * 0.9)
      array[i * 3] = Math.cos(angle) * radius
      array[i * 3 + 1] = baseY + Math.sin(time * 0.7 + i * 0.4) * 0.035
      array[i * 3 + 2] = Math.sin(angle) * radius
    }

    attribute.needsUpdate = true
  })

  return (
    <points ref={pointsRef} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[data.positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[data.colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={mobile ? 0.034 : 0.027}
        vertexColors
        transparent
        opacity={0.86}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        sizeAttenuation
      />
    </points>
  )
}

function DataLattice() {
  const geometry = useMemo(() => {
    const positions = new Float32Array(11 * 7 * 3)
    let index = 0
    for (let y = 0; y < 7; y += 1) {
      for (let x = 0; x < 11; x += 1) {
        positions[index] = (x - 5) * 0.16
        positions[index + 1] = (y - 3) * 0.13
        positions[index + 2] = -0.16 - (x % 3) * 0.012
        index += 3
      }
    }
    return positions
  }, [])

  return (
    <points position={[0, 0.02, 0]} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[geometry, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.012}
        color="#34d399"
        transparent
        opacity={0.42}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  )
}

function PhotoPlane({
  uniforms,
  progressRef,
  reducedMotion,
}: {
  uniforms: Record<string, THREE.IUniform>
  progressRef: MutableRefObject<number>
  reducedMotion: boolean
}) {
  const materialRef = useRef<THREE.ShaderMaterial>(null)

  useFrame((state) => {
    if (!materialRef.current) return
    materialRef.current.uniforms.uTime.value = reducedMotion
      ? 0
      : state.clock.elapsedTime
    materialRef.current.uniforms.uReveal.value = THREE.MathUtils.clamp(
      progressRef.current,
      0,
      1,
    )
  })

  return (
    <group position={[0, 0.02, 0.03]}>
      <mesh position={[0, 0, -0.018]}>
        <planeGeometry args={[1.54, 0.82]} />
        <meshBasicMaterial color="#10b981" transparent opacity={0.18} />
        <Edges color="#34d399" threshold={1} />
      </mesh>
      <mesh>
        <planeGeometry args={[1.46, 0.74]} />
        <shaderMaterial
          ref={materialRef}
          uniforms={uniforms}
          vertexShader={PHOTO_VERTEX}
          fragmentShader={PHOTO_FRAGMENT}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[0, 0, 0.02]}>
        <planeGeometry args={[1.5, 0.78]} />
        <meshBasicMaterial
          color="#34d399"
          wireframe
          transparent
          opacity={0.22}
        />
      </mesh>
    </group>
  )
}

function Shards({ reducedMotion }: { reducedMotion: boolean }) {
  const groupRef = useRef<THREE.Group>(null)
  const shards = useMemo(
    () => [
      [-1.28, 0.72, 0.6, 0.045],
      [1.33, -0.58, -0.7, 0.035],
      [0.92, 1.1, 0.25, 0.03],
      [-1.32, -0.9, -0.35, 0.04],
      [0.2, -1.3, 0.7, 0.028],
      [-0.3, 1.35, -0.5, 0.032],
    ],
    [],
  )

  useFrame((state) => {
    if (!groupRef.current || reducedMotion) return
    groupRef.current.rotation.y = state.clock.elapsedTime * 0.07
    groupRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.15) * 0.12
  })

  return (
    <group ref={groupRef}>
      {shards.map(([x, y, z, size], index) => (
        <mesh key={index} position={[x, y, z]} rotation={[index, index * 0.6, 0]}>
          <octahedronGeometry args={[size, 0]} />
          <meshStandardMaterial
            color="#34d399"
            emissive="#10b981"
            emissiveIntensity={2.4}
            roughness={0.22}
            metalness={0.35}
          />
        </mesh>
      ))}
    </group>
  )
}

function GlassCube({
  photoUniforms,
  reducedMotion,
  mobile,
  progressRef,
}: {
  photoUniforms: Record<string, THREE.IUniform>
  reducedMotion: boolean
  mobile: boolean
  progressRef: MutableRefObject<number>
}) {
  return (
    <group>
      <mesh castShadow>
        <boxGeometry args={[2.16, 2.16, 2.16]} />
        <meshPhysicalMaterial
          color="#eafff7"
          metalness={0.06}
          roughness={0.04}
          transmission={1}
          thickness={0.42}
          ior={1.36}
          clearcoat={1}
          clearcoatRoughness={0.06}
          envMapIntensity={1.6}
          attenuationColor="#10b981"
          attenuationDistance={2.8}
          specularIntensity={1}
          transparent
          opacity={0.56}
          side={THREE.FrontSide}
        />
        <Edges color="#34d399" threshold={8} scale={1.002} />
      </mesh>

      <mesh scale={0.982}>
        <boxGeometry args={[2.16, 2.16, 2.16]} />
        <meshBasicMaterial
          color="#065f46"
          wireframe
          transparent
          opacity={0.2}
        />
      </mesh>

      <PhotoPlane
        uniforms={photoUniforms}
        progressRef={progressRef}
        reducedMotion={reducedMotion}
      />
      <DataLattice />
      <Shards reducedMotion={reducedMotion} />

      <OrbitParticles
        count={mobile ? 130 : 260}
        progressRef={progressRef}
        reducedMotion={reducedMotion}
        mobile={mobile}
      />
    </group>
  )
}

function Scene({
  progressRef,
  mouseRef,
  reducedMotion,
  mobile,
}: HeroSceneProps) {
  const groupRef = useRef<THREE.Group>(null)
  const sourceTexture = useTexture(PHOTO_URL)
  const texture = useMemo(() => {
    const copy = sourceTexture.clone()
    copy.colorSpace = THREE.SRGBColorSpace
    copy.anisotropy = 4
    copy.needsUpdate = true
    return copy
  }, [sourceTexture])

  useEffect(() => {
    return () => texture.dispose()
  }, [texture])

  const photoUniforms = useMemo(
    () => ({
      uMap: { value: texture },
      uTime: { value: 0 },
      uReveal: { value: 0 },
    }),
    [texture],
  )

  useFrame((state) => {
    const progress = THREE.MathUtils.clamp(progressRef.current, 0, 1)
    const time = state.clock.elapsedTime

    if (groupRef.current) {
      groupRef.current.rotation.y = time * 0.075 + progress * 0.95
      groupRef.current.rotation.x =
        Math.sin(time * 0.2) * 0.035 + progress * 0.12
      groupRef.current.scale.setScalar(1 - progress * 0.1)
    }

    const camera = state.camera
    const targetZ = (mobile ? 7.8 : 7.25) - progress * 2.05
    const targetX =
      mouseRef.current.x * (mobile ? 0.08 : 0.24) * (1 - progress * 0.5)
    const targetY =
      mouseRef.current.y * (mobile ? 0.05 : 0.13) * (1 - progress * 0.5) +
      (mobile ? 0.08 : 0.02)

    camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetX, 0.045)
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetY, 0.045)
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetZ, 0.045)
    camera.lookAt(mobile ? 0 : 0.58, mobile ? 0.05 : 0, 0)
  })

  return (
    <>
      <fog attach="fog" args={['#050807', 8, 19]} />
      <ambientLight intensity={0.16} />
      <directionalLight
        position={[4, 5, 4]}
        intensity={1.1}
        color="#d1fae5"
      />
      <pointLight
        position={[-4, -1, 2]}
        intensity={7}
        color="#10b981"
        distance={9}
      />
      <pointLight
        position={[3, -2, -1]}
        intensity={4}
        color="#34d399"
        distance={8}
      />

      <Environment resolution={64} frames={1}>
        <Lightformer
          form="rect"
          intensity={2.8}
          color="#10b981"
          position={[4, 2, 3]}
          scale={[2, 4, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.8}
          color="#d1fae5"
          position={[-4, 1, 1]}
          scale={[2, 3, 1]}
        />
        <Lightformer
          form="ring"
          intensity={2.2}
          color="#34d399"
          position={[0, -3, 2]}
          scale={3}
        />
      </Environment>

      <group
        ref={groupRef}
        position={mobile ? [0, 0.18, 0] : [1.66, 0.04, 0]}
      >
        <GlassCube
          photoUniforms={photoUniforms}
          reducedMotion={reducedMotion}
          mobile={mobile}
          progressRef={progressRef}
        />
      </group>

      <group position={[mobile ? 0 : 1.66, 0, 0]}>
        <mesh position={[0, -1.53, 0]} rotation-x={-Math.PI / 2}>
          <ringGeometry args={[1.5, 1.515, 96]} />
          <meshBasicMaterial
            color="#10b981"
            transparent
            opacity={0.5}
            side={THREE.DoubleSide}
          />
        </mesh>
        <mesh position={[0, -1.53, 0]} rotation-x={-Math.PI / 2}>
          <ringGeometry args={[1.78, 1.785, 96]} />
          <meshBasicMaterial
            color="#064e3b"
            transparent
            opacity={0.55}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>

      <ContactShadows
        position={[mobile ? 0 : 1.66, -1.54, 0]}
        opacity={0.3}
        scale={6}
        blur={2.8}
        far={3.4}
        resolution={256}
        color="#10b981"
        frames={1}
      />
    </>
  )
}

export default function HeroScene({
  progressRef,
  mouseRef,
  reducedMotion,
  mobile,
}: HeroSceneProps) {
  return (
    <Canvas
      dpr={[1, mobile ? 1.2 : 1.6]}
      camera={{
        position: [0, 0.05, mobile ? 7.8 : 7.25],
        fov: mobile ? 42 : 38,
        near: 0.1,
        far: 40,
      }}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      }}
      frameloop={reducedMotion ? 'demand' : 'always'}
      onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
    >
      <Suspense fallback={null}>
        <Scene
          progressRef={progressRef}
          mouseRef={mouseRef}
          reducedMotion={reducedMotion}
          mobile={mobile}
        />
      </Suspense>
    </Canvas>
  )
}

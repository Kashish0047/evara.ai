import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { useGLTF, ContactShadows, Environment, OrbitControls, Center } from '@react-three/drei'
import * as THREE from 'three'

function CharacterModel() {
  const { scene } = useGLTF('/3d-model.glb')

  scene.traverse((node) => {
    if (node instanceof THREE.Mesh) {
      node.castShadow = true
      node.receiveShadow = true
      if (node.material) {
        node.material.metalness = 0.25
        node.material.roughness = 0.55
        node.material.envMapIntensity = 1.2
      }
    }
  })

  /* Scale bumped from 5.5 â†’ 6.5 for a larger, more imposing look */
  return <primitive object={scene} scale={6.5} />
}

function StudioScene() {
  return (
    <Suspense fallback={null}>
      <ambientLight intensity={0.6} color="#f0e8ff" />
      <directionalLight
        position={[5, 14, 10]}
        intensity={2.8}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-far={30}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
        shadow-bias={-0.002}
      />
      <pointLight position={[-10, 5, 4]} intensity={200} color="#8B5CF6" />
      <pointLight position={[10, 4, 4]} intensity={160} color="#EC4899" />
      <pointLight position={[0, 8, -12]} intensity={250} color="#3B82F6" />
      <pointLight position={[0, 3, 12]} intensity={90} color="#ffffff" />
      <Center position={[0, 1.2, 0]}>
        <CharacterModel />
      </Center>
      <ContactShadows
        position={[0, -2.8, 0]}
        opacity={0.65}
        scale={22}
        blur={2.2}
        far={8}
        color="#0a0018"
      />
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -3.81, 0]}
        receiveShadow
      >
        <planeGeometry args={[40, 40]} />
        <shadowMaterial opacity={0.35} />
      </mesh>

      <Environment preset="city" background={false} />
    </Suspense>
  )
}

export default function HeroScene() {
  return (
    <Canvas
      shadows             /* enable shadow mapping */
      camera={{ position: [0, 1, 12], fov: 44 }}
      style={{ background: 'transparent', width: '100%', height: '100%' }}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
        failIfMajorPerformanceCaveat: false,
      }}
      dpr={[1, 1.5]}
      frameloop="always"
    >
      <StudioScene />

      <OrbitControls
        enableZoom={false}
        enablePan={false}
        minPolarAngle={Math.PI / 3.5}
        maxPolarAngle={Math.PI / 1.8}
        autoRotate
        autoRotateSpeed={0.5}
        target={[0, 1.2, 0]}
      />
    </Canvas>
  )
}


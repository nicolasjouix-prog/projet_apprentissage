import { useEffect, useRef, useState } from 'react'
import Combat from './combat'
import { Canvas, useFrame } from '@react-three/fiber'
import { Vector3 } from 'three'
import type { Mesh } from 'three'

const VITESSE = 5 // unités par seconde
const LIMITE = 9.5 // bord du sol
const DECALAGE_CAMERA = new Vector3(0, 10, 10)
const POSITION_ENNEMI = new Vector3(4, 0.5, -4)

// Mémorise les touches actuellement enfoncées
function useClavier() {
  const touches = useRef(new Set<string>())

  useEffect(() => {
    const appui = (e: KeyboardEvent) => touches.current.add(e.code)
    const relache = (e: KeyboardEvent) => touches.current.delete(e.code)
    const vider = () => touches.current.clear()

    window.addEventListener('keydown', appui)
    window.addEventListener('keyup', relache)
    window.addEventListener('blur', vider)
    return () => {
      window.removeEventListener('keydown', appui)
      window.removeEventListener('keyup', relache)
      window.removeEventListener('blur', vider)
    }
  }, [])

  return touches
}

function Heros({ onCombat }: { onCombat: () => void }) {
  const ref = useRef<Mesh>(null!)
  const touches = useClavier()
  const direction = useRef(new Vector3())
  const cible = useRef(new Vector3())

  useFrame((state, delta) => {
    // e.code désigne la position physique : KeyW = Z et KeyA = Q en AZERTY
    const actif = (a: string, b: string) =>
      touches.current.has(a) || touches.current.has(b) ? 1 : 0

    direction.current.set(
      actif('KeyD', 'ArrowRight') - actif('KeyA', 'ArrowLeft'),
      0,
      actif('KeyS', 'ArrowDown') - actif('KeyW', 'ArrowUp'),
    )
    // normalize évite d'aller plus vite en diagonale
    direction.current.normalize().multiplyScalar(VITESSE * delta)

    const position = ref.current.position
    position.add(direction.current)
    position.x = Math.max(-LIMITE, Math.min(LIMITE, position.x))
    position.z = Math.max(-LIMITE, Math.min(LIMITE, position.z))

    // La caméra suit le héros avec un léger retard
    cible.current.lerp(position, 1 - Math.exp(-5 * delta))
    state.camera.position.copy(cible.current).add(DECALAGE_CAMERA)
    state.camera.lookAt(cible.current)
    if (position.distanceTo(POSITION_ENNEMI) < 1) onCombat()
  })

  return (
    <mesh ref={ref} position={[0, 0.5, 0]} castShadow>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color="orange" />
    </mesh>
  )
}

function Sol() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[20, 20]} />
      <meshStandardMaterial color="green" />
    </mesh>
  )
}

export default function App() {
  const [mode, setMode] = useState<'exploration' | 'combat'>('exploration')

  if (mode === 'combat') {
    return <Combat onFuir={() => setMode('exploration')} />
  }

  return (
    <div style={{ width: '100vw', height: '100vh', background: 'skyblue' }}>
      <Canvas shadows camera={{ position: [0, 10, 10], fov: 50 }}>
        <ambientLight intensity={0.6} />
        <directionalLight
          position={[5, 10, 5]}
          intensity={2}
          castShadow
          shadow-camera-left={-15}
          shadow-camera-right={15}
          shadow-camera-top={15}
          shadow-camera-bottom={-15}
        />
        <Sol />
        <mesh position={POSITION_ENNEMI} castShadow>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="crimson" />
        </mesh>
        <Heros onCombat={() => setMode('combat')} />
      </Canvas>
    </div>
  )
}
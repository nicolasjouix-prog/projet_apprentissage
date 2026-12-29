import { useState } from 'react'
import { Canvas } from '@react-three/fiber'

function Cube({ x, couleur }: { x: number; couleur: string }) {
    return (
        <mesh position={[x, 0.75, 0]}>
            <boxGeometry args={[1.5, 1.5, 1.5]} />
            <meshStandardMaterial color={couleur} />
        </mesh>
    )
}

export default function Combat({ onFuir }: { onFuir: () => void }) {
    const [message, setMessage] = useState('Un ennemi apparaît !')

    return (
        <div style={{ width: '100vw', height: '100vh', display: 'flex', flexDirection: 'column' }}>
            <div style={{ flex: 1, minHeight: 0, background: '#2b2d42' }}>
                <Canvas camera={{ position: [0, 3, 7], fov: 50 }}>
                    <ambientLight intensity={0.6} />
                    <directionalLight position={[3, 5, 5]} intensity={2} />
                    <Cube x={-2.5} couleur="orange" />
                    <Cube x={2.5} couleur="crimson" />
                </Canvas>
            </div>

            <div style={{ padding: 16, background: '#111', color: 'white', textAlign: 'center' }}>
                <p>{message}</p>
                <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
                    <button onClick={() => setMessage('Tu attaques !')}>Attaquer</button>
                    <button onClick={() => setMessage('Tu lances un sort !')}>Magie</button>
                    <button onClick={() => setMessage('Tu fouilles ton sac…')}>Objet</button>
                    <button onClick={onFuir}>Fuir</button>
                </div>
            </div>
        </div>
    )
}
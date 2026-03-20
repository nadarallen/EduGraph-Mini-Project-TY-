import React, { useMemo, useRef, useState, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Lightformer, PerformanceMonitor } from '@react-three/drei';
import * as THREE from 'three';
import { useTheme } from '../../context/ThemeContext';

const SPACING = 1.35; // Increased gap to show off the glass rods
const HEX_RADIUS = 1.2;

// Generate the Beveled Hexagon Geometry
const hexShape = new THREE.Shape();
for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i + Math.PI / 6; // Pointy topped
    const x = Math.cos(angle) * HEX_RADIUS;
    const y = Math.sin(angle) * HEX_RADIUS;
    if (i === 0) hexShape.moveTo(x, y);
    else hexShape.lineTo(x, y);
}

const extrudeSettings = {
    depth: 0.8,
    bevelEnabled: true,
    bevelSegments: 2, // Decimated from 4 for brutalist mobile performance
    steps: 1,
    bevelSize: 0.05,
    bevelThickness: 0.05,
};
const hexGeometry = new THREE.ExtrudeGeometry(hexShape, extrudeSettings);
hexGeometry.center(); // Center the geometry
hexGeometry.computeBoundingSphere(); // Explicitly compute bounding sphere for reliable raycasting interactivity

// Define a handful of hexagons (a central cluster and its neighbors)
const hexagonCoords = [
    { q: 0, r: 0 },
    { q: -1, r: -1 }, { q: -2, r: 0 }, { q: -2, r: 1 },
    { q: -1, r: 2 }, { q: 0, r: 2 }, { q: 2, r: -2 },
    
    // Trailing organic tail for Slide 2
    { q: -2, r: -1 }, { q: -3, r: 0 }, { q: -3, r: -1 },
    { q: -2, r: -2 }, { q: -4, r: -1 }, { q: -3, r: -2 },
    { q: -4, r: -2 }, { q: -5, r: -1 }, { q: -4, r: -3 },
    { q: -5, r: -2 }, { q: -6, r: -2 }, { q: -5, r: -3 },
    // Some outer edges for an asymmetric grouping
    { q: 2, r: -1 }, { q: 1, r: 1 },
    
    // Core expansion to satisfy "more hexagons"
    { q: 1, r: 0 }, { q: 0, r: -1 }, { q: -1, r: 0 }, { q: 0, r: 1 }, 
    { q: 1, r: -1 }, { q: 2, r: 0 }, { q: 3, r: -1 }, { q: 3, r: -2 },
    { q: -1, r: 1 }, { q: 1, r: -2 }, { q: -3, r: 1 }, { q: -4, r: 0 }, 
    { q: -1, r: 3 }, { q: 1, r: 2 }, { q: 2, r: 1 }, { q: 3, r: 0 }, 
    { q: 4, r: -1 }, { q: 4, r: -2 }
];

// Define a full palette for distribution
const PALETTE = [
    { dark: '#38bdf8', light: '#3b82f6' }, // Blue
    { dark: '#f87171', light: '#ef4444' }, // Red
    { dark: '#4ade80', light: '#22c55e' }, // Green
    { dark: '#facc15', light: '#eab308' }, // Yellow
];

function HexagonScene({ theme }) {
    // Generate physical world coordinates
    const nodes = useMemo(() => {
        const width = Math.sqrt(3) * HEX_RADIUS * SPACING;
        const height = 2 * HEX_RADIUS * SPACING;
        
        return hexagonCoords.map((coord, id) => {
            const x = (coord.q + (coord.r % 2 === 0 ? 0 : 0.5)) * width;
            const z = coord.r * (height * 0.75);
            const colorIdx = id % PALETTE.length; // Distribute evenly
            return { id, x, y: 0, z, colorIdx, ...coord };
        });
    }, []);

    // Find all edges for persistent glass rods
    const edges = useMemo(() => {
        const lines = [];
        for (let i = 0; i < nodes.length; i++) {
            for (let j = i + 1; j < nodes.length; j++) {
                const n1 = nodes[i];
                const n2 = nodes[j];
                const dx = n1.x - n2.x;
                const dz = n1.z - n2.z;
                const dist2 = dx * dx + dz * dz;
                // Adjacent hex distance is bounded
                if (dist2 > 2.0 && dist2 < 8.0) {
                    lines.push({ n1, n2, dx, dz, dist: Math.sqrt(dist2) });
                }
            }
        }
        return lines;
    }, [nodes]);

    const [hoveredId, setHoveredId] = useState(null);

    const baseColor = theme === 'dark' ? '#111827' : '#e2e8f0';
    const glassColor = theme === 'dark' ? '#64748b' : '#94a3b8';

    const groupRef = useRef();
    
    // High-performance asynchronous scroll tracking to prevent Force Synchronous Layouts in useFrame
    const scrollYRef = useRef(typeof window !== 'undefined' ? window.scrollY : 0);
    const vhRef = useRef(typeof window !== 'undefined' ? window.innerHeight : 1000);
    
    useEffect(() => {
        const handleScroll = () => { scrollYRef.current = window.scrollY; };
        const handleResize = () => { vhRef.current = window.innerHeight; };
        window.addEventListener('scroll', handleScroll, { passive: true });
        window.addEventListener('resize', handleResize, { passive: true });
        return () => {
            window.removeEventListener('scroll', handleScroll);
            window.removeEventListener('resize', handleResize);
        };
    }, []);

    useFrame(() => {
        if (!groupRef.current) return;
        
        // Parallax scroll logic directly via Refs (costs 0 DOM operations!)
        const amt = scrollYRef.current / vhRef.current; // 1.0 when at start of sec-2
        
        // Panning map: At amt = 0 -> base position. At amt = 1 -> moved up the pattern
        const targetX = amt * 8.5; // Smooth diagonal panning
        const targetZ = amt * 8.5;
        
        groupRef.current.position.x = THREE.MathUtils.lerp(groupRef.current.position.x, targetX, 0.05);
        groupRef.current.position.z = THREE.MathUtils.lerp(groupRef.current.position.z, targetZ, 0.05);
    });

    return (
        <group ref={groupRef}>
            {/* Render Individual Hexagons */}
            {nodes.map((node) => {
                const nodeColor = PALETTE[node.colorIdx][theme];
                return (
                    <Hexagon
                        key={node.id}
                        node={node}
                        isHovered={hoveredId === node.id}
                        onPointerEnter={(e) => { e.stopPropagation(); setHoveredId(node.id); }}
                        onPointerLeave={(e) => { e.stopPropagation(); setHoveredId(null); }}
                        baseColor={baseColor}
                        highlightColor={nodeColor}
                    />
                );
            })}

            {/* Render persistent Animated Glass Rods */}
            {edges.map((edge, i) => (
                <Rod 
                    key={i} 
                    edge={edge} 
                    hoveredId={hoveredId} 
                    theme={theme} 
                />
            ))}
        </group>
    );
}

// ----------------------------------------------------
// Animated Connective Rod Component
// ----------------------------------------------------
function Rod({ edge, hoveredId, theme }) {
    const rodRef = useRef();
    
    // Track Y positions to mirror the hexagons' internal lerp
    const y1 = useRef(0);
    const y2 = useRef(0);

    const isN1Hovered = hoveredId === edge.n1.id;
    const isN2Hovered = hoveredId === edge.n2.id;
    const isRodActive = isN1Hovered || isN2Hovered;
    
    let rodHighlightColor = theme === 'dark' ? '#64748b' : '#94a3b8';
    if (isRodActive) {
        const activeNode = isN1Hovered ? edge.n1 : edge.n2;
        rodHighlightColor = PALETTE[activeNode.colorIdx][theme];
    }

    useFrame((state) => {
        if (!rodRef.current) return;
        
        const time = state.clock.getElapsedTime();
        
        // Simulate n1 lerp
        const targetY1 = (isN1Hovered ? 0.3 : 0) + Math.sin(time * 2 + edge.n1.id) * 0.1;
        y1.current = THREE.MathUtils.lerp(y1.current, targetY1, 0.1);
        
        // Simulate n2 lerp
        const targetY2 = (isN2Hovered ? 0.3 : 0) + Math.sin(time * 2 + edge.n2.id) * 0.1;
        y2.current = THREE.MathUtils.lerp(y2.current, targetY2, 0.1);
        
        const BASE_Y = 0.35; // The surface anchor height
        
        const p1 = new THREE.Vector3(edge.n1.x, y1.current + BASE_Y, edge.n1.z);
        const p2 = new THREE.Vector3(edge.n2.x, y2.current + BASE_Y, edge.n2.z);
        
        // Compute new midpoint and vector direction horizontally
        const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
        // Force direction completely horizontal to prevent it slicing through the top faces
        const dir = new THREE.Vector3().subVectors(p2, p1);
        dir.y = 0; 
        const dist = dir.length();
        dir.normalize();

        rodRef.current.position.set(mid.x, mid.y, mid.z);
        // Align cylinder
        rodRef.current.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        // Stretch length slightly if distance stretches!
        rodRef.current.scale.set(1, dist / edge.dist, 1);
    });

    return (
        <mesh ref={rodRef}>
            <cylinderGeometry args={[0.06, 0.06, edge.dist, 8]} />
            <meshStandardMaterial 
                color={isRodActive ? rodHighlightColor : (theme === 'dark' ? '#ffffff' : '#000000')}
                transparent={true}
                opacity={isRodActive ? 0.9 : 0.15}
                metalness={0.8}
                roughness={0.2}
                emissive={isRodActive ? rodHighlightColor : '#000000'}
                emissiveIntensity={isRodActive ? 1.5 : 0}
            />
        </mesh>
    );
}

function Hexagon({ node, isHovered, onPointerEnter, onPointerLeave, baseColor, highlightColor }) {
    const meshRef = useRef();

    useFrame((state) => {
        if (!meshRef.current) return;
        const time = state.clock.getElapsedTime();
        // Subtle floating phase
        const waveY = Math.sin(node.x * 0.2 + node.z * 0.3 + time) * 0.15;
        // Pop up if hovered
        const targetY = isHovered ? 0.6 : waveY;
        
        // Smooth lerping into position
        meshRef.current.position.y += (targetY - meshRef.current.position.y) * 0.15;
    });

    return (
        <mesh 
            ref={meshRef}
            position={[node.x, node.y, node.z]}
            rotation={[-Math.PI / 2, 0, 0]}
            geometry={hexGeometry}
            onPointerOver={onPointerEnter}
            onPointerOut={onPointerLeave}
        >
            <meshPhysicalMaterial
                color={isHovered ? highlightColor : baseColor}
                metalness={0.8}
                roughness={0.15}
                clearcoat={1.0}
                clearcoatRoughness={0.1}
                emissive={isHovered ? highlightColor : '#000000'}
                emissiveIntensity={isHovered ? 1.5 : 0}
            />
        </mesh>
    );
}

export default function HexagonBackground() {
    const { theme } = useTheme();
    const [dpr, setDpr] = useState(1.5);

    return (
        <div className="absolute inset-0 z-0 pointer-events-none">
            <div className="sticky top-0 w-full h-screen pointer-events-auto bg-slate-50 dark:bg-slate-950 overflow-hidden">
                <Canvas
                    camera={{
                        position: [12, 18, 15], // Exact isometric angle
                        fov: 12, // Very low FOV acts as a telephoto zoom to fill the frame
                        near: 0.1,
                        far: 1000
                    }}
                    dpr={[1, dpr]} // Dynamic scaling hook
                    gl={{ powerPreference: "high-performance", antialias: false }} // Disable brutal MSAA on 500+ geometries
                >
                    <PerformanceMonitor onDecline={() => setDpr(1)} />
                    <color attach="background" args={[theme === 'dark' ? '#040914' : '#f8fafc']} />
                    
                    <ambientLight intensity={theme === 'dark' ? 0.3 : 0.6} />
                    <directionalLight 
                        position={[10, 20, 10]} 
                        intensity={theme === 'dark' ? 1.5 : 2} 
                        castShadow={false}
                    />
                    <spotLight 
                        position={[-10, 15, -10]} 
                        intensity={theme === 'dark' ? 2 : 1.5} 
                        angle={0.5} 
                        penumbra={1} 
                        color="#60a5fa" 
                    />
                    
                    {/* Center the cluster beautifully into frame and rotate 45 degrees */}
                    <group position={[0, -2, -2]} rotation={[0, Math.PI / 4, 0]}>
                        <HexagonScene theme={theme} />
                    </group>

                    <Environment preset={theme === 'dark' ? 'city' : 'apartment'} />
                    <Lightformer intensity={theme === 'dark' ? 2 : 1} position={[0, 5, -10]} scale={[10, 10, 1]} />
                </Canvas>
            </div>
        </div>
    );
}

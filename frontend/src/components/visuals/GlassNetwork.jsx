import React, { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Line, PerformanceMonitor } from '@react-three/drei';
import * as THREE from 'three';
import { useTheme } from '../../context/ThemeContext';
import { MousePointer2 } from 'lucide-react';

const ARCHITECTURE = [3, 4, 4, 2];

// Component for rendering pure transparent glass drops with dynamic energy cores
function Droplet({ position, materialProps, glowTexture, layer, index, activeCard }) {
    const meshRef = useRef();
    const lightRef = useRef();
    const glowRef = useRef();
    
    // High-performance color objects to eliminate 60fps memory instantiation leaks
    const defaultColorObj = useMemo(() => new THREE.Color(), []);
    const activeColorObj = useMemo(() => new THREE.Color(), []);

    useFrame((state) => {
        const time = state.clock.getElapsedTime();
        
        if (!meshRef.current || !lightRef.current || !glowRef.current) return;
        
        let targetIntensity = 0; // Value dictates glow scale and light output
        let targetScale = 1.0;
        let color = '#ffffff';

        // Animate based on hovered card logic
        if (activeCard === 1) {
            // Forward pass wave (Blue)
            const speed = 2.5; 
            const currentWaveLayer = Math.floor((time * speed) % 5); 
            if (layer === currentWaveLayer) {
                targetIntensity = 8.0;
                targetScale = 1.5;
                color = '#3b82f6'; // Bright Sky/Royal Blue to match Card color
            }
        } else if (activeCard === 2) {
            // Optimal Path (Purple)
            const isPath = (layer === 0 && index === 1) || 
                           (layer === 1 && index === 2) || 
                           (layer === 2 && index === 1) || 
                           (layer === 3 && index === 0);
            if (isPath) {
                targetIntensity = 3.0 + Math.sin(time * 5) * 2.0; 
                targetScale = 1.25 + Math.sin(time * 5) * 0.15;
                color = '#d946ef'; // Bright Purple
            }
        } else if (activeCard === 3) {
            // Feedback Loop (Green)
            const speed = 4; 
            const wave = Math.floor(Math.abs((time * speed) % 4)); 
            if (3 - layer === wave) {
                targetIntensity = 4.0;
                targetScale = 1.3;
                color = '#4ade80'; // Bright Green
            }
        }
        
        // 1. Emissive core inside glass
        meshRef.current.material.emissiveIntensity += ((targetIntensity > 0 ? 3.0 : 0) - meshRef.current.material.emissiveIntensity) * 0.15;
        
        // 2. Point Light casting onto other nodes and edges
        lightRef.current.intensity += (targetIntensity * 1.5 - lightRef.current.intensity) * 0.15;
        
        // 3. Volumetric Sprite Flare (Halo around the node)
        glowRef.current.scale.x += (targetIntensity - glowRef.current.scale.x) * 0.2;
        glowRef.current.scale.y += (targetIntensity - glowRef.current.scale.y) * 0.2;
        glowRef.current.material.opacity = Math.min(glowRef.current.scale.x * 0.4, 0.9); // fade out smoothly
        
        // Physical deformation
        meshRef.current.scale.x += (targetScale - meshRef.current.scale.x) * 0.15;
        meshRef.current.scale.y += (targetScale - meshRef.current.scale.y) * 0.15;
        meshRef.current.scale.z = meshRef.current.scale.x * 0.5; // Always maintain squashed droplet ratio on Z axis

        // Base Material Color transition (Stained Glass Effect)
        defaultColorObj.set(materialProps.color);
        activeColorObj.set(color);

        if (targetIntensity > 0.01) {
            // Animate glass to become a solid colored gemstone during activation
            meshRef.current.material.color.lerp(activeColorObj, 0.15);
            meshRef.current.material.emissive.set(color);
            lightRef.current.color.set(color);
            glowRef.current.material.color.set(color);
        } else {
            // Revert smoothly to perfectly clear water/glass resting state
            meshRef.current.material.color.lerp(defaultColorObj, 0.15);
            if (meshRef.current.material.emissiveIntensity < 0.05) {
                meshRef.current.material.emissive.set('#000000');
                lightRef.current.color.set('#000000');
                glowRef.current.material.color.set('#000000');
            }
        }
    });

    return (
        <group position={position}>
            {/* The Outer Volumetric Aura (Additive Blending) */}
            <sprite ref={glowRef} scale={[0, 0, 1]}>
                <spriteMaterial map={glowTexture} color="#ffffff" transparent opacity={0} blending={THREE.AdditiveBlending} depthWrite={false} />
            </sprite>
            
            {/* The Glass Droplet */}
            <mesh ref={meshRef} scale={[1, 1, 0.5]}>
                <sphereGeometry args={[0.4, 32, 32]} />
                <meshPhysicalMaterial {...materialProps} emissive="#000000" emissiveIntensity={0} />
                <pointLight ref={lightRef} distance={6} decay={2} intensity={0} color="#000000" />
            </mesh>
        </group>
    );
}

export default function GlassNetwork({ activeCard }) {
    const { theme } = useTheme();
    const [dpr, setDpr] = useState(1.5);

    return (
        <div className="w-full h-full relative cursor-default">
            
            {/* Interactive Discovery Hint */}
            <div className={`absolute top-6 right-6 z-20 flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium backdrop-blur-md border shadow-lg pointer-events-none transition-all duration-500
                ${theme === 'dark' 
                    ? 'bg-slate-800/40 border-slate-700/50 text-slate-300 shadow-black/20' 
                    : 'bg-white/40 border-slate-200/50 text-slate-600 shadow-slate-200/50'}
                ${activeCard ? 'opacity-0 translate-y-[-10px]' : 'opacity-100 translate-y-0'}
            `}>
                <MousePointer2 className="w-4 h-4 animate-bounce" />
                <span>Hover over the left panel to explore</span>
            </div>

            <Canvas camera={{ position: [0, 0, 10], fov: 45 }} dpr={[1, dpr]} className="z-10 absolute inset-0 pointer-events-none">
                <PerformanceMonitor onDecline={() => setDpr(1)} />
                <ambientLight intensity={theme === 'dark' ? 0.4 : 1.2} />
                
                {/* Dramatic directional lighting to highlight spherical edges */}
                <directionalLight 
                    position={[10, 20, 10]} 
                    intensity={theme === 'dark' ? 2 : 3} 
                    color={theme === 'dark' ? "#e0f2fe" : "#ffffff"}
                />
                
                {/* Backlight to give transmission material glowing rim light */}
                <spotLight 
                    position={[-10, 0, -10]} 
                    intensity={theme === 'dark' ? 5 : 2} 
                    angle={0.8} 
                    color="#60a5fa" 
                />

                <NetworkScene theme={theme} activeCard={activeCard} />
                
                {/* Real-time reflection environment map (essential for glass) */}
                <Environment preset={theme === 'dark' ? 'night' : 'city'} />
            </Canvas>
        </div>
    );
}

function NetworkScene({ theme, activeCard }) {
    const groupRef = useRef();

    // Mathematically generate node coordinates and connective edges
    const { nodes, edges } = useMemo(() => {
        const layers = ARCHITECTURE.length;
        const layerSpacing = 3;
        const nodeSpacing = 1.6;
        
        let localNodes = [];
        let localEdges = [];
        let layerOffsets = [];
        
        for (let l = 0; l < layers; l++) {
            const count = ARCHITECTURE[l];
            const x = (l - (layers - 1) / 2) * layerSpacing; // Center horizontally
            
            const layerNodes = [];
            for (let n = 0; n < count; n++) {
                const y = (n - (count - 1) / 2) * nodeSpacing; // Center vertically
                
                // Add a slight Z-offset curve to make the network look slightly wrap-around
                const z = Math.sin((y / (nodeSpacing * 2)) * Math.PI) * 0.5 - 0.5;
                
                const node = { id: `${l}-${n}`, x, y, z, layer: l };
                localNodes.push(node);
                layerNodes.push(node);
            }
            layerOffsets.push(layerNodes);
        }
        
        // Connect each layer entirely to the next layer (Dense network)
        for (let l = 0; l < layers - 1; l++) {
            const currentLayer = layerOffsets[l];
            const nextLayer = layerOffsets[l + 1];
            
            currentLayer.forEach(n1 => {
                nextLayer.forEach(n2 => {
                    localEdges.push({ source: n1, target: n2 });
                });
            });
        }
        
        return { nodes: localNodes, edges: localEdges };
    }, []);

    // Water droplet physical material properties block (Allows individual mesh injection via ...materialProps)
    const materialProps = useMemo(() => ({
        color: theme === 'dark' ? '#bae6fd' : '#ffffff', // Pure lighter transmission tint
        transmission: 1.0,         // Pure glass
        opacity: 1,
        transparent: true,
        roughness: 0.0,            // Absolute zero roughness for non-cloudy, crystal clear transparency
        metalness: 0.1,
        ior: 1.33,                 // Refractive index of water/glass
        thickness: 1.5,            // Volume for refraction
        clearcoat: 1.0,            // Glossy exterior highlight
        clearcoatRoughness: 0.0,
        envMapIntensity: 3.0       // Strong physical reflections
    }), [theme]);

    // High performance procedural volumetric glow texture
    const glowTexture = useMemo(() => {
        const canvas = document.createElement('canvas');
        canvas.width = 128; // Optimal low-res sizing for blur/bloom maps
        canvas.height = 128;
        const context = canvas.getContext('2d');
        const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
        gradient.addColorStop(0, 'rgba(255,255,255,1)');     // 0%: Hot core
        gradient.addColorStop(0.2, 'rgba(255,255,255,0.8)'); // 20%: Intensely bright inner ring
        gradient.addColorStop(0.5, 'rgba(255,255,255,0.2)'); // 50%: Fast quadratic falloff
        gradient.addColorStop(1, 'rgba(255,255,255,0)');     // 100%: Zero opacity edge bounds
        context.fillStyle = gradient;
        context.fillRect(0, 0, 128, 128);
        return new THREE.CanvasTexture(canvas);
    }, []);

    return (
        <group ref={groupRef} position={[0, 0, 0]}>
            {/* Render Connective Neural Synapses */}
            {edges.map((edge, i) => (
                <Line
                    key={`edge-${i}`}
                    points={[
                        [edge.source.x, edge.source.y, edge.source.z],
                        [edge.target.x, edge.target.y, edge.target.z]
                    ]}
                    color={theme === 'dark' ? '#38bdf8' : '#cbd5e1'}
                    transparent
                    opacity={theme === 'dark' ? 0.3 : 0.6}
                    lineWidth={1.5}
                />
            ))}

            {/* Render Glass Droplet Nodes */}
            {nodes.map((node, i) => (
                <Droplet 
                    key={node.id} 
                    position={[node.x, node.y, 0]} 
                    materialProps={materialProps}
                    glowTexture={glowTexture}
                    layer={node.layer}
                    index={parseInt(node.id.split('-')[1])}
                    activeCard={activeCard}
                />
            ))}
        </group>
    );
}

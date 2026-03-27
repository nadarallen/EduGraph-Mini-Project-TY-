/* eslint-disable react-hooks/exhaustive-deps */
import React, { useMemo, useState, useRef, useEffect } from 'react';
import ForceGraph2D from 'react-force-graph-2d';
import { useTheme } from '../context/ThemeContext';
import { dsModules } from '../data/modules';
import Navbar from '../components/layout/Navbar';
import { ArrowLeft, BookOpen, AlertCircle, Share2, Globe } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';

export default function Expand() {
    const { theme } = useTheme();
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const fgRef = useRef();

    // State
    const [selectedNode, setSelectedNode] = useState(null);
    const [viewMode, setViewMode] = useState('focused'); // 'focused' (original) or 'galaxy' (new)
    const [activeModuleId, setActiveModuleId] = useState(searchParams.get('module') || dsModules[0].id);

    // ✅ Completed Nodes from DB
    const [completedNodeIds, setCompletedNodeIds] = useState([]);

    useEffect(() => {
        const user = JSON.parse(localStorage.getItem('user') || '{}');
        const studentId = user.id || user._id;
        if (studentId) {
            // Using relative path to utilize Vite proxy or absolute if needed.
            // But main fix is checking Array.isArray
            fetch(`https://edugraph-mini-project-ty.onrender.com/api/student/${studentId}/completed-topics`)
                .then(res => res.json())
                .then(data => {
                    if (Array.isArray(data)) {
                        setCompletedNodeIds(data);
                    } else {
                        console.warn("Expected array for completed topics, got:", data);
                        setCompletedNodeIds([]);
                    }
                })
                .catch(err => {
                    console.error("Error fetching completed topics:", err);
                    setCompletedNodeIds([]);
                });
        }
    }, []);

    // Sync URL with active module
    useEffect(() => {
        setSearchParams(prev => {
            const newParams = new URLSearchParams(prev);
            newParams.set('module', activeModuleId);
            return newParams;
        });
    }, [activeModuleId]);

    // Transform Data based on View Mode
    const graphData = useMemo(() => {
        if (viewMode === 'galaxy') {
            // --- NEW CONNECTED VIEW (ALL MODULES) ---
            const nodes = dsModules.map(m => ({
                id: m.id,
                name: m.title,
                val: 10,
                group: 'main',
                color: completedNodeIds.includes(m.id) ? '#22c55e' : m.color,
                isCompleted: completedNodeIds.includes(m.id),
                desc: m.longDescription,
                ...m
            }));

            // Add "Concept" nodes for all prerequisites to link them together naturally?
            // Or just link known modules.
            // For the "Galaxy", let's be smart: Link modules that share prerequisites or link linearly?
            // Let's just dump everything like before but cleaner.
            const links = [];

            // Add nodes for "concepts" (prerequisites) to create a web
            dsModules.forEach(m => {
                if (m.prerequisites) {
                    m.prerequisites.forEach(p => {
                        // Check if prereq title is "Linked Lists" -> Link to main module 03
                        if (p.title === "Linked Lists") {
                            links.push({ source: 'ds-linked', target: m.id });
                        }
                        // Else: Check if p.id is already a main module?
                        else if (!nodes.find(n => n.id === p.id)) {
                            nodes.push({
                                id: p.id,
                                name: p.title,
                                val: 3,
                                type: 'concept',
                                group: 'prereq',
                                isCompleted: completedNodeIds.includes(p.id),
                                desc: p.description,
                                detail: p.detail,
                                why: p.why,
                                references: p.references,
                                color: completedNodeIds.includes(p.id)
                                    ? '#22c55e'
                                    : (theme === 'dark' ? '#ffffff' : '#666666')
                            });
                            links.push({ source: p.id, target: m.id });
                        } else {
                            // Fallback logic if needed
                            links.push({ source: p.id, target: m.id });
                        }
                    });
                }
            });
            return { nodes, links };
        } else {
            // --- FOCUSED VIEW (ORIGINAL HTML LOGIC) ---
            const module = dsModules.find(m => m.id === activeModuleId);
            if (!module) return { nodes: [], links: [] };

            const nodes = [
                {
                    id: module.id,
                    name: module.title,
                    desc: module.longDescription,
                    group: 'main',
                    color: module.color,
                    val: 10
                }
            ];

            const links = [];
            if (module.prerequisites) {
                module.prerequisites.forEach(p => {
                    nodes.push({
                        id: p.id,
                        name: p.title,
                        desc: p.description,
                        group: 'prereq',
                        color: theme === 'dark' ? '#ffffff' : '#666666',
                        val: 3
                    });
                    links.push({ source: module.id, target: p.id });
                });
            }

            return { nodes, links };
        }
    }, [viewMode, activeModuleId, theme, completedNodeIds]);

    // Center graph on data change
    useEffect(() => {
        if (fgRef.current) {
            setTimeout(() => fgRef.current.zoomToFit(600, 50), 200);
        }
        setSelectedNode(null);
        // If focused mode, auto-select main module?
        if (viewMode === 'focused') {
            const m = dsModules.find(x => x.id === activeModuleId);
            if (m) {
                // We can select it but maybe user just wants to see structure first
            }
        }
    }, [graphData]);


    // Highlight weak nodes logic
    const [highlightedNodeIds, setHighlightedNodeIds] = useState([]);

    useEffect(() => {
        const viewParam = searchParams.get('view');
        const weakParam = searchParams.get('weak');

        if (viewParam === 'galaxy') {
            setViewMode('galaxy');
        }

        if (weakParam) {
            const ids = weakParam.split(',');
            setHighlightedNodeIds(ids);
            // Auto-zoom to fit after a delay to ensure nodes are stable
            setTimeout(() => {
                if (fgRef.current) fgRef.current.zoomToFit(1000, 50);
            }, 1000);
        } else {
            setHighlightedNodeIds([]);
        }
    }, [searchParams]);


    // State for generated RAG tutorials
    const [ragContent, setRagContent] = useState({});

    const handleNodeClick = (node) => {
        setSelectedNode(node);
        const currentZoom = fgRef.current.zoom();
        const shift = (window.innerWidth / 4) / currentZoom;
        fgRef.current.centerAt(node.x + shift, node.y, 1000);

        // Fetch remedial RAG content if it's a weak node and we haven't fetched it yet
        if (highlightedNodeIds.includes(node.id) && !ragContent[node.id]) {
            fetch('http://localhost:8000/generate-remedial-content', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ topic_name: node.name })
            })
            .then(res => res.json())
            .then(data => {
                setRagContent(prev => ({ ...prev, [node.id]: data.remedial_plan }));
            })
            .catch(err => {
                console.error("RAG fetch error:", err);
                setRagContent(prev => ({ ...prev, [node.id]: "Error generating AI tutorial. Please review standard material." }));
            });
        }
    };

    const handleBackgroundClick = () => {
        setSelectedNode(null);
        fgRef.current.zoomToFit(1000);
    };

    const bgColor = theme === 'dark' ? '#0f172a' : '#f8fafc';
    const textColor = theme === 'dark' ? '#f1f5f9' : '#1e293b';

    return (
        <div className="h-screen flex flex-col overflow-hidden bg-slate-50 dark:bg-slate-950 font-sans transition-colors duration-300">

            {/* Custom Header similar to original */}
            <header className="h-32 w-full flex items-center justify-between px-12 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 z-20 transition-all duration-300">
                <div className="flex items-center gap-4">
                    <button onClick={() => navigate('/dashboard')} className="px-4 py-1.5 rounded-full border border-blue-500 text-blue-500 hover:bg-blue-500 hover:text-white transition-all text-sm flex items-center gap-2">
                        <ArrowLeft className="w-4 h-4" /> Back
                    </button>
                    <div>
                        <h1 className="text-xl font-bold text-slate-800 dark:text-blue-400 tracking-wide flex items-baseline gap-2">
                            Data Structures <span className="text-sm font-normal text-slate-500 dark:text-slate-500 tracking-normal">// Interactive Canvas</span>
                        </h1>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <button
                        onClick={() => setViewMode(prev => prev === 'focused' ? 'galaxy' : 'focused')}
                        className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider transition-all ${viewMode === 'galaxy'
                            ? 'bg-purple-600 text-white shadow-lg shadow-purple-500/20'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                            }`}
                    >
                        {viewMode === 'focused' ? <Globe className="w-3 h-3" /> : <Share2 className="w-3 h-3" />}
                        {viewMode === 'focused' ? 'Enter Galaxy Mode' : 'Focus View'}
                    </button>
                </div>
            </header>

            {/* Weak Areas Notification */}
            {highlightedNodeIds.length > 0 && (
                <div className="absolute top-36 left-1/2 transform -translate-x-1/2 z-30 bg-red-500 text-white px-6 py-3 rounded-full shadow-xl flex items-center gap-3 animate-fade-in-down">
                    <AlertCircle className="w-5 h-5" />
                    <span className="font-bold">Focus Area Detected:</span>
                    <span className="text-sm opacity-90">We found {highlightedNodeIds.length} topics that need more attention.</span>
                </div>
            )}

            {/* Navigation Bar (Original Style) - Only visible in Focused Mode */}
            {viewMode === 'focused' && (
                <nav className="flex overflow-x-auto border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 backdrop-blur list-none scrollbar-hide z-10">
                    {dsModules.map(m => (
                        <button
                            key={m.id}
                            onClick={() => setActiveModuleId(m.id)}
                            className={`flex-shrink-0 px-6 py-3 text-sm font-medium transition-all border-b-2 ${activeModuleId === m.id
                                ? 'border-blue-500 text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/10'
                                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                                }`}
                        >
                            {m.title}
                        </button>
                    ))}
                </nav>
            )}

            <div className="flex-1 relative">
                <ForceGraph2D
                    ref={fgRef}
                    graphData={graphData}
                    backgroundColor="rgba(0,0,0,0)"

                    // --- NODE RENDERING ---
                    nodeCanvasObject={(node, ctx, globalScale) => {
                        const label = node.name;
                        const fontSize = (node.group === "main" ? 14 : 12) / globalScale;
                        const isSelected = selectedNode && node.id === selectedNode.id;
                        const isHighlighted = highlightedNodeIds.includes(node.id);
                        const isLight = theme === 'light';

                        // 1. Draw Outer Glow (Halo)
                        if (node.group === "main" || isSelected || isHighlighted) {
                            ctx.beginPath();
                            ctx.arc(node.x, node.y, node.val * (isSelected ? 1.5 : (isHighlighted ? 1.8 : 1.2)), 0, 2 * Math.PI, false);

                            let haloColor = isLight ? "rgba(0,0,0,0.05)" : "rgba(255,255,255,0.1)";
                            if (isSelected) haloColor = "rgba(255, 215, 0, 0.3)";
                            if (isHighlighted) haloColor = "rgba(239, 68, 68, 0.4)"; // Red glow for weak nodes

                            ctx.fillStyle = haloColor;
                            ctx.fill();
                        }

                        // 2. Draw Node Circle
                        ctx.beginPath();
                        ctx.arc(node.x, node.y, node.val, 0, 2 * Math.PI, false);

                        let nodeColor = node.color;
                        if (!nodeColor || node.group !== 'main') {
                            nodeColor = isLight ? "#666666" : "#ffffff";
                        }
                        if (isHighlighted) nodeColor = "#ef4444"; // Red for weak nodes
                        if (isSelected) nodeColor = "#ffd700";

                        ctx.fillStyle = nodeColor;
                        ctx.shadowBlur = (isSelected || isHighlighted) ? 30 : 15;
                        ctx.shadowColor = (isSelected || isHighlighted) ? nodeColor : nodeColor;
                        ctx.fill();
                        ctx.shadowBlur = 0; // Reset

                        // 3. Draw Text Label
                        ctx.font = `${node.group === "main" ? "bold" : ""} ${fontSize}px Sans-Serif`;
                        ctx.textAlign = "center";
                        ctx.textBaseline = "middle";
                        ctx.fillStyle = isLight ? "#1a1a1a" : "#ffffff";

                        if (isHighlighted) {
                            ctx.fillStyle = "#ef4444"; // Red text for weak nodes
                            ctx.font = `bold ${fontSize * 1.2}px Sans-Serif`; // Larger text
                        }

                        ctx.fillText(label, node.x, node.y + node.val + 8);
                    }}

                    nodePointerAreaPaint={(node, color, ctx) => {
                        ctx.fillStyle = color;
                        ctx.beginPath();
                        ctx.arc(node.x, node.y, node.val + 5, 0, 2 * Math.PI, false);
                        ctx.fill();
                    }}

                    // --- LINK RENDERING ---
                    linkColor={link => {
                        if (selectedNode && (link.source.id === selectedNode.id || link.target.id === selectedNode.id)) {
                            // Use the color of the connected node
                            return selectedNode.color || "#ff0055";
                        }
                        return theme === 'light' ? "rgba(0, 102, 204, 0.2)" : "rgba(137, 207, 240, 0.2)";
                    }}
                    linkWidth={link => (selectedNode && (link.source.id === selectedNode.id || link.target.id === selectedNode.id)) ? 3 : 2}
                    linkDirectionalParticles={3}
                    linkDirectionalParticleWidth={3}
                    linkDirectionalParticleColor={() => theme === 'light' ? "#0066cc" : "#89cff0"}

                    onNodeClick={handleNodeClick}
                    onBackgroundClick={handleBackgroundClick}

                    // Forces
                    d3AlphaDecay={0.02}
                    d3VelocityDecay={0.3}
                />


                {/* Info Panel - Sliding from right */}
                <div
                    className={`absolute right-4 top-4 w-80 glass-panel p-6 rounded-xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border-l-[3px] shadow-2xl transition-all duration-300 transform ${selectedNode ? 'translate-x-0 opacity-100' : 'translate-x-[120%] opacity-0'
                        }`}
                    style={{ borderLeftColor: selectedNode?.color || '#3b82f6' }}
                >
                    {selectedNode && (
                        <>
                            <h4 className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: selectedNode.color || '#3b82f6' }}>
                                {selectedNode.group === 'main' ? 'Main Module' : 'Prerequisite'}
                            </h4>
                            <h2 className="text-xl font-bold mb-3 text-slate-800 dark:text-slate-100">
                                {selectedNode.name}
                            </h2>
                            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
                                {selectedNode.detail || selectedNode.desc || "No description available."}
                            </p>

                                {selectedNode.why && (
                                    <div className="mb-4">
                                        <h5 className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">
                                            Why it's Required
                                        </h5>
                                        <p className="text-xs text-slate-600 dark:text-slate-300 italic border-l-2 border-slate-300 dark:border-slate-700 pl-3">
                                            {selectedNode.why}
                                        </p>
                                    </div>
                                )}

                                {/* RAG AI Remedial Tutorial (Only for Weak Nodes) */}
                                {highlightedNodeIds.includes(selectedNode.id) && (
                                    <div className="mb-4 p-4 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
                                        <h5 className="text-xs font-bold uppercase text-red-600 dark:text-red-400 mb-2 flex items-center gap-2">
                                            <AlertCircle className="w-4 h-4" /> AI Remedial Tutorial
                                        </h5>
                                        {ragContent[selectedNode.id] ? (
                                            <div className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed max-h-48 overflow-y-auto pr-2 custom-scrollbar">
                                                {ragContent[selectedNode.id].split('\n').map((paragraph, i) => (
                                                    <p key={i} className="mb-2 last:mb-0">{paragraph}</p>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="flex flex-col items-center justify-center py-4">
                                                <div className="w-5 h-5 border-2 border-red-300 border-t-red-600 rounded-full animate-spin mb-2"></div>
                                                <span className="text-xs text-red-600/80">Generating curriculum...</span>
                                            </div>
                                        )}
                                    </div>
                                )}

                            {selectedNode.references && (
                                <div className="mb-6">
                                    <h5 className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">
                                        References
                                    </h5>
                                    <ul className="text-xs text-blue-600 dark:text-blue-400 space-y-1 list-disc list-inside">
                                        {Array.isArray(selectedNode.references)
                                            ? selectedNode.references.map((ref, idx) => <li key={idx}>{ref}</li>)
                                            : <li>{selectedNode.references}</li>
                                        }
                                    </ul>
                                </div>
                            )}

                            <div className="flex flex-col gap-3">
                                {selectedNode.group === 'main' && (
                                    <>
                                        <Link
                                            to={`/quiz?topic=${selectedNode.name}`}
                                            className="w-full py-2.5 text-center bg-blue-600 text-white rounded-lg text-sm font-bold hover:bg-blue-700 transition-colors shadow-lg shadow-blue-600/20 flex items-center justify-center gap-2"
                                        >
                                            Take Quiz
                                        </Link>
                                        <Link
                                            to={`/descriptive-test?topic=${selectedNode.name}`}
                                            className="w-full py-2.5 text-center bg-purple-600 text-white rounded-lg text-sm font-bold hover:bg-purple-700 transition-colors shadow-lg shadow-purple-600/20 flex items-center justify-center gap-2"
                                        >
                                            Descriptive Test
                                        </Link>
                                        <Link
                                            to={`/coding-test?topic=${selectedNode.name}`}
                                            className="w-full py-2.5 text-center bg-emerald-600 text-white rounded-lg text-sm font-bold hover:bg-emerald-700 transition-colors shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2"
                                        >
                                            Coding Test
                                        </Link>
                                    </>
                                )}
                                <button
                                    onClick={handleBackgroundClick}
                                    className="w-full py-2 border border-slate-300 dark:border-slate-700 rounded-lg text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800 dark:text-slate-300 transition-colors"
                                >
                                    Close
                                </button>
                            </div>
                        </>
                    )}
                </div>

                <div className="absolute bottom-6 left-6 pointer-events-none text-xs font-mono text-slate-400 dark:text-slate-600">
                    &gt; MODE: {viewMode.toUpperCase()} | Drag to pan • Scroll to zoom
                </div>
            </div>
        </div>
    );
}

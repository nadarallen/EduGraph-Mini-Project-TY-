import React, { useMemo, useState, useRef, useEffect } from 'react';
import ForceGraph2D from 'react-force-graph-2d';
import { useTheme } from '../context/ThemeContext';
import { dsModules } from '../data/modules';
import Navbar from '../components/layout/Navbar';
import { ArrowLeft, BookOpen, AlertCircle, Share2, Globe } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import ModuleSelector from '../components/visuals/ModuleSelector';

export default function Expand() {
    const { theme, toggleTheme } = useTheme();
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const fgRef = useRef();

    // State
    const [selectedNode, setSelectedNode] = useState(null);
    const [viewMode, setViewMode] = useState('focused'); // 'focused' (original) or 'galaxy' (new)
    const [dynamicModules, setDynamicModules] = useState(dsModules);
    const [showModuleSelector, setShowModuleSelector] = useState(false);
    const [loadingModules, setLoadingModules] = useState(false);
    const [loadingError, setLoadingError] = useState(null);

    const [activeModuleId, setActiveModuleId] = useState(searchParams.get('module') || dynamicModules[0]?.id);

    useEffect(() => {
        setLoadingModules(true);
        fetch('http://localhost:5001/api/syllabus/graph-data')
            .then(res => {
                if (!res.ok) throw new Error("Failed to fetch dynamic graph data");
                return res.json();
            })
            .then(data => {
                if (data && data.length > 0) {
                    // Force alphabetical sorting on the frontend to ensure legacy "ds-X" indices correctly map
                    // to dynamically generated modules whose database fetch order may be natively scrambled.
                    data.sort((a, b) => (a.title || "").localeCompare(b.title || ""));
                    
                    setDynamicModules(data);
                    setLoadingError(null);
                    
                    let targetId = searchParams.get('module') || activeModuleId;
                    
                    // The Dashboard uses legacy 'ds-1', 'ds-2', etc. ids. 
                    // We must map these static dashboard buttons to the dynamic AI-generated indices!
                    if (targetId && targetId.startsWith('ds-') && targetId.length <= 4) {
                        const idx = parseInt(targetId.replace('ds-', '')) - 1;
                        if (!isNaN(idx) && data[idx]) {
                            targetId = data[idx].id;
                        }
                    }

                    // Update active module if it's invalid
                    if (!data.find(m => m.id === targetId)) {
                        setActiveModuleId(data[0].id);
                    } else {
                        setActiveModuleId(targetId);
                    }
                } else {
                    setLoadingError("No modules found");
                }
            })
            .catch(err => {
                console.error("Could not fetch dynamic modules:", err);
                setLoadingError(err.message);
                // Fallback to static modules if available
                if (dsModules.length > 0) {
                    setDynamicModules(dsModules);
                }
            })
            .finally(() => {
                setLoadingModules(false);
            });
    }, []);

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

    // Sync URL with active module without stacking browser history
    useEffect(() => {
        if (activeModuleId && !activeModuleId.startsWith("ds-")) {
            setSearchParams(prev => {
                const newParams = new URLSearchParams(prev);
                if (newParams.get('module') !== activeModuleId) {
                    newParams.set('module', activeModuleId);
                    return newParams;
                }
                return prev;
            }, { replace: true });
        }
    }, [activeModuleId, setSearchParams]);

    // Handle incoming URL changes (Sidebar/Dashboard Clicks)
    useEffect(() => {
        let newModuleId = searchParams.get('module');
        if (newModuleId && dynamicModules.length > 0) {
            // Complete map from ALL static legacy IDs -> positional index
            const legacyIdToIndex = {
                'ds-intro': 0,
                'ds-stacks': 1,
                'ds-linked': 2,
                'ds-trees': 3,
                'ds-graphs': 4,
                'ds-search': 5,
                // Short numeric form fallback
                'ds-1': 0, 'ds-2': 1, 'ds-3': 2,
                'ds-4': 3, 'ds-5': 4, 'ds-6': 5
            };

            if (legacyIdToIndex.hasOwnProperty(newModuleId)) {
                const idx = legacyIdToIndex[newModuleId];
                if (dynamicModules[idx]) {
                    newModuleId = dynamicModules[idx].id;
                }
            }

            // Only update if it exists in dynamic modules and actually changed
            if (newModuleId !== activeModuleId && dynamicModules.find(m => m.id === newModuleId)) {
                setActiveModuleId(newModuleId);
            }
        }
    }, [searchParams, dynamicModules]);

    // Transform Data based on View Mode
    const graphData = useMemo(() => {
        // Primary then Secondary Colors exactly as requested
        const colorPalette = [
            '#ff0000', // Red (Primary)
            '#3b82f6', // Blue (Primary)
            '#eab308', // Yellow (Primary)
            '#f97316', // Orange (Secondary)
            '#a855f7', // Purple (Secondary)
            '#14b8a6', // Teal (Secondary)
            '#ec4899', // Pink
            '#06b6d4', // Cyan
            '#8b5cf6', // Violet
            '#10b981', // Emerald
        ];

        if (viewMode === 'galaxy') {
            // --- NEW CONNECTED VIEW (ALL MODULES) ---
            const nodes = dynamicModules.map((m, index) => ({
                id: m.id,
                name: m.title,
                val: 25,
                group: 'main',
                color: completedNodeIds.includes(m.id) ? '#22c55e' : colorPalette[index % colorPalette.length],
                isCompleted: completedNodeIds.includes(m.id),
                desc: m.longDescription,
                ...m
            }));

            // Add "Concept" nodes for all prerequisites to link them together naturally?
            // Or just link known modules.
            // For the "Galaxy", let's be smart: Link modules that share prerequisites or link linearly?
            // Let's just dump everything like before but cleaner.
            const links = [];

            const prereqNameMap = new Map(); // Keep track of shared prerequisites by name

            // Add nodes for "concepts" (prerequisites) to create a web
            dynamicModules.forEach(m => {
                if (m.prerequisites) {
                    m.prerequisites.forEach(p => {
                        // Normalize title to catch identical concepts with different AI IDs
                        const normalizedTitle = p.title.toLowerCase().trim();
                        let targetPrereqId = p.id;

                        // Deduplicate logic: if this exact concept name already exists, reuse its ID!
                        if (prereqNameMap.has(normalizedTitle)) {
                            targetPrereqId = prereqNameMap.get(normalizedTitle);
                        } else {
                            // New concept: save its ID and push to graph
                            prereqNameMap.set(normalizedTitle, p.id);
                            if (!nodes.find(n => n.id === p.id)) {
                                nodes.push({
                                    id: p.id,
                                    name: p.title,
                                    val: 10,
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
                            }
                        }
                        
                        // Create link from shared prereq -> main module
                        links.push({ source: targetPrereqId, target: m.id });
                    });
                }
            });

            // ADD BACKBONE LINKS: Link main modules sequentially to form a massive, beautiful arc
            for (let i = 0; i < dynamicModules.length - 1; i++) {
                links.push({
                    source: dynamicModules[i].id,
                    target: dynamicModules[i + 1].id,
                    isBackbone: true,
                    backboneIndex: i,
                    totalBackboneLinks: dynamicModules.length - 1
                });
            }

            return { nodes, links };
        } else {
            // --- FOCUSED VIEW (ORIGINAL HTML LOGIC) ---
            const moduleIndex = dynamicModules.findIndex(m => m.id === activeModuleId);
            const module = dynamicModules[moduleIndex];
            if (!module) return { nodes: [], links: [] };

            const modColor = completedNodeIds.includes(module.id) ? '#22c55e' : colorPalette[moduleIndex % colorPalette.length];

            const nodes = [
                {
                    id: module.id,
                    name: module.title,
                    desc: module.longDescription,
                    group: 'main',
                    color: modColor,
                    val: 25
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
                        val: 10
                    });
                    links.push({ source: module.id, target: p.id });
                });
            }

            return { nodes, links };
        }
    }, [viewMode, activeModuleId, theme, completedNodeIds]);

    // Center and Spread graph on data change
    useEffect(() => {
        // Wait for the force graph engine to ingest the new graphData before we tweak its physics
        setTimeout(() => {
            try {
                if (fgRef.current) {
                    // Safely check if forces actually exist before tuning them
                    const chargeForce = fgRef.current.d3Force('charge');
                    if (chargeForce) chargeForce.strength(-400); 

                    const linkForce = fgRef.current.d3Force('link');
                    if (linkForce) linkForce.distance(link => link.isBackbone ? 250 : 120);

                    // WAKE UP THE ENGINE safely
                    fgRef.current.d3ReheatSimulation();

                    setTimeout(() => {
                        if (fgRef.current) fgRef.current.zoomToFit(1000, 100);
                    }, 1000);
                }
            } catch (err) {
                console.warn("Minor physics tuning skipped due to layout timing:", err);
            }
        }, 300);

        setSelectedNode(null);
        // If focused mode, auto-select main module?
        if (viewMode === 'focused') {
            const m = dynamicModules.find(x => x.id === activeModuleId);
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

    const handleModuleSelection = (moduleId) => {
        const moduleExists = dynamicModules.find(m => m.id === moduleId);
        
        if (!moduleExists) {
            console.error(`Invalid module ID: ${moduleId}`);
            // Fallback to first module
            setActiveModuleId(dynamicModules[0]?.id);
        } else {
            setActiveModuleId(moduleId);
        }
        
        setViewMode('focused');
        setShowModuleSelector(false);
    };

    const handleCloseModuleSelector = () => {
        setShowModuleSelector(false);
        // Remain in Galaxy View
    };

    const handleNodeClick = (node) => {
        setSelectedNode(node);
        const currentZoom = fgRef.current.zoom();
        const shift = (window.innerWidth / 4) / currentZoom;
        fgRef.current.centerAt(node.x + shift, node.y, 1000);

        // Fetch remedial RAG content if it's a weak node and we haven't fetched it yet
        if (highlightedNodeIds.includes(node.id) && !ragContent[node.id]) {
            fetch('http://localhost:8001/generate-remedial-content', {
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
                    <button onClick={() => navigate(-1)} className="px-4 py-1.5 rounded-full border border-blue-500 text-blue-500 hover:bg-blue-500 hover:text-white transition-all text-sm flex items-center gap-2">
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
                        onClick={toggleTheme}
                        className="flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider transition-all bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700"
                    >
                        {theme === 'dark' ? '☀ Light' : '☾ Dark'}
                    </button>
                    <button
                        onClick={() => {
                            if (viewMode === 'focused') {
                                // Switching from Focus to Galaxy - direct transition
                                setViewMode('galaxy');
                            } else {
                                // Switching from Galaxy to Focus - show module selector
                                setShowModuleSelector(true);
                            }
                        }}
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
                    {dynamicModules.map(m => (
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

                    // Disable interactions when modal is open
                    onNodeClick={showModuleSelector ? null : handleNodeClick}
                    onBackgroundClick={showModuleSelector ? null : handleBackgroundClick}
                    enableNodeDrag={!showModuleSelector}
                    enableZoomInteraction={!showModuleSelector}
                    enablePanInteraction={!showModuleSelector}

                    // --- NODE RENDERING ---
                    nodeCanvasObject={(node, ctx, globalScale) => {
                        const safeVal = node.val || 5; // FAILSAFE against phantom nodes
                        const label = node.name || "Concept";
                        const fontSize = (node.group === "main" ? 14 : 12) / globalScale;
                        const isSelected = selectedNode && node.id === selectedNode.id;
                        const isHighlighted = highlightedNodeIds.includes(node.id);
                        const isLight = theme === 'light';

                        // 1. Draw Outer Glow (Halo)
                        if (node.group === "main" || isSelected || isHighlighted) {
                            ctx.beginPath();
                            ctx.arc(node.x, node.y, safeVal * (isSelected ? 1.5 : (isHighlighted ? 1.8 : 1.2)), 0, 2 * Math.PI, false);

                            let haloColor = isLight ? "rgba(0,0,0,0.05)" : "rgba(255,255,255,0.1)";
                            if (isSelected) haloColor = "rgba(255, 215, 0, 0.3)";
                            if (isHighlighted) haloColor = "rgba(239, 68, 68, 0.4)"; // Red glow for weak nodes

                            ctx.fillStyle = haloColor;
                            ctx.fill();
                        }

                        // 2. Draw Node Circle
                        ctx.beginPath();
                        ctx.arc(node.x, node.y, safeVal, 0, 2 * Math.PI, false);

                        let nodeColor = node.color;
                        if (!nodeColor || node.group !== 'main') {
                            nodeColor = isLight ? "#666666" : "#ffffff";
                        }
                        if (isHighlighted) nodeColor = "#ff1111ff"; // Red for weak nodes
                        if (isSelected) nodeColor = "#ffd700";

                        ctx.fillStyle = nodeColor;
                        if (isSelected || isHighlighted) {
                            ctx.shadowBlur = 30;
                            ctx.shadowColor = nodeColor;
                        } else {
                            ctx.shadowBlur = 0;
                        }
                        ctx.fill();
                        ctx.shadowBlur = 0; // Reset

                        // 3. Draw Text Label conditionally to prevent clutter
                        const showText = node.group === "main" || isSelected || isHighlighted || globalScale > 1.2;

                        if (showText) {
                            ctx.font = `${node.group === "main" ? "bold" : ""} ${fontSize}px Sans-Serif`;
                            ctx.textAlign = "center";
                            ctx.textBaseline = "middle";
                            ctx.fillStyle = isLight ? "#1a1a1a" : "#ffffff";

                            if (isHighlighted) {
                                ctx.fillStyle = "#ff0000ff"; // Red text for weak nodes
                                ctx.font = `bold ${fontSize * 1.2}px Sans-Serif`; // Larger text
                            } else if (node.group !== "main") {
                                // Slightly dim text for concepts so they don't overpower main modules
                                ctx.fillStyle = isLight ? "#666666" : "#a3a3a3";
                            }

                            ctx.fillText(label, node.x, node.y + safeVal + (12 / globalScale));
                        }
                    }}

                    nodePointerAreaPaint={(node, color, ctx) => {
                        const safeVal = node.val || 5;
                        ctx.fillStyle = color;
                        ctx.beginPath();
                        ctx.arc(node.x, node.y, safeVal + 5, 0, 2 * Math.PI, false);
                        ctx.fill();
                    }}

                    // --- LINK RENDERING ---
                    linkCanvasObjectMode={link => link.isBackbone ? 'replace' : undefined}
                    linkCanvasObject={(link, ctx) => {
                        const start = link.source;
                        const end = link.target;
                        
                        if (typeof start.x !== 'number' || typeof start.y !== 'number' ||
                            typeof end.x !== 'number' || typeof end.y !== 'number') return;
                            
                        // Generate Gradient from Start Node Color to End Node Color
                        const grad = ctx.createLinearGradient(start.x, start.y, end.x, end.y);
                        grad.addColorStop(0, start.color || '#3b82f6');
                        grad.addColorStop(1, end.color || '#a855f7');
                        
                        ctx.strokeStyle = grad;
                        ctx.lineWidth = 5; 
                        
                        ctx.beginPath();
                        ctx.moveTo(start.x, start.y);
                        ctx.lineTo(end.x, end.y);
                        ctx.stroke();

                        // --- CUSTOM GLOBAL BACKBONE PARTICLE ---
                        if (link.isBackbone && typeof link.backboneIndex === 'number' && link.totalBackboneLinks > 0) {
                            // Cycle duration for the entire path from Mod 1 to the end
                            const CYCLE_DURATION = 8000; // 8 seconds total
                            const now = Date.now();
                            const progressTotal = (now % CYCLE_DURATION) / CYCLE_DURATION; // 0.0 to 1.0 progress total
                            
                            // Which link is currently active?
                            const activeLinkIndex = Math.floor(progressTotal * link.totalBackboneLinks);
                            
                            // If this link is the currently active one, draw the particle on it!
                            if (link.backboneIndex === activeLinkIndex) {
                                // Calculate particle progress solely within THIS link segment (0.0 to 1.0)
                                const linkProgress = (progressTotal * link.totalBackboneLinks) - activeLinkIndex;
                                
                                // physical math mapping for the dot position
                                const px = start.x + (end.x - start.x) * linkProgress;
                                const py = start.y + (end.y - start.y) * linkProgress;
                                
                                // Draw particle seamlessly
                                ctx.beginPath();
                                ctx.arc(px, py, 12, 0, 2 * Math.PI, false);
                                // Filling with `grad` assigns it the EXACT linear gradient color exactly where it's currently at!
                                ctx.fillStyle = grad; 
                                ctx.shadowBlur = 10;
                                ctx.shadowColor = "#ffffff"; // intense white glow so it pops against the solid gradient background line
                                ctx.fill();
                                ctx.shadowBlur = 0;
                                
                                // Add a solid white core to make the particle look like pure energy
                                ctx.beginPath();
                                ctx.arc(px, py, 6, 0, 2 * Math.PI, false);
                                ctx.fillStyle = "#ffffff";
                                ctx.fill();
                            }
                        }
                    }}
                    linkColor={link => {
                        if (selectedNode && (link.source.id === selectedNode.id || link.target.id === selectedNode.id)) {
                            // Use the color of the connected node
                            return selectedNode.color || "#ff0055";
                        }
                        if (link.isBackbone) {
                            return theme === 'light' ? "rgba(0, 102, 204, 0.4)" : "rgba(137, 207, 240, 0.4)";
                        }
                        return theme === 'light' ? "rgba(0, 102, 204, 0.2)" : "rgba(137, 207, 240, 0.2)";
                    }}
                    linkWidth={link => {
                        return (selectedNode && (link.source.id === selectedNode.id || link.target.id === selectedNode.id)) ? 3 : 2;
                    }}
                    linkLineDash={() => []} // Explicitly force solid lines
                    linkDirectionalParticles={link => (link.isBackbone ? 0 : 3)}
                    linkDirectionalParticleWidth={4}
                    linkDirectionalParticleColor={link => link.source?.color || link.target?.color || (theme === 'light' ? "#ffffff" : "#ffffff")}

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

            {/* Module Selector Modal */}
            <ModuleSelector
                isOpen={showModuleSelector}
                onClose={handleCloseModuleSelector}
                modules={dynamicModules}
                completedModuleIds={completedNodeIds}
                onSelectModule={handleModuleSelection}
                theme={theme}
                loading={loadingModules}
                error={loadingError}
            />
        </div>
    );
}
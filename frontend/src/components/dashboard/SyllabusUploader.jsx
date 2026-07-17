import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Network, UploadCloud, CheckCircle, Loader2, Lock, ChevronDown, ChevronUp, ArrowRight } from 'lucide-react';
import { API } from '../../api';

export default function SyllabusUploader({ approvedSubjects, selectedSubjectId: initialSubjectId }) {
    const navigate = useNavigate();

    // If parent passes approvedSubjects, use those; otherwise fetch independently
    const [facultySubjects, setFacultySubjects] = useState([]);
    const [selectedSubjectId, setSelectedSubjectId] = useState('');
    const [subjectName, setSubjectName] = useState('');

    const [modules, setModules] = useState([
        "Module 1: Introduction to Data Structures and Algorithms",
        "Module 2: Stacks and Queues",
        "Module 3: Linked Lists",
        "Module 4: Trees (BST, AVL)",
        "Module 5: Graphs and Traversals",
        "Module 6: Searching and Sorting Algorithms"
    ]);
    const [loading, setLoading]           = useState(false);
    const [checkingStatus, setCheckingStatus] = useState(false);
    const [success, setSuccess]           = useState(false);
    const [error, setError]               = useState(null);
    const [isLocked, setIsLocked]         = useState(false);

    // Edge explanations from graph JSON
    const [graphEdges, setGraphEdges]     = useState([]);    // { module, prereq, reason }[]
    const [showEdges, setShowEdges]       = useState(false);

    // ── Populate subject list ──────────────────────────────────────────────
    useEffect(() => {
        const init = async () => {
            // Prefer parent-passed list
            const source = approvedSubjects?.length > 0
                ? approvedSubjects
                : await (async () => {
                    const user = JSON.parse(localStorage.getItem('user') || '{}');
                    if (!user.id) return [];
                    try {
                        const res = await API.get(`/faculty/my-subjects?facultyId=${user.id}`);
                        return res.data.filter(s => s.status === 'approved');
                    } catch { return []; }
                })();

            setFacultySubjects(source);
            if (source.length > 0) {
                const target = initialSubjectId 
                    ? (source.find(s => s.subjectId._id === initialSubjectId) || source[0])
                    : source[0];
                setSelectedSubjectId(target.subjectId._id);
                setSubjectName(target.subjectId.name);
            } else {
                // Legacy fallback
                const user = JSON.parse(localStorage.getItem('user') || '{}');
                if (user.subject) {
                    setFacultySubjects([{ subjectId: { _id: user.subject, name: user.subject, code: 'N/A' }, status: 'approved' }]);
                    setSelectedSubjectId(user.subject);
                    setSubjectName(user.subject);
                }
            }
        };
        init();
    }, [approvedSubjects]);

    // ── Check graph status whenever subjectId changes ──────────────────────
    useEffect(() => {
        if (!selectedSubjectId) return;
        const checkStatus = async () => {
            setCheckingStatus(true);
            try {
                const res = await API.get(`/syllabus/graph-status/${selectedSubjectId}`);
                const { isLocked: locked, generatedGraphJSON, exists } = res.data;
                setIsLocked(locked);
                if (exists && generatedGraphJSON?.length > 0) {
                    setSuccess(true);
                    extractEdges(generatedGraphJSON);
                    
                    // Populate modules from existing graph to show what was created
                    const modTitles = generatedGraphJSON.map(m => m.title);
                    if (modTitles.length === 6) {
                        setModules(modTitles);
                    }
                } else {
                    setSuccess(false);
                    setGraphEdges([]);
                    // Reset to defaults if no graph exists
                    setModules([
                        "Module 1: Introduction to Data Structures and Algorithms",
                        "Module 2: Stacks and Queues",
                        "Module 3: Linked Lists",
                        "Module 4: Trees (BST, AVL)",
                        "Module 5: Graphs and Traversals",
                        "Module 6: Searching and Sorting Algorithms"
                    ]);
                }
            } catch {
                setIsLocked(false);
                setSuccess(false);
            } finally {
                setCheckingStatus(false);
            }
        };
        checkStatus();
    }, [selectedSubjectId]);

    // ── Extract prerequisite edges for display ────────────────────────────
    const extractEdges = (graphJSON) => {
        const edges = [];
        graphJSON.forEach(mod => {
            (mod.prerequisites || []).forEach(prereq => {
                edges.push({
                    module: mod.title,
                    prereq: prereq.title,
                    reason: prereq.reason || prereq.why || 'No explanation provided.',
                });
            });
        });
        setGraphEdges(edges);
    };

    // ── Handlers ──────────────────────────────────────────────────────────
    const handleSubjectChange = (e) => {
        const sid = e.target.value;
        setSelectedSubjectId(sid);
        setSuccess(false);
        setError(null);
        const sub = facultySubjects.find(s => s.subjectId._id === sid);
        if (sub) setSubjectName(sub.subjectId.name);
    };

    const handleModuleChange = (index, value) => {
        const newMods = [...modules];
        newMods[index] = value;
        setModules(newMods);
    };

    const handleGenerateGraph = async () => {
        setLoading(true);
        setError(null);
        setSuccess(false);
        setGraphEdges([]);
        try {
            const res = await API.post('/syllabus/generate-graph', {
                subjectId: selectedSubjectId,
                subject: subjectName,
                modules
            });
            setSuccess(true);
            setIsLocked(false);
            if (res.data?.data) extractEdges(res.data.data);
        } catch (err) {
            console.error(err);
            if (err.response?.status === 403) setIsLocked(true);
            setError(err.response?.data?.error || "Failed to generate dynamic graph");
        } finally {
            setLoading(false);
        }
    };

    const handleLockGraph = async () => {
        if (!window.confirm(
            "⚠️ WARNING: Once approved & locked, the graph cannot be regenerated or edited for this subject.\n\nProceed?"
        )) return;
        try {
            await API.put(`/syllabus/lock-graph/${selectedSubjectId}`);
            setIsLocked(true);
            alert("✅ Graph is now approved & locked. You can view it anytime.");
        } catch (err) {
            console.error(err);
            alert("Failed to lock graph.");
        }
    };

    if (checkingStatus) {
        return (
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm mb-8 flex items-center gap-3">
                <Loader2 className="w-5 h-5 animate-spin text-blue-500" />
                <span className="text-slate-500 text-sm">Checking graph status...</span>
            </div>
        );
    }

    return (
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm mb-8 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-16 bg-blue-500/5 dark:bg-blue-500/10 rounded-bl-[100px] pointer-events-none" />

            {/* Header */}
            <div className="flex items-center justify-between mb-8 relative z-10">
                <div className="flex items-center gap-4">
                    <div className={`p-3 rounded-2xl ${success ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-400' : 'bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-400'}`}>
                        <Network className="w-8 h-8" />
                    </div>
                    <div>
                        <h2 className="text-2xl font-black dark:text-white leading-tight">
                            {success ? "Knowledge Graph Workspace" : "AI Knowledge Graph Generator"}
                        </h2>
                        <p className="text-sm text-slate-500 font-medium">
                            {success 
                                ? `Active syllabus mapping for ${subjectName || 'this subject'}.` 
                                : "Map your 6 modules to generate a prerequisite-based knowledge graph via AI."}
                        </p>
                    </div>
                </div>
                {success && (
                    <div className="hidden sm:flex items-center gap-2 px-4 py-2 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700">
                        <CheckCircle className="w-4 h-4 text-emerald-500" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Live Graph Sync</span>
                    </div>
                )}
            </div>

            <div className="space-y-6 relative z-10">
                {/* Subject Selector (Always visible so they can switch) */}
                <div className="max-w-md">
                    <label className="block text-xs font-black uppercase tracking-widest mb-2 text-slate-400">Selected Subject</label>
                    <select
                        value={selectedSubjectId}
                        onChange={handleSubjectChange}
                        disabled={isLocked}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white font-bold focus:outline-none focus:ring-2 focus:ring-blue-500/50 disabled:opacity-75 transition-all"
                    >
                        {facultySubjects.length > 0 ? (
                            facultySubjects.map(sub => (
                                <option key={sub.subjectId._id} value={sub.subjectId._id}>
                                    {sub.subjectId.name} ({sub.subjectId.code || 'N/A'})
                                </option>
                            ))
                        ) : (
                            <option value="">No subjects found</option>
                        )}
                    </select>
                </div>

                {/* Conditional View: Reflection vs Generator Inputs */}
                {success ? (
                    /* REFLECTION VIEW: Show the "Reflected Graph" data instead of inputs */
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="md:col-span-2 space-y-4">
                             <div className="p-6 bg-slate-50 dark:bg-slate-950/50 rounded-2xl border border-slate-200 dark:border-slate-800">
                                <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 mb-4">Syllabus Structure</h3>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    {modules.map((mod, i) => (
                                        <div key={i} className="flex items-center gap-3 p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800">
                                            <div className="w-6 h-6 rounded-lg bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 flex items-center justify-center text-[10px] font-black">
                                                {i + 1}
                                            </div>
                                            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 truncate">{mod}</span>
                                        </div>
                                    ))}
                                </div>
                             </div>
                        </div>
                        <div className="space-y-4">
                             <div className="p-6 bg-blue-600 rounded-2xl text-white shadow-xl shadow-blue-500/30">
                                <div className="flex items-center gap-3 mb-4">
                                    <Network className="w-5 h-5 text-blue-200" />
                                    <h3 className="font-bold text-sm">Prerequisite Analysis</h3>
                                </div>
                                <div className="space-y-3">
                                    <div className="flex items-end justify-between">
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-blue-200">Total Connections</span>
                                        <span className="text-2xl font-black leading-none">{graphEdges.length}</span>
                                    </div>
                                    <p className="text-[10px] text-blue-100 leading-relaxed font-medium">
                                        The Knowledge Graph has been successfully generated using syllabus modules. Prerequisite paths are now live.
                                    </p>
                                </div>
                                <button
                                    onClick={() => navigate(`/expand?view=galaxy&subjectId=${selectedSubjectId}`)}
                                    className="w-full mt-6 py-3 bg-white text-blue-600 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-blue-50 transition-all shadow-lg"
                                >
                                    Open Visualizer
                                </button>
                             </div>
                        </div>
                    </div>
                ) : (
                    /* GENERATOR VIEW: Show module inputs */
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {modules.map((mod, index) => (
                            <div key={index}>
                                <label className="block text-xs font-semibold mb-1 text-slate-500 uppercase tracking-tight">Module {index + 1}</label>
                                <input
                                    type="text"
                                    value={mod}
                                    onChange={(e) => handleModuleChange(index, e.target.value)}
                                    className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 text-sm font-medium"
                                    placeholder={`Enter topic for Module ${index + 1}`}
                                />
                            </div>
                        ))}
                    </div>
                )}

                {/* Error */}
                {error && (
                    <div className="p-4 bg-red-50 text-red-600 rounded-xl text-sm border border-red-100">{error}</div>
                )}

                {/* Edge Explanations Panel (after generation) */}
                {(success || isLocked) && graphEdges.length > 0 && (
                    <div className="rounded-xl border border-blue-100 dark:border-blue-900/40 bg-blue-50/50 dark:bg-blue-900/10 overflow-hidden">
                        <button
                            className="w-full flex items-center justify-between px-5 py-3.5 text-sm font-bold text-blue-700 dark:text-blue-400"
                            onClick={() => setShowEdges(e => !e)}
                        >
                            <span>📖 Why these prerequisites? ({graphEdges.length} connections explained)</span>
                            {showEdges ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </button>
                        {showEdges && (
                            <div className="px-5 pb-5 space-y-2 max-h-80 overflow-y-auto">
                                {graphEdges.map((edge, i) => (
                                    <div key={i} className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-blue-100 dark:border-blue-900/30 text-sm">
                                        <div className="flex items-center gap-2 text-xs font-bold text-blue-600 dark:text-blue-400 mb-1.5 flex-wrap">
                                            <span className="bg-blue-100 dark:bg-blue-900/40 px-2 py-0.5 rounded-full">{edge.prereq}</span>
                                            <ArrowRight className="w-3 h-3 flex-shrink-0" />
                                            <span className="bg-indigo-100 dark:bg-indigo-900/40 px-2 py-0.5 rounded-full text-indigo-700 dark:text-indigo-400">{edge.module}</span>
                                        </div>
                                        <p className="text-slate-600 dark:text-slate-400 text-xs leading-relaxed">{edge.reason}</p>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* Status banners */}
                {success && !isLocked && (
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 rounded-2xl text-sm border border-emerald-100 dark:border-emerald-800 shadow-sm">
                        <div className="flex items-center gap-3">
                            <CheckCircle className="w-6 h-6 flex-shrink-0" />
                            <div>
                                <p className="font-bold">Graph Pending Final Approval</p>
                                <p className="text-xs opacity-75">Review the prerequisite analysis and modules. Once approved, it will be locked for the semester.</p>
                            </div>
                        </div>
                        <button
                            onClick={handleLockGraph}
                            className="whitespace-nowrap px-6 py-2.5 bg-emerald-600 text-white rounded-xl font-black text-xs uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-500/20"
                        >
                            Approve & Lock
                        </button>
                    </div>
                )}

                {isLocked && (
                    <div className="flex items-center justify-between gap-4 p-4 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-sm border border-slate-200 dark:border-slate-700">
                        <div className="flex items-center gap-2">
                            <Lock className="w-5 h-5 flex-shrink-0 text-slate-500" />
                            <div>
                                <span className="font-bold">Graph Approved & Locked</span>
                                <p className="text-xs text-slate-400 mt-0.5">This graph is finalized. No further generation or editing is allowed.</p>
                            </div>
                        </div>
                        <button
                            onClick={() => navigate(`/expand?view=galaxy&subjectId=${selectedSubjectId}`)}
                            className="whitespace-nowrap px-4 py-2 bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-lg font-bold hover:bg-slate-300 dark:hover:bg-slate-600 transition-all"
                        >
                            View Graph
                        </button>
                    </div>
                )}

                {/* Generate Button */}
                {!isLocked && !success && (
                    <button
                        onClick={handleGenerateGraph}
                        disabled={loading || !selectedSubjectId || facultySubjects.length === 0}
                        className="mt-6 flex items-center gap-2 justify-center w-full py-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl font-bold shadow-lg shadow-blue-500/25 transition-all disabled:opacity-70 disabled:cursor-not-allowed"
                    >
                        {loading ? (
                            <>
                                <Loader2 className="w-5 h-5 animate-spin" />
                                AI is analyzing and generating the Knowledge Graph... (~30s)
                            </>
                        ) : (
                            <>
                                <UploadCloud className="w-5 h-5" />
                                Generate Dynamic Graph
                            </>
                        )}
                    </button>
                )}
            </div>
        </div>
    );
}

import React, { useState, useEffect } from 'react';
import Navbar from '../components/layout/Navbar';
import Sidebar from '../components/layout/Sidebar';
import Background3D from '../components/background/Background3D';
import { dsModules } from '../data/modules';
import {
    GitBranch, Network, CheckCircle2, Layers,
    ArrowLeft, TrendingUp, Award, Clock,
    Target, Zap, Box, ClipboardCheck, FileText, Activity
} from 'lucide-react';
import { Link } from 'react-router-dom';
import axios from 'axios';

export default function Analytics() {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [detailedProgress, setDetailedProgress] = useState([]);
    const [graphStats, setGraphStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [submissions, setSubmissions] = useState([]);
    const [viewingPlan, setViewingPlan] = useState(null);

    useEffect(() => {
        const user = JSON.parse(localStorage.getItem('user') || '{}');
        const studentId = user.id || user._id;

        if (studentId) {
            // Fetch Graph Stats
            axios.get(`https://edugraph-mini-project-ty.onrender.com/api/course/ds-course/score/${studentId}`)
                .then(res => setGraphStats(res.data))
                .catch(err => console.error('Graph stats error:', err));

            // Fetch Submissions
            axios.get(`https://edugraph-mini-project-ty.onrender.com/api/student/${studentId}/submissions`)
                .then(res => setSubmissions(res.data))
                .catch(err => console.error('Submissions fetch error:', err));

            // Fetch Detailed Progress
            axios.get(`https://edugraph-mini-project-ty.onrender.com/api/student/${studentId}/detailed-progress`)
                .then(res => {
                    console.log("Analytics: Detailed progress fetched ✅", res.data);
                    setDetailedProgress(res.data);
                    setLoading(false);
                })
                .catch(err => {
                    console.error('Analytics: Detailed progress error ❌', err);
                    setLoading(false);
                });

            console.log("Analytics: Student ID:", studentId);
        } else {
            console.warn("Analytics: No studentId found in localStorage");
            setLoading(false);
        }
    }, []);

    const getChapterTitle = (topicId) => {
        // First try to find in modules
        const module = dsModules.find(m => m.id === topicId);
        if (module) return module.title;

        // Then try checking prerequisites inside modules (for sub-topic ids like p1, p2...)
        for (const mod of dsModules) {
            const prereq = mod.prerequisites?.find(p => p.id === topicId);
            if (prereq) return `Basics: ${prereq.title}`;
        }

        // Fallback to stylized ID
        return topicId?.replace('ds-', '').replace('-', ' ').toUpperCase() || 'GENERAL';
    };

    return (
        <div className="min-h-screen font-sans bg-slate-50 dark:bg-slate-950">
            <Background3D variant="default" />
            <Navbar type="dashboard" onSidebarToggle={() => setSidebarOpen(true)} />

            {/* AI Plan Modal */}
            {viewingPlan && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
                    <div className="glass-panel w-full max-w-2xl max-h-[80vh] overflow-y-auto rounded-3xl p-8 bg-white dark:bg-slate-900 shadow-2xl relative">
                        <button
                            onClick={() => setViewingPlan(null)}
                            className="absolute top-4 right-4 p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                            <Box className="w-6 h-6 rotate-45" />
                        </button>

                        <div className="flex items-center gap-3 mb-6">
                            <div className="p-3 bg-indigo-100 dark:bg-indigo-900/30 rounded-xl text-indigo-600">
                                <Activity className="w-6 h-6" />
                            </div>
                            <div>
                                <h3 className="text-2xl font-black text-slate-800 dark:text-white">AI Study Plan</h3>
                                <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">Targeted improvement path</p>
                            </div>
                        </div>

                        <div className="mb-6 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700">
                            <div className="flex justify-between items-center">
                                <div>
                                    <h4 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Assessment</h4>
                                    <p className="font-black text-slate-800 dark:text-white">{getChapterTitle(viewingPlan.topicId)}</p>
                                </div>
                                <div className="text-right">
                                    <h4 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Score</h4>
                                    <p className="font-black text-indigo-600 dark:text-indigo-400">{viewingPlan.score} / {viewingPlan.totalQuestions}</p>
                                </div>
                            </div>
                        </div>
                        {viewingPlan.aiPlan && viewingPlan.aiPlan.length > 0 ? (
                            <div className="space-y-6 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                                {viewingPlan.aiPlan.map((step, idx) => (
                                    <div key={idx} className="p-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 shadow-sm relative overflow-hidden group">
                                        <div className="absolute top-0 left-0 w-1 h-full bg-indigo-500"></div>
                                        <div className="flex justify-between items-start mb-2">
                                            <h4 className="text-lg font-bold text-slate-800 dark:text-slate-100 italic">Step {idx + 1}: {step.title}</h4>
                                            {step.parentModule && (
                                                <span className="px-2 py-1 rounded-md bg-indigo-100 dark:bg-indigo-900/30 text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-tighter">
                                                    Topic: {step.parentModule}
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">{step.description}</p>
                                        <div className="p-3 rounded-xl bg-indigo-50/50 dark:bg-indigo-900/10 border-l-4 border-indigo-400">
                                            <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-300 italic">"{step.why}"</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-10">
                                <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto mb-4" />
                                <p className="text-slate-600 dark:text-slate-400">No weak topics detected in this assessment. Great job!</p>
                            </div>
                        )}

                        <button
                            onClick={() => setViewingPlan(null)}
                            className="w-full mt-8 py-4 bg-slate-800 dark:bg-slate-700 text-white rounded-2xl font-bold hover:bg-slate-900 transition-all shadow-xl shadow-slate-900/20"
                        >
                            Back to Analytics
                        </button>
                    </div>
                </div>
            )}

            <div className="flex pt-16 min-h-screen">
                <Sidebar
                    isOpen={sidebarOpen}
                    onClose={() => setSidebarOpen(false)}
                    graphScore={graphStats?.graphScore}
                />

                <main className="flex-1 md:ml-64 p-6 md:p-10 max-w-7xl mx-auto w-full relative z-10">
                    <div className="mb-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <h1 className="text-3xl font-black text-slate-800 dark:text-white flex items-center gap-3">
                                <TrendingUp className="w-8 h-8 text-blue-600" />
                                Progress Analytics
                            </h1>
                            <p className="text-slate-500 mt-1 font-medium">Detailed breakdown of your learning journey & concept mastery.</p>
                        </div>
                        <div className="flex gap-2">
                            <Link
                                to="/expand?view=galaxy"
                                className="px-4 py-2 bg-blue-600 text-white rounded-xl shadow-lg shadow-blue-600/20 text-sm font-bold flex items-center gap-2 hover:bg-blue-700 transition-all"
                            >
                                <Network className="w-4 h-4" />
                                Dynamic Graph
                            </Link>
                        </div>
                    </div>

                    {loading ? (
                        <div className="flex items-center justify-center py-20">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                        </div>
                    ) : (
                        <div className="space-y-12">
                            {/* Top Stats Cluster */}
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                                <div className="glass-panel p-6 rounded-3xl bg-white/70 dark:bg-slate-900/60 border border-white/60 dark:border-slate-800 backdrop-blur-md">
                                    <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-2xl w-fit mb-4">
                                        <Target className="w-6 h-6 text-blue-600" />
                                    </div>
                                    <div className="text-2xl font-black text-slate-800 dark:text-white">{graphStats?.graphScore || 0}%</div>
                                    <div className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Mastery Score</div>
                                </div>

                                <div className="glass-panel p-6 rounded-3xl bg-white/70 dark:bg-slate-900/60 border border-white/60 dark:border-slate-800 backdrop-blur-md">
                                    <div className="p-3 bg-emerald-100 dark:bg-emerald-900/30 rounded-2xl w-fit mb-4">
                                        <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                                    </div>
                                    <div className="text-2xl font-black text-slate-800 dark:text-white">{graphStats?.completedTopics || 0} / {graphStats?.totalTopics || 0}</div>
                                    <div className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Units Mastered</div>
                                </div>

                                <div className="glass-panel p-6 rounded-3xl bg-white/70 dark:bg-slate-900/60 border border-white/60 dark:border-slate-800 backdrop-blur-md">
                                    <div className="p-3 bg-purple-100 dark:bg-purple-900/30 rounded-2xl w-fit mb-4">
                                        <Zap className="w-6 h-6 text-purple-600" />
                                    </div>
                                    <div className="text-2xl font-black text-slate-800 dark:text-white">85%</div>
                                    <div className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Learning Velocity</div>
                                </div>

                                <div className="glass-panel p-6 rounded-3xl bg-white/70 dark:bg-slate-900/60 border border-white/60 dark:border-slate-800 backdrop-blur-md">
                                    <div className="p-3 bg-orange-100 dark:bg-orange-900/30 rounded-2xl w-fit mb-4">
                                        <Clock className="w-6 h-6 text-orange-600" />
                                    </div>
                                    <div className="text-2xl font-black text-slate-800 dark:text-white">12.5h</div>
                                    <div className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Time Invested</div>
                                </div>
                            </div>

                            {/* Assessment History Section */}
                            <div>
                                <div className="flex items-center gap-3 mb-8">
                                    <div className="p-3 bg-slate-100 dark:bg-slate-800 rounded-2xl">
                                        <ClipboardCheck className="w-6 h-6 text-blue-600" />
                                    </div>
                                    <div>
                                        <h2 className="text-2xl font-black text-slate-800 dark:text-white uppercase tracking-tight">Assessment History</h2>
                                        <p className="text-sm text-slate-500 font-medium">Your score history and AI generated plans.</p>
                                    </div>
                                </div>

                                {submissions.length > 0 ? (
                                    <div className="grid grid-cols-1 gap-4">
                                        {submissions.map((sub) => (
                                            <div key={sub._id} className="glass-panel p-4 md:p-6 rounded-3xl bg-white/70 dark:bg-slate-900/60 border border-white/60 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-6 hover:shadow-lg transition-all">
                                                <div className="flex items-center gap-4">
                                                    <div className={`p-3 rounded-2xl shadow-sm ${sub.testType === 'mcq' ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-600' :
                                                        sub.testType === 'coding' ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-600' :
                                                            'bg-orange-100 dark:bg-orange-900/30 text-orange-600'
                                                        }`}>
                                                        <FileText className="w-6 h-6" />
                                                    </div>
                                                    <div>
                                                        <h3 className="text-lg font-bold text-slate-800 dark:text-white capitalize">
                                                            {getChapterTitle(sub.topicId)} <span className="text-xs bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded text-slate-500 font-black uppercase ml-2">{sub.testType}</span>
                                                        </h3>
                                                        <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-1">
                                                            {new Date(sub.submittedAt).toLocaleDateString()} at {new Date(sub.submittedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-8">
                                                    <div className="text-center min-w-[80px]">
                                                        <div className="text-2xl font-black text-slate-800 dark:text-white">{sub.score} / {sub.totalQuestions}</div>
                                                        <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Score</div>
                                                    </div>

                                                    <button
                                                        onClick={() => setViewingPlan(sub)}
                                                        className="px-6 py-2.5 bg-indigo-600 text-white rounded-2xl text-xs font-bold hover:bg-indigo-700 transition-all flex items-center gap-2 shadow-lg shadow-indigo-600/20"
                                                    >
                                                        <Activity className="w-4 h-4" />
                                                        Explore AI Plan
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="p-12 text-center glass-panel rounded-3xl border-dashed border-2 border-slate-200 dark:border-slate-800">
                                        <p className="text-slate-500 font-medium">No assessment history found. Take a test to generate your first AI plan.</p>
                                    </div>
                                )}
                            </div>

                            {/* Detailed Progress Section */}
                            <div>
                                <div className="flex items-center gap-3 mb-8">
                                    <div className="p-3 bg-slate-100 dark:bg-slate-800 rounded-2xl">
                                        <Box className="w-6 h-6 text-blue-600" />
                                    </div>
                                    <div>
                                        <h2 className="text-2xl font-black text-slate-800 dark:text-white uppercase tracking-tight">Concept Mastery</h2>
                                        <p className="text-sm text-slate-500 font-medium">Breakdown of specific modules and completion status.</p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {detailedProgress.map((module) => (
                                        <div key={module.moduleId} className="glass-panel p-6 rounded-3xl bg-white/70 dark:bg-slate-900/60 border border-white/60 dark:border-slate-800">
                                            <div className="flex justify-between items-start mb-4">
                                                <h3 className="font-bold text-slate-800 dark:text-white">{module.moduleName}</h3>
                                                {module.isCompleted ? (
                                                    <span className="px-2 py-0.5 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 text-[10px] font-black uppercase rounded">Mastered</span>
                                                ) : (
                                                    <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-400 text-[10px] font-black uppercase rounded">In Progress</span>
                                                )}
                                            </div>
                                            <div className="space-y-3">
                                                {module.prerequisites.map((p) => (
                                                    <div key={p.id} className="flex items-center justify-between text-xs">
                                                        <span className="text-slate-500">{p.title}</span>
                                                        {p.isCompleted ? (
                                                            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                                                        ) : (
                                                            <div className="w-4 h-4 border-2 border-slate-200 dark:border-slate-700 rounded-full" />
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}
                </main>
            </div>
        </div>
    );
}

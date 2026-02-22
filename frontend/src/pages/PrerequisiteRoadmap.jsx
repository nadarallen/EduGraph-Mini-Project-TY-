import React, { useState, useEffect } from 'react';
import Navbar from '../components/layout/Navbar';
import Sidebar from '../components/layout/Sidebar';
import Background3D from '../components/background/Background3D';
import { GitBranch, CheckCircle2, Network, PieChart } from 'lucide-react';
import axios from 'axios';

export default function PrerequisiteRoadmap() {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [detailedProgress, setDetailedProgress] = useState([]);
    const [graphStats, setGraphStats] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const user = JSON.parse(localStorage.getItem('user') || '{}');
        let studentId = user.id || user._id;

        // Use a test student if not logged in
        if (!studentId) {
            console.warn('No student ID found, using demo state');
            studentId = '69876c966abacef51969b15b'; // Default test student
        }

        const fetchData = async () => {
            try {
                // Fetch Stats
                const statsRes = await axios.get(`/api/course/ds-course/score/${studentId}`);
                setGraphStats(statsRes.data);

                // Fetch Detailed Progress
                const progressRes = await axios.get(`/api/student/${studentId}/detailed-progress`);
                console.log('Progress data fetched:', progressRes.data);

                // Ensure data is valid before setting
                if (progressRes.data && Array.isArray(progressRes.data)) {
                    setDetailedProgress(progressRes.data);
                }
            } catch (err) {
                console.error('Data fetch error:', err);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    return (
        <div className="min-h-screen font-sans bg-slate-50 dark:bg-slate-950">
            <Background3D variant="default" />
            <Navbar type="dashboard" onSidebarToggle={() => setSidebarOpen(true)} />

            <div className="flex pt-16 min-h-screen">
                <Sidebar
                    isOpen={sidebarOpen}
                    onClose={() => setSidebarOpen(false)}
                    graphScore={graphStats?.graphScore}
                />

                <main className="flex-1 md:ml-64 p-6 md:p-10 max-w-7xl mx-auto w-full relative z-10">
                    <div className="mb-10">
                        <div className="flex items-center gap-3 mb-2">
                            <div className="p-2 bg-blue-600 rounded-lg">
                                <GitBranch className="w-6 h-6 text-white" />
                            </div>
                            <h1 className="text-3xl font-black text-slate-800 dark:text-white uppercase tracking-tight">
                                Prerequisite Roadmap
                            </h1>
                        </div>
                        <p className="text-slate-500 font-medium">Data Structures Knowledge Dependencies</p>
                    </div>

                    {loading ? (
                        <div className="flex items-center justify-center py-20">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                        </div>
                    ) : detailedProgress.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-20 bg-white/50 dark:bg-slate-900/50 rounded-[3rem] border-2 border-dashed border-slate-200 dark:border-slate-800">
                            <div className="p-4 bg-slate-100 dark:bg-slate-800 rounded-full mb-4">
                                <Network className="w-8 h-8 text-slate-400" />
                            </div>
                            <h3 className="text-xl font-bold text-slate-700 dark:text-slate-300 mb-2">No Roadmap Data Available</h3>
                            <p className="text-slate-500 dark:text-slate-400 max-w-md text-center">
                                We couldn't find any prerequisites for the current modules.
                                Please ensure the database has been seeded correctly.
                            </p>
                            <button
                                onClick={() => window.location.reload()}
                                className="mt-6 px-6 py-2 bg-blue-600 text-white rounded-full font-bold hover:bg-blue-700 transition-colors"
                            >
                                Refresh Data
                            </button>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
                            {detailedProgress.map((prog) => (
                                <div key={prog.moduleId} className="glass-panel p-6 rounded-[2.5rem] bg-white/60 dark:bg-slate-900/40 border border-white dark:border-slate-800 shadow-xl shadow-slate-200/50 dark:shadow-none hover:-translate-y-2 transition-all duration-300">
                                    <div className="flex items-center justify-between mb-8">
                                        <div className="text-xs font-black bg-slate-100 dark:bg-slate-800 px-4 py-1.5 rounded-full text-slate-500 uppercase tracking-widest">
                                            {prog.prerequisites?.length || 0} Units
                                        </div>
                                        <div className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${prog.isCompleted ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/20' : 'bg-blue-50 text-blue-600 dark:bg-blue-900/20'}`}>
                                            {prog.isCompleted ? 'Mastered' : 'Learning'}
                                        </div>
                                    </div>

                                    {/* SVG Roadmap */}
                                    <div className="relative h-64 bg-slate-50 dark:bg-slate-900/80 rounded-[2rem] border border-slate-100 dark:border-slate-800 p-4 mb-6 flex items-center justify-center overflow-hidden">
                                        <svg className="w-full h-full" viewBox="0 0 200 160">
                                            {/* Connecting Lines */}
                                            {prog.prerequisites?.map((p, idx) => {
                                                const angle = (idx / (prog.prerequisites.length - 1 || 1)) * Math.PI - Math.PI;
                                                const x = 100 + Math.cos(angle) * 75;
                                                const y = 110 + Math.sin(angle) * 60;
                                                return (
                                                    <line
                                                        key={`line-${idx}`}
                                                        x1="100" y1="40" x2={x} y2={y}
                                                        stroke={p.isCompleted ? "#10b981" : "#e2e8f0"}
                                                        strokeWidth="3"
                                                        className="dark:stroke-slate-700"
                                                        strokeDasharray={p.isCompleted ? "0" : "6 3"}
                                                    />
                                                );
                                            })}

                                            {/* Main Module Node */}
                                            <circle cx="100" cy="40" r="28" fill={prog.isCompleted ? "#10b981" : "#3b82f6"} />
                                            <text x="100" y="42" textAnchor="middle" className="text-[7px] font-black fill-white uppercase">
                                                {prog.moduleName.length > 20 ? prog.moduleName.substring(0, 17) + '..' : prog.moduleName}
                                            </text>

                                            {/* Prerequisite Nodes */}
                                            {prog.prerequisites?.map((p, idx) => {
                                                const angle = (idx / (prog.prerequisites.length - 1 || 1)) * Math.PI - Math.PI;
                                                const x = 100 + Math.cos(angle) * 75;
                                                const y = 110 + Math.sin(angle) * 60;
                                                return (
                                                    <g key={p.id}>
                                                        <circle cx={x} cy={y} r="10" fill={p.isCompleted ? "#10b981" : "white"} stroke="#cbd5e1" strokeWidth="1" />
                                                        <text x={x} y={y + 20} textAnchor="middle" className="text-[6px] font-bold fill-slate-400 uppercase">
                                                            {p.title.substring(0, 10)}
                                                        </text>
                                                    </g>
                                                );
                                            })}
                                        </svg>
                                    </div>

                                    <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-4 text-center">{prog.moduleName}</h3>

                                    <div className="space-y-3">
                                        {prog.prerequisites?.map(p => (
                                            <div key={p.id} className={`p-3 rounded-2xl border transition-all ${p.isCompleted ? 'bg-emerald-50/50 border-emerald-100 dark:bg-emerald-900/10' : 'bg-slate-50 border-slate-100 dark:bg-slate-800/30'}`}>
                                                <div className="flex items-center gap-2 mb-1">
                                                    <div className={`w-2 h-2 rounded-full ${p.isCompleted ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                                                    <span className="text-[11px] font-black uppercase text-slate-800 dark:text-slate-200">{p.title}</span>
                                                </div>
                                                <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed">{p.description}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </main>
            </div>
        </div>
    );
}

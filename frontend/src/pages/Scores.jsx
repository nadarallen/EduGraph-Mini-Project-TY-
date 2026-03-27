import React, { useState, useEffect } from 'react';
import Navbar from '../components/layout/Navbar';
import Sidebar from '../components/layout/Sidebar';
import Background3D from '../components/background/Background3D';
import {
    Award, BarChart3, BookOpen, Code, FileText,
    Layers, Search, Trophy, TrendingUp, Calendar
} from 'lucide-react';
import axios from 'axios';

export default function Scores() {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [submissions, setSubmissions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [graphStats, setGraphStats] = useState(null);

    useEffect(() => {
        const user = JSON.parse(localStorage.getItem('user') || '{}');
        const studentId = user.id || user._id;

        if (studentId) {
            // Fetch Graph Stats for mastery
            axios.get(`https://edugraph-mini-project-ty.onrender.com/api/course/ds-course/score/${studentId}`)
                .then(res => setGraphStats(res.data))
                .catch(err => console.error('Graph stats error:', err));

            // Fetch all submissions
            axios.get(`https://edugraph-mini-project-ty.onrender.com/api/student/${studentId}/submissions`)
                .then(res => {
                    setSubmissions(res.data);
                    setLoading(false);
                })
                .catch(err => {
                    console.error('Submissions fetch error:', err);
                    setLoading(false);
                });
        }
    }, []);

    // Group submissions by topicId
    const groupedSubmissions = submissions.reduce((acc, sub) => {
        const topic = sub.topicId || 'other';
        if (!acc[topic]) acc[topic] = [];
        acc[topic].push(sub);
        return acc;
    }, {});

    const testTypes = [
        { id: 'mcq', label: 'Quiz', icon: BookOpen, color: 'blue' },
        { id: 'coding', label: 'Coding', icon: Code, color: 'purple' },
        { id: 'descriptive', label: 'Descriptive', icon: FileText, color: 'orange' }
    ];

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
                        <h1 className="text-3xl font-black text-slate-800 dark:text-white flex items-center gap-3">
                            <Trophy className="w-8 h-8 text-yellow-500" />
                            Performance Scoreboard
                        </h1>
                        <p className="text-slate-500 mt-1 font-medium italic">Track your scores across all assessment categories.</p>
                    </div>

                    {loading ? (
                        <div className="flex items-center justify-center py-20">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
                        </div>
                    ) : (
                        <div className="space-y-12">
                            {Object.keys(groupedSubmissions).length > 0 ? (
                                Object.entries(groupedSubmissions).map(([topicId, topicSubmissions]) => (
                                    <div key={topicId} className="space-y-6">
                                        <div className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
                                            <div className="p-2 bg-indigo-100 dark:bg-indigo-900/30 rounded-lg">
                                                <Layers className="w-5 h-5 text-indigo-600" />
                                            </div>
                                            <h2 className="text-xl font-black text-slate-800 dark:text-white uppercase tracking-tight">
                                                {topicId.replace('ds-', '').replace('-', ' ')}
                                            </h2>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                            {testTypes.map(type => {
                                                const typeSubmissions = topicSubmissions.filter(s => s.testType === type.id);
                                                const latest = typeSubmissions[0]; // Already sorted by date in backend

                                                return (
                                                    <div key={type.id} className="glass-panel p-6 rounded-3xl bg-white/70 dark:bg-slate-900/60 border border-white/60 dark:border-slate-800 hover:shadow-xl transition-all group overflow-hidden relative">
                                                        <div className={`absolute top-0 right-0 p-6 opacity-5 group-hover:scale-110 transition-transform`}>
                                                            <type.icon className="w-24 h-24" />
                                                        </div>

                                                        <div className="flex items-center gap-3 mb-6 relative z-10">
                                                            <div className={`p-3 bg-${type.color}-100 dark:bg-${type.color}-900/30 rounded-2xl text-${type.color}-600`}>
                                                                <type.icon className="w-6 h-6" />
                                                            </div>
                                                            <span className="font-black text-slate-800 dark:text-white uppercase tracking-widest text-sm">{type.label}</span>
                                                        </div>

                                                        {latest ? (
                                                            <div className="relative z-10">
                                                                <div className="flex items-end gap-2 mb-2">
                                                                    <span className="text-5xl font-black text-slate-800 dark:text-white">{latest.score}</span>
                                                                    <span className="text-lg text-slate-500 font-bold mb-1.5">/ {latest.totalQuestions}</span>
                                                                </div>
                                                                <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-widest">
                                                                    <Calendar className="w-3 h-3" />
                                                                    {new Date(latest.submittedAt).toLocaleDateString()}
                                                                </div>

                                                                <div className="mt-6 pt-6 border-t border-slate-100 dark:border-slate-800">
                                                                    <div className="flex justify-between items-center text-[10px] font-black text-slate-500 uppercase mb-2">
                                                                        <span>Attempts</span>
                                                                        <span className="text-indigo-600">{typeSubmissions.length} Total</span>
                                                                    </div>
                                                                    <div className="flex gap-1">
                                                                        {typeSubmissions.slice(0, 5).map((s, idx) => (
                                                                            <div
                                                                                key={idx}
                                                                                className={`h-1.5 flex-1 rounded-full ${s.score / s.totalQuestions >= 0.8 ? 'bg-emerald-500' : s.score / s.totalQuestions >= 0.5 ? 'bg-amber-500' : 'bg-rose-500'}`}
                                                                                title={`Score: ${s.score}/${s.totalQuestions}`}
                                                                            ></div>
                                                                        ))}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        ) : (
                                                            <div className="py-8 text-center relative z-10">
                                                                <p className="text-slate-400 text-sm font-medium italic">No attempts yet</p>
                                                                <Link
                                                                    to="/dashboard"
                                                                    className="mt-4 inline-block text-xs font-black text-indigo-600 uppercase hover:underline"
                                                                >
                                                                    Start Assessment
                                                                </Link>
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="p-20 text-center glass-panel rounded-3xl border-dashed border-2 border-slate-200 dark:border-slate-800">
                                    <TrendingUp className="w-16 h-16 text-slate-300 mx-auto mb-6" />
                                    <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2">No scores recorded yet</h3>
                                    <p className="text-slate-500 max-w-md mx-auto">Take your first quiz or test to see your performance breakdown here.</p>
                                    <Link
                                        to="/dashboard"
                                        className="mt-8 inline-flex items-center gap-2 px-8 py-3 bg-indigo-600 text-white rounded-2xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-600/20"
                                    >
                                        Go to Dashboard
                                    </Link>
                                </div>
                            )}
                        </div>
                    )}
                </main>
            </div>
        </div>
    );
}

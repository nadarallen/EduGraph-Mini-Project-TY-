import React, { useState, useEffect } from 'react';
import { Brain, Trophy, Loader2, AlertCircle, TrendingUp, CheckCircle2 } from 'lucide-react';

export default function MyTests() {
    const [data, setData] = useState({ progress: [], recentTests: [], aiPlans: [] });
    const [loading, setLoading] = useState(true);
    const [selectedPlan, setSelectedPlan] = useState(null);
    const [generating, setGenerating] = useState(false);

    const user = JSON.parse(localStorage.getItem('user') || '{}');

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const response = await fetch(`https://edugraph-mini-project-ty.onrender.com/api/student-tests/my-tests/${user.id || user._id}`);
            const result = await response.json();
            setData(result);
        } catch (error) {
            console.error("Error fetching performance data:", error);
        } finally {
            setLoading(false);
        }
    };

    const generatePlan = async (chapter) => {
        setGenerating(true);
        try {
            const response = await fetch(`https://edugraph-mini-project-ty.onrender.com/api/student-tests/ai/study-plan`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    studentId: user.id || user._id,
                    subject: "Data Structures",
                    chapter: chapter
                })
            });
            const plan = await response.json();
            setSelectedPlan(plan);
            fetchData(); // Refresh list
        } catch (error) {
            console.error("Error generating plan:", error);
        } finally {
            setGenerating(false);
        }
    };

    if (loading) {
        return (
            <div className="flex h-[80vh] items-center justify-center">
                <div className="flex flex-col items-center gap-4">
                    <Loader2 className="w-10 h-10 animate-spin text-blue-600" />
                    <p className="text-slate-500 animate-pulse font-medium">Loading your performance data...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500 pb-20">
            <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-slate-900 to-slate-700 dark:from-white dark:to-slate-300 flex items-center gap-3">
                        <span className="text-4xl">📊</span> My Performance Dashboard
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 mt-1">Personalized tracking for your Data Structures journey.</p>
                </div>
            </header>

            {/* Quick Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[
                    { label: 'Total Tests', value: data.recentTests.length, icon: Trophy, color: 'from-blue-600 to-blue-500' },
                    {
                        label: 'Average Score',
                        value: `${data.progress.length > 0 ? Math.round(data.progress.reduce((acc, curr) => acc + curr.averageScore, 0) / data.progress.length) : 0}%`,
                        icon: TrendingUp,
                        color: 'from-indigo-600 to-indigo-500'
                    },
                    {
                        label: 'Mastered Chapters',
                        value: data.progress.filter(p => p.currentBTLLevel >= 3).length,
                        icon: Brain,
                        color: 'from-violet-600 to-violet-500'
                    }
                ].map((stat, i) => (
                    <div key={i} className={`bg-gradient-to-br ${stat.color} p-6 rounded-2xl text-white shadow-xl shadow-blue-500/10 flex items-center justify-between`}>
                        <div>
                            <p className="text-white/80 text-sm font-medium">{stat.label}</p>
                            <h3 className="text-3xl font-bold mt-1">{stat.value}</h3>
                        </div>
                        <stat.icon className="w-12 h-12 opacity-20" />
                    </div>
                ))}
            </div>

            {/* Chapter Performance Table */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
                <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <h3 className="text-lg font-bold text-slate-800 dark:text-white">Chapter-wise Progress</h3>
                    <div className="flex items-center gap-2 text-xs font-medium text-slate-500 uppercase tracking-wider">
                        <TrendingUp className="w-4 h-4" /> BTL Tracker
                    </div>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider">
                                <th className="px-6 py-4 font-semibold">Chapter</th>
                                <th className="px-6 py-4 font-semibold">Attempts</th>
                                <th className="px-6 py-4 font-semibold">Avg Score</th>
                                <th className="px-6 py-4 font-semibold">BTL Level</th>
                                <th className="px-6 py-4 font-semibold text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {data.progress.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                                        <div className="flex flex-col items-center gap-2">
                                            <AlertCircle className="w-8 h-8 opacity-20" />
                                            <span>No progress data yet. Start your first quiz!</span>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                data.progress.map((item) => (
                                    <tr key={item._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-colors">
                                        <td className="px-6 py-4 font-bold text-slate-700 dark:text-slate-300">
                                            {item.chapter}
                                        </td>
                                        <td className="px-6 py-4 text-slate-600 dark:text-slate-400">
                                            {item.totalTestsAttempted}
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-2">
                                                <div className="w-12 bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                                                    <div className={`h-full rounded-full ${item.averageScore >= 80 ? 'bg-green-500' : item.averageScore >= 50 ? 'bg-amber-500' : 'bg-red-500'}`} style={{ width: `${item.averageScore}%` }} />
                                                </div>
                                                <span className={`text-xs font-bold ${item.averageScore >= 80 ? 'text-green-600' : item.averageScore >= 50 ? 'text-amber-600' : 'text-red-600'}`}>
                                                    {Math.round(item.averageScore)}%
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-1.5">
                                                {[1, 2, 3, 4].map(l => (
                                                    <div key={l} className={`h-2.5 w-5 rounded-sm transition-all ${l <= item.currentBTLLevel ? 'bg-blue-600 shadow-sm shadow-blue-500/50' : 'bg-slate-200 dark:bg-slate-700'}`} />
                                                ))}
                                                <span className="ml-2 text-xs font-bold text-blue-600">L{item.currentBTLLevel}</span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <button
                                                onClick={() => generatePlan(item.chapter)}
                                                disabled={generating}
                                                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-xl text-sm font-bold hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-all disabled:opacity-50"
                                            >
                                                {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Brain className="w-4 h-4" />}
                                                AI Plan
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Recent History */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-6">
                <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-4">Recent Test History</h3>
                <div className="space-y-3">
                    {data.recentTests.length === 0 ? (
                        <p className="text-slate-500 text-sm">No recent attempts found.</p>
                    ) : (
                        data.recentTests.map((test, i) => (
                            <div key={i} className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
                                <div className="flex items-center gap-4">
                                    <div className={`p-2 rounded-lg ${test.testType === 'MCQ' ? 'bg-blue-100 text-blue-600' : test.testType === 'Coding' ? 'bg-green-100 text-green-600' : 'bg-purple-100 text-purple-600'}`}>
                                        <CheckCircle2 className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <p className="font-bold text-slate-700 dark:text-slate-300 capitalize">{test.chapter} - {test.testType}</p>
                                        <p className="text-xs text-slate-500">{new Date(test.attemptedAt).toLocaleDateString()} at {new Date(test.attemptedAt).toLocaleTimeString()}</p>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <p className="font-bold text-slate-800 dark:text-slate-200">{test.score} / {test.totalMarks}</p>
                                    <p className="text-xs text-slate-500 uppercase font-medium">BTL Level {test.btlLevelAtAttempt}</p>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>

            {/* AI Plan Modal */}
            {selectedPlan && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
                    <div className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col animate-in zoom-in-95 duration-200">
                        {/* Modal Header */}
                        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-white dark:bg-slate-900">
                            <h2 className="text-2xl font-bold flex items-center gap-3">
                                <div className="p-2 bg-blue-100 dark:bg-blue-900/40 rounded-xl">
                                    <Brain className="w-6 h-6 text-blue-600" />
                                </div>
                                AI Revision: {selectedPlan.chapter}
                            </h2>
                            <button onClick={() => setSelectedPlan(null)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors font-bold text-slate-500">✕</button>
                        </div>

                        {/* Modal Body */}
                        <div className="p-6 overflow-y-auto space-y-8">
                            <section>
                                <h4 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                                    <AlertCircle className="w-4 h-4 text-amber-500" /> Weak Areas
                                </h4>
                                <div className="flex flex-wrap gap-2">
                                    {selectedPlan.weakAreas.map((area, i) => (
                                        <span key={i} className="px-4 py-1.5 bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 rounded-xl text-sm font-bold border border-amber-200/50 dark:border-amber-800/50">
                                            {area}
                                        </span>
                                    ))}
                                </div>
                            </section>

                            <section>
                                <h4 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-3">Expert Advice</h4>
                                <div className="bg-slate-50 dark:bg-slate-800/50 p-5 rounded-2xl border-l-4 border-blue-500">
                                    <p className="text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
                                        {selectedPlan.recommendedPractice}
                                    </p>
                                </div>
                            </section>

                            <section>
                                <h4 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-3">Action Plan</h4>
                                <div className="space-y-4">
                                    {selectedPlan.improvementSteps.map((step, i) => (
                                        <div key={i} className="flex gap-4 group">
                                            <div className="flex-shrink-0 w-8 h-8 bg-blue-600 text-white rounded-xl flex items-center justify-center text-sm font-bold shadow-lg shadow-blue-500/30">
                                                {i + 1}
                                            </div>
                                            <p className="text-slate-600 dark:text-slate-400 pt-1 font-medium leading-tight group-hover:text-blue-600 transition-colors">
                                                {step}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            </section>

                            <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-6 rounded-2xl text-white shadow-xl shadow-blue-500/20">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-blue-100 text-xs font-bold uppercase tracking-wider mb-1">Target Mastery Goal</p>
                                        <p className="text-xl font-bold">Reach BTL Level {selectedPlan.nextGoalBTL}</p>
                                    </div>
                                    <TrendingUp className="w-8 h-8 opacity-40 ml-4" />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

const BarChart2 = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" /></svg>
);

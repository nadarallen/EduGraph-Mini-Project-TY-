import React, { useEffect, useState, useRef, useMemo } from 'react';
import { useLocation, Link, useNavigate } from 'react-router-dom';
import { Home, Share2, ClipboardCheck, CheckCircle2, XCircle, ArrowLeft, Network } from 'lucide-react'; // Added icons
import Background3D from '../components/background/Background3D';

import { dsModules } from '../data/modules';
import { getLinkForReference } from '../utils/linkMapper';
import { BookOpen, AlertTriangle } from 'lucide-react';

export default function Result() {
    const location = useLocation();
    const navigate = useNavigate();
    const { results = [], total = 0, weakTopicIds = [] } = location.state || {}; // Destructure weakTopicIds

    // Safety check: if no state, redirect (or show empty)
    useEffect(() => {
        console.log("Result Page State:", location.state);
        if (!location.state) {
            console.warn("Result page accessed without state!");
        }
    }, [location, navigate]);

    // Calculate Scores
    const correctCount = results.filter(r => r.status === 'Correct').length;
    const incorrectCount = results.filter(r => r.status === 'Wrong').length;
    const scorePercentage = total > 0 ? Math.round((correctCount / total) * 100) : 0;

    // Theme Logic 
    const [isDark, setIsDark] = useState(document.documentElement.classList.contains('dark'));

    // Toggle Theme Handler
    const toggleTheme = () => {
        document.documentElement.classList.toggle('dark');
        setIsDark(document.documentElement.classList.contains('dark'));
    };

    // Helper for circle color
    const getCircleColor = (pct) => {
        if (pct >= 70) return '#22c55e'; // Green
        if (pct >= 40) return '#f59e0b'; // Orange
        return '#ef4444'; // Red
    };

    // Get Recommendations and Prerequisites
    const recommendations = useMemo(() => {
        const recs = [];
        weakTopicIds.forEach(id => {
            // Find which module this topic belongs to or is a prerequisite for
            dsModules.forEach(module => {
                const prereq = module.prerequisites?.find(p => p.id === id);
                if (prereq) {
                    recs.push({
                        ...prereq,
                        parentModule: module.title,
                        type: 'prerequisite'
                    });
                }
            });
        });
        // Unique recommendations
        return Array.from(new Map(recs.map(p => [p.id, p])).values());
    }, [weakTopicIds]);

    return (
        <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800 dark:bg-slate-950 dark:text-slate-100 font-sans transition-colors duration-300">
            {/* 3D Background */}
            <Background3D variant="default" />

            {/* Header */}
            <header className="fixed top-0 w-full h-16 z-50 glass-panel flex items-center justify-between px-6 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md">
                <div className="flex items-center gap-3">
                    <div className="bg-blue-100 dark:bg-blue-900/30 p-1.5 rounded-lg">
                        <Share2 className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                    </div>
                    <span className="text-xl font-bold text-slate-800 dark:text-slate-100 logo-font">
                        Graph<span className="text-blue-600 dark:text-blue-400">Edu</span>
                    </span>
                </div>

                <div className="flex items-center gap-4">
                    <button
                        onClick={toggleTheme}
                        className="theme-btn px-3 py-1.5 rounded-full border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400 text-sm hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                        {isDark ? "☀ Light" : "☾ Dark"}
                    </button>
                    <Link to="/dashboard" className="flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                        <Home className="w-4 h-4" /> Dashboard
                    </Link>
                </div>
            </header>

            {/* Main Content */}
            <main className="flex-1 flex items-start justify-center p-6 pt-24 pb-10 relative z-10 overflow-x-hidden">
                <div className="glass-panel w-full max-w-7xl rounded-3xl p-6 md:p-8 relative animate-fade-in-up">

                    {/* Top Section: Score & Summary */}
                    <div className="flex flex-col md:flex-row items-center gap-10 mb-12">
                        {/* Score Circle */}
                        <div className="w-48 h-48 relative flex-shrink-0">
                            <svg viewBox="0 0 36 36" className="circular-chart w-full h-full">
                                <path
                                    className="circle-bg"
                                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                                    stroke={isDark ? '#334155' : '#e2e8f0'}
                                    strokeWidth="2.5"
                                    fill="none"
                                />
                                <path
                                    className="circle"
                                    strokeDasharray={`${scorePercentage}, 100`}
                                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                                    stroke={getCircleColor(scorePercentage)}
                                    fill="none"
                                />
                                <text
                                    x="18"
                                    y="18"
                                    className="percentage"
                                    dominantBaseline="middle"
                                    textAnchor="middle"
                                    style={{ fontSize: '0.6em', fontWeight: 'bold', fill: isDark ? '#f1f5f9' : '#1e293b' }}
                                >
                                    {scorePercentage}%
                                </text>
                            </svg>
                        </div>

                        {/* Right Stats */}
                        <div className="flex-1 text-center md:text-left">
                            <div className="mb-6">
                                <h2 className="text-sm font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">
                                    Quiz Completed
                                </h2>
                                <h1 className="text-3xl font-bold text-slate-800 dark:text-white logo-font">
                                    Programming Quiz
                                </h1>
                            </div>

                            <div className="grid grid-cols-3 gap-4">
                                <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-100 dark:border-slate-700">
                                    <div className="text-slate-500 dark:text-slate-400 text-xs font-bold uppercase mb-1">Total</div>
                                    <div className="text-2xl font-bold text-slate-800 dark:text-slate-100">{total}</div>
                                </div>
                                <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-2xl border border-green-100 dark:border-green-800/30">
                                    <div className="text-green-600 dark:text-green-400 text-xs font-bold uppercase mb-1">Correct</div>
                                    <div className="text-2xl font-bold text-green-700 dark:text-green-400">{correctCount}</div>
                                </div>
                                <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-2xl border border-red-100 dark:border-red-800/30">
                                    <div className="text-red-500 dark:text-red-400 text-xs font-bold uppercase mb-1">Incorrect</div>
                                    <div className="text-2xl font-bold text-red-700 dark:text-red-400">{incorrectCount}</div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* ✅ Subject Analytics Section */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
                        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-sm">
                            <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-3">Topic Mastery</h4>
                            <div className="flex items-end gap-2 mb-2">
                                <div className="text-3xl font-black text-blue-600">{scorePercentage}%</div>
                                <div className="text-[10px] text-slate-400 pb-1 font-bold">Accuracy</div>
                            </div>
                            <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                                <div className="h-full bg-gradient-to-r from-blue-400 to-blue-600 rounded-full" style={{ width: `${scorePercentage}%` }}></div>
                            </div>
                        </div>

                        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-sm">
                            <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-3">Time Efficiency</h4>
                            <div className="flex items-end gap-2 mb-2">
                                <div className="text-3xl font-black text-emerald-500">Fast</div>
                                <div className="text-[10px] text-slate-400 pb-1 font-bold">Pace</div>
                            </div>
                            <div className="flex gap-1">
                                {[1, 2, 3, 4, 5].map(i => <div key={i} className={`h-1.5 flex-1 rounded-full ${i <= 4 ? 'bg-emerald-500' : 'bg-slate-100 dark:bg-slate-800'}`}></div>)}
                            </div>
                        </div>

                        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-sm lg:col-span-2">
                            <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-3">Knowledge Distribution</h4>
                            <div className="flex items-center gap-6">
                                <div className="relative w-16 h-16 flex-shrink-0">
                                    <svg viewBox="0 0 36 36" className="w-full h-full transform -rotate-90">
                                        <circle cx="18" cy="18" r="16" fill="transparent" strokeDasharray="70 30" stroke="#3b82f6" strokeWidth="4" />
                                        <circle cx="18" cy="18" r="16" fill="transparent" strokeDasharray="20 80" stroke="#10b981" strokeWidth="4" />
                                        <circle cx="18" cy="18" r="16" fill="transparent" strokeDasharray="10 90" stroke="#f59e0b" strokeWidth="4" />
                                    </svg>
                                </div>
                                <div className="grid grid-cols-2 gap-x-4 gap-y-1 flex-1">
                                    <div className="flex items-center gap-2">
                                        <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                                        <span className="text-[10px] font-bold text-slate-500 uppercase">Core Concepts (70%)</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                                        <span className="text-[10px] font-bold text-slate-500 uppercase">Applications (20%)</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <div className="w-2 h-2 rounded-full bg-orange-500"></div>
                                        <span className="text-[10px] font-bold text-slate-500 uppercase">Analysis (10%)</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
                        {/* ✅ Left Column: AI Recommendations Section */}
                        <div className="space-y-6">
                            {recommendations.length > 0 ? (
                                <div className="animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
                                    <div className="flex items-center gap-3 mb-8">
                                        <div className="p-3 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-xl shadow-lg shadow-purple-500/20 text-white">
                                            <Network className="w-6 h-6" />
                                        </div>
                                        <div>
                                            <h3 className="text-2xl font-black text-slate-800 dark:text-white tracking-tight">
                                                Knowledge Roadmap
                                            </h3>
                                            <p className="text-xs text-slate-500 dark:text-slate-400 font-bold uppercase tracking-widest">
                                                Bridge the Gaps
                                            </p>
                                        </div>
                                    </div>

                                    <div className="space-y-12 pl-4 border-l-2 border-slate-100 dark:border-slate-800">
                                        {recommendations.map((rec, index) => (
                                            <div key={rec.id} className="relative animate-fade-in-up" style={{ animationDelay: `${index * 0.1}00ms` }}>
                                                {/* Bullet Circle */}
                                                <div className="absolute -left-[25px] top-4 w-4 h-4 rounded-full bg-white dark:bg-slate-900 border-4 border-indigo-500 z-10 shadow-sm" />

                                                <div className="space-y-6">
                                                    {/* Step 1: Missing Concept */}
                                                    <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-100 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow">
                                                        <div className="flex gap-4">
                                                            <div className="w-10 h-10 rounded-lg bg-red-50 dark:bg-red-900/20 flex items-center justify-center flex-shrink-0">
                                                                <AlertTriangle className="w-5 h-5 text-red-500" />
                                                            </div>
                                                            <div>
                                                                <h4 className="text-base font-black text-slate-800 dark:text-slate-100 mb-1">
                                                                    Study: {rec.title}
                                                                </h4>
                                                                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium leading-relaxed">
                                                                    This is a vital prerequisite for <span className="text-indigo-500 font-bold">{rec.parentModule}</span>.
                                                                </p>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {/* Step 2: Key Insight */}
                                                    <div className="mx-6 p-4 rounded-xl bg-indigo-50/50 dark:bg-indigo-900/10 border-l-4 border-indigo-400">
                                                        <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-300 italic">
                                                            "{rec.why}"
                                                        </p>
                                                    </div>

                                                    {/* Step 3: Recommendation Button */}
                                                    <a
                                                        href={getLinkForReference(rec.references[0])}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="block group"
                                                    >
                                                        <div className="bg-emerald-600 hover:bg-emerald-700 p-4 rounded-2xl flex items-center justify-between transition-all shadow-lg shadow-emerald-600/10">
                                                            <div className="flex items-center gap-3">
                                                                <div className="p-2 bg-white/20 rounded-lg text-white">
                                                                    <BookOpen className="w-4 h-4" />
                                                                </div>
                                                                <div>
                                                                    <div className="text-xs font-black text-emerald-100 uppercase tracking-widest">Action</div>
                                                                    <div className="text-sm font-bold text-white">Open Learning Module</div>
                                                                </div>
                                                            </div>
                                                            <ArrowLeft className="w-5 h-5 text-white transform rotate-180 group-hover:translate-x-1 transition-transform" />
                                                        </div>
                                                    </a>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ) : (
                                <div className="h-full flex flex-col items-center justify-center text-center p-10 bg-slate-50 dark:bg-slate-900/50 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800">
                                    <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mb-4">
                                        <CheckCircle2 className="w-8 h-8 text-green-600" />
                                    </div>
                                    <h4 className="text-xl font-black text-slate-800 dark:text-white mb-2">Flawless Performance!</h4>
                                    <p className="text-sm text-slate-500">Your foundations are rock solid. No immediate gaps detected.</p>
                                </div>
                            )}
                        </div>

                        {/* ✅ Right Column: Answer Review Section */}
                        <div>
                            <div className="flex items-center gap-3 mb-8">
                                <div className="p-3 bg-white dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-xl shadow-sm text-blue-600">
                                    <ClipboardCheck className="w-6 h-6" />
                                </div>
                                <div>
                                    <h3 className="text-2xl font-black text-slate-800 dark:text-white tracking-tight">
                                        Answer Review
                                    </h3>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 font-bold uppercase tracking-widest">
                                        Detailed breakdown
                                    </p>
                                </div>
                            </div>

                            <div className="space-y-4 max-h-[650px] overflow-y-auto pr-4 custom-scrollbar border-t border-slate-100 dark:border-slate-800 pt-4">
                                {results.map((r, i) => {
                                    const isCorrect = r.status === 'Correct';
                                    return (
                                        <div
                                            key={i}
                                            className={`group p-5 rounded-2xl border transition-all ${isCorrect
                                                ? 'border-emerald-100 bg-white dark:border-emerald-900/30 dark:bg-slate-900 shadow-sm'
                                                : 'border-rose-100 bg-white dark:border-rose-900/30 dark:bg-slate-900 shadow-sm hover:shadow-md'
                                                }`}
                                        >
                                            <div className="flex items-start gap-4">
                                                <div className={`mt-1 w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${isCorrect ? 'bg-emerald-50 text-emerald-500' : 'bg-rose-50 text-rose-500'}`}>
                                                    {isCorrect ? <CheckCircle2 className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex justify-between items-center mb-3">
                                                        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-300">Question {i + 1}</span>
                                                        <span className={`text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest ${isCorrect
                                                            ? 'text-emerald-700 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-900/20'
                                                            : 'text-rose-700 bg-rose-50 dark:text-rose-400 dark:bg-rose-900/20'
                                                            }`}>
                                                            {r.status}
                                                        </span>
                                                    </div>
                                                    <h4 className="font-bold text-slate-800 dark:text-slate-200 text-sm leading-relaxed mb-4">
                                                        {r.question}
                                                    </h4>

                                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                                        <div className={`p-3 rounded-xl border ${isCorrect ? 'bg-emerald-50/30 border-emerald-100/50' : 'bg-rose-50/30 border-rose-100/50'} dark:bg-slate-800/40 dark:border-slate-800`}>
                                                            <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Your Answer</div>
                                                            <div className={`text-xs font-bold ${isCorrect ? 'text-emerald-600' : 'text-rose-600'}`}>
                                                                {r.userAnswer || <span className="italic opacity-50 font-normal">Skipped</span>}
                                                            </div>
                                                        </div>
                                                        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                                                            <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Correct Solution</div>
                                                            <div className="text-xs font-bold text-slate-700 dark:text-slate-300">{r.correctAns}</div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>

                    {/* Footer Actions */}
                    <div className="mt-10 flex flex-col md:flex-row justify-center gap-4">
                        <button
                            onClick={() => navigate(-1)}
                            className="px-8 py-3 bg-slate-800 dark:bg-slate-700 text-white rounded-xl font-medium hover:bg-slate-900 dark:hover:bg-slate-600 transition-all shadow-lg shadow-slate-800/20 dark:shadow-slate-900/20 flex items-center justify-center gap-2"
                        >
                            <ArrowLeft className="w-4 h-4" /> Back
                        </button>

                        {/* Indepth Analysis Button */}
                        {location.state?.weakTopicIds?.length > 0 && (
                            <button
                                onClick={() => navigate(`/expand?view=galaxy&weak=${location.state.weakTopicIds.join(',')}`)}
                                className="px-8 py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition-all shadow-lg shadow-blue-600/20 flex items-center justify-center gap-2 animate-bounce-subtle"
                            >
                                <Network className="w-5 h-5" /> Get Indepth Analysis
                            </button>
                        )}
                    </div>

                </div>
            </main>
        </div>
    );
}

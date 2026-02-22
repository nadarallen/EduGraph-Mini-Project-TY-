import React from 'react';
import { Activity } from 'lucide-react';

export default function SubjectSelection({ subjects, onSelectSubject }) {
    return (
        <div className="duration-500">
            <div className="mb-10">
                <h1 className="text-4xl font-black text-slate-800 dark:text-white mb-2 tracking-tight">Select Subject</h1>
                <p className="text-slate-500 font-medium">Choose a domain to view its learning path and mastery graph.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {subjects.map((subject) => {
                    const Icon = subject.icon;
                    return (
                        <div
                            key={subject.id}
                            onClick={() => onSelectSubject(subject.id)}
                            className="bg-white/70 dark:bg-slate-900/60 backdrop-blur-md border border-slate-200 dark:border-slate-800 p-8 rounded-3xl hover:border-blue-400 dark:hover:border-blue-500 transition-all cursor-pointer group hover:shadow-2xl hover:shadow-blue-500/10 active:scale-[0.98]"
                        >
                            <div className="flex items-start justify-between mb-6">
                                <div className={`p-4 rounded-2xl ${subject.color}`}>
                                    <Icon className="w-8 h-8" />
                                </div>
                                <span className="px-3 py-1 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs font-black uppercase rounded-lg">
                                    {subject.topics} Modules
                                </span>
                            </div>
                            <h2 className="text-2xl font-black text-slate-800 dark:text-white group-hover:text-blue-600 transition-colors mb-2">
                                {subject.name}
                            </h2>
                            <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed mb-6">
                                {subject.description}
                            </p>
                            <div className="flex items-center justify-between">
                                <div className="flex-1 mr-4">
                                    <div className="flex justify-between text-[10px] font-black uppercase mb-1 text-slate-400">
                                        <span>Course Progress</span>
                                        <span>{subject.progress}%</span>
                                    </div>
                                    <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                                        <div className="h-full bg-blue-500 w-0 transition-all duration-500" />
                                    </div>
                                </div>
                                <div className="p-2 bg-blue-600 text-white rounded-full group-hover:translate-x-1 transition-transform">
                                    <Activity className="w-4 h-4" />
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

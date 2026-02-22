import React from 'react';
import { X, TrendingUp, BarChart3, CheckCircle2, Clock } from 'lucide-react';

export default function StudentProgressModal({
    isOpen,
    onClose,
    selectedStudent,
    viewingDetails
}) {
    if (!isOpen || !selectedStudent) return null;

    return (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-4xl max-h-[90vh] overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col">
                {/* Modal Header */}
                <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center text-white text-xl font-bold">
                            {selectedStudent.name?.charAt(0) || 'S'}
                        </div>
                        <div>
                            <h3 className="text-xl font-bold">{selectedStudent.name || selectedStudent.fullName}</h3>
                            <p className="text-sm text-slate-500">{selectedStudent.email}</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition-colors">
                        <X className="w-5 h-5 text-slate-500" />
                    </button>
                </div>

                {/* Modal Body */}
                <div className="flex-1 overflow-y-auto p-6 space-y-8">
                    {/* Stats Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="p-4 rounded-2xl bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800/30">
                            <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 mb-2">
                                <TrendingUp className="w-4 h-4" />
                                <span className="text-xs font-bold uppercase tracking-wider">Overall Progress</span>
                            </div>
                            <div className="text-3xl font-bold text-slate-800 dark:text-white mb-2">{selectedStudent.progress}%</div>
                            <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                                <div className="h-full bg-blue-600" style={{ width: `${selectedStudent.progress}%` }}></div>
                            </div>
                        </div>

                        <div className="p-4 rounded-2xl bg-green-50 dark:bg-green-900/20 border border-green-100 dark:border-green-800/30">
                            <div className="flex items-center gap-2 text-green-600 dark:text-green-400 mb-2">
                                <BarChart3 className="w-4 h-4" />
                                <span className="text-xs font-bold uppercase tracking-wider">Quiz Accuracy</span>
                            </div>
                            <div className="text-3xl font-bold text-slate-800 dark:text-white mb-2">
                                {viewingDetails.submissions.length > 0
                                    ? Math.round((viewingDetails.submissions.reduce((acc, s) => acc + (s.score / s.totalQuestions), 0) / viewingDetails.submissions.length) * 100)
                                    : 0}%
                            </div>
                            <p className="text-[10px] text-slate-500 mt-2 italic">Based on {viewingDetails.submissions.length} attempts</p>
                        </div>

                        <div className="p-4 rounded-2xl bg-purple-50 dark:bg-purple-900/20 border border-purple-100 dark:border-purple-800/30 text-center">
                            <div className="flex items-center justify-center gap-2 text-purple-600 dark:text-purple-400 mb-2">
                                <CheckCircle2 className="w-4 h-4" />
                                <span className="text-xs font-bold uppercase tracking-wider">Learning Status</span>
                            </div>
                            <div className={`inline-block px-4 py-1.5 text-white text-sm font-bold rounded-full shadow-lg ${selectedStudent.progress > 70 ? 'bg-green-500 shadow-green-500/20' :
                                selectedStudent.progress > 30 ? 'bg-blue-500 shadow-blue-500/20' : 'bg-slate-500 shadow-slate-500/20'
                                }`}>
                                {selectedStudent.progress > 70 ? 'Mastery' : selectedStudent.progress > 30 ? 'Evolving' : 'Just Started'}
                            </div>
                        </div>
                    </div>

                    {/* Quiz History Section */}
                    <div>
                        <h4 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                            <Clock className="w-4 h-4" />
                            Recent Quiz Attempts
                        </h4>
                        {viewingDetails.loading ? (
                            <div className="py-4 text-center text-slate-500">Loading history...</div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {viewingDetails.submissions.length > 0 ? viewingDetails.submissions.map(quiz => (
                                    <div key={quiz._id} className="p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex items-center justify-between">
                                        <div>
                                            <h5 className="font-bold text-slate-800 dark:text-slate-200 text-sm">{quiz.topicId}</h5>
                                            <p className="text-[10px] text-slate-500">{new Date(quiz.submittedAt).toLocaleString()}</p>
                                        </div>
                                        <div className="text-right">
                                            <div className="text-lg font-bold text-slate-800 dark:text-white">{quiz.score}/{quiz.totalQuestions}</div>
                                            <div className={`text-[10px] font-bold uppercase tracking-widest ${(quiz.score / quiz.totalQuestions) >= 0.6 ? 'text-green-500' : 'text-red-500'}`}>
                                                {(quiz.score / quiz.totalQuestions) >= 0.6 ? 'PASSED' : 'FAILED'}
                                            </div>
                                        </div>
                                    </div>
                                )) : (
                                    <div className="col-span-2 text-center py-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl text-slate-400 text-sm">
                                        No submissions found for this student.
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Detailed Progress Section */}
                    <div>
                        <h4 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                            <BarChart3 className="w-4 h-4" />
                            Module Mastery
                        </h4>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                            {viewingDetails.detailedProgress.map((mod, idx) => (
                                <div key={idx} className={`p-4 rounded-2xl border transition-all ${mod.isCompleted ? 'bg-emerald-50 dark:bg-emerald-900/10 border-emerald-100 dark:border-emerald-800/50' : 'bg-slate-50 dark:bg-slate-800/30 border-slate-100 dark:border-slate-800'}`}>
                                    <div className="flex justify-between items-start mb-2">
                                        <h5 className={`text-[10px] font-bold leading-tight ${mod.isCompleted ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-600 dark:text-slate-400'}`}>{mod.moduleName}</h5>
                                        {mod.isCompleted ? <CheckCircle2 className="w-4 h-4 text-emerald-500" /> : <Clock className="w-4 h-4 text-slate-300" />}
                                    </div>
                                    <div className="text-[9px] font-medium text-slate-400 uppercase">
                                        {mod.prerequisites?.filter(p => !p.isCompleted).length || 0} gaps left
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* AI Suggested Plan from Latest Attempt */}
                    {viewingDetails.submissions.length > 0 && viewingDetails.submissions[0].aiPlan && viewingDetails.submissions[0].aiPlan.length > 0 && (
                        <div className="p-6 rounded-3xl bg-slate-900 text-white border border-slate-800 shadow-2xl">
                            <h4 className="flex items-center gap-2 text-indigo-400 font-bold uppercase tracking-widest text-xs mb-6">
                                <div className="w-2 h-2 bg-indigo-500 rounded-full animate-pulse"></div>
                                Current AI Study Focus
                            </h4>
                            <div className="space-y-4">
                                {viewingDetails.submissions[0].aiPlan.slice(0, 3).map((step, idx) => (
                                    <div key={idx} className="flex gap-4 p-4 rounded-2xl bg-white/5 border border-white/10">
                                        <div className="w-8 h-8 rounded-full bg-indigo-600/30 flex items-center justify-center text-indigo-400 font-bold text-xs ring-1 ring-indigo-500/50">
                                            {idx + 1}
                                        </div>
                                        <div>
                                            <div className="font-bold text-sm text-slate-100">{step.title}</div>
                                            <div className="text-xs text-slate-400 mt-1">{step.why}</div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                <div className="p-6 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex justify-end">
                    <button
                        onClick={onClose}
                        className="px-8 py-3 bg-slate-800 dark:bg-slate-700 text-white rounded-xl font-bold hover:bg-slate-900 dark:hover:bg-slate-600 transition-all"
                    >
                        Close Details
                    </button>
                </div>
            </div>
        </div>
    );
}

import React from 'react';
import { List as ListIcon, Plus, FileText, Code as CodeIcon, BookOpen, Edit3, Trash2 } from 'lucide-react';

export default function QuestionBank({
    selectedChapter,
    activeTab,
    setActiveTab,
    questionsLoading,
    questions,
    onAddQuestionClick
}) {
    return (
        <div className="mb-10 p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                <div>
                    <h2 className="text-xl font-bold flex items-center gap-2">
                        <ListIcon className="w-5 h-5 text-blue-600" />
                        Question Bank
                    </h2>
                    <p className="text-sm text-slate-500">Manage and view questions for your chapters.</p>
                </div>
                <button
                    onClick={onAddQuestionClick}
                    className="inline-flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold transition-all shadow-lg shadow-blue-500/20"
                >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Extra Question
                </button>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-slate-200 dark:border-slate-800 mb-6 overflow-x-auto">
                {[
                    { id: 'mcq', label: 'MCQs', icon: ListIcon },
                    { id: 'descriptive', label: 'Descriptive', icon: FileText },
                    { id: 'coding', label: 'Coding', icon: CodeIcon }
                ].map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${activeTab === tab.id
                            ? 'border-blue-600 text-blue-600 bg-blue-50/50 dark:bg-blue-900/10'
                            : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                            }`}
                    >
                        <tab.icon className="w-4 h-4" />
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* Question List */}
            <div className="space-y-6">
                {questionsLoading ? (
                    <div className="text-center py-12">
                        <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto mb-4"></div>
                        <p className="text-slate-500">Fetching latest questions...</p>
                    </div>
                ) : questions.length === 0 ? (
                    <div className="text-center py-12 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-800">
                        <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                        <h3 className="text-slate-900 dark:text-slate-100 font-bold">No questions found</h3>
                        <p className="text-slate-500 text-sm">No questions available for {selectedChapter} in {activeTab.toUpperCase()} format.</p>
                    </div>
                ) : (
                    <>
                        {activeTab === 'mcq' && questions.map((q, idx) => (
                            <div key={q._id || q.id || idx} className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-sm group">
                                <div className="flex justify-between items-start mb-4">
                                    <div>
                                        <div className="flex items-center gap-2 mb-2">
                                            {q.isAI && <span className="px-2 py-0.5 bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 text-[10px] font-bold rounded-full uppercase tracking-tight">AI Generated</span>}
                                            {q.isStatic && <span className="px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 text-[10px] font-bold rounded-full uppercase tracking-tight">Curriculum</span>}
                                            {q.isManual && <span className="px-2 py-0.5 bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 text-[10px] font-bold rounded-full uppercase tracking-tight">Manually Added</span>}
                                            <span className="text-[10px] font-bold text-slate-400 uppercase">Q{idx + 1}</span>
                                        </div>
                                        <h4 className="font-bold text-slate-800 dark:text-slate-200 text-lg">
                                            {q.questionText?.replace(/<code-block>[\s\S]*?<\/code-block>/g, ' [Code Block] ')}
                                        </h4>
                                    </div>
                                    <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <div className="px-2 py-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-[10px] font-bold rounded uppercase">
                                            {q.btlLevel ? `BTL ${q.btlLevel}` : 'Standard'}
                                        </div>
                                        <button className="p-2 text-slate-400 hover:text-blue-500 bg-slate-50 dark:bg-slate-800 rounded-lg"><Edit3 className="w-4 h-4" /></button>
                                        <button className="p-2 text-slate-400 hover:text-red-500 bg-slate-50 dark:bg-slate-800 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {q.options?.map((opt, i) => (
                                        <div
                                            key={i}
                                            className={`p-4 rounded-xl border transition-all ${opt === q.correctAnswer
                                                ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800 text-green-700 dark:text-green-400 font-bold'
                                                : 'bg-slate-50 dark:bg-slate-800/50 border-slate-100 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                                                }`}
                                        >
                                            <span className="inline-block w-6 font-black opacity-40">{String.fromCharCode(65 + i)}.</span> {opt}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}

                        {activeTab === 'descriptive' && questions.map((q, idx) => (
                            <div key={q._id || q.id || idx} className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-sm group">
                                <div className="flex justify-between items-start mb-2">
                                    <div>
                                        <div className="flex items-center gap-2 mb-2">
                                            {q.isAI && <span className="px-2 py-0.5 bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 text-[10px] font-bold rounded-full uppercase tracking-tight">AI Generated</span>}
                                            {q.isStatic && <span className="px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 text-[10px] font-bold rounded-full uppercase tracking-tight">Curriculum</span>}
                                            {q.isManual && <span className="px-2 py-0.5 bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 text-[10px] font-bold rounded-full uppercase tracking-tight">Manually Added</span>}
                                            <span className="text-[10px] font-bold text-slate-400 uppercase">Q{idx + 1}</span>
                                        </div>
                                        <h4 className="font-bold text-slate-800 dark:text-slate-200 text-lg">
                                            {q.questionText}
                                        </h4>
                                    </div>
                                    <div className="flex gap-2 items-center opacity-0 group-hover:opacity-100 transition-opacity">
                                        <div className="px-2 py-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-[10px] font-bold rounded uppercase">
                                            {q.btlLevel ? `BTL ${q.btlLevel}` : 'Standard'}
                                        </div>
                                        <button className="p-2 text-slate-400 hover:text-blue-500 bg-slate-50 dark:bg-slate-800 rounded-lg"><Edit3 className="w-4 h-4" /></button>
                                        <button className="p-2 text-slate-400 hover:text-red-500 bg-slate-50 dark:bg-slate-800 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                                    </div>
                                </div>
                                {q.expectedKeyPoints && (
                                    <div className="mt-4 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
                                        <p className="text-xs font-bold text-slate-500 uppercase mb-2">Key Points to check:</p>
                                        <ul className="list-disc list-inside text-sm text-slate-600 dark:text-slate-400 space-y-1">
                                            {q.expectedKeyPoints.map((kp, i) => <li key={i}>{kp}</li>)}
                                        </ul>
                                    </div>
                                )}
                                <div className="flex items-center gap-2 mt-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                                    <FileText className="w-3 h-3" />
                                    <span>Min Length Suggestion: {q.minWords || 20} words</span>
                                </div>
                            </div>
                        ))}

                        {activeTab === 'coding' && questions.map((q, idx) => (
                            <div key={q._id || q.id || idx} className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-sm group">
                                <div className="flex justify-between items-start mb-2">
                                    <div>
                                        <div className="flex items-center gap-2 mb-2">
                                            {q.isAI && <span className="px-2 py-0.5 bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 text-[10px] font-bold rounded-full uppercase tracking-tight">AI Generated</span>}
                                            {q.isStatic && <span className="px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 text-[10px] font-bold rounded-full uppercase tracking-tight">Curriculum</span>}
                                            {q.isManual && <span className="px-2 py-0.5 bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 text-[10px] font-bold rounded-full uppercase tracking-tight">Manually Added</span>}
                                            <span className="text-[10px] font-bold text-slate-400 uppercase">Q{idx + 1}</span>
                                        </div>
                                        <h4 className="font-bold text-slate-800 dark:text-slate-200 text-lg">
                                            {q.questionText}
                                        </h4>
                                    </div>
                                    <div className="flex gap-2 items-center opacity-0 group-hover:opacity-100 transition-opacity">
                                        <div className="px-2 py-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-[10px] font-bold rounded uppercase">
                                            {q.btlLevel ? `BTL ${q.btlLevel}` : 'Standard'}
                                        </div>
                                        <button className="p-2 text-slate-400 hover:text-blue-500 bg-slate-50 dark:bg-slate-800 rounded-lg"><Edit3 className="w-4 h-4" /></button>
                                        <button className="p-2 text-slate-400 hover:text-red-500 bg-slate-50 dark:bg-slate-800 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                                    </div>
                                </div>
                                {q.constraints && (
                                    <div className="mt-2 text-xs text-slate-500">
                                        <strong>Constraints:</strong> {q.constraints}
                                    </div>
                                )}
                                <div className="mt-4 flex items-center gap-4">
                                    <div className="px-3 py-1 bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 text-[10px] font-black rounded-full uppercase tracking-widest">
                                        {q.language || 'Algorithm'}
                                    </div>
                                    <span className="text-xs text-slate-400 font-medium">{q.testCases?.length || 0} Test Cases Provided</span>
                                </div>
                            </div>
                        ))}
                    </>
                )}
            </div>
        </div>
    );
}

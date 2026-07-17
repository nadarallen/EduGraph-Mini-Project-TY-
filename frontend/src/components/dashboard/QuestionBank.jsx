import React, { useState, useEffect, useCallback } from 'react';
import { List as ListIcon, Plus, FileText, Code as CodeIcon, BookOpen, Edit3, Trash2, Sparkles, Check, X, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { API } from '../../api';

export default function QuestionBank({
    selectedChapter,
    selectedSubject,
    activeTab,
    setActiveTab,
    questionsLoading,
    isGeneratingBank,
    questions,
    currentTest,
    onAddQuestionClick,
    onGenerateAIBankClick,
    onScheduleTestClick,
}) {
    const [localQuestions, setLocalQuestions] = useState(questions);
    const [approvalSummary, setApprovalSummary] = useState(null);
    const [loadingSummary, setLoadingSummary] = useState(false);

    // Sync when questions prop changes
    useEffect(() => { setLocalQuestions(questions); }, [questions]);

    // Fetch approval summary whenever subject/chapter changes (MCQ only — BTL3+4 bank)
    const fetchSummary = useCallback(async () => {
        if (!selectedSubject || !selectedChapter || activeTab !== 'mcq') {
            setApprovalSummary(null);
            return;
        }
        setLoadingSummary(true);
        try {
            const res = await API.get('/ai/approval-summary', {
                params: { subject: selectedSubject, chapter: selectedChapter, type: 'MCQ' }
            });
            setApprovalSummary(res.data);
        } catch (err) {
            console.error("Failed to fetch approval summary", err);
        } finally {
            setLoadingSummary(false);
        }
    }, [selectedSubject, selectedChapter, activeTab]);

    useEffect(() => { fetchSummary(); }, [fetchSummary]);

    const handleStatusUpdate = async (id, newStatus) => {
        try {
            await API.put(`/ai/questions/${id}/status`, { status: newStatus });
            setLocalQuestions(prev =>
                prev.map(q => (q._id === id || q.id === id) ? { ...q, status: newStatus } : q)
            );
            // Refresh summary after approval change
            setTimeout(fetchSummary, 300);
        } catch (err) {
            console.error("Failed to update status", err);
        }
    };

    const canSchedule = approvalSummary?.allApproved && activeTab === 'mcq';
    const approvalProgress = approvalSummary
        ? Math.round((approvalSummary.approved / Math.max(approvalSummary.total, 1)) * 100)
        : 0;

    return (
        <div className="mb-10 p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                <div>
                    <h2 className="text-xl font-bold flex items-center gap-2">
                        <ListIcon className="w-5 h-5 text-blue-600" />
                        Question Bank
                        {currentTest && (
                            <span className={`px-2 py-1 text-[10px] font-black rounded-full uppercase tracking-widest ${currentTest.status === 'Scheduled' ? 'bg-green-100 text-green-700' : currentTest.status === 'Completed' ? 'bg-blue-100 text-blue-700' : 'bg-slate-200 text-slate-700'}`}>
                                Test: {currentTest.status}
                            </span>
                        )}
                    </h2>
                    <p className="text-sm text-slate-500">Manage and approve questions for your chapters.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                    {/* Schedule — only shown for MCQ, requires all approved */}
                    {currentTest?.status === 'Draft' && activeTab === 'mcq' && (
                        <div className="flex flex-col items-end gap-1">
                            <button
                                onClick={onScheduleTestClick}
                                disabled={!canSchedule}
                                title={!canSchedule ? 'All questions must be approved before scheduling' : 'Schedule Test'}
                                className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white rounded-lg text-sm font-semibold transition-all shadow-lg shadow-emerald-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <CheckCircle2 className="w-4 h-4 mr-2" /> Schedule Test
                            </button>
                            {!canSchedule && approvalSummary && (
                                <span className="text-[10px] text-amber-600 dark:text-amber-400 font-semibold flex items-center gap-1">
                                    <AlertTriangle className="w-3 h-3" />
                                    {approvalSummary.pending + approvalSummary.rejected} question(s) pending approval
                                </span>
                            )}
                        </div>
                    )}
                    {/* Generate AI Bank — MCQ only, no existing test */}
                    {activeTab === 'mcq' && !currentTest && (
                        <button
                            onClick={onGenerateAIBankClick}
                            disabled={isGeneratingBank}
                            className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-700 hover:to-fuchsia-700 text-white rounded-lg text-sm font-semibold transition-all shadow-lg shadow-purple-500/20 disabled:opacity-70"
                        >
                            <Sparkles className={`w-4 h-4 mr-2 ${isGeneratingBank ? 'animate-spin' : ''}`} />
                            {isGeneratingBank ? 'Generating 40 Qs...' : 'Generate AI Bank (40 Qs)'}
                        </button>
                    )}
                    <button
                        onClick={onAddQuestionClick}
                        className="inline-flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold transition-all shadow-lg shadow-blue-500/20"
                    >
                        <Plus className="w-4 h-4 mr-2" /> Add Question
                    </button>
                </div>
            </div>

            {/* Approval Progress Bar (MCQ tab only, when bank exists) */}
            {activeTab === 'mcq' && approvalSummary && approvalSummary.total > 0 && (
                <div className="mb-6 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                            Approval Progress
                        </span>
                        <span className={`text-sm font-bold ${approvalSummary.allApproved ? 'text-emerald-600' : 'text-amber-600 dark:text-amber-400'}`}>
                            {approvalSummary.approved} / {approvalSummary.total} approved
                        </span>
                    </div>
                    <div className="h-2.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                        <div
                            className={`h-2.5 rounded-full transition-all duration-500 ${approvalSummary.allApproved ? 'bg-gradient-to-r from-emerald-400 to-emerald-600' : 'bg-gradient-to-r from-amber-400 to-amber-600'}`}
                            style={{ width: `${approvalProgress}%` }}
                        />
                    </div>
                    <div className="flex gap-4 mt-2 text-[11px] font-semibold">
                        <span className="text-emerald-600 dark:text-emerald-400">✓ {approvalSummary.approved} approved</span>
                        <span className="text-amber-600 dark:text-amber-400">⏳ {approvalSummary.pending} pending</span>
                        {approvalSummary.rejected > 0 && <span className="text-red-500">✗ {approvalSummary.rejected} rejected</span>}
                    </div>
                    {approvalSummary.allApproved && (
                        <div className="mt-3 flex items-center gap-2 text-emerald-700 dark:text-emerald-400 text-xs font-bold">
                            <CheckCircle2 className="w-4 h-4" />
                            All questions approved! You can now schedule this test.
                        </div>
                    )}
                </div>
            )}

            {/* Tabs */}
            <div className="flex border-b border-slate-200 dark:border-slate-800 mb-6 overflow-x-auto">
                {[
                    { id: 'mcq',         label: 'MCQs',        icon: ListIcon },
                    { id: 'descriptive', label: 'Theory',      icon: FileText },
                    { id: 'coding',      label: 'Coding',      icon: CodeIcon },
                ].map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${activeTab === tab.id
                            ? 'border-blue-600 text-blue-600 bg-blue-50/50 dark:bg-blue-900/10'
                            : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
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
                        <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto mb-4" />
                        <p className="text-slate-500">Fetching latest questions...</p>
                    </div>
                ) : localQuestions.length === 0 ? (
                    <div className="text-center py-12 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-800">
                        <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                        <h3 className="text-slate-900 dark:text-slate-100 font-bold">No questions yet</h3>
                        <p className="text-slate-500 text-sm">
                            {activeTab === 'mcq'
                                ? 'Click "Generate AI Bank" to create 40 MCQs (20 BTL3 + 20 BTL4).'
                                : `No ${activeTab} questions for ${selectedChapter}.`}
                        </p>
                    </div>
                ) : (
                    <>
                        {/* ── MCQ Questions ── */}
                        {activeTab === 'mcq' && localQuestions.map((q, idx) => (
                            <div key={q._id || q.id || idx} className={`p-6 rounded-2xl border shadow-sm group transition-all ${q.status === 'rejected' ? 'bg-red-50/50 dark:bg-red-900/10 border-red-200 opacity-60' : q.status === 'approved' ? 'bg-emerald-50/30 dark:bg-emerald-900/5 border-emerald-100 dark:border-emerald-900/30' : 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800'}`}>
                                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-4 gap-4">
                                    <div className="flex-1 min-w-0">
                                        <div className="flex flex-wrap items-center gap-2 mb-2">
                                            {q.isAI && <span className="px-2 py-0.5 bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 text-[10px] font-bold rounded-full uppercase">AI</span>}
                                            {q.isStatic && <span className="px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 text-[10px] font-bold rounded-full uppercase">Curriculum</span>}
                                            <span className="text-[10px] font-bold text-slate-400 uppercase">Q{idx + 1}</span>
                                            {q.btlLevel && <span className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-[10px] font-bold rounded uppercase">BTL {q.btlLevel}</span>}
                                            {q.status === 'pending'  && <span className="px-2 py-0.5 bg-amber-100 text-amber-700  text-[10px] font-bold rounded-full uppercase">Needs Approval</span>}
                                            {q.status === 'approved' && <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-[10px] font-bold rounded-full uppercase flex items-center gap-1"><Check className="w-2.5 h-2.5" />Approved</span>}
                                            {q.status === 'rejected' && <span className="px-2 py-0.5 bg-red-100 text-red-700 text-[10px] font-bold rounded-full uppercase flex items-center gap-1"><X className="w-2.5 h-2.5" />Rejected</span>}
                                        </div>
                                        <h4 className="font-bold text-slate-800 dark:text-slate-200">
                                            {q.questionText?.replace(/<code-block>[\s\S]*?<\/code-block>/g, ' [Code Block] ')}
                                        </h4>
                                    </div>
                                    {q.isAI && (
                                        <div className="flex items-center gap-2 opacity-100 md:opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                                            {q.status !== 'approved' && (
                                                <button onClick={() => handleStatusUpdate(q._id || q.id, 'approved')}
                                                    className="px-3 py-1.5 flex items-center gap-1 text-xs font-bold text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 rounded-lg border border-emerald-200 dark:border-emerald-800 transition-colors">
                                                    <Check className="w-3 h-3" /> Approve
                                                </button>
                                            )}
                                            {q.status !== 'rejected' && (
                                                <button onClick={() => handleStatusUpdate(q._id || q.id, 'rejected')}
                                                    className="px-3 py-1.5 flex items-center gap-1 text-xs font-bold text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800 transition-colors">
                                                    <X className="w-3 h-3" /> Reject
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    {q.options?.map((opt, i) => (
                                        <div key={i} className={`p-3 rounded-xl border transition-all text-sm ${opt === q.correctAnswer
                                            ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800 text-green-700 dark:text-green-400 font-bold'
                                            : 'bg-slate-50 dark:bg-slate-800/50 border-slate-100 dark:border-slate-800 text-slate-600 dark:text-slate-400'}`}>
                                            <span className="inline-block w-6 font-black opacity-40">{String.fromCharCode(65 + i)}.</span> {opt}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}

                        {/* ── Theory Questions ── */}
                        {activeTab === 'descriptive' && localQuestions.map((q, idx) => (
                            <div key={q._id || q.id || idx} className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-sm group">
                                <div className="flex justify-between items-start mb-2">
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 mb-2">
                                            {q.isAI && <span className="px-2 py-0.5 bg-purple-100 dark:bg-purple-900/30 text-purple-600 text-[10px] font-bold rounded-full uppercase">AI</span>}
                                            <span className="text-[10px] font-bold text-slate-400 uppercase">Q{idx + 1}</span>
                                        </div>
                                        <h4 className="font-bold text-slate-800 dark:text-slate-200">{q.questionText}</h4>
                                    </div>
                                    <div className="flex gap-2 items-center opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button className="p-2 text-slate-400 hover:text-blue-500 bg-slate-50 dark:bg-slate-800 rounded-lg"><Edit3 className="w-4 h-4" /></button>
                                        <button className="p-2 text-slate-400 hover:text-red-500 bg-slate-50 dark:bg-slate-800 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                                    </div>
                                </div>
                                {q.expectedKeyPoints?.length > 0 && (
                                    <div className="mt-4 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
                                        <p className="text-xs font-bold text-slate-500 uppercase mb-2">Key Points to Check:</p>
                                        <ul className="list-disc list-inside text-sm text-slate-600 dark:text-slate-400 space-y-1">
                                            {q.expectedKeyPoints.map((kp, i) => <li key={i}>{kp}</li>)}
                                        </ul>
                                    </div>
                                )}
                            </div>
                        ))}

                        {/* ── Coding Questions ── */}
                        {activeTab === 'coding' && localQuestions.map((q, idx) => (
                            <div key={q._id || q.id || idx} className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-sm group">
                                <div className="flex gap-2 mb-2 flex-wrap">
                                    {q.isAI && <span className="px-2 py-0.5 bg-purple-100 text-purple-600 text-[10px] font-bold rounded-full uppercase">AI</span>}
                                    <span className="text-[10px] font-bold text-slate-400 uppercase">Q{idx + 1}</span>
                                </div>
                                <h4 className="font-bold text-slate-800 dark:text-slate-200 mb-2">{q.questionText}</h4>
                                {q.constraints && <p className="text-xs text-slate-500 mt-1"><strong>Constraints:</strong> {q.constraints}</p>}
                                <div className="flex items-center gap-4 mt-4">
                                    <span className="px-3 py-1 bg-purple-100 dark:bg-purple-900/30 text-purple-600 text-[10px] font-black rounded-full uppercase">{q.language || 'Algorithm'}</span>
                                    <span className="text-xs text-slate-400">{q.testCases?.length || 0} Test Cases</span>
                                </div>
                            </div>
                        ))}
                    </>
                )}
            </div>
        </div>
    );
}

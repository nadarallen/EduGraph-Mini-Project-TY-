import React from 'react';
import { X } from 'lucide-react';

export default function AddQuestionModal({
    isOpen,
    onClose,
    newQuestion,
    setNewQuestion,
    handleOptionChange,
    handleAddQuestion
}) {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-lg p-6 shadow-2xl border border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between mb-6">
                    <h3 className="text-xl font-bold">Add New Question</h3>
                    <button onClick={onClose} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors">
                        <X className="w-5 h-5 text-slate-500" />
                    </button>
                </div>

                <div className="space-y-4">
                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Question Type</label>
                        <select
                            value={newQuestion.type}
                            onChange={(e) => setNewQuestion({ ...newQuestion, type: e.target.value })}
                            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg p-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                        >
                            <option value="mcq">Multiple Choice (MCQ)</option>
                            <option value="descriptive">Descriptive</option>
                            <option value="coding">Coding (Snippet)</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Question Text</label>
                        <textarea
                            rows="3"
                            placeholder="Enter question statement..."
                            value={newQuestion.text}
                            onChange={(e) => setNewQuestion({ ...newQuestion, text: e.target.value })}
                            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg p-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                        ></textarea>
                    </div>

                    {newQuestion.type === 'mcq' && (
                        <div className="space-y-3">
                            <label className="block text-xs font-bold text-slate-500 uppercase">Options</label>
                            <div className="grid grid-cols-2 gap-3">
                                {newQuestion.options.map((opt, i) => (
                                    <input
                                        key={i}
                                        type="text"
                                        value={opt}
                                        onChange={(e) => handleOptionChange(i, e.target.value)}
                                        placeholder={`Option ${String.fromCharCode(65 + i)}`}
                                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                                    />
                                ))}
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Correct Answer</label>
                                <select
                                    value={newQuestion.correct}
                                    onChange={(e) => setNewQuestion({ ...newQuestion, correct: e.target.value })}
                                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                                >
                                    <option value="">Select correct option</option>
                                    {newQuestion.options.map((opt, i) => (
                                        opt && <option key={i} value={opt}>{String.fromCharCode(65 + i)}. {opt}</option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    )}

                    <div className="flex gap-3 mt-6">
                        <button
                            onClick={onClose}
                            className="flex-1 py-3 border border-slate-200 dark:border-slate-700 font-semibold rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleAddQuestion}
                            className="flex-1 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl shadow-lg shadow-blue-500/20 transition-all"
                        >
                            Save Question
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

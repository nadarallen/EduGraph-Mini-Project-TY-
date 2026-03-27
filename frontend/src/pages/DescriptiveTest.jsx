import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle } from 'lucide-react';
import { descriptiveQuestions as questions } from '../data/descriptiveQuestions';
import axios from 'axios';

export default function DescriptiveTest() {
    const navigate = useNavigate();
    const [answers, setAnswers] = useState({});
    const [submitted, setSubmitted] = useState(false);

    const handleInputChange = (id, value) => {
        setAnswers(prev => ({
            ...prev,
            [id]: value
        }));
    };

    const handleSubmit = async () => {
        // Simple validation
        const unanswered = questions.filter(q => !answers[q.id] || answers[q.id].trim().length < 5);
        if (unanswered.length > 0) {
            alert(`Please answer all questions with sufficient detail.`);
            return;
        }

        const user = JSON.parse(localStorage.getItem('user') || '{}');
        const studentId = user.id || user._id;

        if (studentId) {
            try {
                await axios.post('https://edugraph-mini-project-ty.onrender.com/api/submissions', {
                    studentId,
                    testType: 'descriptive',
                    topicId: 'ds-theoretical',
                    score: questions.length, // Placeholder score
                    totalQuestions: questions.length,
                    results: questions.map(q => ({
                        questionId: q.id.toString(),
                        questionText: q.question,
                        userAnswer: answers[q.id],
                        status: 'Graded'
                    })),
                    weakTopics: [],
                    aiPlan: [
                        {
                            title: "Content Review",
                            description: "Review the theoretical foundations of this module in the learning center.",
                            why: "Descriptive tests assess deep conceptual understanding. Regular review helps solidify these mental models.",
                            type: "prerequisite"
                        }
                    ]
                });
                console.log("Descriptive submission saved");
            } catch (err) {
                console.error("Failed to save descriptive submission:", err);
            }
        }

        setSubmitted(true);
    };

    if (submitted) {
        return (
            <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center p-6 transition-colors duration-300">
                <div className="bg-white dark:bg-slate-900 p-8 rounded-2xl shadow-xl max-w-md w-full text-center border border-slate-200 dark:border-slate-800">
                    <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                        <CheckCircle className="w-8 h-8 text-green-600 dark:text-green-400" />
                    </div>
                    <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-2">Test Submitted!</h2>
                    <p className="text-slate-600 dark:text-slate-400 mb-6">
                        Your descriptive answers have been recorded for review.
                    </p>
                    <button
                        onClick={() => navigate(-1)}
                        className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
                    >
                        Return to Module
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans transition-colors duration-300">
            <header className="sticky top-0 z-10 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-6 py-4 flex items-center gap-4">
                <button onClick={() => navigate(-1)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors">
                    <ArrowLeft className="w-5 h-5 text-slate-600 dark:text-slate-400" />
                </button>
                <h1 className="text-xl font-bold text-slate-800 dark:text-white">Descriptive Assessment</h1>
            </header>

            <main className="max-w-3xl mx-auto p-6 space-y-8">
                {questions.map((q, idx) => (
                    <div key={q.id} className="bg-white dark:bg-slate-900 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800">
                        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-2">
                            <span className="text-slate-400 mr-2">0{idx + 1}.</span>
                            {q.question}
                        </h3>
                        <p className="text-xs text-slate-500 mb-4 uppercase tracking-wider font-medium">
                            Minimum {q.minWords} words required
                        </p>
                        <textarea
                            className="w-full h-32 p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all resize-y text-slate-700 dark:text-slate-300"
                            placeholder="Type your answer here..."
                            value={answers[q.id] || ''}
                            onChange={(e) => handleInputChange(q.id, e.target.value)}
                        ></textarea>
                        <div className="mt-2 flex justify-end">
                            <span className={`text-xs ${(answers[q.id]?.split(/\s+/).filter(w => w.length > 0).length || 0) >= q.minWords
                                ? 'text-green-500'
                                : 'text-slate-400'
                                }`}>
                                {answers[q.id]?.split(/\s+/).filter(w => w.length > 0).length || 0} words
                            </span>
                        </div>
                    </div>
                ))}

                <div className="flex justify-end pt-4 pb-12">
                    <button
                        onClick={handleSubmit}
                        className="px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-lg shadow-blue-500/20 transition-all transform hover:-translate-y-1"
                    >
                        Submit Assessment
                    </button>
                </div>
            </main>
        </div>
    );
}

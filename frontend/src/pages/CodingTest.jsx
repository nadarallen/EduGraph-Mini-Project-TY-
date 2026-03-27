import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Code, Play, CheckCircle, ArrowLeft, Terminal } from 'lucide-react';
import { questionPool } from '../data/questions';


export default function CodingTest() {
    const navigate = useNavigate();

    // Filter for coding questions
    const codingQuestions = questionPool.filter(q => q.type === 'code');
    const [currentIndex, setCurrentIndex] = useState(0);
    const currentQuestion = codingQuestions[currentIndex];

    const [code, setCode] = useState(currentQuestion?.starterCode || '');
    const [output, setOutput] = useState('');
    const [isRunning, setIsRunning] = useState(false);
    const [testResults, setTestResults] = useState(null);
    const [completedIds, setCompletedIds] = useState([]);

    const handleRunCode = async () => {
        if (!code.trim()) return;
        setIsRunning(true);
        setTestResults(null);
        setOutput("Compiling and running...");

        // Basic Mock Execution for the immediate output view
        // In a real app, this would run against the FIRST test case logic on the backend 
        // or just run generic execution.
        // Let's run ALL test cases to see if it passes.

        try {
            const results = [];
            let allPassed = true;

            for (const tc of currentQuestion.testCases) {
                const response = await fetch('/api/compile', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        code,
                        input: tc.input,
                        language: currentQuestion.language || 'c'
                    })
                });
                const data = await response.json();

                const passed = data.output?.trim() === tc.expected?.trim();
                results.push({
                    input: tc.input,
                    expected: tc.expected,
                    actual: data.output || data.error,
                    status: passed ? 'Passed' : 'Failed',
                    isError: !!data.error
                });
                if (!passed) allPassed = false;
            }

            setTestResults(results);
            setIsRunning(false);
            setOutput(allPassed ? "All Test Cases Passed! You can move to the next question." : "Some test cases failed. Check details below.");

            if (allPassed && !completedIds.includes(currentQuestion.id)) {
                setCompletedIds([...completedIds, currentQuestion.id]);

                // ✅ SAVE CODING SUBMISSION
                const user = JSON.parse(localStorage.getItem('user') || '{}');
                const studentId = user.id || user._id;

                if (studentId) {
                    try {
                        await fetch('https://edugraph-mini-project-ty.onrender.com/api/submissions', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                studentId,
                                testType: 'coding',
                                topicId: currentQuestion.topicId || 'ds-coding',
                                score: 10, // 10 points per coding question
                                totalQuestions: 10,
                                results: [{
                                    questionId: currentQuestion.id.toString(),
                                    questionText: currentQuestion.text,
                                    userAnswer: code,
                                    status: 'Correct'
                                }],
                                weakTopics: [],
                                aiPlan: [
                                    {
                                        title: "Algorithmic Practice",
                                        description: "Practice similar problems with different constraints.",
                                        why: "Coding proficiency comes from recognizing patterns across varying problem complexities.",
                                        type: "practice"
                                    }
                                ]
                            })
                        });
                        console.log("Coding submission saved");
                    } catch (err) {
                        console.error("Failed to save coding submission:", err);
                    }
                }
            }

        } catch (err) {
            console.error(err);
            setOutput("Network Error or Server Down.");
            setIsRunning(false);
        }
    };

    const handleNext = () => {
        if (currentIndex < codingQuestions.length - 1) {
            const nextIndex = currentIndex + 1;
            setCurrentIndex(nextIndex);
            setCode(codingQuestions[nextIndex].starterCode);
            setTestResults(null);
            setOutput('');
        } else {
            alert("You have reached the end of the coding test.");
            navigate(-1);
        }
    };

    if (!currentQuestion) return <div className="p-10 text-white">No coding questions found in the pool.</div>;

    return (
        <div className="min-h-screen bg-slate-950 text-slate-100 font-sans flex flex-col">
            {/* Header */}
            <header className="h-16 border-b border-slate-800 flex items-center justify-between px-6 bg-slate-900/50 backdrop-blur">
                <div className="flex items-center gap-4">
                    <button onClick={() => navigate(-1)} className="p-2 hover:bg-slate-800 rounded-full transition-colors">
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <h1 className="font-bold text-lg flex items-center gap-2">
                        <Code className="w-5 h-5 text-blue-500" />
                        Coding Assessment
                    </h1>
                </div>
                <div className="flex items-center gap-4 text-sm text-slate-400">
                    <span>Problem {currentIndex + 1} of {codingQuestions.length}</span>
                    <div className="w-32 h-2 bg-slate-800 rounded-full overflow-hidden">
                        <div
                            className="h-full bg-blue-600 transition-all duration-300"
                            style={{ width: `${((currentIndex + 1) / codingQuestions.length) * 100}%` }}
                        ></div>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <div className="flex-1 flex overflow-hidden">
                {/* Left Panel: Problem Statement */}
                <div className="w-1/3 border-r border-slate-800 p-6 overflow-y-auto bg-slate-900/30">
                    <h2 className="text-2xl font-bold mb-4 text-white">
                        {currentQuestion.id === 1001 ? "Sum of Two Numbers" :
                            currentQuestion.id === 1002 ? "Factorial of N" :
                                "Question " + (currentIndex + 1)}
                    </h2>
                    <div className="prose prose-invert max-w-none text-slate-300 text-sm leading-relaxed mb-8">
                        <p>{currentQuestion.text}</p>
                    </div>

                    <div className="bg-slate-900 rounded-lg p-4 border border-slate-800 mb-6">
                        <h3 className="text-xs font-bold uppercase text-slate-500 mb-3">Example Test Case</h3>
                        <div className="grid grid-cols-2 gap-4 text-xs font-mono">
                            <div>
                                <div className="text-slate-500 mb-1">Input</div>
                                <div className="bg-black p-2 rounded text-green-400">{currentQuestion.testCases[0].input}</div>
                            </div>
                            <div>
                                <div className="text-slate-500 mb-1">Output</div>
                                <div className="bg-black p-2 rounded text-blue-400">{currentQuestion.testCases[0].expected}</div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Panel: Editor & Output */}
                <div className="flex-1 flex flex-col bg-black">
                    {/* Editor Toolbar */}
                    <div className="h-10 border-b border-slate-800 flex items-center justify-between px-4 bg-slate-900/20">
                        <span className="text-xs font-mono text-slate-500">Language: {currentQuestion.language.toUpperCase()}</span>
                        <button
                            onClick={handleRunCode}
                            disabled={isRunning}
                            className="flex items-center gap-2 px-4 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded text-xs font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isRunning ? <span className="animate-spin">⟳</span> : <Play className="w-3 h-3" />}
                            Run Code
                        </button>
                    </div>

                    {/* Code Editor */}
                    <div className="flex-1 relative">
                        <textarea
                            className="absolute inset-0 w-full h-full bg-[#0d1117] text-white font-mono p-4 resize-none border-none outline-none text-sm leading-6"
                            value={code}
                            onChange={(e) => setCode(e.target.value)}
                            spellCheck="false"
                        ></textarea>
                    </div>

                    {/* Output / Console */}
                    <div className="h-1/3 border-t border-slate-800 bg-[#0a0a0a] flex flex-col">
                        <div className="h-8 border-b border-slate-800 px-4 flex items-center gap-2 bg-slate-900/40">
                            <Terminal className="w-3 h-3 text-slate-500" />
                            <span className="text-xs font-bold text-slate-400 tracking-wide uppercase">Console</span>
                        </div>
                        <div className="flex-1 overflow-y-auto p-4 font-mono text-xs">
                            {output && (
                                <div className="mb-4 text-slate-300 whitespace-pre-wrap font-sans">
                                    {output}
                                </div>
                            )}

                            {testResults && (
                                <div className="space-y-2">
                                    {testResults.map((res, i) => (
                                        <div key={i} className={`p-3 rounded border ${res.status === 'Passed' ? 'bg-green-900/10 border-green-900/30' : 'bg-red-900/10 border-red-900/30'}`}>
                                            <div className="flex items-center justify-between mb-2">
                                                <span className={`font-bold ${res.status === 'Passed' ? 'text-green-500' : 'text-red-500'}`}>Test Case {i + 1}</span>
                                                <span className={`text-[10px] px-2 py-0.5 rounded-full ${res.status === 'Passed' ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'}`}>{res.status}</span>
                                            </div>
                                            {res.status !== 'Passed' && (
                                                <div className="grid grid-cols-2 gap-4 text-slate-400">
                                                    <div>Expected: <span className="text-slate-200">{res.expected}</span></div>
                                                    <div>Actual: <span className="text-slate-200">{res.actual}</span></div>
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}

                            {!output && !testResults && <span className="text-slate-600 italic">Run your code to see output...</span>}
                        </div>

                        {/* Next Button Footer if correct */}
                        {completedIds.includes(currentQuestion.id) && (
                            <div className="p-4 border-t border-slate-800 bg-green-900/10 flex justify-end">
                                <button
                                    onClick={handleNext}
                                    className="px-6 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-bold shadow-lg shadow-blue-500/20 flex items-center gap-2 transition-all"
                                >
                                    Next Problem <ArrowLeft className="w-4 h-4 rotate-180" />
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

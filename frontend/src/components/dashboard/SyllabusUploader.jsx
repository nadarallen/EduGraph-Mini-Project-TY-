import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Network, UploadCloud, CheckCircle, Loader2 } from 'lucide-react';
import { API } from '../../api';

export default function SyllabusUploader() {
    const navigate = useNavigate();
    const [subject, setSubject] = useState('Data Structures');
    const [modules, setModules] = useState([
        "Module 1: Introduction to Data Structures and Algorithms",
        "Module 2: Stacks and Queues",
        "Module 3: Linked Lists",
        "Module 4: Trees (BST, AVL)",
        "Module 5: Graphs and Traversals",
        "Module 6: Searching and Sorting Algorithms"
    ]);
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [error, setError] = useState(null);

    const handleModuleChange = (index, value) => {
        const newModules = [...modules];
        newModules[index] = value;
        setModules(newModules);
    };

    const handleGenerateGraph = async () => {
        setLoading(true);
        setError(null);
        setSuccess(false);
        try {
            // Call the generation endpoint
            await API.post('/syllabus/generate-graph', {
                subject,
                modules
            });
            setSuccess(true);
        } catch (err) {
            console.error(err);
            setError(err.response?.data?.error || "Failed to generate dynamic graph");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm mb-8 relative overflow-hidden">
            {/* Background Accent */}
            <div className="absolute top-0 right-0 p-16 bg-blue-500/5 dark:bg-blue-500/10 rounded-bl-[100px] pointer-events-none" />

            <div className="flex items-center gap-3 mb-6 relative z-10">
                <div className="p-3 bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 rounded-xl">
                    <Network className="w-6 h-6" />
                </div>
                <div>
                    <h2 className="text-xl font-bold dark:text-white">AI Knowledge Graph Generator</h2>
                    <p className="text-sm text-slate-500">Upload 6 modules to logically map the curriculum prerequisites via AI.</p>
                </div>
            </div>

            <div className="space-y-4 relative z-10">
                <div>
                    <label className="block text-sm font-semibold mb-2 text-slate-700 dark:text-slate-300">Subject Name</label>
                    <input 
                        type="text" 
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/50 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                        placeholder="e.g., Data Structures"
                    />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {modules.map((mod, index) => (
                        <div key={index}>
                            <label className="block text-xs font-semibold mb-1 text-slate-500">Module {index + 1}</label>
                            <input 
                                type="text" 
                                value={mod}
                                onChange={(e) => handleModuleChange(index, e.target.value)}
                                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 text-sm"
                                placeholder={`Enter topic for Module ${index + 1}`}
                            />
                        </div>
                    ))}
                </div>

                {error && (
                    <div className="p-4 bg-red-50 text-red-600 rounded-xl text-sm border border-red-100">
                        {error}
                    </div>
                )}
                {success && (
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 bg-green-50 text-green-700 rounded-xl text-sm border border-green-100">
                        <div className="flex items-center gap-2">
                            <CheckCircle className="w-5 h-5 flex-shrink-0" />
                            <span>Graph dynamically generated and seeded!</span>
                        </div>
                        <button 
                            onClick={() => navigate('/expand?view=galaxy')}
                            className="whitespace-nowrap px-4 py-2 bg-gradient-to-r from-purple-500 to-fuchsia-500 text-white rounded-lg font-bold hover:from-purple-600 hover:to-fuchsia-600 transition-all shadow-lg shadow-purple-500/25"
                        >
                            View Knowledge Graph
                        </button>
                    </div>
                )}

                <button 
                    onClick={handleGenerateGraph}
                    disabled={loading}
                    className="mt-6 flex items-center gap-2 justify-center w-full py-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl font-bold shadow-lg shadow-blue-500/25 transition-all disabled:opacity-70 disabled:cursor-not-allowed"
                >
                    {loading ? (
                        <>
                            <Loader2 className="w-5 h-5 animate-spin" />
                            AI is analyzing and generating the Knowledge Graph... (Takes ~30s)
                        </>
                    ) : (
                        <>
                            <UploadCloud className="w-5 h-5" />
                            Generate Dynamic Graph
                        </>
                    )}
                </button>
            </div>
        </div>
    );
}

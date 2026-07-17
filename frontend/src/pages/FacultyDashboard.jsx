import React, { useState, useEffect, useCallback } from 'react';
import Navbar from '../components/layout/Navbar';
import Sidebar from '../components/layout/Sidebar';
import Background3D from '../components/background/Background3D';
import StudentList from '../components/dashboard/StudentList';
import QuestionBank from '../components/dashboard/QuestionBank';
import AddQuestionModal from '../components/dashboard/AddQuestionModal';
import StudentProgressModal from '../components/dashboard/StudentProgressModal';
import SubjectRequestPanel from '../components/dashboard/SubjectRequestPanel';
import SyllabusUploader from '../components/dashboard/SyllabusUploader';
import ScheduleTestModal from '../components/dashboard/ScheduleTestModal';
import { API } from '../api';
import { questionPool } from '../data/questions';
import { descriptiveQuestions } from '../data/descriptiveQuestions';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    BarChart3, BookOpen, Users, Network, ClipboardList,
    Plus, CheckCircle2, ChevronRight, ArrowLeft, Layers, GraduationCap
} from 'lucide-react';

const TYPE_MAP = { mcq: 'MCQ', descriptive: 'Descriptive', coding: 'Coding' };

export default function FacultyDashboard() {
    const navigate = useNavigate();

    // ── Layout state ──────────────────────────────────────────────────────────
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [activeSection, setActiveSection] = useState('graph');

    // ── Subject / faculty state ───────────────────────────────────────────────
    const [approvedSubjects, setApprovedSubjects] = useState([]);
    const [activeSubject, setActiveSubject] = useState(null); // { _id, name, code }
    const [dynamicModules, setDynamicModules] = useState([]);
    const [isGraphLocked, setIsGraphLocked] = useState(false);

    // ── Module / chapter selection ────────────────────────────────────────────
    const [selectedChapter, setSelectedChapter] = useState('');
    const [selectedChapterId, setSelectedChapterId] = useState('');

    // ── Student list state ────────────────────────────────────────────────────
    const [students, setStudents]   = useState([]);
    const [loading, setLoading]     = useState(true);
    const [fetchError, setFetchError] = useState(null);

    // ── Question Bank state ───────────────────────────────────────────────────
    const [activeTab, setActiveTab]         = useState('mcq');
    const [questions, setQuestions]         = useState([]);
    const [questionsLoading, setQuestionsLoading] = useState(false);
    const [isGeneratingBank, setIsGeneratingBank] = useState(false);
    const [currentTest, setCurrentTest]     = useState(null);
    const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
    const [extraQuestions, setExtraQuestions] = useState([]);

    // ── Add question modal ────────────────────────────────────────────────────
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [newQuestion, setNewQuestion] = useState({
        text: '', type: 'mcq', options: ['', '', '', ''], correct: '', minWords: 20
    });

    // ── Student progress modal ────────────────────────────────────────────────
    const [selectedStudent, setSelectedStudent] = useState(null);
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
    const [viewingDetails, setViewingDetails] = useState({ submissions: [], detailedProgress: [], loading: false });

    // ── Reports state ─────────────────────────────────────────────────────────
    const [completedTests, setCompletedTests] = useState([]);
    const [testsLoading, setTestsLoading] = useState(false);

    // ── Fetch modules for active subject ──────────────────────────────────────
    const fetchSubjectContext = useCallback(async (sid) => {
        if (!sid) return;
        try {
            const res = await API.get(`/syllabus/graph-status/${sid}`);
            if (res.data.exists) {
                const modules = res.data.generatedGraphJSON || [];
                setDynamicModules(modules);
                setIsGraphLocked(res.data.isLocked);
                if (modules.length > 0 && !selectedChapterId) {
                    setSelectedChapterId(modules[0].id);
                    setSelectedChapter(modules[0].title);
                }
            } else {
                setDynamicModules([]);
                setIsGraphLocked(false);
                setSelectedChapter('');
                setSelectedChapterId('');
            }
        } catch (err) {
            console.error("Error fetching subject context:", err);
        }
    }, [selectedChapterId]);

    useEffect(() => {
        if (activeSubject?._id) fetchSubjectContext(activeSubject._id);
    }, [activeSubject, fetchSubjectContext]);

    // ── Fetch students ────────────────────────────────────────────────────────
    useEffect(() => {
        const fetchStudents = async () => {
            setLoading(true);
            try {
                const res = await API.get('/faculty/students-summary');
                setStudents(Array.isArray(res.data) ? res.data : []);
            } catch (err) {
                console.error('Error fetching student summaries:', err);
                setFetchError("Progress fetch failed.");
            } finally {
                setLoading(false);
            }
        };
        fetchStudents();
    }, []);

    // ── Fetch completed/scheduled tests for reports ───────────────────────────
    useEffect(() => {
        if (activeSection !== 'reports' || !activeSubject) return;
        const user = JSON.parse(localStorage.getItem('user') || '{}');
        if (!user.id && !user._id) return;
        setTestsLoading(true);
        API.get(`/reports/tests/${user.id || user._id}`)
            .then(res => {
                const subjectTests = res.data.filter(t => t.subjectId === activeSubject._id || t.subject === activeSubject.name);
                setCompletedTests(subjectTests);
            })
            .catch(err => console.error('Tests fetch error:', err))
            .finally(() => setTestsLoading(false));
    }, [activeSection, activeSubject]);

    // ── Fetch questions ───────────────────────────────────────────────────────
    const fetchQuestions = useCallback(async () => {
        if (!activeSubject || !selectedChapter) return;
        setQuestionsLoading(true);

        const manualList = extraQuestions
            .filter(q => q.type === activeTab)
            .map(q => ({ ...q, questionText: q.text, isManual: true }));

        try {
            const res = await API.get('/ai/questions', {
                params: { subject: activeSubject.name, chapter: selectedChapter, type: TYPE_MAP[activeTab] }
            });
            const aiList = res.data.map(q => ({ ...q, isAI: true }));

            try {
                const testRes = await API.get('/tests', {
                    params: { subjectId: activeSubject._id, chapter: selectedChapter }
                });
                const testForType = testRes.data.find(t => t.type === TYPE_MAP[activeTab]);
                setCurrentTest(testForType || null);
            } catch { }

            setQuestions([...manualList, ...aiList]);
        } catch {
            setQuestions(manualList);
        } finally {
            setQuestionsLoading(false);
        }
    }, [activeSubject, selectedChapter, activeTab, extraQuestions]);

    useEffect(() => { fetchQuestions(); }, [fetchQuestions]);

    // ── Handlers ──────────────────────────────────────────────────────────────
    const handleSidebarSelect = ({ chapterId, chapterTitle }) => {
        if (chapterId)     setSelectedChapterId(chapterId);
        if (chapterTitle)  setSelectedChapter(chapterTitle);
    };

    const handleSubjectSelect = (subjWrapper) => {
        const subject = subjWrapper.subjectId;
        setActiveSubject(subject);
        setSelectedChapter('');
        setSelectedChapterId('');
        setDynamicModules([]);
        setActiveSection('graph');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleBackToSubjects = () => {
        setActiveSubject(null);
        setSelectedChapter('');
        setSelectedChapterId('');
        setDynamicModules([]);
    };

    const handleAddQuestion = () => {
        if (!newQuestion.text) { alert("Please enter question text"); return; }
        setExtraQuestions([...extraQuestions, { ...newQuestion, id: Date.now() }]);
        setIsAddModalOpen(false);
        setNewQuestion({ text: '', type: 'mcq', options: ['', '', '', ''], correct: '', minWords: 20 });
    };

    const handleGenerateAIBank = async () => {
        if (!activeSubject || !selectedChapter) return;
        setIsGeneratingBank(true);
        try {
            try {
                await API.post('/tests/create', { subjectId: activeSubject._id, chapter: selectedChapter, type: TYPE_MAP[activeTab] });
            } catch (err) {
                if (err.response?.status !== 400) console.error("Test creation block:", err);
            }
            await API.post('/ai/faculty-generate-bank', {
                subject: activeSubject.name,
                chapter: selectedChapter,
                subjectId: activeSubject._id
            });
            alert('✅ AI generated 40 questions (20 BTL3 + 20 BTL4)! Review and approve each question before scheduling.');
            fetchQuestions();
        } catch (err) {
            console.error("Error generating bank:", err);
            alert('Failed to generate AI question bank.');
        } finally {
            setIsGeneratingBank(false);
        }
    };

    const handleScheduleTest = async (timing) => {
        if (!currentTest) return;
        try {
            await API.put(`/tests/${currentTest._id}/schedule`, timing);
            setIsScheduleModalOpen(false);
            alert("✅ Test scheduled successfully!");
            fetchQuestions();
        } catch (err) {
            console.error("Error scheduling:", err);
            alert(err.response?.data?.error || "Failed to schedule test.");
        }
    };

    const handleViewProgress = async (student) => {
        setSelectedStudent(student);
        setIsDetailModalOpen(true);
        setViewingDetails({ submissions: [], detailedProgress: [], loading: true });
        const sid = student.id || student._id;
        try {
            const [subsRes, progRes] = await Promise.all([
                API.get(`/student/${sid}/submissions`),
                API.get(`/student/${sid}/detailed-progress`)
            ]);
            setViewingDetails({ submissions: subsRes.data, detailedProgress: progRes.data, loading: false });
        } catch {
            setViewingDetails(prev => ({ ...prev, loading: false }));
        }
    };

    const NAV_SECTIONS = [
        { id: 'graph',     icon: <Network className="w-4 h-4" />,       label: 'Knowledge Graph' },
        { id: 'questions', icon: <ClipboardList className="w-4 h-4" />, label: 'Question Bank' },
        { id: 'students',  icon: <Users className="w-4 h-4" />,         label: 'Students' },
        { id: 'reports',   icon: <BarChart3 className="w-4 h-4" />,     label: 'Reports' },
    ];

    // =====================================================================
    // RENDER
    // =====================================================================
    return (
        <div className="min-h-screen font-sans bg-slate-50 dark:bg-slate-950">
            <Background3D variant="default" />
            <Navbar type="dashboard" onSidebarToggle={() => setSidebarOpen(true)} />

            <div className="flex pt-16 min-h-screen">
                <Sidebar
                    isOpen={sidebarOpen}
                    onClose={() => setSidebarOpen(false)}
                    hideProgress={true}
                    onSelect={handleSidebarSelect}
                    dynamicModules={activeSubject ? dynamicModules : []}
                    activeSubject={activeSubject}
                />

                <main className="flex-1 md:ml-64 p-6 md:p-10 max-w-7xl mx-auto w-full relative z-10 pb-20">

                    {/* ============================================= */}
                    {/* PHASE 1: No active subject — Subject Catalog  */}
                    {/* ============================================= */}
                    {!activeSubject ? (
                        <motion.div
                            key="catalog"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.3 }}
                        >
                            {/* Header */}
                            <div className="mb-8">
                                <div className="flex items-center gap-2 text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-widest mb-1">
                                    <GraduationCap className="w-3.5 h-3.5" />
                                    <span>Faculty Dashboard</span>
                                </div>
                                <h1 className="text-3xl font-black text-slate-800 dark:text-white leading-tight">
                                    Your Subjects
                                </h1>
                                <p className="text-slate-500 text-sm mt-1">
                                    {approvedSubjects.length > 0
                                        ? 'Select a subject to manage, or request access to new ones.'
                                        : 'You have no approved subjects yet. Select subjects below and request access from your admin.'}
                                </p>
                            </div>

                            {/* Approved Subjects — Quick Access Cards */}
                            {approvedSubjects.length > 0 && (
                                <div className="mb-10">
                                    <h2 className="text-sm font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                                        Your Active Subjects
                                    </h2>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                        {approvedSubjects.map(wrapper => {
                                            const subject = wrapper.subjectId;
                                            if (!subject) return null;
                                            return (
                                                <motion.button
                                                    key={subject._id}
                                                    whileHover={{ scale: 1.02, y: -2 }}
                                                    whileTap={{ scale: 0.98 }}
                                                    onClick={() => handleSubjectSelect(wrapper)}
                                                    className="group text-left p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-600 shadow-sm hover:shadow-xl hover:shadow-blue-500/10 transition-all"
                                                >
                                                    <div className="flex items-start justify-between mb-4">
                                                        <div className="p-2.5 bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 rounded-xl">
                                                            <Layers className="w-5 h-5" />
                                                        </div>
                                                        <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-blue-500 transition-colors" />
                                                    </div>
                                                    <h3 className="font-bold text-slate-800 dark:text-white text-base mb-1">
                                                        {subject.name}
                                                    </h3>
                                                    <p className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">
                                                        {subject.code}
                                                    </p>
                                                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                                                        <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-widest group-hover:underline">
                                                            Open Workspace →
                                                        </span>
                                                    </div>
                                                </motion.button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {/* Full Subject Catalog — Request Access */}
                            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
                                <SubjectRequestPanel
                                    onApprovedSubjectsChange={setApprovedSubjects}
                                    onSelectSubject={handleSubjectSelect}
                                    activeSubjectId={null}
                                />
                            </div>
                        </motion.div>
                    ) : (
                        /* ============================================= */
                        /* PHASE 2: Active subject — Per-Subject View    */
                        /* ============================================= */
                        <motion.div
                            key={`workspace-${activeSubject._id}`}
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ duration: 0.3 }}
                        >
                            {/* Breadcrumb Header */}
                            <div className="mb-8 flex items-center justify-between">
                                <div>
                                    <div className="flex items-center gap-2 text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-widest mb-1">
                                        <span className="cursor-pointer hover:underline" onClick={handleBackToSubjects}>
                                            Faculty
                                        </span>
                                        <ChevronRight className="w-3 h-3" />
                                        <span>{activeSubject.name}</span>
                                    </div>
                                    <h1 className="text-3xl font-black text-slate-800 dark:text-white leading-tight">
                                        {NAV_SECTIONS.find(s => s.id === activeSection)?.label || 'Workspace'}
                                    </h1>
                                </div>
                                <button
                                    onClick={handleBackToSubjects}
                                    className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:border-blue-500 transition-all"
                                >
                                    <ArrowLeft className="w-3.5 h-3.5" /> All Subjects
                                </button>
                            </div>

                            {/* Section Tabs */}
                            <div className="flex gap-1 p-1 bg-white/50 dark:bg-slate-900/50 backdrop-blur-md border border-slate-200/50 dark:border-slate-800/50 rounded-2xl shadow-sm mb-8 overflow-x-auto scrollbar-hide">
                                {NAV_SECTIONS.map(s => (
                                    <button
                                        key={s.id}
                                        onClick={() => setActiveSection(s.id)}
                                        className={`flex items-center gap-2 px-5 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex-shrink-0 ${
                                            activeSection === s.id
                                                ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/25'
                                                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-white dark:hover:bg-slate-800'
                                        }`}
                                    >
                                        {s.icon}
                                        {s.label}
                                    </button>
                                ))}
                            </div>

                            {/* Section Content */}
                            <AnimatePresence mode="wait">
                                {activeSection === 'graph' && (
                                    <motion.div key="graph" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                                        <SyllabusUploader selectedSubjectId={activeSubject?._id} />
                                    </motion.div>
                                )}

                                {activeSection === 'questions' && (
                                    <motion.div key="questions" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                                        <QuestionBank
                                            selectedChapter={selectedChapter}
                                            selectedSubject={activeSubject?.name}
                                            activeTab={activeTab}
                                            setActiveTab={setActiveTab}
                                            questionsLoading={questionsLoading}
                                            isGeneratingBank={isGeneratingBank}
                                            questions={questions}
                                            currentTest={currentTest}
                                            onAddQuestionClick={() => setIsAddModalOpen(true)}
                                            onGenerateAIBankClick={handleGenerateAIBank}
                                            onScheduleTestClick={() => setIsScheduleModalOpen(true)}
                                        />
                                    </motion.div>
                                )}

                                {activeSection === 'students' && (
                                    <motion.div key="students" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                                        <StudentList
                                            students={students}
                                            fetchError={fetchError}
                                            onViewProgress={handleViewProgress}
                                        />
                                    </motion.div>
                                )}

                                {activeSection === 'reports' && (
                                    <motion.div key="reports" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                                        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
                                            <h2 className="text-xl font-bold dark:text-white mb-5 flex items-center gap-2">
                                                <BarChart3 className="w-5 h-5 text-blue-600" /> Subject Reports: {activeSubject?.name}
                                            </h2>
                                            {testsLoading ? (
                                                <div className="text-center py-10">
                                                    <div className="animate-spin w-7 h-7 border-4 border-blue-600 border-t-transparent rounded-full mx-auto mb-3" />
                                                    <p className="text-slate-500 text-sm">Loading tests...</p>
                                                </div>
                                            ) : completedTests.length === 0 ? (
                                                <div className="text-center py-12 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700">
                                                    <BarChart3 className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                                                    <h3 className="font-bold text-slate-600 dark:text-slate-400">No data found</h3>
                                                    <p className="text-slate-400 text-sm mt-1">Schedule a test for {activeSubject?.name} to see performance metrics.</p>
                                                </div>
                                            ) : (
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                    {completedTests.map(test => (
                                                        <div key={test._id} className="group p-5 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 hover:border-blue-500/50 transition-all">
                                                            <div className="flex items-start justify-between mb-4">
                                                                <div>
                                                                    <div className="font-bold text-slate-800 dark:text-white leading-tight">{test.chapter}</div>
                                                                    <div className="text-[10px] font-black uppercase tracking-widest text-blue-600 mt-1">{test.type} ASSESSMENT</div>
                                                                </div>
                                                                <span className={`px-2 py-1 rounded-lg text-[10px] font-black uppercase tracking-tighter ${test.status === 'Completed' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                                                                    {test.status}
                                                                </span>
                                                            </div>
                                                            <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-700">
                                                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{new Date(test.timing?.start).toLocaleDateString()}</span>
                                                                <Link
                                                                    to={`/faculty/reports/${test._id}`}
                                                                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-black uppercase tracking-widest rounded-xl transition-all shadow-md shadow-blue-500/20"
                                                                >
                                                                    View Insights
                                                                </Link>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </motion.div>
                    )}
                </main>
            </div>

            {/* Modals */}
            <AddQuestionModal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} newQuestion={newQuestion} setNewQuestion={setNewQuestion} handleOptionChange={(i,v) => { const opts=[...newQuestion.options]; opts[i]=v; setNewQuestion({...newQuestion, options:opts}) }} handleAddQuestion={handleAddQuestion} />
            <ScheduleTestModal isOpen={isScheduleModalOpen} onClose={() => setIsScheduleModalOpen(false)} onSchedule={handleScheduleTest} testDetails={{ chapter: selectedChapter, type: TYPE_MAP[activeTab] }} />
            <StudentProgressModal isOpen={isDetailModalOpen} onClose={() => setIsDetailModalOpen(false)} selectedStudent={selectedStudent} viewingDetails={viewingDetails} />
        </div>
    );
}

import React, { useState, useEffect } from 'react';
import Navbar from '../components/layout/Navbar';
import Sidebar from '../components/layout/Sidebar';
import Background3D from '../components/background/Background3D';
import { dsModules as staticModules } from '../data/modules';
import { Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import StudentList from '../components/dashboard/StudentList';
import QuestionBank from '../components/dashboard/QuestionBank';
import AddQuestionModal from '../components/dashboard/AddQuestionModal';
import StudentProgressModal from '../components/dashboard/StudentProgressModal';
import { API } from '../api';
import axios from 'axios';
import SyllabusUploader from '../components/dashboard/SyllabusUploader';
import { questionPool } from '../data/questions';
import { descriptiveQuestions } from '../data/descriptiveQuestions';
import {
    Plus, Edit3, Trash2, Code as CodeIcon, FileText, List as ListIcon,
    ChevronRight, X, Eye, BarChart3, TrendingUp, BookOpen, AlertCircle,
    CheckCircle2, Clock
} from 'lucide-react';



export default function FacultyDashboard() {
    const [loading, setLoading] = useState(true);

    const [students, setStudents] = useState([]);
    const [fetchError, setFetchError] = useState(null);

    // Question Bank State
    const [activeTab, setActiveTab] = useState('mcq');
    const [selectedSubject, setSelectedSubject] = useState('Data Structures');
    const [selectedChapter, setSelectedChapter] = useState('Intro to DS');
    const [selectedChapterId, setSelectedChapterId] = useState('ds-intro');
    const [questions, setQuestions] = useState([]);
    const [questionsLoading, setQuestionsLoading] = useState(false);

    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [newQuestion, setNewQuestion] = useState({
        text: '',
        type: 'mcq',
        options: ['', '', '', ''],
        correct: '',
        minWords: 20
    });

    // Student Progress Details State
    const [selectedStudent, setSelectedStudent] = useState(null);
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

    // Use students directly since we'll fetch real summaries
    const displayedStudents = students;

    const [extraQuestions, setExtraQuestions] = useState([]);

    const handleOptionChange = (index, value) => {
        const updatedOptions = [...newQuestion.options];
        updatedOptions[index] = value;
        setNewQuestion({ ...newQuestion, options: updatedOptions });
    };

    const handleAddQuestion = () => {
        if (!newQuestion.text) {
            alert("Please enter question text");
            return;
        }

        const questionToAdd = {
            ...newQuestion,
            id: Date.now()
        };

        setExtraQuestions([...extraQuestions, questionToAdd]);
        setIsAddModalOpen(false);
        setNewQuestion({
            text: '',
            type: 'mcq',
            options: ['', '', '', ''],
            correct: '',
            minWords: 20
        });
        alert("Question added to bank!");
    };

    // Combined Lists Logic
    // map activeTab to backend types
    const typeMap = {
        mcq: 'MCQ',
        descriptive: 'Descriptive',
        coding: 'Coding'
    };

    const fetchQuestions = async () => {
        if (!selectedSubject || !selectedChapter) return;
        setQuestionsLoading(true);

        // 1. Get Static Questions (Same logic as Quiz.jsx)
        let staticQuestionsList = [];
        const mod = staticModules.find(m => m.id === selectedChapterId || m.title.toLowerCase().includes(selectedChapter.toLowerCase()));

        if (mod) {
            const allowedTopicIds = mod.prerequisites?.map(p => p.id) || [];

            if (activeTab === 'mcq') {
                staticQuestionsList = questionPool.filter(q => q.type !== 'code' && allowedTopicIds.includes(q.topicId))
                    .map(q => ({
                        ...q,
                        questionText: q.text,
                        correctAnswer: q.correct,
                        btlLevel: q.btl_level,
                        isStatic: true
                    }));
            } else if (activeTab === 'coding') {
                staticQuestionsList = questionPool.filter(q => q.type === 'code' && (allowedTopicIds.includes(q.topicId) || q.id > 1000))
                    .map(q => ({
                        ...q,
                        questionText: q.text,
                        btlLevel: q.btl_level,
                        isStatic: true
                    }));
            } else if (activeTab === 'descriptive') {
                staticQuestionsList = descriptiveQuestions.filter(q => {
                    const matchesSubject = q.category === selectedSubject || !q.category;
                    const matchesChapter = !q.chapter || q.chapter === selectedChapter;
                    return matchesSubject && matchesChapter;
                })
                    .map(q => ({
                        ...q,
                        questionText: q.question,
                        isStatic: true
                    }));
            }
        }

        // Add extra questions manually added by faculty
        const manualQuestions = extraQuestions.filter(q => {
            if (activeTab === 'mcq') return q.type === 'mcq';
            if (activeTab === 'coding') return q.type === 'coding';
            if (activeTab === 'descriptive') return q.type === 'descriptive';
            return false;
        }).map(q => ({ ...q, questionText: q.text, isManual: true }));

        try {
            const res = await API.get('/ai/questions', {
                params: {
                    subject: selectedSubject,
                    chapter: selectedChapter,
                    type: typeMap[activeTab]
                }
            });
            const dynamicQuestions = res.data.map(q => ({ ...q, isAI: true }));

            // Combine all: Static (from file) + Manual (from session) + AI (from DB)
            setQuestions([...staticQuestionsList, ...manualQuestions, ...dynamicQuestions]);
        } catch (err) {
            console.error("Error fetching questions:", err);
            setQuestions([...staticQuestionsList, ...manualQuestions]);
        } finally {
            setQuestionsLoading(false);
        }
    };

    useEffect(() => {
        fetchQuestions();
    }, [selectedSubject, selectedChapter, activeTab]);

    const handleSidebarSelect = ({ subject, chapterId, chapterTitle }) => {
        if (subject) setSelectedSubject(subject);
        if (chapterId) setSelectedChapterId(chapterId);
        if (chapterTitle) setSelectedChapter(chapterTitle);
    };

    // ✅ FETCH ALL STUDENTS WITH SUMMARY PROGRESS
    useEffect(() => {
        const fetchStudents = async () => {
            setLoading(true);
            setFetchError(null);
            try {
                const res = await API.get('/faculty/students-summary');
                if (Array.isArray(res.data)) {
                    setStudents(res.data);
                } else {
                    const basicRes = await API.get('/students');
                    setStudents(basicRes.data.map(s => ({
                        id: s._id,
                        name: s.name || s.fullName,
                        email: s.email,
                        progress: 0,
                        lastScore: 'N/A'
                    })));
                }
            } catch (err) {
                console.error('Error fetching student summaries:', err);
                setFetchError("Real-time progress fetch failed. Showing basic info.");
                try {
                    const basicRes = await API.get('/students');
                    setStudents(basicRes.data);
                } catch (e) { }
            } finally {
                setLoading(false);
            }
        };
        fetchStudents();
    }, []);

    const [viewingDetails, setViewingDetails] = useState({
        submissions: [],
        detailedProgress: [],
        loading: false
    });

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
            setViewingDetails({
                submissions: subsRes.data,
                detailedProgress: progRes.data,
                loading: false
            });
        } catch (err) {
            console.error("Error fetching details:", err);
            setViewingDetails(prev => ({ ...prev, loading: false }));
        }
    };

    const [sidebarOpen, setSidebarOpen] = useState(false);


    return (
        <div className="min-h-screen font-sans bg-slate-50 dark:bg-slate-950">
            <Background3D variant="default" />
            <Navbar type="dashboard" onSidebarToggle={() => setSidebarOpen(true)} />

            <div className="flex pt-16 min-h-screen">
                <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} hideProgress={true} onSelect={handleSidebarSelect} />

                <main className="flex-1 md:ml-64 p-6 md:p-10 max-w-7xl mx-auto w-full relative z-10">
                    <div className="mb-10">
                        <h1 className="text-3xl font-bold mb-2">{selectedSubject}</h1>
                        <p className="text-slate-500">{selectedChapter || 'Master the building blocks of efficient software.'}</p>
                    </div>

                    {/* ✅ SYLLABUS AI UPLOADER */}
                    <SyllabusUploader />

                    {/* ✅ STUDENTS LIST SECTION (NEW) */}
                    {/* ✅ STUDENTS LIST SECTION (REFACTORED) */}
                    <StudentList 
                        students={students} 
                        fetchError={fetchError} 
                        onViewProgress={handleViewProgress} 
                    />

                    {/* ✅ QUESTION BANK SECTION (REFACTORED) */}
                    <QuestionBank
                        selectedChapter={selectedChapter}
                        activeTab={activeTab}
                        setActiveTab={setActiveTab}
                        questionsLoading={questionsLoading}
                        questions={questions}
                        onAddQuestionClick={() => setIsAddModalOpen(true)}
                    />

                                        <AddQuestionModal 
                        isOpen={isAddModalOpen} 
                        onClose={() => setIsAddModalOpen(false)} 
                        newQuestion={newQuestion} 
                        setNewQuestion={setNewQuestion} 
                        handleOptionChange={handleOptionChange} 
                        handleAddQuestion={handleAddQuestion} 
                    />

                    <StudentProgressModal 
                        isOpen={isDetailModalOpen} 
                        onClose={() => setIsDetailModalOpen(false)} 
                        selectedStudent={selectedStudent} 
                        viewingDetails={viewingDetails} 
                    />

                </main>
            </div>
        </div>
    );
}

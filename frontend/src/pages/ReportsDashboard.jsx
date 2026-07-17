import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import Background3D from '../components/background/Background3D';
import { API } from '../api';
import {
  BarChart3, Users, User, ArrowLeft, CheckCircle2, XCircle,
  TrendingUp, Award, AlertTriangle, ChevronDown, Loader2
} from 'lucide-react';

// ── Helpers ──────────────────────────────────────────────────────────────────

function ScoreBadge({ percentage }) {
  const color = percentage >= 75
    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
    : percentage >= 50
      ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
      : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
  return (
    <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${color}`}>{percentage}%</span>
  );
}

function StatCard({ icon, label, value, sub, color = 'blue' }) {
  const colors = {
    blue:    'bg-blue-50 text-blue-700 border-blue-100 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-900',
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-100 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-900',
    amber:   'bg-amber-50 text-amber-700 border-amber-100 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-900',
    red:     'bg-red-50 text-red-700 border-red-100 dark:bg-red-900/20 dark:text-red-400 dark:border-red-900',
    purple:  'bg-purple-50 text-purple-700 border-purple-100 dark:bg-purple-900/20 dark:text-purple-400 dark:border-purple-900',
  };
  return (
    <div className={`p-5 rounded-2xl border ${colors[color]} flex items-start gap-4`}>
      <div className="mt-0.5 text-2xl">{icon}</div>
      <div>
        <div className="text-3xl font-extrabold">{value}</div>
        <div className="text-sm font-semibold mt-0.5">{label}</div>
        {sub && <div className="text-xs opacity-70 mt-0.5">{sub}</div>}
      </div>
    </div>
  );
}

// ── Distribution Bar ─────────────────────────────────────────────────────────
function DistributionBar({ distribution, total }) {
  const max = Math.max(...distribution.map(b => b.count), 1);
  return (
    <div className="space-y-2">
      {distribution.map((b, i) => (
        <div key={i} className="flex items-center gap-3 text-sm">
          <div className="w-20 text-xs text-slate-500 font-mono text-right">{b.range}</div>
          <div className="flex-1 bg-slate-100 dark:bg-slate-800 rounded-full h-4 overflow-hidden">
            <div
              className="h-4 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full transition-all duration-700"
              style={{ width: `${(b.count / max) * 100}%` }}
            />
          </div>
          <div className="w-10 text-right text-xs font-bold text-slate-600 dark:text-slate-400">{b.count}</div>
        </div>
      ))}
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────
export default function ReportsDashboard() {
  const { testId } = useParams();
  const [activeTab, setActiveTab] = useState('class');
  const [classReport, setClassReport] = useState(null);
  const [studentReport, setStudentReport] = useState(null);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [loadingClass, setLoadingClass] = useState(true);
  const [loadingStudent, setLoadingStudent] = useState(false);
  const [error, setError] = useState('');

  // Fetch class report
  const fetchClassReport = useCallback(async () => {
    if (!testId) return;
    setLoadingClass(true);
    setError('');
    try {
      const res = await API.get(`/reports/class/${testId}`);
      setClassReport(res.data);
      if (res.data.perStudentRows?.length > 0) {
        setSelectedStudentId(res.data.perStudentRows[0].studentId);
      }
    } catch (err) {
      console.error(err);
      setError('Failed to load class report.');
    } finally {
      setLoadingClass(false);
    }
  }, [testId]);

  useEffect(() => { fetchClassReport(); }, [fetchClassReport]);

  // Fetch student report whenever selection changes
  useEffect(() => {
    if (!selectedStudentId || !testId) return;
    const fetchStudentReport = async () => {
      setLoadingStudent(true);
      try {
        const res = await API.get(`/reports/student/${testId}/${selectedStudentId}`);
        setStudentReport(res.data);
      } catch (err) {
        console.error(err);
        setStudentReport(null);
      } finally {
        setLoadingStudent(false);
      }
    };
    fetchStudentReport();
  }, [selectedStudentId, testId]);

  const test = classReport?.test;

  return (
    <div className="min-h-screen font-sans bg-slate-50 dark:bg-slate-950">
      <Background3D variant="default" />
      <Navbar type="dashboard" />

      <main className="pt-24 p-6 md:p-10 max-w-6xl mx-auto relative z-10">
        {/* Back + Header */}
        <div className="mb-8">
          <Link
            to="/faculty/dashboard"
            className="inline-flex items-center gap-2 text-slate-500 hover:text-blue-600 text-sm font-medium mb-5 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
          </Link>
          <h1 className="text-4xl font-extrabold text-slate-900 dark:text-white">
            Test Reports
          </h1>
          {test && (
            <p className="text-slate-500 mt-1">
              {test.type} · Chapter: <span className="font-semibold text-slate-700 dark:text-slate-300">{test.chapter}</span>
              <span className={`ml-3 px-2 py-0.5 text-xs font-bold rounded-full ${
                test.status === 'Completed' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
              }`}>
                {test.status}
              </span>
            </p>
          )}
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 text-red-600 rounded-xl border border-red-100 text-sm">{error}</div>
        )}

        {/* Tabs */}
        <div className="flex gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl w-fit mb-8">
          {[
            ['class',   <BarChart3 className="w-4 h-4" />, 'Class Report'],
            ['student', <User className="w-4 h-4" />,     'Student Report'],
          ].map(([id, icon, label]) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                activeTab === id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              {icon} {label}
            </button>
          ))}
        </div>

        {/* ── CLASS REPORT TAB ─────────────────────── */}
        {activeTab === 'class' && (
          loadingClass ? (
            <div className="flex items-center justify-center py-24">
              <Loader2 className="w-8 h-8 animate-spin text-blue-500 mr-3" />
              <span className="text-slate-500">Loading class report...</span>
            </div>
          ) : !classReport ? null : (
            <div className="space-y-8">
              {/* Summary Cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <StatCard icon={<Users className="w-6 h-6" />}       label="Attempts"     value={classReport.totalAttempts}     color="blue" />
                <StatCard icon={<TrendingUp className="w-6 h-6" />}  label="Avg. Score"   value={`${classReport.averagePercentage}%`} color="purple" />
                <StatCard icon={<CheckCircle2 className="w-6 h-6" />} label="Passed (≥50%)" value={classReport.passCount}       color="emerald" />
                <StatCard icon={<XCircle className="w-6 h-6" />}     label="Failed"       value={classReport.failCount}         color="red" />
              </div>

              {classReport.totalAttempts === 0 ? (
                <div className="text-center py-16 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
                  <AlertTriangle className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                  <h3 className="text-xl font-bold text-slate-600 dark:text-slate-400">No submissions yet</h3>
                  <p className="text-slate-500 text-sm mt-1">Students haven't attempted this test yet.</p>
                </div>
              ) : (
                <>
                  {/* Distribution Chart */}
                  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6">
                    <h2 className="font-bold text-slate-800 dark:text-white text-lg mb-5 flex items-center gap-2">
                      <BarChart3 className="w-5 h-5 text-blue-600" /> Score Distribution
                    </h2>
                    <DistributionBar distribution={classReport.distribution} total={classReport.totalAttempts} />
                  </div>

                  {/* Top Performers */}
                  {classReport.topPerformers?.length > 0 && (
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6">
                      <h2 className="font-bold text-slate-800 dark:text-white text-lg mb-4 flex items-center gap-2">
                        <Award className="w-5 h-5 text-amber-500" /> Top Performers
                      </h2>
                      <div className="space-y-2">
                        {classReport.topPerformers.map((s, i) => (
                          <div key={s.studentId} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                            <div className="flex items-center gap-3">
                              <span className="w-7 h-7 rounded-full bg-amber-100 text-amber-700 font-extrabold text-xs flex items-center justify-center">#{i+1}</span>
                              <div>
                                <div className="font-semibold text-sm text-slate-800 dark:text-slate-200">{s.studentName}</div>
                                <div className="text-xs text-slate-400">{s.email}</div>
                              </div>
                            </div>
                            <ScoreBadge percentage={s.percentage} />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* All Students Table */}
                  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                    <div className="p-6 border-b border-slate-100 dark:border-slate-800">
                      <h2 className="font-bold text-slate-800 dark:text-white text-lg flex items-center gap-2">
                        <Users className="w-5 h-5 text-blue-600" /> All Students
                      </h2>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
                            <th className="text-left px-6 py-3 text-xs font-bold uppercase text-slate-500">Student</th>
                            <th className="text-center px-4 py-3 text-xs font-bold uppercase text-slate-500">Score</th>
                            <th className="text-center px-4 py-3 text-xs font-bold uppercase text-slate-500">%</th>
                            <th className="text-center px-4 py-3 text-xs font-bold uppercase text-slate-500">Status</th>
                            <th className="text-center px-4 py-3 text-xs font-bold uppercase text-slate-500">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
                          {classReport.perStudentRows.map(row => (
                            <tr key={row.studentId} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                              <td className="px-6 py-3 font-medium text-slate-800 dark:text-slate-200">
                                {row.studentName}
                                <div className="text-xs text-slate-400">{row.email}</div>
                              </td>
                              <td className="px-4 py-3 text-center text-slate-500">{row.score}/{row.totalQuestions}</td>
                              <td className="px-4 py-3 text-center"><ScoreBadge percentage={row.percentage} /></td>
                              <td className="px-4 py-3 text-center">
                                <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase ${row.percentage >= 50 ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                                  {row.percentage >= 50 ? 'Pass' : 'Fail'}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-center">
                                <button
                                  onClick={() => { setSelectedStudentId(row.studentId); setActiveTab('student'); }}
                                  className="text-xs text-blue-600 hover:underline font-medium"
                                >
                                  View Detail
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </div>
          )
        )}

        {/* ── STUDENT REPORT TAB ────────────────────── */}
        {activeTab === 'student' && (
          <div className="space-y-6">
            {/* Student Selector */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
              <label className="block text-sm font-semibold mb-2 text-slate-700 dark:text-slate-300">Select Student</label>
              <div className="relative">
                <select
                  value={selectedStudentId}
                  onChange={e => setSelectedStudentId(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white appearance-none focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                >
                  {classReport?.perStudentRows?.map(r => (
                    <option key={r.studentId} value={r.studentId}>{r.studentName} ({r.email})</option>
                  ))}
                  {(!classReport?.perStudentRows?.length) && <option value="">No submissions yet</option>}
                </select>
                <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              </div>
            </div>

            {loadingStudent ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="w-7 h-7 animate-spin text-blue-500 mr-3" />
                <span className="text-slate-500">Loading student data...</span>
              </div>
            ) : !studentReport ? (
              <div className="text-center py-16 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
                <User className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-500">No report available for this student yet.</p>
              </div>
            ) : (
              <>
                {/* Student Summary Cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <StatCard icon="🎯" label="Total Score"     value={`${studentReport.score}/${studentReport.totalQuestions}`} color="blue" />
                  <StatCard icon="📈" label="Percentage"       value={`${studentReport.percentage}%`} color={studentReport.percentage >= 50 ? 'emerald' : 'red'} />
                  <StatCard icon="🔵" label="BTL 3 (Apply)"   value={`${studentReport.btl3.correct}/${studentReport.btl3.total}`} sub={`${studentReport.btl3.percentage}% correct`} color="purple" />
                  <StatCard icon="🟣" label="BTL 4 (Analyse)"  value={`${studentReport.btl4.correct}/${studentReport.btl4.total}`} sub={`${studentReport.btl4.percentage}% correct`} color="amber" />
                </div>

                {/* BTL Progress Bars */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6">
                  <h2 className="font-bold text-slate-800 dark:text-white mb-5">Bloom's Taxonomy Performance</h2>
                  {[
                    { level: 'BTL 3 — Application', data: studentReport.btl3, color: 'from-blue-500 to-indigo-500' },
                    { level: 'BTL 4 — Analysis',    data: studentReport.btl4, color: 'from-purple-500 to-fuchsia-500' },
                  ].map(({ level, data, color }) => (
                    <div key={level} className="mb-4">
                      <div className="flex justify-between text-sm mb-1.5">
                        <span className="font-semibold text-slate-700 dark:text-slate-300">{level}</span>
                        <span className="text-slate-500">{data.correct}/{data.total} correct ({data.percentage}%)</span>
                      </div>
                      <div className="h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className={`h-3 bg-gradient-to-r ${color} rounded-full transition-all duration-700`}
                          style={{ width: `${data.percentage}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Per-Question Results */}
                {studentReport.questionResults?.length > 0 && (
                  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                    <div className="p-6 border-b border-slate-100 dark:border-slate-800">
                      <h2 className="font-bold text-slate-800 dark:text-white text-lg">Question-by-Question Breakdown</h2>
                    </div>
                    <div className="divide-y divide-slate-50 dark:divide-slate-800 max-h-[500px] overflow-y-auto">
                      {studentReport.questionResults.map((q, i) => (
                        <div key={i} className={`px-6 py-4 flex items-start gap-4 ${q.isCorrect === false ? 'bg-red-50/50 dark:bg-red-900/10' : ''}`}>
                          <div className="flex-shrink-0 mt-0.5">
                            {q.isCorrect === true  && <CheckCircle2 className="w-5 h-5 text-emerald-500" />}
                            {q.isCorrect === false && <XCircle className="w-5 h-5 text-red-500" />}
                            {q.isCorrect === null  && <div className="w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-700" />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1 flex-wrap">
                              <span className="text-xs font-bold text-slate-400">Q{i+1}</span>
                              <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${q.btlLevel === 3 ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}>
                                BTL {q.btlLevel}
                              </span>
                            </div>
                            <p className="text-sm text-slate-700 dark:text-slate-300 leading-snug">{q.questionText}</p>
                            {q.isCorrect === false && q.correctAnswer && (
                              <p className="text-xs mt-1.5 text-emerald-600 dark:text-emerald-400">
                                <span className="font-bold">Correct: </span>{q.correctAnswer}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import Navbar from '../components/layout/Navbar';
import Background3D from '../components/background/Background3D';
import { API } from '../api';
import { CheckCircle, XCircle, Clock, Plus, Trash2, BookOpen, Users } from 'lucide-react';

const STATUS_COLORS = {
  pending:  'bg-amber-100 text-amber-700 border-amber-200',
  approved: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  rejected: 'bg-red-100 text-red-700 border-red-200',
};
const STATUS_ICONS = {
  pending:  <Clock className="w-3 h-3" />,
  approved: <CheckCircle className="w-3 h-3" />,
  rejected: <XCircle className="w-3 h-3" />,
};

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('requests');
  const [filterStatus, setFilterStatus] = useState('all');

  // ── Requests state ──────────────────────────
  const [requests, setRequests]   = useState([]);
  const [reqLoading, setReqLoading] = useState(true);

  // ── Subjects state ──────────────────────────
  const [subjects, setSubjects]   = useState([]);
  const [subLoading, setSubLoading] = useState(true);
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newSubjectCode, setNewSubjectCode] = useState('');
  const [creating, setCreating]   = useState(false);
  const [subjectError, setSubjectError] = useState('');

  // ── Fetch helpers ───────────────────────────
  const fetchRequests = async () => {
    setReqLoading(true);
    try {
      const res = await API.get('/admin/subject-requests');
      setRequests(res.data);
    } catch (err) {
      console.error("Error fetching requests:", err);
    } finally {
      setReqLoading(false);
    }
  };

  const fetchSubjects = async () => {
    setSubLoading(true);
    try {
      const res = await API.get('/admin/subjects');
      setSubjects(res.data);
    } catch (err) {
      console.error("Error fetching subjects:", err);
    } finally {
      setSubLoading(false);
    }
  };

  useEffect(() => { fetchRequests(); fetchSubjects(); }, []);

  // ── Request actions ─────────────────────────
  const handleStatusUpdate = async (id, status) => {
    // Confirm before destructive actions (reject / revoke)
    if (status === 'rejected') {
      const reqObj = requests.find(r => r._id === id);
      const facultyName = reqObj?.facultyId?.name || 'this faculty';
      const subjectName = reqObj?.subjectId?.name || 'this subject';
      const isRevoke = reqObj?.status === 'approved';

      const confirmed = window.confirm(
        isRevoke
          ? `⚠️ Revoke Access\n\nAre you sure you want to revoke "${facultyName}"'s access to "${subjectName}"?\n\nThey will lose access immediately and will need to re-request.`
          : `⚠️ Reject Request\n\nAre you sure you want to reject "${facultyName}"'s request for "${subjectName}"?\n\nThey can submit a new request later.`
      );
      if (!confirmed) return;
    }

    try {
      await API.put(`/admin/subject-requests/${id}`, { status });
      fetchRequests();
    } catch (err) {
      console.error(`Error updating status to ${status}:`, err);
      alert("Failed to update status");
    }
  };

  // ── Subject actions ─────────────────────────
  const handleCreateSubject = async (e) => {
    e.preventDefault();
    if (!newSubjectName.trim() || !newSubjectCode.trim()) {
      setSubjectError("Both subject name and code are required.");
      return;
    }
    setCreating(true);
    setSubjectError('');
    try {
      await API.post('/admin/subjects', {
        name: newSubjectName.trim(),
        code: newSubjectCode.trim().toUpperCase(),
      });
      setNewSubjectName('');
      setNewSubjectCode('');
      fetchSubjects();
    } catch (err) {
      setSubjectError(err.response?.data?.error || "Failed to create subject.");
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteSubject = async (id, name) => {
    if (!window.confirm(`Delete subject "${name}"? This cannot be undone.`)) return;
    try {
      await API.delete(`/admin/subjects/${id}`);
      fetchSubjects();
    } catch (err) {
      alert("Failed to delete subject.");
    }
  };

  // ── Filtered requests list ──────────────────
  const filteredRequests = filterStatus === 'all'
    ? requests
    : requests.filter(r => r.status === filterStatus);

  const countByStatus = (s) => requests.filter(r => r.status === s).length;

  return (
    <div className="min-h-screen font-sans bg-slate-50 dark:bg-slate-950">
      <Background3D variant="default" />
      <Navbar type="dashboard" />

      <main className="pt-24 p-6 md:p-10 max-w-6xl mx-auto w-full relative z-10">
        {/* Header */}
        <div className="mb-10">
          <h1 className="text-4xl font-bold text-slate-900 dark:text-white mb-1">Admin Control Center</h1>
          <p className="text-slate-500">Manage subject catalog and faculty access requests.</p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Total Requests', value: requests.length, color: 'bg-blue-50 text-blue-700 border-blue-100' },
            { label: 'Pending',        value: countByStatus('pending'),  color: 'bg-amber-50 text-amber-700 border-amber-100' },
            { label: 'Approved',       value: countByStatus('approved'), color: 'bg-emerald-50 text-emerald-700 border-emerald-100' },
            { label: 'Subjects',       value: subjects.length, color: 'bg-purple-50 text-purple-700 border-purple-100' },
          ].map(c => (
            <div key={c.label} className={`p-5 rounded-2xl border ${c.color} font-bold`}>
              <div className="text-3xl">{c.value}</div>
              <div className="text-xs uppercase tracking-widest mt-1 opacity-70">{c.label}</div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl w-fit mb-8">
          {[['requests', <Users className="w-4 h-4" />, 'Subject Requests'],
            ['subjects', <BookOpen className="w-4 h-4" />, 'Subject Catalog']].map(([id, icon, label]) => (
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

        {/* ── REQUESTS TAB ──────────────────────── */}
        {activeTab === 'requests' && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
            {/* Status Filter */}
            <div className="flex flex-wrap items-center gap-2 mb-6">
              {['all', 'pending', 'approved', 'rejected'].map(s => (
                <button
                  key={s}
                  onClick={() => setFilterStatus(s)}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest transition-all border ${
                    filterStatus === s
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                      : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:border-slate-400'
                  }`}
                >
                  {s === 'all' ? `All (${requests.length})` : `${s} (${countByStatus(s)})`}
                </button>
              ))}
            </div>

            {reqLoading ? (
              <div className="text-center py-16">
                <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto mb-3" />
                <p className="text-slate-500">Loading requests...</p>
              </div>
            ) : filteredRequests.length === 0 ? (
              <p className="text-center py-12 text-slate-400">No {filterStatus === 'all' ? '' : filterStatus} requests found.</p>
            ) : (
              <div className="space-y-3">
                {filteredRequests.map(req => (
                  <div
                    key={req._id}
                    className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 border border-slate-100 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-800/40 gap-4"
                  >
                    <div className="flex-1">
                      <div className="font-bold text-slate-800 dark:text-white">
                        {req.facultyId?.name || 'Unknown Faculty'}
                        <span className="ml-2 text-sm font-normal text-slate-500">({req.facultyId?.email})</span>
                      </div>
                      <div className="text-sm text-slate-500 mt-0.5 flex items-center gap-2">
                        <span className="font-semibold text-blue-600 dark:text-blue-400">
                          {req.subjectId?.name || 'Unknown Subject'}
                        </span>
                        {req.subjectId?.code && (
                          <span className="px-1.5 py-0.5 bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-400 rounded text-[11px] font-mono">{req.subjectId.code}</span>
                        )}
                        <span>•</span>
                        <span>{new Date(req.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 border ${STATUS_COLORS[req.status]}`}>
                        {STATUS_ICONS[req.status]} {req.status}
                      </span>
                      {req.status === 'pending' && (
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleStatusUpdate(req._id, 'approved')}
                            className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition-colors"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => handleStatusUpdate(req._id, 'rejected')}
                            className="px-4 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg transition-colors"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                      {req.status === 'approved' && (
                        <button
                          onClick={() => handleStatusUpdate(req._id, 'rejected')}
                          className="px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800 transition-colors"
                        >
                          Revoke
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── SUBJECTS TAB ──────────────────────── */}
        {activeTab === 'subjects' && (
          <div className="space-y-6">
            {/* Create Form */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
              <h2 className="text-lg font-bold mb-4 text-slate-800 dark:text-white flex items-center gap-2">
                <Plus className="w-5 h-5 text-blue-600" /> Add New Subject
              </h2>
              <form onSubmit={handleCreateSubject} className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  placeholder="Subject name (e.g. Data Structures)"
                  value={newSubjectName}
                  onChange={e => setNewSubjectName(e.target.value)}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 text-sm"
                />
                <input
                  type="text"
                  placeholder="Code (e.g. CS301)"
                  value={newSubjectCode}
                  onChange={e => setNewSubjectCode(e.target.value)}
                  className="w-36 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 text-sm font-mono"
                />
                <button
                  type="submit"
                  disabled={creating}
                  className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold rounded-xl transition-colors disabled:opacity-60"
                >
                  {creating ? 'Adding...' : 'Add Subject'}
                </button>
              </form>
              {subjectError && (
                <p className="mt-3 text-sm text-red-600 bg-red-50 dark:bg-red-900/20 px-4 py-2 rounded-lg border border-red-100 dark:border-red-800">{subjectError}</p>
              )}
            </div>

            {/* Subjects List */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
              <h2 className="text-lg font-bold mb-4 text-slate-800 dark:text-white">Subject Catalog ({subjects.length})</h2>
              {subLoading ? (
                <div className="text-center py-12">
                  <div className="animate-spin w-7 h-7 border-4 border-blue-600 border-t-transparent rounded-full mx-auto mb-3" />
                  <p className="text-slate-500 text-sm">Loading subjects...</p>
                </div>
              ) : subjects.length === 0 ? (
                <p className="text-center py-10 text-slate-400 text-sm">No subjects in catalog yet. Add one above.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {subjects.map(sub => (
                    <div
                      key={sub._id}
                      className="flex items-center justify-between p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 group"
                    >
                      <div>
                        <div className="font-semibold text-slate-800 dark:text-slate-100 text-sm">{sub.name}</div>
                        <div className="text-xs font-mono text-slate-400 mt-0.5">{sub.code}</div>
                      </div>
                      <button
                        onClick={() => handleDeleteSubject(sub._id, sub.name)}
                        className="p-2 text-slate-300 hover:text-red-500 rounded-lg opacity-0 group-hover:opacity-100 transition-all"
                        title="Delete subject"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

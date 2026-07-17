import React, { useState, useEffect, useCallback } from 'react';
import { BookOpen, Clock, CheckCircle2, XCircle, Send, RefreshCw, Square, CheckSquare } from 'lucide-react';
import { API } from '../../api';
import { motion, AnimatePresence } from 'framer-motion';

const STATUS_META = {
  pending:  { label: 'Pending Approval', color: 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800', icon: <Clock className="w-3 h-3" /> },
  approved: { label: 'Approved',         color: 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800', icon: <CheckCircle2 className="w-3 h-3" /> },
  rejected: { label: 'Rejected',         color: 'bg-red-100 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800', icon: <XCircle className="w-3 h-3" /> },
};

/**
 * SubjectRequestPanel
 * Shows all available subjects in the catalog.
 * Faculty can multi-select and request access in bulk.
 * Calls onApprovedSubjectsChange(list) any time the approved list changes.
 * Calls onSelectSubject(subject) when "Manage" is clicked on an approved subject.
 */
export default function SubjectRequestPanel({ onApprovedSubjectsChange, onSelectSubject, activeSubjectId }) {
  const [allSubjects, setAllSubjects]   = useState([]);
  const [myRequests, setMyRequests]     = useState([]);
  const [loading, setLoading]           = useState(true);
  const [submitting, setSubmitting]     = useState(false);
  const [error, setError]               = useState('');
  const [successMsg, setSuccessMsg]     = useState('');
  const [selectedIds, setSelectedIds]   = useState(new Set());

  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const facultyId = user.id || user._id;

  const fetchData = useCallback(async () => {
    if (!facultyId) return;
    setLoading(true);
    setError('');
    try {
      const [subjRes, myRes] = await Promise.all([
        API.get('/faculty/available-subjects'),
        API.get(`/faculty/my-subjects?facultyId=${facultyId}`),
      ]);
      setAllSubjects(subjRes.data);
      setMyRequests(myRes.data || []);

      // Notify parent of approved subjects list
      const approved = (myRes.data || []).filter(r => r.status === 'approved');
      if (onApprovedSubjectsChange) onApprovedSubjectsChange(approved);
    } catch (err) {
      console.error("SubjectRequestPanel fetch error:", err);
      setError("Failed to load subjects. Please refresh.");
    } finally {
      setLoading(false);
    }
  }, [facultyId, onApprovedSubjectsChange]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const getRequestForSubject = (subjectId) => {
    return myRequests.find(r => (r.subjectId?._id || r.subjectId) === subjectId);
  };

  const toggleSelect = (subjectId) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(subjectId)) next.delete(subjectId);
      else next.add(subjectId);
      return next;
    });
  };

  // Only subjects that haven't been requested yet are selectable
  const getSelectableSubjects = () => {
    return allSubjects.filter(s => {
      const req = getRequestForSubject(s._id);
      return !req || req.status === 'rejected'; // no request OR rejected → can (re)request
    });
  };

  const handleBulkRequest = async () => {
    if (selectedIds.size === 0) return;
    setSubmitting(true);
    setError('');
    setSuccessMsg('');
    try {
      const res = await API.post('/faculty/request-subjects', {
        facultyId,
        subjectIds: Array.from(selectedIds),
      });
      setSuccessMsg(res.data.msg);
      setSelectedIds(new Set());
      await fetchData();
      // Clear success message after 4s
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setError(err.response?.data?.msg || "Failed to submit requests.");
    } finally {
      setSubmitting(false);
    }
  };

  const selectableSubjects = getSelectableSubjects();
  const approvedCount = myRequests.filter(r => r.status === 'approved').length;
  const pendingCount  = myRequests.filter(r => r.status === 'pending').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-blue-600" /> Subject Catalog
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            {approvedCount} approved · {pendingCount} pending
          </p>
        </div>
        <button
          onClick={fetchData}
          className="p-2.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-xl transition-all"
          title="Refresh"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Messages */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="p-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm rounded-xl border border-red-100 dark:border-red-800"
          >
            {error}
          </motion.div>
        )}
        {successMsg && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="p-3 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 text-sm rounded-xl border border-emerald-100 dark:border-emerald-800 flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4" /> {successMsg}
          </motion.div>
        )}
      </AnimatePresence>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1,2,3,4,5,6].map(i => (
            <div key={i} className="h-36 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      ) : allSubjects.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-slate-900 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700">
          <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-slate-600 dark:text-slate-400">No subjects available</h3>
          <p className="text-slate-400 text-sm mt-1">Ask your admin to add subjects to the catalog.</p>
        </div>
      ) : (
        <>
          {/* Bulk action bar */}
          {selectedIds.size > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center justify-between p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-2xl"
            >
              <span className="text-sm font-semibold text-blue-700 dark:text-blue-300">
                {selectedIds.size} subject{selectedIds.size > 1 ? 's' : ''} selected
              </span>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleBulkRequest}
                disabled={submitting}
                className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold rounded-xl transition-colors disabled:opacity-60 shadow-lg shadow-blue-500/20"
              >
                {submitting ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                {submitting ? 'Submitting...' : 'Request Access'}
              </motion.button>
            </motion.div>
          )}

          {/* Subject Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {allSubjects.map(subject => {
              const request = getRequestForSubject(subject._id);
              const status = request?.status;
              const meta = status ? STATUS_META[status] : null;
              const isApproved = status === 'approved';
              const isRejected = status === 'rejected';
              const isActive = activeSubjectId === subject._id;
              const isSelectable = !request || isRejected;
              const isSelected = selectedIds.has(subject._id);

              return (
                <motion.div
                  key={subject._id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`group relative p-5 rounded-2xl border transition-all cursor-pointer ${
                    isActive
                      ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-900/20 ring-2 ring-blue-500/20 shadow-lg'
                      : isApproved
                      ? 'border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 hover:border-emerald-400 hover:shadow-md'
                      : isSelected
                      ? 'border-blue-400 dark:border-blue-600 bg-blue-50/50 dark:bg-blue-900/10 ring-2 ring-blue-400/20'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-sm'
                  }`}
                  onClick={() => {
                    if (isApproved && onSelectSubject) {
                      onSelectSubject(request);
                    } else if (isSelectable) {
                      toggleSelect(subject._id);
                    }
                  }}
                >
                  {/* Selection checkbox for unrequested subjects */}
                  {isSelectable && (
                    <div className="absolute top-4 right-4">
                      {isSelected ? (
                        <CheckSquare className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                      ) : (
                        <Square className="w-5 h-5 text-slate-300 dark:text-slate-600 group-hover:text-slate-400" />
                      )}
                    </div>
                  )}

                  {/* Subject Info */}
                  <div className="mb-3">
                    <div className="font-bold text-slate-800 dark:text-slate-100 text-sm pr-6">
                      {subject.name}
                    </div>
                    <div className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider mt-1">
                      {subject.code}
                    </div>
                  </div>

                  {/* Status / Action */}
                  <div className="mt-auto">
                    {isApproved ? (
                      <div className="flex items-center justify-between">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border flex items-center gap-1 ${meta.color}`}>
                          {meta.icon} {meta.label}
                        </span>
                        <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                          Click to manage →
                        </span>
                      </div>
                    ) : status === 'pending' ? (
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border flex items-center gap-1 ${meta.color}`}>
                        {meta.icon} {meta.label}
                      </span>
                    ) : isRejected ? (
                      <p className="text-[10px] font-semibold text-red-400 dark:text-red-500 uppercase tracking-wider">
                        {isSelected ? '✓ Selected for re-request' : 'Rejected — click to re-request'}
                      </p>
                    ) : (
                      <p className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                        {isSelected ? '✓ Selected for request' : 'Click to select'}
                      </p>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

import React, { useState } from 'react';
import { Calendar, Clock, X, CheckCircle2, AlertTriangle } from 'lucide-react';

export default function ScheduleTestModal({ isOpen, onClose, onSchedule, testDetails }) {
    const [startDate, setStartDate]   = useState('');
    const [startTime, setStartTime]   = useState('');
    const [endDate, setEndDate]       = useState('');
    const [endTime, setEndTime]       = useState('');
    const [duration, setDuration]     = useState(20);
    const [buffer, setBuffer]         = useState(15);
    const [validationError, setValidationError] = useState('');
    const [confirming, setConfirming] = useState(false);

    if (!isOpen) return null;

    const handleReview = (e) => {
        e.preventDefault();
        setValidationError('');

        if (!startDate || !startTime || !endDate || !endTime) {
            setValidationError('All date and time fields are required.');
            return;
        }

        const startDT = new Date(`${startDate}T${startTime}`);
        const endDT   = new Date(`${endDate}T${endTime}`);

        if (startDT >= endDT) {
            setValidationError('Start time must be before end time.');
            return;
        }

        const windowMins = (endDT - startDT) / 60000;
        if (duration > windowMins) {
            setValidationError(`Test duration (${duration}m) exceeds the test window (${Math.round(windowMins)}m). Shorten duration or extend the window.`);
            return;
        }

        setConfirming(true);
    };

    const handleConfirm = () => {
        const startDT = new Date(`${startDate}T${startTime}`);
        const endDT   = new Date(`${endDate}T${endTime}`);
        onSchedule({
            start: startDT,
            end: endDT,
            durationMinutes: parseInt(duration),
            bufferMinutes: parseInt(buffer),
        });
        setConfirming(false);
    };

    const startDT = startDate && startTime ? new Date(`${startDate}T${startTime}`) : null;
    const endDT   = endDate && endTime ? new Date(`${endDate}T${endTime}`) : null;
    const windowMins = startDT && endDT ? Math.round((endDT - startDT) / 60000) : null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800">
                {/* Header */}
                <div className="flex justify-between items-center p-6 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
                    <h3 className="text-xl font-bold dark:text-white flex items-center gap-2">
                        <Calendar className="w-5 h-5 text-blue-500" />
                        Schedule Test
                    </h3>
                    <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-white bg-white dark:bg-slate-800 rounded-full shadow-sm transition-colors">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {!confirming ? (
                    <form onSubmit={handleReview} className="p-6 space-y-5">
                        {/* Context */}
                        <div className="p-4 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 rounded-xl text-sm flex gap-3">
                            <Clock className="w-5 h-5 flex-shrink-0 mt-0.5" />
                            <p>Scheduling a <strong>{testDetails?.type || 'MCQ'}</strong> test for <strong>{testDetails?.chapter || 'this module'}</strong>. Students can attempt within the test window.</p>
                        </div>

                        {validationError && (
                            <div className="p-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-xl text-sm flex gap-2 items-center border border-red-100 dark:border-red-800">
                                <AlertTriangle className="w-4 h-4 flex-shrink-0" /> {validationError}
                            </div>
                        )}

                        {/* Start */}
                        <div>
                            <label className="block text-sm font-semibold mb-2 text-slate-700 dark:text-slate-300">Test Opens (Start)</label>
                            <div className="grid grid-cols-2 gap-3">
                                <input type="date" required value={startDate} onChange={e => setStartDate(e.target.value)}
                                    className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500/50 outline-none text-sm" />
                                <input type="time" required value={startTime} onChange={e => setStartTime(e.target.value)}
                                    className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500/50 outline-none text-sm" />
                            </div>
                        </div>

                        {/* End */}
                        <div>
                            <label className="block text-sm font-semibold mb-2 text-slate-700 dark:text-slate-300">Test Closes (End)</label>
                            <div className="grid grid-cols-2 gap-3">
                                <input type="date" required value={endDate} onChange={e => setEndDate(e.target.value)}
                                    className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500/50 outline-none text-sm" />
                                <input type="time" required value={endTime} onChange={e => setEndTime(e.target.value)}
                                    className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500/50 outline-none text-sm" />
                            </div>
                        </div>

                        {/* Duration + Buffer */}
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-semibold mb-2 text-slate-700 dark:text-slate-300">
                                    Duration <span className="font-normal text-slate-400">(mins)</span>
                                </label>
                                <input type="number" required min="5" max="180" value={duration} onChange={e => setDuration(e.target.value)}
                                    className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500/50 outline-none" />
                                <p className="text-xs text-slate-400 mt-1">Default: 20 mins</p>
                            </div>
                            <div>
                                <label className="block text-sm font-semibold mb-2 text-slate-700 dark:text-slate-300">
                                    Grace Buffer <span className="font-normal text-slate-400">(mins)</span>
                                </label>
                                <input type="number" required min="0" max="60" value={buffer} onChange={e => setBuffer(e.target.value)}
                                    className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500/50 outline-none" />
                                <p className="text-xs text-slate-400 mt-1">Late join grace period</p>
                            </div>
                        </div>

                        {/* Window summary */}
                        {windowMins !== null && windowMins > 0 && (
                            <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-xs text-slate-500 flex items-center gap-2">
                                <Clock className="w-3.5 h-3.5" />
                                Test window: <strong className="text-slate-700 dark:text-slate-300">{windowMins} mins</strong> · Student time: <strong className="text-slate-700 dark:text-slate-300">{duration} mins</strong>
                            </div>
                        )}

                        <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                            <button type="button" onClick={onClose} className="px-5 py-2.5 font-semibold text-slate-500 hover:text-slate-700 transition-colors">Cancel</button>
                            <button type="submit" className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-lg shadow-blue-500/20 transition-all">
                                Review & Confirm →
                            </button>
                        </div>
                    </form>
                ) : (
                    /* Confirmation screen */
                    <div className="p-6 space-y-5">
                        <div className="p-5 bg-emerald-50 dark:bg-emerald-900/20 rounded-2xl border border-emerald-100 dark:border-emerald-800 text-sm space-y-3">
                            <div className="flex items-center gap-2 font-bold text-emerald-700 dark:text-emerald-400 text-base mb-3">
                                <CheckCircle2 className="w-5 h-5" /> Confirm Test Schedule
                            </div>
                            {[
                                ['Test Type', testDetails?.type || 'MCQ'],
                                ['Chapter / Module', testDetails?.chapter || '–'],
                                ['Opens At', `${startDate} ${startTime}`],
                                ['Closes At', `${endDate} ${endTime}`],
                                ['Student Duration', `${duration} minutes`],
                                ['Grace Buffer', `${buffer} minutes`],
                            ].map(([label, value]) => (
                                <div key={label} className="flex justify-between">
                                    <span className="text-slate-500">{label}</span>
                                    <span className="font-semibold text-slate-800 dark:text-slate-200">{value}</span>
                                </div>
                            ))}
                        </div>
                        <p className="text-xs text-slate-500">Once scheduled, students will be able to attempt this test within the configured window.</p>
                        <div className="flex justify-end gap-3 pt-2">
                            <button onClick={() => setConfirming(false)} className="px-5 py-2.5 font-semibold text-slate-500 hover:text-slate-700 transition-colors">← Back</button>
                            <button onClick={handleConfirm} className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold shadow-lg shadow-emerald-500/20 transition-all">
                                ✓ Confirm & Schedule
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

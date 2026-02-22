import React from 'react';
import { Users, Eye } from 'lucide-react';

export default function StudentList({ students, fetchError, onViewProgress }) {
    return (
        <div className="mb-10 p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <h2 className="text-xl font-bold flex items-center gap-2 mb-4">
                <Users className="w-5 h-5 text-green-600" />
                Enrolled Students ({students.length})
            </h2>

            {fetchError && (
                <div className="mb-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-600 dark:text-red-400 text-sm">
                    {fetchError}
                </div>
            )}

            {students.length > 0 ? (
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b border-slate-200 dark:border-slate-700">
                                <th className="text-left py-3 px-4 font-semibold text-slate-700 dark:text-slate-300">Student Name</th>
                                <th className="text-left py-3 px-4 font-semibold text-slate-700 dark:text-slate-300">Email</th>
                                <th className="text-left py-3 px-4 font-semibold text-slate-700 dark:text-slate-300">Progress</th>
                                <th className="text-left py-3 px-4 font-semibold text-slate-700 dark:text-slate-300">Status</th>
                                <th className="text-right py-3 px-4 font-semibold text-slate-700 dark:text-slate-300">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {students.map((student, index) => (
                                <tr key={student.id || index} className="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                                    <td className="py-3 px-4 font-medium text-slate-800 dark:text-slate-200">
                                        {student.name || student.fullName || 'N/A'}
                                    </td>
                                    <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                                        {student.email || 'N/A'}
                                    </td>
                                    <td className="py-3 px-4">
                                        <div className="w-full max-w-[100px]">
                                            <div className="flex items-center justify-between mb-1">
                                                <span className="text-[10px] text-slate-500">{student.progress}%</span>
                                            </div>
                                            <div className="w-full bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
                                                <div
                                                    className="h-full bg-blue-500 rounded-full"
                                                    style={{ width: `${student.progress}%` }}
                                                ></div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="py-3 px-4">
                                        <span className="text-xs font-bold text-blue-600 dark:text-blue-400">
                                            {student.lastScore || 'No Attempts'}
                                        </span>
                                    </td>
                                    <td className="py-3 px-4">
                                        <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${student.progress > 50
                                            ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                                            : 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400'
                                            }`}>
                                            {student.progress}% Done
                                        </span>
                                    </td>
                                    <td className="py-3 px-4 text-right">
                                        <button
                                            onClick={() => onViewProgress(student)}
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-lg text-xs font-bold hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-colors"
                                        >
                                            <Eye className="w-3.5 h-3.5" />
                                            View Progress
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                <div className="text-center py-8 text-slate-500 dark:text-slate-400">
                    <Users className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p>No students enrolled yet</p>
                </div>
            )}
        </div>
    );
}

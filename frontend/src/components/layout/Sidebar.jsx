import React, { useState, useEffect } from 'react';
import { 
    Layers, ChevronDown, Cpu, BarChart2, GitBranch, 
    Trophy, Layout, Lock, Bookmark
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

export default function Sidebar({ isOpen, onClose, graphScore, hideProgress = false, onSelect, dynamicModules = [], activeSubject = null }) {
  const [isCurriculumOpen, setIsCurriculumOpen] = useState(true);
  const location = useLocation();

  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const isFaculty = user.role === 'faculty';
  const shouldHideProgress = hideProgress || isFaculty;

  const handleSelect = (e, chapterId, chapterTitle) => {
    if (onSelect) {
      e.preventDefault();
      onSelect({ chapterId, chapterTitle });
    }
  };

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={onClose}
        />
      )}

      <aside className={`fixed top-16 left-0 h-[calc(100vh-4rem)] w-64 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-r border-slate-200/60 dark:border-slate-700/30 z-40 transition-transform duration-300 md:translate-x-0 ${isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}>
        <div className="p-6 h-full overflow-y-auto flex flex-col scrollbar-hide">
          
          {/* Active Subject Badge */}
          <div className="mb-8">
             <div className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2 px-1">
                Active Context
             </div>
             {activeSubject ? (
               <div className="p-4 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/10 dark:to-indigo-900/10 border border-blue-100 dark:border-blue-800/30 shadow-sm">
                  <div className="flex items-center gap-2 mb-1">
                    <Bookmark className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <span className="text-xs font-black text-slate-800 dark:text-white uppercase truncate">{activeSubject.name}</span>
                  </div>
                  <div className="text-[10px] font-bold text-slate-400 dark:text-slate-500">{activeSubject.code}</div>
               </div>
             ) : (
               <div className="p-4 rounded-2xl border-2 border-dashed border-slate-100 dark:border-slate-800 flex flex-col items-center justify-center py-6 text-center">
                  <Lock className="w-5 h-5 text-slate-300 mb-2" />
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">No Subject Active</span>
               </div>
             )}
          </div>

          <div className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-4 px-1">
            Course Modules
          </div>

          <nav className="space-y-4 flex-1">
            {activeSubject && dynamicModules.length > 0 ? (
                <div className="group">
                    <button
                        onClick={() => setIsCurriculumOpen(!isCurriculumOpen)}
                        className="w-full flex items-center justify-between px-4 py-3 bg-blue-600 dark:bg-blue-600 text-white rounded-xl font-bold transition-all shadow-lg shadow-blue-500/20"
                    >
                        <div className="flex items-center gap-3">
                        <Layers className="w-5 h-5" />
                        <span className="text-sm">Curriculum</span>
                        </div>
                        <ChevronDown className={`w-4 h-4 transition-transform ${isCurriculumOpen ? 'rotate-180' : ''}`} />
                    </button>

                    {isCurriculumOpen && (
                        <div className="mt-3 space-y-1 ml-2 border-l-2 border-slate-100 dark:border-slate-800 pl-4 transition-all overflow-hidden animate-in fade-in slide-in-from-left-2 duration-300">
                        {dynamicModules.map((item, i) => (
                            <Link
                                key={i}
                                to={`/expand?module=${item.id}&subjectId=${activeSubject._id}`}
                                onClick={(e) => handleSelect(e, item.id, item.title)}
                                className={`block px-4 py-2.5 text-xs font-bold rounded-xl transition-all ${
                                    location.search.includes(item.id)
                                        ? 'text-blue-600 bg-blue-50/80 dark:bg-blue-900/20 border-r-2 border-blue-600'
                                        : 'text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                                }`}
                            >
                                <span className="opacity-30 mr-2 text-[10px]">{String(i + 1).padStart(2, '0')}</span> {item.title}
                            </Link>
                        ))}
                        </div>
                    )}
                </div>
            ) : isFaculty ? (
               <div className="px-4 py-8 text-center bg-slate-50/50 dark:bg-slate-800/30 rounded-2xl border border-slate-200/50 dark:border-slate-800/50 border-dashed">
                  <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 mb-3 text-slate-400">
                     <Lock className="w-4 h-4" />
                  </div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-relaxed">
                    Select a subject to unlock curriculum modules
                  </p>
               </div>
            ) : (
                /* Student Fallback or Static DS if student and no active (Legacy) */
                <div className="group">
                    <div className="text-xs text-slate-400 px-4">Standard Data Structures</div>
                </div>
            )}

            {/* Global Links */}
            <div className="pt-4 space-y-2">
                {!shouldHideProgress && (
                    <>
                    <Link
                        to="/prerequisites"
                        className={`w-full flex items-center gap-3 px-4 py-3 text-xs font-bold rounded-xl transition-all ${location.pathname === '/prerequisites'
                        ? 'text-blue-600 bg-blue-50 dark:bg-blue-900/20'
                        : 'text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                        }`}
                    >
                        <GitBranch className="w-4 h-4" />
                        <span>Prerequisites Roadmap</span>
                    </Link>

                    <Link
                        to="/my-tests"
                        className={`w-full flex items-center gap-3 px-4 py-3 text-xs font-bold rounded-xl transition-all ${location.pathname === '/my-tests'
                        ? 'text-blue-600 bg-blue-50 dark:bg-blue-900/20'
                        : 'text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                        }`}
                    >
                        <Trophy className="w-4 h-4" />
                        <span>Performance Dashboard</span>
                    </Link>

                    <Link
                        to="/analytics"
                        className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all ${location.pathname === '/analytics'
                            ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20'
                            : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                            }`}
                    >
                        <BarChart2 className="w-4 h-4" />
                        <span>Progress Analytics</span>
                    </Link>
                    </>
                )}
            </div>
          </nav>

          {!shouldHideProgress && (
            <div className="mt-auto pt-6">
              <div className="bg-gradient-to-br from-indigo-600 to-blue-700 rounded-2xl p-6 text-white shadow-xl shadow-blue-500/20">
                <div className="text-[10px] font-black opacity-60 mb-1 uppercase tracking-widest text-indigo-100">Graph Mastery</div>

                <div className="text-3xl font-black">
                  {graphScore !== undefined && graphScore !== null ? `${graphScore}%` : '--'}
                </div>

                <div className="w-full bg-white/20 h-2 rounded-full mt-4 overflow-hidden">
                  <div
                    className="bg-white h-full rounded-full transition-all duration-700 ease-out"
                    style={{ width: `${Number(graphScore) || 0}%` }}
                  ></div>
                </div>
              </div>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}

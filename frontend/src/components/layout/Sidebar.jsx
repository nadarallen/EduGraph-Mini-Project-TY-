import React, { useState } from 'react';
import { Layers, ChevronDown, Cpu, BarChart2, GitBranch, Trophy, Layout } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

export default function Sidebar({ isOpen, onClose, graphScore, hideProgress = false, onSelect }) {
  const [isDsOpen, setIsDsOpen] = useState(true);
  const location = useLocation();

  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const isFaculty = user.role === 'faculty';
  const shouldHideProgress = hideProgress || isFaculty;

  const handleSelect = (e, subject, chapterId, chapterTitle) => {
    if (onSelect) {
      e.preventDefault();
      onSelect({ subject, chapterId, chapterTitle });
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
        <div className="p-6 h-full overflow-y-auto flex flex-col">
          <div className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-4">
            Curriculum
          </div>

          <nav className="space-y-2 flex-1">
            <div className="group">
              <button
                onClick={(e) => {
                  setIsDsOpen(!isDsOpen);
                  if (onSelect) onSelect({ subject: 'Data Structures', chapterId: null, chapterTitle: null });
                }}
                className="w-full flex items-center justify-between px-4 py-3 bg-blue-50/80 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 rounded-xl font-medium transition-all hover:bg-blue-100 dark:hover:bg-blue-900/40"
              >
                <div className="flex items-center gap-3">
                  <Layers className="w-5 h-5" />
                  <span>Data Structures</span>
                </div>
                <ChevronDown className={`w-4 h-4 transition-transform ${isDsOpen ? 'rotate-180' : ''}`} />
              </button>

              {isDsOpen && (
                <div className="mt-2 space-y-1 ml-4 border-l-2 border-slate-200 dark:border-slate-700 pl-4">
                  {[
                    { title: "1. Introduction", id: "ds-intro", chapterName: "Intro to DS" },
                    { title: "2. Stacks & Queues", id: "ds-stacks", chapterName: "Stacks & Queues" },
                    { title: "3. Linked List", id: "ds-linked", chapterName: "Linked Lists" },
                    { title: "4. Trees", id: "ds-trees", chapterName: "Trees" },
                    { title: "5. Graphs", id: "ds-graphs", chapterName: "Graphs" },
                    { title: "6. Searching", id: "ds-search", chapterName: "Searching" }
                  ].map((item, i) => (
                    <Link
                      key={i}
                      to={`/expand?module=${item.id}`}
                      onClick={(e) => handleSelect(e, 'Data Structures', item.id, item.chapterName)}
                      className={`block px-4 py-2 text-sm rounded-lg transition-colors ${location.search.includes(item.id)
                        ? 'text-blue-600 bg-blue-50 dark:bg-blue-900/20 font-bold'
                        : 'text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                        }`}
                    >
                      {item.title}
                    </Link>
                  ))}

                  {/* Nested Student Features */}
                  {!shouldHideProgress && (
                    <>
                      <div className="h-px bg-slate-100 dark:bg-slate-800 my-2 mx-4" />

                      <Link
                        to="/prerequisites"
                        className={`block px-4 py-2 text-sm rounded-lg transition-colors flex items-center gap-2 ${location.pathname === '/prerequisites'
                          ? 'text-blue-600 bg-blue-50 dark:bg-blue-900/20 font-bold'
                          : 'text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400'
                          }`}
                      >
                        <GitBranch className="w-3.5 h-3.5" />
                        <span>Prerequisites Roadmap</span>
                      </Link>

                      <Link
                        to="/my-tests"
                        className={`block px-4 py-2 text-sm rounded-lg transition-colors flex items-center gap-2 ${location.pathname === '/my-tests'
                          ? 'text-blue-600 bg-blue-50 dark:bg-blue-900/20 font-bold'
                          : 'text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400'
                          }`}
                      >
                        <Trophy className="w-3.5 h-3.5" />
                        <span>My Performance Dashboard</span>
                      </Link>
                    </>
                  )}
                </div>
              )}
            </div>

            <Link to="#" className="w-full flex items-center gap-3 px-4 py-3 text-slate-600 dark:text-slate-400 rounded-xl font-medium hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
              <Cpu className="w-5 h-5" />
              <span>Algorithms (DSGT)</span>
            </Link>

            {!shouldHideProgress && (
              <Link
                to="/analytics"
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all ${location.pathname === '/analytics'
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
              >
                <BarChart2 className="w-5 h-5" />
                <span>Progress Graph</span>
              </Link>
            )}
          </nav>

          {!shouldHideProgress && (
            <div className="mt-auto pt-6">
              <div className="bg-gradient-to-r from-blue-500 to-indigo-600 rounded-xl p-4 text-white shadow-lg shadow-blue-500/20">
                <div className="text-xs opacity-80 mb-1">Current Graph Score</div>

                <div className="text-2xl font-bold">
                  {graphScore !== undefined && graphScore !== null ? `${graphScore}%` : '--'}
                </div>

                <div className="w-full bg-white/20 h-1.5 rounded-full mt-2 overflow-hidden">
                  <div
                    className="bg-white h-full rounded-full transition-all duration-500"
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

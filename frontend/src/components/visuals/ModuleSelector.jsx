import React, { useEffect, useRef } from 'react';
import { X, CheckCircle2, Circle, AlertCircle } from 'lucide-react';

export default function ModuleSelector({
  isOpen,
  onClose,
  modules,
  completedModuleIds,
  onSelectModule,
  theme,
  loading,
  error
}) {
  const firstModuleRef = useRef(null);
  const modalRef = useRef(null);

  // Auto-focus first module when modal opens
  useEffect(() => {
    if (isOpen && firstModuleRef.current) {
      firstModuleRef.current.focus();
    }
  }, [isOpen]);

  // Handle keyboard navigation
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const focusableElements = modalRef.current?.querySelectorAll('[data-module-button]');
        const currentIndex = Array.from(focusableElements).indexOf(document.activeElement);
        
        if (e.key === 'ArrowDown' && currentIndex < focusableElements.length - 1) {
          focusableElements[currentIndex + 1].focus();
        } else if (e.key === 'ArrowUp' && currentIndex > 0) {
          focusableElements[currentIndex - 1].focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div 
      className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in"
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby="module-selector-title"
    >
      <div 
        ref={modalRef}
        className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-2xl max-h-[80vh] overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col"
      >
        {/* Header */}
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50">
          <h2 
            id="module-selector-title"
            className="text-2xl font-bold text-slate-800 dark:text-white"
          >
            Select a Module to Focus On
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition-colors"
            aria-label="Close module selector"
          >
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        {/* Module List */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="text-center py-12">
              <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-slate-600 dark:text-slate-400">Loading modules...</p>
            </div>
          ) : error ? (
            <div className="text-center py-12 text-slate-400">
              <AlertCircle className="w-12 h-12 mx-auto mb-4 text-red-500 opacity-50" />
              <p className="text-lg font-medium text-red-600 dark:text-red-400">Error loading modules</p>
              <p className="text-sm mt-2">{error}</p>
            </div>
          ) : modules.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <Circle className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p className="text-lg font-medium">No modules available</p>
              <p className="text-sm mt-2">Please check back later or contact your instructor.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {modules.map((module, index) => {
                const isCompleted = completedModuleIds.includes(module.id);
                
                return (
                  <button
                    key={module.id}
                    ref={index === 0 ? firstModuleRef : null}
                    data-module-button
                    onClick={() => onSelectModule(module.id)}
                    className="w-full p-4 rounded-xl border-2 transition-all text-left hover:scale-[1.02] hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900"
                    style={{
                      borderColor: isCompleted ? '#22c55e' : module.color,
                      backgroundColor: theme === 'dark' 
                        ? `${module.color}10` 
                        : `${module.color}08`
                    }}
                    aria-label={`Select ${module.title}${isCompleted ? ' (completed)' : ''}`}
                  >
                    <div className="flex items-start gap-4">
                      {/* Color Indicator */}
                      <div 
                        className="w-12 h-12 rounded-lg flex items-center justify-center flex-shrink-0 shadow-md"
                        style={{ backgroundColor: isCompleted ? '#22c55e' : module.color }}
                      >
                        {isCompleted ? (
                          <CheckCircle2 className="w-6 h-6 text-white" />
                        ) : (
                          <span className="text-white font-bold text-lg">
                            {module.title.match(/\d+/)?.[0] || index + 1}
                          </span>
                        )}
                      </div>

                      {/* Module Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="text-lg font-bold text-slate-800 dark:text-white">
                            {module.title}
                          </h3>
                          {isCompleted && (
                            <span className="px-2 py-0.5 text-xs font-bold bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-full">
                              COMPLETED
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2">
                          {module.longDescription}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
          <button
            onClick={onClose}
            className="w-full py-3 border-2 border-slate-300 dark:border-slate-700 rounded-xl font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

import React, { useState } from 'react';

interface OverwritePromptModalProps {
  conflictingFilename: string;
  onResolve: (action: 'overwrite' | 'skip' | 'rename', newName?: string) => void;
}

export const OverwritePromptModal: React.FC<OverwritePromptModalProps> = ({
  conflictingFilename,
  onResolve,
}) => {
  const dotIdx = conflictingFilename.lastIndexOf('.');
  const base = dotIdx > 0 ? conflictingFilename.slice(0, dotIdx) : conflictingFilename;
  const ext = dotIdx > 0 ? conflictingFilename.slice(dotIdx) : '';
  const [newBase, setNewBase] = useState(`${base}_1`);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/70 p-4">
      <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Filename Conflict
          </h3>
        </div>

        <div className="p-5 space-y-4 text-xs text-slate-700 dark:text-slate-300">
          <p>
            An output file named{' '}
            <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
              {conflictingFilename}
            </span>{' '}
            already exists. Choose how to proceed:
          </p>

          <div>
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Suggest a new name
            </label>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={newBase}
                onChange={(e) => setNewBase(e.target.value)}
                className="flex-1 px-2.5 py-1.5 text-xs font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <span className="font-mono text-slate-500 dark:text-slate-400">{ext}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
          <button
            type="button"
            onClick={() => onResolve('skip')}
            className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Skip
          </button>
          <button
            type="button"
            onClick={() => onResolve('overwrite')}
            className="px-3 py-1.5 text-xs font-medium rounded-lg border border-amber-500 text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40"
          >
            Overwrite
          </button>
          <button
            type="button"
            disabled={!newBase.trim()}
            onClick={() => onResolve('rename', `${newBase.trim()}${ext}`)}
            className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40"
          >
            Save as New Name
          </button>
        </div>
      </div>
    </div>
  );
};

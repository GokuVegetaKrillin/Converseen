import React from 'react';
import { X } from 'lucide-react';

interface AboutModalProps {
  onClose: () => void;
}

export const AboutModal: React.FC<AboutModalProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
      <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            About Converseen
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-sm text-slate-700 dark:text-slate-300">
          <div className="flex items-center gap-4">
            <img
              src="/converseen.png"
              alt="Converseen"
              className="w-14 h-14 rounded-lg object-contain shrink-0"
            />
            <div>
              <h4 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Converseen 0.15.2.9
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                The batch image converter and resizer
              </p>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            Original desktop application created by Francesco Mondello (2009 – 2026) and licensed
            under the GNU General Public License v3.0 (GPL-3.0). Adapted for the web runtime using
            React, Express, Sharp (libvips), and PDF.js.
          </p>

          <dl className="grid grid-cols-2 gap-2 text-xs border-t border-slate-200 dark:border-slate-800 pt-3">
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Image Engine</dt>
              <dd className="font-mono text-slate-900 dark:text-slate-100">Sharp / libvips</dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">PDF Extraction</dt>
              <dd className="font-mono text-slate-900 dark:text-slate-100">PDF.js</dd>
            </div>
          </dl>
        </div>

        <div className="flex items-center justify-end px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

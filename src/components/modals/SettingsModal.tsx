import React, { useState } from 'react';
import { X } from 'lucide-react';
import type { OverwriteMode, ThemePreference } from '../../../shared/types';

interface SettingsModalProps {
  theme: ThemePreference;
  overwriteMode: OverwriteMode;
  onSave: (theme: ThemePreference, overwriteMode: OverwriteMode) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  theme: initialTheme,
  overwriteMode: initialOverwrite,
  onSave,
  onClose,
}) => {
  const [theme, setTheme] = useState<ThemePreference>(initialTheme);
  const [overwrite, setOverwrite] = useState<OverwriteMode>(initialOverwrite);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
      <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Settings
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

        <div className="p-5 space-y-5">
          <section className="space-y-2">
            <label className="block text-sm font-semibold text-slate-900 dark:text-slate-100">
              Appearance Theme
            </label>
            <select
              value={theme}
              onChange={(e) => setTheme(e.target.value as ThemePreference)}
              className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="system">System default</option>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </section>

          <hr className="border-slate-200 dark:border-slate-800" />

          <section className="space-y-2">
            <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Overwriting Settings
            </h4>
            <div className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="settingsOverwrite"
                  checked={overwrite === 'ask'}
                  onChange={() => setOverwrite('ask')}
                  className="text-blue-600 focus:ring-blue-500"
                />
                Ask first
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="settingsOverwrite"
                  checked={overwrite === 'skip'}
                  onChange={() => setOverwrite('skip')}
                  className="text-blue-600 focus:ring-blue-500"
                />
                Skip existing files
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="settingsOverwrite"
                  checked={overwrite === 'overwrite'}
                  onChange={() => setOverwrite('overwrite')}
                  className="text-blue-600 focus:ring-blue-500"
                />
                Overwrite all existing images
              </label>
            </div>
          </section>
        </div>

        <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onSave(theme, overwrite)}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700"
          >
            Ok
          </button>
        </div>
      </div>
    </div>
  );
};

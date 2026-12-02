import React, { useState } from 'react';
import { X } from 'lucide-react';
import {
  RESAMPLING_FILTER_OPTIONS,
  type ImageQualitySettings,
  type ResamplingFilter,
} from '../../../shared/types';

interface ImageSettingsModalProps {
  initialSettings: ImageQualitySettings;
  onSave: (settings: ImageQualitySettings) => void;
  onClose: () => void;
}

export const ImageSettingsModal: React.FC<ImageSettingsModalProps> = ({
  initialSettings,
  onSave,
  onClose,
}) => {
  const [settings, setSettings] = useState<ImageQualitySettings>(initialSettings);
  const [section, setSection] = useState<'jpeg' | 'png' | 'webp'>('jpeg');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
      <div className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Image Settings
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

        <div className="p-5 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Format Tabs */}
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            {(
              [
                { id: 'jpeg', label: 'JPEG' },
                { id: 'png', label: 'PNG / MNG' },
                { id: 'webp', label: 'WebP' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSection(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  section === tab.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {section === 'jpeg' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  JPEG compression quality (1 – 100)
                </label>
                <span className="text-sm font-mono tabular-nums font-semibold text-blue-600 dark:text-blue-400">
                  {settings.jpegQuality}
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={100}
                value={settings.jpegQuality}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, jpegQuality: Number(e.target.value) }))
                }
                className="w-full accent-blue-600"
              />
              <p className="text-xs text-slate-500 dark:text-slate-400">
                1 produces maximum compression and smallest file size; 100 preserves highest image fidelity.
              </p>
            </div>
          )}

          {section === 'png' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  PNG zlib compression level (0 – 9)
                </label>
                <span className="text-sm font-mono tabular-nums font-semibold text-blue-600 dark:text-blue-400">
                  {settings.pngQuality}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={9}
                value={settings.pngQuality}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, pngQuality: Number(e.target.value) }))
                }
                className="w-full accent-blue-600"
              />
              <p className="text-xs text-slate-500 dark:text-slate-400">
                PNG uses lossless compression; higher levels reduce file size without reducing visual quality.
              </p>
            </div>
          )}

          {section === 'webp' && (
            <div className="space-y-4">
              <label className="flex items-center gap-2 text-sm text-slate-800 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.webpLossless}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, webpLossless: e.target.checked }))
                  }
                  className="rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-500"
                />
                Enable Lossless Compression
              </label>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    Compression Method (0 – 6)
                  </span>
                  <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {settings.webpMethod}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={6}
                  value={settings.webpMethod}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, webpMethod: Number(e.target.value) }))
                  }
                  className="w-full accent-blue-600"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    Quality (0 – 100%)
                  </span>
                  <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {settings.webpQuality}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={settings.webpQuality}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, webpQuality: Number(e.target.value) }))
                  }
                  className="w-full accent-blue-600"
                />
              </div>

              <label className="flex items-center gap-2 text-sm text-slate-800 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.webpDithering}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, webpDithering: e.target.checked }))
                  }
                  className="rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-500"
                />
                Enable Dithering
              </label>
            </div>
          )}

          <hr className="border-slate-200 dark:border-slate-800" />

          {/* Interpolation Filter */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-900 dark:text-slate-100">
              Interpolation Filter
            </label>
            <select
              value={settings.resamplingFilter}
              onChange={(e) =>
                setSettings((s) => ({
                  ...s,
                  resamplingFilter: e.target.value as ResamplingFilter,
                }))
              }
              className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {RESAMPLING_FILTER_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-800 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.removeMetadata}
              onChange={(e) =>
                setSettings((s) => ({ ...s, removeMetadata: e.target.checked }))
              }
              className="rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-500"
            />
            Remove image&apos;s metadata (EXIF / ICC / XMP)
          </label>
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
            onClick={() => onSave(settings)}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700"
          >
            Save Settings
          </button>
        </div>
      </div>
    </div>
  );
};

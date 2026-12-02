import React from 'react';
import { SlidersHorizontal, FolderOutput } from 'lucide-react';
import {
  OUTPUT_FORMAT_OPTIONS,
  type OutputFormat,
  type OverwriteMode,
  type RenameMode,
} from '../../shared/types';
import { computeOutputFilename, type ClientImageItem } from '../utils/formatters';

interface OutputControlsProps {
  outputFormat: OutputFormat;
  onOutputFormatChange: (fmt: OutputFormat) => void;
  onOpenImageSettings: () => void;
  replaceTransparency: boolean;
  onReplaceTransparencyChange: (val: boolean) => void;
  backgroundColor: string;
  onBackgroundColorChange: (color: string) => void;
  outputDirectoryLabel: string;
  sameAsImageDir: boolean;
  onSameAsImageDirChange: (val: boolean) => void;
  onPickOutputDirectory: () => void;
  onClearOutputDirectory: () => void;
  renameEnabled: boolean;
  onRenameEnabledChange: (val: boolean) => void;
  renameMode: RenameMode;
  onRenameModeChange: (mode: RenameMode) => void;
  renamePattern: string;
  onRenamePatternChange: (pattern: string) => void;
  progressiveStart: number;
  onProgressiveStartChange: (val: number) => void;
  overwriteMode: OverwriteMode;
  onOverwriteModeChange: (mode: OverwriteMode) => void;
  sampleItem: ClientImageItem | null;
}

export const OutputControls: React.FC<OutputControlsProps> = ({
  outputFormat,
  onOutputFormatChange,
  onOpenImageSettings,
  replaceTransparency,
  onReplaceTransparencyChange,
  backgroundColor,
  onBackgroundColorChange,
  outputDirectoryLabel,
  sameAsImageDir,
  onSameAsImageDirChange,
  onPickOutputDirectory,
  onClearOutputDirectory,
  renameEnabled,
  onRenameEnabledChange,
  renameMode,
  onRenameModeChange,
  renamePattern,
  onRenamePatternChange,
  progressiveStart,
  onProgressiveStartChange,
  overwriteMode,
  onOverwriteModeChange,
  sampleItem,
}) => {
  const samplePreviewName = computeOutputFilename(
    sampleItem?.fileName || 'photo.png',
    outputFormat,
    renameEnabled,
    renameMode,
    renamePattern,
    progressiveStart
  );

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
      {/* Conversion Formats */}
      <section className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-3">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Conversion Formats
        </h2>

        <div className="flex flex-col sm:flex-row gap-2">
          <div className="flex-1">
            <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
              Convert to
            </label>
            <select
              value={outputFormat}
              onChange={(e) => onOutputFormatChange(e.target.value as OutputFormat)}
              className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {OUTPUT_FORMAT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:self-end">
            <button
              type="button"
              onClick={onOpenImageSettings}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Image settings
            </button>
          </div>
        </div>

        <hr className="border-slate-100 dark:border-slate-800" />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={replaceTransparency}
              onChange={(e) => onReplaceTransparencyChange(e.target.checked)}
              className="rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-500"
            />
            Replace transparent background
          </label>

          <div
            className={`flex items-center gap-2 transition-opacity ${
              replaceTransparency ? 'opacity-100' : 'opacity-50 pointer-events-none'
            }`}
          >
            <input
              type="color"
              value={backgroundColor}
              onChange={(e) => onBackgroundColorChange(e.target.value)}
              aria-label="Choose background color"
              className="w-8 h-7 rounded border border-slate-300 dark:border-slate-700 cursor-pointer bg-transparent p-0.5"
            />
            <span className="text-xs font-mono text-slate-600 dark:text-slate-400 uppercase">
              {backgroundColor}
            </span>
          </div>
        </div>
      </section>

      {/* Output Options */}
      <section className="xl:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Output Options
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono truncate max-w-[260px]">
            Preview: {samplePreviewName}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Save destination */}
          <div className="space-y-2.5">
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Destination
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  readOnly
                  disabled={sameAsImageDir}
                  value={
                    sameAsImageDir
                      ? "Image's directory (preserve source paths)"
                      : outputDirectoryLabel
                  }
                  className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 truncate disabled:opacity-60"
                />
                <button
                  type="button"
                  disabled={sameAsImageDir}
                  onClick={onPickOutputDirectory}
                  title="Choose destination directory"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap disabled:opacity-50 disabled:pointer-events-none"
                >
                  <FolderOutput className="w-3.5 h-3.5" />
                  Choose directory
                </button>
                {!sameAsImageDir &&
                  outputDirectoryLabel !== 'Browser Download / ZIP Archive' && (
                    <button
                      type="button"
                      onClick={onClearOutputDirectory}
                      className="px-2 py-1.5 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                    >
                      Reset
                    </button>
                  )}
              </div>
              <label className="mt-2 flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={sameAsImageDir}
                  onChange={(e) => onSameAsImageDirChange(e.target.checked)}
                  className="rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-500"
                />
                Image&apos;s directory
              </label>
            </div>

            {/* Overwrite settings */}
            <div>
              <span className="block text-xs text-slate-600 dark:text-slate-400 mb-1.5">
                File Overwrite Settings
              </span>
              <div className="flex flex-wrap gap-3 text-xs text-slate-700 dark:text-slate-300">
                {(
                  [
                    { value: 'ask', label: 'Always Ask' },
                    { value: 'skip', label: 'Skip Existing' },
                    { value: 'overwrite', label: 'Overwrite' },
                  ] as const
                ).map((opt) => (
                  <label key={opt.value} className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="overwriteMode"
                      checked={overwriteMode === opt.value}
                      onChange={() => onOverwriteModeChange(opt.value)}
                      className="text-blue-600 focus:ring-blue-500"
                    />
                    {opt.label}
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Rename settings */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={renameEnabled}
                onChange={(e) => onRenameEnabledChange(e.target.checked)}
                className="rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-500"
              />
              Rename output files
            </label>

            <div
              className={`space-y-2 transition-opacity ${
                renameEnabled ? 'opacity-100' : 'opacity-50 pointer-events-none'
              }`}
            >
              <div className="flex items-center gap-4 text-xs text-slate-700 dark:text-slate-300">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="renameMode"
                    checked={renameMode === 'prefix_suffix'}
                    onChange={() => onRenameModeChange('prefix_suffix')}
                    className="text-blue-600 focus:ring-blue-500"
                  />
                  Prefix/Suffix
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="renameMode"
                    checked={renameMode === 'progressive'}
                    onChange={() => onRenameModeChange('progressive')}
                    className="text-blue-600 focus:ring-blue-500"
                  />
                  Progressive Number
                </label>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={renamePattern}
                  onChange={(e) => onRenamePatternChange(e.target.value)}
                  placeholder="#_copy"
                  title="Use # as placeholder for filename or progressive number"
                  className="flex-1 min-w-0 px-2.5 py-1.5 text-xs font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                {renameMode === 'progressive' && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-xs text-slate-500 dark:text-slate-400">Start:</span>
                    <input
                      type="number"
                      min={0}
                      max={99999}
                      value={progressiveStart}
                      onChange={(e) =>
                        onProgressiveStartChange(Math.max(0, Number(e.target.value)))
                      }
                      className="w-16 px-2 py-1.5 text-xs font-mono tabular-nums rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

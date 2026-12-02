import React from 'react';
import { X, Archive, Download, OctagonX, CheckCircle2, AlertCircle } from 'lucide-react';
import { formatFileSize, type ClientImageItem } from '../../utils/formatters';

interface ConversionStatusModalProps {
  isRunning: boolean;
  processedCount: number;
  totalCount: number;
  currentFileName: string;
  logs: Array<{ id: string; level: 'info' | 'warn' | 'error'; message: string }>;
  convertedItems: ClientImageItem[];
  onAbort: () => void;
  onDownloadZip: () => void;
  onClose: () => void;
}

export const ConversionStatusModal: React.FC<ConversionStatusModalProps> = ({
  isRunning,
  processedCount,
  totalCount,
  currentFileName,
  logs,
  convertedItems,
  onAbort,
  onDownloadZip,
  onClose,
}) => {
  const percent = totalCount > 0 ? Math.round((processedCount / totalCount) * 100) : 0;

  const totalOrigBytes = convertedItems.reduce((sum, i) => sum + i.sizeBytes, 0);
  const totalOutBytes = convertedItems.reduce(
    (sum, i) => sum + (i.convertedSizeBytes || 0),
    0
  );
  const deltaPct =
    totalOrigBytes > 0
      ? Math.round(((totalOutBytes - totalOrigBytes) / totalOrigBytes) * 100)
      : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
      <div className="w-full max-w-2xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden flex flex-col max-h-[85vh]">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {isRunning ? 'Converting Images…' : 'Conversion Complete'}
          </h3>
          {!isRunning && (
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-md text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              aria-label="Close modal"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          {/* Progress bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-700 dark:text-slate-300 truncate max-w-[380px]">
                {isRunning ? `Processing: ${currentFileName}` : 'All queued tasks finished'}
              </span>
              <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                {processedCount} / {totalCount} ({percent}%)
              </span>
            </div>
            <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-600 transition-all duration-200"
                style={{ width: `${percent}%` }}
              />
            </div>
          </div>

          {/* Summary figures */}
          {!isRunning && convertedItems.length > 0 && (
            <div className="grid grid-cols-3 gap-3 p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-xs">
              <div>
                <div className="text-slate-500 dark:text-slate-400">Converted</div>
                <div className="mt-0.5 text-sm font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                  {convertedItems.length} files
                </div>
              </div>
              <div>
                <div className="text-slate-500 dark:text-slate-400">Output Size</div>
                <div className="mt-0.5 text-sm font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                  {formatFileSize(totalOutBytes)}
                </div>
              </div>
              <div>
                <div className="text-slate-500 dark:text-slate-400">Size Delta</div>
                <div
                  className={`mt-0.5 text-sm font-mono tabular-nums font-semibold ${
                    deltaPct <= 0
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {deltaPct > 0 ? `+${deltaPct}%` : `${deltaPct}%`}
                </div>
              </div>
            </div>
          )}

          {/* Converted Output List */}
          {convertedItems.length > 0 && (
            <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
              <div className="px-3 py-2 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300">
                Converted Files
              </div>
              <ul className="divide-y divide-slate-100 dark:divide-slate-800 max-h-44 overflow-y-auto text-xs">
                {convertedItems.map((item) => (
                  <li
                    key={item.id}
                    className="px-3 py-2 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
                        {item.convertedFilename}
                      </span>
                      <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                        {item.convertedWidth}×{item.convertedHeight}
                      </span>
                    </div>
                    {item.convertedBlobUrl && item.convertedFilename && (
                      <a
                        href={item.convertedBlobUrl}
                        download={item.convertedFilename}
                        className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline shrink-0"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span className="font-mono tabular-nums">
                          {formatFileSize(item.convertedSizeBytes || 0)}
                        </span>
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Warnings / Errors */}
          {logs.length > 0 && (
            <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
              <div className="px-3 py-2 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300">
                Messages ({logs.length})
              </div>
              <ul className="divide-y divide-slate-100 dark:divide-slate-800 max-h-32 overflow-y-auto text-xs">
                {logs.map((entry) => (
                  <li key={entry.id} className="px-3 py-2 flex items-center gap-2">
                    <AlertCircle
                      className={`w-3.5 h-3.5 shrink-0 ${
                        entry.level === 'error' ? 'text-red-600' : 'text-amber-600'
                      }`}
                    />
                    <span className="text-slate-700 dark:text-slate-300">{entry.message}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
          {isRunning ? (
            <button
              type="button"
              onClick={onAbort}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700"
            >
              <OctagonX className="w-4 h-4" />
              Abort
            </button>
          ) : (
            <div className="flex items-center gap-2">
              {convertedItems.length > 0 && (
                <button
                  type="button"
                  onClick={onDownloadZip}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700"
                >
                  <Archive className="w-4 h-4" />
                  Download All (.zip)
                </button>
              )}
            </div>
          )}

          {!isRunning && (
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Close
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

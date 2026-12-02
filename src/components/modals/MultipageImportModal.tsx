import React, { useState, useRef } from 'react';
import { X, FileUp, Loader2, CheckSquare, Square } from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import type { ExtractedIcoFrame } from '../../../shared/types';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

interface ExtractedPage {
  id: string;
  label: string;
  width: number;
  height: number;
  dataUrl: string;
  checked: boolean;
  fileName: string;
}

interface MultipageImportModalProps {
  onImportFiles: (files: File[], sourceLabel: string) => void;
  onClose: () => void;
}

export const MultipageImportModal: React.FC<MultipageImportModalProps> = ({
  onImportFiles,
  onClose,
}) => {
  const [pages, setPages] = useState<ExtractedPage[]>([]);
  const [sourceName, setSourceName] = useState<string>('');
  const [dpi, setDpi] = useState<number>(150);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelected = async (file: File) => {
    setError(null);
    setLoading(true);
    setPages([]);
    setSourceName(file.name);

    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    const base = file.name.replace(/\.[^.]+$/, '');

    try {
      if (ext === 'pdf') {
        const buffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
        const scale = dpi / 72;
        const extracted: ExtractedPage[] = [];

        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
          const page = await pdf.getPage(pageNum);
          const viewport = page.getViewport({ scale });
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(viewport.width);
          canvas.height = Math.round(viewport.height);
          const ctx = canvas.getContext('2d');
          if (!ctx) continue;

          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          await page.render({ canvasContext: ctx, viewport }).promise;
          const dataUrl = canvas.toDataURL('image/png');
          extracted.push({
            id: `pdf-${pageNum}`,
            label: `Page ${pageNum}`,
            width: canvas.width,
            height: canvas.height,
            dataUrl,
            checked: true,
            fileName: `${base}_page_${String(pageNum).padStart(3, '0')}.png`,
          });
        }
        setPages(extracted);
      } else if (ext === 'ico' || ext === 'icon') {
        const formData = new FormData();
        formData.append('file', file);
        const res = await fetch('/api/ico/extract', { method: 'POST', body: formData });
        const payload = await res.json();
        if (!res.ok) {
          throw new Error(payload.error || 'Failed to read ICO file');
        }
        const frames: ExtractedIcoFrame[] = payload.frames || [];
        setPages(
          frames.map((frame) => ({
            id: `ico-${frame.index}`,
            label: `Icon #${frame.index + 1} (${frame.bitDepth}-bit)`,
            width: frame.width,
            height: frame.height,
            dataUrl: frame.pngDataUrl,
            checked: true,
            fileName: `${base}_${frame.width}x${frame.height}.png`,
          }))
        );
      } else {
        throw new Error('Please choose a .pdf or .ico/.icon file.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to parse multipage file.');
    } finally {
      setLoading(false);
    }
  };

  const handleImportChecked = async () => {
    const selected = pages.filter((p) => p.checked);
    if (selected.length === 0) return;

    const files = await Promise.all(
      selected.map(async (page) => {
        const res = await fetch(page.dataUrl);
        const blob = await res.blob();
        return new File([blob], page.fileName, { type: 'image/png' });
      })
    );
    onImportFiles(files, sourceName || 'Multipage import');
    onClose();
  };

  const toggleAll = (checked: boolean) => {
    setPages((prev) => prev.map((p) => ({ ...p, checked })));
  };

  const checkedCount = pages.filter((p) => p.checked).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
      <div className="w-full max-w-3xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden flex flex-col max-h-[85vh]">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Import PDF or Windows Icon (ICO)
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

        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.ico,.icon,application/pdf,image/x-icon"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileSelected(file);
                }}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700"
              >
                <FileUp className="w-4 h-4" />
                Choose PDF or ICO File
              </button>
              {sourceName && (
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300 truncate max-w-[220px]">
                  {sourceName}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs">
              <label className="text-slate-600 dark:text-slate-400">PDF Render DPI:</label>
              <select
                value={dpi}
                onChange={(e) => setDpi(Number(e.target.value))}
                className="px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono"
              >
                <option value={72}>72 dpi</option>
                <option value={150}>150 dpi</option>
                <option value={300}>300 dpi</option>
              </select>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-3 text-slate-600 dark:text-slate-400">
              <Loader2 className="w-7 h-7 animate-spin text-blue-600" />
              <span className="text-sm">Analyzing pages and rendering previews...</span>
            </div>
          ) : pages.length > 0 ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-400">
                  Found {pages.length} {pages.length === 1 ? 'item' : 'items'} ({checkedCount} selected)
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => toggleAll(true)}
                    className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    <CheckSquare className="w-3.5 h-3.5" />
                    Check All
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleAll(false)}
                    className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-400 hover:underline"
                  >
                    <Square className="w-3.5 h-3.5" />
                    Uncheck All
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {pages.map((page) => (
                  <label
                    key={page.id}
                    className={`cursor-pointer rounded-lg border p-2.5 flex flex-col gap-2 transition-colors ${
                      page.checked
                        ? 'border-blue-600 bg-blue-50/40 dark:bg-blue-950/30'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="h-28 rounded checkerboard-bg border border-slate-200 dark:border-slate-800 flex items-center justify-center overflow-hidden p-1">
                      <img
                        src={page.dataUrl}
                        alt={page.label}
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                    <div className="flex items-start gap-2 text-xs">
                      <input
                        type="checkbox"
                        checked={page.checked}
                        onChange={(e) =>
                          setPages((prev) =>
                            prev.map((p) =>
                              p.id === page.id ? { ...p, checked: e.target.checked } : p
                            )
                          )
                        }
                        className="mt-0.5 rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-500"
                      />
                      <div className="min-w-0">
                        <div className="font-medium text-slate-900 dark:text-slate-100 truncate">
                          {page.label}
                        </div>
                        <div className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          {page.width}×{page.height} px
                        </div>
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          ) : (
            <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400 border border-dashed border-slate-300 dark:border-slate-700 rounded-lg">
              Select a multi-page PDF document or Windows ICO file to extract individual pages or icon sizes into the conversion queue.
            </div>
          )}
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
            disabled={checkedCount === 0 || loading}
            onClick={handleImportChecked}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40"
          >
            Import {checkedCount > 0 ? `${checkedCount} Selected` : ''}
          </button>
        </div>
      </div>
    </div>
  );
};

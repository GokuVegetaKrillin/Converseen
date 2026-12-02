import React from 'react';
import {
  CheckCircle2,
  AlertCircle,
  SkipForward,
  Clock,
  Loader2,
  Download,
  Upload,
  FolderOpen,
  FileText,
} from 'lucide-react';
import { formatFileSize, type ClientImageItem } from '../utils/formatters';

interface ImageQueueTableProps {
  items: ClientImageItem[];
  filteredItems: ClientImageItem[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onToggleCheck: (id: string) => void;
  onToggleCheckAll: () => void;
  onDropFiles: (files: FileList | File[]) => void;
  onOpenAddFiles: () => void;
  onOpenImportFolder: () => void;
  onOpenMultipageImport: () => void;
  searchQuery: string;
}

export const ImageQueueTable: React.FC<ImageQueueTableProps> = ({
  items,
  filteredItems,
  selectedId,
  onSelect,
  onToggleCheck,
  onToggleCheckAll,
  onDropFiles,
  onOpenAddFiles,
  onOpenImportFolder,
  onOpenMultipageImport,
  searchQuery,
}) => {
  const [isDragging, setIsDragging] = React.useState(false);

  const allChecked = items.length > 0 && items.every((item) => item.checked);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const readEntryFiles = async (
    entry: FileSystemEntry,
    parentPath = ''
  ): Promise<File[]> => {
    if (entry.isFile) {
      return new Promise((resolve) => {
        (entry as FileSystemFileEntry).file(
          (file) => {
            if (parentPath && !(file as File & { webkitRelativePath?: string }).webkitRelativePath) {
              Object.defineProperty(file, 'webkitRelativePath', {
                value: `${parentPath}/${file.name}`,
                configurable: true,
              });
            }
            resolve([file]);
          },
          () => resolve([])
        );
      });
    }
    if (entry.isDirectory) {
      const dirReader = (entry as FileSystemDirectoryEntry).createReader();
      const entries: FileSystemEntry[] = await new Promise((resolve) => {
        const all: FileSystemEntry[] = [];
        const readBatch = () => {
          dirReader.readEntries(
            (batch) => {
              if (batch.length === 0) {
                resolve(all);
              } else {
                all.push(...batch);
                readBatch();
              }
            },
            () => resolve(all)
          );
        };
        readBatch();
      });
      const nested = await Promise.all(
        entries.map((child) =>
          readEntryFiles(child, parentPath ? `${parentPath}/${entry.name}` : entry.name)
        )
      );
      return nested.flat();
    }
    return [];
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    // Attempt to read file:// URIs (supported on some Linux/Nautilus drag-and-drop targets)
    const uriText =
      e.dataTransfer.getData('text/uri-list') ||
      e.dataTransfer.getData('text/plain') ||
      '';
    const uriDirsByName = new Map<string, string[]>();
    if (uriText.includes('file://')) {
      const lines = uriText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l.startsWith('file://'));
      for (const uri of lines) {
        try {
          const decoded = decodeURIComponent(uri.replace(/^file:\/\//, ''));
          const lastSlash = decoded.lastIndexOf('/');
          if (lastSlash > 0) {
            const dir = decoded.slice(0, lastSlash);
            const name = decoded.slice(lastSlash + 1);
            const existing = uriDirsByName.get(name) || [];
            existing.push(dir);
            uriDirsByName.set(name, existing);
          }
        } catch {
          // ignore malformed URI
        }
      }
    }

    const itemsList = e.dataTransfer.items;
    if (itemsList && itemsList.length > 0) {
      const entries = Array.from(itemsList)
        .map((item) => item.webkitGetAsEntry?.())
        .filter((entry): entry is FileSystemEntry => Boolean(entry));

      if (entries.length > 0 && entries.some((entry) => entry.isDirectory)) {
        const collected = (await Promise.all(entries.map((entry) => readEntryFiles(entry)))).flat();
        if (collected.length > 0) {
          onDropFiles(collected);
          return;
        }
      }
    }

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const files = Array.from(e.dataTransfer.files);
      for (const file of files) {
        const matches = uriDirsByName.get(file.name);
        if (matches && matches.length > 0) {
          const dirPath = matches.shift()!;
          Object.defineProperty(file, '_droppedDirPath', {
            value: dirPath,
            configurable: true,
          });
        }
      }
      onDropFiles(files);
    }
  };

  const renderStatus = (item: ClientImageItem) => {
    switch (item.status) {
      case 'converted':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            Converted
          </span>
        );
      case 'skipped':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400 whitespace-nowrap">
            <SkipForward className="w-3.5 h-3.5 shrink-0" />
            Skipped
          </span>
        );
      case 'error':
        return (
          <span
            title={item.statusMessage}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 dark:text-red-400 whitespace-nowrap"
          >
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            Error
          </span>
        );
      case 'processing':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 dark:text-blue-400 whitespace-nowrap">
            <Loader2 className="w-3.5 h-3.5 shrink-0 animate-spin" />
            Converting
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
            <Clock className="w-3.5 h-3.5 shrink-0" />
            Ready
          </span>
        );
    }
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`flex-1 min-h-[220px] flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden transition-colors relative ${
        isDragging ? 'ring-2 ring-blue-500 border-blue-500 bg-blue-50/40 dark:bg-blue-950/20' : ''
      }`}
    >
      {items.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
          <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 mb-4">
            <Upload className="w-6 h-6" />
          </div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Drop images here to begin batch processing
          </h3>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-md">
            Supports PNG, JPEG, WebP, AVIF, TIFF, GIF, BMP, SVG, plus multi-page PDF and ICO extraction.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={onOpenAddFiles}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
            >
              <Upload className="w-4 h-4" />
              Add Images
            </button>
            <button
              type="button"
              onClick={onOpenImportFolder}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <FolderOpen className="w-4 h-4" />
              Import Folder
            </button>
            <button
              type="button"
              onClick={onOpenMultipageImport}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <FileText className="w-4 h-4" />
              Import PDF / ICO
            </button>
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-auto">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 z-10 bg-slate-50 dark:bg-slate-800/90 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <tr>
                <th className="w-10 px-3 py-2.5">
                  <input
                    type="checkbox"
                    checked={allChecked}
                    onChange={onToggleCheckAll}
                    aria-label="Toggle all items"
                    className="rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-500"
                  />
                </th>
                <th className="px-3 py-2.5 whitespace-nowrap">Status</th>
                <th className="px-3 py-2.5 whitespace-nowrap">File name</th>
                <th className="px-3 py-2.5 whitespace-nowrap">Image type</th>
                <th className="px-3 py-2.5 whitespace-nowrap text-right">Image size</th>
                <th className="px-3 py-2.5 whitespace-nowrap text-right">Resolution</th>
                <th className="px-3 py-2.5 whitespace-nowrap text-right">File size</th>
                <th className="px-3 py-2.5 whitespace-nowrap">Location</th>
                <th className="px-3 py-2.5 whitespace-nowrap text-right">Output</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-slate-500 dark:text-slate-400">
                    No queued images match “{searchQuery}”.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => {
                  const isSelected = item.id === selectedId;
                  return (
                    <tr
                      key={item.id}
                      onClick={() => onSelect(item.id)}
                      className={`h-10 cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-blue-50/80 dark:bg-blue-950/40'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <td
                        className="px-3 py-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={item.checked}
                          onChange={() => onToggleCheck(item.id)}
                          aria-label={`Select ${item.fileName}`}
                          className="rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-500"
                        />
                      </td>
                      <td className="px-3 py-2">{renderStatus(item)}</td>
                      <td className="px-3 py-2 font-medium text-slate-900 dark:text-slate-100 max-w-[220px] truncate">
                        {item.fileName}
                      </td>
                      <td className="px-3 py-2 font-mono text-slate-600 dark:text-slate-400 uppercase">
                        {item.ext || item.format}
                      </td>
                      <td className="px-3 py-2 font-mono tabular-nums text-right text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {item.width > 0 ? `${item.width}×${item.height} px` : '—'}
                      </td>
                      <td className="px-3 py-2 font-mono tabular-nums text-right text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {item.densityX > 0 ? `${item.densityX}×${item.densityY} dpi` : 'n/a'}
                      </td>
                      <td className="px-3 py-2 font-mono tabular-nums text-right text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {formatFileSize(item.sizeBytes)}
                      </td>
                      <td
                        title={item.sourcePath}
                        className="px-3 py-2 text-slate-500 dark:text-slate-400 max-w-[240px] truncate font-mono"
                      >
                        {item.sourcePath}
                      </td>
                      <td
                        className="px-3 py-2 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {item.convertedBlobUrl && item.convertedFilename ? (
                          <a
                            href={item.convertedBlobUrl}
                            download={item.convertedFilename}
                            className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline font-medium"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span className="font-mono tabular-nums">
                              {item.convertedSizeBytes
                                ? formatFileSize(item.convertedSizeBytes)
                                : 'Save'}
                            </span>
                          </a>
                        ) : (
                          <span className="text-slate-400 dark:text-slate-600">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

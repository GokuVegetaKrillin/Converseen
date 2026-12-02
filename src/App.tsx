import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import JSZip from 'jszip';
import {
  Plus,
  FolderOpen,
  FileText,
  Trash2,
  XCircle,
  CheckSquare,
  Square,
  ArrowLeftRight,
  Search,
  Play,
  ChevronDown,
  AlertTriangle,
  LogOut,
} from 'lucide-react';
import {
  DEFAULT_QUALITY_SETTINGS,
  type ConversionOptions,
  type FlipOrientation,
  type ImageQualitySettings,
  type OutputFormat,
  type OverwriteMode,
  type RenameMode,
  type RotationAngle,
  type ThemePreference,
} from '../shared/types';
import {
  SUPPORTED_INPUT_EXTENSIONS,
  computeOutputFilename,
  generateId,
  inspectImageFile,
  splitFileName,
  type ClientImageItem,
} from './utils/formatters';
import { ActionsPanel } from './components/ActionsPanel';
import { ImageQueueTable } from './components/ImageQueueTable';
import { OutputControls } from './components/OutputControls';
import { ImageSettingsModal } from './components/modals/ImageSettingsModal';
import { MultipageImportModal } from './components/modals/MultipageImportModal';
import { ConversionStatusModal } from './components/modals/ConversionStatusModal';
import { SettingsModal } from './components/modals/SettingsModal';
import { AboutModal } from './components/modals/AboutModal';
import { OverwritePromptModal } from './components/modals/OverwritePromptModal';

interface DirectoryHandleLike {
  name: string;
  getFileHandle(name: string, options?: { create?: boolean }): Promise<{
    createWritable(): Promise<{
      write(data: Blob): Promise<void>;
      close(): Promise<void>;
    }>;
  }>;
}

const STORAGE_KEY = 'converseen_web_settings_v1';

interface PersistedSettings {
  theme: ThemePreference;
  overwriteMode: OverwriteMode;
  outputFormat: OutputFormat;
  quality: ImageQualitySettings;
  backgroundColor: string;
  replaceTransparency: boolean;
  sameAsImageDir: boolean;
  showPreview: boolean;
  scaleEnabled: boolean;
  scaleWidth: number;
  scaleHeight: number;
  scaleUnit: '%' | 'px';
  linkAspect: boolean;
  maintainAspectRatio: boolean;
  resolutionEnabled: boolean;
  densityX: number;
  densityY: number;
  rotation: RotationAngle;
  flip: FlipOrientation;
  renameEnabled: boolean;
  renameMode: RenameMode;
  renamePattern: string;
  progressiveStart: number;
}

const DEFAULT_PERSISTED_SETTINGS: PersistedSettings = {
  theme: 'system',
  overwriteMode: 'ask',
  outputFormat: 'keep',
  quality: DEFAULT_QUALITY_SETTINGS,
  backgroundColor: '#ffffff',
  replaceTransparency: false,
  sameAsImageDir: false,
  showPreview: true,
  scaleEnabled: false,
  scaleWidth: 100,
  scaleHeight: 100,
  scaleUnit: '%',
  linkAspect: true,
  maintainAspectRatio: true,
  resolutionEnabled: false,
  densityX: 150,
  densityY: 150,
  rotation: 0,
  flip: 'none',
  renameEnabled: false,
  renameMode: 'prefix_suffix',
  renamePattern: '#_copy',
  progressiveStart: 1,
};

function loadPersistedSettings(): PersistedSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      return {
        theme: p.theme === 'light' || p.theme === 'dark' || p.theme === 'system' ? p.theme : 'system',
        overwriteMode:
          p.overwriteMode === 'ask' || p.overwriteMode === 'skip' || p.overwriteMode === 'overwrite'
            ? p.overwriteMode
            : 'ask',
        outputFormat: typeof p.outputFormat === 'string' ? p.outputFormat : 'keep',
        quality: { ...DEFAULT_QUALITY_SETTINGS, ...(p.quality || {}) },
        backgroundColor: typeof p.backgroundColor === 'string' ? p.backgroundColor : '#ffffff',
        replaceTransparency: Boolean(p.replaceTransparency),
        sameAsImageDir: Boolean(p.sameAsImageDir),
        showPreview: p.showPreview !== undefined ? Boolean(p.showPreview) : true,
        scaleEnabled: Boolean(p.scaleEnabled),
        scaleWidth: typeof p.scaleWidth === 'number' && Number.isFinite(p.scaleWidth) ? p.scaleWidth : 100,
        scaleHeight: typeof p.scaleHeight === 'number' && Number.isFinite(p.scaleHeight) ? p.scaleHeight : 100,
        scaleUnit: p.scaleUnit === 'px' ? 'px' : '%',
        linkAspect: p.linkAspect !== undefined ? Boolean(p.linkAspect) : true,
        maintainAspectRatio:
          p.maintainAspectRatio !== undefined ? Boolean(p.maintainAspectRatio) : true,
        resolutionEnabled: Boolean(p.resolutionEnabled),
        densityX: typeof p.densityX === 'number' && Number.isFinite(p.densityX) ? p.densityX : 150,
        densityY: typeof p.densityY === 'number' && Number.isFinite(p.densityY) ? p.densityY : 150,
        rotation: p.rotation === 90 || p.rotation === -90 || p.rotation === 180 ? p.rotation : 0,
        flip: p.flip === 'horizontal' || p.flip === 'vertical' ? p.flip : 'none',
        renameEnabled: Boolean(p.renameEnabled),
        renameMode: p.renameMode === 'progressive' ? 'progressive' : 'prefix_suffix',
        renamePattern: typeof p.renamePattern === 'string' ? p.renamePattern : '#_copy',
        progressiveStart:
          typeof p.progressiveStart === 'number' && Number.isFinite(p.progressiveStart)
            ? p.progressiveStart
            : 1,
      };
    }
  } catch {
    // ignore corrupted localStorage
  }
  return DEFAULT_PERSISTED_SETTINGS;
}

export function App() {
  const initial = useMemo(() => loadPersistedSettings(), []);

  // Theme & App Settings
  const [theme, setTheme] = useState<ThemePreference>(initial.theme);
  const [overwriteMode, setOverwriteMode] = useState<OverwriteMode>(initial.overwriteMode);

  // Queue state
  const [items, setItems] = useState<ClientImageItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingCount, setLoadingCount] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);

  // Left Actions Panel state
  const [showPreview, setShowPreview] = useState(initial.showPreview);
  const [scaleEnabled, setScaleEnabled] = useState(initial.scaleEnabled);
  const [scaleWidth, setScaleWidth] = useState(initial.scaleWidth);
  const [scaleHeight, setScaleHeight] = useState(initial.scaleHeight);
  const [scaleUnit, setScaleUnit] = useState<'%' | 'px'>(initial.scaleUnit);
  const [linkAspect, setLinkAspect] = useState(initial.linkAspect);
  const [maintainAspectRatio, setMaintainAspectRatio] = useState(initial.maintainAspectRatio);
  const [resolutionEnabled, setResolutionEnabled] = useState(initial.resolutionEnabled);
  const [densityX, setDensityX] = useState(initial.densityX);
  const [densityY, setDensityY] = useState(initial.densityY);
  const [rotation, setRotation] = useState<RotationAngle>(initial.rotation);
  const [flip, setFlip] = useState<FlipOrientation>(initial.flip);

  // Output & Format state
  const [outputFormat, setOutputFormat] = useState<OutputFormat>(initial.outputFormat);
  const [qualitySettings, setQualitySettings] = useState<ImageQualitySettings>(initial.quality);
  const [replaceTransparency, setReplaceTransparency] = useState(initial.replaceTransparency);
  const [backgroundColor, setBackgroundColor] = useState(initial.backgroundColor);
  const [renameEnabled, setRenameEnabled] = useState(initial.renameEnabled);
  const [renameMode, setRenameMode] = useState<RenameMode>(initial.renameMode);
  const [renamePattern, setRenamePattern] = useState(initial.renamePattern);
  const [progressiveStart, setProgressiveStart] = useState(initial.progressiveStart);

  // Optional local folder handle (File System Access API)
  const [dirHandle, setDirHandle] = useState<DirectoryHandleLike | null>(null);
  const [sameAsImageDir, setSameAsImageDir] = useState<boolean>(initial.sameAsImageDir);

  // Menus & Modals
  const [openMenu, setOpenMenu] = useState<'file' | 'edit' | null>(null);
  const [showQualityModal, setShowQualityModal] = useState(false);
  const [showMultipageModal, setShowMultipageModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showAboutModal, setShowAboutModal] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [exited, setExited] = useState(false);
  const [pendingFolderFiles, setPendingFolderFiles] = useState<File[] | null>(null);

  // Conversion execution state
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [isConverting, setIsConverting] = useState(false);
  const [processedCount, setProcessedCount] = useState(0);
  const [totalToConvert, setTotalToConvert] = useState(0);
  const [currentFileName, setCurrentFileName] = useState('');
  const [conversionLogs, setConversionLogs] = useState<
    Array<{ id: string; level: 'info' | 'warn' | 'error'; message: string }>
  >([]);
  const [overwriteConflict, setOverwriteConflict] = useState<{
    filename: string;
    resolve: (res: { action: 'overwrite' | 'skip' | 'rename'; newName?: string }) => void;
  } | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const abortedFlagRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const replaceFilesRef = useRef(false);
  const folderInputRef = useRef<HTMLInputElement>(null);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const shouldDark = theme === 'dark' || (theme === 'system' && prefersDark);
      root.classList.toggle('dark', shouldDark);
    };
    apply();
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme]);

  // Persist all user settings across sessions
  useEffect(() => {
    try {
      const payload: PersistedSettings = {
        theme,
        overwriteMode,
        outputFormat,
        quality: qualitySettings,
        backgroundColor,
        replaceTransparency,
        sameAsImageDir,
        showPreview,
        scaleEnabled,
        scaleWidth,
        scaleHeight,
        scaleUnit,
        linkAspect,
        maintainAspectRatio,
        resolutionEnabled,
        densityX,
        densityY,
        rotation,
        flip,
        renameEnabled,
        renameMode,
        renamePattern,
        progressiveStart,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore
    }
  }, [
    theme,
    overwriteMode,
    outputFormat,
    qualitySettings,
    backgroundColor,
    replaceTransparency,
    sameAsImageDir,
    showPreview,
    scaleEnabled,
    scaleWidth,
    scaleHeight,
    scaleUnit,
    linkAspect,
    maintainAspectRatio,
    resolutionEnabled,
    densityX,
    densityY,
    rotation,
    flip,
    renameEnabled,
    renameMode,
    renamePattern,
    progressiveStart,
  ]);

  // Close top menus on outside click
  useEffect(() => {
    if (!openMenu) return;
    const handler = () => setOpenMenu(null);
    window.addEventListener('click', handler);
    return () => window.removeEventListener('click', handler);
  }, [openMenu]);

  const selectedItem = useMemo(
    () => items.find((item) => item.id === selectedId) || null,
    [items, selectedId]
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.fileName.toLowerCase().includes(q) ||
        item.ext.toLowerCase().includes(q) ||
        item.sourcePath.toLowerCase().includes(q)
    );
  }, [items, searchQuery]);

  const addFilesToQueue = useCallback(
    async (incomingFiles: File[], sourceLabelOverride?: string, replace = false) => {
      const validFiles = incomingFiles.filter((file) => {
        const { ext } = splitFileName(file.name);
        return SUPPORTED_INPUT_EXTENSIONS.has(ext);
      });

      if (validFiles.length === 0) {
        setNotice('No supported image files found in selection.');
        return;
      }

      setNotice(null);
      setLoadingCount((c) => c + validFiles.length);

      let firstChunk = true;
      const CHUNK_SIZE = 6;

      try {
        for (let i = 0; i < validFiles.length; i += CHUNK_SIZE) {
          const batch = validFiles.slice(i, i + CHUNK_SIZE);
          const inspected = await Promise.all(
            batch.map(async (file) => {
              const info = await inspectImageFile(file);
              const { baseName, ext } = splitFileName(file.name);
              const extendedFile = file as File & {
                webkitRelativePath?: string;
                _droppedDirPath?: string;
                path?: string;
              };
              const relPath = extendedFile.webkitRelativePath;
              const nativePath = extendedFile.path?.replace(/\\/g, '/');
              let sourcePath = 'Uploaded';
              if (sourceLabelOverride) {
                sourcePath = sourceLabelOverride;
              } else if (extendedFile._droppedDirPath) {
                sourcePath = extendedFile._droppedDirPath;
              } else if (relPath && relPath.includes('/')) {
                sourcePath = relPath.slice(0, relPath.lastIndexOf('/'));
              } else if (nativePath && nativePath.includes('/')) {
                sourcePath = nativePath.slice(0, nativePath.lastIndexOf('/'));
              }

              const newItem: ClientImageItem = {
                id: `${file.name}-${file.size}-${generateId()}`,
                file,
                fileName: file.name,
                baseName,
                ext,
                format: info.format,
                sourcePath,
                sizeBytes: file.size,
                width: info.width,
                height: info.height,
                densityX: info.densityX,
                densityY: info.densityY,
                hasAlpha: info.hasAlpha,
                checked: true,
                status: 'pending',
                previewUrl: info.previewUrl,
              };
              return newItem;
            })
          );

          const shouldReplace = replace && firstChunk;
          firstChunk = false;

          setItems((prev) => {
            const base = shouldReplace ? [] : prev;
            const existingKeys = new Set(
              base.map((row) => `${row.sourcePath}/${row.fileName}:${row.sizeBytes}`)
            );
            const deduped = inspected.filter(
              (item) => !existingKeys.has(`${item.sourcePath}/${item.fileName}:${item.sizeBytes}`)
            );
            const next = [...base, ...deduped];
            if ((!selectedId || shouldReplace) && next.length > 0) {
              setSelectedId(next[0].id);
            }
            return next;
          });

          setLoadingCount((c) => Math.max(0, c - batch.length));
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to load some images.';
        setNotice(message);
        setLoadingCount((c) => Math.max(0, c - validFiles.length));
      }
    },
    [selectedId]
  );

  const handleFolderInput = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const allFiles = Array.from(fileList).filter((f) => {
      const { ext } = splitFileName(f.name);
      return SUPPORTED_INPUT_EXTENSIONS.has(ext);
    });

    if (allFiles.length === 0) {
      setNotice('No supported images found inside the selected folder.');
      return;
    }

    const hasSubfolders = allFiles.some((f) => {
      const rel = (f as File & { webkitRelativePath?: string }).webkitRelativePath || '';
      return rel.split('/').length > 2;
    });

    if (hasSubfolders) {
      setPendingFolderFiles(allFiles);
    } else {
      addFilesToQueue(allFiles);
    }
  };

  // Scale unit switching & aspect ratio linking
  const handleScaleUnitChange = (unit: '%' | 'px') => {
    setScaleUnit(unit);
    if (unit === 'px') {
      if (selectedItem && selectedItem.width > 0) {
        setScaleWidth(selectedItem.width);
        setScaleHeight(selectedItem.height);
      } else {
        setScaleWidth(1);
        setScaleHeight(1);
      }
    } else {
      setScaleWidth(100);
      setScaleHeight(100);
    }
  };

  const handleScaleWidthChange = (val: number) => {
    setScaleWidth(val);
    if (maintainAspectRatio) {
      if (scaleUnit === '%') {
        setScaleHeight(val);
      } else if (linkAspect && selectedItem && selectedItem.width > 0 && val > 0) {
        setScaleHeight(Math.max(1, Math.round((selectedItem.height * val) / selectedItem.width)));
      }
    }
  };

  const handleScaleHeightChange = (val: number) => {
    setScaleHeight(val);
    if (maintainAspectRatio) {
      if (scaleUnit === '%') {
        setScaleWidth(val);
      } else if (linkAspect && selectedItem && selectedItem.height > 0 && val > 0) {
        setScaleWidth(Math.max(1, Math.round((selectedItem.width * val) / selectedItem.height)));
      }
    }
  };

  const handleResetScale = () => {
    if (scaleUnit === 'px' && selectedItem && selectedItem.width > 0) {
      setScaleWidth(selectedItem.width);
      setScaleHeight(selectedItem.height);
    } else {
      setScaleWidth(100);
      setScaleHeight(100);
    }
  };

  // Queue selection operations
  const handleRemoveSelected = () => {
    if (!selectedId) return;
    setItems((prev) => {
      const next = prev.filter((i) => i.id !== selectedId);
      setSelectedId(next[0]?.id ?? null);
      return next;
    });
  };

  const handleRemoveAll = () => {
    items.forEach((item) => {
      if (item.previewUrl.startsWith('blob:')) URL.revokeObjectURL(item.previewUrl);
      if (item.convertedBlobUrl) URL.revokeObjectURL(item.convertedBlobUrl);
    });
    setItems([]);
    setSelectedId(null);
  };

  const handleCheckAll = (checked: boolean) => {
    setItems((prev) => prev.map((i) => ({ ...i, checked })));
  };

  const handleInvertChecks = () => {
    setItems((prev) => prev.map((i) => ({ ...i, checked: !i.checked })));
  };

  const handlePickOutputDirectory = async () => {
    if (typeof window === 'undefined' || !('showDirectoryPicker' in window)) {
      setNotice(
        'Direct folder selection is not supported in this browser. Converted files will be saved via browser download or ZIP archive.'
      );
      return;
    }
    try {
      const picker = (
        window as unknown as {
          showDirectoryPicker: (opts?: { mode?: 'read' | 'readwrite' }) => Promise<DirectoryHandleLike>;
        }
      ).showDirectoryPicker;
      const handle = await picker({ mode: 'readwrite' });
      setDirHandle(handle);
      setSameAsImageDir(false);
      setNotice(null);
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        setNotice(
          'Your browser or embedded preview blocked local folder access. Converted files will be available for individual download or ZIP archive.'
        );
      }
    }
  };

  const askOverwriteConflict = (filename: string) =>
    new Promise<{ action: 'overwrite' | 'skip' | 'rename'; newName?: string }>((resolve) => {
      setOverwriteConflict({ filename, resolve });
    });

  // Batch conversion pipeline
  const startConversion = async () => {
    setNotice(null);
    if (items.length === 0) {
      setNotice('Add at least one image before starting conversion.');
      return;
    }

    const targets = items.filter((i) => i.checked);
    if (targets.length === 0) {
      setNotice('Check at least one image in the queue to convert.');
      return;
    }

    setShowStatusModal(true);
    setIsConverting(true);
    setProcessedCount(0);
    setTotalToConvert(targets.length);
    setCurrentFileName('');
    setConversionLogs([]);
    abortedFlagRef.current = false;

    const options: ConversionOptions = {
      outputFormat,
      replaceTransparency,
      backgroundColor,
      scaleEnabled,
      scaleWidth,
      scaleHeight,
      scaleUnit,
      maintainAspectRatio,
      resolutionEnabled,
      densityX,
      densityY,
      rotation,
      flip,
      quality: qualitySettings,
    };

    const usedOutputNames = new Set<string>();
    let progIndex = progressiveStart;

    for (let i = 0; i < targets.length; i++) {
      if (abortedFlagRef.current) break;

      const item = targets[i];
      setCurrentFileName(item.fileName);
      setItems((prev) =>
        prev.map((row) => (row.id === item.id ? { ...row, status: 'processing' } : row))
      );

      let outName = computeOutputFilename(
        item.fileName,
        outputFormat,
        renameEnabled,
        renameMode,
        renamePattern,
        progIndex
      );
      if (renameEnabled && renameMode === 'progressive') {
        progIndex++;
      }

      const conflictKey = sameAsImageDir
        ? `${item.sourcePath}/${outName}`.toLowerCase()
        : outName.toLowerCase();

      // Check conflict against current batch OR chosen directory
      let existsInDir = false;
      if (!sameAsImageDir && dirHandle) {
        try {
          await dirHandle.getFileHandle(outName, { create: false });
          existsInDir = true;
        } catch {
          existsInDir = false;
        }
      }

      const hasConflict = usedOutputNames.has(conflictKey) || existsInDir;

      if (hasConflict) {
        if (overwriteMode === 'skip') {
          setItems((prev) =>
            prev.map((row) =>
              row.id === item.id
                ? { ...row, status: 'skipped', statusMessage: `Skipped (${outName} exists)` }
                : row
            )
          );
          setConversionLogs((logs) => [
            ...logs,
            { id: generateId(), level: 'warn', message: `Skipped: ${outName} already exists.` },
          ]);
          setProcessedCount(i + 1);
          continue;
        }

        if (overwriteMode === 'ask') {
          const decision = await askOverwriteConflict(outName);
          setOverwriteConflict(null);

          if (decision.action === 'skip') {
            setItems((prev) =>
              prev.map((row) =>
                row.id === item.id
                  ? { ...row, status: 'skipped', statusMessage: `Skipped by user` }
                  : row
              )
            );
            setConversionLogs((logs) => [
              ...logs,
              { id: generateId(), level: 'warn', message: `Skipped: ${outName}` },
            ]);
            setProcessedCount(i + 1);
            continue;
          }
          if (decision.action === 'rename' && decision.newName) {
            outName = decision.newName;
          }
        }
      }

      const finalConflictKey = sameAsImageDir
        ? `${item.sourcePath}/${outName}`.toLowerCase()
        : outName.toLowerCase();
      usedOutputNames.add(finalConflictKey);

      try {
        const controller = new AbortController();
        abortRef.current = controller;

        const formData = new FormData();
        formData.append('file', item.file);
        formData.append('options', JSON.stringify(options));

        const res = await fetch('/api/convert', {
          method: 'POST',
          body: formData,
          signal: controller.signal,
        });

        if (!res.ok) {
          const errJson = await res.json().catch(() => ({ error: 'Conversion failed' }));
          throw new Error(errJson.error || 'Conversion failed');
        }

        const blob = await res.blob();
        const blobUrl = URL.createObjectURL(blob);
        const outW = Number(res.headers.get('X-Output-Width') || item.width);
        const outH = Number(res.headers.get('X-Output-Height') || item.height);
        const outFmt = res.headers.get('X-Output-Format') || outputFormat;

        if (!sameAsImageDir && dirHandle) {
          const fileHandle = await dirHandle.getFileHandle(outName, { create: true });
          const writable = await fileHandle.createWritable();
          await writable.write(blob);
          await writable.close();
        }

        setItems((prev) =>
          prev.map((row) => {
            if (row.id !== item.id) return row;
            if (row.convertedBlobUrl) URL.revokeObjectURL(row.convertedBlobUrl);
            return {
              ...row,
              status: 'converted',
              statusMessage: undefined,
              convertedBlob: blob,
              convertedBlobUrl: blobUrl,
              convertedFilename: outName,
              convertedSizeBytes: blob.size,
              convertedWidth: outW,
              convertedHeight: outH,
              convertedFormat: outFmt,
            };
          })
        );
      } catch (err) {
        if ((err as Error).name === 'AbortError') {
          setItems((prev) =>
            prev.map((row) =>
              row.id === item.id ? { ...row, status: 'pending' } : row
            )
          );
          break;
        }
        const message = err instanceof Error ? err.message : 'Conversion error';
        setItems((prev) =>
          prev.map((row) =>
            row.id === item.id
              ? { ...row, status: 'error', statusMessage: message }
              : row
          )
        );
        setConversionLogs((logs) => [
          ...logs,
          { id: generateId(), level: 'error', message: `${item.fileName}: ${message}` },
        ]);
      }

      setProcessedCount(i + 1);
    }

    setIsConverting(false);
    abortRef.current = null;
  };

  const handleAbortConversion = () => {
    abortedFlagRef.current = true;
    abortRef.current?.abort();
    setIsConverting(false);
    setConversionLogs((logs) => [
      ...logs,
      { id: generateId(), level: 'warn', message: 'Conversion aborted by user.' },
    ]);
  };

  const handleDownloadAllZip = async () => {
    const converted = items.filter((i) => i.status === 'converted' && i.convertedBlob);
    if (converted.length === 0) return;

    // Strip any shared absolute OS directory prefix so ZIP archives contain clean relative subfolders
    const absPaths = converted
      .map((i) => i.sourcePath)
      .filter((p) => p && p !== 'Uploaded' && p.startsWith('/'));

    let commonAbsPrefixSegments = 0;
    if (absPaths.length > 0) {
      const splitPaths = absPaths.map((p) => p.split('/').filter(Boolean));
      const uniquePaths = new Set(splitPaths.map((s) => s.join('/')));
      if (uniquePaths.size === 1) {
        // Keep the immediate parent folder name when all items share one absolute directory
        commonAbsPrefixSegments = Math.max(0, splitPaths[0].length - 1);
      } else {
        const minLen = Math.min(...splitPaths.map((s) => s.length));
        while (commonAbsPrefixSegments < minLen) {
          const seg = splitPaths[0][commonAbsPrefixSegments];
          if (splitPaths.every((s) => s[commonAbsPrefixSegments] === seg)) {
            commonAbsPrefixSegments++;
          } else {
            break;
          }
        }
      }
    }

    const zip = new JSZip();
    for (const item of converted) {
      if (item.convertedBlob && item.convertedFilename) {
        let relativeDir = '';
        if (sameAsImageDir && item.sourcePath && item.sourcePath !== 'Uploaded') {
          if (item.sourcePath.startsWith('/')) {
            const segments = item.sourcePath.split('/').filter(Boolean);
            relativeDir = segments.slice(commonAbsPrefixSegments).join('/');
          } else {
            relativeDir = item.sourcePath.replace(/^\/+|\/+$/g, '');
          }
        }
        const entryPath = relativeDir
          ? `${relativeDir}/${item.convertedFilename}`
          : item.convertedFilename;
        zip.file(entryPath, item.convertedBlob);
      }
    }
    const zipBlob = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(zipBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'converseen_batch.zip';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };

  const handleExitApp = async () => {
    setShowExitConfirm(false);
    try {
      await fetch('/api/shutdown', { method: 'POST' });
    } catch {
      // Server may terminate connection immediately
    }
    setExited(true);
    window.close();
  };

  const convertedItems = useMemo(
    () => items.filter((i) => i.status === 'converted'),
    [items]
  );

  if (exited) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-6">
        <div className="max-w-md w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 text-center space-y-3 shadow-sm">
          <h1 className="text-lg font-bold tracking-tight">Converseen stopped</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            The background Converseen server has been shut down. You can safely close this browser tab.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Hidden File Inputs */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/*,.tif,.tiff,.bmp,.ico,.icon,.avif,.webp,.heic,.heif"
        className="hidden"
        onChange={(e) => {
          if (e.target.files) {
            addFilesToQueue(Array.from(e.target.files), undefined, replaceFilesRef.current);
          }
          e.target.value = '';
        }}
      />
      <input
        ref={folderInputRef}
        type="file"
        multiple
        {...({ webkitdirectory: '', directory: '' } as React.InputHTMLAttributes<HTMLInputElement>)}
        className="hidden"
        onChange={(e) => {
          handleFolderInput(e.target.files);
          e.target.value = '';
        }}
      />

      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="h-14 px-6 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-8 shrink-0">
        {/* Zone 1: Brand wordmark (single text element) */}
        <a
          href="/"
          onClick={(e) => e.preventDefault()}
          className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
        >
          Converseen
        </a>

        {/* Zone 2: Clean single-line navigation links */}
        <nav className="flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
          <div className="relative" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === 'file' ? null : 'file')}
              className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              File
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
            {openMenu === 'file' && (
              <div className="absolute left-0 top-8 z-40 w-52 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg py-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    replaceFilesRef.current = true;
                    fileInputRef.current?.click();
                  }}
                  className="w-full text-left px-3.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Open images…
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    replaceFilesRef.current = false;
                    fileInputRef.current?.click();
                  }}
                  className="w-full text-left px-3.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Add images…
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    folderInputRef.current?.click();
                  }}
                  className="w-full text-left px-3.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Import directory…
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    setShowMultipageModal(true);
                  }}
                  className="w-full text-left px-3.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Import PDF / Windows Icon…
                </button>
                <hr className="my-1 border-slate-200 dark:border-slate-800" />
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    setShowSettingsModal(true);
                  }}
                  className="w-full text-left px-3.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Settings…
                </button>
                <hr className="my-1 border-slate-200 dark:border-slate-800" />
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    setShowExitConfirm(true);
                  }}
                  className="w-full text-left px-3.5 py-2 text-red-600 dark:text-red-400 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Exit
                </button>
              </div>
            )}
          </div>

          <div className="relative" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === 'edit' ? null : 'edit')}
              className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Edit
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
            {openMenu === 'edit' && (
              <div className="absolute left-0 top-8 z-40 w-48 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg py-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    handleCheckAll(true);
                  }}
                  className="w-full text-left px-3.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Check all items
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    handleCheckAll(false);
                  }}
                  className="w-full text-left px-3.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Uncheck all items
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    handleInvertChecks();
                  }}
                  className="w-full text-left px-3.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Invert checked items
                </button>
                <hr className="my-1 border-slate-200 dark:border-slate-800" />
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    handleRemoveSelected();
                  }}
                  className="w-full text-left px-3.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Remove selected
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    handleRemoveAll();
                  }}
                  className="w-full text-left px-3.5 py-2 text-red-600 dark:text-red-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Remove all
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowSettingsModal(true)}
            className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Settings
          </button>

          <button
            type="button"
            onClick={() => setShowAboutModal(true)}
            className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            About
          </button>
        </nav>

        {/* Zone 3: 1 Primary CTA */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={startConversion}
            disabled={isConverting}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            Convert
          </button>
        </div>
      </header>

      {/* Workspace Body */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 lg:overflow-hidden">
        {/* Left Dock: Actions Panel */}
        <ActionsPanel
          selectedItem={selectedItem}
          showPreview={showPreview}
          onToggleShowPreview={setShowPreview}
          replaceTransparency={replaceTransparency}
          backgroundColor={backgroundColor}
          scaleEnabled={scaleEnabled}
          onScaleEnabledChange={setScaleEnabled}
          scaleWidth={scaleWidth}
          scaleHeight={scaleHeight}
          onScaleWidthChange={handleScaleWidthChange}
          onScaleHeightChange={handleScaleHeightChange}
          scaleUnit={scaleUnit}
          onScaleUnitChange={handleScaleUnitChange}
          linkAspect={linkAspect}
          onToggleLinkAspect={() => setLinkAspect((v) => !v)}
          maintainAspectRatio={maintainAspectRatio}
          onMaintainAspectRatioChange={setMaintainAspectRatio}
          onResetScale={handleResetScale}
          resolutionEnabled={resolutionEnabled}
          onResolutionEnabledChange={setResolutionEnabled}
          densityX={densityX}
          densityY={densityY}
          onDensityXChange={setDensityX}
          onDensityYChange={setDensityY}
          rotation={rotation}
          onRotationChange={setRotation}
          flip={flip}
          onFlipChange={setFlip}
        />

        {/* Main Right Viewport */}
        <main className="flex-1 min-w-0 min-h-0 flex flex-col p-4 gap-3 lg:overflow-y-auto">
          {/* Workspace Toolbar */}
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  replaceFilesRef.current = false;
                  fileInputRef.current?.click();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                Add Images
              </button>
              <button
                type="button"
                onClick={() => folderInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                Import Folder
              </button>
              <button
                type="button"
                onClick={() => setShowMultipageModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                <FileText className="w-3.5 h-3.5" />
                Import PDF / ICO
              </button>

              <span className="h-4 w-px bg-slate-200 dark:bg-slate-700 mx-1" aria-hidden="true" />

              <button
                type="button"
                onClick={handleRemoveSelected}
                disabled={!selectedId}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove
              </button>
              <button
                type="button"
                onClick={handleRemoveAll}
                disabled={items.length === 0}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap"
              >
                <XCircle className="w-3.5 h-3.5" />
                Remove All
              </button>

              <span className="h-4 w-px bg-slate-200 dark:bg-slate-700 mx-1" aria-hidden="true" />

              <button
                type="button"
                onClick={() => handleCheckAll(true)}
                disabled={items.length === 0}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap"
              >
                <CheckSquare className="w-3.5 h-3.5" />
                Check All
              </button>
              <button
                type="button"
                onClick={() => handleCheckAll(false)}
                disabled={items.length === 0}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap"
              >
                <Square className="w-3.5 h-3.5" />
                Uncheck All
              </button>
              <button
                type="button"
                onClick={handleInvertChecks}
                disabled={items.length === 0}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                Invert
              </button>
            </div>

            <div className="flex items-center gap-3">
              {loadingCount > 0 && (
                <span className="text-xs text-blue-600 dark:text-blue-400 font-medium">
                  Inspecting {loadingCount}…
                </span>
              )}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter queue…"
                  className="pl-8 pr-3 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 w-44"
                />
              </div>
            </div>
          </div>

          {notice && (
            <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-xs text-amber-800 dark:text-amber-300">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{notice}</span>
              </div>
              <button
                type="button"
                onClick={() => setNotice(null)}
                className="font-medium hover:underline"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Batch Image Queue Table */}
          <ImageQueueTable
            items={items}
            filteredItems={filteredItems}
            selectedId={selectedId}
            onSelect={setSelectedId}
            onToggleCheck={(id) =>
              setItems((prev) =>
                prev.map((row) => (row.id === id ? { ...row, checked: !row.checked } : row))
              )
            }
            onToggleCheckAll={() => {
              const allChecked = items.length > 0 && items.every((i) => i.checked);
              handleCheckAll(!allChecked);
            }}
            onDropFiles={(files) => addFilesToQueue(Array.from(files))}
            onOpenAddFiles={() => {
              replaceFilesRef.current = false;
              fileInputRef.current?.click();
            }}
            onOpenImportFolder={() => folderInputRef.current?.click()}
            onOpenMultipageImport={() => setShowMultipageModal(true)}
            searchQuery={searchQuery}
          />

          {/* Bottom Control Deck */}
          <div className="shrink-0">
            <OutputControls
              outputFormat={outputFormat}
              onOutputFormatChange={setOutputFormat}
              onOpenImageSettings={() => setShowQualityModal(true)}
              replaceTransparency={replaceTransparency}
              onReplaceTransparencyChange={setReplaceTransparency}
              backgroundColor={backgroundColor}
              onBackgroundColorChange={setBackgroundColor}
              outputDirectoryLabel={
                dirHandle ? `Folder: ${dirHandle.name}` : 'Browser Download / ZIP Archive'
              }
              sameAsImageDir={sameAsImageDir}
              onSameAsImageDirChange={setSameAsImageDir}
              onPickOutputDirectory={handlePickOutputDirectory}
              onClearOutputDirectory={() => setDirHandle(null)}
              renameEnabled={renameEnabled}
              onRenameEnabledChange={setRenameEnabled}
              renameMode={renameMode}
              onRenameModeChange={setRenameMode}
              renamePattern={renamePattern}
              onRenamePatternChange={setRenamePattern}
              progressiveStart={progressiveStart}
              onProgressiveStartChange={setProgressiveStart}
              overwriteMode={overwriteMode}
              onOverwriteModeChange={setOverwriteMode}
              sampleItem={selectedItem || items[0] || null}
            />
          </div>
        </main>
      </div>

      {/* Subfolder confirmation prompt */}
      {pendingFolderFiles && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl p-5 space-y-4">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Import Subfolders?
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              The selected directory contains nested subfolders. Do you want to import images from subfolders as well?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingFolderFiles(null)}
                className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const topLevelOnly = pendingFolderFiles.filter((f) => {
                    const rel = (f as File & { webkitRelativePath?: string }).webkitRelativePath || '';
                    return rel.split('/').length <= 2;
                  });
                  setPendingFolderFiles(null);
                  addFilesToQueue(topLevelOnly);
                }}
                className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Top Folder Only
              </button>
              <button
                type="button"
                onClick={() => {
                  const all = pendingFolderFiles;
                  setPendingFolderFiles(null);
                  addFilesToQueue(all);
                }}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700"
              >
                Include Subfolders
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      {showQualityModal && (
        <ImageSettingsModal
          initialSettings={qualitySettings}
          onSave={(next) => {
            setQualitySettings(next);
            setShowQualityModal(false);
          }}
          onClose={() => setShowQualityModal(false)}
        />
      )}

      {showMultipageModal && (
        <MultipageImportModal
          onImportFiles={(files, sourceLabel) => addFilesToQueue(files, sourceLabel)}
          onClose={() => setShowMultipageModal(false)}
        />
      )}

      {showStatusModal && (
        <ConversionStatusModal
          isRunning={isConverting}
          processedCount={processedCount}
          totalCount={totalToConvert}
          currentFileName={currentFileName}
          logs={conversionLogs}
          convertedItems={convertedItems}
          onAbort={handleAbortConversion}
          onDownloadZip={handleDownloadAllZip}
          onClose={() => setShowStatusModal(false)}
        />
      )}

      {showSettingsModal && (
        <SettingsModal
          theme={theme}
          overwriteMode={overwriteMode}
          onSave={(nextTheme, nextOverwrite) => {
            setTheme(nextTheme);
            setOverwriteMode(nextOverwrite);
            setShowSettingsModal(false);
          }}
          onClose={() => setShowSettingsModal(false)}
        />
      )}

      {showAboutModal && <AboutModal onClose={() => setShowAboutModal(false)} />}

      {overwriteConflict && (
        <OverwritePromptModal
          conflictingFilename={overwriteConflict.filename}
          onResolve={(action, newName) => overwriteConflict.resolve({ action, newName })}
        />
      )}

      {showExitConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl p-5 space-y-4">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Exit Converseen?
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              This will stop the local Converseen server and close this application window.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowExitConfirm(false)}
                className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExitApp}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700"
              >
                Exit Application
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;

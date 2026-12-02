import type { OutputFormat, RenameMode } from '../../shared/types';

export interface ClientImageItem {
  id: string;
  file: File;
  fileName: string;
  baseName: string;
  ext: string;
  format: string;
  sourcePath: string;
  sizeBytes: number;
  width: number;
  height: number;
  densityX: number;
  densityY: number;
  hasAlpha: boolean;
  checked: boolean;
  status: 'pending' | 'processing' | 'converted' | 'skipped' | 'error';
  statusMessage?: string;
  previewUrl: string;
  convertedBlob?: Blob;
  convertedBlobUrl?: string;
  convertedFilename?: string;
  convertedSizeBytes?: number;
  convertedWidth?: number;
  convertedHeight?: number;
  convertedFormat?: string;
}

export const SUPPORTED_INPUT_EXTENSIONS = new Set([
  'png',
  'jpg',
  'jpeg',
  'jfif',
  'webp',
  'avif',
  'tiff',
  'tif',
  'gif',
  'bmp',
  'svg',
  'ico',
  'icon',
  'heic',
  'heif',
]);

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 11)}`;
}

export function splitFileName(name: string): {
  baseName: string;
  ext: string;
  rawExt: string;
} {
  const idx = name.lastIndexOf('.');
  if (idx <= 0) return { baseName: name, ext: '', rawExt: '' };
  const rawExt = name.slice(idx + 1);
  return {
    baseName: name.slice(0, idx),
    ext: rawExt.toLowerCase(),
    rawExt,
  };
}

export function computeOutputFilename(
  originalFileName: string,
  outputFormat: OutputFormat,
  renameEnabled: boolean,
  renameMode: RenameMode,
  renamePattern: string,
  progressiveIndex: number
): string {
  const { baseName, rawExt } = splitFileName(originalFileName);
  const targetExt = outputFormat === 'keep' ? rawExt || 'png' : outputFormat;

  if (!renameEnabled) {
    return `${baseName}.${targetExt}`;
  }

  const pattern = renamePattern.trim() || '#';
  const replacement =
    renameMode === 'prefix_suffix' ? baseName : String(progressiveIndex);

  const newBase = pattern.includes('#')
    ? pattern.replaceAll('#', replacement)
    : `${pattern}${replacement}`;

  return `${newBase}.${targetExt}`;
}

export function computeTargetDimensions(
  origWidth: number,
  origHeight: number,
  scaleEnabled: boolean,
  scaleWidth: number,
  scaleHeight: number,
  scaleUnit: '%' | 'px',
  maintainAspectRatio: boolean
): { width: number; height: number } {
  if (!origWidth || !origHeight) return { width: 0, height: 0 };
  if (!scaleEnabled) return { width: origWidth, height: origHeight };

  let targetW =
    scaleUnit === '%' ? Math.round((origWidth * scaleWidth) / 100) : Math.round(scaleWidth);
  let targetH =
    scaleUnit === '%' ? Math.round((origHeight * scaleHeight) / 100) : Math.round(scaleHeight);

  if (maintainAspectRatio) {
    if (targetW > 0 && targetH === 0) {
      targetH = Math.max(1, Math.round((origHeight * targetW) / origWidth));
    } else if (targetH > 0 && targetW === 0) {
      targetW = Math.max(1, Math.round((origWidth * targetH) / origHeight));
    } else if (targetW > 0 && targetH > 0) {
      const ratio = Math.min(targetW / origWidth, targetH / origHeight);
      targetW = Math.max(1, Math.round(origWidth * ratio));
      targetH = Math.max(1, Math.round(origHeight * ratio));
    }
  } else {
    targetW = targetW || origWidth;
    targetH = targetH || origHeight;
  }

  return { width: targetW, height: targetH };
}

export async function inspectImageFile(file: File): Promise<{
  width: number;
  height: number;
  densityX: number;
  densityY: number;
  format: string;
  hasAlpha: boolean;
  previewUrl: string;
}> {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch('/api/inspect', {
    method: 'POST',
    body: formData,
  });

  if (response.ok) {
    const data = await response.json();
    const previewUrl = data.previewDataUrl || URL.createObjectURL(file);
    return {
      width: data.width || 0,
      height: data.height || 0,
      densityX: data.densityX || 0,
      densityY: data.densityY || 0,
      format: data.format || splitFileName(file.name).ext.toUpperCase(),
      hasAlpha: Boolean(data.hasAlpha),
      previewUrl,
    };
  }

  // Fallback to browser Image element if server inspection fails
  const objectUrl = URL.createObjectURL(file);
  const dims = await new Promise<{ w: number; h: number }>((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
    img.onerror = () => resolve({ w: 0, h: 0 });
    img.src = objectUrl;
  });

  return {
    width: dims.w,
    height: dims.h,
    densityX: 0,
    densityY: 0,
    format: splitFileName(file.name).ext.toUpperCase() || 'IMAGE',
    hasAlpha: false,
    previewUrl: objectUrl,
  };
}

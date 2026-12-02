export type OutputFormat =
  | 'keep'
  | 'jpg'
  | 'jpeg'
  | 'png'
  | 'webp'
  | 'avif'
  | 'tiff'
  | 'gif'
  | 'bmp'
  | 'ico';

export type ResamplingFilter =
  | 'automatic'
  | 'point'
  | 'box'
  | 'triangle'
  | 'hermite'
  | 'hanning'
  | 'hamming'
  | 'blackman'
  | 'gaussian'
  | 'quadratic'
  | 'cubic'
  | 'catrom'
  | 'mitchell'
  | 'lanczos'
  | 'bessel'
  | 'sinc';

export type RotationAngle = 0 | 90 | -90 | 180;
export type FlipOrientation = 'none' | 'horizontal' | 'vertical';
export type OverwriteMode = 'ask' | 'skip' | 'overwrite';
export type RenameMode = 'prefix_suffix' | 'progressive';
export type ThemePreference = 'system' | 'light' | 'dark';

export interface ImageQualitySettings {
  jpegQuality: number;
  pngQuality: number;
  webpLossless: boolean;
  webpMethod: number;
  webpQuality: number;
  webpDithering: boolean;
  resamplingFilter: ResamplingFilter;
  removeMetadata: boolean;
}

export interface ConversionOptions {
  outputFormat: OutputFormat;
  replaceTransparency: boolean;
  backgroundColor: string;
  scaleEnabled: boolean;
  scaleWidth: number;
  scaleHeight: number;
  scaleUnit: '%' | 'px';
  maintainAspectRatio: boolean;
  resolutionEnabled: boolean;
  densityX: number;
  densityY: number;
  rotation: RotationAngle;
  flip: FlipOrientation;
  quality: ImageQualitySettings;
}

export interface ImageInspectionResult {
  width: number;
  height: number;
  densityX: number;
  densityY: number;
  format: string;
  hasAlpha: boolean;
  previewDataUrl?: string;
}

export interface ExtractedIcoFrame {
  index: number;
  width: number;
  height: number;
  bitDepth: number;
  pngDataUrl: string;
}

export const RESAMPLING_FILTER_OPTIONS: { value: ResamplingFilter; label: string }[] = [
  { value: 'automatic', label: 'Automatic' },
  { value: 'point', label: 'Point Filter' },
  { value: 'box', label: 'Box Filter' },
  { value: 'triangle', label: 'Triangle Filter' },
  { value: 'hermite', label: 'Hermite Filter' },
  { value: 'hanning', label: 'Hanning Filter' },
  { value: 'hamming', label: 'Hamming Filter' },
  { value: 'blackman', label: 'Blackman Filter' },
  { value: 'gaussian', label: 'Gaussian Filter' },
  { value: 'quadratic', label: 'Quadratic Filter' },
  { value: 'cubic', label: 'Cubic Filter' },
  { value: 'catrom', label: 'Catrom Filter' },
  { value: 'mitchell', label: 'Mitchell Filter' },
  { value: 'lanczos', label: 'Lanczos Filter' },
  { value: 'bessel', label: 'Bessel Filter' },
  { value: 'sinc', label: 'Sinc Filter' },
];

export const OUTPUT_FORMAT_OPTIONS: { value: OutputFormat; label: string; description: string }[] = [
  { value: 'keep', label: "Don't change the format", description: 'Keep original file format' },
  { value: 'jpg', label: 'JPG - (Joint Photographic Experts Group)', description: 'Lossy compressed photo format' },
  { value: 'png', label: 'PNG - (Portable Network Graphics)', description: 'Lossless raster with transparency' },
  { value: 'webp', label: 'WEBP - (WebP Image Format)', description: 'Modern lossy/lossless web format' },
  { value: 'avif', label: 'AVIF - (AV1 Image File Format)', description: 'High-efficiency next-gen compression' },
  { value: 'tiff', label: 'TIFF - (Tagged Image File Format)', description: 'Archival & print raster format' },
  { value: 'gif', label: 'GIF - (Graphics Interchange Format)', description: 'Indexed 256-color web format' },
  { value: 'bmp', label: 'BMP - (Microsoft Windows Bitmap)', description: 'Uncompressed bitmap image' },
  { value: 'ico', label: 'ICO - (Microsoft Windows Icon)', description: 'Windows icon container (max 256px)' },
];

export const DEFAULT_QUALITY_SETTINGS: ImageQualitySettings = {
  jpegQuality: 75,
  pngQuality: 7,
  webpLossless: false,
  webpMethod: 4,
  webpQuality: 75,
  webpDithering: false,
  resamplingFilter: 'automatic',
  removeMetadata: false,
};

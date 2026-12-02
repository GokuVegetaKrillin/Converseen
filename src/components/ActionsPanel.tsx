import React, { useState } from 'react';
import {
  Eye,
  EyeOff,
  Lock,
  Unlock,
  RotateCcw,
  RotateCw,
  FlipHorizontal2,
  FlipVertical2,
  HelpCircle,
} from 'lucide-react';
import type { FlipOrientation, RotationAngle } from '../../shared/types';
import { computeTargetDimensions, formatFileSize, type ClientImageItem } from '../utils/formatters';

interface ActionsPanelProps {
  selectedItem: ClientImageItem | null;
  showPreview: boolean;
  onToggleShowPreview: (val: boolean) => void;
  replaceTransparency: boolean;
  backgroundColor: string;
  scaleEnabled: boolean;
  onScaleEnabledChange: (val: boolean) => void;
  scaleWidth: number;
  scaleHeight: number;
  onScaleWidthChange: (val: number) => void;
  onScaleHeightChange: (val: number) => void;
  scaleUnit: '%' | 'px';
  onScaleUnitChange: (unit: '%' | 'px') => void;
  linkAspect: boolean;
  onToggleLinkAspect: () => void;
  maintainAspectRatio: boolean;
  onMaintainAspectRatioChange: (val: boolean) => void;
  onResetScale: () => void;
  resolutionEnabled: boolean;
  onResolutionEnabledChange: (val: boolean) => void;
  densityX: number;
  densityY: number;
  onDensityXChange: (val: number) => void;
  onDensityYChange: (val: number) => void;
  rotation: RotationAngle;
  onRotationChange: (angle: RotationAngle) => void;
  flip: FlipOrientation;
  onFlipChange: (flip: FlipOrientation) => void;
}

export const ActionsPanel: React.FC<ActionsPanelProps> = ({
  selectedItem,
  showPreview,
  onToggleShowPreview,
  replaceTransparency,
  backgroundColor,
  scaleEnabled,
  onScaleEnabledChange,
  scaleWidth,
  scaleHeight,
  onScaleWidthChange,
  onScaleHeightChange,
  scaleUnit,
  onScaleUnitChange,
  linkAspect,
  onToggleLinkAspect,
  maintainAspectRatio,
  onMaintainAspectRatioChange,
  onResetScale,
  resolutionEnabled,
  onResolutionEnabledChange,
  densityX,
  densityY,
  onDensityXChange,
  onDensityYChange,
  rotation,
  onRotationChange,
  flip,
  onFlipChange,
}) => {
  const [activeTab, setActiveTab] = useState<'dimensions' | 'transform'>('dimensions');
  const [showAspectTip, setShowAspectTip] = useState(false);

  const targetDims = selectedItem
    ? computeTargetDimensions(
        selectedItem.width,
        selectedItem.height,
        scaleEnabled,
        scaleWidth,
        scaleHeight,
        scaleUnit,
        maintainAspectRatio
      )
    : null;

  const previewTransform = [
    rotation !== 0 ? `rotate(${rotation}deg)` : '',
    flip === 'horizontal' ? 'scaleX(-1)' : '',
    flip === 'vertical' ? 'scaleY(-1)' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <aside className="w-full lg:w-[360px] xl:w-[390px] shrink-0 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col overflow-y-auto">
      {/* Preview Section */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Preview
          </h2>
          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={showPreview}
              onChange={(e) => onToggleShowPreview(e.target.checked)}
              className="rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-500"
            />
            <span className="flex items-center gap-1 whitespace-nowrap">
              {showPreview ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              Show preview
            </span>
          </label>
        </div>

        <div
          className="h-44 rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden flex items-center justify-center checkerboard-bg relative"
          style={
            replaceTransparency
              ? { backgroundColor, backgroundImage: 'none' }
              : undefined
          }
        >
          {!showPreview ? (
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Preview hidden
            </span>
          ) : selectedItem ? (
            <img
              src={selectedItem.previewUrl}
              alt={selectedItem.fileName}
              referrerPolicy="no-referrer"
              style={{ transform: previewTransform }}
              className="max-h-full max-w-full object-contain transition-transform duration-200"
            />
          ) : (
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Select an image to inspect
            </span>
          )}
        </div>

        {/* Metadata Table (Zero-pill unboxed typography) */}
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
          <div className="flex justify-between gap-2 border-b border-slate-100 dark:border-slate-800/80 pb-1">
            <dt className="text-slate-500 dark:text-slate-400">Type</dt>
            <dd className="font-mono text-slate-900 dark:text-slate-100 truncate">
              {selectedItem ? selectedItem.ext.toUpperCase() || selectedItem.format : '—'}
            </dd>
          </div>
          <div className="flex justify-between gap-2 border-b border-slate-100 dark:border-slate-800/80 pb-1">
            <dt className="text-slate-500 dark:text-slate-400">File size</dt>
            <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {selectedItem ? formatFileSize(selectedItem.sizeBytes) : '—'}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-slate-500 dark:text-slate-400">Image size</dt>
            <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {selectedItem && selectedItem.width > 0
                ? `${selectedItem.width} × ${selectedItem.height} px`
                : '—'}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-slate-500 dark:text-slate-400">Resolution</dt>
            <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {selectedItem && selectedItem.densityX > 0
                ? `${selectedItem.densityX} × ${selectedItem.densityY} dpi`
                : selectedItem
                ? 'n/a'
                : '—'}
            </dd>
          </div>
        </dl>
      </div>

      {/* Tabs: Dimensions | Rotate and flip */}
      <div className="p-4 flex-1 flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
          <button
            type="button"
            onClick={() => setActiveTab('dimensions')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'dimensions'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Dimensions
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('transform')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'transform'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Rotate and flip
          </button>
        </div>

        {activeTab === 'dimensions' ? (
          <div className="space-y-5">
            {/* Scale image section */}
            <section className="space-y-3">
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={scaleEnabled}
                  onChange={(e) => onScaleEnabledChange(e.target.checked)}
                  className="rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-500"
                />
                Scale image
              </label>

              <div
                className={`space-y-3 transition-opacity ${
                  scaleEnabled ? 'opacity-100' : 'opacity-50 pointer-events-none'
                }`}
              >
                <div className="grid grid-cols-[1fr_1fr_72px] gap-2 items-end">
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                      Width
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={262144}
                      step={scaleUnit === '%' ? 1 : 1}
                      value={scaleWidth}
                      onChange={(e) => onScaleWidthChange(Math.max(0, Number(e.target.value)))}
                      className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                      Height
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={262144}
                      step={scaleUnit === '%' ? 1 : 1}
                      value={scaleHeight}
                      onChange={(e) => onScaleHeightChange(Math.max(0, Number(e.target.value)))}
                      className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                      Unit
                    </label>
                    <select
                      value={scaleUnit}
                      onChange={(e) => onScaleUnitChange(e.target.value as '%' | 'px')}
                      className="w-full px-2 py-1.5 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="%">%</option>
                      <option value="px">px</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={onResetScale}
                      title="Load original image dimensions (px) or reset to 100%"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Reset
                    </button>
                    <button
                      type="button"
                      onClick={onToggleLinkAspect}
                      disabled={!maintainAspectRatio}
                      title="Link Width and Height fields using selected image aspect ratio"
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                        linkAspect && maintainAspectRatio
                          ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                      } disabled:opacity-40`}
                    >
                      {linkAspect ? (
                        <Lock className="w-3.5 h-3.5" />
                      ) : (
                        <Unlock className="w-3.5 h-3.5" />
                      )}
                      Link ratio
                    </button>
                  </div>

                  <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400">
                    {targetDims && targetDims.width > 0
                      ? `${targetDims.width} × ${targetDims.height} px`
                      : '0 × 0 px'}
                  </span>
                </div>

                <div className="relative flex items-center gap-2">
                  <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={maintainAspectRatio}
                      onChange={(e) => onMaintainAspectRatioChange(e.target.checked)}
                      className="rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-500"
                    />
                    Maintain aspect ratio
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowAspectTip((v) => !v)}
                    className="text-slate-400 hover:text-blue-600 dark:hover:text-blue-400"
                    aria-label="Aspect ratio help"
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                  </button>
                  {showAspectTip && (
                    <div className="absolute left-0 top-6 z-20 w-72 p-3 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg text-slate-700 dark:text-slate-300 space-y-1">
                      <p className="font-semibold text-slate-900 dark:text-slate-100">
                        Prioritize Width or Height
                      </p>
                      <p>
                        Enter <span className="font-mono font-semibold">0</span> for the side to
                        ignore. The other dimension stays fixed and the ignored side is calculated
                        proportionally.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </section>

            <hr className="border-slate-200 dark:border-slate-800" />

            {/* Resolution (DPI) section */}
            <section className="space-y-3">
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={resolutionEnabled}
                  onChange={(e) => onResolutionEnabledChange(e.target.checked)}
                  className="rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-500"
                />
                Resolution (DPI)
              </label>

              <div
                className={`grid grid-cols-2 gap-3 transition-opacity ${
                  resolutionEnabled ? 'opacity-100' : 'opacity-50 pointer-events-none'
                }`}
              >
                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                    Resolution X (dpi)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={3000}
                    value={densityX}
                    onChange={(e) => onDensityXChange(Math.max(0, Number(e.target.value)))}
                    className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                    Resolution Y (dpi)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={3000}
                    value={densityY}
                    onChange={(e) => onDensityYChange(Math.max(0, Number(e.target.value)))}
                    className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            </section>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Rotate image */}
            <section className="space-y-2.5">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Rotate image
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { value: 0, label: 'No rotation', icon: null },
                    { value: 90, label: '+90°', icon: <RotateCw className="w-3.5 h-3.5" /> },
                    { value: -90, label: '-90°', icon: <RotateCcw className="w-3.5 h-3.5" /> },
                    { value: 180, label: '180°', icon: <RotateCw className="w-3.5 h-3.5" /> },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onRotationChange(opt.value)}
                    className={`flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                      rotation === opt.value
                        ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {opt.icon}
                    {opt.label}
                  </button>
                ))}
              </div>
            </section>

            <hr className="border-slate-200 dark:border-slate-800" />

            {/* Flip image */}
            <section className="space-y-2.5">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Flip image
              </h3>
              <div className="grid grid-cols-1 gap-2">
                {(
                  [
                    { value: 'none', label: 'No flip', icon: null },
                    {
                      value: 'horizontal',
                      label: 'Horizontally',
                      icon: <FlipHorizontal2 className="w-3.5 h-3.5" />,
                    },
                    {
                      value: 'vertical',
                      label: 'Vertically',
                      icon: <FlipVertical2 className="w-3.5 h-3.5" />,
                    },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onFlipChange(opt.value)}
                    className={`flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                      flip === opt.value
                        ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {opt.icon}
                    {opt.label}
                  </button>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
    </aside>
  );
};

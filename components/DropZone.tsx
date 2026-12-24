import React, { useCallback, useRef, useState } from 'react';
import { ImageSquareIcon, UploadSimpleIcon } from '@phosphor-icons/react';
import {
  extractDroppedImageFile,
  isExternalFileDrag,
  loadImageFromFile,
} from '../utils/droppedImage';

interface DropZoneProps {
  onImageLoaded: (file: File, img: HTMLImageElement) => void;
  label?: string;
}

const DropZone: React.FC<DropZoneProps> = ({ onImageLoaded, label = "DRAG & DROP IMAGE" }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [dropError, setDropError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const processFile = useCallback(
    async (file: File) => {
      setDropError(null);
      try {
        const { img } = await loadImageFromFile(file);
        onImageLoaded(file, img);
      } catch (err: any) {
        setDropError(err?.message || '无法读取该图片，请确认是常见图片格式（JPG/PNG/WEBP）');
      }
    },
    [onImageLoaded]
  );

  const handleDragEnter = useCallback((e: React.DragEvent) => {
    if (!isExternalFileDrag(e.dataTransfer)) return;
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) {
      setIsDragging(true);
      setDropError(null);
    }
  }, [isDragging]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    if (!isExternalFileDrag(e.dataTransfer)) return;
    e.preventDefault();
    e.stopPropagation();
    try {
      e.dataTransfer.dropEffect = 'copy';
    } catch {
      /* ignore */
    }
    if (!isDragging) setIsDragging(true);
  }, [isDragging]);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    if (!isExternalFileDrag(e.dataTransfer)) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);

      const file = extractDroppedImageFile(e.dataTransfer);
      if (file) {
        void processFile(file);
      } else {
        setDropError('未检测到图片文件，请从相册或文件夹拖入 JPG / PNG / WEBP 图片');
      }
    },
    [processFile]
  );

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void processFile(file);
    }
    e.target.value = '';
  };

  return (
    <div
      className="relative w-full mb-6 group cursor-pointer"
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
    >
      <input
        ref={inputRef}
        type="file"
        className="hidden"
        accept="image/*"
        onChange={handleFileInput}
      />

      <div
        className={`
          gk-empty-plate bp-dashed-box relative w-full h-60 sm:h-64 rounded-2xl border border-dashed flex flex-col items-center justify-center px-5 text-center
          ${isDragging
            ? 'gk-empty-plate-active border-accent bg-accent/[0.08] dark:bg-accent/[0.14]'
            : 'border-slate-300/90 dark:border-slate-700/90 bg-white/60 dark:bg-slate-900/40 hover:border-accent/70'}
        `}
      >
        {/* Subtle Precision Registration Corners */}
        <span className="gk-plate-corner gk-plate-corner-tl" aria-hidden="true" />
        <span className="gk-plate-corner gk-plate-corner-tr" aria-hidden="true" />
        <span className="gk-plate-corner gk-plate-corner-bl" aria-hidden="true" />
        <span className="gk-plate-corner gk-plate-corner-br" aria-hidden="true" />

        {/* Signature GK-Mixer 3-Tone Pigment Triad Hairline */}
        <div className="mb-3 flex items-center gap-1" aria-hidden="true">
          <span
            className="h-1 w-3 rounded-full opacity-45"
            style={{ backgroundColor: 'var(--accent-color)' }}
          />
          <span
            className="h-1 w-5 rounded-full opacity-90"
            style={{ backgroundColor: 'var(--accent-color)' }}
          />
          <span
            className="h-1 w-3 rounded-full opacity-30"
            style={{ backgroundColor: 'var(--accent-color)' }}
          />
        </div>

        <div
          className={`bp-subcard mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border transition-transform duration-150 ${
            isDragging
              ? 'border-accent/40 bg-accent text-white scale-105 shadow-sm'
              : 'border-[var(--accent-color)]/20 bg-[var(--accent-soft)] text-[var(--accent-color)] group-hover:scale-[1.04]'
          }`}
        >
          {isDragging ? (
            <UploadSimpleIcon className="w-5 h-5" weight="bold" />
          ) : (
            <ImageSquareIcon className="w-6 h-6" weight="duotone" />
          )}
        </div>

        <p className="font-semibold text-slate-800 dark:text-slate-100 text-sm tracking-tight">
          {isDragging ? '松开即可导入参考图片' : label}
        </p>
        <p className="mt-1 text-[11px] font-medium text-slate-400 dark:text-slate-500">
          点击选择或直接拖拽 · 支持剪贴板粘贴
        </p>
        <span className="mt-2.5 inline-flex items-center rounded-full border border-slate-200/80 dark:border-slate-700/80 bg-white/75 dark:bg-slate-800/70 px-2.5 py-0.5 font-mono text-[10px] font-medium tracking-wider text-slate-400 dark:text-slate-500">
          JPG · PNG · WEBP
        </span>
        {dropError && (
          <p className="mt-2.5 max-w-xs rounded-lg bg-rose-500/10 border border-rose-500/20 px-2.5 py-1 text-[11px] font-semibold text-rose-600 dark:text-rose-300">
            {dropError}
          </p>
        )}
      </div>
    </div>
  );
};

export default DropZone;

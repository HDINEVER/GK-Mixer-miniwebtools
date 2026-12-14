import React, { useCallback, useRef, useState } from 'react';
import { ImageSquareIcon } from '@phosphor-icons/react';
import {
  extractDroppedImageFile,
  isExternalFileDrag,
  loadImageFromFile,
} from '../utils/droppedImage';

// Use global anime instance from CDN
declare var anime: any;

interface DropZoneProps {
  onImageLoaded: (file: File, img: HTMLImageElement) => void;
  label?: string;
}

const DropZone: React.FC<DropZoneProps> = ({ onImageLoaded, label = "DRAG & DROP IMAGE" }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [dropError, setDropError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const borderRef = useRef<HTMLDivElement>(null);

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
      if (borderRef.current && typeof anime !== 'undefined') {
        anime({
          targets: borderRef.current,
          scale: [1, 1.02],
          duration: 320,
          easing: 'easeOutElastic(1, .8)',
        });
      }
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

    if (borderRef.current && typeof anime !== 'undefined') {
      anime({
        targets: borderRef.current,
        scale: 1,
        duration: 240,
        easing: 'easeOutQuad',
      });
    }
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);
      if (borderRef.current && typeof anime !== 'undefined') {
        anime({
          targets: borderRef.current,
          scale: 1,
          duration: 200,
          easing: 'easeOutQuad',
        });
      }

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
        ref={borderRef}
        className={`
          bp-dashed-box w-full h-60 sm:h-64 rounded-xl border-2 border-dashed transition-colors duration-200 flex flex-col items-center justify-center px-4 text-center
          ${isDragging ? 'border-accent bg-accent/10 dark:bg-accent/15' : 'border-slate-300 dark:border-slate-600 hover:border-accent'}
        `}
      >
        <div className="bp-subcard mb-3.5 flex h-14 w-14 items-center justify-center rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white/80 dark:bg-slate-800/70 text-accent transition-transform duration-200 group-hover:scale-105">
          <ImageSquareIcon className="w-7 h-7" weight="bold" />
        </div>
        <p className="font-mono font-bold text-slate-700 dark:text-slate-200 text-sm">
          {isDragging ? '松开即可导入参考图片' : label}
        </p>
        <p className="font-mono text-[11px] text-slate-400 dark:text-slate-500 mt-1.5">
          [JPG, PNG, WEBP]
        </p>
        {dropError && (
          <p className="mt-2.5 max-w-xs rounded-lg bg-rose-500/10 border border-rose-500/20 px-2.5 py-1 text-[11px] font-bold text-rose-600 dark:text-rose-300">
            {dropError}
          </p>
        )}
      </div>
    </div>
  );
};

export default DropZone;

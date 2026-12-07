import React, { useCallback, useRef, useState } from 'react';
import { ImageSquareIcon } from '@phosphor-icons/react';

// Use global anime instance from CDN
declare var anime: any;

interface DropZoneProps {
  onImageLoaded: (file: File, img: HTMLImageElement) => void;
  label?: string;
}

const DropZone: React.FC<DropZoneProps> = ({ onImageLoaded, label = "DRAG & DROP IMAGE" }) => {
  const [isDragging, setIsDragging] = useState(false);
  const dropRef = useRef<HTMLDivElement>(null);
  const borderRef = useRef<HTMLDivElement>(null);

  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
    
    // Anime.js effect
    if (borderRef.current && typeof anime !== 'undefined') {
        anime({
            targets: borderRef.current,
            scale: [1, 1.02],
            duration: 400,
            easing: 'easeOutElastic(1, .8)'
        });
    }
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    
    if (borderRef.current && typeof anime !== 'undefined') {
      anime({
        targets: borderRef.current,
        scale: 1,
        duration: 300,
        easing: 'easeOutQuad'
      });
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      processFile(file);
    }
  }, [onImageLoaded]);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const processFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        onImageLoaded(file, img);
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  return (
    <div 
      className="relative w-full mb-6 group cursor-pointer"
      onDragEnter={handleDragEnter}
      onDragOver={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={() => document.getElementById('fileInput')?.click()}
    >
        <input 
            type="file" 
            id="fileInput" 
            className="hidden" 
            accept="image/*"
            onChange={handleFileInput}
        />
      
      <div 
        ref={borderRef}
        className={`
          bp-dashed-box w-full h-60 sm:h-64 rounded-xl border-2 border-dashed transition-colors duration-300 flex flex-col items-center justify-center px-4 text-center
          ${isDragging ? 'border-accent bg-accent/10 dark:bg-accent/10' : 'border-slate-300 dark:border-slate-600 hover:border-accent'}
        `}
      >
        <div className="bp-subcard mb-3.5 flex h-14 w-14 items-center justify-center rounded-xl border border-slate-200/80 dark:border-slate-700 bg-white/80 dark:bg-slate-800/70 text-accent transition-transform duration-200 group-hover:scale-105">
          <ImageSquareIcon className="w-7 h-7" weight="bold" />
        </div>
        <p className="font-mono font-bold text-slate-700 dark:text-slate-200 text-sm">{label}</p>
        <p className="font-mono text-[11px] text-slate-400 dark:text-slate-500 mt-1.5">[JPG, PNG, WEBP]</p>
      </div>
    </div>
  );
};

export default DropZone;
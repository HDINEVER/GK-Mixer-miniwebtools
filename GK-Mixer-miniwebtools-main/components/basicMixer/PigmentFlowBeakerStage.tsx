import React, { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowsClockwiseIcon,
  CheckIcon,
  ClipboardTextIcon,
  DropIcon,
  FlaskIcon,
  MinusIcon,
  PlusIcon,
} from '@phosphor-icons/react';
import { BaseColor, Language } from '../../types';
import { getContrastColor, hexToRgb } from '../../utils/colorUtils';

interface PigmentFlowBeakerStageProps {
  baseColors: BaseColor[];
  mixRatios: number[];
  finalColor: string;
  totalVolume: number;
  lang: Language;
  onChangeAmount: (index: number, value0to100: number) => void;
  onReset: () => void;
  onCopyHex?: (hex: string) => void;
  copiedHex?: boolean;
  headerExtra?: React.ReactNode;
  onRemovePigment?: (index: number) => void;
  emptyNotice?: string;
}

const isLightHex = (hex: string): boolean => {
  const rgb = hexToRgb(hex);
  if (!rgb) return false;
  const lum = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
  return lum > 0.78;
};

const shortPigmentName = (name: string): string =>
  name.replace(/^光泽/, '').replace(/^印刷/, '');

const PigmentFlowBeakerStage: React.FC<PigmentFlowBeakerStageProps> = ({
  baseColors,
  mixRatios,
  finalColor,
  totalVolume,
  lang,
  onChangeAmount,
  onReset,
  onCopyHex,
  copiedHex = false,
  headerExtra,
  onRemovePigment,
  emptyNotice,
}) => {
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);
  const [swirling, setSwirling] = useState(false);
  const swirlTimerRef = useRef<number | null>(null);
  const blurFilterId = useId().replace(/:/g, '');

  const plumbingStageRef = useRef<HTMLDivElement>(null);
  const colRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [pipeGeometry, setPipeGeometry] = useState<{
    width: number;
    centers: number[];
  }>({ width: 600, centers: [] });

  const triggerSwirl = (durationMs = 850) => {
    setSwirling(true);
    if (swirlTimerRef.current !== null) {
      window.clearTimeout(swirlTimerRef.current);
    }
    swirlTimerRef.current = window.setTimeout(() => {
      setSwirling(false);
      swirlTimerRef.current = null;
    }, durationMs);
  };

  useEffect(() => {
    return () => {
      if (swirlTimerRef.current !== null) {
        window.clearTimeout(swirlTimerRef.current);
      }
    };
  }, []);

  const totalRatio = useMemo(
    () => mixRatios.reduce((acc, r) => acc + r, 0),
    [mixRatios]
  );

  const activePigments = useMemo(() => {
    return baseColors
      .map((paint, index) => {
        const ratio = mixRatios[index] ?? 0;
        const pct = totalRatio > 0 ? (ratio / totalRatio) * 100 : 0;
        return { paint, index, ratio, pct };
      })
      .filter((item) => item.ratio > 0.001);
  }, [baseColors, mixRatios, totalRatio]);

  // Exact column count grids so columns match SVG tubes 1:1 with zero unused empty grid tracks
  const faderGridClass = useMemo(() => {
    const count = baseColors.length;
    if (count <= 1) return 'grid-cols-1 max-w-[140px]';
    if (count === 2) return 'grid-cols-2 max-w-[260px]';
    if (count === 3) return 'grid-cols-3 max-w-[380px]';
    if (count === 4) return 'grid-cols-4';
    if (count === 5) return 'grid-cols-5';
    if (count === 6) return 'grid-cols-3 sm:grid-cols-6';
    if (count === 7) return 'grid-cols-4 sm:grid-cols-7';
    if (count === 8) return 'grid-cols-4 sm:grid-cols-8';
    return 'grid-cols-4 sm:grid-cols-6';
  }, [baseColors.length]);

  // Measure real DOM column X centers relative to the plumbing SVG container
  useLayoutEffect(() => {
    const measure = () => {
      const stage = plumbingStageRef.current;
      if (!stage) return;
      const stageRect = stage.getBoundingClientRect();
      if (stageRect.width <= 0) return;

      const centers = baseColors.map((_, idx) => {
        const colEl = colRefs.current[idx];
        if (!colEl) {
          return ((idx + 0.5) / Math.max(1, baseColors.length)) * stageRect.width;
        }
        const colRect = colEl.getBoundingClientRect();
        return colRect.left + colRect.width / 2 - stageRect.left;
      });

      setPipeGeometry({ width: stageRect.width, centers });
    };

    measure();

    const ro =
      typeof ResizeObserver !== 'undefined' && plumbingStageRef.current
        ? new ResizeObserver(measure)
        : null;
    if (ro && plumbingStageRef.current) {
      ro.observe(plumbingStageRef.current);
    }
    window.addEventListener('resize', measure);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [baseColors]);

  // Build organic laminar S-ribbon plumes dispersing horizontally from top-center entry into finalColor
  const liquidPlumes = useMemo(() => {
    if (activePigments.length === 0) return [];
    return activePigments.map((item, idx) => {
      const side = idx % 2 === 0 ? -1 : 1;
      const tier = Math.floor(idx / 2);
      const spreadX = Math.min(340, 120 + tier * 75 + (item.pct / 100) * 90);
      const depthY = 54 + ((idx * 23) % 72);
      const entryX = 400 + side * (10 + (idx % 3) * 12);
      const endX = 400 + side * spreadX;
      const ctrl1X = entryX + side * (spreadX * 0.25);
      const ctrl2X = 400 + side * (spreadX * 0.68);
      const d = `M ${entryX} -4 C ${ctrl1X} ${depthY * 0.65}, ${ctrl2X} ${depthY * 0.28}, ${endX} ${depthY + 18}`;
      const width = Math.max(12, Math.min(34, 10 + (item.pct / 100) * 26));
      return {
        id: item.paint.id,
        hex: item.paint.hex,
        d,
        width,
        entryX,
      };
    });
  }, [activePigments]);

  const fillLevelPct = useMemo(() => {
    if (!finalColor || activePigments.length === 0) return 0;
    const avgStrength = Math.min(1, totalRatio / 2.2);
    return 40 + avgStrength * 46;
  }, [finalColor, activePigments.length, totalRatio]);

  const updateFromPointerY = (
    el: HTMLDivElement,
    clientY: number,
    index: number
  ) => {
    const rect = el.getBoundingClientRect();
    const clamped = Math.max(0, Math.min(1, (rect.bottom - clientY) / rect.height));
    const val = Math.round(clamped * 100);
    onChangeAmount(index, val);
    triggerSwirl(800);
  };

  const titleText =
    lang === 'zh'
      ? '流束漆杯（实验混色）'
      : lang === 'ja'
      ? 'フロー調色ビーカー'
      : 'Pigment Flow Beaker';
  const hintText =
    lang === 'zh'
      ? '上下拖动色柱抽液 · 双击归零'
      : lang === 'ja'
      ? '上下ドラッグで調整・ダブルクリックで0'
      : 'Drag columns up/down · Double-click to zero';

  const mixAnimActive = draggingIndex !== null || swirling;
  const svgW = Math.max(120, Math.round(pipeGeometry.width));
  const svgH = 76;

  return (
    <div className="bp-subcard-lg order-2 xl:order-1 xl:col-span-7 xl:sticky xl:top-[var(--gk-sticky-top,1rem)] xl:self-start min-w-0 overflow-hidden bg-slate-50/85 dark:bg-slate-800/60 rounded-2xl p-3 sm:p-4 border border-slate-200/80 dark:border-slate-700/80 shadow-sm space-y-2.5">
      {/* Header Bar */}
      <div className="bp-dashed-header flex items-center justify-between gap-2 pb-2 border-b border-slate-200/70 dark:border-slate-700/70 flex-wrap">
        <div className="min-w-0">
          <div className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
            <FlaskIcon className="w-4 h-4 text-accent shrink-0" weight="bold" />
            <span>{titleText}</span>
          </div>
          <p className="text-[10px] sm:text-[11px] text-slate-400 dark:text-slate-400 mt-0.5">
            {hintText}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {finalColor && (
            <>
              <button
                type="button"
                onClick={() => triggerSwirl(1000)}
                className="bp-pill px-2.5 py-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:border-accent hover:text-accent transition-colors inline-flex items-center gap-1 cursor-pointer"
                title={lang === 'zh' ? '重新触发漆杯液体扩散搅拌效果' : 'Diffuse & swirl beaker'}
              >
                <ArrowsClockwiseIcon
                  className={`w-3.5 h-3.5 ${swirling ? 'animate-spin' : ''}`}
                  weight="bold"
                />
                <span>{lang === 'zh' ? '搅拌' : lang === 'ja' ? '撹拌' : 'Swirl'}</span>
              </button>
              <button
                type="button"
                onClick={onReset}
                className="bp-pill px-2.5 py-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] font-bold text-slate-500 hover:text-rose-500 transition-colors cursor-pointer"
              >
                {lang === 'zh' ? '重置' : lang === 'ja' ? 'リセット' : 'Reset'}
              </button>
            </>
          )}
        </div>
      </div>

      {headerExtra}

      {baseColors.length === 0 ? (
        <div className="bp-dashed-box py-10 px-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 text-center text-xs text-slate-400 dark:text-slate-500">
          {emptyNotice ||
            (lang === 'zh'
              ? '请先点击上方「+ CMY 三原色」或「添加」加入待混合颜料'
              : 'Add custom colors above to start')}
        </div>
      ) : (
        /* Coupled Stage (0 vertical gap between columns -> flow tubes -> mixing beaker) */
        <div ref={plumbingStageRef} className="w-full space-y-0">
          {/* Upper Stage: Vertical Liquid Pigment Fader Columns */}
          <div className={`grid ${faderGridClass} gap-2 pt-0.5 pb-1 mx-auto w-full`}>
            {baseColors.map((paint, index) => {
              const ratio = mixRatios[index] ?? 0;
              const amount = Math.round(ratio * 100);
              const pct = totalRatio > 0 ? (ratio / totalRatio) * 100 : 0;
              const isActive = ratio > 0.001;
              const isDragging = draggingIndex === index;
              const light = isLightHex(paint.hex);

              return (
                <div
                  key={paint.id}
                  ref={(el) => {
                    colRefs.current[index] = el;
                  }}
                  className="relative flex flex-col items-center gap-1.5 min-w-0"
                >
                  {/* Top % Readout & optional custom remove button */}
                  <div className="flex items-center justify-center gap-1 h-4 w-full">
                    <span
                      className={`font-mono text-[10px] font-extrabold tabular-nums leading-none ${
                        isActive
                          ? 'text-slate-800 dark:text-slate-100'
                          : 'text-slate-400 dark:text-slate-500 font-medium'
                      }`}
                    >
                      {isActive ? `${pct.toFixed(0)}%` : '0%'}
                    </span>
                    {onRemovePigment && (
                      <button
                        type="button"
                        onClick={() => onRemovePigment(index)}
                        className="bp-delete-btn h-3.5 w-3.5 rounded-full bg-slate-200/80 dark:bg-slate-700 text-slate-500 hover:bg-rose-500 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                        title={lang === 'zh' ? '移除此颜色' : 'Remove color'}
                        aria-label={`Remove ${paint.name}`}
                      >
                        <MinusIcon className="w-2.5 h-2.5" weight="bold" />
                      </button>
                    )}
                  </div>

                  {/* Vertical Syringe / Fader Track */}
                  <div
                    role="slider"
                    tabIndex={0}
                    aria-label={`${paint.brand} ${paint.code} ${paint.name}`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={amount}
                    onPointerDown={(e) => {
                      if (e.pointerType === 'mouse' && e.button !== 0) return;
                      e.preventDefault();
                      e.currentTarget.setPointerCapture(e.pointerId);
                      setDraggingIndex(index);
                      updateFromPointerY(e.currentTarget, e.clientY, index);
                    }}
                    onPointerMove={(e) => {
                      if (draggingIndex !== index) return;
                      updateFromPointerY(e.currentTarget, e.clientY, index);
                    }}
                    onPointerUp={(e) => {
                      if (draggingIndex === index) {
                        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                          e.currentTarget.releasePointerCapture(e.pointerId);
                        }
                        setDraggingIndex(null);
                      }
                    }}
                    onPointerCancel={() => setDraggingIndex(null)}
                    onDoubleClick={() => onChangeAmount(index, 0)}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
                        e.preventDefault();
                        onChangeAmount(index, Math.min(100, amount + 5));
                        triggerSwirl(800);
                      } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
                        e.preventDefault();
                        onChangeAmount(index, Math.max(0, amount - 5));
                        triggerSwirl(800);
                      }
                    }}
                    className={`bp-fader-track relative w-full h-32 sm:h-40 rounded-xl border bg-white dark:bg-slate-900 overflow-hidden touch-none select-none cursor-ns-resize transition-shadow ${
                      isDragging
                        ? 'border-accent ring-2 ring-accent/40 shadow-md'
                        : isActive
                        ? 'border-slate-300 dark:border-slate-600 shadow-xs'
                        : 'border-slate-200/80 dark:border-slate-700/80 opacity-90 hover:border-slate-300'
                    }`}
                  >
                    <div className="pointer-events-none absolute inset-x-1.5 top-[25%] border-t border-dashed border-slate-300/65 dark:border-slate-600/50 z-10" />
                    <div className="pointer-events-none absolute inset-x-1.5 top-[50%] border-t border-dashed border-slate-300/65 dark:border-slate-600/50 z-10" />
                    <div className="pointer-events-none absolute inset-x-1.5 top-[75%] border-t border-dashed border-slate-300/65 dark:border-slate-600/50 z-10" />

                    {/* Liquid Fill Column */}
                    <div
                      className="absolute inset-x-0 bottom-0 transition-[height] duration-75 ease-out"
                      style={{
                        height: `${amount}%`,
                        backgroundColor: paint.hex,
                        borderTop: isActive
                          ? `2px solid ${light ? 'rgba(15,23,42,0.45)' : 'rgba(255,255,255,0.65)'}`
                          : 'none',
                        boxShadow: isActive && light ? 'inset 0 0 0 1px rgba(15,23,42,0.16)' : 'none',
                      }}
                    >
                      {isActive && (
                        <div
                          className="mx-auto mt-1 h-1 w-5 rounded-full"
                          style={{
                            backgroundColor: light
                              ? 'rgba(15,23,42,0.35)'
                              : 'rgba(255,255,255,0.65)',
                          }}
                        />
                      )}
                    </div>

                    {!isActive && (
                      <div className="pointer-events-none absolute inset-x-0 bottom-2 flex justify-center">
                        <span
                          className="bp-dot h-3.5 w-3.5 rounded-full border border-slate-300 dark:border-slate-600 shadow-2xs"
                          style={{ backgroundColor: paint.hex }}
                        />
                      </div>
                    )}

                    {isActive && amount >= 18 && (
                      <span
                        className="pointer-events-none absolute bottom-1.5 inset-x-0 text-center font-mono text-[9px] font-black tabular-nums"
                        style={{ color: getContrastColor(paint.hex) }}
                      >
                        {amount}
                      </span>
                    )}
                  </div>

                  {/* Label + Quick +10 Tap Button */}
                  <div className="flex flex-col items-center gap-0.5 w-full">
                    <div className="flex items-center justify-center gap-1 max-w-full">
                      <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 truncate">
                        {shortPigmentName(paint.name)}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onChangeAmount(index, Math.min(100, amount + 10));
                          triggerSwirl(800);
                        }}
                        className="bp-pill h-4 w-4 rounded flex items-center justify-center border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:text-accent hover:border-accent transition-colors cursor-pointer shrink-0"
                        title={lang === 'zh' ? '加 10% 份量' : 'Add +10'}
                        aria-label={`Add ${paint.name}`}
                      >
                        <PlusIcon className="w-2.5 h-2.5" weight="bold" />
                      </button>
                    </div>
                    <span className="font-mono text-[9px] text-slate-400 dark:text-slate-500 leading-none truncate max-w-full">
                      {paint.code}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Middle Stage: Real DOM-Aligned Bezier Flow Tubes seamlessly meeting Beaker Rim */}
          <div className="relative w-full h-[76px] select-none pointer-events-none">
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              preserveAspectRatio="none"
              className="w-full h-full block overflow-visible"
              aria-hidden="true"
            >
              {baseColors.map((paint, index) => {
                const ratio = mixRatios[index] ?? 0;
                const pct = totalRatio > 0 ? (ratio / totalRatio) * 100 : 0;
                const startX =
                  pipeGeometry.centers[index] ??
                  ((index + 0.5) / Math.max(1, baseColors.length)) * svgW;
                const spreadStep = Math.min(12, 64 / Math.max(1, baseColors.length));
                const endX =
                  svgW / 2 + (index - (baseColors.length - 1) / 2) * spreadStep;
                const pathD = `M ${startX.toFixed(1)} 0 C ${startX.toFixed(1)} ${(svgH * 0.54).toFixed(1)}, ${endX.toFixed(1)} ${(svgH * 0.46).toFixed(1)}, ${endX.toFixed(1)} ${svgH + 2}`;
                const isActive = ratio > 0.001;
                const light = isLightHex(paint.hex);
                const streamWidth = isActive
                  ? Math.max(3.5, Math.min(14, 2.5 + (pct / 100) * 13))
                  : 1.25;

                return (
                  <g key={paint.id}>
                    {/* Column Outlet Nozzle Port */}
                    <circle
                      cx={startX}
                      cy={2}
                      r={isActive ? 3 : 2}
                      fill={isActive ? paint.hex : 'currentColor'}
                      className={isActive ? undefined : 'text-slate-300 dark:text-slate-600'}
                      stroke={isActive && light ? 'rgba(15,23,42,0.35)' : 'none'}
                      strokeWidth={1}
                    />

                    {/* Guide Hairline for 0% pigments */}
                    {!isActive && (
                      <path
                        d={pathD}
                        fill="none"
                        stroke="currentColor"
                        className="text-slate-300 dark:text-slate-700"
                        strokeWidth={1.2}
                        strokeDasharray="3 4"
                        opacity={0.7}
                      />
                    )}

                    {/* Active Colored Pigment Stream */}
                    {isActive && (
                      <>
                        {light && (
                          <path
                            d={pathD}
                            fill="none"
                            stroke="rgba(15, 23, 42, 0.32)"
                            strokeWidth={streamWidth + 2}
                            strokeLinecap="round"
                          />
                        )}
                        <path
                          d={pathD}
                          fill="none"
                          stroke={paint.hex}
                          strokeWidth={streamWidth}
                          strokeLinecap="round"
                          opacity={0.94}
                        />
                        <path
                          d={pathD}
                          fill="none"
                          stroke={light ? 'rgba(15, 23, 42, 0.22)' : 'rgba(255, 255, 255, 0.5)'}
                          strokeWidth={Math.max(1.5, streamWidth * 0.35)}
                          strokeDasharray="6 18"
                          strokeLinecap="round"
                          className="gk-flow-stream-dash"
                        />
                      </>
                    )}
                  </g>
                );
              })}

              {/* Center Inlet Manifold Collar sitting flush on Beaker top rim */}
              <rect
                x={svgW / 2 - Math.min(56, baseColors.length * 8)}
                y={svgH - 3}
                width={Math.min(112, baseColors.length * 16)}
                height={5}
                rx={2}
                className="fill-slate-800/80 dark:fill-slate-400/80"
              />
            </svg>
          </div>

          {/* Lower Stage: Calibrated Mixing Beaker Vessel flush with Inlet Manifold */}
          <div className="bp-beaker-vessel relative w-full h-36 sm:h-40 rounded-2xl border-2 border-slate-300/90 dark:border-slate-600 bg-white/85 dark:bg-slate-900/90 overflow-hidden shadow-inner">
            <div className="pointer-events-none absolute left-2 inset-y-3 flex flex-col justify-between z-20 font-mono text-[9px] text-slate-400/90">
              <span>{totalVolume}ml</span>
              <span>{Math.round(totalVolume * 0.65)}ml</span>
              <span>{Math.round(totalVolume * 0.3)}ml</span>
            </div>

            {finalColor && activePigments.length > 0 ? (
              <>
                <div
                  className="absolute inset-x-0 bottom-0 transition-[height,background-color] duration-300 ease-out overflow-hidden"
                  style={{
                    height: `${fillLevelPct}%`,
                    backgroundColor: finalColor,
                    borderTop: `2px solid ${
                      isLightHex(finalColor) ? 'rgba(15,23,42,0.28)' : 'rgba(255,255,255,0.45)'
                    }`,
                  }}
                >
                  {/* Organic Laminar Fluid Plumes & Marbling Ribbons */}
                  <div
                    className="pointer-events-none absolute inset-0 transition-opacity duration-700 ease-out"
                    style={{ opacity: mixAnimActive ? 0.92 : 0.14 }}
                  >
                    <svg
                      viewBox="0 0 800 160"
                      preserveAspectRatio="none"
                      className="gk-beaker-drift-layer w-[112%] -ml-[6%] h-full"
                      aria-hidden="true"
                    >
                      <defs>
                        <filter id={blurFilterId} x="-15%" y="-15%" width="130%" height="130%">
                          <feGaussianBlur stdDeviation="8" />
                        </filter>
                      </defs>
                      <g filter={`url(#${blurFilterId})`}>
                        {liquidPlumes.map((plume) => (
                          <g key={plume.id}>
                            <path
                              d={plume.d}
                              fill="none"
                              stroke={plume.hex}
                              strokeWidth={plume.width}
                              strokeLinecap="round"
                              opacity={0.72}
                            />
                            <ellipse
                              cx={plume.entryX}
                              cy={10}
                              rx={48}
                              ry={18}
                              fill={plume.hex}
                              opacity={0.48}
                            />
                          </g>
                        ))}
                      </g>
                    </svg>
                  </div>

                  {/* Surface Ripple Highlight Wave along Liquid Meniscus */}
                  <div
                    className="gk-beaker-surface-wave pointer-events-none absolute inset-x-0 top-0 h-4 transition-opacity duration-500"
                    style={{
                      opacity: mixAnimActive ? 0.7 : 0.25,
                      background:
                        'radial-gradient(ellipse 42% 90% at 50% 0%, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0) 72%)',
                    }}
                  />
                </div>

                {/* Bottom Vessel Overlay Controls */}
                <div className="absolute inset-x-3 bottom-2.5 z-20 flex items-center justify-between gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => onCopyHex?.(finalColor)}
                    className="bp-pill inline-flex items-center gap-1.5 rounded-full border border-black/15 dark:border-white/20 bg-white/90 dark:bg-slate-900/85 backdrop-blur-md px-2.5 py-1 text-xs font-mono font-bold text-slate-800 dark:text-slate-100 shadow-sm hover:scale-[1.03] active:scale-[0.97] transition-transform cursor-pointer"
                    title={lang === 'zh' ? '点击复制混合色 HEX' : 'Copy mixed HEX'}
                  >
                    <span
                      className="bp-dot h-3 w-3 rounded-full border border-black/20"
                      style={{ backgroundColor: finalColor }}
                    />
                    <span>{finalColor.toUpperCase()}</span>
                    {copiedHex ? (
                      <CheckIcon className="w-3 h-3 text-emerald-500" weight="bold" />
                    ) : (
                      <ClipboardTextIcon className="w-3.5 h-3.5 text-slate-400" />
                    )}
                  </button>

                  <span className="bp-badge rounded-full bg-white/85 dark:bg-slate-900/80 backdrop-blur-md border border-black/10 dark:border-white/15 px-2.5 py-1 font-mono text-[10px] font-bold text-slate-700 dark:text-slate-200">
                    {activePigments.length}{' '}
                    {lang === 'zh' ? '种色母' : lang === 'ja' ? '色混合' : 'pigments'} · {totalVolume}ml
                  </span>
                </div>
              </>
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 text-slate-400 dark:text-slate-500 px-4 text-center">
                <DropIcon className="w-6 h-6 opacity-60" />
                <span className="text-xs font-medium">
                  {lang === 'zh'
                    ? '向上拉起任意色柱（或点击 +），看颜料流束汇入漆杯融合'
                    : lang === 'ja'
                    ? '色柱を上に引き上げて調色ビーカーへ流し込みます'
                    : 'Pull any pigment column up (or tap +) to stream pigments into the beaker'}
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default PigmentFlowBeakerStage;

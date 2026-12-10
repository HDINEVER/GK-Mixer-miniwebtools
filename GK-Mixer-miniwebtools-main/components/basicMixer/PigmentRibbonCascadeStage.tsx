import React, { useMemo, useState } from 'react';
import {
  CheckIcon,
  ClipboardTextIcon,
  DotsSixVerticalIcon,
  DropIcon,
  MinusIcon,
  PlusIcon,
  StackIcon,
  XIcon,
} from '@phosphor-icons/react';
import { BaseColor, Language } from '../../types';
import { getContrastColor, hexToRgb } from '../../utils/colorUtils';

type FinishMode = 'gloss' | 'semi' | 'matte';

interface PigmentRibbonCascadeStageProps {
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

const PigmentRibbonCascadeStage: React.FC<PigmentRibbonCascadeStageProps> = ({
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
  const [finishMode, setFinishMode] = useState<FinishMode>('semi');
  const [uniformity, setUniformity] = useState<number>(100);

  const totalRatio = useMemo(
    () => mixRatios.reduce((acc, r) => acc + r, 0),
    [mixRatios]
  );

  const activePigments = useMemo(() => {
    return baseColors
      .map((paint, index) => {
        const ratio = mixRatios[index] ?? 0;
        const pct = totalRatio > 0 ? (ratio / totalRatio) * 100 : 0;
        return {
          paint,
          index,
          ratio,
          pct,
          ml: (pct * totalVolume) / 100,
        };
      })
      .filter((item) => item.ratio > 0.001);
  }, [baseColors, mixRatios, totalRatio, totalVolume]);

  // While dragging a ribbon, preview a subtle unblended streak transient before easing to uniformity
  const effectiveUniformity = draggingIndex !== null ? Math.min(uniformity, 52) : uniformity;
  const streakVisibility = Math.max(0.06, (100 - effectiveUniformity) / 100);

  // Build proportional angled streak gradient for Band 2 (raw ribbons -> stirred paint)
  const blendStreakBackground = useMemo(() => {
    if (activePigments.length === 0) return 'transparent';
    if (activePigments.length === 1) return activePigments[0].paint.hex;
    const stops: string[] = [];
    let cursor = 0;
    for (const item of activePigments) {
      const start = cursor;
      const mid = cursor + item.pct * 0.55;
      const end = cursor + item.pct;
      stops.push(`${item.paint.hex} ${start.toFixed(1)}%`);
      stops.push(`${finalColor || item.paint.hex} ${mid.toFixed(1)}%`);
      stops.push(`${item.paint.hex} ${end.toFixed(1)}%`);
      cursor = end;
    }
    return `repeating-linear-gradient(118deg, ${stops.join(', ')})`;
  }, [activePigments, finalColor]);

  const updateFromPointerX = (
    el: HTMLDivElement,
    clientX: number,
    index: number
  ) => {
    const rect = el.getBoundingClientRect();
    const clamped = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    onChangeAmount(index, Math.round(clamped * 100));
  };

  const finishOptions: { id: FinishMode; label: string }[] = [
    { id: 'gloss', label: lang === 'zh' ? '亮光' : lang === 'ja' ? 'グロス' : 'Gloss' },
    { id: 'semi', label: lang === 'zh' ? '半光' : lang === 'ja' ? '半光沢' : 'Satin' },
    { id: 'matte', label: lang === 'zh' ? '消光' : lang === 'ja' ? 'つや消し' : 'Matte' },
  ];

  return (
    <div className="bp-subcard-lg order-2 xl:order-1 xl:col-span-7 xl:sticky xl:top-[var(--gk-sticky-top,1rem)] xl:self-start min-w-0 overflow-hidden bg-slate-50/85 dark:bg-slate-800/60 rounded-2xl p-3 sm:p-4 border border-slate-200/80 dark:border-slate-700/80 shadow-sm space-y-3">
      {/* Header Bar */}
      <div className="bp-dashed-header flex items-center justify-between gap-2 pb-2 border-b border-slate-200/70 dark:border-slate-700/70 flex-wrap">
        <div className="min-w-0">
          <div className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
            <StackIcon className="w-4 h-4 text-accent shrink-0" weight="bold" />
            <span>
              {lang === 'zh'
                ? '色带瀑布（三段渐进混色）'
                : lang === 'ja'
                ? 'カラーリボン・カスケード'
                : 'Color Ribbon Cascade'}
            </span>
          </div>
          <p className="text-[10px] sm:text-[11px] text-slate-400 dark:text-slate-400 mt-0.5">
            {lang === 'zh'
              ? '左右拉动色带拉出颜料比例 · 双击单条归零'
              : lang === 'ja'
              ? '色帯を左右に引いて配合・ダブルクリックで0'
              : 'Pull color curtains horizontally · Double-click row to clear'}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
          {/* Spray Finish Simulation Toggle */}
          <div className="bp-segmented inline-flex items-center bg-slate-200/70 dark:bg-slate-800 p-0.5 rounded-xl border border-slate-200/80 dark:border-slate-700/80 text-[11px]">
            {finishOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFinishMode(opt.id)}
                className={`bp-segmented-item px-2 py-0.5 rounded-lg font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  finishMode === opt.id
                    ? 'bp-segmented-item-active bg-white dark:bg-slate-700 text-accent dark:text-white shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {finalColor && (
            <button
              type="button"
              onClick={onReset}
              className="bp-pill px-2.5 py-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] font-bold text-slate-500 hover:text-rose-500 transition-colors cursor-pointer"
            >
              {lang === 'zh' ? '重置' : lang === 'ja' ? 'リセット' : 'Reset'}
            </button>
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
        <div className="space-y-1.5">
          {baseColors.map((paint, index) => {
          const ratio = mixRatios[index] ?? 0;
          const amount = Math.round(ratio * 100);
          const pct = totalRatio > 0 ? (ratio / totalRatio) * 100 : 0;
          const ml = (pct * totalVolume) / 100;
          const isActive = ratio > 0.001;
          const isDragging = draggingIndex === index;
          const light = isLightHex(paint.hex);

          return (
            <div
              key={paint.id}
              className="flex items-center gap-2"
            >
              {/* Pullable Wide Ribbon Track */}
              <div
                role="slider"
                tabIndex={0}
                aria-label={`${paint.brand} ${paint.code} ${paint.name}`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={amount}
                onPointerDown={(e) => {
                  if (e.pointerType === 'mouse' && e.button !== 0) return;
                  if ((e.target as HTMLElement).closest('button')) return;
                  e.preventDefault();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setDraggingIndex(index);
                  updateFromPointerX(e.currentTarget, e.clientX, index);
                }}
                onPointerMove={(e) => {
                  if (draggingIndex !== index) return;
                  updateFromPointerX(e.currentTarget, e.clientX, index);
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
                  if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
                    e.preventDefault();
                    onChangeAmount(index, Math.min(100, amount + 5));
                  } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
                    e.preventDefault();
                    onChangeAmount(index, Math.max(0, amount - 5));
                  }
                }}
                className={`bp-ribbon-track relative isolate flex-1 min-w-0 h-9 sm:h-10 rounded-xl border bg-white dark:bg-slate-900 overflow-hidden touch-none select-none cursor-ew-resize transition-shadow ${
                  isDragging
                    ? 'border-accent ring-2 ring-accent/40 shadow-sm'
                    : isActive
                    ? 'border-slate-300 dark:border-slate-600'
                    : 'border-slate-200/85 dark:border-slate-700/80 hover:border-slate-300'
                }`}
              >
                {/* Pulled Color Curtain (bleeds 1px under border seam & inherits rounded corners so left edge never leaks white) */}
                {amount > 0 && (
                  <div
                    className="absolute -inset-y-px -left-px transition-[width] duration-75 ease-out flex items-center justify-end"
                    style={{
                      width: amount >= 100 ? 'calc(100% + 2px)' : `calc(${amount}% + 1px)`,
                      background: light
                        ? 'linear-gradient(180deg, #FFFFFF 0%, #EEF2F7 100%)'
                        : paint.hex,
                      borderTopLeftRadius: 'inherit',
                      borderBottomLeftRadius: 'inherit',
                      borderTopRightRadius: amount >= 99 ? 'inherit' : undefined,
                      borderBottomRightRadius: amount >= 99 ? 'inherit' : undefined,
                      borderRight:
                        amount < 100
                          ? `2px solid ${light ? 'rgba(15,23,42,0.35)' : 'rgba(255,255,255,0.65)'}`
                          : 'none',
                    }}
                  >
                    {/* Tactile Pull-Tab Handle at leading edge */}
                    {amount >= 6 && (
                      <span
                        className="mr-0.5 flex items-center justify-center opacity-75"
                        style={{ color: getContrastColor(paint.hex) }}
                      >
                        <DotsSixVerticalIcon className="w-3.5 h-3.5" weight="bold" />
                      </span>
                    )}
                  </div>
                )}

                {/* Left Fixed Contrast Identity Pill */}
                <div className="pointer-events-none absolute left-2 inset-y-0 flex items-center z-10">
                  <span className="bp-ribbon-identity inline-flex items-center gap-1.5 rounded-lg bg-white/90 dark:bg-slate-900/85 backdrop-blur-xs border border-black/10 dark:border-white/15 px-2 py-0.5 shadow-2xs">
                    <span
                      className="bp-dot h-2.5 w-2.5 rounded-full border border-black/20 shrink-0"
                      style={{ backgroundColor: paint.hex }}
                    />
                    <span className="text-[11px] font-bold text-slate-800 dark:text-slate-100 whitespace-nowrap">
                      {shortPigmentName(paint.name)}
                    </span>
                    <span className="font-mono text-[9px] text-slate-400 dark:text-slate-400">
                      {paint.code}
                    </span>
                  </span>
                </div>

                {/* Right Live Readout */}
                <div className="pointer-events-none absolute right-2.5 inset-y-0 flex items-center z-10">
                  <span className="bp-ribbon-readout rounded-md bg-white/85 dark:bg-slate-900/80 backdrop-blur-xs border border-black/10 dark:border-white/10 px-1.5 py-0.5 font-mono text-[10px] font-extrabold tabular-nums text-slate-700 dark:text-slate-200">
                    {isActive ? `${pct.toFixed(0)}% · ${ml.toFixed(1)}ml` : '0%'}
                  </span>
                </div>
              </div>

              {/* Quick Stepper - / + */}
              <div className="bp-segmented gk-drop-stepper inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shrink-0 overflow-hidden">
                <button
                  type="button"
                  disabled={amount <= 0}
                  onClick={() => onChangeAmount(index, Math.max(0, amount - 5))}
                  className="h-8 w-6 text-slate-500 hover:text-accent hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-30 flex items-center justify-center transition-colors cursor-pointer"
                  aria-label={`Decrease ${paint.name}`}
                >
                  <MinusIcon className="w-3 h-3" weight="bold" />
                </button>
                <button
                  type="button"
                  disabled={amount >= 100}
                  onClick={() => onChangeAmount(index, Math.min(100, amount + 5))}
                  className="h-8 w-6 border-l border-slate-200 dark:border-slate-700 text-slate-500 hover:text-accent hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-30 flex items-center justify-center transition-colors cursor-pointer"
                  aria-label={`Increase ${paint.name}`}
                >
                  <PlusIcon className="w-3 h-3" weight="bold" />
                </button>
              </div>
              {onRemovePigment && (
                <button
                  type="button"
                  onClick={() => onRemovePigment(index)}
                  className="bp-delete-btn h-6 w-5 rounded-md bg-slate-200/80 dark:bg-slate-700 text-slate-500 hover:bg-rose-500 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  title={lang === 'zh' ? '移除此颜色' : 'Remove color'}
                  aria-label={`Remove ${paint.name}`}
                >
                  <XIcon className="w-3 h-3" weight="bold" />
                </button>
              )}
            </div>
          );
        })}
        </div>
      )}

      {/* Lower Stage: 3-Stage Progressive Mixing Waterfall */}
      <div className="bp-subcard rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-white/80 dark:bg-slate-900/75 p-3 space-y-2.5">
        {/* Waterfall Controls: Stage Header & Blend Uniformity Scrub */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <span className="text-[11px] font-extrabold text-slate-700 dark:text-slate-200">
            {lang === 'zh'
              ? '三段式渐进混色（原始比例 → 搅拌交融 → 喷涂成品）'
              : lang === 'ja'
              ? '3段階プログレッシブ混色（原色比率 → 撹拌融合 → 仕上がり）'
              : '3-Stage Mixing Waterfall (Raw → Stir Blend → Spray Plate)'}
          </span>

          <label className="flex items-center gap-2 text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400">
            <span>{lang === 'zh' ? '搅匀度' : lang === 'ja' ? '撹拌度' : 'Blend'}</span>
            <input
              type="range"
              min={0}
              max={100}
              value={uniformity}
              onChange={(e) => setUniformity(Number(e.target.value))}
              className="w-20 accent-[var(--accent-color)] cursor-pointer"
            />
            <span className="w-8 text-right tabular-nums text-slate-700 dark:text-slate-200">
              {effectiveUniformity}%
            </span>
          </label>
        </div>

        {finalColor && activePigments.length > 0 ? (
          <div className="space-y-2">
            {/* Band 1: Raw Proportional Pigment Strip */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                <span>① {lang === 'zh' ? '原始色母比例带' : 'RAW RATIO STRIP'}</span>
                <span>{activePigments.length} colors</span>
              </div>
              <div className="bp-waterfall-band flex h-7 w-full rounded-xl overflow-hidden border border-slate-300/80 dark:border-slate-700">
                {activePigments.map((item, i) => (
                  <div
                    key={item.paint.id}
                    title={`${item.paint.name} ${item.pct.toFixed(1)}%`}
                    className="h-full flex items-center justify-center transition-[width] duration-150 overflow-hidden"
                    style={{
                      width: `${item.pct}%`,
                      backgroundColor: item.paint.hex,
                      borderLeft:
                        i > 0
                          ? `1px solid ${
                              isLightHex(item.paint.hex)
                                ? 'rgba(15,23,42,0.22)'
                                : 'rgba(255,255,255,0.25)'
                            }`
                          : 'none',
                    }}
                  >
                    {item.pct >= 12 && (
                      <span
                        className="font-mono text-[9px] font-black truncate px-1"
                        style={{ color: getContrastColor(item.paint.hex) }}
                      >
                        {item.pct.toFixed(0)}%
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Band 2: Stirring / Ribbon Transition Band */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                <span>② {lang === 'zh' ? '拉丝交融过渡带' : 'STIRRING TRANSITION'}</span>
                <span>
                  {draggingIndex !== null
                    ? lang === 'zh'
                      ? '实时混入中…'
                      : 'Streaming…'
                    : `${effectiveUniformity}% ${lang === 'zh' ? '均匀度' : 'uniform'}`}
                </span>
              </div>
              <div
                className="bp-waterfall-band relative h-9 w-full rounded-xl overflow-hidden border border-slate-300/80 dark:border-slate-700 transition-colors duration-200"
                style={{ backgroundColor: finalColor }}
              >
                <div
                  className="absolute inset-0 transition-opacity duration-300 ease-out"
                  style={{
                    background: blendStreakBackground,
                    opacity: streakVisibility,
                    filter: `blur(${Math.round(effectiveUniformity / 14)}px)`,
                    transform: 'scale(1.12)',
                  }}
                />
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(90deg, rgba(255,255,255,0.12) 0%, transparent 45%, rgba(0,0,0,0.08) 100%)',
                  }}
                />
              </div>
            </div>

            {/* Band 3: Final Mixed Spray Finish Specimen Plate */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                <span>
                  ③{' '}
                  {lang === 'zh'
                    ? `喷涂成品试板（${finishOptions.find((f) => f.id === finishMode)?.label}）`
                    : `FINAL SPRAY PLATE (${finishMode.toUpperCase()})`}
                </span>
                <span>Mixbox Pigment Physics</span>
              </div>
              <div
                className="bp-waterfall-band bp-waterfall-plate isolate relative h-20 sm:h-24 w-full rounded-xl overflow-hidden border border-black/15 dark:border-white/20 shadow-inner transition-colors duration-200"
                style={{ backgroundColor: finalColor }}
              >
                {/* Surface Finish Simulation Overlay */}
                {finishMode === 'gloss' && (
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(118deg, rgba(255,255,255,0) 18%, rgba(255,255,255,0.42) 32%, rgba(255,255,255,0.08) 40%, rgba(255,255,255,0) 56%, rgba(255,255,255,0.22) 72%, rgba(255,255,255,0) 84%)',
                    }}
                  />
                )}
                {finishMode === 'semi' && (
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(125deg, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0.04) 45%, rgba(0,0,0,0.08) 100%)',
                    }}
                  />
                )}
                {finishMode === 'matte' && (
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'radial-gradient(circle at 30% 25%, rgba(255,255,255,0.06), rgba(0,0,0,0.08) 85%)',
                    }}
                  />
                )}

                {/* Bottom Overlay Actions */}
                <div className="absolute inset-x-2.5 bottom-2.5 z-10 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onCopyHex?.(finalColor)}
                    className="bp-pill bp-plate-chip inline-flex items-center gap-1.5 rounded-full border border-black/15 dark:border-white/20 bg-white/90 dark:bg-slate-900/85 backdrop-blur-md px-2.5 py-1 text-xs font-mono font-bold text-slate-800 dark:text-slate-100 shadow-sm hover:scale-[1.03] active:scale-[0.97] transition-transform cursor-pointer"
                    title={lang === 'zh' ? '点击复制成品 HEX' : 'Copy mixed HEX'}
                  >
                    <span
                      className="bp-dot h-3 w-3 rounded-full border border-black/20"
                      style={{ backgroundColor: finalColor }}
                    />
                    <span>{finalColor.toUpperCase()}</span>
                    {copiedHex ? (
                      <CheckIcon className="w-3 h-3 text-emerald-500" weight="bold" />
                    ) : (
                      <ClipboardTextIcon className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
                    )}
                  </button>

                  <span className="bp-badge bp-plate-chip rounded-full bg-white/85 dark:bg-slate-900/80 backdrop-blur-md border border-black/10 dark:border-white/15 px-2.5 py-1 font-mono text-[10px] font-bold text-slate-700 dark:text-slate-200 shadow-sm">
                    {finishOptions.find((f) => f.id === finishMode)?.label} · {totalVolume}ml
                  </span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="bp-dashed-box flex items-center justify-center gap-2 h-24 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500 px-4 text-center">
            <DropIcon className="w-5 h-5 opacity-60 shrink-0" />
            <span className="text-xs font-medium">
              {lang === 'zh'
                ? '拉出上方任意色带，实时预览三段渐进混色与漆面质感'
                : lang === 'ja'
                ? '上の色帯を引き出して、3段階混色と塗面質感をプレビュー'
                : 'Pull any ribbon above to preview raw ratio, stir blend & finished plate'}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export default PigmentRibbonCascadeStage;

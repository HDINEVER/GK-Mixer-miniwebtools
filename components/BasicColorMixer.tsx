import React, { useRef, useEffect, useState, useMemo } from 'react';
import {
  DropIcon,
  SlidersHorizontalIcon,
  FlaskIcon,
  StackIcon,
  ClipboardTextIcon,
  CheckIcon,
  ArrowRightIcon,
  PaletteIcon,
} from '@phosphor-icons/react';
import { Language, BasicMixerCache, BaseColor } from '../types';
import { rgbToLatent, latentToRgb } from '../utils/mixbox';
import { toDropRatio } from '../utils/dropRatio';
import { hexToRAL } from '../utils/colorUtils';
import DropRatioBar from './DropRatioBar';
import IOSColorSlider from './IOSColorSlider';
import PigmentFlowBeakerStage from './basicMixer/PigmentFlowBeakerStage';
import PigmentRibbonCascadeStage from './basicMixer/PigmentRibbonCascadeStage';
import { translations as uiText } from '../utils/translations';

interface BasicColorMixerProps {
  lang: Language;
  cache?: BasicMixerCache;
  onCacheUpdate?: (cache: BasicMixerCache) => void;
  onNavigateToBrands?: (hex: string) => void;
  onSaveToCustomPalette?: (hex: string) => void;
}

// 8 base colors: 5 Gaia + 3 Process colors
const DEFAULT_BASE_COLORS: BaseColor[] = [
  { id: 'gaia-001', brand: 'Gaia', code: '001', name: '光泽白', hex: '#FFFFFF' },
  { id: 'gaia-002', brand: 'Gaia', code: '002', name: '光泽黑', hex: '#000000' },
  { id: 'gaia-003', brand: 'Gaia', code: '003', name: '光泽红', hex: '#E60012' },
  { id: 'gaia-004', brand: 'Gaia', code: '004', name: '光泽蓝', hex: '#004098' },
  { id: 'gaia-005', brand: 'Gaia', code: '005', name: '光泽黄', hex: '#FFD900' },
  { id: 'process-cyan', brand: 'Process', code: 'C', name: '印刷青', hex: '#00B7EB' },
  { id: 'process-magenta', brand: 'Process', code: 'M', name: '印刷品红', hex: '#FF0090' },
  { id: 'process-yellow', brand: 'Process', code: 'Y', name: '印刷黄', hex: '#FFEF00' },
];

type BasicMixerViewMode = 'ios' | 'flow' | 'ribbon';

const BasicColorMixer: React.FC<BasicColorMixerProps> = ({
  lang,
  cache,
  onCacheUpdate,
  onNavigateToBrands,
  onSaveToCustomPalette,
}) => {
  const [baseColors] = useState<BaseColor[]>(cache?.baseColors ?? DEFAULT_BASE_COLORS);
  const [mixRatios, setMixRatios] = useState<number[]>(
    cache?.mixRatios ?? DEFAULT_BASE_COLORS.map(() => 0)
  );
  const [finalColor, setFinalColor] = useState<string>('');
  const [totalVolume, setTotalVolume] = useState<number>(cache?.totalVolume ?? 20);
  const [dropMultiplier, setDropMultiplier] = useState(1);

  // View mode: 'ribbon' (默认: 色带瀑布) | 'flow' (流束漆杯) | 'ios' (色板模式)
  const [viewMode, setViewMode] = useState<BasicMixerViewMode>('ribbon');

  const [copiedHex, setCopiedHex] = useState(false);
  const handleCopyHex = (hex: string) => {
    if (!hex) return;
    navigator.clipboard?.writeText(hex);
    setCopiedHex(true);
    setTimeout(() => setCopiedHex(false), 1500);
  };

  const [savedToPalette, setSavedToPalette] = useState(false);
  const handleSaveToPalette = () => {
    if (!finalColor) return;
    onSaveToCustomPalette?.(finalColor);
    setSavedToPalette(true);
    setTimeout(() => setSavedToPalette(false), 2000);
  };

  const ralMatch = useMemo(() => (finalColor ? hexToRAL(finalColor) : null), [finalColor]);
  const volumePresets = [10, 20, 30, 40, 50, 60];

  const calculateMixedColor = (ratios: number[]): string => {
    const totalWeight = ratios.reduce((a, b) => a + b, 0);
    if (totalWeight > 0.001) {
      const latentMix = [0, 0, 0, 0, 0, 0, 0];

      for (let j = 0; j < baseColors.length; j++) {
        if (ratios[j] > 0.001) {
          const latent = rgbToLatent(baseColors[j].hex);
          if (latent) {
            const weight = ratios[j] / totalWeight;
            for (let k = 0; k < latent.length; k++) {
              latentMix[k] += latent[k] * weight;
            }
          }
        }
      }

      const mixedRgb = latentToRgb(latentMix);
      if (mixedRgb) {
        const r = mixedRgb[0].toString(16).padStart(2, '0');
        const g = mixedRgb[1].toString(16).padStart(2, '0');
        const b = mixedRgb[2].toString(16).padStart(2, '0');
        return `#${r}${g}${b}`;
      }
    }
    return '';
  };

  // Restore mixed color from cache on mount
  useEffect(() => {
    if (cache?.mixRatios && cache.mixRatios.some((r) => r > 0.001)) {
      const color = calculateMixedColor(cache.mixRatios);
      if (color) {
        setFinalColor(color);
      }
    }
  }, []);

  // Sync cache when volume changes
  useEffect(() => {
    if (onCacheUpdate) {
      onCacheUpdate({
        baseColors,
        mixRatios,
        totalVolume,
      });
    }
  }, [baseColors, totalVolume, onCacheUpdate]);

  const cacheTimerRef = useRef<number | null>(null);
  useEffect(() => {
    return () => {
      if (cacheTimerRef.current !== null) {
        window.clearTimeout(cacheTimerRef.current);
      }
    };
  }, []);

  const handleSliderAmountChange = (index: number, val: number) => {
    const newRatios = [...mixRatios];
    newRatios[index] = Math.max(0, Math.min(100, val)) / 100;
    setMixRatios(newRatios);

    const color = calculateMixedColor(newRatios);
    setFinalColor(color);

    if (onCacheUpdate) {
      if (cacheTimerRef.current !== null) window.clearTimeout(cacheTimerRef.current);
      cacheTimerRef.current = window.setTimeout(() => {
        onCacheUpdate({
          baseColors,
          mixRatios: newRatios,
          totalVolume,
        });
      }, 250);
    }
  };

  const handleReset = () => {
    const zeroRatios = baseColors.map(() => 0);
    setMixRatios(zeroRatios);
    setFinalColor('');
    if (onCacheUpdate) {
      onCacheUpdate({
        baseColors,
        mixRatios: zeroRatios,
        totalVolume,
      });
    }
  };

  const translations = {
    zh: {
      volume: '总量',
      noMix: '拖动左侧色条/滑块开始混色',
    },
    en: {
      volume: 'Total Volume',
      noMix: 'Drag strips or sliders on the left to start mixing',
    },
    ja: {
      volume: '総量',
      noMix: '左のカラーバーを操作して調色を開始',
    },
  };
  const t = translations[lang];

  const totalRatio = mixRatios.reduce((a, b) => a + b, 0);
  const activeItems = baseColors
    .map((color, i) => {
      const percentage = totalRatio > 0 ? (mixRatios[i] / totalRatio) * 100 : 0;
      return { color, percentage, ml: (percentage * totalVolume) / 100 };
    })
    .filter((item) => item.percentage >= 0.1);

  const dropCounts = toDropRatio(activeItems.map((item) => item.percentage));
  const dropParts = activeItems.map((item, index) => ({
    color: item.color.hex,
    name: item.color.name.replace(/^光泽/, ''),
    drops: dropCounts[index] ?? 0,
  }));

  return (
    <div className="flex flex-col gap-3.5 w-full pr-1.5 pb-1.5">
      {/* Header with Title and 3-Mode Interactive Switcher */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
            <DropIcon className="w-5 h-5 text-accent shrink-0" />
            <span>
              {lang === 'zh'
                ? '基础混色台'
                : lang === 'ja'
                ? '基本色調色台'
                : 'Basic Color Mixer'}
            </span>
          </h2>
        </div>

        {/* View Mode Toggle: [ 色带瀑布 ] / [ 流束漆杯 ] / [ 色板模式 ] */}
        <div className="bp-segmented inline-flex bg-slate-100 dark:bg-slate-800 p-0.5 rounded-xl border border-slate-200/60 dark:border-slate-700 text-xs">
          <button
            type="button"
            onClick={() => setViewMode('ribbon')}
            className={`bp-segmented-item px-2.5 sm:px-3 py-1 rounded-lg font-bold transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              viewMode === 'ribbon'
                ? 'bp-segmented-item-active bg-white dark:bg-slate-700 text-accent dark:text-accent-light shadow-sm'
                : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
            }`}
          >
            <StackIcon className="w-3.5 h-3.5 shrink-0" weight="bold" />
            <span>{lang === 'zh' ? '色带瀑布' : lang === 'ja' ? 'リボン滝' : 'Ribbons'}</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('flow')}
            className={`bp-segmented-item px-2.5 sm:px-3 py-1 rounded-lg font-bold transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              viewMode === 'flow'
                ? 'bp-segmented-item-active bg-white dark:bg-slate-700 text-accent dark:text-accent-light shadow-sm'
                : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
            }`}
          >
            <FlaskIcon className="w-3.5 h-3.5 shrink-0" weight="bold" />
            <span>{lang === 'zh' ? '流束漆杯' : lang === 'ja' ? 'フロー漆杯' : 'Flow Cup'}</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('ios')}
            className={`bp-segmented-item px-2.5 sm:px-3 py-1 rounded-lg font-bold transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              viewMode === 'ios'
                ? 'bp-segmented-item-active bg-white dark:bg-slate-700 text-accent dark:text-accent-light shadow-sm'
                : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
            }`}
          >
            <SlidersHorizontalIcon className="w-3.5 h-3.5 shrink-0" />
            <span>{lang === 'zh' ? '色板模式' : lang === 'ja' ? 'スライダー' : 'Sliders'}</span>
          </button>
        </div>
      </div>

      {/* Shared Responsive 7:5 Workbench Layout across all 3 interaction modes */}
      <div className="flex flex-col gap-3.5 w-full xl:grid xl:grid-cols-12 xl:gap-5 xl:items-start">
        {/* Left 7 Cols: Interactive Mixing Stage */}
        {viewMode === 'ios' ? (
          <div className="bp-subcard-lg order-2 xl:order-1 xl:col-span-7 xl:sticky xl:top-[var(--gk-sticky-top,1rem)] xl:self-start min-w-0 overflow-hidden bg-slate-50/80 dark:bg-slate-800/60 rounded-2xl p-3 sm:p-4 border border-slate-200/80 dark:border-slate-700/80 shadow-sm">
            <div className="bp-dashed-header flex items-center justify-between mb-3 pb-2 border-b border-slate-200/60 dark:border-slate-700/60">
              <div className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <DropIcon className="w-4 h-4 text-accent" />
                <span>
                  {lang === 'zh' ? '基础颜料' : lang === 'ja' ? '基本顔料' : 'Basic Pigments'}
                </span>
              </div>
              <span className="bp-badge px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[11px] font-mono font-bold text-slate-500 dark:text-slate-400">
                {lang === 'zh' ? '8色基础系统' : lang === 'ja' ? '8色ベース' : '8-Color System'}
              </span>
            </div>

            <div className="bp-slider-list grid grid-cols-1 divide-y divide-slate-100 dark:divide-slate-700/60">
              {baseColors.map((paint, index) => {
                const ratio = mixRatios[index] ?? 0;
                const pct = totalRatio > 0 ? (ratio / totalRatio) * 100 : 0;
                return (
                  <IOSColorSlider
                    key={paint.id}
                    color={paint.hex}
                    label={paint.name.replace(/^光泽/, '')}
                    subLabel={`${paint.brand} ${paint.code}`}
                    value={Math.round(ratio * 100)}
                    percentageText={pct > 0 ? `${pct.toFixed(0)}%` : undefined}
                    onChange={(val) => handleSliderAmountChange(index, val)}
                  />
                );
              })}
            </div>
          </div>
        ) : viewMode === 'flow' ? (
          <PigmentFlowBeakerStage
            baseColors={baseColors}
            mixRatios={mixRatios}
            finalColor={finalColor}
            totalVolume={totalVolume}
            lang={lang}
            onChangeAmount={handleSliderAmountChange}
            onReset={handleReset}
            onCopyHex={handleCopyHex}
            copiedHex={copiedHex}
          />
        ) : (
          <PigmentRibbonCascadeStage
            baseColors={baseColors}
            mixRatios={mixRatios}
            finalColor={finalColor}
            totalVolume={totalVolume}
            lang={lang}
            onChangeAmount={handleSliderAmountChange}
            onReset={handleReset}
            onCopyHex={handleCopyHex}
            copiedHex={copiedHex}
          />
        )}

        {/* Right 5 Cols: Shared Sticky Result & Formula Dashboard */}
        <div className="contents xl:flex xl:flex-col xl:col-span-5 xl:sticky xl:top-[var(--gk-sticky-top,1rem)] xl:self-start xl:gap-4 xl:order-2 min-w-0">
          {/* Card 1: Mixed Result */}
          <div className="bp-subcard-lg order-1 xl:order-none bg-slate-50/80 dark:bg-slate-800/60 rounded-2xl p-3.5 sm:p-4 border border-slate-200/80 dark:border-slate-700/80 shadow-sm">
            <div className="flex items-center justify-between mb-2.5">
              <div className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <FlaskIcon className="w-4 h-4 text-accent" />
                <span>
                  {lang === 'zh' ? '混合结果' : lang === 'ja' ? 'ミックス結果' : 'Mixed Result'}
                </span>
              </div>
              {finalColor && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="bp-pill px-2 py-0.5 rounded-full text-xs font-bold text-slate-500 hover:text-rose-500 transition-colors cursor-pointer"
                >
                  {lang === 'zh' ? '重置' : lang === 'ja' ? 'リセット' : 'Reset'}
                </button>
              )}
            </div>

            {finalColor ? (
              <div className="space-y-3">
                <div
                  className="bp-mixed-preview w-full h-28 rounded-2xl relative shadow-inner border border-black/10 dark:border-white/10 overflow-hidden"
                  style={{ backgroundColor: finalColor }}
                >
                  <div className="absolute bottom-2.5 left-2.5">
                    <button
                      type="button"
                      onClick={() => handleCopyHex(finalColor)}
                      className="bp-pill bg-white/85 dark:bg-black/70 backdrop-blur-md px-3 py-1 rounded-full text-xs font-mono font-bold text-slate-800 dark:text-slate-100 border border-black/10 dark:border-white/15 shadow-sm hover:scale-105 active:scale-95 transition-transform flex items-center gap-1.5 cursor-pointer"
                      title="点击复制 Hex 色号"
                    >
                      <span>{finalColor.toUpperCase()}</span>
                      <span className="text-[10px] text-slate-400">
                        {copiedHex ? (
                          <span className="inline-flex items-center gap-0.5 text-emerald-500">
                            <CheckIcon className="w-3 h-3" />已复制
                          </span>
                        ) : (
                          <ClipboardTextIcon className="w-3.5 h-3.5 inline-block" />
                        )}
                      </span>
                    </button>
                  </div>
                </div>

                {ralMatch && (
                  <div className="bp-dashed-header flex items-center justify-between text-xs pt-1 px-1 border-t border-slate-200/60 dark:border-slate-700/60">
                    <span className="text-slate-500 dark:text-slate-400 font-medium">
                      {lang === 'zh' ? 'RAL 近似色' : lang === 'ja' ? 'RAL 近似色' : 'RAL Match'}
                    </span>
                    <div className="text-right">
                      <div className="font-bold text-slate-800 dark:text-slate-200">
                        RAL {ralMatch.ral} {ralMatch.name}
                      </div>
                      <div className="font-mono text-[10px] text-slate-400">
                        {ralMatch.hex.toUpperCase()} · LRV {ralMatch.lrv}
                      </div>
                    </div>
                  </div>
                )}

                {onNavigateToBrands && (
                  <button
                    type="button"
                    onClick={() => onNavigateToBrands(finalColor)}
                    className="bp-btn w-full py-2 px-3 rounded-xl bg-slate-100 dark:bg-slate-700/60 hover:bg-accent hover:text-white dark:hover:bg-accent text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors flex items-center justify-center gap-1.5 group active:scale-[0.98] border border-slate-200/60 dark:border-slate-600/60 shadow-xs cursor-pointer whitespace-nowrap"
                  >
                    <span>
                      {lang === 'zh'
                        ? '去近邻查找平替'
                        : lang === 'ja'
                        ? '代替色を探す'
                        : 'Find Brand Alternatives'}
                    </span>
                    <ArrowRightIcon
                      className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5"
                      weight="bold"
                    />
                  </button>
                )}
              </div>
            ) : (
              <div className="bp-dashed-box w-full h-28 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700 flex flex-col items-center justify-center gap-1.5 text-slate-400">
                <DropIcon className="w-8 h-8 opacity-60 text-slate-400" />
                <span className="text-xs px-3 text-center">{t.noMix}</span>
              </div>
            )}
          </div>

          {/* Card 2: Formula Output */}
          <div className="bp-subcard-lg order-3 xl:order-none bg-slate-50/80 dark:bg-slate-800/60 rounded-2xl p-3.5 sm:p-4 border border-slate-200/80 dark:border-slate-700/80 shadow-sm space-y-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <ClipboardTextIcon className="w-4 h-4 text-accent" />
                  <span>
                    {lang === 'zh' ? '配方输出' : lang === 'ja' ? '配合比' : 'Formula Output'}
                  </span>
                </div>
                <div className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-medium text-[11px]">{t.volume || '总量'}:</span>
                  <input
                    type="number"
                    value={totalVolume}
                    onChange={(e) =>
                      setTotalVolume(Math.max(1, Math.min(200, parseInt(e.target.value, 10) || 20)))
                    }
                    className="bp-input w-12 px-1.5 py-0.5 text-xs text-center font-mono font-bold border border-slate-300/80 dark:border-slate-600/80 rounded-lg bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-accent/30 outline-none tabular-nums"
                    min="1"
                    max="200"
                  />
                  <span className="font-mono text-[11px] text-slate-500">ml</span>
                </div>
              </div>

              <div className="bp-segmented p-1 bg-slate-200/60 dark:bg-slate-800/80 rounded-xl grid grid-cols-6 gap-1 shadow-inner">
                {volumePresets.map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setTotalVolume(v)}
                    className={`bp-segmented-item h-8 rounded-lg text-xs font-mono font-bold transition-colors duration-150 active:scale-[0.95] flex items-center justify-center cursor-pointer whitespace-nowrap ${
                      totalVolume === v
                        ? 'bp-segmented-item-active bg-accent text-white shadow-xs ring-1 ring-white/20'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-white/50 dark:hover:bg-slate-700/50'
                    }`}
                  >
                    {v}ml
                  </button>
                ))}
              </div>
            </div>

            {finalColor && activeItems.length > 0 ? (
              <div className="space-y-2.5 pt-1">
                <DropRatioBar
                  parts={dropParts}
                  lang={lang}
                  multiplier={dropMultiplier}
                  onMultiplierChange={setDropMultiplier}
                />
                <div className="space-y-1.5 pt-1 pr-1 pb-1 max-h-[220px] overflow-y-auto no-scrollbar">
                  {activeItems.map((item, index) => (
                    <div
                      key={item.color.id}
                      className="bp-subcard flex items-center justify-between text-xs p-2 rounded-xl bg-white/80 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/60 shadow-2xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div
                          className="bp-dot w-4 h-4 rounded-full border border-black/15 shadow-sm flex-shrink-0"
                          style={{ backgroundColor: item.color.hex }}
                        />
                        <span className="font-semibold text-slate-700 dark:text-slate-200 truncate">
                          {item.color.name.replace(/^光泽/, '')}
                        </span>
                        <span className="font-mono text-[10px] text-slate-400 truncate">
                          {item.color.code}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 font-mono flex-shrink-0">
                        {dropCounts[index] ? (
                          <span className="font-bold text-accent dark:text-accent-light text-[11px]">
                            {dropCounts[index] * dropMultiplier}
                            {uiText[lang].dropUnit} ·{' '}
                          </span>
                        ) : null}
                        <span className="font-bold text-slate-800 dark:text-slate-100">
                          {item.ml.toFixed(1)}ml
                        </span>
                        <span className="text-slate-400 text-[10px]">
                          ({item.percentage.toFixed(1)}%)
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="bp-dashed-header pt-2 border-t border-slate-200/60 dark:border-slate-700/60">
                  <button
                    type="button"
                    onClick={handleSaveToPalette}
                    className={`bp-btn w-full py-2 px-3 rounded-xl text-xs font-bold transition-colors duration-150 flex items-center justify-center gap-1.5 active:scale-[0.98] shadow-sm cursor-pointer whitespace-nowrap ${
                      savedToPalette
                        ? 'bg-emerald-500 text-white shadow-emerald-500/25'
                        : 'bg-accent hover:bg-accent-hover text-white shadow-accent/20'
                    }`}
                  >
                    {savedToPalette ? (
                      <>
                        <CheckIcon className="w-4 h-4" weight="bold" />
                        <span>
                          {lang === 'zh'
                            ? '已存入自选调色盘'
                            : lang === 'ja'
                            ? '保存しました'
                            : 'Saved to Custom Palette'}
                        </span>
                      </>
                    ) : (
                      <>
                        <PaletteIcon className="w-4 h-4" weight="bold" />
                        <span>
                          {lang === 'zh'
                            ? '保存到自选调色盘'
                            : lang === 'ja'
                            ? 'カスタムパレットに保存'
                            : 'Save to Custom Palette'}
                        </span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <div className="bp-dashed-box py-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 text-center text-xs text-slate-400 dark:text-slate-500">
                {t.noMix}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BasicColorMixer;

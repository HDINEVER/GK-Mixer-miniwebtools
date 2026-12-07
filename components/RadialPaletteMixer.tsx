import React, { useCallback, useEffect, useRef, useState, useMemo } from 'react';
import {
  SlidersHorizontalIcon,
  StackIcon,
  FlaskIcon,
  ClipboardTextIcon,
  CheckIcon,
  PaletteIcon,
  PlusIcon,
  EyedropperIcon,
  ArrowRightIcon,
} from '@phosphor-icons/react';
import {
  BaseColor,
  CatalogPaint,
  ColorData,
  Language,
  RadialMixerCache,
  SliderState,
} from '../types';
import { mixboxMultiBlend, hexToRAL, findNearestPaints } from '../utils/colorUtils';
import { translations } from '../utils/translations';
import { toDropRatio } from '../utils/dropRatio';
import DropRatioBar from './DropRatioBar';
import BrandMatchPanel from './BrandMatchPanel';
import IOSColorSlider from './IOSColorSlider';
import PigmentFlowBeakerStage from './basicMixer/PigmentFlowBeakerStage';
import PigmentRibbonCascadeStage from './basicMixer/PigmentRibbonCascadeStage';

interface RadialPaletteMixerProps {
  targetColor: ColorData | null;
  availableColors: ColorData[];
  lang: Language;
  onAddColors?: (colors: string[]) => void;
  cache?: RadialMixerCache;
  onCacheUpdate?: (cache: RadialMixerCache) => void;
  onAssignCatalogPaint?: (paint: CatalogPaint) => void;
  onNavigateToBrands?: (hex: string) => void;
}

type CustomMixerViewMode = 'ribbon' | 'flow' | 'ios';

const RadialPaletteMixer: React.FC<RadialPaletteMixerProps> = ({
  targetColor,
  availableColors,
  lang,
  onAddColors,
  cache,
  onCacheUpdate,
  onAssignCatalogPaint,
  onNavigateToBrands,
}) => {
  const [sliders, setSliders] = useState<SliderState[]>(cache?.sliders ?? []);
  const [cmyAdded, setCmyAdded] = useState(cache?.cmyAdded ?? false);
  const [bwAdded, setBwAdded] = useState(cache?.bwAdded ?? false);

  const mixedColor = useMemo(() => {
    const activeSliders = sliders.filter((s) => s.weight > 0.0001);
    if (activeSliders.length === 0) return '';
    return mixboxMultiBlend(
      activeSliders.map((s) => ({
        hex: s.color,
        weight: s.weight,
      }))
    );
  }, [sliders]);

  const [targetVolume, setTargetVolume] = useState<number>(cache?.targetVolume ?? 20);
  const [dropMultiplier, setDropMultiplier] = useState(1);
  const cacheTimerRef = useRef<number | null>(null);
  const slidersInitializedRef = useRef<boolean>(
    Boolean(cache?.sliders && cache.sliders.length > 0)
  );

  // View mode: 'ribbon' (默认: 色带瀑布) | 'flow' (流束漆杯) | 'ios' (色板模式)
  const [viewMode, setViewMode] = useState<CustomMixerViewMode>('ribbon');

  const [copiedHex, setCopiedHex] = useState(false);
  const handleCopyHex = (hex: string) => {
    if (!hex) return;
    navigator.clipboard?.writeText(hex);
    setCopiedHex(true);
    setTimeout(() => setCopiedHex(false), 1500);
  };

  const ralMatch = useMemo(() => (mixedColor ? hexToRAL(mixedColor) : null), [mixedColor]);
  const volumePresets = [10, 20, 30, 40, 50, 60];

  const colorInputRef = useRef<HTMLInputElement>(null);
  const [pickerColor, setPickerColor] = useState<string>('#FF5500');

  const paintNameCache = useRef<
    Map<string, { name: string; hex: string; primary: string; sub: string }>
  >(new Map());

  const getPaintDisplayName = useCallback(
    (hex: string): { name: string; hex: string; primary: string; sub: string } => {
      const upper = hex.toUpperCase();
      const cached = paintNameCache.current.get(upper);
      if (cached) return cached;

      let name = '';
      if (upper === '#FFFFFF') name = '白';
      else if (upper === '#000000') name = '黑';
      else if (upper === '#E60012') name = '红';
      else if (upper === '#004098') name = '蓝';
      else if (upper === '#FFD900') name = '黄';
      else if (upper === '#00B7EB') name = '色源青';
      else if (upper === '#FF0090') name = '色源品红';
      else if (upper === '#FFEF00') name = '色源黄';
      else if (targetColor && targetColor.hex.toUpperCase() === upper && targetColor.assignedPaint) {
        name = targetColor.assignedPaint.name;
      } else {
        const nearest = findNearestPaints(hex, 1);
        if (nearest && nearest.length > 0) {
          name = nearest[0].name.replace(/^光泽/, '');
        } else {
          name = lang === 'zh' ? '自选色' : lang === 'ja' ? 'カスタム' : 'Custom';
        }
      }

      let primary = name;
      let sub = hex;
      if (name.includes(' / ')) {
        const parts = name.split(' / ');
        primary = parts[0].trim();
        sub = parts.slice(1).join(' / ').trim();
      } else if (name !== '白' && name !== '黑') {
        sub = hex;
      }

      const item = { name, hex, primary, sub };
      paintNameCache.current.set(upper, item);
      return item;
    },
    [targetColor, lang]
  );

  const handleAddCustomColor = (hex: string) => {
    if (!hex) return;
    const normalized = hex.toUpperCase();
    if (sliders.some((s) => s.color.toUpperCase() === normalized)) {
      return;
    }
    const newSlider: SliderState = {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      color: normalized,
      angle: 0,
      position: 0.2,
      weight: 0.2,
      scale: 1.0,
    };
    const nextSliders = [...sliders, newSlider];
    const step = (2 * Math.PI) / (nextSliders.length || 1);
    nextSliders.forEach((s, idx) => {
      s.angle = idx * step;
    });
    setSliders(nextSliders);
  };

  const handleRemoveSlider = (id: string) => {
    const nextSliders = sliders.filter((s) => s.id !== id);
    const step = (2 * Math.PI) / (nextSliders.length || 1);
    nextSliders.forEach((s, idx) => {
      s.angle = idx * step;
    });
    setSliders(nextSliders);
  };

  const handleSliderWeightChange = (index: number, val: number) => {
    setSliders((prev) => {
      const next = [...prev];
      const weight = Math.max(0, Math.min(100, val)) / 100;
      if (!next[index]) return prev;
      next[index] = {
        ...next[index],
        position: weight,
        weight,
      };
      return next;
    });
  };

  const handleAddCMY = () => {
    const cmyColors = ['#00B7EB', '#FF0090', '#FFEF00'];
    const toAdd = cmyColors.filter(
      (c) => !sliders.some((s) => s.color.toUpperCase() === c)
    );
    if (toAdd.length > 0) {
      const newSliders: SliderState[] = toAdd.map((c, i) => ({
        id: `cmy-${Date.now()}-${i}`,
        color: c,
        angle: 0,
        position: 0,
        weight: 0,
        scale: 1.0,
      }));
      const nextSliders = [...sliders, ...newSliders];
      const step = (2 * Math.PI) / (nextSliders.length || 1);
      nextSliders.forEach((s, idx) => {
        s.angle = idx * step;
      });
      setSliders(nextSliders);
    }
    setCmyAdded(true);
    setTimeout(() => setCmyAdded(false), 2000);
    onAddColors?.(cmyColors);
  };

  const handleAddBW = () => {
    const bwColors = ['#000000', '#FFFFFF'];
    const toAdd = bwColors.filter(
      (c) => !sliders.some((s) => s.color.toUpperCase() === c)
    );
    if (toAdd.length > 0) {
      const newSliders: SliderState[] = toAdd.map((c, i) => ({
        id: `bw-${Date.now()}-${i}`,
        color: c,
        angle: 0,
        position: 0,
        weight: 0,
        scale: 1.0,
      }));
      const nextSliders = [...sliders, ...newSliders];
      const step = (2 * Math.PI) / (nextSliders.length || 1);
      nextSliders.forEach((s, idx) => {
        s.angle = idx * step;
      });
      setSliders(nextSliders);
    }
    setBwAdded(true);
    setTimeout(() => setBwAdded(false), 2000);
    onAddColors?.(bwColors);
  };

  const handleClearAll = () => {
    setSliders([]);
    setCmyAdded(false);
    setBwAdded(false);
  };

  const handleReset = () => {
    setSliders((prev) =>
      prev.map((s) => ({
        ...s,
        position: 0.0,
        weight: 0.0,
        scale: 1.0,
      }))
    );
  };

  const t = translations[lang];
  const prevAvailableColorsRef = useRef<string>('');

  // Initialize sliders when available colors change (only if not restored from cache)
  useEffect(() => {
    if (availableColors.length === 0) {
      if (sliders.length > 0) {
        setSliders([]);
        setCmyAdded(false);
        setBwAdded(false);
        slidersInitializedRef.current = false;
      }
      return;
    }

    const newColorSignature = availableColors
      .slice(0, 19)
      .map((c) => c.id)
      .sort()
      .join(',');

    if (slidersInitializedRef.current && sliders.length > 0) {
      const currentPaletteIds = sliders
        .filter((s) => !s.id.startsWith('cmy-') && !s.id.startsWith('bw-'))
        .map((s) => s.id)
        .sort()
        .join(',');

      if (
        currentPaletteIds === newColorSignature ||
        prevAvailableColorsRef.current === newColorSignature
      ) {
        prevAvailableColorsRef.current = newColorSignature;
        return;
      }
    }

    prevAvailableColorsRef.current = newColorSignature;

    const numColors = Math.min(availableColors.length, 19);
    const step = (2 * Math.PI) / numColors;

    const initialSliders: SliderState[] = availableColors.slice(0, numColors).map((color, i) => ({
      id: color.id,
      color: color.hex,
      angle: i * step,
      position: 0.0,
      weight: 0.0,
      scale: 1.0,
    }));

    setSliders(initialSliders);
    setCmyAdded(false);
    setBwAdded(false);
    slidersInitializedRef.current = true;
  }, [availableColors]);

  useEffect(() => {
    if (!onCacheUpdate || !slidersInitializedRef.current) return;
    if (cacheTimerRef.current !== null) window.clearTimeout(cacheTimerRef.current);
    cacheTimerRef.current = window.setTimeout(() => {
      onCacheUpdate({
        sliders,
        cmyAdded,
        bwAdded,
        targetVolume,
      });
    }, 250);
    return () => {
      if (cacheTimerRef.current !== null) window.clearTimeout(cacheTimerRef.current);
    };
  }, [sliders, cmyAdded, bwAdded, targetVolume, onCacheUpdate]);

  const customBaseColors: BaseColor[] = useMemo(
    () =>
      sliders.map((s) => {
        const info = getPaintDisplayName(s.color);
        return {
          id: s.id,
          brand: info.sub && info.sub !== s.color ? info.sub : 'Custom',
          code: s.color.toUpperCase(),
          name: info.primary || info.name,
          hex: s.color,
        };
      }),
    [sliders, getPaintDisplayName]
  );

  const customMixRatios = useMemo(() => sliders.map((s) => s.weight ?? 0), [sliders]);

  const volumes = useMemo(() => {
    const active = sliders.filter((s) => s.weight > 0.0001);
    const totalW = active.reduce((sum, s) => sum + s.weight, 0);
    if (totalW <= 0) return [];
    return active
      .map((s) => {
        const pct = (s.weight / totalW) * 100;
        return {
          color: availableColors.find((c) => c.id === s.id)?.hex || s.color,
          hex: s.color,
          percentage: pct,
          volume: (pct / 100) * targetVolume,
        };
      })
      .sort((a, b) => b.percentage - a.percentage);
  }, [sliders, availableColors, targetVolume]);

  const dropCounts = toDropRatio(volumes.map((vol) => vol.volume || vol.percentage));
  const dropParts = volumes.map((vol, index) => ({
    color: vol.hex,
    name:
      availableColors
        .find((color) => color.hex.toUpperCase() === vol.hex.toUpperCase())
        ?.hex.replace('#', '') ?? vol.hex.replace('#', ''),
    drops: dropCounts[index] ?? 0,
  }));

  const customPaletteToolbar = (
    <div className="space-y-2 pb-1">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleAddCMY}
            className="bp-btn px-2.5 py-1 text-xs font-bold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors flex items-center gap-1 active:scale-95 shadow-xs cursor-pointer whitespace-nowrap"
          >
            <PlusIcon className="w-3.5 h-3.5" weight="bold" />
            <span>{lang === 'zh' ? 'CMY 三原色' : lang === 'ja' ? 'CMY 三原色' : 'CMY'}</span>
          </button>

          <button
            type="button"
            onClick={handleAddBW}
            className="bp-btn px-2.5 py-1 text-xs font-bold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors flex items-center gap-1 active:scale-95 shadow-xs cursor-pointer whitespace-nowrap"
          >
            <PlusIcon className="w-3.5 h-3.5" weight="bold" />
            <span>{lang === 'zh' ? '黑白' : lang === 'ja' ? '白黒' : 'B & W'}</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => colorInputRef.current?.click()}
            className="bp-pill flex items-center gap-1 px-2.5 py-1 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors text-xs font-bold text-slate-700 dark:text-slate-200 shadow-sm active:scale-95 cursor-pointer whitespace-nowrap"
          >
            <EyedropperIcon className="w-3.5 h-3.5 text-accent flex-shrink-0" weight="bold" />
            <span>{lang === 'zh' ? '拾色' : lang === 'ja' ? '色選択' : 'Pick'}</span>
          </button>

          <button
            type="button"
            onClick={() => colorInputRef.current?.click()}
            className="bp-pill-active flex items-center gap-1 px-3 py-1 rounded-full bg-accent hover:bg-accent-hover text-white font-bold text-xs shadow-sm active:scale-95 transition-colors cursor-pointer whitespace-nowrap"
          >
            <PlusIcon className="w-3.5 h-3.5" weight="bold" />
            <span>{lang === 'zh' ? '添加' : lang === 'ja' ? '追加' : 'Add'}</span>
          </button>
        </div>
      </div>

      {availableColors && availableColors.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 pr-1">
          <span className="text-[10px] text-slate-400 whitespace-nowrap">
            {lang === 'zh' ? '取色点:' : 'Extracted:'}
          </span>
          {availableColors.slice(0, 6).map((c) => {
            const exists = sliders.some((s) => s.color.toUpperCase() === c.hex.toUpperCase());
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => handleAddCustomColor(c.hex)}
                disabled={exists}
                className={`bp-swatch w-5 h-5 rounded-full border border-black/15 shadow-sm flex items-center justify-center transition-transform cursor-pointer shrink-0 ${
                  exists ? 'opacity-40 cursor-default' : 'hover:scale-110 active:scale-95'
                }`}
                style={{ backgroundColor: c.hex }}
                title={exists ? '已添加' : `点击添加 ${c.hex}`}
              >
                {!exists && <PlusIcon className="w-2.5 h-2.5 text-white" weight="bold" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );

  const emptyCustomNotice =
    lang === 'zh'
      ? '已选颜色会出现在这里。可点击「+ CMY 三原色」或使用上方拾色器添加颜色。'
      : lang === 'ja'
      ? '選択した色がここに表示されます。「+ CMY」または上の色選択から追加してください。'
      : 'Selected colors will appear here. Tap + CMY or use the picker to add colors.';

  return (
    <div className="w-full max-w-full flex flex-col justify-start pr-1.5 pb-1.5 space-y-3">
      <input
        ref={colorInputRef}
        type="color"
        value={pickerColor}
        onChange={(e) => {
          setPickerColor(e.target.value);
          handleAddCustomColor(e.target.value);
        }}
        className="sr-only"
        aria-label="拾色器"
      />

      {/* Top Header with Title and 3-Mode Switcher */}
      <div className="bp-dashed-header flex items-center justify-between gap-2 flex-wrap w-full pb-2 border-b border-slate-100 dark:border-slate-800">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
            <PaletteIcon className="w-5 h-5 text-accent shrink-0" />
            <span>
              {lang === 'zh'
                ? '自选调色盘'
                : lang === 'ja'
                ? 'カスタム調色盤'
                : 'Custom Color Mixer'}
            </span>
          </h2>
        </div>

        {/* View Mode Toggle: [ 色带瀑布 ] / [ 流束漆杯 ] / [ 色板模式 ] */}
        <div className="bp-segmented inline-flex bg-slate-100 dark:bg-slate-800 p-0.5 rounded-xl border border-slate-200/60 dark:border-slate-700 text-xs shadow-xs">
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

      {/* Shared Responsive 7:5 Workbench Layout across all 3 modes */}
      <div className="flex flex-col gap-3.5 w-full xl:grid xl:grid-cols-12 xl:gap-5 xl:items-start">
        {viewMode === 'ribbon' ? (
          <PigmentRibbonCascadeStage
            baseColors={customBaseColors}
            mixRatios={customMixRatios}
            finalColor={mixedColor}
            totalVolume={targetVolume}
            lang={lang}
            onChangeAmount={handleSliderWeightChange}
            onReset={handleReset}
            onCopyHex={handleCopyHex}
            copiedHex={copiedHex}
            headerExtra={customPaletteToolbar}
            onRemovePigment={(idx) => sliders[idx] && handleRemoveSlider(sliders[idx].id)}
            emptyNotice={emptyCustomNotice}
          />
        ) : viewMode === 'flow' ? (
          <PigmentFlowBeakerStage
            baseColors={customBaseColors}
            mixRatios={customMixRatios}
            finalColor={mixedColor}
            totalVolume={targetVolume}
            lang={lang}
            onChangeAmount={handleSliderWeightChange}
            onReset={handleReset}
            onCopyHex={handleCopyHex}
            copiedHex={copiedHex}
            headerExtra={customPaletteToolbar}
            onRemovePigment={(idx) => sliders[idx] && handleRemoveSlider(sliders[idx].id)}
            emptyNotice={emptyCustomNotice}
          />
        ) : (
          <div className="bp-subcard-lg order-2 xl:order-1 xl:col-span-7 xl:sticky xl:top-[var(--gk-sticky-top,1rem)] xl:self-start min-w-0 bg-slate-50/80 dark:bg-slate-800/60 rounded-2xl p-3.5 sm:p-5 border border-slate-200/80 dark:border-slate-700/80 shadow-sm space-y-3">
            <div className="bp-dashed-header flex items-center justify-between flex-wrap gap-2 pb-2 border-b border-slate-200/60 dark:border-slate-700/60">
              <div className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <PaletteIcon className="w-4 h-4 text-accent" />
                <span>{lang === 'zh' ? '自选颜色' : lang === 'ja' ? '選択色' : 'Custom Colors'}</span>
              </div>
            </div>

            {customPaletteToolbar}

            {sliders.length > 0 ? (
              <div className="bp-slider-list divide-y divide-slate-100 dark:divide-slate-700/60 pt-1">
                {(() => {
                  const totalWeight = sliders.reduce((sum, s) => sum + (s.weight || 0), 0);
                  return sliders.map((s, index) => {
                    const info = getPaintDisplayName(s.color);
                    const pct = totalWeight > 0 ? ((s.weight || 0) / totalWeight) * 100 : 0;
                    return (
                      <IOSColorSlider
                        key={s.id}
                        color={s.color}
                        label={info.primary || info.name}
                        subLabel={info.sub || s.color}
                        value={Math.round((s.weight ?? 0) * 100)}
                        percentageText={pct > 0 ? `${pct.toFixed(0)}%` : undefined}
                        onChange={(val) => handleSliderWeightChange(index, val)}
                        onRemove={() => handleRemoveSlider(s.id)}
                      />
                    );
                  });
                })()}
              </div>
            ) : (
              <div className="bp-dashed-box py-6 px-3 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 text-center text-xs text-slate-400 dark:text-slate-500">
                {emptyCustomNotice}
              </div>
            )}
          </div>
        )}

        {/* Right 5 Cols: Shared Sticky Result & Recipe Dashboard */}
        <div className="contents xl:flex xl:flex-col xl:col-span-5 xl:sticky xl:top-[var(--gk-sticky-top,1rem)] xl:self-start xl:gap-5 xl:order-2 min-w-0">
          {/* Card 1: Mixed Result */}
          <div className="bp-subcard-lg order-1 xl:order-none bg-slate-50/80 dark:bg-slate-800/60 rounded-2xl p-3.5 sm:p-4 border border-slate-200/80 dark:border-slate-700/80 shadow-sm">
            <div className="flex items-center justify-between mb-2.5">
              <div className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <FlaskIcon className="w-4 h-4 text-accent" />
                <span>
                  {lang === 'zh' ? '混合结果' : lang === 'ja' ? 'ミックス結果' : 'Mixed Result'}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {sliders.length > 0 && (
                  <button
                    type="button"
                    onClick={handleReset}
                    className="bp-pill px-2 py-0.5 rounded-full text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
                  >
                    {lang === 'zh' ? '归零' : lang === 'ja' ? 'ゼロ' : 'Zero'}
                  </button>
                )}
                {sliders.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearAll}
                    className="bp-pill px-2 py-0.5 rounded-full text-xs font-bold text-rose-500 hover:text-rose-700 transition-colors cursor-pointer"
                  >
                    {lang === 'zh' ? '清空' : lang === 'ja' ? 'クリア' : 'Clear'}
                  </button>
                )}
              </div>
            </div>

            {mixedColor ? (
              <div className="space-y-3">
                <div
                  className="bp-mixed-preview w-full h-28 rounded-2xl relative shadow-inner border border-black/10 dark:border-white/10 overflow-hidden"
                  style={{ backgroundColor: mixedColor }}
                >
                  <div className="absolute bottom-2.5 left-2.5">
                    <button
                      type="button"
                      onClick={() => handleCopyHex(mixedColor)}
                      className="bp-pill bg-white/85 dark:bg-black/70 backdrop-blur-md px-3 py-1 rounded-full text-xs font-mono font-bold text-slate-800 dark:text-slate-100 border border-black/10 dark:border-white/15 shadow-sm hover:scale-105 active:scale-95 transition-transform flex items-center gap-1.5 cursor-pointer"
                      title="点击复制 Hex 色号"
                    >
                      <span>{mixedColor.toUpperCase()}</span>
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

                <div className="bp-dashed-header flex flex-col gap-1.5 pt-1 px-1 border-t border-slate-200/60 dark:border-slate-700/60">
                  {ralMatch && (
                    <div className="flex items-center justify-between text-xs">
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

                  {targetColor && (
                    <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100 dark:border-slate-700/40">
                      <span className="text-slate-400 font-medium">
                        {lang === 'zh' ? '比对目标' : lang === 'ja' ? '目標色' : 'Target'}:
                      </span>
                      <div className="flex items-center gap-1.5 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                        <span
                          className="bp-dot w-3 h-3 rounded-full border border-black/15 shadow-sm"
                          style={{ backgroundColor: targetColor.hex }}
                        />
                        <span>{targetColor.hex}</span>
                      </div>
                    </div>
                  )}
                </div>

                {onNavigateToBrands && mixedColor && (
                  <button
                    type="button"
                    onClick={() => onNavigateToBrands(mixedColor)}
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
                <PaletteIcon className="w-8 h-8 opacity-60 text-slate-400" />
                <span className="text-xs px-3 text-center">
                  {sliders.length === 0
                    ? lang === 'zh'
                      ? '点击左侧「＋ 添加」或「+ CMY 三原色」添加颜色'
                      : 'Add colors on the left to start'
                    : lang === 'zh'
                    ? '拉动左侧色带或色柱开始混色'
                    : 'Drag ribbons or columns to mix'}
                </span>
              </div>
            )}
          </div>

          {/* Card 2: Mixing Recipe */}
          <div className="bp-subcard-lg order-3 xl:order-none bg-slate-50/80 dark:bg-slate-800/60 rounded-2xl p-3.5 sm:p-4 border border-slate-200/80 dark:border-slate-700/80 shadow-sm space-y-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <ClipboardTextIcon className="w-4 h-4 text-accent" />
                  <span>
                    {lang === 'zh' ? '混合配方' : lang === 'ja' ? '配合比' : 'Mixing Recipe'}
                  </span>
                </div>
                <div className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-medium text-[11px]">
                    {lang === 'zh' ? '总量' : lang === 'ja' ? '目標量' : 'Total'}:
                  </span>
                  <input
                    type="number"
                    value={targetVolume}
                    onChange={(e) =>
                      setTargetVolume(Math.max(1, Math.min(200, parseInt(e.target.value, 10) || 20)))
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
                    onClick={() => setTargetVolume(v)}
                    className={`bp-segmented-item h-8 rounded-lg text-xs font-mono font-bold transition-colors duration-150 active:scale-[0.95] flex items-center justify-center cursor-pointer whitespace-nowrap ${
                      targetVolume === v
                        ? 'bp-segmented-item-active bg-accent text-white shadow-xs ring-1 ring-white/20'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-white/50 dark:hover:bg-slate-700/50'
                    }`}
                  >
                    {v}ml
                  </button>
                ))}
              </div>
            </div>

            {volumes.length > 0 && mixedColor ? (
              <div className="space-y-2.5 pt-1">
                <DropRatioBar
                  parts={dropParts}
                  lang={lang}
                  multiplier={dropMultiplier}
                  onMultiplierChange={setDropMultiplier}
                />
                <div className="space-y-1.5 pt-1 pr-1 pb-1 max-h-[220px] overflow-y-auto no-scrollbar">
                  {volumes.map((vol, index) => {
                    const info = getPaintDisplayName(vol.hex);
                    return (
                      <div
                        key={index}
                        className="bp-subcard flex items-center justify-between text-xs p-2 rounded-xl bg-white/80 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/60 shadow-2xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <div
                            className="bp-dot w-4 h-4 rounded-full border border-black/15 shadow-sm flex-shrink-0"
                            style={{ backgroundColor: vol.hex }}
                          />
                          <span className="font-semibold text-slate-700 dark:text-slate-200 truncate">
                            {info.name}
                          </span>
                          <span className="font-mono text-[10px] text-slate-400 truncate">
                            {vol.hex}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 font-mono flex-shrink-0">
                          {dropCounts[index] ? (
                            <span className="font-bold text-accent dark:text-accent-light text-[11px]">
                              {dropCounts[index] * dropMultiplier}
                              {t.dropUnit} ·{' '}
                            </span>
                          ) : null}
                          <span className="font-bold text-slate-800 dark:text-slate-100">
                            {vol.volume.toFixed(1)}ml
                          </span>
                          <span className="text-slate-400 text-[10px]">
                            ({vol.percentage.toFixed(1)}%)
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="bp-dashed-header pt-2 border-t border-slate-200/60 dark:border-slate-700/60">
                  <BrandMatchPanel
                    hex={mixedColor}
                    lang={lang}
                    compact
                    assignedId={targetColor?.assignedPaint?.id}
                    hasSamplePoint={
                      typeof targetColor?.sampleX === 'number' &&
                      typeof targetColor?.sampleY === 'number'
                    }
                    onAssignCatalog={onAssignCatalogPaint}
                  />
                </div>
              </div>
            ) : (
              <div className="bp-dashed-box py-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 text-center text-xs text-slate-400 dark:text-slate-500">
                {lang === 'zh' ? '暂无混合配方' : 'No active formula'}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default RadialPaletteMixer;

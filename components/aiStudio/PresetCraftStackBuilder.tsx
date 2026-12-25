import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { FloatingSwatchNode } from "../../types";
import {
  AiPresetStyle,
  AiPresetSubStyle,
  DETAIL_CRAFT_OPTIONS,
  DetailCraftId,
  LIGHTING_POS_OPTIONS,
  LightingPosId,
  PRIMER_TONE_OPTIONS,
  PrimerToneId,
  STUDIO_BG_OPTIONS,
  SURFACE_FINISH_OPTIONS,
  StudioBgId,
  SurfaceFinishId,
  toStyleThumbUrl,
} from "../../utils/aiPaintStudio";
import {
  ArrowCounterClockwiseIcon,
  CheckIcon,
  DotsSixVerticalIcon,
  DropIcon,
  ImageSquareIcon,
  PaintBrushIcon,
  PlusIcon,
  SparkleIcon,
  StackIcon,
  SunIcon,
  WarningIcon,
  X as XIcon,
} from "@phosphor-icons/react";

type TrayTabId = "technique" | "finish" | "craft" | "studio";
type SlotId = "base" | "technique" | "finish" | "craft" | "studio";
type DragKind =
  | "technique"
  | "substyle"
  | "finish"
  | "primer_tone"
  | "craft"
  | "bg"
  | "lighting";

interface DragBlockPayload {
  kind: DragKind;
  id: string;
  presetId?: string;
  label: string;
}

export interface PresetCraftStackBuilderProps {
  presetStyles: AiPresetStyle[];
  selectedPresetId: string;
  activePresetObj: AiPresetStyle;
  activeSubStyles: AiPresetSubStyle[];
  primarySubStyleObj: AiPresetSubStyle | null;
  isSubStyleMulti: boolean;
  isPrimerPreset: boolean;
  finishId: SurfaceFinishId;
  primerToneId: PrimerToneId;
  crafts: DetailCraftId[];
  bgId: StudioBgId;
  lightingId: LightingPosId;
  loadedRefMap: Record<string, boolean>;
  serverStyleRefMap: Record<string, boolean>;
  hasAnyOverride: boolean;
  isFinishOverridden: boolean;
  isPrimerToneOverridden: boolean;
  isCraftsOverridden: boolean;
  isBgOverridden: boolean;
  isLightingOverridden: boolean;
  paletteNodes: FloatingSwatchNode[];
  injectPalette: boolean;
  hasStudioRawRef: boolean;
  customUploadedSrc: string | null;
  useUnpaintedRawInPreset: boolean;
  rendering: boolean;
  onSelectPreset: (presetId: string) => void;
  onSelectSubStyle: (subId: string) => void;
  onSelectFinish: (id: SurfaceFinishId) => void;
  onSelectPrimerTone: (id: PrimerToneId) => void;
  onToggleCraft: (id: DetailCraftId) => void;
  onSelectBg: (id: StudioBgId) => void;
  onSelectLighting: (id: LightingPosId) => void;
  onResetDefaults: () => void;
  onToggleInjectPalette: (checked: boolean) => void;
  onToggleRawSource: () => void;
  onFocusRefPreview?: () => void;
}

const FINISH_VISUALS: Record<
  SurfaceFinishId,
  { orbStyle: React.CSSProperties; shortTag: string; shortDesc: string }
> = {
  matte: {
    orbStyle: {
      background: "radial-gradient(circle at 35% 30%, #94a3b8 0%, #64748b 58%, #334155 100%)",
    },
    shortTag: "丝绒消光",
    shortDesc: "细腻漫反射 · 零塑料油光",
  },
  semi_gloss: {
    orbStyle: {
      background:
        "radial-gradient(circle at 32% 28%, #f8fafc 0%, #cbd5e1 18%, #64748b 62%, #1e293b 100%)",
    },
    shortTag: "缎面半光",
    shortDesc: "克制柔光过渡 · 凸显折面",
  },
  gloss: {
    orbStyle: {
      background:
        "radial-gradient(circle at 30% 25%, #ffffff 0%, #ffffff 10%, #60a5fa 26%, #1d4ed8 65%, #0f172a 100%)",
    },
    shortTag: "镜面光油",
    shortDesc: "高透清漆倒影 · 赛车级镜面",
  },
  metallic_pearl: {
    orbStyle: {
      background:
        "radial-gradient(circle at 30% 26%, #f0f9ff 0%, #93c5fd 22%, #6366f1 56%, #1e1b4b 100%)",
    },
    shortTag: "金属珠光",
    shortDesc: "细腻金属微粒 · 曲面偏光",
  },
};

const CRAFT_VISUALS: Record<
  DetailCraftId,
  { shortDesc: string; iconSvg: React.ReactNode }
> = {
  panel_lining: {
    shortDesc: "深灰锐利刻线勾勒",
    iconSvg: (
      <svg viewBox="0 0 36 36" className="h-full w-full block" aria-hidden="true">
        <rect width="36" height="36" fill="#F1F5F9" />
        <path
          d="M 4 12 L 15 12 L 19 16 L 32 16 M 15 12 L 15 32 M 23 16 L 23 26 L 32 26"
          fill="none"
          stroke="#1E293B"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x="6" y="18" width="6" height="4" rx="0.8" fill="#CBD5E1" stroke="#334155" strokeWidth="1" />
      </svg>
    ),
  },
  decals: {
    shortDesc: "微缩警示标识与编号",
    iconSvg: (
      <svg viewBox="0 0 36 36" className="h-full w-full block" aria-hidden="true">
        <rect width="36" height="36" fill="#F8FAFC" />
        <polygon points="11,9 17,19 5,19" fill="none" stroke="#EF4444" strokeWidth="1.6" strokeLinejoin="round" />
        <line x1="11" y1="12.5" x2="11" y2="15.2" stroke="#EF4444" strokeWidth="1.4" strokeLinecap="round" />
        <rect x="20" y="10" width="11" height="2.4" rx="0.8" fill="#334155" />
        <rect x="20" y="14.5" width="8" height="1.8" rx="0.8" fill="#94A3B8" />
        <rect x="6" y="24" width="24" height="3.2" rx="1" fill="#EF4444" opacity="0.85" />
      </svg>
    ),
  },
  metallic_frame: {
    shortDesc: "枪铁 / 钛金骨架关节",
    iconSvg: (
      <svg viewBox="0 0 36 36" className="h-full w-full block" aria-hidden="true">
        <defs>
          <linearGradient id="gkFrameMetal" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#94A3B8" />
            <stop offset="50%" stopColor="#334155" />
            <stop offset="100%" stopColor="#0F172A" />
          </linearGradient>
        </defs>
        <rect width="36" height="36" fill="#1E293B" />
        <circle cx="18" cy="18" r="9.5" fill="url(#gkFrameMetal)" stroke="#CBD5E1" strokeWidth="1.4" />
        <circle cx="18" cy="18" r="4" fill="#0F172A" stroke="#F59E0B" strokeWidth="1.5" />
        <line x1="6" y1="18" x2="9" y2="18" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
        <line x1="27" y1="18" x2="30" y2="18" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },
  led_glow: {
    shortDesc: "克制监视器微光点亮",
    iconSvg: (
      <svg viewBox="0 0 36 36" className="h-full w-full block" aria-hidden="true">
        <rect width="36" height="36" fill="#0F172A" />
        <ellipse cx="18" cy="18" rx="13" ry="6" fill="#22D3EE" opacity="0.22" />
        <polygon points="7,17 18,14.5 29,17 25,21 18,19.5 11,21" fill="#22D3EE" />
        <polygon points="11,17.2 18,15.8 25,17.2 22,19 18,18.2 14,19" fill="#ECFEFF" />
      </svg>
    ),
  },
};

const LIGHTING_VISUALS: Record<
  LightingPosId,
  { shortDesc: string; iconSvg: React.ReactNode }
> = {
  soft_dual: {
    shortDesc: "双侧柔箱 · 色彩真实",
    iconSvg: (
      <svg viewBox="0 0 36 36" className="h-full w-full block" aria-hidden="true">
        <rect width="36" height="36" fill="#F1F5F9" />
        <polygon points="2,8 15,15 15,24 2,29" fill="#FDE68A" opacity="0.55" />
        <polygon points="34,8 21,15 21,24 34,29" fill="#BAE6FD" opacity="0.6" />
        <circle cx="18" cy="19" r="5.5" fill="#64748B" />
      </svg>
    ),
  },
  top_key: {
    shortDesc: "顶光塑造立体体块",
    iconSvg: (
      <svg viewBox="0 0 36 36" className="h-full w-full block" aria-hidden="true">
        <rect width="36" height="36" fill="#1E293B" />
        <polygon points="10,2 26,2 30,28 6,28" fill="#FEF3C7" opacity="0.25" />
        <circle cx="18" cy="21" r="6" fill="#94A3B8" />
        <path d="M 13 17 A 6 6 0 0 1 23 17" fill="none" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    ),
  },
  rim_dramatic: {
    shortDesc: "暗棚侧逆硬朗轮廓",
    iconSvg: (
      <svg viewBox="0 0 36 36" className="h-full w-full block" aria-hidden="true">
        <rect width="36" height="36" fill="#0F172A" />
        <circle cx="18" cy="19" r="7" fill="#1E293B" />
        <path d="M 22 12.8 A 7 7 0 0 1 23.2 23.8" fill="none" stroke="#38BDF8" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    ),
  },
};

function isCompatibleSlot(drag: DragBlockPayload | null, slot: SlotId, isSubStyleMulti: boolean, isPrimerPreset: boolean): boolean {
  if (!drag) return false;
  if (slot === "technique") {
    return drag.kind === "technique" || drag.kind === "substyle";
  }
  if (slot === "finish") {
    return isPrimerPreset ? drag.kind === "primer_tone" : drag.kind === "finish";
  }
  if (slot === "craft") {
    if (isPrimerPreset) return false;
    return drag.kind === "craft" || (drag.kind === "substyle" && isSubStyleMulti);
  }
  if (slot === "studio") {
    return drag.kind === "bg" || drag.kind === "lighting";
  }
  return false;
}

const SpineNotchConnector: React.FC<{ active?: boolean }> = ({ active = false }) => (
  <div className="gk-spine-connector" aria-hidden="true">
    <span className={`gk-spine-notch ${active ? "gk-spine-notch-active" : ""}`} />
  </div>
);

export const PresetCraftStackBuilder: React.FC<PresetCraftStackBuilderProps> = ({
  presetStyles,
  selectedPresetId,
  activePresetObj,
  activeSubStyles,
  primarySubStyleObj,
  isSubStyleMulti,
  isPrimerPreset,
  finishId,
  primerToneId,
  crafts,
  bgId,
  lightingId,
  loadedRefMap,
  serverStyleRefMap,
  hasAnyOverride,
  isFinishOverridden,
  isPrimerToneOverridden,
  isCraftsOverridden,
  isBgOverridden,
  isLightingOverridden,
  paletteNodes,
  injectPalette,
  hasStudioRawRef,
  customUploadedSrc,
  useUnpaintedRawInPreset,
  rendering,
  onSelectPreset,
  onSelectSubStyle,
  onSelectFinish,
  onSelectPrimerTone,
  onToggleCraft,
  onSelectBg,
  onSelectLighting,
  onResetDefaults,
  onToggleInjectPalette,
  onToggleRawSource,
  onFocusRefPreview,
}) => {
  const [trayTab, setTrayTab] = useState<TrayTabId>("technique");
  const [activeDrag, setActiveDrag] = useState<DragBlockPayload | null>(null);
  const [dragOverSlot, setDragOverSlot] = useState<SlotId | null>(null);
  const [snapFlashSlot, setSnapFlashSlot] = useState<SlotId | null>(null);
  const flashTimerRef = useRef<number | null>(null);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    return () => {
      if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    };
  }, []);

  const triggerSnapFlash = (slot: SlotId) => {
    setSnapFlashSlot(slot);
    if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => {
      setSnapFlashSlot((prev) => (prev === slot ? null : prev));
    }, 320);
  };

  const applyPayloadToSpine = (payload: DragBlockPayload) => {
    if (payload.kind === "technique") {
      onSelectPreset(payload.id);
      triggerSnapFlash("technique");
      return;
    }
    if (payload.kind === "substyle") {
      if (payload.presetId && payload.presetId !== selectedPresetId) {
        onSelectPreset(payload.presetId);
        onSelectSubStyle(payload.id);
      } else if (!isSubStyleMulti || !activeSubStyles.some((s) => s.id === payload.id)) {
        onSelectSubStyle(payload.id);
      }
      onFocusRefPreview?.();
      triggerSnapFlash(isSubStyleMulti ? "craft" : "technique");
      return;
    }
    if (payload.kind === "finish") {
      onSelectFinish(payload.id as SurfaceFinishId);
      triggerSnapFlash("finish");
      return;
    }
    if (payload.kind === "primer_tone") {
      onSelectPrimerTone(payload.id as PrimerToneId);
      triggerSnapFlash("finish");
      return;
    }
    if (payload.kind === "craft") {
      const cid = payload.id as DetailCraftId;
      if (!crafts.includes(cid)) {
        onToggleCraft(cid);
      }
      triggerSnapFlash("craft");
      return;
    }
    if (payload.kind === "bg") {
      onSelectBg(payload.id as StudioBgId);
      triggerSnapFlash("studio");
      return;
    }
    if (payload.kind === "lighting") {
      onSelectLighting(payload.id as LightingPosId);
      triggerSnapFlash("studio");
    }
  };

  const handleDragStart = (e: React.DragEvent, payload: DragBlockPayload) => {
    setActiveDrag(payload);
    try {
      e.dataTransfer.effectAllowed = "copyMove";
      e.dataTransfer.setData("application/x-gk-block", JSON.stringify(payload));
      e.dataTransfer.setData("text/plain", payload.label);
    } catch {
      /* ignore Safari/WebView quirk */
    }
  };

  const handleDragEnd = () => {
    setActiveDrag(null);
    setDragOverSlot(null);
  };

  const handleSlotDragOver = (e: React.DragEvent, slot: SlotId) => {
    if (!isCompatibleSlot(activeDrag, slot, isSubStyleMulti, isPrimerPreset)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
    if (dragOverSlot !== slot) {
      setDragOverSlot(slot);
    }
  };

  const handleSlotDragLeave = (e: React.DragEvent, slot: SlotId) => {
    const related = e.relatedTarget as Node | null;
    if (related && (e.currentTarget as HTMLElement).contains(related)) return;
    if (dragOverSlot === slot) setDragOverSlot(null);
  };

  const handleSlotDrop = (e: React.DragEvent, slot: SlotId) => {
    e.preventDefault();
    let payload = activeDrag;
    if (!payload) {
      try {
        const raw = e.dataTransfer.getData("application/x-gk-block");
        if (raw) payload = JSON.parse(raw) as DragBlockPayload;
      } catch {
        payload = null;
      }
    }
    setActiveDrag(null);
    setDragOverSlot(null);
    if (!payload || !isCompatibleSlot(payload, slot, isSubStyleMulti, isPrimerPreset)) return;
    applyPayloadToSpine(payload);
  };

  const activeFinishObj = useMemo(
    () => SURFACE_FINISH_OPTIONS.find((f) => f.id === finishId) || SURFACE_FINISH_OPTIONS[0],
    [finishId]
  );
  const activePrimerToneObj = useMemo(
    () => PRIMER_TONE_OPTIONS.find((t) => t.id === primerToneId) || PRIMER_TONE_OPTIONS[1],
    [primerToneId]
  );
  const activeBgObj = useMemo(
    () => STUDIO_BG_OPTIONS.find((b) => b.id === bgId) || STUDIO_BG_OPTIONS[0],
    [bgId]
  );
  const activeLightObj = useMemo(
    () => LIGHTING_POS_OPTIONS.find((l) => l.id === lightingId) || LIGHTING_POS_OPTIONS[0],
    [lightingId]
  );

  const primaryThumbUrl = useMemo(() => {
    if (primarySubStyleObj && loadedRefMap[primarySubStyleObj.sampleImageUrl]) {
      return toStyleThumbUrl(primarySubStyleObj.sampleImageUrl);
    }
    if (loadedRefMap[activePresetObj.sampleImageUrl]) {
      return toStyleThumbUrl(activePresetObj.sampleImageUrl);
    }
    return null;
  }, [primarySubStyleObj, activePresetObj.sampleImageUrl, loadedRefMap]);

  const activeLayerCount = isPrimerPreset ? 4 : 4 + crafts.length;

  const trayTabs: Array<{ id: TrayTabId; label: string; count?: number }> = [
    { id: "technique", label: "涂装技法" },
    { id: "finish", label: isPrimerPreset ? "补土色系" : "漆面质感" },
    ...(!isPrimerPreset ? [{ id: "craft" as TrayTabId, label: "工艺叠加", count: crafts.length }] : []),
    { id: "studio", label: "棚拍布光" },
  ];

  // If user switches to primer mode while on "craft" tab, bring them to "finish" (primer tones)
  useEffect(() => {
    if (isPrimerPreset && trayTab === "craft") {
      setTrayTab("finish");
    }
  }, [isPrimerPreset, trayTab]);

  const renderDropHint = (slot: SlotId, text: string) => {
    const compatible = isCompatibleSlot(activeDrag, slot, isSubStyleMulti, isPrimerPreset);
    if (!compatible) return null;
    const isOver = dragOverSlot === slot;
    return (
      <div
        className={`mt-1.5 rounded-lg border border-dashed px-2 py-1 text-center text-[10px] font-semibold transition-[border-color,background-color,box-shadow,transform] duration-150 ${
          isOver
            ? "border-coral bg-coral/15 text-coral scale-[1.01]"
            : "border-coral/45 bg-coral/[0.06] text-coral/90"
        }`}
      >
        {isOver ? `松手卡入 · ${activeDrag?.label}` : text}
      </div>
    );
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-start">
      {/* LEFT (7 cols on md+): Visual Material & Craft Preview Card Tray — Drag OR 1-Click Snap */}
      <div className="order-2 md:order-1 md:col-span-7 space-y-2.5">
        {/* Category Switcher (Shared-Element Spring Pill) + Drag/Click Micro-Hint */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="gk-motion-tab-track inline-flex items-center p-0.5">
            {trayTabs.map((tab) => {
              const active = trayTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTrayTab(tab.id)}
                  className={`gk-motion-tab-btn relative inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold transition-colors duration-150 cursor-pointer ${
                    active
                      ? "gk-motion-tab-btn-active"
                      : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="gk-craft-tray-pill"
                      transition={
                        shouldReduceMotion
                          ? { duration: 0.1 }
                          : { type: "spring", duration: 0.28, bounce: 0.12 }
                      }
                      className="gk-motion-tab-indicator"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                  {typeof tab.count === "number" && tab.count > 0 && (
                    <span className="relative z-10 font-mono text-[9.5px] opacity-70 tabular-nums">
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <span className="hidden sm:inline text-[10px] text-slate-400 dark:text-slate-500">
            拖入右侧主轴 · 或单击卡入
          </span>
        </div>

        {/* TAB 1: Paint Techniques & Sub-Style Visual Preview Cards */}
        {trayTab === "technique" && (
          <div className="space-y-2.5">
            {/* Compact Technique Selector Rail (Each chip is BOTH clickable & draggable) */}
            <div className="flex flex-wrap gap-1.5">
              {presetStyles.map((preset) => {
                const active = selectedPresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    draggable
                    onDragStart={(e) =>
                      handleDragStart(e, {
                        kind: "technique",
                        id: preset.id,
                        label: preset.name,
                      })
                    }
                    onDragEnd={handleDragEnd}
                    onClick={() => {
                      onSelectPreset(preset.id);
                      triggerSnapFlash("technique");
                    }}
                    className={`gk-drag-card inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] transition active:scale-[0.97] cursor-grab active:cursor-grabbing ${
                      active
                        ? "bp-pill-active border-coral bg-coral text-white font-semibold shadow-xs"
                        : "bp-pill border-slate-200/90 dark:border-slate-700/80 bg-white/85 dark:bg-slate-900/75 font-medium text-slate-700 dark:text-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <span>{preset.name}</span>
                  </button>
                );
              })}
            </div>

            {/* Visual Preview Cards Grid: Sub-Styles OR Primer Tones */}
            {activePresetObj.subStyles && activePresetObj.subStyles.length > 0 ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[10.5px] text-slate-500 dark:text-slate-400 px-0.5">
                  <span className="font-medium">
                    {isSubStyleMulti
                      ? `${activePresetObj.name} · 拖入或点选叠加子工艺（可多选）`
                      : `${activePresetObj.name} · 选择或拖入实拍漆面样板`}
                  </span>
                  <span className="font-mono text-[10px] text-slate-400">
                    {activePresetObj.subStyles.length} 款
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {activePresetObj.subStyles.map((sub) => {
                    const subActive = activeSubStyles.some((s) => s.id === sub.id);
                    const hasLocalThumb = loadedRefMap[sub.sampleImageUrl] === true;
                    const hasCloudRef = serverStyleRefMap[sub.sampleImageUrl] === true;
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        draggable
                        onDragStart={(e) =>
                          handleDragStart(e, {
                            kind: "substyle",
                            id: sub.id,
                            presetId: activePresetObj.id,
                            label: sub.name,
                          })
                        }
                        onDragEnd={handleDragEnd}
                        onClick={() => {
                          onSelectSubStyle(sub.id);
                          onFocusRefPreview?.();
                          triggerSnapFlash(isSubStyleMulti ? "craft" : "technique");
                        }}
                        className={`gk-drag-card group relative rounded-2xl border p-2 text-left transition-[border-color,background-color,box-shadow,transform] duration-150 active:scale-[0.985] cursor-grab active:cursor-grabbing flex items-center gap-2.5 ${
                          subActive
                            ? "bp-subcard-active border-coral bg-white dark:bg-slate-900 ring-2 ring-coral/25"
                            : "bp-subcard border-slate-200/90 dark:border-slate-800 bg-white/85 dark:bg-slate-900/75 hover:border-slate-300 dark:hover:border-slate-700"
                        }`}
                      >
                        {hasLocalThumb ? (
                          <div className="gk-optical-thumb h-12 w-12 shrink-0 overflow-hidden rounded-[10px] bg-slate-100 dark:bg-slate-800">
                            <img
                              src={toStyleThumbUrl(sub.sampleImageUrl)}
                              alt={sub.name}
                              draggable={false}
                              className="gk-optical-thumb-img h-full w-full object-cover"
                            />
                          </div>
                        ) : (
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[10px] border border-slate-200/80 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-800 text-slate-400">
                            <ImageSquareIcon className="h-5 w-5" weight="duotone" />
                          </div>
                        )}

                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex items-center justify-between gap-1">
                            <span className="truncate text-[11.5px] font-semibold text-slate-900 dark:text-white leading-tight">
                              {sub.name}
                            </span>
                            {subActive ? (
                              <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-coral text-white">
                                <CheckIcon className="h-2.5 w-2.5" weight="bold" />
                              </span>
                            ) : (
                              <DotsSixVerticalIcon
                                className="h-3.5 w-3.5 shrink-0 text-slate-300 dark:text-slate-600 opacity-60 group-hover:opacity-100 transition"
                                weight="bold"
                              />
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 text-[10px] text-slate-500 dark:text-slate-400">
                            <span
                              className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                                hasLocalThumb || hasCloudRef
                                  ? "bg-emerald-500"
                                  : "bg-slate-300 dark:bg-slate-600"
                              }`}
                            />
                            <span className="truncate">{sub.badge}</span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {activePresetObj.id === "gk_detail_scribe" && (
                  <div className="rounded-xl border border-amber-500/30 bg-amber-50/80 dark:bg-amber-950/30 px-2.5 py-1.5 text-[10px] leading-relaxed text-amber-800 dark:text-amber-200 flex items-start gap-1.5">
                    <WarningIcon
                      className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400"
                      weight="bold"
                    />
                    <span>
                      AI 增刻走线仅供推刀刻线与分色改造灵感参考，实际施工请结合零件厚度与对称基准调整。
                    </span>
                  </div>
                )}
              </div>
            ) : isPrimerPreset ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {PRIMER_TONE_OPTIONS.map((tone) => {
                  const active = primerToneId === tone.id;
                  return (
                    <button
                      key={tone.id}
                      type="button"
                      draggable
                      onDragStart={(e) =>
                        handleDragStart(e, {
                          kind: "primer_tone",
                          id: tone.id,
                          label: tone.name,
                        })
                      }
                      onDragEnd={handleDragEnd}
                      onClick={() => {
                        onSelectPrimerTone(tone.id);
                        triggerSnapFlash("finish");
                      }}
                      className={`gk-drag-card group rounded-2xl border p-2.5 text-left transition active:scale-[0.98] cursor-grab active:cursor-grabbing flex items-center gap-2.5 ${
                        active
                          ? "bp-subcard-active border-coral bg-white dark:bg-slate-900 ring-2 ring-coral/25"
                          : "bp-subcard border-slate-200/90 dark:border-slate-800 bg-white/85 dark:bg-slate-900/75 hover:border-slate-300"
                      }`}
                    >
                      <span
                        className="h-8 w-8 rounded-full shrink-0 shadow-inner ring-1 ring-black/15"
                        style={{ backgroundColor: tone.swatchHex }}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-[11.5px] font-semibold text-slate-900 dark:text-white truncate">
                          {tone.name}
                        </div>
                        <div className="font-mono text-[9.5px] text-slate-400">{tone.badge}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
        )}

        {/* TAB 2: Surface Finish Orbs OR Primer Tones */}
        {trayTab === "finish" && (
          <div className="space-y-2">
            {isPrimerPreset ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {PRIMER_TONE_OPTIONS.map((tone) => {
                  const active = primerToneId === tone.id;
                  return (
                    <button
                      key={tone.id}
                      type="button"
                      draggable
                      onDragStart={(e) =>
                        handleDragStart(e, {
                          kind: "primer_tone",
                          id: tone.id,
                          label: tone.name,
                        })
                      }
                      onDragEnd={handleDragEnd}
                      onClick={() => {
                        onSelectPrimerTone(tone.id);
                        triggerSnapFlash("finish");
                      }}
                      className={`gk-drag-card group rounded-2xl border p-2.5 text-left transition active:scale-[0.98] cursor-grab active:cursor-grabbing flex items-center gap-2.5 ${
                        active
                          ? "bp-subcard-active border-coral bg-white dark:bg-slate-900 ring-2 ring-coral/25"
                          : "bp-subcard border-slate-200/90 dark:border-slate-800 bg-white/85 dark:bg-slate-900/75 hover:border-slate-300"
                      }`}
                    >
                      <span
                        className="h-8 w-8 rounded-full shrink-0 shadow-inner ring-1 ring-black/15"
                        style={{ backgroundColor: tone.swatchHex }}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11.5px] font-semibold text-slate-900 dark:text-white truncate">
                            {tone.name}
                          </span>
                          {active && <CheckIcon className="h-3.5 w-3.5 text-coral shrink-0" weight="bold" />}
                        </div>
                        <div className="font-mono text-[9.5px] text-slate-400">{tone.badge}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {SURFACE_FINISH_OPTIONS.map((opt) => {
                  const active = finishId === opt.id;
                  const vis = FINISH_VISUALS[opt.id];
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      draggable
                      onDragStart={(e) =>
                        handleDragStart(e, {
                          kind: "finish",
                          id: opt.id,
                          label: opt.name,
                        })
                      }
                      onDragEnd={handleDragEnd}
                      onClick={() => {
                        onSelectFinish(opt.id);
                        triggerSnapFlash("finish");
                      }}
                      className={`gk-drag-card group rounded-2xl border p-2.5 text-left transition active:scale-[0.98] cursor-grab active:cursor-grabbing flex items-center gap-3 ${
                        active
                          ? "bp-subcard-active border-coral bg-white dark:bg-slate-900 ring-2 ring-coral/25"
                          : "bp-subcard border-slate-200/90 dark:border-slate-800 bg-white/85 dark:bg-slate-900/75 hover:border-slate-300"
                      }`}
                    >
                      <span
                        className="h-10 w-10 rounded-full shrink-0 shadow-sm ring-1 ring-black/10 dark:ring-white/15 transition-transform duration-200 group-hover:scale-105"
                        style={vis.orbStyle}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[12px] font-semibold text-slate-900 dark:text-white truncate">
                            {opt.name}
                          </span>
                          {active ? (
                            <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-coral text-white">
                              <CheckIcon className="h-2.5 w-2.5" weight="bold" />
                            </span>
                          ) : (
                            <DotsSixVerticalIcon
                              className="h-3.5 w-3.5 shrink-0 text-slate-300 dark:text-slate-600 opacity-60 group-hover:opacity-100"
                              weight="bold"
                            />
                          )}
                        </div>
                        <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400 truncate">
                          {vis.shortDesc}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: Stackable Craft Detail Blocks (Multi-Select) */}
        {trayTab === "craft" && !isPrimerPreset && (
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              {DETAIL_CRAFT_OPTIONS.map((craft) => {
                const active = crafts.includes(craft.id);
                const vis = CRAFT_VISUALS[craft.id];
                return (
                  <button
                    key={craft.id}
                    type="button"
                    draggable
                    onDragStart={(e) =>
                      handleDragStart(e, {
                        kind: "craft",
                        id: craft.id,
                        label: craft.name,
                      })
                    }
                    onDragEnd={handleDragEnd}
                    onClick={() => {
                      onToggleCraft(craft.id);
                      triggerSnapFlash("craft");
                    }}
                    className={`gk-drag-card group rounded-2xl border p-2 text-left transition active:scale-[0.98] cursor-grab active:cursor-grabbing flex items-center gap-2.5 ${
                      active
                        ? "bp-subcard-active border-coral bg-white dark:bg-slate-900 ring-2 ring-coral/25"
                        : "bp-subcard border-slate-200/90 dark:border-slate-800 bg-white/85 dark:bg-slate-900/75 hover:border-slate-300"
                    }`}
                  >
                    <div className="gk-optical-thumb h-10 w-10 shrink-0 overflow-hidden rounded-[9px]">
                      {vis.iconSvg}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11.5px] font-semibold text-slate-900 dark:text-white truncate">
                          {craft.name}
                        </span>
                        {active ? (
                          <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-coral text-white">
                            <CheckIcon className="h-2.5 w-2.5" weight="bold" />
                          </span>
                        ) : (
                          <PlusIcon className="h-3.5 w-3.5 shrink-0 text-slate-400 group-hover:text-coral transition" weight="bold" />
                        )}
                      </div>
                      <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        {vis.shortDesc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* When current technique supports multi-select sub-styles (e.g. Weathering), expose them here too for effortless stacking */}
            {isSubStyleMulti && activePresetObj.subStyles && activePresetObj.subStyles.length > 0 && (
              <div className="space-y-1.5 pt-1 border-t border-slate-200/70 dark:border-slate-800/80">
                <span className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400 px-0.5">
                  {activePresetObj.name} · 专属旧化叠加层
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {activePresetObj.subStyles.map((sub) => {
                    const subActive = activeSubStyles.some((s) => s.id === sub.id);
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        draggable
                        onDragStart={(e) =>
                          handleDragStart(e, {
                            kind: "substyle",
                            id: sub.id,
                            presetId: activePresetObj.id,
                            label: sub.name,
                          })
                        }
                        onDragEnd={handleDragEnd}
                        onClick={() => {
                          onSelectSubStyle(sub.id);
                          triggerSnapFlash("craft");
                        }}
                        className={`gk-drag-card inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10.5px] transition cursor-grab active:cursor-grabbing ${
                          subActive
                            ? "bp-pill-active border-coral bg-coral/12 text-coral font-semibold"
                            : "bp-pill border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300"
                        }`}
                      >
                        {subActive ? (
                          <CheckIcon className="h-3 w-3 shrink-0" weight="bold" />
                        ) : (
                          <PlusIcon className="h-3 w-3 shrink-0 opacity-60" weight="bold" />
                        )}
                        <span>{sub.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: Studio Background & Lighting Cards */}
        {trayTab === "studio" && (
          <div className="space-y-2.5">
            <div className="space-y-1.5">
              <span className="block text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 px-0.5">
                摄影棚背景（拖入或点选替换）
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {STUDIO_BG_OPTIONS.map((bg) => {
                  const active = bgId === bg.id;
                  const isTransparent = bg.swatchHex === "transparent";
                  return (
                    <button
                      key={bg.id}
                      type="button"
                      draggable
                      onDragStart={(e) =>
                        handleDragStart(e, {
                          kind: "bg",
                          id: bg.id,
                          label: bg.name,
                        })
                      }
                      onDragEnd={handleDragEnd}
                      onClick={() => {
                        onSelectBg(bg.id);
                        triggerSnapFlash("studio");
                      }}
                      className={`gk-drag-card group rounded-xl border p-2 text-left transition active:scale-[0.98] cursor-grab active:cursor-grabbing flex items-center gap-2 ${
                        active
                          ? "bp-subcard-active border-coral bg-white dark:bg-slate-900 ring-2 ring-coral/25"
                          : "bp-subcard border-slate-200/90 dark:border-slate-800 bg-white/85 dark:bg-slate-900/75 hover:border-slate-300"
                      }`}
                    >
                      <span
                        className="h-6 w-6 rounded-lg shrink-0 ring-1 ring-black/15"
                        style={
                          isTransparent
                            ? {
                                backgroundImage:
                                  "repeating-conic-gradient(#cbd5e1 0% 25%, #ffffff 0% 50%)",
                                backgroundSize: "8px 8px",
                              }
                            : { backgroundColor: bg.swatchHex }
                        }
                      />
                      <span className="text-[11px] font-semibold text-slate-800 dark:text-slate-100 truncate flex-1">
                        {bg.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 px-0.5">
                主光影方位
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {LIGHTING_POS_OPTIONS.map((light) => {
                  const active = lightingId === light.id;
                  const vis = LIGHTING_VISUALS[light.id];
                  return (
                    <button
                      key={light.id}
                      type="button"
                      draggable
                      onDragStart={(e) =>
                        handleDragStart(e, {
                          kind: "lighting",
                          id: light.id,
                          label: light.name,
                        })
                      }
                      onDragEnd={handleDragEnd}
                      onClick={() => {
                        onSelectLighting(light.id);
                        triggerSnapFlash("studio");
                      }}
                      className={`gk-drag-card group rounded-xl border p-2 text-left transition active:scale-[0.98] cursor-grab active:cursor-grabbing flex items-center gap-2 ${
                        active
                          ? "bp-subcard-active border-coral bg-white dark:bg-slate-900 ring-2 ring-coral/25"
                          : "bp-subcard border-slate-200/90 dark:border-slate-800 bg-white/85 dark:bg-slate-900/75 hover:border-slate-300"
                      }`}
                    >
                      <div className="gk-optical-thumb h-8 w-8 shrink-0 overflow-hidden rounded-lg">
                        {vis.iconSvg}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[11px] font-semibold text-slate-900 dark:text-white truncate">
                          {light.name}
                        </div>
                        <div className="text-[9.5px] text-slate-500 dark:text-slate-400 truncate">
                          {vis.shortDesc}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* RIGHT (5 cols on md+): Fixed Painting Spine — Blockly-Style Interlocking Magnetic Stack */}
      <div className="order-1 md:order-2 md:col-span-5 space-y-2">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-slate-800 dark:text-slate-100">
            <StackIcon className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" weight="duotone" />
            <span>固定涂装主轴</span>
            <span className="font-mono text-[10px] font-medium text-slate-400 tabular-nums">
              {activeLayerCount} 层
            </span>
          </span>
          {hasAnyOverride && (
            <button
              type="button"
              onClick={() => {
                onResetDefaults();
                triggerSnapFlash("technique");
              }}
              className="inline-flex items-center gap-1 rounded-full border border-slate-200/90 dark:border-slate-700 bg-white/85 dark:bg-slate-800/85 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:text-slate-300 hover:border-coral hover:text-coral transition cursor-pointer"
              title="重置所有手动覆盖，恢复技法默认涂装积木"
            >
              <ArrowCounterClockwiseIcon className="h-2.5 w-2.5" weight="bold" />
              <span>恢复默认</span>
            </button>
          )}
        </div>

        {/* Interlocking Block Stack Spine */}
        <div className="gk-spine-stack flex flex-col">
          {/* BLOCK 00 · Base Photo & Swatch Input (Top Cap) */}
          <div
            style={{ "--gk-spine-delay": "0ms" } as React.CSSProperties}
            className={`gk-spine-block gk-spine-block-top bp-subcard rounded-t-2xl rounded-b-lg border border-slate-200/90 dark:border-slate-800 bg-white/90 dark:bg-slate-900/80 px-3 py-2 ${
              rendering ? "gk-spine-rendering" : ""
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="h-2 w-2 rounded-full bg-slate-400 dark:bg-slate-500 shrink-0" />
                <span className="text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 shrink-0">
                  基底
                </span>
                <span className="text-[11px] font-semibold text-slate-900 dark:text-white truncate">
                  {hasStudioRawRef && !customUploadedSrc
                    ? useUnpaintedRawInPreset
                      ? "原始素组底图"
                      : "模拟上色底图"
                    : "当前模型原图"}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {hasStudioRawRef && !customUploadedSrc && (
                  <button
                    type="button"
                    onClick={onToggleRawSource}
                    className="rounded-md bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[9.5px] font-semibold text-slate-600 dark:text-slate-300 hover:text-coral transition cursor-pointer"
                  >
                    切底图
                  </button>
                )}
                {!isPrimerPreset && paletteNodes.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onToggleInjectPalette(!injectPalette)}
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9.5px] font-semibold transition cursor-pointer ${
                      injectPalette
                        ? "border-coral/40 bg-coral/10 text-coral"
                        : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-500"
                    }`}
                    title="是否将项目油漆色卡融入 AI 配色指令"
                  >
                    <span className="inline-flex -space-x-1">
                      {paletteNodes.slice(0, 3).map((n) => (
                        <span
                          key={n.id}
                          className="h-2.5 w-2.5 rounded-full ring-1 ring-white dark:ring-slate-900"
                          style={{ backgroundColor: n.hex }}
                        />
                      ))}
                    </span>
                    <span>{injectPalette ? `融合${paletteNodes.length}色` : "未融色卡"}</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          <SpineNotchConnector active={rendering || snapFlashSlot === "technique"} />

          {/* BLOCK 01 · Main Paint Technique Slot */}
          <div
            role="button"
            tabIndex={0}
            style={{ "--gk-spine-delay": "160ms" } as React.CSSProperties}
            onClick={() => setTrayTab("technique")}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setTrayTab("technique");
              }
            }}
            onDragOver={(e) => handleSlotDragOver(e, "technique")}
            onDragLeave={(e) => handleSlotDragLeave(e, "technique")}
            onDrop={(e) => handleSlotDrop(e, "technique")}
            className={`gk-spine-block bp-subcard rounded-xl border px-3 py-2 text-left transition-[border-color,background-color,box-shadow,transform] duration-150 cursor-pointer ${
              dragOverSlot === "technique"
                ? "gk-spine-drop-hot border-coral bg-coral/[0.08] ring-2 ring-coral/35"
                : isCompatibleSlot(activeDrag, "technique", isSubStyleMulti, isPrimerPreset)
                ? "gk-spine-drop-ready border-coral/55 bg-coral/[0.03]"
                : trayTab === "technique"
                ? "border-coral/50 bg-white dark:bg-slate-900 shadow-xs"
                : "border-slate-200/90 dark:border-slate-800 bg-white/90 dark:bg-slate-900/80 hover:border-slate-300"
            } ${snapFlashSlot === "technique" ? "gk-block-snap-pop" : ""} ${
              rendering ? "gk-spine-rendering" : ""
            }`}
          >
            <div className="flex items-center gap-2.5">
              {primaryThumbUrl ? (
                <div className="gk-optical-thumb h-9 w-9 shrink-0 overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-800">
                  <img
                    src={primaryThumbUrl}
                    alt={activePresetObj.name}
                    className="h-full w-full object-cover"
                  />
                </div>
              ) : (
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500">
                  <PaintBrushIcon className="h-4 w-4" weight="duotone" />
                </span>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-mono text-[9.5px] font-semibold uppercase tracking-wider text-slate-400">
                    01 主技法槽
                  </span>
                  <span className="text-[10px] font-medium text-coral">
                    {activePresetObj.name}
                  </span>
                </div>
                <div className="text-[12px] font-semibold text-slate-900 dark:text-white truncate">
                  {primarySubStyleObj ? primarySubStyleObj.name : activePresetObj.name}
                </div>
              </div>
            </div>
            {isSubStyleMulti && activeSubStyles.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {activeSubStyles.map((sub) => (
                  <span
                    key={sub.id}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200/80 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/90 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 dark:text-slate-200"
                  >
                    <span>{sub.name}</span>
                    {activeSubStyles.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectSubStyle(sub.id);
                        }}
                        className="text-slate-400 hover:text-rose-500 cursor-pointer"
                        aria-label={`移除 ${sub.name}`}
                      >
                        <XIcon className="h-2.5 w-2.5" weight="bold" />
                      </button>
                    )}
                  </span>
                ))}
              </div>
            )}
            {renderDropHint("technique", "拖放到此替换主涂装技法")}
          </div>

          <SpineNotchConnector active={rendering || snapFlashSlot === "finish"} />

          {/* BLOCK 02 · Surface Finish OR Primer Tone Slot */}
          <div
            role="button"
            tabIndex={0}
            style={{ "--gk-spine-delay": "320ms" } as React.CSSProperties}
            onClick={() => setTrayTab("finish")}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setTrayTab("finish");
              }
            }}
            onDragOver={(e) => handleSlotDragOver(e, "finish")}
            onDragLeave={(e) => handleSlotDragLeave(e, "finish")}
            onDrop={(e) => handleSlotDrop(e, "finish")}
            className={`gk-spine-block bp-subcard rounded-xl border px-3 py-2 text-left transition-[border-color,background-color,box-shadow,transform] duration-150 cursor-pointer ${
              dragOverSlot === "finish"
                ? "gk-spine-drop-hot border-coral bg-coral/[0.08] ring-2 ring-coral/35"
                : isCompatibleSlot(activeDrag, "finish", isSubStyleMulti, isPrimerPreset)
                ? "gk-spine-drop-ready border-coral/55 bg-coral/[0.03]"
                : trayTab === "finish"
                ? "border-coral/50 bg-white dark:bg-slate-900 shadow-xs"
                : "border-slate-200/90 dark:border-slate-800 bg-white/90 dark:bg-slate-900/80 hover:border-slate-300"
            } ${snapFlashSlot === "finish" ? "gk-block-snap-pop" : ""} ${
              rendering ? "gk-spine-rendering" : ""
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                {isPrimerPreset ? (
                  <span
                    className="h-7 w-7 rounded-full shrink-0 ring-1 ring-black/15"
                    style={{ backgroundColor: activePrimerToneObj.swatchHex }}
                  />
                ) : (
                  <span
                    className="h-7 w-7 rounded-full shrink-0 ring-1 ring-black/10 dark:ring-white/15"
                    style={FINISH_VISUALS[finishId].orbStyle}
                  />
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-[9.5px] font-semibold uppercase tracking-wider text-slate-400">
                      {isPrimerPreset ? "02 补土灰度槽" : "02 漆面质感槽"}
                    </span>
                    {(isPrimerPreset ? isPrimerToneOverridden : isFinishOverridden) && (
                      <span
                        className="h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0"
                        title="已手动覆盖默认设置"
                      />
                    )}
                  </div>
                  <div className="text-[12px] font-semibold text-slate-900 dark:text-white truncate">
                    {isPrimerPreset
                      ? `${activePrimerToneObj.name} · ${activePrimerToneObj.badge}`
                      : activeFinishObj.name}
                  </div>
                </div>
              </div>
              <DropIcon className="h-3.5 w-3.5 text-slate-400 shrink-0" weight="duotone" />
            </div>
            {renderDropHint("finish", isPrimerPreset ? "拖放到此切换补土色系" : "拖放到此更换漆面清漆")}
          </div>

          {/* BLOCK 03 · Multi-Stack Craft Layer Slot (Hidden in Primer Mode) */}
          {!isPrimerPreset && (
            <>
              <SpineNotchConnector active={rendering || snapFlashSlot === "craft"} />
              <div
                role="button"
                tabIndex={0}
                style={{ "--gk-spine-delay": "480ms" } as React.CSSProperties}
                onClick={() => setTrayTab("craft")}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setTrayTab("craft");
                  }
                }}
                onDragOver={(e) => handleSlotDragOver(e, "craft")}
                onDragLeave={(e) => handleSlotDragLeave(e, "craft")}
                onDrop={(e) => handleSlotDrop(e, "craft")}
                className={`gk-spine-block bp-subcard rounded-xl border px-3 py-2 text-left transition-[border-color,background-color,box-shadow,transform] duration-150 cursor-pointer ${
                  dragOverSlot === "craft"
                    ? "gk-spine-drop-hot border-coral bg-coral/[0.08] ring-2 ring-coral/35"
                    : isCompatibleSlot(activeDrag, "craft", isSubStyleMulti, isPrimerPreset)
                    ? "gk-spine-drop-ready border-coral/55 bg-coral/[0.03]"
                    : trayTab === "craft"
                    ? "border-coral/50 bg-white dark:bg-slate-900 shadow-xs"
                    : "border-slate-200/90 dark:border-slate-800 bg-white/90 dark:bg-slate-900/80 hover:border-slate-300"
                } ${snapFlashSlot === "craft" ? "gk-block-snap-pop" : ""} ${
                  rendering ? "gk-spine-rendering" : ""
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-[9.5px] font-semibold uppercase tracking-wider text-slate-400">
                      03 工艺叠加层
                    </span>
                    {isCraftsOverridden && (
                      <span
                        className="h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0"
                        title="已手动调整工艺层"
                      />
                    )}
                  </div>
                  <span className="font-mono text-[9.5px] text-slate-400 tabular-nums">
                    已叠 {crafts.length} 块
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <AnimatePresence initial={false} mode="popLayout">
                    {crafts.map((cid) => {
                      const c = DETAIL_CRAFT_OPTIONS.find((item) => item.id === cid);
                      if (!c) return null;
                      return (
                        <motion.span
                          key={cid}
                          layout={shouldReduceMotion ? false : "position"}
                          initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.88 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.85 }}
                          transition={{ type: "spring", duration: 0.24, bounce: 0.12 }}
                          className="gk-stacked-chip inline-flex items-center gap-1 rounded-lg border border-slate-200/90 dark:border-slate-700 bg-slate-50/90 dark:bg-slate-800/90 px-2 py-0.5 text-[10.5px] font-semibold text-slate-800 dark:text-slate-100"
                        >
                          <SparkleIcon className="h-2.5 w-2.5 text-coral shrink-0" weight="fill" />
                          <span>{c.name}</span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleCraft(cid);
                              triggerSnapFlash("craft");
                            }}
                            className="ml-0.5 rounded p-0.25 text-slate-400 hover:text-rose-500 transition-colors cursor-pointer"
                            aria-label={`移除工艺 ${c.name}`}
                          >
                            <XIcon className="h-2.5 w-2.5" weight="bold" />
                          </button>
                        </motion.span>
                      );
                    })}
                  </AnimatePresence>
                  {crafts.length < DETAIL_CRAFT_OPTIONS.length && (
                    <span className="inline-flex items-center gap-1 rounded-lg border border-dashed border-slate-300/90 dark:border-slate-700 px-2 py-0.5 text-[10px] font-medium text-slate-400">
                      <PlusIcon className="h-2.5 w-2.5" weight="bold" />
                      <span>{crafts.length === 0 ? "拖入或点选叠加工艺" : "叠加"}</span>
                    </span>
                  )}
                </div>
                {renderDropHint("craft", "松手叠加入工艺层")}
              </div>
            </>
          )}

          <SpineNotchConnector active={rendering || snapFlashSlot === "studio"} />

          {/* BLOCK 04 · Studio Backdrop & Lighting Slot (Bottom Cap) */}
          <div
            role="button"
            tabIndex={0}
            style={{ "--gk-spine-delay": isPrimerPreset ? "480ms" : "640ms" } as React.CSSProperties}
            onClick={() => setTrayTab("studio")}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setTrayTab("studio");
              }
            }}
            onDragOver={(e) => handleSlotDragOver(e, "studio")}
            onDragLeave={(e) => handleSlotDragLeave(e, "studio")}
            onDrop={(e) => handleSlotDrop(e, "studio")}
            className={`gk-spine-block gk-spine-block-bottom bp-subcard rounded-t-lg rounded-b-2xl border px-3 py-2 text-left transition-[border-color,background-color,box-shadow,transform] duration-150 cursor-pointer ${
              dragOverSlot === "studio"
                ? "gk-spine-drop-hot border-coral bg-coral/[0.08] ring-2 ring-coral/35"
                : isCompatibleSlot(activeDrag, "studio", isSubStyleMulti, isPrimerPreset)
                ? "gk-spine-drop-ready border-coral/55 bg-coral/[0.03]"
                : trayTab === "studio"
                ? "border-coral/50 bg-white dark:bg-slate-900 shadow-xs"
                : "border-slate-200/90 dark:border-slate-800 bg-white/90 dark:bg-slate-900/80 hover:border-slate-300"
            } ${snapFlashSlot === "studio" ? "gk-block-snap-pop" : ""} ${
              rendering ? "gk-spine-rendering" : ""
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-[9.5px] font-semibold uppercase tracking-wider text-slate-400">
                  {isPrimerPreset ? "03 棚拍与布光槽" : "04 棚拍与布光槽"}
                </span>
                {(isBgOverridden || isLightingOverridden) && (
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0"
                    title="已手动调整背景或打光"
                  />
                )}
              </div>
              <SunIcon className="h-3.5 w-3.5 text-slate-400 shrink-0" weight="duotone" />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 dark:border-slate-700/80 bg-slate-50/90 dark:bg-slate-800/85 px-2 py-0.5 text-[10.5px] font-semibold text-slate-800 dark:text-slate-100">
                <span
                  className="h-2.5 w-2.5 rounded-full ring-1 ring-black/20 shrink-0"
                  style={
                    activeBgObj.swatchHex === "transparent"
                      ? {
                          backgroundImage:
                            "repeating-conic-gradient(#cbd5e1 0% 25%, #ffffff 0% 50%)",
                          backgroundSize: "5px 5px",
                        }
                      : { backgroundColor: activeBgObj.swatchHex }
                  }
                />
                <span>{activeBgObj.name}</span>
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200/80 dark:border-slate-700/80 bg-slate-50/90 dark:bg-slate-800/85 px-2 py-0.5 text-[10.5px] font-semibold text-slate-700 dark:text-slate-200">
                <span>{activeLightObj.name}</span>
              </span>
            </div>
            {renderDropHint("studio", "拖放到此切换棚拍背景或打光")}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PresetCraftStackBuilder;

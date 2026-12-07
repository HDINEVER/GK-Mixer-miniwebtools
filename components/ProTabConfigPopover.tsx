import React, { useEffect, useRef, useState } from "react";
import { Reorder, useDragControls } from "motion/react";
import {
  ArrowCounterClockwise as ArrowCounterClockwiseIcon,
  ArrowDown as ArrowDownIcon,
  ArrowUp as ArrowUpIcon,
  DotsSixVertical as DotsSixVerticalIcon,
  Eye as EyeIcon,
  EyeSlash as EyeSlashIcon,
  ArrowsLeftRight as ArrowsLeftRightIcon,
} from "@phosphor-icons/react";
import { Language } from "../types";

export type ProTabId =
  | "mixer"
  | "chroma"
  | "custom"
  | "basic"
  | "brands"
  | "coloring"
  | "studio"
  | "catalog";

export const DEFAULT_PRO_TAB_ORDER: ProTabId[] = [
  "mixer",
  "chroma",
  "custom",
  "basic",
  "brands",
  "coloring",
  "studio",
  "catalog",
];

export interface ProTabsConfig {
  order: ProTabId[];
  hidden: ProTabId[];
}

export const PRO_TABS_STORAGE_KEY = "gk_pro_tabs_config_v1";

export function loadProTabsConfig(): ProTabsConfig {
  try {
    const raw = localStorage.getItem(PRO_TABS_STORAGE_KEY);
    if (!raw) return { order: [...DEFAULT_PRO_TAB_ORDER], hidden: [] };
    const parsed = JSON.parse(raw) as Partial<ProTabsConfig>;
    const validSet = new Set<ProTabId>(DEFAULT_PRO_TAB_ORDER);
    const seen = new Set<ProTabId>();
    const order: ProTabId[] = [];
    if (Array.isArray(parsed.order)) {
      for (const id of parsed.order) {
        if (validSet.has(id as ProTabId) && !seen.has(id as ProTabId)) {
          seen.add(id as ProTabId);
          order.push(id as ProTabId);
        }
      }
    }
    for (const id of DEFAULT_PRO_TAB_ORDER) {
      if (!seen.has(id)) order.push(id);
    }

    const hiddenSet = new Set<ProTabId>();
    if (Array.isArray(parsed.hidden)) {
      for (const id of parsed.hidden) {
        if (validSet.has(id as ProTabId)) hiddenSet.add(id as ProTabId);
      }
    }
    // Guarantee at least 1 tab remains visible
    if (hiddenSet.size >= order.length) {
      hiddenSet.delete(order[0]);
    }
    return { order, hidden: [...hiddenSet] };
  } catch {
    return { order: [...DEFAULT_PRO_TAB_ORDER], hidden: [] };
  }
}

export function saveProTabsConfig(config: ProTabsConfig): void {
  try {
    localStorage.setItem(PRO_TABS_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore storage quota errors
  }
}

export interface ProTabMeta {
  id: ProTabId;
  labelZh: string;
  labelEn: string;
  title?: string;
  icon: React.ReactNode;
}

interface ProTabConfigPopoverProps {
  config: ProTabsConfig;
  tabsMeta: Record<ProTabId, ProTabMeta>;
  activeTab: ProTabId;
  lang: Language;
  onChangeConfig: (next: ProTabsConfig) => void;
  onSelectTab: (tab: ProTabId) => void;
}

interface SortableTabRowProps {
  id: ProTabId;
  idx: number;
  total: number;
  meta: ProTabMeta;
  lang: Language;
  isHidden: boolean;
  isLastVisible: boolean;
  listRef: React.RefObject<HTMLDivElement | null>;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onToggleHidden: () => void;
}

const SortableTabRow: React.FC<SortableTabRowProps> = ({
  id,
  idx,
  total,
  meta,
  lang,
  isHidden,
  isLastVisible,
  listRef,
  onMoveUp,
  onMoveDown,
  onToggleHidden,
}) => {
  const dragControls = useDragControls();
  const [isDragging, setIsDragging] = useState(false);

  return (
    <Reorder.Item
      as="div"
      value={id}
      dragListener={false}
      dragControls={dragControls}
      dragConstraints={listRef}
      dragElastic={0.08}
      layout="position"
      transition={{ type: "spring", stiffness: 520, damping: 38, mass: 0.7 }}
      whileDrag={{ scale: 1.02 }}
      onDragStart={() => setIsDragging(true)}
      onDragEnd={() => setIsDragging(false)}
      style={{ position: "relative", zIndex: isDragging ? 30 : 1 }}
      className={`bp-subcard flex items-center justify-between gap-1.5 rounded-xl border px-2 py-1.5 transition-colors select-none ${
        isDragging
          ? "border-accent ring-2 ring-accent/35 shadow-lg bg-white dark:bg-slate-800"
          : isHidden
          ? "border-slate-200/70 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 opacity-65"
          : "border-slate-200/90 dark:border-slate-700/80 bg-white dark:bg-slate-800/70"
      }`}
    >
      <div
        onPointerDown={(e) => {
          if (e.pointerType === "mouse" && e.button !== 0) return;
          e.preventDefault();
          dragControls.start(e);
        }}
        className="flex items-center gap-1.5 min-w-0 flex-1 cursor-grab active:cursor-grabbing touch-none select-none"
      >
        <DotsSixVerticalIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" weight="bold" />
        <span className="text-slate-600 dark:text-slate-300 shrink-0">{meta.icon}</span>
        <span
          className={`truncate text-xs font-bold ${
            isHidden
              ? "line-through text-slate-400 dark:text-slate-500"
              : "text-slate-800 dark:text-slate-100"
          }`}
        >
          {lang === "zh" ? meta.labelZh : meta.labelEn}
        </span>
      </div>

      <div className="flex items-center gap-0.5 shrink-0">
        <button
          type="button"
          disabled={idx === 0}
          onClick={onMoveUp}
          className="p-1 rounded-md text-slate-500 hover:text-accent hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-25 cursor-pointer"
          title={lang === "zh" ? "前移" : "Move up"}
        >
          <ArrowUpIcon className="w-3 h-3" weight="bold" />
        </button>
        <button
          type="button"
          disabled={idx === total - 1}
          onClick={onMoveDown}
          className="p-1 rounded-md text-slate-500 hover:text-accent hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-25 cursor-pointer"
          title={lang === "zh" ? "后移" : "Move down"}
        >
          <ArrowDownIcon className="w-3 h-3" weight="bold" />
        </button>
        <button
          type="button"
          disabled={isLastVisible}
          onClick={onToggleHidden}
          className={`p-1 rounded-md transition cursor-pointer disabled:opacity-30 ${
            isHidden
              ? "text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
              : "text-emerald-600 dark:text-emerald-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
          }`}
          title={
            isLastVisible
              ? lang === "zh"
                ? "至少保留 1 个显示标签"
                : "Keep at least 1 visible tab"
              : isHidden
              ? lang === "zh"
                ? "恢复显示该标签"
                : "Show tab"
              : lang === "zh"
              ? "隐藏该标签"
              : "Hide tab"
          }
        >
          {isHidden ? (
            <EyeSlashIcon className="w-3.5 h-3.5" weight="bold" />
          ) : (
            <EyeIcon className="w-3.5 h-3.5" weight="bold" />
          )}
        </button>
      </div>
    </Reorder.Item>
  );
};

export const ProTabConfigPopover: React.FC<ProTabConfigPopoverProps> = ({
  config,
  tabsMeta,
  activeTab,
  lang,
  onChangeConfig,
  onSelectTab,
}) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const hiddenSet = new Set<ProTabId>(config.hidden);
  const visibleCount = config.order.length - hiddenSet.size;
  const hiddenOrdered = config.order.filter((id) => hiddenSet.has(id));
  const isCustomized =
    config.hidden.length > 0 ||
    config.order.some((id, idx) => id !== DEFAULT_PRO_TAB_ORDER[idx]);

  const moveItem = (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx || toIdx < 0 || toIdx >= config.order.length) return;
    const nextOrder = [...config.order];
    const [moved] = nextOrder.splice(fromIdx, 1);
    nextOrder.splice(toIdx, 0, moved);
    onChangeConfig({ ...config, order: nextOrder });
  };

  const toggleHidden = (id: ProTabId) => {
    const isCurrentlyHidden = hiddenSet.has(id);
    if (!isCurrentlyHidden && visibleCount <= 1) return; // keep at least 1 visible tab
    const nextHidden = isCurrentlyHidden
      ? config.hidden.filter((h) => h !== id)
      : [...config.hidden, id];
    onChangeConfig({ ...config, hidden: nextHidden });

    // If user hid the currently active tab, switch to the first visible tab
    if (!isCurrentlyHidden && activeTab === id) {
      const nextHiddenSet = new Set<ProTabId>(nextHidden);
      const firstVisible = config.order.find((t) => !nextHiddenSet.has(t));
      if (firstVisible) onSelectTab(firstVisible);
    }
  };

  const handleReset = () => {
    onChangeConfig({ order: [...DEFAULT_PRO_TAB_ORDER], hidden: [] });
  };

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`bp-btn gk-top-action-btn h-9 ${
          hiddenOrdered.length > 0 ? "px-2.5" : "w-9"
        } flex items-center justify-center gap-1 rounded-2xl border text-xs font-bold transition cursor-pointer whitespace-nowrap ${
          open
            ? "bp-pill-active border-accent bg-accent text-white"
            : "border-slate-200/80 dark:border-slate-700/80 bg-white/90 dark:bg-slate-900/90 text-slate-600 dark:text-slate-300 hover:border-accent hover:text-accent shadow-2xs"
        }`}
        title={
          lang === "zh"
            ? "自定义顶部标签顺序与显示/隐藏（保存在本地浏览器）"
            : "Customize tab order & visibility (saved locally)"
        }
        aria-label="Customize tabs"
      >
        <ArrowsLeftRightIcon className="w-3.5 h-3.5 shrink-0" weight="bold" />
        {hiddenOrdered.length > 0 && (
          <span className="font-mono text-[10px] font-black leading-none tabular-nums">
            +{hiddenOrdered.length}
          </span>
        )}
      </button>

      {open && (
        <div className="bp-subcard-lg absolute right-0 top-full mt-2 z-50 w-72 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 shadow-2xl space-y-2.5">
          {/* Header */}
          <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-100 dark:border-slate-800">
            <div className="min-w-0">
              <div className="text-xs font-black text-slate-800 dark:text-slate-100">
                {lang === "zh" ? "自定义顶部标签栏" : "Customize Top Tabs"}
              </div>
              <div className="text-[10px] text-slate-400">
                {lang === "zh" ? "拖拽排序 · 点击眼睛隐藏不常用项" : "Drag to reorder · Toggle visibility"}
              </div>
            </div>
            {isCustomized && (
              <button
                type="button"
                onClick={handleReset}
                className="bp-pill inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-[10px] font-bold text-slate-600 dark:text-slate-300 hover:border-accent hover:text-accent cursor-pointer shrink-0"
                title={lang === "zh" ? "恢复默认顺序并显示全部标签" : "Reset to default"}
              >
                <ArrowCounterClockwiseIcon className="w-3 h-3" weight="bold" />
                <span>{lang === "zh" ? "恢复默认" : "Reset"}</span>
              </button>
            )}
          </div>

          {/* Quick Jump to Hidden Tabs (so hiding never locks you out) */}
          {hiddenOrdered.length > 0 && (
            <div className="space-y-1 pb-2 border-b border-slate-100 dark:border-slate-800">
              <div className="text-[10px] font-bold text-slate-400">
                {lang === "zh" ? "已隐藏标签（点击可临时直达）：" : "Hidden tabs (click to open):"}
              </div>
              <div className="flex flex-wrap gap-1">
                {hiddenOrdered.map((id) => {
                  const meta = tabsMeta[id];
                  const isActive = activeTab === id;
                  return (
                    <button
                      key={`jump-${id}`}
                      type="button"
                      onClick={() => {
                        onSelectTab(id);
                        setOpen(false);
                      }}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold transition cursor-pointer ${
                        isActive
                          ? "bp-pill-active border-accent bg-accent text-white"
                          : "bp-pill border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-accent"
                      }`}
                    >
                      {meta.icon}
                      <span>{lang === "zh" ? meta.labelZh : meta.labelEn}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Reorder + Visibility List (live spring sliding reorder) */}
          <Reorder.Group
            as="div"
            ref={listRef}
            axis="y"
            layoutScroll
            values={config.order}
            onReorder={(nextOrder) => onChangeConfig({ ...config, order: nextOrder })}
            className="space-y-1 max-h-[380px] overflow-y-auto overflow-x-hidden px-0.5 py-0.5"
          >
            {config.order.map((id, idx) => {
              const isHidden = hiddenSet.has(id);
              const isLastVisible = !isHidden && visibleCount <= 1;
              return (
                <SortableTabRow
                  key={id}
                  id={id}
                  idx={idx}
                  total={config.order.length}
                  meta={tabsMeta[id]}
                  lang={lang}
                  isHidden={isHidden}
                  isLastVisible={isLastVisible}
                  listRef={listRef}
                  onMoveUp={() => moveItem(idx, idx - 1)}
                  onMoveDown={() => moveItem(idx, idx + 1)}
                  onToggleHidden={() => toggleHidden(id)}
                />
              );
            })}
          </Reorder.Group>

          <div className="pt-1 text-[10px] text-slate-400 leading-snug">
            {lang === "zh"
              ? "配置自动保存至当前浏览器本地；也可直接在顶部栏拖动标签调换位置。"
              : "Saved locally in this browser. You can also drag tabs directly on the bar."}
          </div>
        </div>
      )}
    </div>
  );
};

export default ProTabConfigPopover;

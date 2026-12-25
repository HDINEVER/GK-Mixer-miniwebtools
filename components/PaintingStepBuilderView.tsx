import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { FloatingSwatchNode, Language, PaintingStep } from "../types";
import {
  buildStepParams,
  inferStepsFromNodes,
  parseStepParams,
  STEP_PRESET_REGISTRY,
  findStepPreset,
  PresetItem,
} from "../utils/projectSharing";
import { localizedBrand } from "../utils/paintCatalog";
import {
  SparkleIcon,
  PlusIcon,
  TrashIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  StackIcon,
  DropIcon,
  WindIcon,
  CheckCircleIcon,
  CaretDownIcon,
  CaretUpIcon,
  DotsSixVerticalIcon,
  SlidersHorizontalIcon,
  TargetIcon,
  LightbulbIcon,
  PaintBrushIcon,
  LightningIcon,
  TrophyIcon,
} from "@phosphor-icons/react";

interface PaintingStepBuilderViewProps {
  steps: PaintingStep[];
  nodes: FloatingSwatchNode[];
  onChangeSteps: (nextSteps: PaintingStep[]) => void;
  lang: Language;
}

type StepDragPayload =
  | {
      source: "toolbox";
      presetCode: string;
      label: string;
      color: string;
    }
  | {
      source: "pipeline";
      stepId: string;
      fromIndex: number;
      label: string;
      color: string;
    };

const NOZZLE_OPTIONS = [
  { value: "0.18~0.2mm", title: "0.18 ~ 0.2mm", subtitle: "极细高光 · 阴影勾线" },
  { value: "0.3mm", title: "0.3mm", subtitle: "标准通用口径 · 主色平喷" },
  { value: "0.3~0.5mm", title: "0.3 ~ 0.5mm", subtitle: "金属色 · 珍珠色柔喷" },
  { value: "0.5mm", title: "0.5mm", subtitle: "水补土打底 · 大面光油" },
  { value: "1号貂毛笔", title: "1号貂毛笔", subtitle: "战锤 Base 底涂 · Layer 层涂 · Glaze" },
  { value: "0号面相笔", title: "0号面相笔", subtitle: "Recess 凹槽暗线 · Volumetric 点拍" },
  { value: "00号极细笔", title: "00号极细笔", subtitle: "Fine Edge 刀锋高光 · Dot 尖角高光" },
  { value: "2号储水笔", title: "2号储水/阴影笔", subtitle: "Shade 全局渍洗 · Contrast 对比漆" },
  { value: "圆头干扫笔", title: "圆头干扫笔", subtitle: "Slapchop 黑白灰干扫 · 棱边质感" },
  { value: "海绵块+00号笔", title: "海绵块 + 00号笔", subtitle: "Sponge Chipping 海绵掉漆战损" },
  { value: "无", title: "无", subtitle: "非喷笔/通用工序" },
];

const RATIO_OPTIONS = [
  { value: "无", title: "无", subtitle: "非喷涂工序" },
  { value: "原液直喷", title: "原液直喷", subtitle: "金属底漆 · 喷罐抽漆" },
  { value: "原液直涂", title: "原液直涂", subtitle: "Citadel Shade 渍洗 · 特效漆" },
  { value: "Contrast原液", title: "Contrast 原液", subtitle: "战锤对比漆一步流着色" },
  { value: "原液滤干", title: "原液滤干", subtitle: "Dry 干扫膏 · 海绵掉漆" },
  { value: "1:0.3(湿盘)", title: "1:0.3 (湿盘微润)", subtitle: "Citadel Base 两遍薄涂 · 尖角高光" },
  { value: "1:0.5", title: "1:0.5", subtitle: "Chunky 粗高光 · Fine Edge 刀锋棱边" },
  { value: "1:0.8", title: "1:0.8", subtitle: "Citadel Layer 层涂 · NMM 排带" },
  { value: "1:1.0", title: "1:1.0", subtitle: "水性漆标准 · 高遮盖" },
  { value: "1:1.5(缓干)", title: "1:1.5 (缓干)", subtitle: "高光湿喷 · 水贴喷砂层" },
  { value: "1:2.0", title: "1:2.0", subtitle: "硝基主色 · 水补土标准" },
  { value: "1:2.5", title: "1:2.5", subtitle: "阴影高光 · 糖果透明罩染" },
  { value: "1:3.0", title: "1:3.0", subtitle: "MAX细喷 · Soft Shade 柔化暗部" },
  { value: "1:4.0(Glaze)", title: "1:4.0 (Glaze 罩染)", subtitle: "透明罩染融合 · 冷暖色偏滤镜" },
  { value: "1:5.0", title: "1:5.0", subtitle: "刻线渗线" },
  { value: "1:6.0", title: "1:6.0", subtitle: "Grimdark 暗黑珐琅渍洗" },
  { value: "1:8.0", title: "1:8.0", subtitle: "大面积水洗渍洗 · 滤镜" },
];

const PRESSURE_OPTIONS = [
  { value: "无", title: "无", subtitle: "手涂 / 隐藏气压" },
  { value: "0.5bar/7psi", title: "0.5bar (7psi)", subtitle: "极细迷彩 · 0.2近距勾线 · OSL" },
  { value: "0.8bar/12psi", title: "0.8bar (12psi)", subtitle: "MAX阴影 · 金属珍珠柔喷" },
  { value: "1.0bar/15psi", title: "1.0bar (15psi)", subtitle: "小零件薄喷 · 透明罩染" },
  { value: "1.2bar/18psi", title: "1.2bar (18psi)", subtitle: "标准主色十字平喷 · 基准" },
  { value: "1.5bar/22psi", title: "1.5bar (22psi)", subtitle: "大平面外甲 · 水性漆雾化" },
  { value: "1.8bar/26psi", title: "1.8bar (26psi)", subtitle: "水补土打底 · 镜面湿喷" },
  { value: "2.2bar/32psi", title: "2.2bar (32psi)", subtitle: "粗水补土 · GK树脂高雾化" },
];

const TECHNIQUE_OPTIONS = [
  "十字薄喷 2~3 遍",
  "薄喷 1~2 遍",
  "薄喷 2 遍",
  "湿喷流平",
  "远距低压柔喷",
  "细喷柔边填涂",
  "黑底➔45°灰➔90°白顶光",
  "先浅后深压实",
  "面相笔点涂",
  "两遍薄涂 (Two Thin Coats)",
  "导流凹槽+吸除积漆",
  "沿装甲接缝精准填线",
  "向背光侧单向拉暗",
  "留暗槽分阶叠涂受光面",
  "沿棱边画宽过渡亮带",
  "笔腹45°侧刮刀锋亮线",
  "笔尖轻点转角与铆钉顶点",
  "笔尖密集点拍+排线过渡",
  "吸干笔肚多层薄罩融合",
  "浅底单层快涂定向导流",
  "黑底➔灰重扫➔白轻扫棱角",
  "深棕➔金黄➔纯白高反差排带",
  "海绵轻拍黑斑+亮线托底",
  "棱线低压细喷",
  "受光面中心提亮",
  "留边薄喷透色",
  "光油隔离+叠喷",
  "低压柔喷+罩光",
  "白心打底+柔边荧光",
  "点流单向擦拭",
  "火机油单向擦拭",
  "棉签白电油擦高光",
  "滤干轻扫棱边",
  "面相笔点绘棱角",
  "海绵擦拭+点涂",
  "蓝盖定位+绿盖软化",
  "远距干喷隔离",
  "缓干湿喷流平",
  "#1500水砂纸平光",
  "#2000+三目抛光",
  "#400➔#1000砂纸",
  "洗剂浸泡晾干",
];

const CATEGORY_GROUPS: Array<{
  key: PresetItem["category"];
  shortLabel: string;
  label: string;
}> = [
  { key: "basic", shortLabel: "基础", label: "基础处理 · 打磨 / 补土 / 清洗" },
  { key: "main", shortLabel: "主色", label: "主色喷涂 · 底色 / 平喷 / 分色" },
  { key: "advanced", shortLabel: "光影", label: "进阶技法 · 光影 / 罩染 / 旧化 / 水贴" },
  { key: "topcoat", shortLabel: "封层", label: "封层保护 · 消光 / 光油 / 抛光" },
  { key: "handpaint", shortLabel: "手涂", label: "微缩手涂 · 分层提亮 / 刀锋棱边 / 点拍" },
];

export const PaintingStepBuilderView: React.FC<PaintingStepBuilderViewProps> = ({
  steps,
  nodes,
  onChangeSteps,
  lang,
}) => {
  const [presetCategoryFilter, setPresetCategoryFilter] = useState<"all" | PresetItem["category"]>("all");
  const [presetSearchQuery, setPresetSearchQuery] = useState("");
  const [customTitle, setCustomTitle] = useState("");
  const [mobileToolboxOpen, setMobileToolboxOpen] = useState(false);
  const [showTechniqueHints, setShowTechniqueHints] = useState(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("gk_show_step_hints");
      return saved !== null ? saved === "true" : true;
    }
    return true;
  });
  const [openMenu, setOpenMenu] = useState<{
    stepId: string;
    field: "paint" | "nozzle" | "ratio" | "pressure" | "technique";
  } | null>(null);

  // Blockly magnetic drag-and-insert / drag-to-reorder state
  const [dragState, setDragState] = useState<StepDragPayload | null>(null);
  const [dropInsertIndex, setDropInsertIndex] = useState<number | null>(null);
  const [snapFlashStepId, setSnapFlashStepId] = useState<string | null>(null);
  const flashTimerRef = useRef<number | null>(null);
  const pipelineContainerRef = useRef<HTMLDivElement | null>(null);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    return () => {
      if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    };
  }, []);

  // Dismiss any open inline parameter menu on outside click or Escape
  useEffect(() => {
    if (!openMenu) return;
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest("[data-step-menu-root='true']")) return;
      setOpenMenu(null);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenu(null);
    };
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [openMenu]);

  const triggerSnapFlash = (stepId: string) => {
    setSnapFlashStepId(stepId);
    if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => {
      setSnapFlashStepId((prev) => (prev === stepId ? null : prev));
    }, 320);
  };

  const toggleTechniqueHints = () => {
    setShowTechniqueHints((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        localStorage.setItem("gk_show_step_hints", String(next));
      }
      return next;
    });
  };

  const handleSmartInfer = () => {
    const inferred = inferStepsFromNodes(nodes);
    onChangeSteps(inferred);
    if (inferred[0]) triggerSnapFlash(inferred[0].id);
  };

  const buildStepFromPreset = (preset: PresetItem, matchedNode?: FloatingSwatchNode): PaintingStep => ({
    id: `step-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    iconName: preset.lucideIcon || "PaintBrushBroad",
    actionText: preset.defaultName,
    actionCode: preset.code,
    paintID: matchedNode ? `${matchedNode.paintBrand} ${matchedNode.paintCode}` : undefined,
    ratioAndPressure: buildStepParams(
      preset.defaultRatio || "无",
      preset.defaultPressure || "无",
      preset.defaultMethod,
      preset.defaultNozzle || "无"
    ),
    nozzle: preset.defaultNozzle,
  });

  const handleApplyWarhammerPipeline = (codes: string[]) => {
    const now = Date.now();
    const mapped: Array<PaintingStep | null> = codes.map((code, idx) => {
      const preset = STEP_PRESET_REGISTRY.find((p) => p.code === code);
      if (!preset) return null;
      const matchedNode = nodes[Math.min(idx, Math.max(0, nodes.length - 1))] || nodes[0];
      return {
        id: `step-${now}-${idx}-${code}`,
        iconName: preset.lucideIcon || "PaintBrushBroad",
        actionText: preset.defaultName,
        actionCode: preset.code,
        paintID: matchedNode ? `${matchedNode.paintBrand} ${matchedNode.paintCode}` : undefined,
        ratioAndPressure: buildStepParams(
          preset.defaultRatio || "无",
          preset.defaultPressure || "无",
          preset.defaultMethod,
          preset.defaultNozzle || "无"
        ),
        nozzle: preset.defaultNozzle,
      };
    });
    const nextSteps = mapped.filter((s): s is PaintingStep => s !== null);
    if (nextSteps.length > 0) {
      onChangeSteps(nextSteps);
      triggerSnapFlash(nextSteps[0].id);
      setMobileToolboxOpen(false);
    }
  };

  const handleInsertPresetAt = (preset: PresetItem, insertAt: number) => {
    const newStep = buildStepFromPreset(preset, nodes[0]);
    const clamped = Math.max(0, Math.min(steps.length, insertAt));
    const next = [...steps];
    next.splice(clamped, 0, newStep);
    onChangeSteps(next);
    triggerSnapFlash(newStep.id);
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle.trim()) return;
    const firstNode = nodes[0];
    const newStep: PaintingStep = {
      id: `step-${Date.now()}`,
      iconName: "PaintBrushBroad",
      actionText: customTitle.trim(),
      actionCode: "bp",
      paintID: firstNode ? `${firstNode.paintBrand} ${firstNode.paintCode}` : undefined,
      ratioAndPressure: "1:2.0 | 1.2bar/18psi | 十字薄喷 2~3 遍 | 0.3mm",
      nozzle: "0.3mm",
    };
    onChangeSteps([...steps, newStep]);
    setCustomTitle("");
    triggerSnapFlash(newStep.id);
  };

  const moveStep = (index: number, dir: -1 | 1) => {
    const targetIdx = index + dir;
    if (targetIdx < 0 || targetIdx >= steps.length) return;
    const next = [...steps];
    const [removed] = next.splice(index, 1);
    next.splice(targetIdx, 0, removed);
    onChangeSteps(next);
    triggerSnapFlash(removed.id);
  };

  const reorderStepToInsertIndex = (fromIndex: number, insertAt: number) => {
    if (fromIndex < 0 || fromIndex >= steps.length) return;
    if (insertAt === fromIndex || insertAt === fromIndex + 1) return;
    const next = [...steps];
    const [moved] = next.splice(fromIndex, 1);
    const adjustedIndex = insertAt > fromIndex ? insertAt - 1 : insertAt;
    next.splice(Math.max(0, Math.min(next.length, adjustedIndex)), 0, moved);
    onChangeSteps(next);
    triggerSnapFlash(moved.id);
  };

  const deleteStep = (id: string) => {
    onChangeSteps(steps.filter((s) => s.id !== id));
  };

  const updateStepParam = (
    step: PaintingStep,
    field: "paint" | "nozzle" | "ratio" | "pressure" | "technique",
    value: string
  ) => {
    const parsed = parseStepParams(step.ratioAndPressure, step.nozzle);
    const nextSteps = steps.map((s) => {
      if (s.id !== step.id) return s;
      if (field === "paint") {
        return { ...s, paintID: value || undefined };
      }
      const nextNozzle = field === "nozzle" ? (value === "无" ? "" : value) : parsed.nozzle;
      const nextRatio = field === "ratio" ? (value === "无" ? "" : value) : parsed.ratio;
      const nextPressure = field === "pressure" ? (value === "无" ? "" : value) : parsed.pressure;
      const nextTech = field === "technique" ? value : parsed.technique;
      return {
        ...s,
        nozzle: nextNozzle || undefined,
        ratioAndPressure: buildStepParams(nextRatio, nextPressure, nextTech, nextNozzle),
      };
    });
    onChangeSteps(nextSteps);
    setOpenMenu(null);
  };

  const resolvePaintNode = (paintID?: string): FloatingSwatchNode | undefined => {
    if (!paintID) return undefined;
    return nodes.find(
      (n) =>
        `${n.paintBrand} ${n.paintCode}`.toLowerCase() === paintID.toLowerCase() ||
        n.paintCode.toLowerCase() === paintID.toLowerCase()
    );
  };

  const stepColor = (step: PaintingStep) => {
    const preset = findStepPreset(step.actionCode || step.actionText);
    return preset?.themeColorHex || "#EC4899";
  };

  // Drag handlers
  const startDrag = (e: React.DragEvent, payload: StepDragPayload) => {
    setOpenMenu(null);
    setDragState(payload);
    try {
      e.dataTransfer.effectAllowed = payload.source === "pipeline" ? "move" : "copy";
      e.dataTransfer.setData("application/x-gk-step", JSON.stringify(payload));
      e.dataTransfer.setData("text/plain", payload.label);
    } catch {
      /* ignore WebView quirks */
    }
  };

  const endDrag = () => {
    setDragState(null);
    setDropInsertIndex(null);
  };

  const isValidInsertIndex = (idx: number, drag: StepDragPayload | null): boolean => {
    if (!drag) return false;
    if (drag.source === "pipeline") {
      return idx !== drag.fromIndex && idx !== drag.fromIndex + 1;
    }
    return true;
  };

  const handleCardDragOver = (e: React.DragEvent, index: number) => {
    if (!dragState) return;
    e.preventDefault();
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const insertIdx = e.clientY < rect.top + rect.height / 2 ? index : index + 1;
    e.dataTransfer.dropEffect = dragState.source === "pipeline" ? "move" : "copy";
    if (isValidInsertIndex(insertIdx, dragState)) {
      if (dropInsertIndex !== insertIdx) setDropInsertIndex(insertIdx);
    } else if (dropInsertIndex !== null) {
      setDropInsertIndex(null);
    }
  };

  const handleSeamDragOver = (e: React.DragEvent, insertIdx: number) => {
    if (!dragState) return;
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = dragState.source === "pipeline" ? "move" : "copy";
    if (isValidInsertIndex(insertIdx, dragState)) {
      if (dropInsertIndex !== insertIdx) setDropInsertIndex(insertIdx);
    }
  };

  const handlePipelineDrop = (e: React.DragEvent, explicitInsertIdx?: number) => {
    e.preventDefault();
    e.stopPropagation();
    let payload = dragState;
    if (!payload) {
      try {
        const raw = e.dataTransfer.getData("application/x-gk-step");
        if (raw) payload = JSON.parse(raw) as StepDragPayload;
      } catch {
        payload = null;
      }
    }
    const targetIdx =
      typeof explicitInsertIdx === "number"
        ? explicitInsertIdx
        : dropInsertIndex !== null
        ? dropInsertIndex
        : steps.length;

    setDragState(null);
    setDropInsertIndex(null);

    if (!payload) return;
    if (payload.source === "toolbox") {
      const preset = STEP_PRESET_REGISTRY.find((p) => p.code === payload!.presetCode);
      if (preset) {
        handleInsertPresetAt(preset, targetIdx);
      }
    } else if (payload.source === "pipeline") {
      reorderStepToInsertIndex(payload.fromIndex, targetIdx);
    }
  };

  const filteredGroups = useMemo(() => {
    const q = presetSearchQuery.trim().toLowerCase();
    return CATEGORY_GROUPS.filter(
      (group) => presetCategoryFilter === "all" || group.key === presetCategoryFilter
    )
      .map((group) => ({
        group,
        presets: STEP_PRESET_REGISTRY.filter(
          (p) =>
            p.category === group.key &&
            (!q ||
              p.defaultName.toLowerCase().includes(q) ||
              p.defaultMethod.toLowerCase().includes(q) ||
              (p.nomokenTip && p.nomokenTip.toLowerCase().includes(q)))
        ),
      }))
      .filter((entry) => entry.presets.length > 0);
  }, [presetCategoryFilter, presetSearchQuery]);

  const renderDropSlot = (insertIdx: number, isSeamBetweenBlocks: boolean) => {
    const isHot = dropInsertIndex === insertIdx && isValidInsertIndex(insertIdx, dragState);
    const displayNum =
      dragState?.source === "pipeline" && insertIdx > dragState.fromIndex
        ? insertIdx
        : insertIdx + 1;

    return (
      <div
        onDragOver={(e) => handleSeamDragOver(e, insertIdx)}
        onDrop={(e) => handlePipelineDrop(e, insertIdx)}
        className={`relative flex flex-col items-center justify-center transition-[padding] duration-150 ${
          isHot ? "py-1.5" : isSeamBetweenBlocks ? "py-0" : dragState ? "py-1" : "py-0"
        }`}
      >
        {isSeamBetweenBlocks && !isHot && (
          <div className="gk-spine-connector" aria-hidden="true">
            <span className={`gk-spine-notch ${dragState ? "gk-spine-notch-active" : ""}`} />
          </div>
        )}
        {isHot && dragState && (
          <div className="gk-pipeline-drop-bar w-full rounded-xl border border-dashed border-coral bg-coral/12 px-3 py-1.5 text-center text-[11px] font-semibold text-coral flex items-center justify-center gap-1.5">
            <span
              className="h-2 w-2 rounded-full shrink-0"
              style={{ backgroundColor: dragState.color }}
            />
            <span>
              {dragState.source === "pipeline"
                ? `松手移至第 ${displayNum} 步 · ${dragState.label}`
                : `松手插入为第 ${displayNum} 步 · ${dragState.label}`}
            </span>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-3.5">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
            <StackIcon className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" weight="duotone" />
            <span>涂装工序流水线</span>
            <span className="font-mono text-[10.5px] font-semibold text-slate-400 tabular-nums">
              {steps.length} 步
            </span>
          </h4>
          <p className="text-[11px] text-slate-400">
            从左侧拖入任意两步之间插缝卡合 · 主轴内抓住左侧手柄上下拖拽排序
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={toggleTechniqueHints}
            className={`inline-flex h-8 items-center justify-center gap-1.5 rounded-full border px-2.5 text-xs font-semibold transition-colors cursor-pointer ${
              showTechniqueHints
                ? "bp-pill-active bg-amber-100 dark:bg-amber-900/60 border-amber-300 dark:border-amber-600 text-amber-800 dark:text-amber-200"
                : "bp-pill bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            }`}
            title="切换涂装标准技法说明与气压参数注释"
          >
            <LightbulbIcon
              className="h-3.5 w-3.5 shrink-0"
              weight={showTechniqueHints ? "duotone" : "regular"}
            />
            <span>技法提示</span>
          </button>

          <button
            type="button"
            onClick={handleSmartInfer}
            className="bp-pill inline-flex h-8 items-center justify-center gap-1.5 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-300/80 dark:border-amber-700 px-2.5 text-xs font-semibold text-amber-700 dark:text-amber-300 hover:bg-amber-100 transition-colors cursor-pointer"
            title="根据当前零件已指派的油漆自动推导完整喷涂工序"
          >
            <SparkleIcon className="h-3.5 w-3.5 shrink-0" weight="duotone" />
            <span>智能推导</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setPresetCategoryFilter((prev) => (prev === "handpaint" ? "all" : "handpaint"));
              setMobileToolboxOpen(true);
            }}
            className={`inline-flex h-8 items-center justify-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors cursor-pointer ${
              presetCategoryFilter === "handpaint"
                ? "bp-pill-active bg-sky-600 border-sky-700 text-white shadow-sm"
                : "bp-pill bg-sky-50 dark:bg-sky-950/60 border-sky-300 dark:border-sky-700 text-sky-700 dark:text-sky-300 hover:bg-sky-100"
            }`}
            title="筛选微缩战棋手涂工序与一键重甲流派模板"
          >
            <PaintBrushIcon className="h-3.5 w-3.5 shrink-0" weight="duotone" />
            <span>手涂工序</span>
          </button>

          {/* Mobile-only Toolbox Accordion Toggle (Desktop keeps Toolbox open side-by-side) */}
          <button
            type="button"
            onClick={() => setMobileToolboxOpen((v) => !v)}
            className="lg:hidden bp-pill-active inline-flex h-8 items-center justify-center gap-1 rounded-full bg-coral px-3 text-xs font-semibold text-white shadow-sm cursor-pointer"
          >
            <PlusIcon className="h-3.5 w-3.5" weight="bold" />
            <span>{mobileToolboxOpen ? "收起积木库" : "添加工序"}</span>
            {mobileToolboxOpen ? (
              <CaretUpIcon className="h-3 w-3" weight="bold" />
            ) : (
              <CaretDownIcon className="h-3 w-3" weight="bold" />
            )}
          </button>
        </div>
      </div>

      {/* Blockly Split Workbench: Left 5 cols Persistent Toolbox + Right 7 cols Interlocking Magnetic Pipeline */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* LEFT (5 cols on lg+): Draggable Step Block Toolbox */}
        <aside
          className={`${
            mobileToolboxOpen ? "block" : "hidden lg:block"
          } lg:col-span-5 bp-subcard rounded-2xl border border-slate-200/85 dark:border-slate-800 bg-white/85 dark:bg-slate-900/75 p-3 space-y-2.5 lg:sticky lg:top-20`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11.5px] font-semibold text-slate-800 dark:text-slate-100">
              工序积木库
            </span>
            <span className="text-[10px] text-slate-400">拖入右轴插缝 · 单击追加</span>
          </div>

          {/* Category Filter Pills */}
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => setPresetCategoryFilter("all")}
              className={`rounded-lg px-2 py-1 text-[10.5px] font-semibold transition-colors cursor-pointer ${
                presetCategoryFilter === "all"
                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
              }`}
            >
              全部 ({STEP_PRESET_REGISTRY.length})
            </button>
            {CATEGORY_GROUPS.map((g) => {
              const count = STEP_PRESET_REGISTRY.filter((p) => p.category === g.key).length;
              const active = presetCategoryFilter === g.key;
              return (
                <button
                  key={g.key}
                  type="button"
                  onClick={() => setPresetCategoryFilter(g.key)}
                  className={`rounded-lg px-2 py-1 text-[10.5px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? g.key === "handpaint"
                        ? "bg-sky-600 text-white"
                        : "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                      : g.key === "handpaint"
                      ? "bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 hover:bg-sky-100"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                  }`}
                >
                  {g.shortLabel} ({count})
                </button>
              );
            })}
          </div>

          {/* Search Input */}
          <input
            type="text"
            value={presetSearchQuery}
            onChange={(e) => setPresetSearchQuery(e.target.value)}
            placeholder="搜索积木 (如 补土 / MAX / 渗线 / Base / Edge)…"
            className="bp-input w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-900 dark:text-white"
          />

          {/* Quick Miniature Handpaint 1-Click Pipeline Presets */}
          {presetCategoryFilter === "handpaint" && !presetSearchQuery.trim() && (
            <div className="rounded-xl border border-sky-200/80 dark:border-sky-800/80 bg-sky-50/70 dark:bg-sky-950/35 p-2 space-y-1.5">
              <div className="text-[10px] font-semibold text-sky-800 dark:text-sky-300 flex items-center justify-between">
                <span className="inline-flex items-center gap-1">
                  <LightningIcon className="w-3 h-3 shrink-0" weight="duotone" />
                  <span>微缩手涂成套积木流</span>
                </span>
                <span className="font-mono text-[9px] opacity-75">一键整套套用</span>
              </div>
              <div className="grid grid-cols-1 gap-1">
                <button
                  type="button"
                  onClick={() =>
                    handleApplyWarhammerPipeline([
                      "wh_base",
                      "wh_recess",
                      "wh_soft",
                      "wh_chunky",
                      "wh_edge",
                      "wh_dot",
                    ])
                  }
                  className="w-full flex items-center justify-between rounded-lg bg-white dark:bg-slate-900 border border-sky-200 dark:border-sky-800 px-2 py-1.5 text-left text-[11px] font-semibold text-slate-800 dark:text-slate-100 hover:border-sky-500 transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <TrophyIcon className="w-3.5 h-3.5 text-amber-500 shrink-0" weight="duotone" />
                    <span className="truncate">重甲官方盒照流 6 步</span>
                  </span>
                  <span className="font-mono text-[9.5px] text-sky-600 dark:text-sky-400 shrink-0">
                    套用 →
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleApplyWarhammerPipeline([
                      "wh_base",
                      "wh_recess",
                      "wh_stipple",
                      "wh_glaze",
                      "wh_dot",
                    ])
                  }
                  className="w-full flex items-center justify-between rounded-lg bg-white dark:bg-slate-900 border border-sky-200 dark:border-sky-800 px-2 py-1.5 text-left text-[11px] font-semibold text-slate-800 dark:text-slate-100 hover:border-sky-500 transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <SparkleIcon className="w-3.5 h-3.5 text-sky-500 shrink-0" weight="duotone" />
                    <span className="truncate">大师赛体积光点拍 5 步</span>
                  </span>
                  <span className="font-mono text-[9.5px] text-sky-600 dark:text-sky-400 shrink-0">
                    套用 →
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleApplyWarhammerPipeline([
                      "wh_slapchop",
                      "wh_contrast",
                      "wh_edge",
                      "mt",
                    ])
                  }
                  className="w-full flex items-center justify-between rounded-lg bg-white dark:bg-slate-900 border border-sky-200 dark:border-sky-800 px-2 py-1.5 text-left text-[11px] font-semibold text-slate-800 dark:text-slate-100 hover:border-sky-500 transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <LightningIcon className="w-3.5 h-3.5 text-indigo-500 shrink-0" weight="duotone" />
                    <span className="truncate">黑白灰干扫 + 对比快涂 4 步</span>
                  </span>
                  <span className="font-mono text-[9.5px] text-sky-600 dark:text-sky-400 shrink-0">
                    套用 →
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* Draggable Preset Blocks List */}
          <div className="max-h-[430px] overflow-y-auto space-y-2.5 pr-0.5">
            {filteredGroups.map(({ group, presets }) => (
              <div key={group.key} className="space-y-1">
                <div className="text-[10px] font-semibold text-slate-400 px-0.5">
                  {group.label}
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  {presets.map((preset) => {
                    const summary =
                      [preset.defaultNozzle, preset.defaultRatio, preset.defaultPressure]
                        .filter(Boolean)
                        .join(" · ") || preset.defaultMethod;
                    return (
                      <button
                        key={preset.code}
                        type="button"
                        draggable
                        onDragStart={(e) =>
                          startDrag(e, {
                            source: "toolbox",
                            presetCode: preset.code,
                            label: preset.defaultName,
                            color: preset.themeColorHex || "#6366F1",
                          })
                        }
                        onDragEnd={endDrag}
                        onClick={() => handleInsertPresetAt(preset, steps.length)}
                        className="gk-drag-card group relative flex items-center gap-2 overflow-hidden rounded-xl border border-slate-200/85 dark:border-slate-800 bg-white dark:bg-slate-900/90 hover:border-slate-300 dark:hover:border-slate-700 pl-2.5 pr-2 py-1.5 text-left transition-[border-color,background-color,transform] duration-150 active:scale-[0.985] cursor-grab active:cursor-grabbing"
                      >
                        {/* Left Blockly Color Coding Strip */}
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-0 bottom-0 w-[3.5px]"
                          style={{ backgroundColor: preset.themeColorHex || "#6366F1" }}
                        />
                        <DotsSixVerticalIcon
                          className="h-3.5 w-3.5 shrink-0 text-slate-300 dark:text-slate-600 group-hover:text-slate-500 transition-colors"
                          weight="bold"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11.5px] font-semibold text-slate-800 dark:text-slate-100 truncate">
                              {preset.defaultName}
                            </span>
                            <span className="font-mono text-[9.5px] text-slate-400 truncate max-w-[130px] shrink-0">
                              {summary}
                            </span>
                          </div>
                          {showTechniqueHints && preset.nomokenTip && (
                            <p className="mt-0.5 text-[9.5px] text-slate-500 dark:text-slate-400 truncate">
                              {preset.nomokenTip}
                            </p>
                          )}
                        </div>
                        <PlusIcon
                          className="h-3.5 w-3.5 shrink-0 text-slate-300 dark:text-slate-600 group-hover:text-coral transition-colors"
                          weight="bold"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Custom Step Brick Form */}
          <form
            onSubmit={handleAddCustom}
            className="pt-2 border-t border-slate-100 dark:border-slate-800 flex gap-1.5"
          >
            <input
              type="text"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="输入自定义工序积木名称…"
              className="bp-input flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-900 dark:text-white"
            />
            <button
              type="submit"
              disabled={!customTitle.trim()}
              className="bp-pill rounded-xl bg-slate-900 dark:bg-white px-3 py-1.5 text-xs font-semibold text-white dark:text-slate-900 disabled:opacity-45 cursor-pointer shrink-0"
            >
              添加
            </button>
          </form>
        </aside>

        {/* RIGHT (7 cols on lg+): Interlocking Blockly Magnetic Pipeline Spine */}
        <div
          ref={pipelineContainerRef}
          onDragLeave={(e) => {
            const related = e.relatedTarget as Node | null;
            if (related && pipelineContainerRef.current?.contains(related)) return;
            setDropInsertIndex(null);
          }}
          className="lg:col-span-7 min-w-0"
        >
          {steps.length === 0 ? (
            <div
              onDragOver={(e) => handleSeamDragOver(e, 0)}
              onDrop={(e) => handlePipelineDrop(e, 0)}
              className={`gk-empty-plate rounded-2xl border border-dashed p-8 text-center space-y-2.5 transition-colors ${
                dropInsertIndex === 0 && dragState
                  ? "border-coral bg-coral/[0.07]"
                  : "border-slate-300/90 dark:border-slate-700 bg-white/65 dark:bg-slate-900/45"
              }`}
            >
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {dropInsertIndex === 0 && dragState
                  ? `松手放置为第 1 步 · ${dragState.label}`
                  : "从左侧拖入第一块涂装工序积木，或点击智能推导"}
              </p>
              <p className="text-[11px] text-slate-400">
                点击「智能推导」可根据已指派油漆一键生成完整喷涂流水线
              </p>
              <button
                type="button"
                onClick={handleSmartInfer}
                className="gk-btn-primary inline-flex items-center gap-1.5 rounded-full bg-coral px-4 py-2 text-xs font-semibold text-white shadow-sm cursor-pointer"
              >
                <SparkleIcon className="h-3.5 w-3.5" weight="fill" />
                <span>一键智能推导工序</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col">
              {/* Top Insertion Zone (Index 0) */}
              {renderDropSlot(0, false)}

              <AnimatePresence initial={false}>
                {steps.map((step, index) => {
                const { ratio, pressure, technique, nozzle } = parseStepParams(
                  step.ratioAndPressure,
                  step.nozzle
                );
                const matchedNode = resolvePaintNode(step.paintID);
                const preset = findStepPreset(step.actionCode || step.actionText);
                const color = stepColor(step);
                const isDraggingSelf =
                  dragState?.source === "pipeline" && dragState.stepId === step.id;
                const isFirst = index === 0;
                const isLast = index === steps.length - 1;

                return (
                  <motion.div
                    key={step.id}
                    layout={shouldReduceMotion ? false : "position"}
                    initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: -6 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -4 }}
                    transition={{
                      layout: { type: "spring", duration: 0.3, bounce: 0.12 },
                      opacity: { duration: 0.16, ease: [0.23, 1, 0.32, 1] },
                      scale: { duration: 0.18, ease: [0.23, 1, 0.32, 1] },
                      y: { duration: 0.18, ease: [0.23, 1, 0.32, 1] },
                    }}
                    className={`relative ${openMenu?.stepId === step.id ? "z-50" : "z-10"}`}
                  >
                    <div
                      draggable={openMenu === null}
                      onDragStart={(e) =>
                        startDrag(e, {
                          source: "pipeline",
                          stepId: step.id,
                          fromIndex: index,
                          label: step.actionText,
                          color,
                        })
                      }
                      onDragEnd={endDrag}
                      onDragOver={(e) => handleCardDragOver(e, index)}
                      onDrop={(e) => handlePipelineDrop(e)}
                      className={`gk-spine-block bp-subcard-lg group relative flex items-start gap-2.5 border border-slate-200/85 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 p-3 shadow-xs transition-[border-color,opacity,transform] duration-150 hover:border-slate-300 dark:hover:border-slate-700 ${
                        isFirst && isLast
                          ? "rounded-2xl"
                          : isFirst
                          ? "rounded-t-2xl rounded-b-xl"
                          : isLast
                          ? "rounded-t-xl rounded-b-2xl"
                          : "rounded-xl"
                      } ${
                        isDraggingSelf ? "opacity-45 scale-[0.99]" : ""
                      } ${snapFlashStepId === step.id ? "gk-block-snap-pop" : ""}`}
                    >
                      {/* Left Color Coding Rail + Drag Handle + Colored Step Icon */}
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full`}
                        style={{ backgroundColor: color }}
                      />

                      <div className="flex items-center gap-1.5 shrink-0 pl-1 mt-0.5">
                        <span
                          className="text-slate-300 dark:text-slate-600 group-hover:text-slate-500 dark:group-hover:text-slate-400 cursor-grab active:cursor-grabbing transition-colors"
                          title="按住上下拖动调整工序顺序"
                        >
                          <DotsSixVerticalIcon className="h-4 w-4" weight="bold" />
                        </span>
                        <div className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center font-mono text-xs font-semibold">
                          <div
                            className="bp-swatch flex h-8 w-8 items-center justify-center rounded-xl shadow-xs text-white"
                            style={{ backgroundColor: color }}
                          >
                            {step.iconName === "Stack" ? (
                              <StackIcon className="h-4 w-4" weight="bold" />
                            ) : step.iconName === "Sparkle" ? (
                              <SparkleIcon className="h-4 w-4" weight="fill" />
                            ) : step.iconName === "ShieldCheck" ? (
                              <CheckCircleIcon className="h-4 w-4" weight="bold" />
                            ) : (
                              <DropIcon className="h-4 w-4" weight="fill" />
                            )}
                          </div>
                          <span className="bp-badge absolute -bottom-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-slate-900 dark:bg-white px-1 font-mono text-[9px] font-semibold text-white dark:text-slate-900 ring-2 ring-white dark:ring-slate-900 tabular-nums">
                            {index + 1}
                          </span>
                        </div>
                      </div>

                      {/* Center: Action Title + Paint Assignment + Interactive Parameter Capsules */}
                      <div className="min-w-0 flex-1 space-y-2">
                        {/* Row 1: Action Title + Interactive Paint Capsule Pill */}
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                            {step.actionText}
                          </span>

                          {/* Paint Capsule Pill */}
                          <div className="relative" data-step-menu-root="true">
                            <button
                              type="button"
                              onClick={() =>
                                setOpenMenu(
                                  openMenu?.stepId === step.id && openMenu.field === "paint"
                                    ? null
                                    : { stepId: step.id, field: "paint" }
                                )
                              }
                              className="bp-pill inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 dark:border-slate-700 bg-slate-100/90 dark:bg-slate-800 px-2.5 py-0.5 text-[11px] font-semibold text-slate-800 dark:text-slate-100 hover:border-coral transition-colors cursor-pointer"
                            >
                              <span
                                className="bp-dot h-3 w-3 rounded-full border border-black/20 shrink-0"
                                style={{ backgroundColor: matchedNode?.hex || "#94A3B8" }}
                              />
                              <span className="truncate max-w-[150px]">
                                {matchedNode
                                  ? `${localizedBrand(matchedNode.paintBrand, lang)} ${matchedNode.paintCode} ${matchedNode.paintName}`
                                  : step.paintID || "选择指派油漆"}
                              </span>
                              <CaretDownIcon className="h-2.5 w-2.5 opacity-60" />
                            </button>

                            {openMenu?.stepId === step.id && openMenu.field === "paint" && (
                              <div className="bp-subcard-lg absolute left-0 top-full mt-1 z-[100] w-56 max-w-[calc(100vw-3rem)] rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1.5 shadow-xl space-y-0.5">
                                <button
                                  type="button"
                                  onClick={() => updateStepParam(step, "paint", "")}
                                  className="w-full rounded-xl px-2.5 py-1.5 text-left text-xs font-semibold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                                >
                                  不关联特定油漆 (通用耗材)
                                </button>
                                {nodes.map((n) => {
                                  const pid = `${n.paintBrand} ${n.paintCode}`;
                                  return (
                                    <button
                                      key={n.id}
                                      type="button"
                                      onClick={() => updateStepParam(step, "paint", pid)}
                                      className="w-full flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                                    >
                                      <span
                                        className="h-3.5 w-3.5 rounded-full border border-black/15 shrink-0"
                                        style={{ backgroundColor: n.hex }}
                                      />
                                      <span className="truncate">
                                        {localizedBrand(n.paintBrand, lang)} {n.paintCode}{" "}
                                        {n.paintName}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Row 2: Inline Interactive Parameter Pills (Nozzle / Ratio / Pressure / Technique) */}
                        <div className="flex flex-wrap items-center gap-1.5">
                          {nozzle && nozzle !== "无" && (
                            <div className="relative" data-step-menu-root="true">
                              <button
                                type="button"
                                onClick={() =>
                                  setOpenMenu(
                                    openMenu?.stepId === step.id && openMenu.field === "nozzle"
                                      ? null
                                      : { stepId: step.id, field: "nozzle" }
                                  )
                                }
                                className="bp-pill inline-flex items-center gap-1 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200/80 dark:border-amber-800/80 px-2 py-0.5 text-[11px] font-mono font-semibold text-amber-700 dark:text-amber-300 hover:bg-amber-100 transition-colors cursor-pointer"
                              >
                                <TargetIcon className="h-3 w-3" weight="bold" />
                                <span>{nozzle}</span>
                              </button>
                              {openMenu?.stepId === step.id && openMenu.field === "nozzle" && (
                                <div className="bp-subcard-lg absolute left-0 top-full mt-1 z-[100] w-72 max-w-[calc(100vw-3rem)] max-h-64 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1 shadow-xl">
                                  {NOZZLE_OPTIONS.map((opt) => (
                                    <button
                                      key={opt.value}
                                      type="button"
                                      onClick={() => updateStepParam(step, "nozzle", opt.value)}
                                      className="w-full rounded-lg px-2.5 py-1.5 text-left font-mono text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-slate-800 cursor-pointer"
                                    >
                                      <span>{opt.title}</span>
                                      {showTechniqueHints && opt.subtitle && (
                                        <span className="text-[10px] font-normal text-slate-400 ml-1.5">
                                          · {opt.subtitle}
                                        </span>
                                      )}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}

                          {ratio && ratio !== "无" && (
                            <div className="relative" data-step-menu-root="true">
                              <button
                                type="button"
                                onClick={() =>
                                  setOpenMenu(
                                    openMenu?.stepId === step.id && openMenu.field === "ratio"
                                      ? null
                                      : { stepId: step.id, field: "ratio" }
                                  )
                                }
                                className="bp-pill inline-flex items-center gap-1 rounded-lg bg-sky-50 dark:bg-sky-950/50 border border-sky-200/80 dark:border-sky-800/80 px-2 py-0.5 text-[11px] font-mono font-semibold text-sky-700 dark:text-sky-300 hover:bg-sky-100 transition-colors cursor-pointer"
                              >
                                <DropIcon className="h-3 w-3" weight="fill" />
                                <span>{ratio}</span>
                              </button>
                              {openMenu?.stepId === step.id && openMenu.field === "ratio" && (
                                <div className="bp-subcard-lg absolute left-0 top-full mt-1 z-[100] w-72 max-w-[calc(100vw-3rem)] max-h-64 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1 shadow-xl">
                                  {RATIO_OPTIONS.map((opt) => (
                                    <button
                                      key={opt.value}
                                      type="button"
                                      onClick={() => updateStepParam(step, "ratio", opt.value)}
                                      className="w-full rounded-lg px-2.5 py-1.5 text-left font-mono text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-sky-50 dark:hover:bg-slate-800 cursor-pointer"
                                    >
                                      <span>{opt.title}</span>
                                      {showTechniqueHints && opt.subtitle && (
                                        <span className="text-[10px] font-normal text-slate-400 ml-1.5">
                                          · {opt.subtitle}
                                        </span>
                                      )}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}

                          {pressure && pressure !== "无" && (
                            <div className="relative" data-step-menu-root="true">
                              <button
                                type="button"
                                onClick={() =>
                                  setOpenMenu(
                                    openMenu?.stepId === step.id && openMenu.field === "pressure"
                                      ? null
                                      : { stepId: step.id, field: "pressure" }
                                  )
                                }
                                className="bp-pill inline-flex items-center gap-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200/80 dark:border-indigo-800/80 px-2 py-0.5 text-[11px] font-mono font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 transition-colors cursor-pointer"
                              >
                                <WindIcon className="h-3 w-3" weight="bold" />
                                <span>{pressure}</span>
                              </button>
                              {openMenu?.stepId === step.id && openMenu.field === "pressure" && (
                                <div className="bp-subcard-lg absolute left-0 top-full mt-1 z-[100] w-80 max-w-[calc(100vw-3rem)] max-h-64 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1 shadow-xl">
                                  {PRESSURE_OPTIONS.map((opt) => (
                                    <button
                                      key={opt.value}
                                      type="button"
                                      onClick={() => updateStepParam(step, "pressure", opt.value)}
                                      className="w-full rounded-lg px-2.5 py-1.5 text-left font-mono text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-slate-800 cursor-pointer"
                                    >
                                      <span>{opt.title}</span>
                                      {showTechniqueHints && opt.subtitle && (
                                        <span className="text-[10px] font-normal text-slate-400 ml-1.5">
                                          · {opt.subtitle}
                                        </span>
                                      )}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}

                          {technique && technique !== "无" && (
                            <div className="relative" data-step-menu-root="true">
                              <button
                                type="button"
                                onClick={() =>
                                  setOpenMenu(
                                    openMenu?.stepId === step.id && openMenu.field === "technique"
                                      ? null
                                      : { stepId: step.id, field: "technique" }
                                  )
                                }
                                className="bp-pill inline-flex items-center gap-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/80 dark:border-emerald-800/80 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 transition-colors cursor-pointer"
                              >
                                <SlidersHorizontalIcon className="h-3 w-3" weight="bold" />
                                <span>重ね {technique}</span>
                              </button>
                              {openMenu?.stepId === step.id && openMenu.field === "technique" && (
                                <div className="bp-subcard-lg absolute left-0 top-full mt-1 z-[100] w-48 max-w-[calc(100vw-3rem)] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1 shadow-xl max-h-60 overflow-y-auto">
                                  {TECHNIQUE_OPTIONS.map((opt) => (
                                    <button
                                      key={opt}
                                      type="button"
                                      onClick={() => updateStepParam(step, "technique", opt)}
                                      className="w-full rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-slate-800 cursor-pointer"
                                    >
                                      {opt}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}

                          {!nozzle && !ratio && !pressure && (
                            <button
                              type="button"
                              onClick={() => {
                                const nextSteps = steps.map((s) => {
                                  if (s.id !== step.id) return s;
                                  return {
                                    ...s,
                                    nozzle: "0.3mm",
                                    ratioAndPressure: buildStepParams(
                                      "1:2.0",
                                      "1.2bar/18psi",
                                      technique || "十字薄喷 2~3 遍",
                                      "0.3mm"
                                    ),
                                  };
                                });
                                onChangeSteps(nextSteps);
                              }}
                              className="bp-pill inline-flex items-center gap-1 rounded-lg border border-dashed border-slate-200 dark:border-slate-700 px-2 py-0.5 text-[10px] font-semibold text-slate-400 hover:text-coral hover:border-coral transition-colors cursor-pointer"
                              title="为该步骤配置喷涂口径、稀释与气压"
                            >
                              <PlusIcon className="h-2.5 w-2.5" />
                              <span>喷涂参数</span>
                            </button>
                          )}
                        </div>

                        {/* Technique Tip Card */}
                        {showTechniqueHints && preset?.nomokenTip && (
                          <div className="bp-dashed-box flex items-start gap-1.5 text-[11px] leading-relaxed text-amber-800 dark:text-amber-200/90 bg-amber-500/10 dark:bg-amber-500/15 border border-amber-500/20 rounded-xl px-2.5 py-1.5">
                            <LightbulbIcon
                              className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5"
                              weight="duotone"
                            />
                            <span>
                              <strong className="font-semibold text-amber-900 dark:text-amber-100">
                                提示：
                              </strong>
                              {preset.nomokenTip}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Right: Accessible Up/Down Fallback + Delete */}
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          disabled={index === 0}
                          onClick={() => moveStep(index, -1)}
                          className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white disabled:opacity-25 transition-colors cursor-pointer"
                          title="上移一步"
                        >
                          <ArrowUpIcon className="h-3.5 w-3.5" weight="bold" />
                        </button>
                        <button
                          type="button"
                          disabled={index === steps.length - 1}
                          onClick={() => moveStep(index, 1)}
                          className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white disabled:opacity-25 transition-colors cursor-pointer"
                          title="下移一步"
                        >
                          <ArrowDownIcon className="h-3.5 w-3.5" weight="bold" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteStep(step.id)}
                          className="p-1 rounded-lg text-slate-400 hover:text-rose-500 transition-colors cursor-pointer"
                          title="删除工序"
                        >
                          <TrashIcon className="h-3.5 w-3.5" weight="bold" />
                        </button>
                      </div>
                    </div>

                    {/* Seam Connector + Magnetic Insert Drop Bar Between Consecutive Blocks */}
                    {renderDropSlot(index + 1, !isLast)}
                  </motion.div>
                );
              })}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PaintingStepBuilderView;

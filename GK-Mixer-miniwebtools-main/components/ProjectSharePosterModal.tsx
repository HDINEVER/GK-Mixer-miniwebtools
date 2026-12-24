import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  CatalogPaint,
  FloatingSwatchNode,
  Language,
  PaintProject,
  PartCanvas,
  PartParallaxAssets,
  PartParallaxLayerAsset,
  SwatchFormulaAdditive,
} from "../types";
import {
  loadBottle,
  loadImage,
  renderAnnotatedCanvas,
  shareExportedImage,
} from "../utils/exportAnnotatedImage";
import { floatingNodesToColors } from "../utils/projectStore";
import { encodeQRPayloadString, parseStepParams } from "../utils/projectSharing";
import { embedPayloadInPngDataUrl, renderQRCodeToDataUrl } from "../utils/qrCode";
import { localizedBrand } from "../utils/paintCatalog";
import { computeBrandTintRecipe } from "../utils/brandTintRecipe";
import { getContrastColor } from "../utils/colorUtils";
import { cleanPaintCardName, SwatchSettings } from "../utils/swatchLayout";
import {
  THEME_SYNC_EVENT,
  UIStyle,
  getAccentTheme,
  loadAccentTheme,
  loadUIStyle,
} from "../utils/accentTheme";
import { createAndCopyShareLink } from "../utils/shareLink";
import { toast } from "../utils/toastBus";
import MorphStateIcon from "./MorphStateIcon";
import {
  isValidImageSrc,
  reconstructCompositeFromSession,
  resolvePartImageSrc,
} from "../utils/studioSession";
import { ProjectAnnotatedCanvas } from "./ProjectAnnotatedCanvas";
import HoloCard, {
  HOLO_FOIL_COLORS,
  HOLO_PRESETS,
  HoloPreset,
  createHoloFoilAnimator,
  renderHoloFoilOnCanvas,
} from "./HoloCard";
import ParallaxCardStage, {
  PARALLAX_LIGHT_PRESETS,
  PARALLAX_PARTICLE_PRESETS,
  ParallaxOverlayConfig,
  ParallaxParticleMode,
  createParallaxVideoAnimator,
  renderParallaxBackFrameCanvas,
  renderParallaxFrontHudCanvas,
} from "./ParallaxCardStage";
import {
  ParallaxLayerKind,
  ParallaxLayerMeta,
  buildBanana3CopyablePromptPack,
  buildStandaloneParallaxCardHtml,
  hasGenuineAlphaChannel,
  resolveBanana3RuntimeAuth,
  runBanana3ParallaxLayer,
  synthesizeCleanStudioBackdrop,
} from "../utils/parallaxBanana3";
import { extractLocalTransparentCutout } from "../utils/refBackgroundRemoval";
import {
  DEFAULT_OFFICIAL_PRICING_MATRIX,
  fetchWalletStatus,
} from "../utils/aiPaintStudio";
import {
  XIcon,
  DownloadSimpleIcon,
  ShareNetworkIcon,
  QrCodeIcon,
  CopyIcon,
  CheckIcon,
  SunIcon,
  MoonIcon,
  SlidersHorizontalIcon,
  ArrowsOutSimpleIcon,
  ArrowsInSimpleIcon,
  FilmStripIcon,
  SparkleIcon,
  ArrowsClockwiseIcon,
  LinkSimpleIcon,
  CircleNotchIcon,
  StackIcon,
  UploadSimpleIcon,
  GlobeIcon,
  TextTIcon,
  MagnifyingGlassIcon,
  CaretLeftIcon,
  CaretRightIcon,
} from "@phosphor-icons/react";

export type PosterThemeMode = "light" | "dark";
export type PosterStylePreset = "wireframe" | "holo" | "parallax";
export type PosterQualityMode = "1x" | "2x" | "4x";
export type PosterLayoutPosition = "bottom" | "left" | "right";
export type PosterCornerStyle = "rounded" | "chamfer";

export interface PosterUiStyleOption {
  id: UIStyle;
  label: string;
  shortLabel: string;
  badge: string;
  desc: string;
  defaultRadius: number;
  defaultCornerStyle: PosterCornerStyle;
}

export const POSTER_UI_STYLE_OPTIONS: PosterUiStyleOption[] = [
  {
    id: "glisse",
    label: "液态玻璃",
    shortLabel: "液态玻璃",
    badge: "GLISSE",
    desc: "纯白微点阵 · 光学水晶卡片",
    defaultRadius: 18,
    defaultCornerStyle: "rounded",
  },
  {
    id: "glass",
    label: "流体毛玻璃",
    shortLabel: "毛玻璃",
    badge: "GLASS",
    desc: "清透柔雾 · 弥散浮层阴影",
    defaultRadius: 16,
    defaultCornerStyle: "rounded",
  },
  {
    id: "blueprint",
    label: "工程蓝图",
    shortLabel: "工程蓝图",
    badge: "BLUEPRINT",
    desc: "线框蓝图 · 硬边工程阴影",
    defaultRadius: 14,
    defaultCornerStyle: "rounded",
  },
  {
    id: "craft",
    label: "新拟态",
    shortLabel: "新拟态",
    badge: "CRAFT",
    desc: "单色软浮雕 · 双光源塑形",
    defaultRadius: 18,
    defaultCornerStyle: "rounded",
  },
  {
    id: "ascii",
    label: "终端字符",
    shortLabel: "终端 TUI",
    badge: "ASCII",
    desc: "零圆角双线框 · 等宽终端",
    defaultRadius: 0,
    defaultCornerStyle: "rounded",
  },
  {
    id: "catalog",
    label: "铸字样本",
    shortLabel: "铸字样本",
    badge: "CATALOG",
    desc: "扁平印刷样本 · 荧光色块",
    defaultRadius: 0,
    defaultCornerStyle: "rounded",
  },
];

const getPosterUiStyleOption = (style: UIStyle): PosterUiStyleOption =>
  POSTER_UI_STYLE_OPTIONS.find((item) => item.id === style) || POSTER_UI_STYLE_OPTIONS[0];

const readLiveWebDarkMode = (): PosterThemeMode => {
  if (typeof document === "undefined") return "light";
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
};

/**
 * 标准化导出风格可调控件声明（供新增导出风格 Skill 统一注册右侧面板开关）
 */
export interface PosterStyleControlDef {
  key: string;
  label: string;
  type: "segmented" | "slider" | "toggle";
  hint?: string;
  options?: Array<{ value: string; label: string }>;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
}

export interface PosterStyleConfig {
  id: PosterStylePreset;
  name: string;
  badge: string;
  desc: string;
  supportsVideoExport?: boolean;
  controls: PosterStyleControlDef[];
}

/**
 * 导出卡片风格注册表：
 * 遵循 `.agent/skills/export-card-style/SKILL.md` 规范，在此追加新风格即可自动生成左侧 Tab 与右侧调控开关
 */
export const POSTER_STYLE_PRESETS: PosterStyleConfig[] = [
  {
    id: "wireframe",
    name: "WIREFRAME",
    badge: "WIREFRAME",
    desc: "线框蓝图 · 硬边阴影",
    supportsVideoExport: true,
    controls: [
      {
        key: "cornerStyle",
        label: "卡片边角样式",
        type: "segmented",
        options: [
          { value: "rounded", label: "圆角" },
          { value: "chamfer", label: "倒角" },
        ],
      },
      {
        key: "cornerRadius",
        label: "边角弧度 / 倒角大小",
        type: "slider",
        min: 0,
        max: 28,
        step: 1,
        unit: "px",
      },
      {
        key: "shadowFollowsPaintColor",
        label: "阴影跟随色卡漆色",
        hint: "开启后卡片硬朗投影匹配对应油漆色值",
        type: "toggle",
      },
      {
        key: "enableEffectAnimation",
        label: "动态流光扫描特效",
        hint: "开启卡片表面流光巡检动画，支持导出短视频",
        type: "toggle",
      },
    ],
  },
  {
    id: "holo",
    name: "HOLO FOIL",
    badge: "HOLO FOIL",
    desc: "全息镭射 · 3D 闪卡",
    supportsVideoExport: true,
    controls: [
      {
        key: "holoPreset",
        label: "覆膜纹理预设",
        type: "segmented",
      },
      {
        key: "holoIntensity",
        label: "全息覆膜强度",
        type: "slider",
        min: 0,
        max: 1,
        step: 0.05,
        unit: "%",
      },
      {
        key: "holoScale",
        label: "纹理颗粒密度",
        type: "slider",
        min: 0.5,
        max: 2.5,
        step: 0.1,
        unit: "x",
      },
      {
        key: "holoEdgeSparkle",
        label: "银边闪粉亮度",
        type: "slider",
        min: 0,
        max: 1,
        step: 0.05,
        unit: "%",
      },
      {
        key: "holoTiltMax",
        label: "3D 旋转最大角度",
        type: "slider",
        min: 0,
        max: 25,
        step: 1,
        unit: "°",
      },
      {
        key: "holoIdle",
        label: "未悬停自动呼吸",
        hint: "无鼠标悬停时自动微幅摆动展示覆膜折光",
        type: "toggle",
      },
    ],
  },
  {
    id: "parallax",
    name: "2.5D PARALLAX",
    badge: "2.5D PARALLAX",
    desc: "Banana 3 拆层 · 3D 打光",
    supportsVideoExport: true,
    controls: [
      {
        key: "parallaxDepth",
        label: "2.5D 景深视差强度",
        type: "slider",
        min: 0.2,
        max: 1.6,
        step: 0.05,
        unit: "x",
      },
      {
        key: "parallaxRelight",
        label: "WebGL2 3D 点光源",
        type: "slider",
        min: 0,
        max: 1,
        step: 0.05,
        unit: "%",
      },
      {
        key: "parallaxShowFrame",
        label: "显示前景卡片底框",
        hint: "可单独隐藏底框进入裸眼 3D 展示",
        type: "toggle",
      },
    ],
  },
];

const QUALITY_OPTIONS: Array<{ id: PosterQualityMode; label: string; sub: string; u: number }> = [
  { id: "1x", label: "标准 1x", sub: "1080w", u: 1 },
  { id: "2x", label: "高清 2x", sub: "2160w", u: 2 },
  { id: "4x", label: "超清 4x", sub: "印刷级", u: 4 },
];

/** iOS Safari canvas area hard limit (~16.7MP) */
const MAX_CANVAS_AREA = 16_000_000;

interface ProjectSharePosterModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: PaintProject;
  part: PartCanvas;
  activePartIndex?: number;
  onSelectPartIndex?: (index: number) => void;
  catalogPaints: CatalogPaint[];
  swatchSettings: SwatchSettings;
  onUpdateSwatchSettings?: React.Dispatch<React.SetStateAction<SwatchSettings>>;
  onUpdatePartParallaxAssets?: (partId: string, nextAssets: PartParallaxAssets | undefined) => void;
  onOpenSwatchEditor?: () => void;
  initialStylePreset?: PosterStylePreset;
  parallaxSourceOverride?: string | null;
  lang: Language;
}

const PARALLAX_FONT_PRESETS: Array<{ id: string; label: string }> = [
  { id: "", label: "默认机甲黑体" },
  { id: "Barlow Condensed", label: "Ver.Ka 窄体" },
  { id: "Smiley Sans", label: "得意黑" },
  { id: "PingFang SC", label: "苹方黑体" },
  { id: "DIN Alternate", label: "DIN 工业体" },
  { id: "Hiragino Sans GB", label: "冬青黑体" },
  { id: "Microsoft YaHei", label: "微软雅黑" },
  { id: "JetBrains Mono", label: "战术等宽" },
];

const inferStepCategoryMeta = (actionText: string, primaryAccentHex = "#2563EB") => {
  if (/Citadel|Recess|Chunky|Fine Edge|Dot Highlight|Stippl|Glaze|Contrast|Slapchop|NMM|手涂|层涂|点拍|刀锋/.test(actionText)) {
    return { label: "战锤手涂", color: "#0284C7" };
  }
  if (/水补土|补土|底漆|打底|灰补|黑补|白补|洗件|打磨|天顶|Zenithal/.test(actionText)) {
    return { label: "底漆打底", color: "#64748B" };
  }
  if (/阴影|高光|MAX|预置|渍洗|旧化|滤镜|掉漆|Grimdark|OSL|荧光/.test(actionText)) {
    return { label: "光影层次", color: "#D97706" };
  }
  if (/保护漆|消光|光油|半光|封层|水研|抛光/.test(actionText)) {
    return { label: "封层保护", color: "#059669" };
  }
  if (/水贴|渗线|刻线|蚀刻片|细节|点缀|遮盖/.test(actionText)) {
    return { label: "分色细节", color: "#7C3AED" };
  }
  return { label: "主色面漆", color: primaryAccentHex };
};

function hexWithAlpha(hex: string, alpha: number): string {
  const clean = String(hex || "").replace("#", "").trim();
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num) || full.length !== 6) return `rgba(37, 99, 235, ${alpha})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function readLiveWebAccentHex(): string {
  if (typeof window === "undefined") return "#2563EB";
  const raw = getComputedStyle(document.documentElement)
    .getPropertyValue("--accent-color")
    .trim();
  if (/^#[0-9a-fA-F]{3,6}$/.test(raw)) {
    return raw.toUpperCase();
  }
  return "#2563EB";
}

function shiftHexL(hex: string, deltaL: number): string {
  const clean = hex.replace("#", "").trim();
  const num = parseInt(
    clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean,
    16
  );
  if (Number.isNaN(num)) return hex;
  const r = ((num >> 16) & 255) / 255;
  const g = ((num >> 8) & 255) / 255;
  const b = (num & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  let l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
  }
  l = Math.max(0.05, Math.min(0.96, l + deltaL / 100));
  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  let nr = l;
  let ng = l;
  let nb = l;
  if (s !== 0) {
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    nr = hue2rgb(p, q, h + 1 / 3);
    ng = hue2rgb(p, q, h);
    nb = hue2rgb(p, q, h - 1 / 3);
  }
  const toHex = (v: number) => Math.round(v * 255).toString(16).padStart(2, "0");
  return `#${toHex(nr)}${toHex(ng)}${toHex(nb)}`.toUpperCase();
}

/**
 * Draws a card path with either rounded corners (`rounded`) or 45° beveled corners (`chamfer`)
 */
export const drawCardShape = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  sizePx: number,
  cornerStyle: PosterCornerStyle
) => {
  const clamped = Math.max(0, Math.min(sizePx, Math.floor(Math.min(w, h) * 0.42)));
  ctx.beginPath();
  if (clamped <= 0.5) {
    ctx.rect(x, y, w, h);
    ctx.closePath();
    return;
  }
  if (cornerStyle === "chamfer") {
    ctx.moveTo(x + clamped, y);
    ctx.lineTo(x + w - clamped, y);
    ctx.lineTo(x + w, y + clamped);
    ctx.lineTo(x + w, y + h - clamped);
    ctx.lineTo(x + w - clamped, y + h);
    ctx.lineTo(x + clamped, y + h);
    ctx.lineTo(x, y + h - clamped);
    ctx.lineTo(x, y + clamped);
    ctx.closePath();
  } else {
    ctx.roundRect(x, y, w, h, clamped);
  }
};

const drawArrowHead = (
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  lineW: number,
  headSize: number
) => {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = lineW;
  ctx.lineCap = "round";
  const angle = Math.atan2(y2 - y1, x2 - x1);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(
    x2 - Math.cos(angle) * headSize * 0.7,
    y2 - Math.sin(angle) * headSize * 0.7
  );
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(
    x2 - headSize * Math.cos(angle - Math.PI / 6),
    y2 - headSize * Math.sin(angle - Math.PI / 6)
  );
  ctx.lineTo(
    x2 - headSize * Math.cos(angle + Math.PI / 6),
    y2 - headSize * Math.sin(angle + Math.PI / 6)
  );
  ctx.closePath();
  ctx.fill();
  ctx.restore();
};

/**
 * Standardized Blueprint-compatible Toggle Button Row.
 * Uses `.bp-btn` / `.bp-subcard` so pressing any row triggers the signature tactile shadow-collapse animation.
 */
const ToggleRow: React.FC<{
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  sub?: boolean;
}> = ({ label, hint, checked, onChange, sub }) => (
  <button
    type="button"
    onClick={() => onChange(!checked)}
    className={`bp-btn gk-btn-secondary flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-left transition cursor-pointer ${
      sub
        ? "ml-2.5 w-[calc(100%-0.625rem)] bg-slate-50/80 dark:bg-slate-800/50"
        : "w-full bg-white dark:bg-slate-800/90"
    }`}
    aria-pressed={checked}
  >
    <span className="min-w-0">
      <span
        className={`block font-bold text-slate-800 dark:text-slate-100 ${
          sub ? "text-[11px]" : "text-xs"
        }`}
      >
        {label}
      </span>
      {hint && (
        <span className="block text-[10px] font-medium text-slate-400 dark:text-slate-400 truncate">
          {hint}
        </span>
      )}
    </span>
    <span
      className={`gk-switch-track bp-badge relative h-5 w-9 shrink-0 rounded-full border border-slate-900 dark:border-slate-500 transition-colors ${
        checked
          ? "gk-switch-track-on bg-[var(--accent-color)]"
          : "gk-switch-track-off bg-slate-200 dark:bg-slate-700"
      }`}
    >
      <span
        className={`gk-switch-thumb bp-dot absolute top-0.5 left-0.5 h-3.5 w-3.5 rounded-full bg-white border border-slate-900 transition-transform ${
          checked ? "gk-switch-thumb-on translate-x-4" : "gk-switch-thumb-off translate-x-0"
        }`}
      />
    </span>
  </button>
);

export const ProjectSharePosterModal: React.FC<ProjectSharePosterModalProps> = ({
  isOpen,
  onClose,
  project,
  part,
  activePartIndex,
  onSelectPartIndex,
  catalogPaints,
  swatchSettings,
  onUpdateSwatchSettings,
  onUpdatePartParallaxAssets,
  onOpenSwatchEditor,
  initialStylePreset,
  parallaxSourceOverride,
  lang,
}) => {
  const [posterDataUrl, setPosterDataUrl] = useState<string>("");
  const [posterDimensions, setPosterDimensions] = useState<{ w: number; h: number }>({
    w: 2160,
    h: 2880,
  });
  const [posterArtCropRect, setPosterArtCropRect] = useState<[number, number, number, number]>([
    0, 0, 1, 0.5,
  ]);
  const [effectiveArtSrc, setEffectiveArtSrc] = useState<string>(() => resolvePartImageSrc(part));
  const currentPartIdRef = useRef<string>(part?.id || "");
  currentPartIdRef.current = part?.id || "";

  // Always sync effectiveArtSrc immediately whenever switching parts inside the project or share modal!
  useEffect(() => {
    if (!part) {
      setEffectiveArtSrc("");
      return;
    }
    let cancelled = false;
    const directSrc = resolvePartImageSrc(part);
    setEffectiveArtSrc(directSrc);
    if (!isValidImageSrc(part.sourceImageDataUrl) && part.studioSession) {
      reconstructCompositeFromSession(part.studioSession)
        .then((reconstructed) => {
          if (!cancelled && reconstructed) {
            setEffectiveArtSrc(reconstructed);
          }
        })
        .catch(() => {});
    }
    return () => {
      cancelled = true;
    };
  }, [part?.id, part?.sourceImageDataUrl, part?.studioSession]);
  const partColors = useMemo(
    () => (part ? floatingNodesToColors(part.nodes, catalogPaints) : []),
    [part, catalogPaints]
  );
  const [qrPayloadStr, setQrPayloadStr] = useState<string>("");
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isRecordingVideo, setIsRecordingVideo] = useState<boolean>(false);
  const [copiedCode, setCopiedCode] = useState<boolean>(false);
  const [wasAreaClamped, setWasAreaClamped] = useState<boolean>(false);

  // Poster editor states
  const [posterTheme, setPosterTheme] = useState<PosterThemeMode>(() =>
    readLiveWebDarkMode()
  );
  const [posterUiStyle, setPosterUiStyle] = useState<UIStyle>(() => loadUIStyle());
  const [posterUiStyleManual, setPosterUiStyleManual] = useState<boolean>(false);
  const [stylePreset, setStylePreset] = useState<PosterStylePreset>(
    initialStylePreset || "wireframe"
  );
  const [posterLayout, setPosterLayout] = useState<PosterLayoutPosition>("bottom");
  const [qualityMode, setQualityMode] = useState<PosterQualityMode>("2x");

  useEffect(() => {
    if (isOpen) {
      const liveUi = loadUIStyle();
      const uiOpt = getPosterUiStyleOption(liveUi);
      setPosterUiStyle(liveUi);
      setPosterUiStyleManual(false);
      setPosterTheme(readLiveWebDarkMode());
      setCornerStyle(uiOpt.defaultCornerStyle);
      setCornerRadius(uiOpt.defaultRadius);
      if (initialStylePreset) {
        setStylePreset(initialStylePreset);
      }
    }
  }, [isOpen, initialStylePreset]);

  // 2.5D Parallax Card (Nano Banana 3 native RGBA layers + WebGL2 3D point light) states
  const [parallaxHeroLayer, setParallaxHeroLayer] = useState<ParallaxLayerMeta | null>(null);
  const [parallaxBgLayer, setParallaxBgLayer] = useState<ParallaxLayerMeta | null>(null);
  const [parallaxNormalLayer, setParallaxNormalLayer] = useState<ParallaxLayerMeta | null>(null);
  const [parallaxQuality, setParallaxQuality] = useState<"1K" | "2K">("1K");
  const [parallaxBusyTask, setParallaxBusyTask] = useState<string | null>(null);
  const [parallaxStatusMsg, setParallaxStatusMsg] = useState<string | null>(null);
  const [parallaxErrorMsg, setParallaxErrorMsg] = useState<string | null>(null);
  const [parallaxWalletCredits, setParallaxWalletCredits] = useState<number | null>(null);
  const [copiedParallaxPrompt, setCopiedParallaxPrompt] = useState<boolean>(false);
  const [parallaxSourceAspect, setParallaxSourceAspect] = useState<number>(0.75);
  const [parallaxTitle, setParallaxTitle] = useState<string>(() => project.title || "GK 涂装作品");
  const [parallaxSubtitle, setParallaxSubtitle] = useState<string>(
    () => `${part.partName} · ${part.nodes.length} 色配方`
  );
  const [parallaxBadgeText, setParallaxBadgeText] = useState<string>("BANANA 3 · 2.5D CARD");
  const [parallaxFontFamily, setParallaxFontFamily] = useState<string>("");
  const [parallaxCustomFontName, setParallaxCustomFontName] = useState<string>("");
  const [parallaxCustomFontDataUrl, setParallaxCustomFontDataUrl] = useState<string>("");
  const [parallaxFontEpoch, setParallaxFontEpoch] = useState<number>(0);
  const [systemFonts, setSystemFonts] = useState<string[]>([]);
  const [isLoadingSystemFonts, setIsLoadingSystemFonts] = useState<boolean>(false);
  const [showSystemFontPicker, setShowSystemFontPicker] = useState<boolean>(false);
  const [systemFontSearch, setSystemFontSearch] = useState<string>("");
  const [systemFontHint, setSystemFontHint] = useState<string | null>(null);
  const [parallaxShowFrame, setParallaxShowFrame] = useState<boolean>(true);
  const [parallaxShowSwatches, setParallaxShowSwatches] = useState<boolean>(true);
  const [parallaxDepth, setParallaxDepth] = useState<number>(0.95);
  const [parallaxTiltMax, setParallaxTiltMax] = useState<number>(14);
  const [parallaxRelight, setParallaxRelight] = useState<number>(0.55);
  const [parallaxLightColor, setParallaxLightColor] = useState<string>("#FFD79A");
  const [parallaxParticles, setParallaxParticles] = useState<ParallaxParticleMode>("none");
  const [parallaxIdleSway, setParallaxIdleSway] = useState<boolean>(false);
  const [parallaxAutoBgSrc, setParallaxAutoBgSrc] = useState<string | null>(null);

  const parallaxBgUploadRef = useRef<HTMLInputElement | null>(null);
  const parallaxHeroUploadRef = useRef<HTMLInputElement | null>(null);
  const parallaxNormalUploadRef = useRef<HTMLInputElement | null>(null);
  const parallaxFontUploadRef = useRef<HTMLInputElement | null>(null);
  const loadedCustomFontKeyRef = useRef<Set<string>>(new Set());

  const registerUploadedFontFace = async (familyName: string, dataUrl: string) => {
    if (!familyName || !dataUrl || typeof window === "undefined" || typeof FontFace === "undefined") {
      return;
    }
    const cacheKey = `${familyName}::${dataUrl.slice(0, 64)}::${dataUrl.length}`;
    if (loadedCustomFontKeyRef.current.has(cacheKey)) return;
    try {
      const face = new FontFace(familyName, `url("${dataUrl}")`);
      const loaded = await face.load();
      document.fonts.add(loaded);
      loadedCustomFontKeyRef.current.add(cacheKey);
      setParallaxFontEpoch((v) => v + 1);
    } catch (err) {
      console.warn("Failed to load uploaded font face:", err);
    }
  };

  const parallaxBaseArtSrc = useMemo(
    () => (parallaxSourceOverride && isValidImageSrc(parallaxSourceOverride) ? parallaxSourceOverride : effectiveArtSrc),
    [parallaxSourceOverride, effectiveArtSrc]
  );

  const hydratedParallaxKeyRef = useRef<string>("");
  const isHydratingParallaxRef = useRef<boolean>(false);

  const layerAssetToMeta = (asset?: PartParallaxLayerAsset): ParallaxLayerMeta | null =>
    asset && asset.dataUrl && isValidImageSrc(asset.dataUrl)
      ? {
          src: asset.dataUrl,
          source: asset.source,
          hasAlpha: asset.hasAlpha,
          createdAt: asset.createdAt,
        }
      : null;

  const layerMetaToAsset = (meta: ParallaxLayerMeta | null): PartParallaxLayerAsset | undefined =>
    meta && meta.src
      ? {
          dataUrl: meta.src,
          source: meta.source,
          hasAlpha: meta.hasAlpha,
          createdAt: meta.createdAt,
        }
      : undefined;

  const buildCurrentParallaxAssets = (overrides?: {
    hero?: ParallaxLayerMeta | null;
    bg?: ParallaxLayerMeta | null;
    normal?: ParallaxLayerMeta | null;
    fontFamily?: string;
    customFontName?: string;
    customFontDataUrl?: string;
  }): PartParallaxAssets | undefined => {
    const heroLayer = layerMetaToAsset(
      overrides && "hero" in overrides ? overrides.hero ?? null : parallaxHeroLayer
    );
    const bgLayer = layerMetaToAsset(
      overrides && "bg" in overrides ? overrides.bg ?? null : parallaxBgLayer
    );
    const normalLayer = layerMetaToAsset(
      overrides && "normal" in overrides ? overrides.normal ?? null : parallaxNormalLayer
    );
    const nextFontFamily =
      overrides && "fontFamily" in overrides ? overrides.fontFamily : parallaxFontFamily;
    const nextCustomFontName =
      overrides && "customFontName" in overrides
        ? overrides.customFontName
        : parallaxCustomFontName;
    const nextCustomFontDataUrl =
      overrides && "customFontDataUrl" in overrides
        ? overrides.customFontDataUrl
        : parallaxCustomFontDataUrl;
    return {
      heroLayer,
      bgLayer,
      normalLayer,
      title: parallaxTitle,
      subtitle: parallaxSubtitle,
      badgeText: parallaxBadgeText,
      fontFamily: nextFontFamily || undefined,
      customFontName: nextCustomFontName || undefined,
      customFontDataUrl: nextCustomFontDataUrl || undefined,
      showFrame: parallaxShowFrame,
      showSwatches: parallaxShowSwatches,
      depth: parallaxDepth,
      tiltMax: parallaxTiltMax,
      relight: parallaxRelight,
      lightColorHex: parallaxLightColor,
      particleMode: parallaxParticles,
      idleSway: parallaxIdleSway,
      updatedAt: Date.now(),
    };
  };

  const persistParallaxLayersNow = (
    overrides?: {
      hero?: ParallaxLayerMeta | null;
      bg?: ParallaxLayerMeta | null;
      normal?: ParallaxLayerMeta | null;
      fontFamily?: string;
      customFontName?: string;
      customFontDataUrl?: string;
    },
    explicitPartId?: string,
    fallbackSavedAssets?: PartParallaxAssets
  ) => {
    const targetId = explicitPartId || part?.id;
    if (!onUpdatePartParallaxAssets || !targetId) return;
    if (explicitPartId && currentPartIdRef.current !== explicitPartId) {
      const merged: PartParallaxAssets = {
        ...(fallbackSavedAssets || {}),
        ...(overrides && "hero" in overrides
          ? { heroLayer: layerMetaToAsset(overrides.hero ?? null) }
          : {}),
        ...(overrides && "bg" in overrides
          ? { bgLayer: layerMetaToAsset(overrides.bg ?? null) }
          : {}),
        ...(overrides && "normal" in overrides
          ? { normalLayer: layerMetaToAsset(overrides.normal ?? null) }
          : {}),
        ...(overrides && "fontFamily" in overrides
          ? { fontFamily: overrides.fontFamily || undefined }
          : {}),
        ...(overrides && "customFontName" in overrides
          ? { customFontName: overrides.customFontName || undefined }
          : {}),
        ...(overrides && "customFontDataUrl" in overrides
          ? { customFontDataUrl: overrides.customFontDataUrl || undefined }
          : {}),
        updatedAt: Date.now(),
      };
      onUpdatePartParallaxAssets(targetId, merged);
      return;
    }
    const nextAssets = buildCurrentParallaxAssets(overrides);
    onUpdatePartParallaxAssets(targetId, nextAssets);
  };

  // Hydrate saved L2/L1/Normal layers, font & 2.5D settings from local PartCanvas (`part.parallaxAssets`)
  useEffect(() => {
    if (!isOpen || !part) return;
    const hydrateKey = `${project.id}:${part.id}:${parallaxSourceOverride ? "override" : "part"}`;
    if (hydratedParallaxKeyRef.current === hydrateKey) return;
    hydratedParallaxKeyRef.current = hydrateKey;
    isHydratingParallaxRef.current = true;

    const saved = !parallaxSourceOverride ? part.parallaxAssets : undefined;
    setParallaxHeroLayer(layerAssetToMeta(saved?.heroLayer));
    setParallaxBgLayer(layerAssetToMeta(saved?.bgLayer));
    setParallaxNormalLayer(layerAssetToMeta(saved?.normalLayer));
    setParallaxTitle(saved?.title ?? (project.title || "GK 涂装作品"));
    setParallaxSubtitle(saved?.subtitle ?? `${part.partName} · ${part.nodes.length} 色涂装配方`);
    setParallaxBadgeText(saved?.badgeText ?? "BANANA 3 · 2.5D CARD");
    setParallaxFontFamily(saved?.fontFamily || "");
    setParallaxCustomFontName(saved?.customFontName || "");
    setParallaxCustomFontDataUrl(saved?.customFontDataUrl || "");
    if (saved?.fontFamily && saved?.customFontDataUrl) {
      registerUploadedFontFace(saved.fontFamily, saved.customFontDataUrl);
    }
    setParallaxShowFrame(saved?.showFrame ?? true);
    setParallaxShowSwatches(saved?.showSwatches ?? true);
    setParallaxDepth(typeof saved?.depth === "number" ? saved.depth : 0.95);
    setParallaxTiltMax(typeof saved?.tiltMax === "number" ? saved.tiltMax : 14);
    setParallaxRelight(typeof saved?.relight === "number" ? saved.relight : 0.55);
    setParallaxLightColor(saved?.lightColorHex || "#FFD79A");
    setParallaxParticles(saved?.particleMode || "none");
    setParallaxIdleSway(saved?.idleSway ?? false);
    setParallaxErrorMsg(null);
    setParallaxStatusMsg(
      saved?.heroLayer || saved?.bgLayer || saved?.normalLayer
        ? "✓ 已自动恢复本地保存的 2.5D 视差图层与配置"
        : null
    );
    setTimeout(() => {
      isHydratingParallaxRef.current = false;
    }, 0);
  }, [isOpen, project.id, part.id, parallaxSourceOverride]);

  // Reset hydration key when modal closes so next open reads freshest IndexedDB state
  useEffect(() => {
    if (!isOpen) {
      hydratedParallaxKeyRef.current = "";
    }
  }, [isOpen]);

  // Debounced auto-save for 2.5D editable text, font & visual parameters
  useEffect(() => {
    if (!isOpen || stylePreset !== "parallax" || isHydratingParallaxRef.current || parallaxSourceOverride) {
      return;
    }
    if (!onUpdatePartParallaxAssets || !part?.id) return;
    const defaultTitle = project.title || "GK 涂装作品";
    const defaultSub = `${part.partName} · ${part.nodes.length} 色涂装配方`;
    const hasAnyLayer = Boolean(parallaxHeroLayer || parallaxBgLayer || parallaxNormalLayer);
    const hasSavedBefore = Boolean(part.parallaxAssets);
    const hasCustomEdits =
      Boolean(parallaxFontFamily) ||
      parallaxTitle !== defaultTitle ||
      parallaxSubtitle !== defaultSub ||
      parallaxBadgeText !== "BANANA 3 · 2.5D CARD";
    if (!hasAnyLayer && !hasSavedBefore && !hasCustomEdits) return;
    const timer = window.setTimeout(() => {
      persistParallaxLayersNow();
    }, 260);
    return () => window.clearTimeout(timer);
  }, [
    isOpen,
    stylePreset,
    part?.id,
    parallaxTitle,
    parallaxSubtitle,
    parallaxBadgeText,
    parallaxFontFamily,
    parallaxCustomFontName,
    parallaxCustomFontDataUrl,
    parallaxShowFrame,
    parallaxShowSwatches,
    parallaxDepth,
    parallaxTiltMax,
    parallaxRelight,
    parallaxLightColor,
    parallaxParticles,
    parallaxIdleSway,
  ]);

  // Measure effective art aspect ratio & synthesize a clean ghost-free studio backdrop (0 credits)
  useEffect(() => {
    if (!parallaxBaseArtSrc) {
      setParallaxAutoBgSrc(null);
      return;
    }
    let cancelled = false;
    loadImage(parallaxBaseArtSrc)
      .then((img) => {
        if (cancelled) return;
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        if (w > 0 && h > 0) {
          setParallaxSourceAspect(Math.max(0.55, Math.min(1.5, w / h)));
        }
      })
      .catch(() => {});
    synthesizeCleanStudioBackdrop(parallaxBaseArtSrc)
      .then((cleanBg) => {
        if (!cancelled) setParallaxAutoBgSrc(cleanBg);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [parallaxBaseArtSrc]);

  const effectiveParallaxBgSrc = useMemo(() => {
    if (parallaxBgLayer?.src) return parallaxBgLayer.src;
    if (parallaxHeroLayer?.hasAlpha && parallaxAutoBgSrc) return parallaxAutoBgSrc;
    return parallaxBaseArtSrc;
  }, [parallaxBgLayer?.src, parallaxHeroLayer?.hasAlpha, parallaxAutoBgSrc, parallaxBaseArtSrc]);

  const hasCleanParallaxBg = Boolean(
    parallaxBgLayer || (parallaxHeroLayer?.hasAlpha && parallaxAutoBgSrc)
  );

  // Refresh live AI wallet credits when entering 2.5D Parallax tab
  useEffect(() => {
    if (!isOpen || stylePreset !== "parallax") return;
    let cancelled = false;
    const auth = resolveBanana3RuntimeAuth();
    if (auth.byokReady) return;
    fetchWalletStatus(auth.passkey)
      .then((res) => {
        if (!cancelled && res.wallet) {
          setParallaxWalletCredits(res.wallet.credits);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isOpen, stylePreset]);

  // Standard UI-synced style specific customizable parameters
  const [cornerStyle, setCornerStyle] = useState<PosterCornerStyle>(
    () => getPosterUiStyleOption(loadUIStyle()).defaultCornerStyle
  );
  const [cornerRadius, setCornerRadius] = useState<number>(
    () => getPosterUiStyleOption(loadUIStyle()).defaultRadius
  );
  const handleSelectPosterUiStyle = (nextStyle: UIStyle, markManual = true) => {
    const opt = getPosterUiStyleOption(nextStyle);
    setPosterUiStyle(nextStyle);
    setPosterUiStyleManual(markManual);
    setCornerStyle(opt.defaultCornerStyle);
    setCornerRadius(opt.defaultRadius);
  };
  const [shadowFollowsPaintColor, setShadowFollowsPaintColor] = useState<boolean>(false);
  const [enableEffectAnimation, setEnableEffectAnimation] = useState<boolean>(false);
  const [isCreatingShareLink, setIsCreatingShareLink] = useState<boolean>(false);
  const [shareLinkToast, setShareLinkToast] = useState<string | null>(null);

  // Holo Foil style specific customizable parameters
  const [holoPreset, setHoloPreset] = useState<HoloPreset>("bursts");
  const [holoFoilColor, setHoloFoilColor] = useState<string>("#E2E6EC");
  const [holoIntensity, setHoloIntensity] = useState<number>(0.78);
  const [holoScale, setHoloScale] = useState<number>(1.0);
  const [holoEdgeSparkle, setHoloEdgeSparkle] = useState<number>(0.85);
  const [holoFrame, setHoloFrame] = useState<number>(2.5);
  const [holoGlare, setHoloGlare] = useState<number>(0.48);
  const [holoTiltMax, setHoloTiltMax] = useState<number>(14);
  const [holoIdle, setHoloIdle] = useState<boolean>(true);

  // Measure center preview stage so <HoloCard /> follows the exact exported poster aspect ratio
  const previewStageRef = useRef<HTMLDivElement | null>(null);
  const [previewStageSize, setPreviewStageSize] = useState<{ w: number; h: number }>({
    w: 640,
    h: 640,
  });

  useEffect(() => {
    const el = previewStageRef.current;
    if (!el || !isOpen) return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setPreviewStageSize({
          w: Math.round(rect.width),
          h: Math.round(rect.height),
        });
      }
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, [isOpen]);

  // Content visibility switches
  const [showPaintsSection, setShowPaintsSection] = useState<boolean>(true);
  const [showPaintThumbs, setShowPaintThumbs] = useState<boolean>(false);
  const [showStepsFlowchart, setShowStepsFlowchart] = useState<boolean>(true);
  const [showQrCard, setShowQrCard] = useState<boolean>(true);
  const [showPromoQr, setShowPromoQr] = useState<boolean>(true);
  const [renderRetryCount, setRenderRetryCount] = useState<number>(0);
  const [webThemeEpoch, setWebThemeEpoch] = useState<number>(0);

  useEffect(() => {
    const onThemeSync = () => {
      setWebThemeEpoch((v) => v + 1);
      if (!posterUiStyleManual) {
        const liveUi = loadUIStyle();
        const opt = getPosterUiStyleOption(liveUi);
        setPosterUiStyle(liveUi);
        setCornerStyle(opt.defaultCornerStyle);
        setCornerRadius(opt.defaultRadius);
      }
    };
    window.addEventListener(THEME_SYNC_EVENT, onThemeSync);
    return () => window.removeEventListener(THEME_SYNC_EVENT, onThemeSync);
  }, [posterUiStyleManual]);

  const parallaxOverlayConfig: ParallaxOverlayConfig = useMemo(() => {
    const swatches = part.nodes.slice(0, 6).map((n) => {
      const brandLabel = n.paintBrand ? localizedBrand(n.paintBrand, lang) : "";
      const code = n.paintCode || n.hex.toUpperCase();
      return {
        hex: n.hex || "#94A3B8",
        label: [brandLabel, code].filter(Boolean).join(" ").trim(),
      };
    });
    return {
      title: parallaxTitle,
      subtitle: parallaxSubtitle,
      badgeText: parallaxBadgeText,
      theme: posterTheme,
      accentHex: readLiveWebAccentHex(),
      swatches,
      showFrame: parallaxShowFrame,
      showSwatches: parallaxShowSwatches && showPaintsSection,
      cornerRadius: Math.max(8, Math.min(28, cornerRadius)),
      fontFamily: parallaxFontFamily || undefined,
      fontEpoch: parallaxFontEpoch,
    };
  }, [
    part.nodes,
    lang,
    parallaxTitle,
    parallaxSubtitle,
    parallaxBadgeText,
    parallaxFontFamily,
    parallaxFontEpoch,
    posterTheme,
    parallaxShowFrame,
    parallaxShowSwatches,
    showPaintsSection,
    cornerRadius,
    webThemeEpoch,
  ]);

  // Interactive Live Preview pan & zoom state
  const [previewScale, setPreviewScale] = useState<number>(1);
  const [previewPan, setPreviewPan] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });
  const [isPanningPreview, setIsPanningPreview] = useState<boolean>(false);
  const previewTransformRef = useRef<{
    scale: number;
    pan: { x: number; y: number };
  }>({ scale: 1, pan: { x: 0, y: 0 } });
  previewTransformRef.current = { scale: previewScale, pan: previewPan };

  const panDragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    pointerId: number | null;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
    pointerId: null,
  });

  const resetPreviewViewport = () => {
    setPreviewScale(1);
    setPreviewPan({ x: 0, y: 0 });
  };

  const zoomPreviewTo = (
    targetScaleRaw: number,
    focalOffset?: { dx: number; dy: number }
  ) => {
    const prevScale = previewTransformRef.current.scale;
    const prevPan = previewTransformRef.current.pan;
    const nextScale =
      Math.round(Math.max(0.5, Math.min(4.0, targetScaleRaw)) * 100) / 100;
    if (Math.abs(nextScale - prevScale) < 0.005) return;
    if (Math.abs(nextScale - 1) < 0.02 && !focalOffset) {
      setPreviewScale(1);
      setPreviewPan({ x: 0, y: 0 });
      return;
    }
    if (focalOffset) {
      const ratio = nextScale / prevScale;
      const nextX = Math.round(
        focalOffset.dx - (focalOffset.dx - prevPan.x) * ratio
      );
      const nextY = Math.round(
        focalOffset.dy - (focalOffset.dy - prevPan.y) * ratio
      );
      setPreviewPan({ x: nextX, y: nextY });
    }
    setPreviewScale(nextScale);
  };

  useEffect(() => {
    const el = previewStageRef.current;
    if (!el || !isOpen) return;
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const dx = e.clientX - (rect.left + rect.width / 2);
      const dy = e.clientY - (rect.top + rect.height / 2);
      const curScale = previewTransformRef.current.scale;
      const deltaFactor = e.ctrlKey ? -e.deltaY * 0.01 : -e.deltaY * 0.0018;
      const nextScale = curScale * Math.exp(deltaFactor);
      zoomPreviewTo(nextScale, { dx, dy });
    };
    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => el.removeEventListener("wheel", handleWheel);
  }, [isOpen]);

  // Hold the latest rendered static base canvas so animated video export can composite over it at 30fps
  const latestBaseCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const latestCardRectsRef = useRef<
    Array<{ x: number; y: number; w: number; h: number; radius: number; accentHex: string }>
  >([]);
  const latestQrBoxesRef = useRef<
    Array<{ x: number; y: number; w: number; h: number }>
  >([]);

  const updateCardScale = (val: number) => {
    onUpdateSwatchSettings?.((prev) => ({ ...prev, cardScale: val }));
  };

  // Keep gkm1: QR payload freshly synced even while in 2.5D Parallax tab or after switching parts
  useEffect(() => {
    if (!isOpen || !part || stylePreset !== "parallax") return;
    let cancelled = false;
    encodeQRPayloadString(project.title, part, [0, 0, 1, 0.58])
      .then((code) => {
        if (!cancelled) setQrPayloadStr(code);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isOpen, stylePreset, project.title, part?.id, part?.partName, part?.nodes, part?.steps]);

  useEffect(() => {
    if (!isOpen || !part) return;
    if (stylePreset === "parallax") {
      setIsGenerating(false);
      return;
    }
    let cancelled = false;

    const buildPoster = async () => {
      setIsGenerating(true);
      try {
        // Resolve valid source image (auto-recovering from studioSession if part.sourceImageDataUrl was corrupted)
        let effectiveSrc = resolvePartImageSrc(part);
        if (
          !isValidImageSrc(part.sourceImageDataUrl) &&
          part.studioSession
        ) {
          const reconstructed = await reconstructCompositeFromSession(part.studioSession);
          if (reconstructed) effectiveSrc = reconstructed;
        }
        if (!cancelled && effectiveSrc) {
          setEffectiveArtSrc(effectiveSrc);
        }
        const srcImg = effectiveSrc ? await loadImage(effectiveSrc, false) : null;
        const colors = floatingNodesToColors(part.nodes, catalogPaints);
        const markers = colors.map((c) => ({
          id: c.id,
          nx: c.sampleX ?? 0.5,
          ny: c.sampleY ?? 0.5,
          hex: c.hex,
          paint: c.assignedPaint,
          formulaAdditives: c.formulaAdditives,
          labelNx: c.labelNx,
          labelNy: c.labelNy,
          labelScale: c.labelScale,
          tonalGradient: c.tonalGradient,
        }));
        const srcW = srcImg?.naturalWidth || srcImg?.width || 1600;
        const srcH = srcImg?.naturalHeight || srcImg?.height || 1200;
        const aspect = srcImg && srcW > 0 && srcH > 0 ? srcH / srcW : 0.72;

        const isLight = posterTheme === "light";
        const isHolo = stylePreset === "holo";
        const isGoldHolo = isHolo && holoPreset === "gold";
        const uiStyle: UIStyle = posterUiStyle;
        const isGlisse = !isHolo && uiStyle === "glisse";
        const isGlass = !isHolo && uiStyle === "glass";
        const isBlueprint = !isHolo && uiStyle === "blueprint";
        const isCraft = !isHolo && uiStyle === "craft";
        const isAscii = !isHolo && uiStyle === "ascii";
        const isCatalog = !isHolo && uiStyle === "catalog";

        const activeAccentTheme = getAccentTheme(loadAccentTheme());
        const webAccentHex = readLiveWebAccentHex();
        const neuTokens = isLight
          ? activeAccentTheme.neumorphism.light
          : activeAccentTheme.neumorphism.dark;
        const asciiTokens = isLight
          ? activeAccentTheme.ascii.lightSurface
          : activeAccentTheme.ascii.darkSurface;
        const fwTokens = isLight
          ? activeAccentTheme.fieldwork.light
          : activeAccentTheme.fieldwork.dark;

        const standardAccentHex = isCraft
          ? activeAccentTheme.neumorphism.accentHex
          : isAscii
          ? activeAccentTheme.ascii.accentHex
          : isCatalog
          ? activeAccentTheme.fieldwork.accentHex
          : activeAccentTheme.accentHex || webAccentHex;

        const palette = isHolo
          ? isLight
            ? {
                sheetBg: "#EEF2F9",
                gridLine: "rgba(99, 102, 241, 0.065)",
                cardBg: "#FFFFFF",
                cardBgAlt: "#F1F5F9",
                border: isGoldHolo ? "#D97706" : "#6366F1",
                borderSubtle: isGoldHolo ? "#FDE68A" : "#C7D2FE",
                hardShadow: "rgba(15, 23, 42, 0.22)",
                textPrimary: "#0F172A",
                textSecondary: "#334155",
                textMuted: "#64748B",
                accent: isGoldHolo ? "#D97706" : "#6366F1",
                accentSoft: isGoldHolo
                  ? "rgba(217, 119, 6, 0.14)"
                  : "rgba(99, 102, 241, 0.12)",
                directBg: "#ECFDF5",
                directText: "#047857",
                tintBg: "#FEF3C7",
                tintText: "#B45309",
                chipBg: "#EEF2FF",
                chipText: "#312E81",
                connector: isGoldHolo ? "#F59E0B" : "#818CF8",
                artBg: "#090D16",
              }
            : {
                sheetBg: "#070B14",
                gridLine: "rgba(129, 140, 248, 0.08)",
                cardBg: "#0F172A",
                cardBgAlt: "#1E1B4B",
                border: isGoldHolo ? "#FBBF24" : "#818CF8",
                borderSubtle: isGoldHolo ? "#78350F" : "#312E81",
                hardShadow: "rgba(2, 6, 23, 0.65)",
                textPrimary: "#F8FAFC",
                textSecondary: "#E2E8F0",
                textMuted: "#94A3B8",
                accent: isGoldHolo ? "#FBBF24" : "#38BDF8",
                accentSoft: isGoldHolo
                  ? "rgba(251, 191, 36, 0.18)"
                  : "rgba(56, 189, 248, 0.18)",
                directBg: "rgba(16, 185, 129, 0.18)",
                directText: "#34D399",
                tintBg: "rgba(245, 158, 11, 0.18)",
                tintText: "#FBBF24",
                chipBg: "rgba(30, 41, 59, 0.9)",
                chipText: "#E0E7FF",
                connector: isGoldHolo ? "#FBBF24" : "#38BDF8",
                artBg: "#030712",
              }
          : isGlisse
          ? isLight
            ? {
                sheetBg: "#FFFFFF",
                gridLine: "rgba(15, 23, 42, 0.105)",
                cardBg: "rgba(255, 255, 255, 0.88)",
                cardBgAlt: "rgba(248, 250, 252, 0.86)",
                border: "rgba(15, 23, 42, 0.10)",
                borderSubtle: "rgba(15, 23, 42, 0.08)",
                hardShadow: "rgba(15, 23, 42, 0.085)",
                textPrimary: "#0F172A",
                textSecondary: "#475569",
                textMuted: "#64748B",
                accent: standardAccentHex,
                accentSoft: hexWithAlpha(standardAccentHex, 0.11),
                directBg: "rgba(16, 185, 129, 0.10)",
                directText: "#047857",
                tintBg: "rgba(245, 158, 11, 0.11)",
                tintText: "#B45309",
                chipBg: "rgba(241, 245, 249, 0.85)",
                chipText: "#334155",
                connector: standardAccentHex,
                artBg: "#F8FAFC",
              }
            : {
                sheetBg: "#09090B",
                gridLine: "rgba(255, 255, 255, 0.10)",
                cardBg: "rgba(24, 24, 30, 0.86)",
                cardBgAlt: "rgba(39, 39, 46, 0.82)",
                border: "rgba(255, 255, 255, 0.14)",
                borderSubtle: "rgba(255, 255, 255, 0.10)",
                hardShadow: "rgba(0, 0, 0, 0.48)",
                textPrimary: "#F8FAFC",
                textSecondary: "#CBD5E1",
                textMuted: "#94A3B8",
                accent: activeAccentTheme.darkTextHex || standardAccentHex,
                accentSoft: hexWithAlpha(standardAccentHex, 0.22),
                directBg: "rgba(16, 185, 129, 0.18)",
                directText: "#34D399",
                tintBg: "rgba(245, 158, 11, 0.18)",
                tintText: "#FBBF24",
                chipBg: "rgba(39, 39, 46, 0.86)",
                chipText: "#E2E8F0",
                connector: activeAccentTheme.darkTextHex || standardAccentHex,
                artBg: "#09090B",
              }
          : isGlass
          ? isLight
            ? {
                sheetBg: "#F4F7FC",
                gridLine: "rgba(15, 23, 42, 0.04)",
                cardBg: "rgba(255, 255, 255, 0.92)",
                cardBgAlt: "#F8FAFC",
                border: "rgba(203, 213, 225, 0.85)",
                borderSubtle: "rgba(226, 232, 240, 0.92)",
                hardShadow: "rgba(15, 23, 42, 0.09)",
                textPrimary: "#0F172A",
                textSecondary: "#334155",
                textMuted: "#64748B",
                accent: standardAccentHex,
                accentSoft: hexWithAlpha(standardAccentHex, 0.12),
                directBg: "#ECFDF5",
                directText: "#047857",
                tintBg: "#FFFBEB",
                tintText: "#B45309",
                chipBg: "#F1F5F9",
                chipText: "#334155",
                connector: standardAccentHex,
                artBg: "#F1F5F9",
              }
            : {
                sheetBg: "#020617",
                gridLine: "rgba(148, 163, 184, 0.05)",
                cardBg: "rgba(15, 23, 42, 0.88)",
                cardBgAlt: "rgba(30, 41, 59, 0.84)",
                border: "rgba(51, 65, 85, 0.85)",
                borderSubtle: "rgba(51, 65, 85, 0.55)",
                hardShadow: "rgba(2, 6, 23, 0.56)",
                textPrimary: "#F8FAFC",
                textSecondary: "#CBD5E1",
                textMuted: "#94A3B8",
                accent: activeAccentTheme.darkTextHex || standardAccentHex,
                accentSoft: hexWithAlpha(standardAccentHex, 0.22),
                directBg: "rgba(16, 185, 129, 0.16)",
                directText: "#34D399",
                tintBg: "rgba(245, 158, 11, 0.16)",
                tintText: "#FBBF24",
                chipBg: "rgba(30, 41, 59, 0.9)",
                chipText: "#E2E8F0",
                connector: activeAccentTheme.darkTextHex || standardAccentHex,
                artBg: "#020617",
              }
          : isCraft
          ? {
              sheetBg: neuTokens.base,
              gridLine: "transparent",
              cardBg: neuTokens.base,
              cardBgAlt: neuTokens.gradSecond,
              border: isLight ? "rgba(255, 255, 255, 0.55)" : "rgba(255, 255, 255, 0.08)",
              borderSubtle: isLight ? "rgba(15, 23, 42, 0.09)" : "rgba(255, 255, 255, 0.08)",
              hardShadow: neuTokens.dark,
              textPrimary: neuTokens.text,
              textSecondary: neuTokens.muted,
              textMuted: neuTokens.muted,
              accent: standardAccentHex,
              accentSoft: hexWithAlpha(standardAccentHex, isLight ? 0.14 : 0.22),
              directBg: isLight ? "rgba(16, 185, 129, 0.12)" : "rgba(16, 185, 129, 0.18)",
              directText: isLight ? "#047857" : "#34D399",
              tintBg: isLight ? "rgba(245, 158, 11, 0.13)" : "rgba(245, 158, 11, 0.18)",
              tintText: isLight ? "#B45309" : "#FBBF24",
              chipBg: neuTokens.base,
              chipText: neuTokens.text,
              connector: standardAccentHex,
              artBg: neuTokens.base,
            }
          : isAscii
          ? {
              sheetBg: asciiTokens.page,
              gridLine: asciiTokens.rule,
              cardBg: asciiTokens.surface,
              cardBgAlt: asciiTokens.subsurface,
              border: asciiTokens.border,
              borderSubtle: asciiTokens.rule,
              hardShadow: asciiTokens.shadow,
              textPrimary: asciiTokens.ink,
              textSecondary: asciiTokens.muted,
              textMuted: asciiTokens.muted,
              accent: isLight
                ? activeAccentTheme.ascii.accentHex
                : activeAccentTheme.ascii.darkTextHex,
              accentSoft: asciiTokens.headerTint,
              directBg: isLight ? "rgba(16, 185, 129, 0.13)" : "rgba(16, 185, 129, 0.18)",
              directText: isLight ? "#065F46" : "#34D399",
              tintBg: isLight ? "rgba(217, 119, 6, 0.13)" : "rgba(245, 158, 11, 0.18)",
              tintText: isLight ? "#92400E" : "#FBBF24",
              chipBg: asciiTokens.well,
              chipText: asciiTokens.ink,
              connector: isLight
                ? activeAccentTheme.ascii.accentHex
                : activeAccentTheme.ascii.darkTextHex,
              artBg: asciiTokens.page,
            }
          : isCatalog
          ? {
              sheetBg: fwTokens.paper,
              gridLine: fwTokens.line,
              cardBg: fwTokens.surface,
              cardBgAlt: fwTokens.subsurface,
              border: fwTokens.ink,
              borderSubtle: fwTokens.line,
              hardShadow: "transparent",
              textPrimary: fwTokens.ink,
              textSecondary: fwTokens.muted,
              textMuted: fwTokens.muted,
              accent: standardAccentHex,
              accentSoft: fwTokens.acid,
              directBg: fwTokens.plate,
              directText: fwTokens.stageInk,
              tintBg: fwTokens.acid,
              tintText: fwTokens.stageInk,
              chipBg: fwTokens.subsurface,
              chipText: fwTokens.ink,
              connector: fwTokens.ink,
              artBg: fwTokens.paper,
            }
          : isLight
          ? {
              sheetBg: "#F4F7FB",
              gridLine: "rgba(15, 23, 42, 0.05)",
              cardBg: "#FFFFFF",
              cardBgAlt: "#F8FAFC",
              border: "#0F172A",
              borderSubtle: "#CBD5E1",
              hardShadow: "#0F172A",
              textPrimary: "#0F172A",
              textSecondary: "#334155",
              textMuted: "#64748B",
              accent: standardAccentHex,
              accentSoft: hexWithAlpha(standardAccentHex, 0.12),
              directBg: "#ECFDF5",
              directText: "#047857",
              tintBg: "#FFFBEB",
              tintText: "#B45309",
              chipBg: "#F1F5F9",
              chipText: "#334155",
              connector: standardAccentHex,
              artBg: "#0F172A",
            }
          : {
              sheetBg: "#0B0F19",
              gridLine: "rgba(148, 163, 184, 0.055)",
              cardBg: "#111827",
              cardBgAlt: "#1E293B",
              border: "#475569",
              borderSubtle: "#334155",
              hardShadow: "#020617",
              textPrimary: "#F8FAFC",
              textSecondary: "#CBD5E1",
              textMuted: "#94A3B8",
              accent: activeAccentTheme.darkTextHex || standardAccentHex,
              accentSoft: hexWithAlpha(standardAccentHex, 0.2),
              directBg: "rgba(16, 185, 129, 0.16)",
              directText: "#34D399",
              tintBg: "rgba(245, 158, 11, 0.16)",
              tintText: "#FBBF24",
              chipBg: "#1E293B",
              chipText: "#E2E8F0",
              connector: activeAccentTheme.darkTextHex || standardAccentHex,
              artBg: "#020617",
            };

        const hasPaints = showPaintsSection && part.nodes.length > 0;
        const hasSteps = showStepsFlowchart && part.steps.length > 0;
        const hasQr = showQrCard;
        const hasSpec = hasPaints || hasSteps || hasQr;
        const isSide = posterLayout !== "bottom" && hasSpec;

        const maxAdditivesPerNode = hasPaints
          ? part.nodes.reduce(
              (maxCnt, n) =>
                Math.max(maxCnt, Array.isArray(n.formulaAdditives) ? n.formulaAdditives.length : 0),
              0
            )
          : 0;
        const formulaStripRows =
          maxAdditivesPerNode > 0
            ? Math.min(2, Math.ceil(Math.min(maxAdditivesPerNode, 4) / 2))
            : 0;

        // ------------------------------------------------------------
        // Layout computation (all values in px at unit scale `u`)
        // ------------------------------------------------------------
        const computeLayout = (u: number) => {
          const r = (v: number) => Math.round(v * u);
          const specPanelW = isSide ? r(900) : Math.round(1080 * u);
          const padX = r(36);
          const padTop = r(32);
          const padBottom = r(32);
          const sectionGap = r(26);
          const headerH = r(28);
          const headerGap = r(12);
          const contentW = specPanelW - padX * 2;

          const paintCols = isSide ? 3 : 4;
          const paintGap = r(16);
          const paintCardW = Math.floor((contentW - paintGap * (paintCols - 1)) / paintCols);
          const paintColorH = r(78);
          const formulaRowUnitH = r(22);
          const paintFormulaH =
            formulaStripRows > 0 ? r(12) + formulaStripRows * formulaRowUnitH + r(6) : 0;
          const paintCardH = paintColorH + r(82) + paintFormulaH;
          const paintRows = hasPaints ? Math.ceil(part.nodes.length / paintCols) : 0;
          const paintsGridH =
            paintRows * paintCardH + Math.max(0, paintRows - 1) * paintGap;

          const stepCols = isSide
            ? part.steps.length >= 10
              ? 4
              : 3
            : part.steps.length >= 9
            ? 5
            : 4;
          const stepArrowGap = stepCols >= 5 ? r(16) : r(22);
          const stepRowGap = r(24);
          const stepCardW = Math.floor(
            (contentW - stepArrowGap * (stepCols - 1)) / stepCols
          );
          const stepCardH = r(116);
          const stepRows = hasSteps ? Math.ceil(part.steps.length / stepCols) : 0;
          const stepsGridH =
            stepRows * stepCardH + Math.max(0, stepRows - 1) * stepRowGap;

          const qrCardH = r(206);

          const blocks: number[] = [];
          if (hasPaints) blocks.push(headerH + headerGap + paintsGridH);
          if (hasSteps) blocks.push(headerH + headerGap + stepsGridH);
          if (hasQr) blocks.push(qrCardH);
          const specH = hasSpec
            ? padTop +
              padBottom +
              blocks.reduce((a, b) => a + b, 0) +
              sectionGap * Math.max(0, blocks.length - 1)
            : 0;

          let artW = Math.round(1080 * u);
          let artH = Math.max(1, Math.round(artW * aspect));
          if (isSide && specH > artH) {
            const grownW = Math.min(Math.round(artW * 1.6), Math.round(specH / aspect));
            artW = Math.max(artW, grownW);
            artH = Math.max(1, Math.round(artW * aspect));
          }

          const totalW = isSide ? artW + specPanelW : artW;
          const totalH = isSide ? Math.max(artH, specH) : artH + specH;
          return {
            u,
            r,
            specPanelW,
            padX,
            padTop,
            sectionGap,
            headerH,
            headerGap,
            contentW,
            paintCols,
            paintGap,
            paintCardW,
            paintColorH,
            paintFormulaH,
            paintCardH,
            paintsGridH,
            stepCols,
            stepArrowGap,
            stepRowGap,
            stepCardW,
            stepCardH,
            stepsGridH,
            qrCardH,
            specH,
            artW,
            artH,
            totalW,
            totalH,
          };
        };

        const baseU = QUALITY_OPTIONS.find((q) => q.id === qualityMode)?.u ?? 2;
        let L = computeLayout(baseU);
        let clamped = false;
        if (L.totalW * L.totalH > MAX_CANVAS_AREA) {
          const factor = Math.sqrt(MAX_CANVAS_AREA / (L.totalW * L.totalH)) * 0.98;
          L = computeLayout(baseU * factor);
          clamped = true;
        }
        const { r } = L;

        // Region placement
        let artX = 0;
        let artY = 0;
        let specX = 0;
        let specY = L.artH;
        if (posterLayout === "right" && isSide) {
          artY = Math.round((L.totalH - L.artH) / 2);
          specX = L.artW;
          specY = 0;
        } else if (posterLayout === "left" && isSide) {
          artX = L.specPanelW;
          artY = Math.round((L.totalH - L.artH) / 2);
          specX = 0;
          specY = 0;
        }
        const specH = isSide ? L.totalH : L.specH;

        const round4 = (v: number) => Math.round(v * 10000) / 10000;
        const cropRect: [number, number, number, number] = [
          round4(artX / L.totalW),
          round4(artY / L.totalH),
          round4(L.artW / L.totalW),
          round4(L.artH / L.totalH),
        ];

        // Annotated artwork + QR payload + images
        const upperCanvas =
          srcImg && srcW > 0 && srcH > 0
            ? await renderAnnotatedCanvas(srcImg, markers, swatchSettings, false, L.artW)
            : null;
        const payloadStr = await encodeQRPayloadString(project.title, part, cropRect);
        if (cancelled) return;
        setQrPayloadStr(payloadStr);

        const logoImg = await loadImage("/app-logo.png", false);
        const promoWebUrl =
          typeof window !== "undefined" &&
          window.location?.origin &&
          !window.location.origin.includes("localhost") &&
          !window.location.origin.includes("127.0.0.1")
            ? window.location.origin
            : "https://gk-mixer.pages.dev";
        const [projectQrImg, promoQrImg] = hasQr
          ? await Promise.all([
              loadImage(
                renderQRCodeToDataUrl(payloadStr, 360, 12, "M", {
                  fgColor: "#0F172A",
                  bgColor: "#FFFFFF",
                }),
                false
              ),
              showPromoQr
                ? loadImage(
                    renderQRCodeToDataUrl(promoWebUrl, 360, 12, "M", {
                      logoImg,
                      fgColor: "#0F172A",
                      bgColor: "#FFFFFF",
                      accentBorderColor: webAccentHex,
                      logoScale: 0.21,
                    }),
                    false
                  )
                : Promise.resolve(null),
            ])
          : [null, null];

        // Resolve catalog paints, thumbnails & recipes for each node
        const findCatalog = (node: FloatingSwatchNode) => {
          const code = (node.paintCode || "").trim().toUpperCase();
          if (!code) return undefined;
          const brand = (node.paintBrand || "").trim();
          return (
            catalogPaints.find(
              (p) =>
                p.code.trim().toUpperCase() === code &&
                (p.brand === brand || localizedBrand(p.brand, "zh") === brand)
            ) || catalogPaints.find((p) => p.code.trim().toUpperCase() === code)
          );
        };
        const paintInfos = await Promise.all(
          part.nodes.map(async (node) => {
            const cat = findCatalog(node);
            const hex = (node.hex || "#64748B").toUpperCase();
            const tonal = node.tonalGradient || [];
            const shadow =
              tonal.find((t) => t.role === "shadow")?.hex || shiftHexL(hex, -16);
            const highlight =
              tonal.find((t) => t.role === "highlight")?.hex || shiftHexL(hex, 16);
            let isFineTuned = Boolean(
              node.basePaintHex && node.basePaintHex.toUpperCase() !== hex
            );
            let recipeText = node.tintBadgeText || "";
            if (!isFineTuned && cat) {
              const rec = computeBrandTintRecipe(hex, cat, lang);
              if (!rec.isDirectMatch) {
                isFineTuned = true;
                recipeText = recipeText || rec.shortFormulaText;
              }
            }
            const thumb =
              hasPaints && showPaintThumbs
                ? await loadBottle({
                    brand: cat?.brand || node.paintBrand,
                    code: cat?.code || node.paintCode,
                  })
                : null;
            const additives: SwatchFormulaAdditive[] = Array.isArray(node.formulaAdditives)
              ? node.formulaAdditives
              : [];
            return {
              node,
              hex,
              shadow,
              highlight,
              brandLabel:
                localizedBrand(cat?.brand || node.paintBrand || "", lang) || "自定义",
              code: node.paintCode || cat?.code || "",
              name: cleanPaintCardName(
                node.paintName || cat?.name || node.paintCode || hex
              ),
              isFineTuned,
              isCustom: !cat && !node.paintCode,
              recipeText,
              additives,
              thumb,
            };
          })
        );
        if (cancelled) return;

        // ------------------------------------------------------------
        // Canvas drawing
        // ------------------------------------------------------------
        const canvas = document.createElement("canvas");
        canvas.width = L.totalW;
        canvas.height = L.totalH;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.textBaseline = "alphabetic";

        const SANS = isAscii
          ? "'Geist Mono', 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, 'PingFang SC', monospace"
          : isGlisse
          ? "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'SF Pro Text', 'PingFang SC', 'Microsoft YaHei', sans-serif"
          : isCatalog
          ? "'Space Grotesk', 'Helvetica Neue', Arial, 'PingFang SC', 'Microsoft YaHei', sans-serif"
          : "ui-sans-serif, system-ui, -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif";
        const MONO = isGlisse
          ? "'SF Mono', 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace"
          : "'JetBrains Mono', 'Geist Mono', ui-monospace, SFMono-Regular, Menlo, monospace";

        const fitText = (text: string, maxWidth: number): string => {
          if (maxWidth <= 0) return "";
          if (ctx.measureText(text).width <= maxWidth) return text;
          let str = text;
          while (str.length > 1 && ctx.measureText(str + "…").width > maxWidth) {
            str = str.slice(0, -1);
          }
          return str + "…";
        };

        const wrapText = (text: string, maxWidth: number, maxLines: number): string[] => {
          const chars = Array.from(text);
          const lines: string[] = [];
          let cur = "";
          for (let i = 0; i < chars.length; i++) {
            const next = cur + chars[i];
            if (ctx.measureText(next).width > maxWidth && cur) {
              lines.push(cur);
              cur = chars[i];
              if (lines.length === maxLines - 1) {
                const rest = chars.slice(i).join("");
                lines.push(fitText(rest, maxWidth));
                return lines;
              }
            } else {
              cur = next;
            }
          }
          if (cur) lines.push(cur);
          return lines;
        };

        const fitFontSize = (
          text: string,
          weight: string,
          family: string,
          startPx: number,
          minPx: number,
          maxW: number
        ) => {
          let px = startPx;
          ctx.font = `${weight} ${px}px ${family}`;
          while (px > minPx && ctx.measureText(text).width > maxW) {
            px -= Math.max(1, Math.round(startPx * 0.05));
            ctx.font = `${weight} ${px}px ${family}`;
          }
          return px;
        };

        const recordedCards: Array<{
          x: number;
          y: number;
          w: number;
          h: number;
          radius: number;
          accentHex: string;
        }> = [];
        const recordedQrBoxes: Array<{
          x: number;
          y: number;
          w: number;
          h: number;
        }> = [];

        /**
         * Creates a prismatic holographic foil gradient or 24K gold foil gradient
         */
        const createHoloFoilGrad = (
          x1: number,
          y1: number,
          x2: number,
          y2: number,
          seedHex?: string
        ) => {
          const g = ctx.createLinearGradient(x1, y1, x2, y2);
          if (isGoldHolo) {
            g.addColorStop(0, "#B45309");
            g.addColorStop(0.22, "#FDE047");
            g.addColorStop(0.48, "#F59E0B");
            g.addColorStop(0.75, "#FEF08A");
            g.addColorStop(1, "#D97706");
          } else {
            g.addColorStop(0, seedHex || "#38BDF8");
            g.addColorStop(0.25, "#818CF8");
            g.addColorStop(0.5, "#E879F9");
            g.addColorStop(0.75, "#FACC15");
            g.addColorStop(1, "#2DD4BF");
          }
          return g;
        };

        /**
         * Card renderer supporting Holo Collector Foil + all 6 Web UI styles
         * (glisse / glass / blueprint / craft / ascii / catalog)
         */
        const drawCard = (
          x: number,
          y: number,
          w: number,
          h: number,
          radiusPx: number,
          assignedPaintHex?: string,
          fill = palette.cardBg
        ) => {
          if (isHolo) {
            // 1. Collector luminous elevation shadow
            ctx.save();
            ctx.shadowColor =
              shadowFollowsPaintColor && assignedPaintHex
                ? `${assignedPaintHex}66`
                : isLight
                ? "rgba(79, 70, 229, 0.16)"
                : "rgba(2, 6, 23, 0.72)";
            ctx.shadowBlur = r(18);
            ctx.shadowOffsetY = r(6);
            drawCardShape(ctx, x, y, w, h, radiusPx, cornerStyle);
            const cardGrad = ctx.createLinearGradient(x, y, x + w * 0.4, y + h);
            if (isLight) {
              cardGrad.addColorStop(0, "#FFFFFF");
              cardGrad.addColorStop(0.65, "#F8FAFC");
              cardGrad.addColorStop(1, "#EEF2FF");
            } else {
              cardGrad.addColorStop(0, "#111827");
              cardGrad.addColorStop(0.6, "#0F172A");
              cardGrad.addColorStop(1, "#1E1B4B");
            }
            ctx.fillStyle = cardGrad;
            ctx.fill();
            ctx.restore();

            // 2. Metallic foil double-border (prismatic outer border + inner specular rim)
            ctx.save();
            drawCardShape(ctx, x, y, w, h, radiusPx, cornerStyle);
            ctx.strokeStyle = createHoloFoilGrad(
              x,
              y,
              x + w,
              y + h,
              shadowFollowsPaintColor ? assignedPaintHex : undefined
            );
            ctx.lineWidth = r(2.4);
            ctx.stroke();

            const inset = r(2.2);
            drawCardShape(
              ctx,
              x + inset,
              y + inset,
              w - inset * 2,
              h - inset * 2,
              Math.max(0, radiusPx - inset),
              cornerStyle
            );
            ctx.strokeStyle = isLight
              ? "rgba(255, 255, 255, 0.85)"
              : "rgba(255, 255, 255, 0.18)";
            ctx.lineWidth = Math.max(1, r(1));
            ctx.stroke();
            ctx.restore();
          } else if (isGlisse) {
            // Clear Liquid Glass (0kzh/glisse): airy optical lens shadow + frosted crystal surface + luminous top specular rim
            ctx.save();
            ctx.shadowColor =
              shadowFollowsPaintColor && assignedPaintHex
                ? hexWithAlpha(assignedPaintHex, isLight ? 0.24 : 0.42)
                : isLight
                ? "rgba(15, 23, 42, 0.085)"
                : "rgba(0, 0, 0, 0.52)";
            ctx.shadowBlur = r(18);
            ctx.shadowOffsetY = r(5);
            drawCardShape(ctx, x, y, w, h, radiusPx, cornerStyle);
            const gFill = ctx.createLinearGradient(x, y, x, y + h);
            if (isLight) {
              gFill.addColorStop(0, "rgba(255, 255, 255, 0.96)");
              gFill.addColorStop(0.55, "rgba(252, 253, 255, 0.90)");
              gFill.addColorStop(1, "rgba(246, 249, 254, 0.88)");
            } else {
              gFill.addColorStop(0, "rgba(32, 32, 40, 0.92)");
              gFill.addColorStop(1, "rgba(20, 20, 26, 0.86)");
            }
            ctx.fillStyle = gFill;
            ctx.fill();
            ctx.restore();

            // Outer optical hairline + inner top bright glass rim
            ctx.save();
            drawCardShape(ctx, x, y, w, h, radiusPx, cornerStyle);
            ctx.strokeStyle =
              shadowFollowsPaintColor && assignedPaintHex
                ? hexWithAlpha(assignedPaintHex, isLight ? 0.34 : 0.48)
                : palette.border;
            ctx.lineWidth = Math.max(1, r(1.05));
            ctx.stroke();

            const inset = Math.max(1, r(1.2));
            drawCardShape(
              ctx,
              x + inset,
              y + inset,
              w - inset * 2,
              h - inset * 2,
              Math.max(0, radiusPx - inset),
              cornerStyle
            );
            const rimGrad = ctx.createLinearGradient(x, y, x, y + h * 0.65);
            if (isLight) {
              rimGrad.addColorStop(0, "rgba(255, 255, 255, 0.98)");
              rimGrad.addColorStop(1, "rgba(255, 255, 255, 0.12)");
            } else {
              rimGrad.addColorStop(0, "rgba(255, 255, 255, 0.24)");
              rimGrad.addColorStop(1, "rgba(255, 255, 255, 0.02)");
            }
            ctx.strokeStyle = rimGrad;
            ctx.lineWidth = Math.max(1, r(1.0));
            ctx.stroke();
            ctx.restore();
          } else if (isGlass) {
            // Frosted Glass: soft diffused float shadow + clean slate border
            ctx.save();
            ctx.shadowColor =
              shadowFollowsPaintColor && assignedPaintHex
                ? hexWithAlpha(assignedPaintHex, isLight ? 0.22 : 0.38)
                : isLight
                ? "rgba(15, 23, 42, 0.08)"
                : "rgba(2, 6, 23, 0.56)";
            ctx.shadowBlur = r(16);
            ctx.shadowOffsetY = r(4);
            drawCardShape(ctx, x, y, w, h, radiusPx, cornerStyle);
            ctx.fillStyle = fill;
            ctx.fill();
            ctx.restore();

            ctx.save();
            drawCardShape(ctx, x, y, w, h, radiusPx, cornerStyle);
            ctx.strokeStyle =
              shadowFollowsPaintColor && assignedPaintHex
                ? hexWithAlpha(assignedPaintHex, isLight ? 0.42 : 0.55)
                : palette.border;
            ctx.lineWidth = Math.max(1, r(1.15));
            ctx.stroke();
            ctx.restore();
          } else if (isCraft) {
            // Neumorphism (Craft): authentic 145deg dual light + dark soft clay shadows
            const neuOff = r(5);
            const neuBlur = r(12);
            ctx.save();
            ctx.shadowColor =
              shadowFollowsPaintColor && assignedPaintHex
                ? hexWithAlpha(assignedPaintHex, isLight ? 0.3 : 0.45)
                : neuTokens.dark;
            ctx.shadowBlur = neuBlur;
            ctx.shadowOffsetX = neuOff;
            ctx.shadowOffsetY = neuOff;
            drawCardShape(ctx, x, y, w, h, radiusPx, cornerStyle);
            ctx.fillStyle = neuTokens.base;
            ctx.fill();
            ctx.restore();

            ctx.save();
            ctx.shadowColor = neuTokens.light;
            ctx.shadowBlur = neuBlur;
            ctx.shadowOffsetX = -neuOff;
            ctx.shadowOffsetY = -neuOff;
            drawCardShape(ctx, x, y, w, h, radiusPx, cornerStyle);
            const clayGrad = ctx.createLinearGradient(x, y, x + w, y + h);
            clayGrad.addColorStop(0, neuTokens.gradFirst);
            clayGrad.addColorStop(1, neuTokens.gradSecond);
            ctx.fillStyle = clayGrad;
            ctx.fill();
            ctx.restore();

            // Subtle convex bevel rim
            ctx.save();
            drawCardShape(ctx, x, y, w, h, radiusPx, cornerStyle);
            ctx.strokeStyle = palette.border;
            ctx.lineWidth = Math.max(0.8, r(0.9));
            ctx.stroke();
            ctx.restore();
          } else if (isAscii) {
            // Terminal TUI: hard offset shadow + outer border + inset hairline double-frame
            const off = r(3);
            ctx.save();
            drawCardShape(ctx, x + off, y + off, w, h, radiusPx, cornerStyle);
            ctx.fillStyle =
              shadowFollowsPaintColor && assignedPaintHex
                ? hexWithAlpha(assignedPaintHex, 0.45)
                : palette.hardShadow;
            ctx.fill();
            ctx.restore();

            ctx.save();
            drawCardShape(ctx, x, y, w, h, radiusPx, cornerStyle);
            ctx.fillStyle = fill;
            ctx.fill();
            ctx.strokeStyle = palette.border;
            ctx.lineWidth = r(1.5);
            ctx.stroke();

            const inset = r(3.2);
            if (w > inset * 4 && h > inset * 4) {
              drawCardShape(
                ctx,
                x + inset,
                y + inset,
                w - inset * 2,
                h - inset * 2,
                Math.max(0, radiusPx - inset),
                cornerStyle
              );
              ctx.strokeStyle = palette.borderSubtle;
              ctx.lineWidth = Math.max(0.8, r(0.85));
              ctx.stroke();
            }
            ctx.restore();
          } else if (isCatalog) {
            // Fieldwork Type Specimen: crisp flat editorial print, zero drop shadow, 1px foundry ink border
            ctx.save();
            drawCardShape(ctx, x, y, w, h, radiusPx, cornerStyle);
            ctx.fillStyle = fill;
            ctx.fill();
            ctx.strokeStyle =
              shadowFollowsPaintColor && assignedPaintHex
                ? assignedPaintHex
                : palette.border;
            ctx.lineWidth = Math.max(1, r(1.15));
            ctx.stroke();
            if (shadowFollowsPaintColor && assignedPaintHex) {
              ctx.fillStyle = assignedPaintHex;
              ctx.fillRect(x, y + h - r(2.5), w, r(2.5));
            }
            ctx.restore();
          } else {
            // Blueprint CAD Wireframe: 3.2u hard offset shadow + 1.6u crisp border
            const off = r(3.2);
            const effectiveShadowColor =
              shadowFollowsPaintColor && assignedPaintHex
                ? assignedPaintHex
                : palette.hardShadow;

            // 1. Offset hard shadow (matches .gk-panel-card / .bp-subcard-lg 3px wireframe depth)
            ctx.save();
            drawCardShape(ctx, x + off, y + off, w, h, radiusPx, cornerStyle);
            ctx.fillStyle = effectiveShadowColor;
            ctx.fill();
            if (shadowFollowsPaintColor && assignedPaintHex) {
              ctx.strokeStyle = palette.border;
              ctx.lineWidth = r(1.3);
              ctx.stroke();
            }
            ctx.restore();

            // 2. Main card surface & crisp blueprint wireframe border
            ctx.save();
            drawCardShape(ctx, x, y, w, h, radiusPx, cornerStyle);
            ctx.fillStyle = fill;
            ctx.fill();
            ctx.strokeStyle = palette.border;
            ctx.lineWidth = r(1.6);
            ctx.stroke();
            ctx.restore();
          }

          recordedCards.push({
            x,
            y,
            w,
            h,
            radius: radiusPx,
            accentHex: assignedPaintHex || palette.accent,
          });
        };

        /**
         * Post-clip crisp border overlay so inner fills/color strips never cover card edges
         */
        const strokeCardOverlay = (
          x: number,
          y: number,
          w: number,
          h: number,
          radiusPx: number,
          assignedPaintHex?: string
        ) => {
          ctx.save();
          drawCardShape(ctx, x, y, w, h, radiusPx, cornerStyle);
          if (isHolo) {
            ctx.strokeStyle = createHoloFoilGrad(x, y, x + w, y + h, assignedPaintHex);
            ctx.lineWidth = r(2.2);
            ctx.stroke();
          } else if (isGlisse) {
            ctx.strokeStyle =
              shadowFollowsPaintColor && assignedPaintHex
                ? hexWithAlpha(assignedPaintHex, isLight ? 0.34 : 0.48)
                : palette.border;
            ctx.lineWidth = Math.max(1, r(1.05));
            ctx.stroke();
            const inset = Math.max(1, r(1.1));
            drawCardShape(
              ctx,
              x + inset,
              y + inset,
              w - inset * 2,
              h - inset * 2,
              Math.max(0, radiusPx - inset),
              cornerStyle
            );
            const rimGrad = ctx.createLinearGradient(x, y, x, y + h * 0.5);
            rimGrad.addColorStop(
              0,
              isLight ? "rgba(255, 255, 255, 0.88)" : "rgba(255, 255, 255, 0.2)"
            );
            rimGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
            ctx.strokeStyle = rimGrad;
            ctx.lineWidth = Math.max(0.8, r(0.95));
            ctx.stroke();
          } else if (isGlass) {
            ctx.strokeStyle =
              shadowFollowsPaintColor && assignedPaintHex
                ? hexWithAlpha(assignedPaintHex, isLight ? 0.4 : 0.55)
                : palette.border;
            ctx.lineWidth = Math.max(1, r(1.15));
            ctx.stroke();
          } else if (isCraft) {
            ctx.strokeStyle = palette.border;
            ctx.lineWidth = Math.max(0.8, r(0.95));
            ctx.stroke();
          } else if (isAscii) {
            ctx.strokeStyle = palette.border;
            ctx.lineWidth = r(1.5);
            ctx.stroke();
          } else if (isCatalog) {
            ctx.strokeStyle =
              shadowFollowsPaintColor && assignedPaintHex
                ? assignedPaintHex
                : palette.border;
            ctx.lineWidth = Math.max(1, r(1.15));
            ctx.stroke();
          } else {
            ctx.strokeStyle = palette.border;
            ctx.lineWidth = r(1.6);
            ctx.stroke();
          }
          ctx.restore();
        };

        const drawChip = (
          x: number,
          y: number,
          text: string,
          h: number,
          bg: string,
          fg: string,
          font: string,
          maxW: number
        ) => {
          ctx.font = font;
          const padX = isGlisse || isGlass || isCraft ? r(16) : r(14);
          const t = fitText(text, maxW - padX);
          const w = Math.min(maxW, Math.ceil(ctx.measureText(t).width + padX));
          const isPillStyle = isGlisse || isGlass || isCraft;
          const chipCorner = isPillStyle
            ? Math.round(h / 2)
            : isAscii || isCatalog
            ? Math.min(r(cornerRadius * 0.25), r(3))
            : Math.min(r(cornerRadius * 0.45), Math.round(h / 2.4));
          const chipCornerStyle: PosterCornerStyle = isPillStyle ? "rounded" : cornerStyle;
          ctx.save();
          if (isCraft) {
            ctx.shadowColor = neuTokens.dark;
            ctx.shadowBlur = r(3.5);
            ctx.shadowOffsetX = r(1.5);
            ctx.shadowOffsetY = r(1.5);
          }
          drawCardShape(ctx, x, y, w, h, chipCorner, chipCornerStyle);
          ctx.fillStyle = bg;
          ctx.fill();
          ctx.shadowColor = "transparent";
          if (isHolo) {
            ctx.strokeStyle = createHoloFoilGrad(x, y, x + w, y + h);
            ctx.lineWidth = Math.max(1, r(1.25));
            ctx.stroke();
          } else if (isGlisse) {
            ctx.strokeStyle = isLight
              ? "rgba(15, 23, 42, 0.08)"
              : "rgba(255, 255, 255, 0.14)";
            ctx.lineWidth = Math.max(0.8, r(0.85));
            ctx.stroke();
          } else if (isCraft) {
            ctx.strokeStyle = isLight
              ? "rgba(255, 255, 255, 0.55)"
              : "rgba(255, 255, 255, 0.08)";
            ctx.lineWidth = Math.max(0.8, r(0.8));
            ctx.stroke();
          } else if (isCatalog) {
            ctx.strokeStyle = palette.borderSubtle;
            ctx.lineWidth = Math.max(0.9, r(0.95));
            ctx.stroke();
          } else {
            ctx.strokeStyle = palette.borderSubtle;
            ctx.lineWidth = Math.max(1, r(1));
            ctx.stroke();
          }
          ctx.restore();
          ctx.fillStyle = fg;
          ctx.textBaseline = "middle";
          ctx.fillText(t, x + padX / 2, y + h / 2 + r(0.5));
          ctx.textBaseline = "alphabetic";
          return w;
        };

        const drawSectionHeader = (
          x: number,
          y: number,
          index: number,
          title: string,
          subtitle: string,
          maxW: number
        ) => {
          const badgeH = L.headerH;
          ctx.font = `900 ${r(13)}px ${MONO}`;
          const idxNum = String(index).padStart(2, "0");
          const idxText = isHolo
            ? `✦ ${idxNum}`
            : isAscii
            ? `[${idxNum}]`
            : idxNum;
          const badgeW = Math.ceil(ctx.measureText(idxText).width + r(isGlisse || isGlass || isCraft ? 20 : 18));
          const badgeCorner =
            isGlisse || isGlass || isCraft
              ? Math.round(badgeH / 2)
              : isAscii || isCatalog
              ? Math.min(r(cornerRadius * 0.25), r(3))
              : Math.min(r(cornerRadius * 0.5), r(8));
          const badgeCornerStyle: PosterCornerStyle =
            isGlisse || isGlass || isCraft ? "rounded" : cornerStyle;

          let badgeTextColor = isGoldHolo ? "#0F172A" : "#FFFFFF";

          ctx.save();
          if (isHolo) {
            drawCardShape(ctx, x, y, badgeW, badgeH, badgeCorner, badgeCornerStyle);
            ctx.fillStyle = createHoloFoilGrad(x, y, x + badgeW, y + badgeH);
            ctx.fill();
            ctx.strokeStyle = isLight ? "#FFFFFF" : "rgba(255,255,255,0.45)";
            ctx.lineWidth = r(1.5);
            ctx.stroke();
          } else if (isGlisse) {
            // Clear Liquid Glass tinted crystal pill
            ctx.shadowColor = hexWithAlpha(palette.accent, isLight ? 0.16 : 0.35);
            ctx.shadowBlur = r(10);
            ctx.shadowOffsetY = r(2.5);
            drawCardShape(ctx, x, y, badgeW, badgeH, badgeCorner, "rounded");
            ctx.fillStyle = hexWithAlpha(palette.accent, isLight ? 0.13 : 0.26);
            ctx.fill();
            ctx.shadowColor = "transparent";
            ctx.strokeStyle = hexWithAlpha(palette.accent, isLight ? 0.32 : 0.48);
            ctx.lineWidth = Math.max(1, r(1.0));
            ctx.stroke();
            const inset = Math.max(1, r(1));
            drawCardShape(
              ctx,
              x + inset,
              y + inset,
              badgeW - inset * 2,
              badgeH - inset * 2,
              Math.max(0, badgeCorner - inset),
              "rounded"
            );
            ctx.strokeStyle = isLight
              ? "rgba(255,255,255,0.85)"
              : "rgba(255,255,255,0.2)";
            ctx.lineWidth = Math.max(0.8, r(0.85));
            ctx.stroke();
            badgeTextColor = palette.accent;
          } else if (isGlass) {
            ctx.shadowColor = hexWithAlpha(palette.accent, 0.28);
            ctx.shadowBlur = r(10);
            ctx.shadowOffsetY = r(3);
            drawCardShape(ctx, x, y, badgeW, badgeH, badgeCorner, "rounded");
            ctx.fillStyle = palette.accent;
            ctx.fill();
            ctx.shadowColor = "transparent";
            badgeTextColor = getContrastColor(palette.accent) === "#000000" ? "#0F172A" : "#FFFFFF";
          } else if (isCraft) {
            // Raised neumorphic clay pill
            ctx.shadowColor = neuTokens.dark;
            ctx.shadowBlur = r(6);
            ctx.shadowOffsetX = r(2.5);
            ctx.shadowOffsetY = r(2.5);
            drawCardShape(ctx, x, y, badgeW, badgeH, badgeCorner, "rounded");
            ctx.fillStyle = neuTokens.base;
            ctx.fill();
            ctx.shadowColor = neuTokens.light;
            ctx.shadowOffsetX = -r(2.5);
            ctx.shadowOffsetY = -r(2.5);
            ctx.fill();
            ctx.shadowColor = "transparent";
            ctx.strokeStyle = palette.border;
            ctx.lineWidth = Math.max(0.8, r(0.85));
            ctx.stroke();
            badgeTextColor = palette.accent;
          } else if (isAscii) {
            drawCardShape(ctx, x, y, badgeW, badgeH, badgeCorner, cornerStyle);
            ctx.fillStyle = palette.accent;
            ctx.fill();
            ctx.strokeStyle = palette.border;
            ctx.lineWidth = r(1.3);
            ctx.stroke();
            badgeTextColor = getContrastColor(palette.accent) === "#000000" ? "#0F172A" : "#FFFFFF";
          } else if (isCatalog) {
            // Signature Fieldwork luminous acid specimen block
            drawCardShape(ctx, x, y, badgeW, badgeH, badgeCorner, cornerStyle);
            ctx.fillStyle = fwTokens.acid;
            ctx.fill();
            ctx.strokeStyle = fwTokens.ink;
            ctx.lineWidth = Math.max(1, r(1.1));
            ctx.stroke();
            badgeTextColor = fwTokens.stageInk;
          } else {
            drawCardShape(
              ctx,
              x + r(2),
              y + r(2),
              badgeW,
              badgeH,
              badgeCorner,
              cornerStyle
            );
            ctx.fillStyle = palette.hardShadow;
            ctx.fill();
            drawCardShape(ctx, x, y, badgeW, badgeH, badgeCorner, cornerStyle);
            ctx.fillStyle = palette.accent;
            ctx.fill();
            ctx.strokeStyle = palette.border;
            ctx.lineWidth = r(1.5);
            ctx.stroke();
          }
          ctx.restore();

          ctx.fillStyle = badgeTextColor;
          ctx.textBaseline = "middle";
          ctx.textAlign = "center";
          ctx.fillText(idxText, x + badgeW / 2, y + badgeH / 2 + r(1));
          ctx.textAlign = "left";

          const displayTitle = isAscii ? `[ ${title} ]` : title;
          ctx.fillStyle = palette.textPrimary;
          ctx.font = `900 ${r(isAscii ? 18 : 20)}px ${SANS}`;
          const titleX = x + badgeW + r(12);
          ctx.fillText(displayTitle, titleX, y + badgeH / 2 + r(1));
          const titleW = ctx.measureText(displayTitle).width;

          ctx.fillStyle = palette.textMuted;
          ctx.font = `700 ${r(12)}px ${MONO}`;
          const subX = titleX + titleW + r(14);
          const fittedSub = fitText(subtitle, x + maxW - subX);
          ctx.fillText(fittedSub, subX, y + badgeH / 2 + r(1));

          const lineStartX = subX + ctx.measureText(fittedSub).width + r(14);
          if (lineStartX < x + maxW - r(18)) {
            ctx.save();
            if (isHolo) {
              ctx.strokeStyle = createHoloFoilGrad(
                lineStartX,
                y + badgeH / 2,
                x + maxW,
                y + badgeH / 2
              );
              ctx.lineWidth = r(1.5);
              ctx.globalAlpha = 0.55;
            } else if (isGlisse || isGlass || isCatalog) {
              ctx.strokeStyle = palette.borderSubtle;
              ctx.lineWidth = Math.max(0.85, r(0.95));
            } else if (isCraft) {
              // Dual embossed groove divider
              ctx.strokeStyle = neuTokens.dark;
              ctx.lineWidth = Math.max(0.9, r(1));
              ctx.beginPath();
              ctx.moveTo(lineStartX, y + badgeH / 2 - r(0.5));
              ctx.lineTo(x + maxW, y + badgeH / 2 - r(0.5));
              ctx.stroke();
              ctx.strokeStyle = neuTokens.light;
              ctx.beginPath();
              ctx.moveTo(lineStartX, y + badgeH / 2 + r(0.6));
              ctx.lineTo(x + maxW, y + badgeH / 2 + r(0.6));
              ctx.stroke();
              ctx.restore();
              ctx.textBaseline = "alphabetic";
              return;
            } else {
              ctx.strokeStyle = palette.borderSubtle;
              ctx.lineWidth = Math.max(1, r(1.1));
              ctx.setLineDash([r(4), r(3)]);
            }
            ctx.beginPath();
            ctx.moveTo(lineStartX, y + badgeH / 2);
            ctx.lineTo(x + maxW, y + badgeH / 2);
            ctx.stroke();
            ctx.restore();
          }
          ctx.textBaseline = "alphabetic";
        };

        // A. Artwork region
        if (isSide) {
          ctx.fillStyle = palette.artBg;
          ctx.fillRect(artX, 0, L.artW, L.totalH);
        }
        if (upperCanvas) {
          ctx.drawImage(upperCanvas, artX, artY, L.artW, L.artH);
        } else {
          ctx.fillStyle = palette.artBg;
          ctx.fillRect(artX, artY, L.artW, L.artH);
        }

        const effectiveCornerPx = r(cornerRadius);

        if (hasSpec) {
          // B. Spec sheet background with blueprint engineering grid or Holo Collector Foil backdrop
          if (isHolo) {
            const bgGrad = ctx.createLinearGradient(
              specX,
              specY,
              specX + L.specPanelW,
              specY + specH
            );
            if (isLight) {
              bgGrad.addColorStop(0, "#EEF2F9");
              bgGrad.addColorStop(0.5, "#F8FAFC");
              bgGrad.addColorStop(1, "#EDE9FE");
            } else {
              bgGrad.addColorStop(0, "#050811");
              bgGrad.addColorStop(0.5, "#0B1120");
              bgGrad.addColorStop(1, "#13112C");
            }
            ctx.fillStyle = bgGrad;
            ctx.fillRect(specX, specY, L.specPanelW, specH);

            // Subtle 45° diamond holographic micro-lattice
            const step = r(32);
            ctx.save();
            ctx.beginPath();
            ctx.rect(specX, specY, L.specPanelW, specH);
            ctx.clip();
            ctx.strokeStyle = palette.gridLine;
            ctx.lineWidth = Math.max(1, r(1));
            for (
              let d = -specH;
              d <= L.specPanelW + specH;
              d += step
            ) {
              ctx.beginPath();
              ctx.moveTo(specX + d, specY);
              ctx.lineTo(specX + d - specH, specY + specH);
              ctx.stroke();
              ctx.beginPath();
              ctx.moveTo(specX + d, specY);
              ctx.lineTo(specX + d + specH, specY + specH);
              ctx.stroke();
            }
            ctx.restore();
          } else if (isGlisse) {
            // Pure studio canvas + 20px precision micro-dot matrix (matches live Glisse theme)
            ctx.fillStyle = palette.sheetBg;
            ctx.fillRect(specX, specY, L.specPanelW, specH);
            const dotStep = r(20);
            const dotR = Math.max(0.85, r(1.05));
            ctx.save();
            ctx.beginPath();
            ctx.rect(specX, specY, L.specPanelW, specH);
            ctx.clip();
            ctx.fillStyle = palette.gridLine;
            for (let gx = specX + dotStep * 0.5; gx < specX + L.specPanelW; gx += dotStep) {
              for (let gy = specY + dotStep * 0.5; gy < specY + specH; gy += dotStep) {
                ctx.beginPath();
                ctx.arc(gx, gy, dotR, 0, Math.PI * 2);
                ctx.fill();
              }
            }
            // Subtle top separator between artwork and spec sheet
            ctx.fillStyle = palette.borderSubtle;
            ctx.fillRect(specX, specY, L.specPanelW, Math.max(1, r(1)));
            ctx.restore();
          } else if (isGlass) {
            // Soft frosted canvas with gentle ambient accent wash
            ctx.save();
            ctx.beginPath();
            ctx.rect(specX, specY, L.specPanelW, specH);
            ctx.clip();
            ctx.fillStyle = palette.sheetBg;
            ctx.fillRect(specX, specY, L.specPanelW, specH);
            const orb1 = ctx.createRadialGradient(
              specX + L.specPanelW * 0.14,
              specY + specH * 0.12,
              0,
              specX + L.specPanelW * 0.14,
              specY + specH * 0.12,
              Math.max(L.specPanelW, specH) * 0.58
            );
            orb1.addColorStop(0, hexWithAlpha(palette.accent, isLight ? 0.075 : 0.16));
            orb1.addColorStop(1, "rgba(0,0,0,0)");
            ctx.fillStyle = orb1;
            ctx.fillRect(specX, specY, L.specPanelW, specH);
            const orb2 = ctx.createRadialGradient(
              specX + L.specPanelW * 0.88,
              specY + specH * 0.88,
              0,
              specX + L.specPanelW * 0.88,
              specY + specH * 0.88,
              Math.max(L.specPanelW, specH) * 0.52
            );
            orb2.addColorStop(0, hexWithAlpha(palette.accent, isLight ? 0.055 : 0.12));
            orb2.addColorStop(1, "rgba(0,0,0,0)");
            ctx.fillStyle = orb2;
            ctx.fillRect(specX, specY, L.specPanelW, specH);
            ctx.restore();
          } else if (isCraft) {
            // Pure monochrome clay backdrop so 145deg dual neumorphic shadows pop cleanly
            ctx.fillStyle = palette.sheetBg;
            ctx.fillRect(specX, specY, L.specPanelW, specH);
          } else if (isAscii) {
            // Terminal TUI surface with sparse pixel dot matrix & crisp top border rule
            ctx.fillStyle = palette.sheetBg;
            ctx.fillRect(specX, specY, L.specPanelW, specH);
            const step = r(26);
            ctx.save();
            ctx.beginPath();
            ctx.rect(specX, specY, L.specPanelW, specH);
            ctx.clip();
            ctx.fillStyle = palette.gridLine;
            const dotS = Math.max(1.2, r(1.6));
            for (let gx = specX + step * 0.5; gx < specX + L.specPanelW; gx += step) {
              for (let gy = specY + step * 0.5; gy < specY + specH; gy += step) {
                ctx.fillRect(gx - dotS / 2, gy - dotS / 2, dotS, dotS);
              }
            }
            ctx.fillStyle = palette.border;
            ctx.fillRect(specX, specY, L.specPanelW, Math.max(1.2, r(1.5)));
            ctx.restore();
          } else if (isCatalog) {
            // Fieldwork editorial specimen paper: clean solid surface + crisp 1px registration hairline
            ctx.fillStyle = palette.sheetBg;
            ctx.fillRect(specX, specY, L.specPanelW, specH);
            ctx.fillStyle = palette.border;
            ctx.fillRect(specX, specY, L.specPanelW, Math.max(1, r(1.1)));
          } else {
            ctx.fillStyle = palette.sheetBg;
            ctx.fillRect(specX, specY, L.specPanelW, specH);
            const step = r(24);
            ctx.save();
            ctx.strokeStyle = palette.gridLine;
            ctx.lineWidth = Math.max(1, r(1));
            for (let gx = specX; gx <= specX + L.specPanelW; gx += step) {
              ctx.beginPath();
              ctx.moveTo(gx, specY);
              ctx.lineTo(gx, specY + specH);
              ctx.stroke();
            }
            for (let gy = specY; gy <= specY + specH; gy += step) {
              ctx.beginPath();
              ctx.moveTo(specX, gy);
              ctx.lineTo(specX + L.specPanelW, gy);
              ctx.stroke();
            }
            // Subtle engineering crosshair intersection ticks every 96u
            ctx.strokeStyle = hexWithAlpha(palette.accent, isLight ? 0.16 : 0.22);
            const tick = r(3);
            for (let gx = specX + step * 2; gx < specX + L.specPanelW; gx += step * 4) {
              for (let gy = specY + step * 2; gy < specY + specH; gy += step * 4) {
                ctx.beginPath();
                ctx.moveTo(gx - tick, gy);
                ctx.lineTo(gx + tick, gy);
                ctx.moveTo(gx, gy - tick);
                ctx.lineTo(gx, gy + tick);
                ctx.stroke();
              }
            }
            ctx.restore();
          }

          const cx = specX + L.padX;
          let curY = specY + L.padTop;
          if (isSide && specH > L.specH) {
            curY += Math.round((specH - L.specH) / 2);
          }
          let sectionIdx = 0;

          // C. 使用的油漆 (tonal swatch + multi-paint mixed formula grid)
          if (hasPaints) {
            sectionIdx += 1;
            const mixedPaintCount = paintInfos.filter((p) => p.additives.length > 0).length;
            drawSectionHeader(
              cx,
              curY,
              sectionIdx,
              "使用的油漆",
              isHolo
                ? `HOLO SWATCHES · ${part.nodes.length} 款收藏级色卡${
                    mixedPaintCount > 0 ? ` · ${mixedPaintCount} 项含混色配方` : ""
                  }`
                : `PAINTS · ${part.nodes.length} 款${
                    mixedPaintCount > 0 ? ` · ${mixedPaintCount} 项复合调配` : ""
                  }`,
              L.contentW
            );
            const gridY = curY + L.headerH + L.headerGap;
            paintInfos.forEach((info, idx) => {
              const col = idx % L.paintCols;
              const row = Math.floor(idx / L.paintCols);
              const x = cx + col * (L.paintCardW + L.paintGap);
              const y = gridY + row * (L.paintCardH + L.paintGap);
              const w = L.paintCardW;
              const h = L.paintCardH;
              drawCard(x, y, w, h, effectiveCornerPx, info.hex);

              ctx.save();
              drawCardShape(ctx, x, y, w, h, effectiveCornerPx, cornerStyle);
              ctx.clip();

              // Color block (optional bottle thumbnail on the left)
              const thumbW = info.thumb ? L.paintColorH : 0;
              if (info.thumb) {
                ctx.fillStyle = "#FFFFFF";
                ctx.fillRect(x, y, thumbW, L.paintColorH);
                const iw = info.thumb.naturalWidth || info.thumb.width;
                const ih = info.thumb.naturalHeight || info.thumb.height;
                const s = Math.min(
                  (thumbW - r(10)) / iw,
                  (L.paintColorH - r(10)) / ih
                );
                ctx.drawImage(
                  info.thumb,
                  x + (thumbW - iw * s) / 2,
                  y + (L.paintColorH - ih * s) / 2,
                  iw * s,
                  ih * s
                );
                ctx.fillStyle = isHolo
                  ? createHoloFoilGrad(x + thumbW, y, x + thumbW, y + L.paintColorH, info.hex)
                  : isGlisse || isGlass || isCraft
                  ? palette.borderSubtle
                  : palette.border;
                ctx.fillRect(
                  x + thumbW - r(isGlisse || isGlass || isCraft ? 1 : 1.5),
                  y,
                  Math.max(1, r(isGlisse || isGlass || isCraft ? 1 : 1.5)),
                  L.paintColorH
                );
              }
              const blockX = x + thumbW;
              const blockW = w - thumbW;
              const stripH = r(22);
              const mainH = L.paintColorH - stripH;
              ctx.fillStyle = info.hex;
              ctx.fillRect(blockX, y, blockW, mainH);

              if (isHolo || enableEffectAnimation) {
                const sheen = ctx.createLinearGradient(
                  blockX,
                  y,
                  blockX + blockW,
                  y + mainH
                );
                sheen.addColorStop(0, "rgba(255,255,255,0)");
                sheen.addColorStop(0.38, "rgba(255,255,255,0.06)");
                sheen.addColorStop(0.48, "rgba(255,255,255,0.34)");
                sheen.addColorStop(0.58, "rgba(103,232,249,0.16)");
                sheen.addColorStop(1, "rgba(255,255,255,0)");
                ctx.fillStyle = sheen;
                ctx.fillRect(blockX, y, blockW, mainH);
              } else {
                const sheen = ctx.createLinearGradient(0, y, 0, y + mainH);
                sheen.addColorStop(0, "rgba(255,255,255,0.18)");
                sheen.addColorStop(1, "rgba(255,255,255,0)");
                ctx.fillStyle = sheen;
                ctx.fillRect(blockX, y, blockW, mainH);
              }

              // Tonal strip: 暗部 · 主色 · 高光
              const segs = [
                { hex: info.shadow, label: "暗部" },
                { hex: info.hex, label: "主色" },
                { hex: info.highlight, label: "高光" },
              ];
              const segW = blockW / 3;
              segs.forEach((sg, si) => {
                const sx = blockX + si * segW;
                ctx.fillStyle = sg.hex;
                ctx.fillRect(sx, y + mainH, Math.ceil(segW), stripH);
                ctx.fillStyle =
                  getContrastColor(sg.hex) === "#000000"
                    ? "rgba(15,23,42,0.78)"
                    : "rgba(255,255,255,0.92)";
                ctx.font = `800 ${r(10)}px ${SANS}`;
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.fillText(
                  sg.label,
                  sx + segW / 2,
                  y + mainH + stripH / 2 + r(0.5)
                );
                ctx.textAlign = "left";
                ctx.textBaseline = "alphabetic";
              });

              // Index badge
              const lightSwatch = getContrastColor(info.hex) === "#000000";
              ctx.font = `900 ${r(10.5)}px ${MONO}`;
              const idxText = isHolo
                ? `✦ #${String(idx + 1).padStart(2, "0")}`
                : `#${idx + 1}`;
              const idxW = Math.ceil(ctx.measureText(idxText).width + r(11));
              ctx.fillStyle = lightSwatch
                ? "rgba(15,23,42,0.2)"
                : "rgba(2,6,23,0.44)";
              const idxPillRadius =
                isGlisse || isGlass || isCraft
                  ? r(9)
                  : isAscii || isCatalog
                  ? Math.min(r(2), effectiveCornerPx * 0.25)
                  : Math.min(r(4), effectiveCornerPx * 0.35);
              drawCardShape(
                ctx,
                blockX + r(7),
                y + r(6),
                idxW,
                r(18),
                idxPillRadius,
                isGlisse || isGlass || isCraft ? "rounded" : cornerStyle
              );
              ctx.fill();
              if (isHolo) {
                ctx.strokeStyle = "rgba(255,255,255,0.6)";
                ctx.lineWidth = Math.max(1, r(1));
                ctx.stroke();
              }
              ctx.fillStyle = lightSwatch ? "#0F172A" : "#FFFFFF";
              ctx.textBaseline = "middle";
              ctx.fillText(idxText, blockX + r(12.5), y + r(15.5));
              // HEX on the color block
              ctx.font = `800 ${r(10.5)}px ${MONO}`;
              ctx.textAlign = "right";
              ctx.fillText(
                info.hex,
                blockX + blockW - r(8),
                y + mainH - r(9)
              );
              ctx.textAlign = "left";
              ctx.textBaseline = "alphabetic";

              // Divider between color block & text
              ctx.fillStyle = isHolo
                ? createHoloFoilGrad(x, y + L.paintColorH, x + w, y + L.paintColorH, info.hex)
                : isGlisse || isGlass || isCraft
                ? palette.borderSubtle
                : palette.border;
              ctx.fillRect(
                x,
                y + L.paintColorH,
                w,
                Math.max(1, r(isHolo ? 2 : isGlisse || isGlass || isCraft ? 1 : 1.5))
              );

              // Text area
              const tx = x + r(12);
              const tMaxW = w - r(24);
              const line1 = `${info.brandLabel} ${info.code}`.trim();
              const l1Px = fitFontSize(line1, "900", MONO, r(15.5), r(11.5), tMaxW);
              ctx.fillStyle = palette.textPrimary;
              ctx.font = `900 ${l1Px}px ${MONO}`;
              ctx.fillText(
                fitText(line1, tMaxW),
                tx,
                y + L.paintColorH + r(23)
              );

              ctx.fillStyle = palette.textSecondary;
              ctx.font = `700 ${r(12.5)}px ${SANS}`;
              ctx.fillText(
                fitText(info.name, tMaxW),
                tx,
                y + L.paintColorH + r(43)
              );

              const hasMixFormula = info.additives.length > 0;
              const badgeText = hasMixFormula
                ? `${isHolo ? "✦ " : ""}多漆混合 · ${1 + info.additives.length} 漆`
                : info.isCustom
                ? isHolo
                  ? "✦ 自定义调色"
                  : "自定义调色"
                : info.isFineTuned
                ? `${isHolo ? "✦ " : ""}微调 ${info.recipeText || "需加白/黑"}`
                : isHolo
                ? "✦ 原漆直喷"
                : "原漆直喷";
              drawChip(
                tx,
                y + L.paintColorH + r(52),
                badgeText,
                r(20),
                hasMixFormula
                  ? palette.accentSoft
                  : info.isFineTuned || info.isCustom
                  ? palette.tintBg
                  : palette.directBg,
                hasMixFormula
                  ? isCatalog
                    ? fwTokens.stageInk
                    : palette.accent
                  : info.isFineTuned || info.isCustom
                  ? palette.tintText
                  : palette.directText,
                `800 ${r(10.5)}px ${SANS}`,
                tMaxW
              );

              // Multi-paint mixed formula strip inside card (if any node in project has additives)
              if (L.paintFormulaH > 0) {
                const fTopY = y + L.paintColorH + r(80);
                ctx.save();
                ctx.fillStyle = isLight ? "rgba(15, 23, 42, 0.025)" : "rgba(255, 255, 255, 0.025)";
                ctx.fillRect(x, fTopY, w, h - (fTopY - y));
                ctx.strokeStyle = palette.borderSubtle;
                ctx.lineWidth = Math.max(0.9, r(1));
                if (isBlueprint || isAscii) {
                  ctx.setLineDash([r(3.5), r(3)]);
                }
                ctx.beginPath();
                ctx.moveTo(tx, fTopY);
                ctx.lineTo(x + w - r(12), fTopY);
                ctx.stroke();
                ctx.restore();

                if (hasMixFormula) {
                  const visibleItems =
                    info.additives.length > 4 ? info.additives.slice(0, 3) : info.additives.slice(0, 4);
                  const extraCount = info.additives.length > 4 ? info.additives.length - 3 : 0;
                  const fGapX = r(6);
                  const cellW = Math.floor((tMaxW - fGapX) / 2);
                  const cellH = r(18);
                  const drawFormulaPill = (
                    px: number,
                    py: number,
                    pw: number,
                    dotHex: string,
                    role: SwatchFormulaAdditive["role"] | "more",
                    label: string,
                    amount?: string
                  ) => {
                    ctx.save();
                    const pillR =
                      isGlisse || isGlass || isCraft
                        ? Math.round(cellH / 2)
                        : isAscii || isCatalog
                        ? Math.min(r(2), effectiveCornerPx * 0.25)
                        : Math.min(r(4), effectiveCornerPx * 0.35);
                    drawCardShape(
                      ctx,
                      px,
                      py,
                      pw,
                      cellH,
                      pillR,
                      isGlisse || isGlass || isCraft ? "rounded" : cornerStyle
                    );
                    ctx.fillStyle = palette.cardBgAlt;
                    ctx.fill();
                    ctx.strokeStyle = palette.borderSubtle;
                    ctx.lineWidth = Math.max(1, r(0.9));
                    ctx.stroke();

                    let textStartX = px + r(5);
                    if (role !== "more") {
                      const ds = r(8);
                      const dx = px + r(4.5);
                      const dy = py + (cellH - ds) / 2;
                      drawCardShape(ctx, dx, dy, ds, ds, r(2), cornerStyle);
                      if (role === "metallic") {
                        const mg = ctx.createLinearGradient(dx, dy, dx + ds, dy + ds);
                        mg.addColorStop(0, dotHex || "#94A3B8");
                        mg.addColorStop(0.5, "#FFFFFF");
                        mg.addColorStop(1, dotHex || "#64748B");
                        ctx.fillStyle = mg;
                      } else {
                        ctx.fillStyle = dotHex || "#64748B";
                      }
                      ctx.fill();
                      ctx.strokeStyle = "rgba(15,23,42,0.35)";
                      ctx.lineWidth = Math.max(0.8, r(0.8));
                      ctx.stroke();
                      textStartX = dx + ds + r(4);
                    }

                    let rightEdge = px + pw - r(4);
                    if (amount) {
                      ctx.font = `800 ${r(8.5)}px ${MONO}`;
                      const amtText = fitText(amount, Math.floor(pw * 0.4));
                      const aw = ctx.measureText(amtText).width;
                      ctx.fillStyle = palette.accent;
                      ctx.textAlign = "right";
                      ctx.textBaseline = "middle";
                      ctx.fillText(amtText, rightEdge, py + cellH / 2 + r(0.5));
                      ctx.textAlign = "left";
                      rightEdge -= aw + r(4);
                    }
                    ctx.font = `700 ${r(9.5)}px ${SANS}`;
                    ctx.fillStyle = palette.textPrimary;
                    ctx.textBaseline = "middle";
                    ctx.fillText(
                      fitText(label, Math.max(r(12), rightEdge - textStartX)),
                      textStartX,
                      py + cellH / 2 + r(0.5)
                    );
                    ctx.textBaseline = "alphabetic";
                    ctx.restore();
                  };

                  visibleItems.forEach((addItem, aIdx) => {
                    const fCol = aIdx % 2;
                    const fRow = Math.floor(aIdx / 2);
                    const fx = tx + fCol * (cellW + fGapX);
                    const fy = fTopY + r(6) + fRow * r(22);
                    drawFormulaPill(
                      fx,
                      fy,
                      cellW,
                      addItem.hex,
                      addItem.role,
                      addItem.shortLabel || addItem.label,
                      addItem.amount
                    );
                  });
                  if (extraCount > 0) {
                    const fx = tx + (3 % 2) * (cellW + fGapX);
                    const fy = fTopY + r(6) + Math.floor(3 / 2) * r(22);
                    drawFormulaPill(
                      fx,
                      fy,
                      cellW,
                      palette.accent,
                      "more",
                      `+另 ${extraCount} 种添加`,
                      undefined
                    );
                  }
                } else {
                  ctx.fillStyle = palette.textMuted;
                  ctx.font = `600 ${r(10)}px ${SANS}`;
                  ctx.textBaseline = "middle";
                  ctx.fillText("单瓶直用 · 未叠加辅色", tx, fTopY + r(16));
                  ctx.textBaseline = "alphabetic";
                }
              }

              ctx.restore();

              // Re-stroke full unclipped card border on top of clipped content so corners stay razor sharp
              strokeCardOverlay(x, y, w, h, effectiveCornerPx, info.hex);
            });
            curY = gridY + L.paintsGridH + L.sectionGap;
          }

          // D. 涂装工序 (compact blueprint-aligned workflow pipeline cards)
          if (hasSteps) {
            sectionIdx += 1;
            drawSectionHeader(
              cx,
              curY,
              sectionIdx,
              "涂装工序",
              isHolo
                ? `HOLO WORKFLOW · ${part.steps.length} STEPS · 全息收藏工序流`
                : `WORKFLOW · ${part.steps.length} 步流程 · 按引导线推进`,
              L.contentW
            );
            const gridY = curY + L.headerH + L.headerGap;
            const findStepNode = (actionText: string, paintID?: string) =>
              part.nodes.find((n) => {
                if (!n.paintCode && !n.paintName) return false;
                if (
                  paintID &&
                  n.paintCode &&
                  paintID.toUpperCase().includes(n.paintCode.toUpperCase())
                )
                  return true;
                if (n.paintCode && actionText.includes(n.paintCode)) return true;
                const nm = cleanPaintCardName(n.paintName || "");
                return nm.length >= 2 && actionText.includes(nm);
              });

            part.steps.forEach((step, idx) => {
              const col = idx % L.stepCols;
              const row = Math.floor(idx / L.stepCols);
              const x = cx + col * (L.stepCardW + L.stepArrowGap);
              const y = gridY + row * (L.stepCardH + L.stepRowGap);
              const w = L.stepCardW;
              const h = L.stepCardH;
              const meta = inferStepCategoryMeta(step.actionText || "", palette.accent);
              const { ratio, pressure, nozzle, technique } = parseStepParams(
                step.ratioAndPressure,
                step.nozzle
              );
              const linked = findStepNode(step.actionText || "", step.paintID);
              const stepShadowHex = linked?.hex || meta.color;

              drawCard(x, y, w, h, effectiveCornerPx, stepShadowHex);
              ctx.save();
              drawCardShape(ctx, x, y, w, h, effectiveCornerPx, cornerStyle);
              ctx.clip();

              // Step Header Strip adapted to active UI style
              const stripH = r(24);
              if (isHolo) {
                const hdrGrad = ctx.createLinearGradient(x, y, x + w, y + stripH);
                hdrGrad.addColorStop(0, hexWithAlpha(meta.color, isLight ? 0.16 : 0.34));
                hdrGrad.addColorStop(1, hexWithAlpha(meta.color, isLight ? 0.05 : 0.14));
                ctx.fillStyle = hdrGrad;
                ctx.fillRect(x, y, w, stripH);
              } else if (isGlisse) {
                const hdrGrad = ctx.createLinearGradient(x, y, x + w, y + stripH);
                hdrGrad.addColorStop(0, hexWithAlpha(meta.color, isLight ? 0.08 : 0.2));
                hdrGrad.addColorStop(1, hexWithAlpha(meta.color, isLight ? 0.025 : 0.08));
                ctx.fillStyle = hdrGrad;
                ctx.fillRect(x, y, w, stripH);
              } else if (isGlass) {
                ctx.fillStyle = hexWithAlpha(meta.color, isLight ? 0.08 : 0.18);
                ctx.fillRect(x, y, w, stripH);
              } else if (isCraft) {
                ctx.fillStyle = hexWithAlpha(meta.color, isLight ? 0.07 : 0.14);
                ctx.fillRect(x, y, w, stripH);
              } else if (isAscii) {
                ctx.fillStyle = asciiTokens.headerTint;
                ctx.fillRect(x, y, w, stripH);
              } else if (isCatalog) {
                ctx.fillStyle = fwTokens.subsurface;
                ctx.fillRect(x, y, w, stripH);
              } else {
                ctx.fillStyle = hexWithAlpha(meta.color, isLight ? 0.1 : 0.2);
                ctx.fillRect(x, y, w, stripH);
              }

              // Header separator adapted per UI style
              ctx.save();
              if (isCraft) {
                ctx.strokeStyle = neuTokens.dark;
                ctx.lineWidth = Math.max(0.85, r(0.95));
                ctx.beginPath();
                ctx.moveTo(x + r(10), y + stripH - r(0.5));
                ctx.lineTo(x + w - r(10), y + stripH - r(0.5));
                ctx.stroke();
                ctx.strokeStyle = neuTokens.light;
                ctx.beginPath();
                ctx.moveTo(x + r(10), y + stripH + r(0.5));
                ctx.lineTo(x + w - r(10), y + stripH + r(0.5));
                ctx.stroke();
              } else {
                ctx.strokeStyle = isHolo
                  ? hexWithAlpha(meta.color, 0.45)
                  : isAscii
                  ? palette.border
                  : palette.borderSubtle;
                ctx.lineWidth = Math.max(0.85, r(isAscii ? 1.15 : 0.95));
                if (isBlueprint || isHolo) {
                  ctx.setLineDash([r(3.5), r(2.5)]);
                }
                const sepPad = isAscii || isCatalog ? 0 : r(10);
                ctx.beginPath();
                ctx.moveTo(x + sepPad, y + stripH);
                ctx.lineTo(x + w - sepPad, y + stripH);
                ctx.stroke();
              }
              ctx.restore();

              // Crisp inline category accent indicator
              const accentBarW = isGlisse || isGlass || isCraft ? r(6) : r(3);
              const accentBarH = isGlisse || isGlass || isCraft ? r(6) : r(10);
              ctx.save();
              ctx.fillStyle = isHolo
                ? createHoloFoilGrad(
                    x + r(9),
                    y + (stripH - accentBarH) / 2,
                    x + r(9) + accentBarW,
                    y + (stripH + accentBarH) / 2,
                    meta.color
                  )
                : isCatalog
                ? fwTokens.ink
                : meta.color;
              if (isGlisse || isGlass || isCraft) {
                ctx.beginPath();
                ctx.arc(x + r(12), y + stripH / 2, accentBarW / 2, 0, Math.PI * 2);
                ctx.fill();
              } else {
                drawCardShape(
                  ctx,
                  x + r(9),
                  y + (stripH - accentBarH) / 2,
                  accentBarW,
                  accentBarH,
                  isAscii || isCatalog ? 0 : r(1.5),
                  cornerStyle
                );
                ctx.fill();
              }
              ctx.restore();

              ctx.textBaseline = "middle";
              const stepLabel = isAscii
                ? `> STEP ${String(idx + 1).padStart(2, "0")}`
                : `STEP ${String(idx + 1).padStart(2, "0")}`;
              ctx.font = `900 ${r(10.5)}px ${MONO}`;
              ctx.fillStyle = isCatalog ? fwTokens.ink : meta.color;
              ctx.fillText(
                stepLabel,
                x + (isGlisse || isGlass || isCraft ? r(19) : r(16)),
                y + stripH / 2 + r(0.5)
              );
              const stepLabelW = ctx.measureText(stepLabel).width;

              ctx.font = `800 ${r(9.5)}px ${SANS}`;
              ctx.fillStyle = palette.textSecondary;
              ctx.textAlign = "right";
              ctx.fillText(
                fitText(meta.label, Math.max(r(20), w - stepLabelW - r(32))),
                x + w - r(10),
                y + stripH / 2 + r(0.5)
              );
              ctx.textAlign = "left";
              ctx.textBaseline = "alphabetic";

              // Compact Title (1 line 13.5px or 2 tight lines 12px when needed)
              const bx = x + r(10);
              const bMaxW = w - r(20);
              const rawTitle = step.actionText || `工序 #${idx + 1}`;
              ctx.font = `900 ${r(13.5)}px ${SANS}`;
              const fitsOneLine = ctx.measureText(rawTitle).width <= bMaxW;
              ctx.fillStyle = palette.textPrimary;
              if (fitsOneLine) {
                ctx.fillText(rawTitle, bx, y + stripH + r(21));
              } else {
                ctx.font = `900 ${r(12)}px ${SANS}`;
                const titleLines = wrapText(rawTitle, bMaxW, 2);
                titleLines.forEach((ln, li) => {
                  ctx.fillText(ln, bx, y + stripH + r(17) + li * r(15));
                });
              }

              // Linked paint (or mixed paint multi-dot cluster) / technique row
              const paintRowY = y + stripH + (fitsOneLine ? r(33) : r(40));
              if (linked) {
                const dotS = r(10.5);
                const additivesCount = Array.isArray(linked.formulaAdditives)
                  ? linked.formulaAdditives.length
                  : 0;
                ctx.save();
                drawCardShape(
                  ctx,
                  bx,
                  paintRowY + r(2),
                  dotS,
                  dotS,
                  r(2.5),
                  cornerStyle
                );
                ctx.fillStyle = linked.hex;
                ctx.fill();
                ctx.strokeStyle =
                  isGlisse || isGlass || isCraft ? palette.borderSubtle : palette.border;
                ctx.lineWidth = Math.max(0.9, r(1));
                ctx.stroke();

                let labelOffsetX = dotS + r(6);
                if (additivesCount > 0 && linked.formulaAdditives) {
                  const subDotS = r(7.5);
                  linked.formulaAdditives.slice(0, 2).forEach((ad, adIdx) => {
                    const adX = bx + dotS - r(2) + adIdx * r(5.5);
                    const adY = paintRowY + r(5);
                    drawCardShape(ctx, adX, adY, subDotS, subDotS, r(2), cornerStyle);
                    ctx.fillStyle = ad.hex || "#94A3B8";
                    ctx.fill();
                    ctx.strokeStyle = palette.cardBg;
                    ctx.lineWidth = Math.max(1, r(1));
                    ctx.stroke();
                  });
                  labelOffsetX += Math.min(2, additivesCount) * r(5.5) + r(2);
                }
                ctx.restore();

                ctx.fillStyle = palette.textSecondary;
                ctx.font = `800 ${r(10.5)}px ${MONO}`;
                ctx.textBaseline = "middle";
                const linkedText = `${localizedBrand(linked.paintBrand, lang)} ${linked.paintCode}${
                  additivesCount > 0 ? ` +${additivesCount}混` : ""
                }`.trim();
                ctx.fillText(
                  fitText(linkedText, Math.max(r(20), bMaxW - labelOffsetX)),
                  bx + labelOffsetX,
                  paintRowY + r(7.5)
                );
                ctx.textBaseline = "alphabetic";
              } else if (technique) {
                ctx.fillStyle = palette.textMuted;
                ctx.font = `700 ${r(10.5)}px ${SANS}`;
                ctx.fillText(fitText(technique, bMaxW), bx, paintRowY + r(11));
              }

              // Bottom single-row compact parameter strip (`y + h - r(24)`)
              const chips = [
                nozzle ? nozzle : "",
                ratio ? `稀 ${ratio}` : "",
                pressure ? pressure : "",
              ].filter(Boolean);
              const chipH = r(18);
              const chipY = y + h - chipH - r(7);
              const chipFont = `700 ${r(9.5)}px ${MONO}`;
              ctx.font = chipFont;
              if (chips.length > 0) {
                let chipX = bx;
                const totalNeededW = chips.reduce(
                  (sum, ch, ci) =>
                    sum + Math.ceil(ctx.measureText(ch).width + r(12)) + (ci > 0 ? r(4) : 0),
                  0
                );
                if (totalNeededW <= bMaxW) {
                  for (const chip of chips) {
                    const used = drawChip(
                      chipX,
                      chipY,
                      chip,
                      chipH,
                      palette.chipBg,
                      palette.chipText,
                      chipFont,
                      bMaxW
                    );
                    chipX += used + r(4);
                  }
                } else {
                  // Combine neatly into one dense blueprint spec chip so nothing overflows
                  drawChip(
                    bx,
                    chipY,
                    chips.join(" · "),
                    chipH,
                    palette.chipBg,
                    palette.chipText,
                    chipFont,
                    bMaxW
                  );
                }
              } else {
                ctx.fillStyle = palette.textMuted;
                ctx.font = `700 ${r(10)}px ${SANS}`;
                ctx.textBaseline = "middle";
                ctx.fillText("常规施工", bx, chipY + chipH / 2);
                ctx.textBaseline = "alphabetic";
              }

              ctx.restore();

              // Re-stroke full unclipped card border on top of clipped content
              strokeCardOverlay(x, y, w, h, effectiveCornerPx, stepShadowHex);

              // Step Connectors adapted to active UI style
              if (idx < part.steps.length - 1) {
                const connColor =
                  isGlisse || isGlass || isCraft
                    ? hexWithAlpha(palette.connector, isLight ? 0.52 : 0.72)
                    : palette.connector;
                if (col < L.stepCols - 1) {
                  const ay = y + Math.round(h / 2);
                  const ax1 = x + w + r(4);
                  const ax2 = x + w + L.stepArrowGap - r(3);
                  // Origin node dot on exit edge
                  ctx.save();
                  ctx.fillStyle = connColor;
                  ctx.beginPath();
                  ctx.arc(ax1, ay, r(isGlisse || isGlass || isCraft ? 2.0 : 2.2), 0, Math.PI * 2);
                  ctx.fill();
                  ctx.restore();
                  drawArrowHead(
                    ctx,
                    ax1,
                    ay,
                    ax2,
                    ay,
                    connColor,
                    r(isGlisse || isGlass || isCraft ? 1.5 : 1.8),
                    r(isGlisse || isGlass || isCraft ? 5.8 : 6.5)
                  );
                } else {
                  const startX = x + Math.round(w / 2);
                  const midY = y + h + Math.round(L.stepRowGap / 2);
                  const targetX = cx + Math.round(L.stepCardW / 2);
                  const nextY = y + h + L.stepRowGap;
                  ctx.save();
                  ctx.strokeStyle = hexWithAlpha(palette.connector, isLight ? 0.45 : 0.62);
                  ctx.lineWidth = r(isGlisse || isGlass || isCraft ? 1.35 : 1.6);
                  if (isBlueprint || isAscii || isHolo) {
                    ctx.setLineDash([r(4.5), r(3.5)]);
                  }
                  ctx.beginPath();
                  ctx.moveTo(startX, y + h + r(4));
                  ctx.lineTo(startX, midY);
                  ctx.lineTo(targetX, midY);
                  ctx.stroke();
                  ctx.restore();
                  drawArrowHead(
                    ctx,
                    targetX,
                    midY,
                    targetX,
                    nextY - r(3),
                    connColor,
                    r(isGlisse || isGlass || isCraft ? 1.5 : 1.8),
                    r(isGlisse || isGlass || isCraft ? 5.8 : 6.5)
                  );
                }
              }
            });
            curY = gridY + L.stepsGridH + L.sectionGap;
          }

          // E. 二维码数字名片 (project identity + dual QR)
          if (hasQr) {
            const x = cx;
            const y = curY;
            const w = L.contentW;
            const h = L.qrCardH;
            const qrShadowHex = paintInfos[0]?.hex || palette.accent;
            drawCard(x, y, w, h, effectiveCornerPx, qrShadowHex);

            const qrSize = r(142);
            const captionH = r(22);
            const qrY = y + Math.round((h - qrSize - captionH - r(4)) / 2);
            const qrBoxCorner =
              isGlisse || isGlass || isCraft
                ? Math.min(effectiveCornerPx, r(14))
                : isAscii || isCatalog
                ? Math.min(effectiveCornerPx, r(2))
                : Math.min(effectiveCornerPx, r(10));
            const drawQrBox = (
              qx: number,
              img: HTMLImageElement | null,
              caption: string,
              accent: boolean
            ) => {
              recordedQrBoxes.push({ x: qx, y: qrY, w: qrSize, h: qrSize });
              ctx.save();
              if (isBlueprint || isAscii) {
                drawCardShape(
                  ctx,
                  qx + r(2.5),
                  qrY + r(2.5),
                  qrSize,
                  qrSize,
                  qrBoxCorner,
                  cornerStyle
                );
                ctx.fillStyle = accent ? palette.accent : palette.hardShadow;
                ctx.fill();
              } else if (isCraft) {
                ctx.shadowColor = neuTokens.dark;
                ctx.shadowBlur = r(8);
                ctx.shadowOffsetX = r(3.5);
                ctx.shadowOffsetY = r(3.5);
                drawCardShape(ctx, qx, qrY, qrSize, qrSize, qrBoxCorner, "rounded");
                ctx.fillStyle = "#FFFFFF";
                ctx.fill();
                ctx.shadowColor = neuTokens.light;
                ctx.shadowOffsetX = -r(3.5);
                ctx.shadowOffsetY = -r(3.5);
                ctx.fill();
                ctx.shadowColor = "transparent";
              } else if (isGlisse || isGlass) {
                ctx.shadowColor = accent
                  ? hexWithAlpha(palette.accent, isLight ? 0.16 : 0.34)
                  : isLight
                  ? "rgba(15, 23, 42, 0.08)"
                  : "rgba(0, 0, 0, 0.42)";
                ctx.shadowBlur = r(12);
                ctx.shadowOffsetY = r(3.5);
              }

              drawCardShape(
                ctx,
                qx,
                qrY,
                qrSize,
                qrSize,
                qrBoxCorner,
                isGlisse || isGlass || isCraft ? "rounded" : cornerStyle
              );
              ctx.fillStyle = "#FFFFFF";
              ctx.fill();
              ctx.shadowColor = "transparent";

              if (isHolo) {
                ctx.strokeStyle = createHoloFoilGrad(qx, qrY, qx + qrSize, qrY + qrSize);
                ctx.lineWidth = r(2.2);
                ctx.stroke();
              } else if (isGlisse || isGlass) {
                ctx.strokeStyle = accent
                  ? hexWithAlpha(palette.accent, isLight ? 0.36 : 0.55)
                  : palette.border;
                ctx.lineWidth = Math.max(1, r(1.05));
                ctx.stroke();
              } else if (isCraft) {
                ctx.strokeStyle = accent
                  ? hexWithAlpha(palette.accent, 0.4)
                  : isLight
                  ? "rgba(255,255,255,0.75)"
                  : "rgba(255,255,255,0.12)";
                ctx.lineWidth = Math.max(0.9, r(1));
                ctx.stroke();
              } else if (isCatalog) {
                ctx.strokeStyle = fwTokens.ink;
                ctx.lineWidth = Math.max(1, r(1.15));
                ctx.stroke();
                if (accent) {
                  ctx.fillStyle = fwTokens.acid;
                  ctx.fillRect(qx, qrY + qrSize - r(3), qrSize, r(3));
                }
              } else {
                ctx.strokeStyle = accent ? palette.accent : palette.border;
                ctx.lineWidth = r(1.6);
                ctx.stroke();
              }
              ctx.restore();
              if (img)
                ctx.drawImage(
                  img,
                  qx + r(6),
                  qrY + r(6),
                  qrSize - r(12),
                  qrSize - r(12)
                );
              ctx.fillStyle = accent ? palette.accent : palette.textSecondary;
              ctx.font = `800 ${r(11)}px ${SANS}`;
              ctx.textAlign = "center";
              ctx.fillText(
                fitText(caption, qrSize + r(16)),
                qx + qrSize / 2,
                qrY + qrSize + r(19)
              );
              ctx.textAlign = "left";
            };
            const restoreX = x + w - qrSize - r(22);
            drawQrBox(restoreX, projectQrImg, "工程码 · 导入还原", false);
            let leftLimit = restoreX;
            if (showPromoQr) {
              const promoX = restoreX - qrSize - r(20);
              drawQrBox(promoX, promoQrImg, "扫码打开 GKMixer", true);
              leftLimit = promoX;
            }

            // Left: identity block
            const lx = x + r(22);
            const lMaxW = leftLimit - lx - r(20);
            const logoS = r(50);
            if (logoImg) {
              ctx.save();
              drawCardShape(
                ctx,
                lx,
                y + r(22),
                logoS,
                logoS,
                Math.min(effectiveCornerPx, r(10)),
                cornerStyle
              );
              ctx.clip();
              ctx.drawImage(logoImg, lx, y + r(22), logoS, logoS);
              ctx.restore();
            }
            const nameX = lx + logoS + r(12);
            ctx.fillStyle = palette.accent;
            ctx.font = `900 ${r(11)}px ${MONO}`;
            ctx.fillText(
              fitText(
                isHolo
                  ? "✦ GKMIXER · 全息收藏级工程闪卡 · HOLO EDITION"
                  : isAscii
                  ? "[GKMIXER // 涂装工程数字名片]"
                  : "GKMIXER · 涂装工程数字名片",
                lMaxW - logoS - r(12)
              ),
              nameX,
              y + r(39)
            );
            ctx.fillStyle = palette.textPrimary;
            const titleText = project.title || "涂装方案";
            const titlePx = fitFontSize(
              titleText,
              "900",
              SANS,
              r(22),
              r(15),
              lMaxW - logoS - r(12)
            );
            ctx.font = `900 ${titlePx}px ${SANS}`;
            ctx.fillText(
              fitText(titleText, lMaxW - logoS - r(12)),
              nameX,
              y + r(67)
            );

            const chipY = y + r(88);
            const partW = drawChip(
              lx,
              chipY,
              `部位 · ${part.partName || "默认总成"}`,
              r(24),
              palette.accentSoft,
              isCatalog ? fwTokens.stageInk : palette.accent,
              `800 ${r(11.5)}px ${SANS}`,
              Math.max(r(80), lMaxW * 0.6)
            );
            drawChip(
              lx + partW + r(8),
              chipY,
              `${part.nodes.length} 色 · ${part.steps.length} 工序`,
              r(24),
              palette.chipBg,
              palette.chipText,
              `700 ${r(11.5)}px ${MONO}`,
              Math.max(r(60), lMaxW - partW - r(8))
            );

            ctx.fillStyle = palette.textSecondary;
            ctx.font = `700 ${r(12)}px ${SANS}`;
            const guide1 =
              "在 GKMixer 网页端 / iOS 端导入本图，即可 1:1 还原色卡与工序";
            const guide2 = showPromoQr
              ? "左侧二维码：手机相机扫码直接打开 GKMixer 在线工作台"
              : "图片已内嵌工程数据，转发后依然可识别";
            wrapText(guide1, lMaxW, 2).forEach((ln, i) =>
              ctx.fillText(ln, lx, y + r(138) + i * r(18))
            );
            ctx.fillStyle = palette.textMuted;
            ctx.font = `600 ${r(11)}px ${SANS}`;
            ctx.fillText(fitText(guide2, lMaxW), lx, y + r(182));
          }
        }

        // In Holo mode, draw a collector-grade prismatic outer border around the entire card
        if (isHolo) {
          ctx.save();
          const borderW = r(6);
          ctx.strokeStyle = createHoloFoilGrad(0, 0, L.totalW, L.totalH);
          ctx.lineWidth = borderW;
          ctx.strokeRect(
            borderW / 2,
            borderW / 2,
            L.totalW - borderW,
            L.totalH - borderW
          );
          ctx.restore();
        }

        latestBaseCanvasRef.current = canvas;
        latestCardRectsRef.current = recordedCards;
        latestQrBoxesRef.current = recordedQrBoxes;

        const rawDataUrl = canvas.toDataURL("image/png");
        const withEmbeddedChunk = await embedPayloadInPngDataUrl(
          rawDataUrl,
          payloadStr
        );
        if (!cancelled) {
          setWasAreaClamped(clamped);
          setPosterDimensions({ w: L.totalW, h: L.totalH });
          setPosterArtCropRect(cropRect);
          setPosterDataUrl(withEmbeddedChunk);
        }
      } catch (err) {
        console.error("Failed to generate share poster:", err);
      } finally {
        if (!cancelled) setIsGenerating(false);
      }
    };

    buildPoster();
    return () => {
      cancelled = true;
    };
  }, [
    isOpen,
    project,
    part,
    catalogPaints,
    swatchSettings,
    lang,
    posterTheme,
    posterUiStyle,
    stylePreset,
    holoPreset,
    posterLayout,
    qualityMode,
    cornerStyle,
    cornerRadius,
    shadowFollowsPaintColor,
    enableEffectAnimation,
    showPaintsSection,
    showPaintThumbs,
    showStepsFlowchart,
    showQrCard,
    showPromoQr,
    renderRetryCount,
    webThemeEpoch,
  ]);

  if (!isOpen) return null;

  const banana3UnitCost =
    parallaxQuality === "2K"
      ? DEFAULT_OFFICIAL_PRICING_MATRIX["gemini-nano-banana-3"].cost2k
      : DEFAULT_OFFICIAL_PRICING_MATRIX["gemini-nano-banana-3"].cost1k;
  const banana3RuntimeAuth = resolveBanana3RuntimeAuth();

  const handleRunBanana3SingleLayer = async (kind: ParallaxLayerKind) => {
    if (!parallaxBaseArtSrc || parallaxBusyTask) return;
    const targetPartId = part.id;
    const targetPartSaved = part.parallaxAssets;
    setParallaxBusyTask(kind);
    setParallaxErrorMsg(null);
    const labelMap: Record<ParallaxLayerKind, string> = {
      hero_rgba: "Nano Banana 3 正在拆分原生 RGBA 透明主体…",
      bg_inpaint: "Nano Banana 3 正在擦除主体并补全洁净背景…",
      normal_map: "Nano Banana 3 正在推导 3D 切线空间法线贴图…",
    };
    setParallaxStatusMsg(labelMap[kind]);
    try {
      const res = await runBanana3ParallaxLayer({
        kind,
        sourceImageSrc: parallaxBaseArtSrc,
        quality: parallaxQuality,
      });
      if (res.wallet) setParallaxWalletCredits(res.wallet.credits);
      const stillOnSamePart = currentPartIdRef.current === targetPartId;

      if (kind === "hero_rgba") {
        let finalSrc = res.imageDataUrl;
        let finalAlpha = res.hasAlpha;
        // Safety fallback: if upstream returned opaque PNG without alpha channel, auto-rescue alpha locally
        if (!finalAlpha) {
          if (stillOnSamePart) setParallaxStatusMsg("正在自动补齐透明 Alpha 通道…");
          try {
            finalSrc = await extractLocalTransparentCutout(res.imageDataUrl, { maxEdge: 1440 });
            finalAlpha = true;
          } catch {
            // keep original
          }
        }
        const nextHero: ParallaxLayerMeta = {
          src: finalSrc,
          source: "banana3",
          hasAlpha: finalAlpha,
          createdAt: Date.now(),
        };
        if (currentPartIdRef.current === targetPartId) {
          setParallaxHeroLayer(nextHero);
          setParallaxStatusMsg(
            finalAlpha
              ? "✓ Nano Banana 3 原生 RGBA 透明主体层已就绪并存入本地工程"
              : "✓ 主体层已生成并存入工程（建议配合本地抠图优化透明边缘）"
          );
        }
        persistParallaxLayersNow({ hero: nextHero }, targetPartId, targetPartSaved);
      } else if (kind === "bg_inpaint") {
        const nextBg: ParallaxLayerMeta = {
          src: res.imageDataUrl,
          source: "banana3",
          hasAlpha: false,
          createdAt: Date.now(),
        };
        if (currentPartIdRef.current === targetPartId) {
          setParallaxBgLayer(nextBg);
          setParallaxStatusMsg("✓ L1 洁净补全背景层已就绪并存入本地工程");
        }
        persistParallaxLayersNow({ bg: nextBg }, targetPartId, targetPartSaved);
      } else {
        const nextNormal: ParallaxLayerMeta = {
          src: res.imageDataUrl,
          source: "banana3",
          hasAlpha: false,
          createdAt: Date.now(),
        };
        if (currentPartIdRef.current === targetPartId) {
          setParallaxNormalLayer(nextNormal);
          setParallaxRelight((prev) => Math.max(prev, 0.72));
          setParallaxStatusMsg("✓ 3D 法线贴图已注入 WebGL2 光源并存入本地工程");
        }
        persistParallaxLayersNow({ normal: nextNormal }, targetPartId, targetPartSaved);
      }
    } catch (err: any) {
      if (currentPartIdRef.current === targetPartId) {
        setParallaxErrorMsg(err?.message || "Nano Banana 3 生成失败，请稍后重试");
        setParallaxStatusMsg(null);
      }
    } finally {
      setParallaxBusyTask(null);
    }
  };

  const handleRunBanana3DualSplit = async () => {
    if (!parallaxBaseArtSrc || parallaxBusyTask) return;
    const targetPartId = part.id;
    const targetPartSaved = part.parallaxAssets;
    setParallaxBusyTask("dual");
    setParallaxErrorMsg(null);
    setParallaxStatusMsg("正在并行调用 Nano Banana 3 拆分 L1 补全背景 + L2 原生透明主体…");
    try {
      const [bgSettled, heroSettled] = await Promise.allSettled([
        runBanana3ParallaxLayer({
          kind: "bg_inpaint",
          sourceImageSrc: parallaxBaseArtSrc,
          quality: parallaxQuality,
        }),
        runBanana3ParallaxLayer({
          kind: "hero_rgba",
          sourceImageSrc: parallaxBaseArtSrc,
          quality: parallaxQuality,
        }),
      ]);

      const errors: string[] = [];
      let latestWalletCredits: number | null = null;
      let okCount = 0;
      let nextBgLayer: ParallaxLayerMeta | undefined;
      let nextHeroLayer: ParallaxLayerMeta | undefined;

      if (bgSettled.status === "fulfilled") {
        okCount++;
        if (bgSettled.value.wallet) latestWalletCredits = bgSettled.value.wallet.credits;
        nextBgLayer = {
          src: bgSettled.value.imageDataUrl,
          source: "banana3",
          hasAlpha: false,
          createdAt: Date.now(),
        };
        if (currentPartIdRef.current === targetPartId) {
          setParallaxBgLayer(nextBgLayer);
        }
      } else {
        errors.push(`L1 背景：${bgSettled.reason?.message || "失败"}`);
      }

      if (heroSettled.status === "fulfilled") {
        okCount++;
        if (heroSettled.value.wallet) latestWalletCredits = heroSettled.value.wallet.credits;
        let finalHeroSrc = heroSettled.value.imageDataUrl;
        let finalAlpha = heroSettled.value.hasAlpha;
        if (!finalAlpha) {
          try {
            finalHeroSrc = await extractLocalTransparentCutout(finalHeroSrc, { maxEdge: 1440 });
            finalAlpha = true;
          } catch {}
        }
        nextHeroLayer = {
          src: finalHeroSrc,
          source: "banana3",
          hasAlpha: finalAlpha,
          createdAt: Date.now(),
        };
        if (currentPartIdRef.current === targetPartId) {
          setParallaxHeroLayer(nextHeroLayer);
        }
      } else {
        errors.push(`L2 主体：${heroSettled.reason?.message || "失败"}`);
      }

      if (nextBgLayer || nextHeroLayer) {
        persistParallaxLayersNow(
          {
            ...(nextBgLayer ? { bg: nextBgLayer } : {}),
            ...(nextHeroLayer ? { hero: nextHeroLayer } : {}),
          },
          targetPartId,
          targetPartSaved
        );
      }

      if (latestWalletCredits !== null) {
        setParallaxWalletCredits(latestWalletCredits);
      }

      if (currentPartIdRef.current === targetPartId) {
        if (okCount === 2) {
          setParallaxStatusMsg("✓ 双层原生视差拆分完成并已自动保存至本地工程");
        } else if (okCount === 1) {
          setParallaxStatusMsg("✓ 已保存成功拆分图层至本地工程，可单独重试失败图层");
          setParallaxErrorMsg(errors.join("；"));
        } else {
          setParallaxStatusMsg(null);
          setParallaxErrorMsg(errors.join("；") || "拆层失败，请检查 AI 点数或 API Key");
        }
      }
    } finally {
      setParallaxBusyTask(null);
    }
  };

  const handleRunLocalCutout = async () => {
    if (!parallaxBaseArtSrc || parallaxBusyTask) return;
    const targetPartId = part.id;
    const targetPartSaved = part.parallaxAssets;
    setParallaxBusyTask("local_cutout");
    setParallaxErrorMsg(null);
    setParallaxStatusMsg("正在加载本地免费透明抠图引擎（0 点数）…");
    try {
      const cutoutDataUrl = await extractLocalTransparentCutout(parallaxBaseArtSrc, {
        maxEdge: 1440,
        onProgress: (p) => {
          if (currentPartIdRef.current === targetPartId) setParallaxStatusMsg(p.message);
        },
      });
      const nextHero: ParallaxLayerMeta = {
        src: cutoutDataUrl,
        source: "local",
        hasAlpha: true,
        createdAt: Date.now(),
      };
      if (currentPartIdRef.current === targetPartId) {
        setParallaxHeroLayer(nextHero);
        setParallaxStatusMsg("✓ 本地免费 RGBA 透明主体层已就绪并存入本地工程（0 点消耗）");
      }
      persistParallaxLayersNow({ hero: nextHero }, targetPartId, targetPartSaved);
    } catch (err: any) {
      if (currentPartIdRef.current === targetPartId) {
        setParallaxErrorMsg(err?.message || "本地透明抠图失败");
        setParallaxStatusMsg(null);
      }
    } finally {
      setParallaxBusyTask(null);
    }
  };

  const handleUploadParallaxLayer = (
    kind: ParallaxLayerKind,
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const targetPartId = part.id;
    const targetPartSaved = part.parallaxAssets;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== "string") return;
      const dataUrl = reader.result;
      if (kind === "hero_rgba") {
        const hasAlpha = await hasGenuineAlphaChannel(dataUrl);
        const nextHero: ParallaxLayerMeta = {
          src: dataUrl,
          source: "upload",
          hasAlpha,
          createdAt: Date.now(),
        };
        if (currentPartIdRef.current === targetPartId) {
          setParallaxHeroLayer(nextHero);
          setParallaxStatusMsg(
            hasAlpha
              ? "✓ 已导入透明主体层 (RGBA) 并保存至工程"
              : "已导入主体层（未检测到透明像素，建议导入 PNG 透明层）"
          );
        }
        persistParallaxLayersNow({ hero: nextHero }, targetPartId, targetPartSaved);
      } else if (kind === "bg_inpaint") {
        const nextBg: ParallaxLayerMeta = {
          src: dataUrl,
          source: "upload",
          hasAlpha: false,
          createdAt: Date.now(),
        };
        if (currentPartIdRef.current === targetPartId) {
          setParallaxBgLayer(nextBg);
          setParallaxStatusMsg("✓ 已导入 L1 背景底图并保存至工程");
        }
        persistParallaxLayersNow({ bg: nextBg }, targetPartId, targetPartSaved);
      } else {
        const nextNormal: ParallaxLayerMeta = {
          src: dataUrl,
          source: "upload",
          hasAlpha: false,
          createdAt: Date.now(),
        };
        if (currentPartIdRef.current === targetPartId) {
          setParallaxNormalLayer(nextNormal);
          setParallaxRelight((prev) => Math.max(prev, 0.72));
          setParallaxStatusMsg("✓ 已导入 3D 法线贴图并保存至工程");
        }
        persistParallaxLayersNow({ normal: nextNormal }, targetPartId, targetPartSaved);
      }
      if (currentPartIdRef.current === targetPartId) {
        setParallaxErrorMsg(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleLoadSystemFonts = async () => {
    setSystemFontHint(null);
    if (systemFonts.length > 0) {
      setShowSystemFontPicker((v) => !v);
      return;
    }
    const queryFn = (window as unknown as { queryLocalFonts?: () => Promise<Array<{ family?: string }>> })
      .queryLocalFonts;
    if (typeof queryFn !== "function") {
      setShowSystemFontPicker(true);
      setSystemFontHint(
        "当前浏览器不支持自动读取本机字体列表（Chrome / Edge / Arc 桌面端支持）；你可直接输入系统字体名，或点击「导入字体」加载本地 .ttf / .otf / .woff2"
      );
      return;
    }
    setIsLoadingSystemFonts(true);
    try {
      const list = await queryFn();
      const familySet = new Set<string>();
      for (const item of list || []) {
        const fam = (item?.family || "").trim();
        if (fam && !fam.startsWith(".")) {
          familySet.add(fam);
        }
      }
      const sorted = Array.from(familySet).sort((a, b) => {
        const aCjk = /[\u4e00-\u9fff]/.test(a) ? 0 : 1;
        const bCjk = /[\u4e00-\u9fff]/.test(b) ? 0 : 1;
        if (aCjk !== bCjk) return aCjk - bCjk;
        return a.localeCompare(b, "zh-CN");
      });
      setSystemFonts(sorted);
      setShowSystemFontPicker(true);
      if (sorted.length === 0) {
        setSystemFontHint("未读取到系统字体（可能拒绝了字体读取权限），可手动输入字体名或导入本地字体文件");
      }
    } catch (err: any) {
      setShowSystemFontPicker(true);
      setSystemFontHint(
        err?.name === "NotAllowedError"
          ? "你拒绝了读取本机字体权限，可手动输入系统字体名或导入 .ttf/.otf/.woff2"
          : "无法自动读取系统字体列表，可手动输入字体名或导入本地字体文件"
      );
    } finally {
      setIsLoadingSystemFonts(false);
    }
  };

  const handleSelectSystemFontFamily = (family: string) => {
    setParallaxFontFamily(family);
    setParallaxCustomFontName("");
    setParallaxCustomFontDataUrl("");
    setParallaxFontEpoch((v) => v + 1);
    persistParallaxLayersNow({
      fontFamily: family,
      customFontName: "",
      customFontDataUrl: "",
    });
  };

  const handleUploadCustomFontFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const targetPartId = part.id;
    const targetPartSaved = part.parallaxAssets;
    const rawBase = file.name.replace(/\.[^.]+$/, "").replace(/[^\w\u4e00-\u9fff -]/g, "").trim() || "CustomFont";
    const familyName = `GKUser_${rawBase.slice(0, 32)}`;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== "string") return;
      const dataUrl = reader.result;
      await registerUploadedFontFace(familyName, dataUrl);
      const canEmbed = dataUrl.length <= 5_600_000;
      const embedUrl = canEmbed ? dataUrl : "";
      if (currentPartIdRef.current === targetPartId) {
        setParallaxFontFamily(familyName);
        setParallaxCustomFontName(file.name);
        setParallaxCustomFontDataUrl(embedUrl);
        setSystemFontHint(
          canEmbed
            ? `✓ 已载入「${file.name}」，已同步保存至工程并可随 .gkmix 跨端分享`
            : `✓ 已载入「${file.name}」（文件大于 4MB，本次导出 PNG/HTML 有效，不内嵌进 .gkmix）`
        );
      }
      persistParallaxLayersNow(
        {
          fontFamily: familyName,
          customFontName: file.name,
          customFontDataUrl: embedUrl,
        },
        targetPartId,
        targetPartSaved
      );
    };
    reader.readAsDataURL(file);
  };

  const handleCopyBanana3Prompts = () => {
    const pack = buildBanana3CopyablePromptPack(parallaxTitle || project.title);
    navigator.clipboard?.writeText(pack.markdown);
    setCopiedParallaxPrompt(true);
    setTimeout(() => setCopiedParallaxPrompt(false), 2000);
  };

  const handleExportParallaxHtml = async () => {
    if (!parallaxBaseArtSrc) return;
    const overlayW = 900;
    const overlayH = Math.round(overlayW / parallaxSourceAspect);
    const backFrameDataUrl = renderParallaxBackFrameCanvas(
      overlayW,
      overlayH,
      parallaxOverlayConfig
    ).toDataURL("image/png");
    const overlayDataUrl = renderParallaxFrontHudCanvas(
      overlayW,
      overlayH,
      parallaxOverlayConfig
    ).toDataURL("image/png");

    // Ensure bg/hero sources are inline data URLs so exported HTML works 100% offline
    const toInlineDataUrl = async (src: string, mime: "image/png" | "image/jpeg"): Promise<string> => {
      if (src.startsWith("data:")) return src;
      const img = await loadImage(src);
      const maxE = 1440;
      const w = img.naturalWidth || img.width;
      const h = img.naturalHeight || img.height;
      const sc = Math.min(1, maxE / Math.max(w, h));
      const c = document.createElement("canvas");
      c.width = Math.max(2, Math.round(w * sc));
      c.height = Math.max(2, Math.round(h * sc));
      const ctx = c.getContext("2d");
      ctx?.drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL(mime, mime === "image/jpeg" ? 0.9 : 1);
    };

    try {
      const bgSrcRaw = effectiveParallaxBgSrc;
      const heroSrcRaw = parallaxHeroLayer?.src || parallaxBaseArtSrc;
      const [bgDataUrl, heroDataUrl, normalDataUrl] = await Promise.all([
        toInlineDataUrl(bgSrcRaw, "image/jpeg"),
        toInlineDataUrl(heroSrcRaw, parallaxHeroLayer?.hasAlpha ? "image/png" : "image/jpeg"),
        parallaxNormalLayer?.src
          ? toInlineDataUrl(parallaxNormalLayer.src, "image/jpeg")
          : Promise.resolve(null),
      ]);

      const html = buildStandaloneParallaxCardHtml({
        title: parallaxTitle || project.title,
        subtitle: parallaxSubtitle,
        bgDataUrl,
        backFrameDataUrl,
        heroDataUrl,
        overlayDataUrl,
        normalDataUrl,
        hasRealHeroAlpha: Boolean(parallaxHeroLayer?.hasAlpha),
        aspectRatio: parallaxSourceAspect,
        depthStrength: parallaxDepth,
        tiltMax: parallaxTiltMax,
        relightStrength: parallaxRelight,
        lightColorHex: parallaxLightColor,
        showFrame: parallaxShowFrame,
        idleAutoRotate: parallaxIdleSway,
        particleMode: parallaxParticles,
        theme: posterTheme,
        fontFamily: parallaxFontFamily || undefined,
      });

      const blob = new Blob([html], { type: "text/html;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `GKMixer-${project.title}-${part.partName}-25d-card.html`.replace(
        /[\\/:*?"<>|]/g,
        "_"
      );
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (err) {
      console.error("Failed to export standalone 2.5D HTML card:", err);
    }
  };

  const buildExportablePngDataUrl = async (): Promise<string> => {
    if (stylePreset === "parallax" && parallaxBaseArtSrc) {
      const targetMax = qualityMode === "4x" ? 1920 : qualityMode === "2x" ? 1440 : 1080;
      const pw =
        parallaxSourceAspect >= 1
          ? targetMax
          : Math.max(2, Math.round((targetMax * parallaxSourceAspect) / 2) * 2);
      const ph =
        parallaxSourceAspect >= 1
          ? Math.max(2, Math.round((targetMax / parallaxSourceAspect) / 2) * 2)
          : targetMax;
      const backFrameCanvas = renderParallaxBackFrameCanvas(pw, ph, parallaxOverlayConfig);
      const overlayCanvas = renderParallaxFrontHudCanvas(pw, ph, parallaxOverlayConfig);
      const animator = await createParallaxVideoAnimator({
        width: pw,
        height: ph,
        bgSrc: effectiveParallaxBgSrc,
        heroSrc: parallaxHeroLayer?.src || parallaxBaseArtSrc,
        normalSrc: parallaxNormalLayer?.src || null,
        backFrameCanvas,
        overlayCanvas,
        hasRealHeroAlpha: Boolean(parallaxHeroLayer?.hasAlpha),
        hasCleanBg: hasCleanParallaxBg,
        depthStrength: parallaxDepth,
        relightStrength: parallaxRelight,
        lightColorHex: parallaxLightColor,
        showFrame: parallaxShowFrame,
        particleMode: parallaxParticles,
        cornerRadius: Math.max(8, Math.min(28, cornerRadius)),
      });
      if (animator) {
        const snapCanvas = document.createElement("canvas");
        snapCanvas.width = pw;
        snapCanvas.height = ph;
        const sctx = snapCanvas.getContext("2d");
        if (sctx) {
          animator.renderFrame(sctx, {
            viewX: -0.32,
            viewY: -0.18,
            lightX: 0.34,
            lightY: 0.28,
            timeSec: 1.4,
            lift: 1,
          });
          animator.dispose();
          const rawPng = snapCanvas.toDataURL("image/png");
          return qrPayloadStr
            ? await embedPayloadInPngDataUrl(rawPng, qrPayloadStr)
            : rawPng;
        }
        animator.dispose();
      }
    }
    if (!posterDataUrl) return "";
    if (stylePreset === "holo" && latestBaseCanvasRef.current) {
      const baseCanvas = latestBaseCanvasRef.current;
      const laminated = renderHoloFoilOnCanvas(baseCanvas, {
        preset: holoPreset,
        foilColor: holoFoilColor,
        intensity: holoIntensity,
        scale: holoScale,
        edgeSparkle: holoEdgeSparkle,
        frame: holoFrame,
        glare: holoGlare,
        radius: cornerRadius,
        tiltXDeg: 7.5,
        tiltYDeg: -9.5,
        lightX: 0.34,
        lightY: 0.24,
      });
      if (laminated) {
        // Restore crisp QR code interiors so camera scanners always decode 100% reliably
        const lctx = laminated.getContext("2d");
        if (lctx && latestQrBoxesRef.current.length > 0) {
          for (const box of latestQrBoxesRef.current) {
            lctx.drawImage(
              baseCanvas,
              box.x,
              box.y,
              box.w,
              box.h,
              box.x,
              box.y,
              box.w,
              box.h
            );
          }
        }
        const rawPng = laminated.toDataURL("image/png");
        return qrPayloadStr
          ? await embedPayloadInPngDataUrl(rawPng, qrPayloadStr)
          : rawPng;
      }
    }
    return posterDataUrl;
  };

  const handleDownloadPoster = async () => {
    const finalUrl = await buildExportablePngDataUrl();
    if (!finalUrl) return;
    const filename = `GKMixer-${project.title}-${part.partName}-${stylePreset}-${qualityMode}.png`.replace(
      /[\\/:*?"<>|]/g,
      "_"
    );
    const link = document.createElement("a");
    link.href = finalUrl;
    link.download = filename;
    link.click();
  };

  /**
   * 导出带 CSS/WebGL2 特效的 4秒 动态短视频 (.webm / .mp4)
   */
  const handleExportAnimatedVideo = async () => {
    if (isRecordingVideo) return;
    if (stylePreset !== "parallax" && !latestBaseCanvasRef.current) return;
    if (stylePreset === "parallax" && !parallaxBaseArtSrc) return;
    if (typeof MediaRecorder === "undefined") {
      handleDownloadPoster();
      return;
    }

    setIsRecordingVideo(true);
    try {
      const baseCanvas = latestBaseCanvasRef.current;
      // Limit video frame dimensions to max 1440px on the longest edge for smooth 30fps hardware encoding
      const maxEdge = 1280;
      let vw = 960;
      let vh = 1280;
      let scale = 1;
      if (stylePreset === "parallax") {
        if (parallaxSourceAspect >= 1) {
          vw = maxEdge;
          vh = Math.max(2, Math.round((maxEdge / parallaxSourceAspect) / 2) * 2);
        } else {
          vh = maxEdge;
          vw = Math.max(2, Math.round((maxEdge * parallaxSourceAspect) / 2) * 2);
        }
      } else if (baseCanvas) {
        scale = Math.min(1, maxEdge / Math.max(baseCanvas.width, baseCanvas.height));
        vw = Math.max(2, Math.round((baseCanvas.width * scale) / 2) * 2);
        vh = Math.max(2, Math.round((baseCanvas.height * scale) / 2) * 2);
      }

      const animCanvas = document.createElement("canvas");
      animCanvas.width = vw;
      animCanvas.height = vh;
      const actx = animCanvas.getContext("2d");
      if (!actx) return;

      // Optional WebGL2 2.5D Parallax animator OR Holo Foil animator
      const parallaxAnimator =
        stylePreset === "parallax" && parallaxBaseArtSrc
          ? await createParallaxVideoAnimator({
              width: vw,
              height: vh,
              bgSrc: effectiveParallaxBgSrc,
              heroSrc: parallaxHeroLayer?.src || parallaxBaseArtSrc,
              normalSrc: parallaxNormalLayer?.src || null,
              backFrameCanvas: renderParallaxBackFrameCanvas(vw, vh, parallaxOverlayConfig),
              overlayCanvas: renderParallaxFrontHudCanvas(vw, vh, parallaxOverlayConfig),
              hasRealHeroAlpha: Boolean(parallaxHeroLayer?.hasAlpha),
              hasCleanBg: hasCleanParallaxBg,
              depthStrength: parallaxDepth,
              relightStrength: parallaxRelight,
              lightColorHex: parallaxLightColor,
              showFrame: parallaxShowFrame,
              particleMode: parallaxParticles,
              cornerRadius: Math.max(8, Math.min(28, cornerRadius)),
            })
          : null;

      const holoAnimator =
        stylePreset === "holo" && baseCanvas
          ? createHoloFoilAnimator(baseCanvas, vw, vh)
          : null;

      const stream = animCanvas.captureStream(30);
      const mimeCandidates = [
        "video/mp4;codecs=avc1",
        "video/webm;codecs=vp9",
        "video/webm;codecs=vp8",
        "video/webm",
      ];
      const chosenMime =
        mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || "";
      const recorder = chosenMime
        ? new MediaRecorder(stream, {
            mimeType: chosenMime,
            videoBitsPerSecond: 6_500_000,
          })
        : new MediaRecorder(stream);

      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };

      const donePromise = new Promise<Blob>((resolve) => {
        recorder.onstop = () => {
          resolve(new Blob(chunks, { type: chosenMime || "video/webm" }));
        };
      });

      recorder.start();
      const durationMs = stylePreset === "parallax" ? 4200 : 3800;
      const startTime = performance.now();
      const cards = latestCardRectsRef.current;

      await new Promise<void>((resolve) => {
        const renderFrame = (now: number) => {
          const elapsed = now - startTime;
          const progress = Math.min(1, elapsed / durationMs);

          if (parallaxAnimator) {
            const theta = progress * Math.PI * 2;
            const viewX = Math.sin(theta) * 0.85;
            const viewY = Math.cos(theta) * 0.48;
            const lightX = 0.5 + Math.cos(theta) * 0.38;
            const lightY = 0.4 + Math.sin(theta * 2) * 0.24;
            parallaxAnimator.renderFrame(actx, {
              viewX,
              viewY,
              lightX,
              lightY,
              timeSec: elapsed * 0.001,
              lift: 1,
            });
          } else if (holoAnimator && baseCanvas) {
            const angle = progress * Math.PI * 2;
            const tiltXDeg = Math.sin(angle * 2) * (holoTiltMax || 12) * 0.75;
            const tiltYDeg = Math.cos(angle) * (holoTiltMax || 12) * 0.85;
            const lightX = 0.5 + Math.cos(angle) * 0.34;
            const lightY = 0.5 + Math.sin(angle * 2) * 0.26;
            holoAnimator.compositeTo2D(actx, {
              preset: holoPreset,
              foilColor: holoFoilColor,
              intensity: holoIntensity,
              scale: holoScale,
              edgeSparkle: holoEdgeSparkle,
              frame: holoFrame,
              glare: holoGlare,
              radius: cornerRadius,
              tiltXDeg,
              tiltYDeg,
              lightX,
              lightY,
            });
            for (const box of latestQrBoxesRef.current) {
              actx.drawImage(
                baseCanvas,
                box.x,
                box.y,
                box.w,
                box.h,
                box.x * scale,
                box.y * scale,
                box.w * scale,
                box.h * scale
              );
            }
          } else if (baseCanvas) {
            // 2 full sheen sweeps across the clip
            const phase = (progress * 2) % 1;
            actx.clearRect(0, 0, vw, vh);
            actx.drawImage(baseCanvas, 0, 0, vw, vh);

            // Draw animated diagonal holographic sheen & contour pulse over each card
            for (let i = 0; i < cards.length; i++) {
              const c = cards[i];
              const cx = c.x * scale;
              const cy = c.y * scale;
              const cw = c.w * scale;
              const ch = c.h * scale;
              const cr = c.radius * scale;
              const cardPhase = (phase + i * 0.08) % 1;
              const bandCenter = cx - cw * 0.4 + cardPhase * (cw * 1.8);
              const bandHalf = cw * 0.32;

              actx.save();
              drawCardShape(actx, cx, cy, cw, ch, cr, cornerStyle);
              actx.clip();
              const grad = actx.createLinearGradient(
                bandCenter - bandHalf,
                cy,
                bandCenter + bandHalf,
                cy + ch * 0.5
              );
              grad.addColorStop(0, "rgba(255,255,255,0)");
              grad.addColorStop(0.5, "rgba(255,255,255,0.34)");
              grad.addColorStop(1, "rgba(255,255,255,0)");
              actx.fillStyle = grad;
              actx.fillRect(cx, cy, cw, ch);
              actx.restore();
            }
          }

          if (elapsed < durationMs) {
            requestAnimationFrame(renderFrame);
          } else {
            recorder.stop();
            resolve();
          }
        };
        requestAnimationFrame(renderFrame);
      });

      holoAnimator?.dispose();
      parallaxAnimator?.dispose();

      const blob = await donePromise;
      const ext = chosenMime.includes("mp4") ? "mp4" : "webm";
      const filename = `GKMixer-${project.title}-${part.partName}-${stylePreset}-anim.${ext}`.replace(
        /[\\/:*?"<>|]/g,
        "_"
      );
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (err) {
      console.error("Failed to record animated poster video:", err);
    } finally {
      setIsRecordingVideo(false);
    }
  };

  const handleSharePoster = async () => {
    const finalUrl = await buildExportablePngDataUrl();
    if (!finalUrl) return;
    const filename = `GKMixer-${project.title}-${part.partName}.png`.replace(
      /[\\/:*?"<>|]/g,
      "_"
    );
    const shared = await shareExportedImage(finalUrl, filename);
    if (!shared) handleDownloadPoster();
  };

  const handleCopyShareWebLink = async () => {
    const finalUrl = await buildExportablePngDataUrl();
    if (!finalUrl) return;
    setIsCreatingShareLink(true);
    setShareLinkToast(null);
    try {
      const swatches = part.nodes
        .map((n) => n.hex)
        .filter((h) => /^#[0-9A-Fa-f]{6}$/.test(h))
        .slice(0, 6);
      const stepCount = part.steps.length;
      const paintCount = part.nodes.length;
      const res = await createAndCopyShareLink({
        kind: "project_poster",
        title: `${project.title} · ${part.partName}`,
        subtitle: `含 ${paintCount} 组模型油漆色卡${stepCount > 0 ? ` · ${stepCount} 步喷涂工序` : ""} · GK-Mixer 涂装方案名片`,
        imageDataUrl: finalUrl,
        swatches,
      });
      if (res.rewardGranted && res.addedPoints > 0) {
        const msg = `分享链接已复制，首次分享已赠 +${res.addedPoints} AI 灵感点`;
        setShareLinkToast(msg);
        toast.success(msg);
      } else {
        const msg = "站内分享链接已复制（微信/X/Telegram 粘贴自带预览卡）";
        setShareLinkToast(msg);
        toast.success(msg);
      }
      setTimeout(() => setShareLinkToast(null), 2600);
    } catch (err: any) {
      const errText = err?.message || "生成分享链接失败";
      toast.error(errText);
      setShareLinkToast(null);
    } finally {
      setIsCreatingShareLink(false);
    }
  };

  const handleCopyPayload = () => {
    if (!qrPayloadStr) return;
    navigator.clipboard?.writeText(qrPayloadStr);
    setCopiedCode(true);
    toast.success("已复制 gkm1 工程码，可直接发给模友导入");
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const sectionTitle =
    "text-[11px] font-semibold tracking-wide text-slate-600 dark:text-slate-300 uppercase";
  const segItemClass = (active: boolean) =>
    `bp-segmented-item inline-flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
      active
        ? "bp-segmented-item-active bg-[var(--accent-color)] text-white shadow-xs"
        : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
    }`;

  // Calculate responsive HoloCard display width so it fits both width & height of preview stage while matching posterDimensions aspect ratio
  const posterAspect =
    posterDimensions.w > 0 && posterDimensions.h > 0
      ? posterDimensions.w / posterDimensions.h
      : 0.716;
  const holoCardDisplayWidth = (() => {
    const availW = Math.max(240, previewStageSize.w - 44);
    const availH = Math.max(260, previewStageSize.h - 44);
    const fitByHeightW = availH * posterAspect;
    return Math.round(Math.min(availW, fitByHeightW));
  })();
  const parallaxCardDisplayWidth = (() => {
    const availW = Math.max(240, previewStageSize.w - 56);
    const availH = Math.max(260, previewStageSize.h - 56);
    const fitByHeightW = availH * parallaxSourceAspect;
    return Math.round(Math.min(availW, fitByHeightW));
  })();

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/65 backdrop-blur-md p-2 sm:p-4 animate-fadeIn">
      <div className="bp-modal-shell flex flex-col w-full max-w-[1400px] h-[94dvh] max-h-[940px] rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-900 dark:border-slate-700 text-slate-900 dark:text-slate-100 shadow-[6px_6px_0px_#0F172A] overflow-hidden">
        {/* Header */}
        <div className="bp-modal-header flex items-center justify-between gap-3 px-4 py-3 shrink-0 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="bp-badge inline-flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-white border border-slate-900 shrink-0">
              <QrCodeIcon className="h-4 w-4" weight="bold" />
            </span>
            <div className="min-w-0 flex items-center gap-2 flex-wrap">
              <h3 className="text-sm sm:text-base font-bold tracking-tight truncate">
                导出涂装名片
              </h3>
              <span className="bp-badge rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums">
                {stylePreset === "parallax"
                  ? "2.5D WEBGL2"
                  : `${posterDimensions.w} × ${posterDimensions.h}px`}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {onOpenSwatchEditor && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenSwatchEditor();
                }}
                className="bp-btn gk-btn-secondary hidden sm:inline-flex h-8 items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs font-semibold text-slate-700 dark:text-slate-100 hover:bg-slate-50 transition cursor-pointer"
                title="返回色卡排版工作台调整扩边与色卡位置"
              >
                <SlidersHorizontalIcon className="h-3.5 w-3.5 text-accent" weight="bold" />
                <span>调整色卡排版</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="bp-btn gk-btn-secondary inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
              aria-label="关闭窗口"
            >
              <XIcon className="h-4 w-4" weight="bold" />
            </button>
          </div>
        </div>

        {/* Dedicated Part Switcher Sub-Bar (clearly separated from modal title bar, with live thumbnails) */}
        {project.parts.length > 1 && onSelectPartIndex && (() => {
          const currentIdx =
            typeof activePartIndex === "number"
              ? activePartIndex
              : Math.max(
                  0,
                  project.parts.findIndex((p) => p.id === part.id)
                );
          return (
            <div className="shrink-0 flex items-center gap-2.5 px-4 py-2 bg-slate-50/85 dark:bg-slate-950/55 border-b border-slate-200/85 dark:border-slate-800">
              <div className="flex items-center gap-1.5 shrink-0 pr-2 border-r border-slate-200/90 dark:border-slate-700/80">
                <StackIcon className="h-3.5 w-3.5 text-[var(--accent-color)] shrink-0" weight="bold" />
                <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                  切换导出零件
                </span>
                <span className="rounded-md bg-slate-200/75 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                  {currentIdx + 1}/{project.parts.length}
                </span>
              </div>

              <div className="flex-1 min-w-0 flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
                {project.parts.map((pt, idx) => {
                  const isCur = idx === currentIdx;
                  const thumbSrc = resolvePartImageSrc(pt);
                  const has25d = Boolean(
                    pt.parallaxAssets?.heroLayer ||
                      pt.parallaxAssets?.bgLayer ||
                      pt.parallaxAssets?.normalLayer
                  );
                  return (
                    <button
                      key={pt.id}
                      type="button"
                      onClick={() => onSelectPartIndex(idx)}
                      className={`group inline-flex items-center gap-2 rounded-xl border px-2 py-1 text-left whitespace-nowrap shrink-0 transition cursor-pointer ${
                        isCur
                          ? "border-[var(--accent-color)] bg-[var(--accent-soft)] text-[var(--accent-color)] ring-1 ring-[var(--accent-color)]/35 shadow-xs"
                          : "border-slate-200/90 dark:border-slate-700/80 bg-white/90 dark:bg-slate-900/80 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-white dark:hover:bg-slate-800"
                      }`}
                    >
                      <span className="relative h-6 w-6 rounded-md overflow-hidden border border-slate-200/90 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 shrink-0 flex items-center justify-center">
                        {thumbSrc ? (
                          <img
                            src={thumbSrc}
                            alt={pt.partName || `零件 ${idx + 1}`}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="font-mono text-[9px] font-bold text-slate-400">
                            {idx + 1}
                          </span>
                        )}
                      </span>
                      <span className="flex items-center gap-1.5 min-w-0">
                        <span
                          className={`font-mono text-[10px] font-semibold ${
                            isCur ? "text-[var(--accent-color)]" : "text-slate-400 dark:text-slate-500"
                          }`}
                        >
                          #{idx + 1}
                        </span>
                        <span
                          className={`max-w-[140px] sm:max-w-[180px] truncate text-[12px] font-extrabold ${
                            isCur ? "text-slate-900 dark:text-white" : "text-slate-700 dark:text-slate-200"
                          }`}
                        >
                          {pt.partName || `零件 ${idx + 1}`}
                        </span>
                        {has25d ? (
                          <span
                            className="rounded-md bg-emerald-500/15 border border-emerald-500/30 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-emerald-700 dark:text-emerald-300"
                            title="已保存 2.5D 视差图层"
                          >
                            2.5D
                          </span>
                        ) : pt.nodes.length > 0 ? (
                          <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-[9px] font-bold text-slate-500 dark:text-slate-400">
                            {pt.nodes.length}色
                          </span>
                        ) : null}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="hidden sm:flex items-center gap-1 shrink-0 pl-1 border-l border-slate-200/90 dark:border-slate-700/80">
                <button
                  type="button"
                  onClick={() =>
                    onSelectPartIndex(
                      (currentIdx - 1 + project.parts.length) % project.parts.length
                    )
                  }
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:text-[var(--accent-color)] hover:border-[var(--accent-color)]/50 transition cursor-pointer"
                  title="切换到上一个零件"
                  aria-label="上一个零件"
                >
                  <CaretLeftIcon className="h-3.5 w-3.5" weight="bold" />
                </button>
                <button
                  type="button"
                  onClick={() => onSelectPartIndex((currentIdx + 1) % project.parts.length)}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:text-[var(--accent-color)] hover:border-[var(--accent-color)]/50 transition cursor-pointer"
                  title="切换到下一个零件"
                  aria-label="下一个零件"
                >
                  <CaretRightIcon className="h-3.5 w-3.5" weight="bold" />
                </button>
              </div>
            </div>
          );
        })()}

        {/* Body: Left style tabs | Center preview | Right compact controls */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-3 p-3 overflow-y-auto lg:overflow-hidden">
          {/* Left: vertical style tabs */}
          <aside className="lg:w-[164px] shrink-0 flex flex-col min-h-0">
            <div className={`${sectionTitle} px-1 pb-1.5`}>导出风格</div>
            <div className="flex lg:flex-col gap-2 overflow-x-auto lg:overflow-x-visible lg:overflow-y-auto no-scrollbar p-1 pr-1.5 pb-2">
              {POSTER_STYLE_PRESETS.map((preset) => {
                const active = stylePreset === preset.id;
                const activeUiOpt = getPosterUiStyleOption(posterUiStyle);
                const liveWebUi = loadUIStyle();
                const displayBadge =
                  preset.id === "wireframe" ? `${activeUiOpt.badge} UI` : preset.badge;
                const displayDesc =
                  preset.id === "wireframe"
                    ? `${activeUiOpt.label} · ${
                        posterUiStyle === liveWebUi ? "同步网页" : "自定义主题"
                      }`
                    : preset.desc;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setStylePreset(preset.id)}
                    className={`flex flex-col justify-center rounded-xl px-3 py-2 text-left transition cursor-pointer shrink-0 w-[148px] lg:w-full border-2 ${
                      active
                        ? "bp-extracted-card bp-extracted-card-active border-[var(--accent-color)] bg-[var(--accent-soft)] shadow-[3px_3px_0px_#0F172A]"
                        : "bp-subcard bp-subcard-interactive border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    }`}
                  >
                    <span className="flex items-center justify-between gap-1.5 w-full">
                      <span
                        className={`font-mono text-xs font-semibold tracking-wide truncate ${
                          active
                            ? "text-[var(--accent-color)]"
                            : "text-slate-900 dark:text-white"
                        }`}
                      >
                        {displayBadge}
                      </span>
                      <span
                        className={`h-2 w-2 rounded-full shrink-0 border border-slate-900 ${
                          active
                            ? "bg-[var(--accent-color)]"
                            : "bg-slate-200 dark:bg-slate-700"
                        }`}
                      />
                    </span>
                    <span className="mt-0.5 block text-[11px] font-bold leading-snug text-slate-500 dark:text-slate-400 truncate">
                      {displayDesc}
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Center: live preview */}
          <section className="bp-subcard-lg engineering-viewport-grid flex-1 min-w-0 min-h-[360px] flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="bp-dashed-header flex items-center justify-between gap-2 px-3 py-2 shrink-0 bg-white/80 dark:bg-slate-900/80">
              <div className="flex items-center gap-2 text-[11px] font-bold text-slate-600 dark:text-slate-300 flex-wrap min-w-0">
                <span
                  className={`bp-dot inline-block h-2.5 w-2.5 rounded-full shrink-0 ${
                    isGenerating ? "bg-amber-400 animate-pulse" : "bg-emerald-500"
                  }`}
                />
                <span className="shrink-0">{isGenerating ? "正在渲染…" : "实时预览"}</span>
                <span className="hidden sm:inline-block text-[10px] font-medium text-slate-400 dark:text-slate-500">
                  滚轮缩放 · 按住拖拽平移 · 双击放大
                </span>
                {stylePreset === "holo" && (
                  <span className="bp-badge inline-flex items-center gap-1 rounded bg-indigo-100 dark:bg-indigo-950/70 border border-indigo-300 dark:border-indigo-700 px-1.5 py-0.5 text-[10px] font-bold text-indigo-800 dark:text-indigo-200">
                    <SparkleIcon className="h-3 w-3" weight="fill" />
                    3D 全息折射
                  </span>
                )}
                {stylePreset === "parallax" && (
                  <span className="bp-badge inline-flex items-center gap-1 rounded bg-amber-100 dark:bg-amber-950/70 border border-amber-300 dark:border-amber-700 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 dark:text-amber-200">
                    <StackIcon className="h-3 w-3" weight="fill" />
                    {parallaxHeroLayer?.hasAlpha
                      ? parallaxNormalLayer
                        ? "Banana 3 透明拆层 + 3D 法线打光"
                        : "RGBA 透明分层视差"
                      : "WebGL2 实时点光源预览（可拆透明层）"}
                  </span>
                )}
                {stylePreset === "wireframe" && enableEffectAnimation && (
                  <span className="bp-badge inline-flex items-center gap-1 rounded bg-amber-100 dark:bg-amber-900/50 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 dark:text-amber-200">
                    <SparkleIcon className="h-3 w-3" weight="fill" />
                    动态特效已开启
                  </span>
                )}
                {wasAreaClamped && (
                  <span className="bp-badge rounded bg-amber-100 dark:bg-amber-900/40 px-1.5 py-0.5 text-[10px] text-amber-700 dark:text-amber-300">
                    已按设备画布上限自动限制尺寸
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-0.5">
                  <button
                    type="button"
                    onClick={() => zoomPreviewTo(previewScale - 0.25)}
                    disabled={previewScale <= 0.5}
                    className="inline-flex h-7 w-7 items-center justify-center rounded text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-35 cursor-pointer"
                    title="缩小预览"
                    aria-label="缩小预览"
                  >
                    −
                  </button>
                  <button
                    type="button"
                    onClick={resetPreviewViewport}
                    className="px-2 h-7 font-mono text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:text-[var(--accent-color)] tabular-nums cursor-pointer"
                    title="点击复位 100% 视图"
                  >
                    {Math.round(previewScale * 100)}%
                  </button>
                  <button
                    type="button"
                    onClick={() => zoomPreviewTo(previewScale + 0.25)}
                    disabled={previewScale >= 4.0}
                    className="inline-flex h-7 w-7 items-center justify-center rounded text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-35 cursor-pointer"
                    title="放大预览"
                    aria-label="放大预览"
                  >
                    +
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const isDefaultView =
                      Math.abs(previewScale - 1) < 0.04 &&
                      Math.hypot(previewPan.x, previewPan.y) < 6;
                    if (isDefaultView) {
                      zoomPreviewTo(2.0);
                    } else {
                      resetPreviewViewport();
                    }
                  }}
                  className="bp-btn gk-btn-secondary inline-flex h-7 items-center justify-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-[11px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer shrink-0"
                >
                  {Math.abs(previewScale - 1) < 0.04 &&
                  Math.hypot(previewPan.x, previewPan.y) < 6 ? (
                    <>
                      <ArrowsOutSimpleIcon className="h-3.5 w-3.5 text-accent" weight="bold" />
                      <span>放大查看</span>
                    </>
                  ) : (
                    <>
                      <ArrowsInSimpleIcon className="h-3.5 w-3.5 text-accent" weight="bold" />
                      <span>复位视图</span>
                    </>
                  )}
                </button>
              </div>
            </div>
            <div
              ref={previewStageRef}
              onPointerDown={(e) => {
                if (e.button !== 0 && e.pointerType === "mouse") return;
                panDragRef.current = {
                  active: true,
                  startX: e.clientX,
                  startY: e.clientY,
                  originX: previewPan.x,
                  originY: previewPan.y,
                  pointerId: e.pointerId,
                };
                setIsPanningPreview(true);
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {}
              }}
              onPointerMove={(e) => {
                if (!panDragRef.current.active) return;
                const dx = e.clientX - panDragRef.current.startX;
                const dy = e.clientY - panDragRef.current.startY;
                setPreviewPan({
                  x: Math.round(panDragRef.current.originX + dx),
                  y: Math.round(panDragRef.current.originY + dy),
                });
              }}
              onPointerUp={(e) => {
                if (!panDragRef.current.active) return;
                panDragRef.current.active = false;
                setIsPanningPreview(false);
                try {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                } catch {}
              }}
              onPointerCancel={(e) => {
                if (!panDragRef.current.active) return;
                panDragRef.current.active = false;
                setIsPanningPreview(false);
                try {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                } catch {}
              }}
              onDoubleClick={(e) => {
                const isDefaultView =
                  Math.abs(previewScale - 1) < 0.04 &&
                  Math.hypot(previewPan.x, previewPan.y) < 6;
                if (!isDefaultView) {
                  resetPreviewViewport();
                } else {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const dx = e.clientX - (rect.left + rect.width / 2);
                  const dy = e.clientY - (rect.top + rect.height / 2);
                  zoomPreviewTo(2.0, { dx, dy });
                }
              }}
              className={`relative flex-1 min-h-0 overflow-hidden p-4 flex items-center justify-center select-none touch-none ${
                isPanningPreview ? "cursor-grabbing" : "cursor-grab"
              }`}
            >
              {stylePreset === "parallax" && parallaxBaseArtSrc ? (
                <div
                  style={{
                    transform: `translate3d(${previewPan.x}px, ${previewPan.y}px, 0) scale(${previewScale})`,
                    transformOrigin: "center center",
                    transition: isPanningPreview
                      ? "none"
                      : "transform 110ms cubic-bezier(0.22, 1, 0.36, 1)",
                  }}
                  className="flex flex-col items-center justify-center gap-2"
                >
                  <ParallaxCardStage
                    bgSrc={effectiveParallaxBgSrc}
                    heroSrc={parallaxHeroLayer?.src || parallaxBaseArtSrc}
                    normalSrc={parallaxNormalLayer?.src || null}
                    hasRealHeroAlpha={Boolean(parallaxHeroLayer?.hasAlpha)}
                    hasCleanBg={hasCleanParallaxBg}
                    overlayConfig={parallaxOverlayConfig}
                    width={parallaxCardDisplayWidth}
                    aspectRatio={parallaxSourceAspect}
                    depthStrength={parallaxDepth}
                    tiltMax={isPanningPreview ? 0 : parallaxTiltMax}
                    relightStrength={parallaxRelight}
                    lightColorHex={parallaxLightColor}
                    particleMode={parallaxParticles}
                    idleSway={parallaxIdleSway && !isPanningPreview}
                    cornerRadius={Math.max(8, Math.min(28, cornerRadius))}
                  />
                  <div className="pointer-events-none flex flex-wrap items-center justify-center gap-2 text-[10px] font-bold text-slate-500 dark:text-slate-400">
                    <span>
                      {parallaxIdleSway
                        ? "已开启自动旋转浮雕展示 · 悬停可自由接管视角与光源"
                        : "悬停卡片展开 3D 景深浮雕与点光源 · 可在右侧开启未悬停自动旋转"}
                    </span>
                    {parallaxBusyTask && (
                      <span className="inline-flex items-center gap-1 text-accent">
                        <CircleNotchIcon className="h-3 w-3 animate-spin" />
                        {parallaxStatusMsg || "Nano Banana 3 处理中…"}
                      </span>
                    )}
                  </div>
                </div>
              ) : posterDataUrl ? (
                <div
                  style={{
                    transform: `translate3d(${previewPan.x}px, ${previewPan.y}px, 0) scale(${previewScale})`,
                    transformOrigin: "center center",
                    transition: isPanningPreview
                      ? "none"
                      : "transform 110ms cubic-bezier(0.22, 1, 0.36, 1)",
                  }}
                  className="flex items-center justify-center"
                >
                  {stylePreset === "holo" ? (
                    <div
                      className={`flex items-center justify-center transition-opacity ${
                        isGenerating ? "opacity-60" : "opacity-100"
                      }`}
                    >
                      <HoloCard
                        image={posterDataUrl}
                        alt={`${project.title} - ${part.partName}`}
                        preset={holoPreset}
                        foilColor={holoFoilColor}
                        intensity={holoIntensity}
                        scale={holoScale}
                        edgeSparkle={holoEdgeSparkle}
                        frame={holoFrame}
                        glare={holoGlare}
                        tiltMax={isPanningPreview ? 0 : holoTiltMax}
                        hoverScale={1.02}
                        radius={Math.max(8, Math.min(28, cornerRadius))}
                        width={holoCardDisplayWidth}
                        aspectRatio={posterAspect}
                        idle={holoIdle && !isPanningPreview}
                      />
                    </div>
                  ) : (
                    <div
                      style={{ width: `${holoCardDisplayWidth}px` }}
                      className={`relative inline-block overflow-hidden transition-opacity ${
                        posterUiStyle === "ascii" || posterUiStyle === "catalog"
                          ? "rounded-none"
                          : "rounded-xl"
                      } ${isGenerating ? "opacity-50" : "opacity-100"}`}
                    >
                      <img
                        src={posterDataUrl}
                        alt="Project Share Poster"
                        draggable={false}
                        className={`block w-full h-auto shadow-[0_10px_30px_rgba(15,23,42,0.18)] pointer-events-none select-none ${
                          posterUiStyle === "ascii" || posterUiStyle === "catalog"
                            ? "rounded-none"
                            : "rounded-xl"
                        }`}
                      />
                      {/* Live <ProjectAnnotatedCanvas readOnly={true} /> mounted directly in the artwork slot for 100% component parity with Project Detail View */}
                      {effectiveArtSrc && (
                        <div
                          className="pointer-events-none absolute overflow-hidden"
                          style={{
                            left: `${posterArtCropRect[0] * 100}%`,
                            top: `${posterArtCropRect[1] * 100}%`,
                            width: `${posterArtCropRect[2] * 100}%`,
                            height: `${posterArtCropRect[3] * 100}%`,
                          }}
                        >
                          <ProjectAnnotatedCanvas
                            imageSrc={effectiveArtSrc}
                            alt={part.partName}
                            colors={partColors}
                            swatchSettings={swatchSettings}
                            readOnly={true}
                            fillWidth={true}
                            roundedClassName="rounded-none"
                          />
                        </div>
                      )}
                      {enableEffectAnimation && (
                        <div
                          className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl"
                          aria-hidden="true"
                        >
                          <div
                            className="absolute inset-0 opacity-60 animate-pulse"
                            style={{
                              background:
                                "linear-gradient(115deg, transparent 20%, rgba(255,255,255,0.32) 48%, rgba(239,83,80,0.14) 54%, transparent 78%)",
                            }}
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : isGenerating ? (
                <div className="my-auto py-20 text-center space-y-2.5">
                  <div className="h-9 w-9 mx-auto rounded-full border-3 border-accent border-t-transparent animate-spin" />
                  <p className="text-xs text-slate-500 font-bold">
                    正在合成色卡、工序与二维码…
                  </p>
                </div>
              ) : (
                <div className="my-auto py-12 text-center space-y-3">
                  <p className="text-xs font-bold text-rose-500">
                    名片生成失败，请重试
                  </p>
                  <button
                    type="button"
                    onClick={() => setRenderRetryCount((c) => c + 1)}
                    className="bp-btn gk-btn-secondary inline-flex h-8 items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 transition cursor-pointer"
                  >
                    <ArrowsClockwiseIcon className="h-3.5 w-3.5 text-accent" weight="bold" />
                    <span>重新合成渲染</span>
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* Right: compact controls */}
          <aside className="lg:w-[356px] shrink-0 lg:overflow-y-auto space-y-3 pr-1.5 pb-2">
            {/* 1. Swatch scale sync (shown for Wireframe & Holo) */}
            {stylePreset !== "parallax" && (
            <div className="bp-subcard rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className={sectionTitle}>画面色卡大小</span>
                <span className="bp-badge rounded bg-accent/10 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-accent tabular-nums">
                  {Math.round((swatchSettings.cardScale || 1) * 100)}%
                </span>
              </div>
              <input
                type="range"
                aria-label="画面色卡大小"
                min={0.75}
                max={1.6}
                step={0.05}
                value={swatchSettings.cardScale || 1}
                onChange={(e) => updateCardScale(parseFloat(e.target.value))}
                className="bp-range-slider w-full accent-[var(--accent-color)] cursor-pointer"
              />
              <p className="text-[10px] text-slate-400 leading-snug">
                与色卡排版工作台的字号比例同步
              </p>
            </div>
            )}

            {/* 2. Style parameters: Parallax (Banana 3) vs Holo Foil vs Wireframe */}
            {stylePreset === "parallax" ? (
              <div className="space-y-3">
                {/* Hidden file inputs for manual layer upload (drop from Gemini Web / banana3-25d-parallax / playbanana3) */}
                <input
                  ref={parallaxBgUploadRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => handleUploadParallaxLayer("bg_inpaint", e)}
                />
                <input
                  ref={parallaxHeroUploadRef}
                  type="file"
                  accept="image/png,image/webp"
                  className="hidden"
                  onChange={(e) => handleUploadParallaxLayer("hero_rgba", e)}
                />
                <input
                  ref={parallaxNormalUploadRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => handleUploadParallaxLayer("normal_map", e)}
                />

                {/* A. Nano Banana 3 Layer Decomposition & 3D Normal Map Engine */}
                <div className="bp-subcard rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className={sectionTitle}>Nano Banana 3 拆层引擎</span>
                      {(parallaxHeroLayer || parallaxBgLayer || parallaxNormalLayer) && (
                        <span className="bp-badge rounded bg-emerald-500/15 px-1.5 py-0.5 text-[9.5px] font-semibold text-emerald-700 dark:text-emerald-300 shrink-0">
                          已存本地
                        </span>
                      )}
                    </div>
                    <span className="bp-badge rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-700 dark:text-amber-300 shrink-0">
                      {banana3RuntimeAuth.byokReady
                        ? "BYOK 自有 Key"
                        : parallaxWalletCredits !== null
                        ? `余额 ${parallaxWalletCredits} 点`
                        : `${banana3UnitCost}点/层`}
                    </span>
                  </div>

                  {/* Resolution toggle (1K 7pt vs 2K 10pt) */}
                  <div className="bp-segmented grid grid-cols-2 gap-1 p-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
                    <button
                      type="button"
                      onClick={() => setParallaxQuality("1K")}
                      className={segItemClass(parallaxQuality === "1K")}
                    >
                      <span>1K 疾速拆层 · 7点/层</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setParallaxQuality("2K")}
                      className={segItemClass(parallaxQuality === "2K")}
                    >
                      <span>2K 高清拆层 · 10点/层</span>
                    </button>
                  </div>

                  {/* One-Click Dual Parallel Banana 3 Split */}
                  <button
                    type="button"
                    disabled={!parallaxBaseArtSrc || Boolean(parallaxBusyTask)}
                    onClick={handleRunBanana3DualSplit}
                    className="bp-btn gk-btn-primary w-full inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-accent px-3 text-xs font-semibold text-white disabled:opacity-45 cursor-pointer"
                  >
                    {parallaxBusyTask === "dual" ? (
                      <CircleNotchIcon className="h-4 w-4 animate-spin" />
                    ) : (
                      <SparkleIcon className="h-4 w-4" weight="fill" />
                    )}
                    <span>
                      {parallaxBusyTask === "dual"
                        ? "Banana 3 并行拆层中…"
                        : `一键 Banana 3 双层拆图（${banana3RuntimeAuth.byokReady ? "BYOK" : `${banana3UnitCost * 2}点`}）`}
                    </span>
                  </button>

                  {/* Individual Layer Controls (Uniform Equal-Height 3-Slot Deck) */}
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        {
                          kind: "hero_rgba" as ParallaxLayerKind,
                          title: "L2 透明主体",
                          ready: Boolean(parallaxHeroLayer?.hasAlpha),
                          emptyHint: "透明 RGBA",
                          tag:
                            parallaxHeroLayer?.source === "banana3"
                              ? "NB3"
                              : parallaxHeroLayer?.source === "local"
                              ? "本地"
                              : parallaxHeroLayer?.source === "upload"
                              ? "自传"
                              : `${banana3UnitCost}点`,
                          thumb: parallaxHeroLayer?.src,
                          uploadRef: parallaxHeroUploadRef,
                        },
                        {
                          kind: "bg_inpaint" as ParallaxLayerKind,
                          title: "L1 洁净背景",
                          ready: Boolean(parallaxBgLayer),
                          emptyHint: parallaxHeroLayer?.hasAlpha ? "自动棚拍底" : "待补全背景",
                          tag:
                            parallaxBgLayer?.source === "banana3"
                              ? "NB3"
                              : parallaxBgLayer?.source === "upload"
                              ? "自传"
                              : parallaxHeroLayer?.hasAlpha
                              ? "棚拍"
                              : `${banana3UnitCost}点`,
                          thumb:
                            parallaxBgLayer?.src ||
                            (parallaxHeroLayer?.hasAlpha ? parallaxAutoBgSrc || undefined : undefined),
                          uploadRef: parallaxBgUploadRef,
                        },
                        {
                          kind: "normal_map" as ParallaxLayerKind,
                          title: "3D 法线图",
                          ready: Boolean(parallaxNormalLayer),
                          emptyHint: "Sobel 实时",
                          tag:
                            parallaxNormalLayer?.source === "banana3"
                              ? "NB3"
                              : parallaxNormalLayer?.source === "upload"
                              ? "自传"
                              : `${banana3UnitCost}点`,
                          thumb: parallaxNormalLayer?.src,
                          uploadRef: parallaxNormalUploadRef,
                        },
                      ] as const
                    ).map((slot) => (
                      <div
                        key={slot.kind}
                        className={`rounded-xl border p-1.5 flex flex-col gap-1.5 ${
                          slot.ready
                            ? "border-emerald-500/50 bg-emerald-500/[0.06]"
                            : "border-slate-200/85 dark:border-slate-700 bg-slate-50/75 dark:bg-slate-800/55"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 px-0.5">
                          <span className="text-[10px] font-semibold text-slate-800 dark:text-slate-100 truncate">
                            {slot.title}
                          </span>
                          <span
                            className={`font-mono text-[9px] font-bold shrink-0 ${
                              slot.ready ? "text-emerald-600 dark:text-emerald-400" : "text-slate-400"
                            }`}
                          >
                            {slot.tag}
                          </span>
                        </div>
                        <div className="relative h-11 w-full rounded-lg overflow-hidden border border-black/10 dark:border-white/10 flex items-center justify-center bg-[repeating-conic-gradient(#cbd5e1_0%_25%,transparent_0%_50%)] [background-size:8px_8px]">
                          {slot.thumb ? (
                            <img
                              src={slot.thumb}
                              alt={slot.title}
                              className="h-full w-full object-contain"
                            />
                          ) : (
                            <span className="px-1.5 py-0.5 text-center text-[9.5px] font-bold text-slate-500 dark:text-slate-400 bg-white/85 dark:bg-slate-900/80 rounded">
                              {slot.emptyHint}
                            </span>
                          )}
                          {slot.ready && (
                            <button
                              type="button"
                              onClick={() => {
                                if (slot.kind === "hero_rgba") {
                                  setParallaxHeroLayer(null);
                                  persistParallaxLayersNow({ hero: null });
                                } else if (slot.kind === "bg_inpaint") {
                                  setParallaxBgLayer(null);
                                  persistParallaxLayersNow({ bg: null });
                                } else {
                                  setParallaxNormalLayer(null);
                                  persistParallaxLayersNow({ normal: null });
                                }
                              }}
                              className="absolute top-0.5 right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-slate-900/75 text-white hover:bg-rose-500 transition cursor-pointer"
                              title={`清除已保存的${slot.title}`}
                              aria-label={`清除${slot.title}`}
                            >
                              <XIcon className="h-2.5 w-2.5" weight="bold" />
                            </button>
                          )}
                        </div>
                        <div className="mt-auto flex items-center gap-1">
                          <button
                            type="button"
                            disabled={!parallaxBaseArtSrc || Boolean(parallaxBusyTask)}
                            onClick={() => handleRunBanana3SingleLayer(slot.kind)}
                            className="bp-btn gk-btn-secondary flex-1 min-w-0 inline-flex h-6 items-center justify-center rounded-md px-1 text-[10px] font-bold whitespace-nowrap disabled:opacity-40 cursor-pointer"
                            title={`使用 Nano Banana 3 生成${slot.title}`}
                          >
                            {parallaxBusyTask === slot.kind ? (
                              <CircleNotchIcon className="h-3 w-3 animate-spin" />
                            ) : slot.ready ? (
                              "重绘"
                            ) : (
                              "生成"
                            )}
                          </button>
                          <button
                            type="button"
                            disabled={Boolean(parallaxBusyTask)}
                            onClick={() => slot.uploadRef.current?.click()}
                            className="bp-btn gk-btn-secondary inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md disabled:opacity-40 cursor-pointer"
                            title={`手动导入本地 ${slot.title} PNG`}
                          >
                            <UploadSimpleIcon className="h-3 w-3" weight="bold" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Free local RGBA fallback + Copy Banana 3 prompt pack */}
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      disabled={!parallaxBaseArtSrc || Boolean(parallaxBusyTask)}
                      onClick={handleRunLocalCutout}
                      className="bp-btn gk-btn-secondary inline-flex h-7 items-center justify-center gap-1 rounded-lg px-2 text-[10px] font-bold disabled:opacity-45 cursor-pointer"
                      title="在浏览器本地免费分离透明主体图层（不消耗点数）"
                    >
                      {parallaxBusyTask === "local_cutout" ? (
                        <CircleNotchIcon className="h-3 w-3 animate-spin" />
                      ) : (
                        <StackIcon className="h-3 w-3 text-emerald-500" weight="bold" />
                      )}
                      <span>本地免费抠图 (0点)</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyBanana3Prompts}
                      className="bp-btn gk-btn-secondary inline-flex h-7 items-center justify-center gap-1 rounded-lg px-2 text-[10px] font-bold cursor-pointer"
                      title="复制 banana3-25d-parallax 标准拆层与 3D 法线英文提示词"
                    >
                      {copiedParallaxPrompt ? (
                        <>
                          <CheckIcon className="h-3 w-3 text-emerald-500" weight="bold" />
                          <span className="text-emerald-600 dark:text-emerald-400">已复制提示词</span>
                        </>
                      ) : (
                        <>
                          <CopyIcon className="h-3 w-3" weight="bold" />
                          <span>复制 NB3 提示词</span>
                        </>
                      )}
                    </button>
                  </div>

                  {parallaxStatusMsg && (
                    <p className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 leading-snug">
                      {parallaxStatusMsg}
                    </p>
                  )}
                  {parallaxErrorMsg && (
                    <p className="text-[10px] font-bold text-rose-500 leading-snug">
                      {parallaxErrorMsg}
                    </p>
                  )}
                </div>

                {/* B. Editable Card Frame & Typography (改字换语 · 单独隐底框) */}
                <div className="bp-subcard rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className={sectionTitle}>前景卡牌文字与底框</span>
                    <span className="font-mono text-[10px] font-bold text-[var(--accent-color)]">
                      L3 HUD
                    </span>
                  </div>

                  <ToggleRow
                    label="显示前景底框与铭牌"
                    hint="关闭后隐藏卡片边框文字，进入纯裸眼 3D 展示"
                    checked={parallaxShowFrame}
                    onChange={setParallaxShowFrame}
                  />

                  {parallaxShowFrame && (
                    <div className="space-y-2 pt-0.5">
                      <div className="grid grid-cols-1 gap-1.5">
                        <input
                          type="text"
                          value={parallaxTitle}
                          onChange={(e) => setParallaxTitle(e.target.value)}
                          placeholder="主标题（支持中/英/日即时改字）"
                          className="bp-input w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs font-bold text-slate-900 dark:text-white"
                        />
                        <input
                          type="text"
                          value={parallaxSubtitle}
                          onChange={(e) => setParallaxSubtitle(e.target.value)}
                          placeholder="副标题 / 涂装版本说明"
                          className="bp-input w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200"
                        />
                        <input
                          type="text"
                          value={parallaxBadgeText}
                          onChange={(e) => setParallaxBadgeText(e.target.value)}
                          placeholder="左上角标文字（如 BANANA 3 · 2.5D）"
                          className="bp-input w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1 text-[10px] font-mono font-bold text-slate-600 dark:text-slate-300"
                        />
                      </div>
                      {/* System Font & Local Font File Selector */}
                      <div className="rounded-xl border border-slate-200/85 dark:border-slate-700/85 bg-slate-50/70 dark:bg-slate-800/45 p-2 space-y-2">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                            <TextTIcon className="h-3.5 w-3.5 text-[var(--accent-color)]" weight="bold" />
                            <span>铭牌字体</span>
                          </span>
                          <div className="flex items-center gap-1 min-w-0">
                            <span
                              className="max-w-[132px] truncate rounded bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 px-1.5 py-0.5 text-[10px] font-bold text-slate-700 dark:text-slate-200"
                              style={
                                parallaxFontFamily
                                  ? { fontFamily: `"${parallaxFontFamily}", sans-serif` }
                                  : undefined
                              }
                              title={parallaxCustomFontName || parallaxFontFamily || "默认机甲黑体"}
                            >
                              {parallaxCustomFontName || parallaxFontFamily || "默认机甲黑体"}
                            </span>
                            {parallaxFontFamily && (
                              <button
                                type="button"
                                onClick={() => {
                                  handleSelectSystemFontFamily("");
                                  setSystemFontHint(null);
                                }}
                                className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-200 hover:bg-rose-500 hover:text-white transition cursor-pointer"
                                title="恢复默认高达机甲字体"
                              >
                                <XIcon className="h-2.5 w-2.5" weight="bold" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Quick-pick curated presets */}
                        <div className="flex flex-wrap gap-1">
                          {PARALLAX_FONT_PRESETS.map((fp) => {
                            const active =
                              !parallaxCustomFontName &&
                              parallaxFontFamily.toLowerCase() === fp.id.toLowerCase();
                            return (
                              <button
                                key={fp.id || "default"}
                                type="button"
                                onClick={() => handleSelectSystemFontFamily(fp.id)}
                                style={fp.id ? { fontFamily: `"${fp.id}", sans-serif` } : undefined}
                                className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold transition cursor-pointer ${
                                  active
                                    ? "border-[var(--accent-color)] bg-[var(--accent-soft)] text-[var(--accent-color)]"
                                    : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-slate-300"
                                }`}
                              >
                                {fp.label}
                              </button>
                            );
                          })}
                        </div>

                        {/* Local OS Font Scanner + Local Font File Import */}
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={handleLoadSystemFonts}
                            disabled={isLoadingSystemFonts}
                            className="bp-btn gk-btn-secondary inline-flex h-7 items-center justify-center gap-1 rounded-lg px-2 text-[10px] font-bold cursor-pointer disabled:opacity-50"
                            title="读取当前电脑已安装的全部系统字体（Chrome / Edge / Arc 支持）"
                          >
                            {isLoadingSystemFonts ? (
                              <CircleNotchIcon className="h-3 w-3 animate-spin" />
                            ) : (
                              <TextTIcon className="h-3 w-3 text-[var(--accent-color)]" weight="bold" />
                            )}
                            <span className="truncate">
                              {systemFonts.length > 0
                                ? `${showSystemFontPicker ? "收起" : "展开"}系统字体 (${systemFonts.length})`
                                : "读取本机字体"}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => parallaxFontUploadRef.current?.click()}
                            className="bp-btn gk-btn-secondary inline-flex h-7 items-center justify-center gap-1 rounded-lg px-2 text-[10px] font-bold cursor-pointer"
                            title="从本地导入 .ttf / .otf / .woff2 字体文件（全浏览器通用，≤4MB 可随 .gkmix 分享）"
                          >
                            <UploadSimpleIcon className="h-3 w-3" weight="bold" />
                            <span className="truncate">导入字体文件</span>
                          </button>
                          <input
                            ref={parallaxFontUploadRef}
                            type="file"
                            accept=".ttf,.otf,.woff,.woff2,font/ttf,font/otf,font/woff,font/woff2"
                            onChange={handleUploadCustomFontFile}
                            className="hidden"
                          />
                        </div>

                        {/* Searchable System Font List + Direct OS Font Name Input */}
                        {showSystemFontPicker && (
                          <div className="space-y-1.5 pt-0.5">
                            <div className="relative">
                              <MagnifyingGlassIcon className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 h-3 w-3 text-slate-400" />
                              <input
                                type="text"
                                value={systemFontSearch}
                                onChange={(e) => setSystemFontSearch(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter" && systemFontSearch.trim()) {
                                    e.preventDefault();
                                    handleSelectSystemFontFamily(systemFontSearch.trim());
                                  }
                                }}
                                placeholder={
                                  systemFonts.length > 0
                                    ? "搜索系统字体或直接回车应用…"
                                    : "输入系统字体名（如 思源黑体 / Futura）回车应用"
                                }
                                className="bp-input w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-6 pr-12 py-1 text-[10px] font-semibold text-slate-800 dark:text-slate-100"
                              />
                              {systemFontSearch.trim() && (
                                <button
                                  type="button"
                                  onClick={() => handleSelectSystemFontFamily(systemFontSearch.trim())}
                                  className="absolute right-1 top-1/2 -translate-y-1/2 rounded bg-[var(--accent-color)] px-1.5 py-0.5 text-[9px] font-semibold text-white cursor-pointer"
                                >
                                  应用
                                </button>
                              )}
                            </div>

                            {systemFonts.length > 0 && (() => {
                              const kw = systemFontSearch.trim().toLowerCase();
                              const matched = kw
                                ? systemFonts.filter((f) => f.toLowerCase().includes(kw))
                                : systemFonts;
                              const visible = matched.slice(0, 80);
                              return (
                                <div className="max-h-36 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
                                  {visible.length === 0 ? (
                                    <div className="px-2.5 py-2 text-[10px] text-slate-400">
                                      未匹配到「{systemFontSearch}」，可点右侧“应用”直接尝试该字体名
                                    </div>
                                  ) : (
                                    visible.map((fam) => {
                                      const active =
                                        parallaxFontFamily.toLowerCase() === fam.toLowerCase();
                                      return (
                                        <button
                                          key={fam}
                                          type="button"
                                          onClick={() => handleSelectSystemFontFamily(fam)}
                                          className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 text-left transition cursor-pointer ${
                                            active
                                              ? "bg-[var(--accent-soft)] text-[var(--accent-color)]"
                                              : "hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
                                          }`}
                                        >
                                          <span
                                            className="truncate text-[11px] font-bold"
                                            style={{ fontFamily: `"${fam}", sans-serif` }}
                                          >
                                            {fam}
                                          </span>
                                          <span
                                            className="shrink-0 text-[10px] opacity-70"
                                            style={{ fontFamily: `"${fam}", sans-serif` }}
                                          >
                                            高达 Aa
                                          </span>
                                        </button>
                                      );
                                    })
                                  )}
                                  {matched.length > 80 && (
                                    <div className="px-2.5 py-1 text-[9px] text-slate-400 text-center">
                                      已显示前 80 / {matched.length} 款字体，请输入关键词筛选
                                    </div>
                                  )}
                                </div>
                              );
                            })()}
                          </div>
                        )}

                        {systemFontHint && (
                          <p className="text-[10px] font-semibold leading-snug text-slate-500 dark:text-slate-400">
                            {systemFontHint}
                          </p>
                        )}
                      </div>

                      <ToggleRow
                        label="前景悬浮油漆色卡条"
                        checked={parallaxShowSwatches}
                        onChange={setParallaxShowSwatches}
                        sub
                      />
                    </div>
                  )}
                </div>

                {/* C. 2.5D Depth, WebGL2 Point Light & Particle FX */}
                <div className="bp-subcard rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className={sectionTitle}>2.5D 景深与 WebGL2 打光</span>
                    <span className="font-mono text-[10px] font-bold text-slate-400">
                      {parallaxNormalLayer ? "3D NORMAL" : "SOBEL RELIEF"}
                    </span>
                  </div>

                  {/* Depth Strength */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                        视差景深强度
                      </span>
                      <span className="bp-badge rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums">
                        {parallaxDepth.toFixed(2)}x
                      </span>
                    </div>
                    <input
                      type="range"
                      aria-label="视差景深强度"
                      min={0.2}
                      max={1.6}
                      step={0.05}
                      value={parallaxDepth}
                      onChange={(e) => setParallaxDepth(parseFloat(e.target.value))}
                      className="bp-range-slider w-full accent-[var(--accent-color)] cursor-pointer"
                    />
                  </div>

                  {/* 3D Point Light Relight Strength */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                        实时 3D 点光源打光
                      </span>
                      <span className="bp-badge rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums">
                        {Math.round(parallaxRelight * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      aria-label="实时 3D 点光源打光"
                      min={0}
                      max={1}
                      step={0.05}
                      value={parallaxRelight}
                      onChange={(e) => setParallaxRelight(parseFloat(e.target.value))}
                      className="bp-range-slider w-full accent-[var(--accent-color)] cursor-pointer"
                    />
                  </div>

                  {/* Light Color Presets */}
                  <div className="grid grid-cols-4 gap-1.5">
                    {PARALLAX_LIGHT_PRESETS.map((lp) => {
                      const active =
                        parallaxLightColor.toLowerCase() === lp.hex.toLowerCase();
                      return (
                        <button
                          key={lp.id}
                          type="button"
                          onClick={() => setParallaxLightColor(lp.hex)}
                          className={`inline-flex items-center justify-center gap-1 rounded-lg border px-1.5 py-1 text-[10px] font-bold whitespace-nowrap cursor-pointer transition ${
                            active
                              ? "border-2 border-[var(--accent-color)] bg-[var(--accent-soft)] text-slate-900 dark:text-white"
                              : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                          }`}
                        >
                          <span
                            className="h-2.5 w-2.5 rounded-full border border-slate-400 shrink-0"
                            style={{ backgroundColor: lp.hex }}
                          />
                          <span>{lp.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Tilt Max */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                        3D 倾斜最大角度
                      </span>
                      <span className="bp-badge rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums">
                        {parallaxTiltMax}°
                      </span>
                    </div>
                    <input
                      type="range"
                      aria-label="3D 倾斜最大角度"
                      min={0}
                      max={24}
                      step={1}
                      value={parallaxTiltMax}
                      onChange={(e) => setParallaxTiltMax(parseInt(e.target.value, 10))}
                      className="bp-range-slider w-full accent-[var(--accent-color)] cursor-pointer"
                    />
                  </div>

                  {/* Atmospheric 3D Particles */}
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                      3D 氛围微粒特效
                    </span>
                    <div className="bp-segmented grid grid-cols-4 gap-1 p-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
                      {PARALLAX_PARTICLE_PRESETS.map((pp) => (
                        <button
                          key={pp.id}
                          type="button"
                          onClick={() => setParallaxParticles(pp.id)}
                          className={`${segItemClass(parallaxParticles === pp.id)} px-1 py-1 text-[10px]`}
                        >
                          {pp.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <ToggleRow
                    label="未悬停自动旋转展示浮雕"
                    hint="关闭时保持平放，仅鼠标悬停后展开 3D 悬浮景深与点光源"
                    checked={parallaxIdleSway}
                    onChange={setParallaxIdleSway}
                  />
                </div>
              </div>
            ) : stylePreset === "holo" ? (
              <div className="bp-subcard rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 space-y-3">
                <div className="flex items-center justify-between">
                  <span className={sectionTitle}>全息闪卡参数</span>
                  <span className="font-mono text-[10px] font-bold text-[var(--accent-color)]">
                    HOLO FOIL
                  </span>
                </div>

                {/* Holo Pattern Preset (8 presets) */}
                <div className="space-y-1">
                  <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                    全息镀膜纹理预设
                  </div>
                  <div className="bp-segmented bp-segmented-grid grid grid-cols-4 gap-1 p-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
                    {HOLO_PRESETS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setHoloPreset(p.id)}
                        className={`${segItemClass(
                          holoPreset === p.id
                        )} px-1.5 py-1.5 text-[11px] whitespace-nowrap`}
                        title={`${p.label} (${p.badge})`}
                      >
                        <span>{p.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Foil Metal Tint Swatches */}
                <div className="space-y-1">
                  <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                    金属底膜色调
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {HOLO_FOIL_COLORS.map((fc) => {
                      const active =
                        holoFoilColor.toLowerCase() === fc.color.toLowerCase();
                      return (
                        <button
                          key={fc.id}
                          type="button"
                          onClick={() => setHoloFoilColor(fc.color)}
                          className={`inline-flex items-center justify-center gap-1 rounded-lg border px-1.5 py-1.5 text-[11px] font-semibold whitespace-nowrap transition cursor-pointer ${
                            active
                              ? "border-2 border-[var(--accent-color)] bg-[var(--accent-soft)] text-slate-900 dark:text-white"
                              : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                          }`}
                        >
                          <span
                            className="h-2.5 w-2.5 rounded-full border border-slate-400 shrink-0"
                            style={{ backgroundColor: fc.color }}
                          />
                          <span>{fc.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Light / Dark Theme */}
                <div className="space-y-1">
                  <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                    闪卡底色主题
                  </div>
                  <div className="bp-segmented grid grid-cols-2 gap-1 p-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
                    <button
                      type="button"
                      onClick={() => setPosterTheme("light")}
                      className={segItemClass(posterTheme === "light")}
                    >
                      <SunIcon className="h-3.5 w-3.5" weight="bold" />
                      <span>幻彩珠光白</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPosterTheme("dark")}
                      className={segItemClass(posterTheme === "dark")}
                    >
                      <MoonIcon className="h-3.5 w-3.5" weight="bold" />
                      <span>黑曜闪卡黑</span>
                    </button>
                  </div>
                </div>

                {/* Spec Panel Position */}
                <div className="space-y-1">
                  <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                    信息栏位置
                  </div>
                  <div className="bp-segmented grid grid-cols-3 gap-1 p-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
                    {(
                      [
                        { id: "bottom", label: "下边" },
                        { id: "left", label: "左边" },
                        { id: "right", label: "右边" },
                      ] as Array<{ id: PosterLayoutPosition; label: string }>
                    ).map((pos) => (
                      <button
                        key={pos.id}
                        type="button"
                        onClick={() => setPosterLayout(pos.id)}
                        className={segItemClass(posterLayout === pos.id)}
                      >
                        {pos.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Holo Intensity Slider */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                      全息激光强度 (Intensity)
                    </span>
                    <span className="bp-badge rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                      {Math.round(holoIntensity * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    aria-label="全息激光强度"
                    min={0}
                    max={1}
                    step={0.05}
                    value={holoIntensity}
                    onChange={(e) => setHoloIntensity(parseFloat(e.target.value))}
                    className="bp-range-slider w-full accent-[var(--accent-color)] cursor-pointer"
                  />
                </div>

                {/* Holo Pattern Scale Slider */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                      全息纹理密度 (Scale)
                    </span>
                    <span className="bp-badge rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                      {holoScale.toFixed(1)}×
                    </span>
                  </div>
                  <input
                    type="range"
                    aria-label="全息纹理密度"
                    min={0.5}
                    max={2.5}
                    step={0.1}
                    value={holoScale}
                    onChange={(e) => setHoloScale(parseFloat(e.target.value))}
                    className="bp-range-slider w-full accent-[var(--accent-color)] cursor-pointer"
                  />
                </div>

                {/* Edge Sparkle & Frame Width */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                        边框碎钻闪光
                      </span>
                      <span className="font-mono text-[10px] font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                        {Math.round(holoEdgeSparkle * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      aria-label="边框碎钻闪光"
                      min={0}
                      max={1}
                      step={0.05}
                      value={holoEdgeSparkle}
                      onChange={(e) =>
                        setHoloEdgeSparkle(parseFloat(e.target.value))
                      }
                      className="bp-range-slider w-full accent-[var(--accent-color)] cursor-pointer"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                        闪卡金属边宽
                      </span>
                      <span className="font-mono text-[10px] font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                        {holoFrame.toFixed(1)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      aria-label="闪卡金属边宽"
                      min={0}
                      max={8}
                      step={0.5}
                      value={holoFrame}
                      onChange={(e) => setHoloFrame(parseFloat(e.target.value))}
                      className="bp-range-slider w-full accent-[var(--accent-color)] cursor-pointer"
                    />
                  </div>
                </div>

                {/* Specular Glare & 3D Tilt Max */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                        高光反光强度
                      </span>
                      <span className="font-mono text-[10px] font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                        {Math.round(holoGlare * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      aria-label="高光反光强度"
                      min={0}
                      max={1}
                      step={0.05}
                      value={holoGlare}
                      onChange={(e) => setHoloGlare(parseFloat(e.target.value))}
                      className="bp-range-slider w-full accent-[var(--accent-color)] cursor-pointer"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                        3D 悬停倾角
                      </span>
                      <span className="font-mono text-[10px] font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                        {holoTiltMax}°
                      </span>
                    </div>
                    <input
                      type="range"
                      aria-label="3D 悬停倾角"
                      min={0}
                      max={24}
                      step={1}
                      value={holoTiltMax}
                      onChange={(e) =>
                        setHoloTiltMax(parseInt(e.target.value, 10))
                      }
                      className="bp-range-slider w-full accent-[var(--accent-color)] cursor-pointer"
                    />
                  </div>
                </div>

                {/* Inner Card Corner Style & Radius */}
                <div className="space-y-1">
                  <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                    内部色卡与工序框边角
                  </div>
                  <div className="bp-segmented grid grid-cols-2 gap-1 p-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
                    <button
                      type="button"
                      onClick={() => setCornerStyle("rounded")}
                      className={segItemClass(cornerStyle === "rounded")}
                    >
                      <span>╭ 圆角弧度</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setCornerStyle("chamfer")}
                      className={segItemClass(cornerStyle === "chamfer")}
                    >
                      <span>╱ 机械倒角</span>
                    </button>
                  </div>
                </div>

                {/* Holo Toggles */}
                <div className="space-y-2 pt-0.5">
                  <ToggleRow
                    label="辉光阴影跟随色卡漆色"
                    hint="油漆色卡与工序卡光晕匹配对应油漆色值"
                    checked={shadowFollowsPaintColor}
                    onChange={setShadowFollowsPaintColor}
                  />
                  <ToggleRow
                    label="未悬停全息呼吸 (Idle)"
                    hint="无鼠标悬停时自动轻微呼吸摆动展示折射"
                    checked={holoIdle}
                    onChange={setHoloIdle}
                  />
                </div>
              </div>
            ) : (
              <div className="bp-subcard rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className={sectionTitle}>名片 UI 主题参数</span>
                  <span className="font-mono text-[10px] font-bold text-[var(--accent-color)]">
                    {getPosterUiStyleOption(posterUiStyle).badge}
                  </span>
                </div>

                {/* UI Style Picker (defaults to synced live web UI, freely switchable) */}
                {(() => {
                  const liveWebUi = loadUIStyle();
                  const isSyncedToWeb = posterUiStyle === liveWebUi;
                  return (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                          名片界面风格
                        </span>
                        {isSyncedToWeb ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-600 dark:text-emerald-400">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                            已同步当前网页
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleSelectPosterUiStyle(liveWebUi, false)}
                            className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[9px] font-semibold text-[var(--accent-color)] hover:opacity-85 transition cursor-pointer"
                            title="恢复与当前网页一致的 UI 风格"
                          >
                            <ArrowsClockwiseIcon className="h-2.5 w-2.5" weight="bold" />
                            <span>同步网页（{getPosterUiStyleOption(liveWebUi).shortLabel}）</span>
                          </button>
                        )}
                      </div>
                      <div className="bp-segmented bp-segmented-grid grid grid-cols-3 gap-1 p-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
                        {POSTER_UI_STYLE_OPTIONS.map((opt) => {
                          const active = posterUiStyle === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() =>
                                handleSelectPosterUiStyle(opt.id, opt.id !== liveWebUi)
                              }
                              title={`${opt.label} · ${opt.desc}`}
                              className={`${segItemClass(active)} px-1.5 py-1.5 text-[10.5px] whitespace-nowrap`}
                            >
                              <span>{opt.shortLabel}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                {/* Light / Dark Theme */}
                <div className="space-y-1">
                  <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                    名片底色主题
                  </div>
                  <div className="bp-segmented grid grid-cols-2 gap-1 p-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
                    <button
                      type="button"
                      onClick={() => setPosterTheme("light")}
                      className={segItemClass(posterTheme === "light")}
                    >
                      <SunIcon className="h-3.5 w-3.5" weight="bold" />
                      <span>浅色</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPosterTheme("dark")}
                      className={segItemClass(posterTheme === "dark")}
                    >
                      <MoonIcon className="h-3.5 w-3.5" weight="bold" />
                      <span>深色</span>
                    </button>
                  </div>
                </div>

                {/* Spec Panel Position */}
                <div className="space-y-1">
                  <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                    信息栏位置
                  </div>
                  <div className="bp-segmented grid grid-cols-3 gap-1 p-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
                    {(
                      [
                        { id: "bottom", label: "下边" },
                        { id: "left", label: "左边" },
                        { id: "right", label: "右边" },
                      ] as Array<{ id: PosterLayoutPosition; label: string }>
                    ).map((pos) => (
                      <button
                        key={pos.id}
                        type="button"
                        onClick={() => setPosterLayout(pos.id)}
                        className={segItemClass(posterLayout === pos.id)}
                      >
                        {pos.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Card Corner Style: Rounded vs Chamfer */}
                <div className="space-y-1">
                  <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                    卡片边角样式
                  </div>
                  <div className="bp-segmented grid grid-cols-2 gap-1 p-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
                    <button
                      type="button"
                      onClick={() => setCornerStyle("rounded")}
                      className={segItemClass(cornerStyle === "rounded")}
                    >
                      <span>╭ 圆角弧度</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setCornerStyle("chamfer")}
                      className={segItemClass(cornerStyle === "chamfer")}
                    >
                      <span>╱ 机械倒角</span>
                    </button>
                  </div>
                </div>

                {/* Corner Radius / Chamfer Size Slider */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                      {cornerStyle === "chamfer" ? "倒角切边大小" : "圆角弧度大小"}
                    </span>
                    <span className="bp-badge rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                      {cornerRadius}px
                    </span>
                  </div>
                  <input
                    type="range"
                    aria-label={cornerStyle === "chamfer" ? "倒角切边大小" : "圆角弧度大小"}
                    min={0}
                    max={28}
                    step={1}
                    value={cornerRadius}
                    onChange={(e) => setCornerRadius(parseInt(e.target.value, 10))}
                    className="bp-range-slider w-full accent-[var(--accent-color)] cursor-pointer"
                  />
                </div>

                {/* Offset Shadow Color Follows Assigned Paint */}
                <div className="space-y-2 pt-0.5">
                  <ToggleRow
                    label="阴影跟随色卡漆色"
                    hint="开启后卡片投影/光晕匹配指派的油漆色值"
                    checked={shadowFollowsPaintColor}
                    onChange={setShadowFollowsPaintColor}
                  />
                  <ToggleRow
                    label="动态流光扫描特效"
                    hint="开启卡片流光特效，支持导出短视频"
                    checked={enableEffectAnimation}
                    onChange={setEnableEffectAnimation}
                  />
                </div>
              </div>
            )}

            {/* 3. Export quality */}
            <div className="bp-subcard rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 space-y-2">
              <span className={sectionTitle}>导出画质</span>
              <div className="bp-segmented grid grid-cols-3 gap-1 p-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
                {QUALITY_OPTIONS.map((q) => (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setQualityMode(q.id)}
                    className={`${segItemClass(
                      qualityMode === q.id
                    )} flex-col leading-tight py-1.5`}
                  >
                    <span>{q.label}</span>
                    <span className="text-[9px] font-bold opacity-75">{q.sub}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* 4. Content visibility (Wireframe & Holo) */}
            {stylePreset !== "parallax" && (
            <div className="bp-subcard rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 space-y-2">
              <span className={`${sectionTitle} block pb-0.5`}>卡片内容显示</span>
              <ToggleRow
                label="使用的油漆"
                hint={`${part.nodes.length} 款 · 明暗三阶色卡`}
                checked={showPaintsSection}
                onChange={setShowPaintsSection}
              />
              {showPaintsSection && (
                <ToggleRow
                  label="显示油漆瓶缩略图"
                  checked={showPaintThumbs}
                  onChange={setShowPaintThumbs}
                  sub
                />
              )}
              <ToggleRow
                label="涂装工序"
                hint={`${part.steps.length} 步 · 工作流卡片`}
                checked={showStepsFlowchart}
                onChange={setShowStepsFlowchart}
              />
              <ToggleRow
                label="二维码数字名片"
                hint="工程信息 + 扫码还原"
                checked={showQrCard}
                onChange={setShowQrCard}
              />
              {showQrCard && (
                <ToggleRow
                  label="附带网页宣传二维码"
                  checked={showPromoQr}
                  onChange={setShowPromoQr}
                  sub
                />
              )}
              {!showQrCard && (
                <p className="px-1 pt-1 text-[10px] leading-snug text-slate-400">
                  隐藏二维码后，导出 PNG 仍内嵌工程数据，可在 GKMixer 中直接导入还原。
                </p>
              )}
            </div>
            )}
          </aside>
        </div>

        {/* Footer */}
        <div className="bp-top-divider flex flex-wrap items-center justify-between gap-2 px-4 py-3 shrink-0 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={handleCopyPayload}
            className="bp-btn gk-btn-secondary inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs font-semibold text-slate-700 dark:text-slate-100 hover:bg-slate-100 transition cursor-pointer"
            title="复制 gkm1: 工程码字符串"
          >
            <MorphStateIcon
              active={copiedCode}
              idle={<CopyIcon className="h-4 w-4" weight="bold" />}
              done={<CheckIcon className="h-4 w-4 text-emerald-600 dark:text-emerald-400" weight="bold" />}
            />
            <span className={copiedCode ? "text-emerald-600 dark:text-emerald-400" : ""}>
              {copiedCode ? "已复制工程码" : "复制 gkm1 工程码"}
            </span>
          </button>
          <div className="flex flex-wrap items-center gap-2">
            {stylePreset === "parallax" && (
              <button
                type="button"
                onClick={handleExportParallaxHtml}
                disabled={!parallaxBaseArtSrc || Boolean(parallaxBusyTask)}
                className="bp-btn gk-btn-secondary inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-indigo-400/50 bg-indigo-50 dark:bg-indigo-950/60 px-3.5 text-xs font-semibold text-indigo-700 dark:text-indigo-200 disabled:opacity-40 transition cursor-pointer"
                title="导出单文件离线可交互 2.5D 视差卡片（支持鼠标/触控/陀螺仪与点光源开关）"
              >
                <GlobeIcon className="h-4 w-4 text-indigo-600 dark:text-indigo-300" weight="bold" />
                <span>导出 3D 交互卡片 (.html)</span>
              </button>
            )}
            {(stylePreset === "parallax" || stylePreset === "holo" || enableEffectAnimation) && (
              <button
                type="button"
                onClick={handleExportAnimatedVideo}
                disabled={
                  (stylePreset === "parallax" ? !parallaxBaseArtSrc : !posterDataUrl || isGenerating) ||
                  isRecordingVideo
                }
                className="bp-btn gk-btn-secondary inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-amber-50 dark:bg-amber-950/60 px-3.5 text-xs font-semibold text-amber-800 dark:text-amber-200 disabled:opacity-40 transition cursor-pointer"
                title="将当前带动态特效的名片录制导出为 4秒 动态视频"
              >
                <FilmStripIcon className="h-4 w-4 text-amber-600" weight="bold" />
                <span>
                  {isRecordingVideo
                    ? stylePreset === "parallax"
                      ? "正在录制 2.5D 视差视频…"
                      : "正在录制全息特效视频…"
                    : stylePreset === "parallax"
                    ? "导出 2.5D 视差视频 (4s)"
                    : stylePreset === "holo"
                    ? "导出全息闪卡视频 (4s)"
                    : "导出特效视频 (4s)"}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={handleCopyShareWebLink}
              disabled={
                (stylePreset === "parallax" ? !parallaxBaseArtSrc : !posterDataUrl || isGenerating) ||
                isCreatingShareLink
              }
              className="bp-btn gk-btn-secondary inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-coral/50 bg-coral/10 px-3.5 text-xs font-semibold text-coral hover:bg-coral/15 disabled:opacity-40 transition cursor-pointer"
              title="生成带 OG 预览图的站内分享链接（首次分享赠 +5 AI 灵感点）"
            >
              {isCreatingShareLink ? (
                <CircleNotchIcon className="h-4 w-4 animate-spin" />
              ) : (
                <MorphStateIcon
                  active={Boolean(shareLinkToast)}
                  idle={<LinkSimpleIcon className="h-4 w-4" weight="bold" />}
                  done={<CheckIcon className="h-4 w-4 text-emerald-600 dark:text-emerald-400" weight="bold" />}
                />
              )}
              <span className={shareLinkToast ? "text-emerald-600 dark:text-emerald-400" : ""}>
                {shareLinkToast
                  ? "已复制分享链接"
                  : isCreatingShareLink
                  ? "生成分享链接…"
                  : "复制分享链接 (+5点)"}
              </span>
            </button>
            <button
              type="button"
              onClick={handleSharePoster}
              disabled={stylePreset === "parallax" ? !parallaxBaseArtSrc : !posterDataUrl || isGenerating}
              className="bp-btn gk-btn-secondary inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 text-xs font-semibold text-slate-700 dark:text-slate-100 disabled:opacity-40 transition cursor-pointer"
            >
              <ShareNetworkIcon className="h-4 w-4" weight="bold" />
              <span>系统分享</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadPoster}
              disabled={stylePreset === "parallax" ? !parallaxBaseArtSrc : !posterDataUrl || isGenerating}
              className="bp-btn gk-btn-primary inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-900 bg-accent px-4 text-xs font-semibold text-white disabled:opacity-40 transition cursor-pointer"
            >
              <DownloadSimpleIcon className="h-4 w-4" weight="bold" />
              <span>
                {stylePreset === "parallax"
                  ? "保存 2.5D 快照 PNG"
                  : `保存 PNG（${posterDimensions.w}px）`}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProjectSharePosterModal;

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, useIsPresent, useReducedMotion } from "motion/react";

const clearDetailFabIdentityTransform = (
  latest: { scale?: string | number; x?: string | number; y?: string | number },
  generated: string
) => {
  const scaleNum =
    typeof latest.scale === "number" ? latest.scale : Number(latest.scale ?? 1);
  const xNum =
    typeof latest.x === "number" ? latest.x : parseFloat(String(latest.x ?? 0)) || 0;
  const yNum =
    typeof latest.y === "number" ? latest.y : parseFloat(String(latest.y ?? 0)) || 0;
  if (Math.abs(scaleNum - 1) < 0.0005 && Math.abs(xNum) < 0.1 && Math.abs(yNum) < 0.1) {
    return "none";
  }
  return generated;
};
import {
  CatalogPaint,
  ColorData,
  FloatingSwatchNode,
  Language,
  PaintingStep,
  PaintProject,
  PaletteCategory,
  PartCanvas,
} from "../types";
import { GlisseClearWrapper } from "./GlisseGlassBox";
import { ExtractMarkerOverlay } from "./ExtractMarkerOverlay";
import { ProjectAnnotatedCanvas } from "./ProjectAnnotatedCanvas";
import { SwatchEditorModal } from "./SwatchEditorModal";
import { PaintingStepBuilderView } from "./PaintingStepBuilderView";
import {
  ProjectSharePosterModal,
  type PosterStylePreset,
} from "./ProjectSharePosterModal";
import { LightnessAndChromaModule } from "./ChromaStudioPanel";
import { NearestMatchesModule } from "./BrandMatchPanel";
import { PartsChecklistWorkbench } from "./partsChecklist/PartsChecklistWorkbench";
import {
  AiPaintStudioPanel,
  AiLiveComparisonStage,
  AiStyleRefDock,
  type AiLiveStageState,
} from "./aiStudio/AiPaintStudioPanel";
import PaintBottleHover from "./PaintBottleHover";
import { computeChecklistStats, createEmptyChecklist } from "../utils/partsChecklist";
import { colorsToFloatingNodes, floatingNodesToColors } from "../utils/projectStore";
import {
  createCoverThumbnail,
  exportGKMixArchive,
  inferStepsFromNodes,
} from "../utils/projectSharing";
import { localizedBrand } from "../utils/paintCatalog";
import { computeBrandTintRecipe } from "../utils/brandTintRecipe";
import { getContrastColor } from "../utils/colorUtils";
import { exportAnnotatedImage } from "../utils/exportAnnotatedImage";
import { SwatchSettings } from "../utils/swatchLayout";
import {
  isValidImageSrc,
  reconstructCompositeFromSession,
  resolvePartImageSrc,
} from "../utils/studioSession";
import {
  ArrowLeftIcon,
  CaretLeftIcon,
  CaretRightIcon,
  CaretDownIcon,
  DotsThreeIcon,
  FolderIcon,
  SlidersHorizontalIcon,
  QrCodeIcon,
  DownloadSimpleIcon,
  PlusIcon,
  TrashIcon,
  PencilSimpleIcon,
  PaletteIcon,
  ListChecksIcon,
  PuzzlePieceIcon,
  ImageSquareIcon,
  CheckIcon,
  CheckCircle as CheckCircleIcon,
  PaintBrush as PaintBrushIcon,
  PushPin as PushPinIcon,
  SidebarSimple as SidebarSimpleIcon,
  ArrowsLeftRight as ArrowsLeftRightIcon,
  DotsSixVertical as DotsSixVerticalIcon,
  Eye as EyeIcon,
  EyeSlash as EyeSlashIcon,
  ArrowUp as ArrowUpIcon,
  ArrowDown as ArrowDownIcon,
  ArrowsOutSimpleIcon,
  ArrowsInSimpleIcon,
  ExportIcon,
  SparkleIcon,
  MagicWandIcon,
  ArrowCounterClockwiseIcon,
} from "@phosphor-icons/react";

interface PaintProjectDetailViewProps {
  project: PaintProject;
  categories: PaletteCategory[];
  onChangeCategories?: React.Dispatch<React.SetStateAction<PaletteCategory[]>>;
  catalogPaints: CatalogPaint[];
  swatchSettings: SwatchSettings;
  onUpdateSwatchSettings: (updater: (prev: SwatchSettings) => SwatchSettings) => void;
  onUpdateProject: (
    updated: PaintProject | ((prev: PaintProject) => PaintProject)
  ) => void;
  onDeleteProject: (projectId: string) => void;
  onBack: () => void;
  onSendImageToColoring?: (
    imageUrl: string,
    label?: string,
    resumeExisting?: boolean,
    resumeRef?: { projectId: string; partId: string }
  ) => void;
  isWideMode?: boolean;
  onToggleWideMode?: () => void;
  isMobileTopBarHidden?: boolean;
  lang: Language;
}

export const PaintProjectDetailView: React.FC<PaintProjectDetailViewProps> = ({
  project,
  categories,
  onChangeCategories,
  catalogPaints,
  swatchSettings,
  onUpdateSwatchSettings,
  onUpdateProject,
  onDeleteProject,
  onBack,
  onSendImageToColoring,
  isWideMode = false,
  onToggleWideMode,
  isMobileTopBarHidden = false,
  lang,
}) => {
  const isPresent = useIsPresent();
  const prefersReducedMotion = useReducedMotion();
  const [activePartIndex, setActivePartIndex] = useState<number>(() => {
    const raw = project.lastActivePartIndex ?? 0;
    return Math.min(Math.max(0, raw), Math.max(0, project.parts.length - 1));
  });

  // Customizable Detail Sub-Tabs (drag-reorder + hide/show, persisted locally)
  type DetailSubTabId = "ai" | "steps" | "checklist" | "paints";
  const DEFAULT_DETAIL_TAB_ORDER: DetailSubTabId[] = ["ai", "steps", "checklist", "paints"];
  const [detailTabsConfig, setDetailTabsConfig] = useState<{
    order: DetailSubTabId[];
    hidden: DetailSubTabId[];
  }>(() => {
    const fallback = { order: [...DEFAULT_DETAIL_TAB_ORDER], hidden: [] as DetailSubTabId[] };
    if (typeof window === "undefined") return fallback;
    try {
      const raw = localStorage.getItem("gk_project_detail_tabs_v1");
      if (!raw) return fallback;
      const parsed = JSON.parse(raw) as { order?: string[]; hidden?: string[] };
      const valid = new Set<DetailSubTabId>(DEFAULT_DETAIL_TAB_ORDER);
      const seen = new Set<DetailSubTabId>();
      const order: DetailSubTabId[] = [];
      if (Array.isArray(parsed.order)) {
        for (const id of parsed.order) {
          if (valid.has(id as DetailSubTabId) && !seen.has(id as DetailSubTabId)) {
            seen.add(id as DetailSubTabId);
            order.push(id as DetailSubTabId);
          }
        }
      }
      for (const id of DEFAULT_DETAIL_TAB_ORDER) {
        if (!seen.has(id)) order.push(id);
      }
      const hiddenSet = new Set<DetailSubTabId>();
      if (Array.isArray(parsed.hidden)) {
        for (const id of parsed.hidden) {
          if (valid.has(id as DetailSubTabId)) hiddenSet.add(id as DetailSubTabId);
        }
      }
      if (hiddenSet.size >= order.length) hiddenSet.delete(order[0]);
      return { order, hidden: [...hiddenSet] };
    } catch {
      return fallback;
    }
  });
  const updateDetailTabsConfig = useCallback(
    (next: { order: DetailSubTabId[]; hidden: DetailSubTabId[] }) => {
      setDetailTabsConfig(next);
      try {
        localStorage.setItem("gk_project_detail_tabs_v1", JSON.stringify(next));
      } catch {}
    },
    []
  );
  const [showDetailTabConfig, setShowDetailTabConfig] = useState<boolean>(false);
  const [draggingDetailTab, setDraggingDetailTab] = useState<DetailSubTabId | null>(null);
  const [dragOverDetailTab, setDragOverDetailTab] = useState<DetailSubTabId | null>(null);
  const detailTabConfigRef = useRef<HTMLDivElement | null>(null);

  const [detailSubTab, setDetailSubTab] = useState<DetailSubTabId>(() => {
    const hiddenSet = new Set<DetailSubTabId>(detailTabsConfig.hidden);
    return detailTabsConfig.order.find((t) => !hiddenSet.has(t)) || "ai";
  });
  const [isChecklistExpanded, setIsChecklistExpanded] = useState<boolean>(false);
  const [isPreviewCollapsed, setIsPreviewCollapsed] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("gk_project_preview_collapsed_v1") === "1";
  });
  const [projectSidebarWidth, setProjectSidebarWidth] = useState<number>(() => {
    if (typeof window === "undefined") return 440;
    const saved = parseInt(localStorage.getItem("gk_project_sidebar_width_v1") || "", 10);
    return Number.isFinite(saved) && saved >= 300 && saved <= 620 ? saved : 440;
  });
  const [isProjectLeftPeeking, setIsProjectLeftPeeking] = useState<boolean>(false);
  const [isResizingProjectSidebar, setIsResizingProjectSidebar] = useState<boolean>(false);
  const [projectFloatingTop, setProjectFloatingTop] = useState<number>(152);
  const [projectDockedTop, setProjectDockedTop] = useState<number>(56);
  const [isProjectSidebarTopFilled, setIsProjectSidebarTopFilled] = useState<boolean>(false);
  const projectSidebarRef = useRef<HTMLDivElement | null>(null);
  const projectTopBarRef = useRef<HTMLDivElement | null>(null);
  const subTabBarRef = useRef<HTMLDivElement | null>(null);
  const projectPeekCloseTimerRef = useRef<number | null>(null);
  const projectTopFilledRef = useRef<boolean>(false);

  const [stageBackdrop, setStageBackdrop] = useState<"light" | "neutral" | "dark">(() => {
    if (typeof window === "undefined") return "light";
    const saved = localStorage.getItem("gk_project_stage_backdrop_v1");
    return saved === "neutral" || saved === "dark" ? saved : "light";
  });
  const handleChangeStageBackdrop = (next: "light" | "neutral" | "dark") => {
    setStageBackdrop(next);
    try {
      localStorage.setItem("gk_project_stage_backdrop_v1", next);
    } catch {}
  };

  const cancelProjectPeekClose = useCallback(() => {
    if (projectPeekCloseTimerRef.current !== null) {
      window.clearTimeout(projectPeekCloseTimerRef.current);
      projectPeekCloseTimerRef.current = null;
    }
  }, []);

  const syncProjectFloatingTop = useCallback(() => {
    const headerEl =
      typeof document !== "undefined"
        ? document.querySelector<HTMLElement>(".gk-app-header")
        : null;
    const headerBottom =
      headerEl && headerEl.getBoundingClientRect().height > 0
        ? Math.max(0, Math.round(headerEl.getBoundingClientRect().bottom))
        : 0;
    const filledTop = headerBottom > 0 ? headerBottom + 8 : 10;
    const restTop = headerBottom > 0 ? headerBottom + 16 : 56;

    // Measure the Project Top Action Bar directly above the 2-column split (fallback to subTabBar)
    const anchorEl = projectTopBarRef.current || subTabBarRef.current;
    let nextFloatingTop = filledTop;
    let nextTopFilled = projectTopFilledRef.current;

    if (anchorEl) {
      const rect = anchorEl.getBoundingClientRect();
      if (rect.height > 0) {
        if (rect.bottom > filledTop) {
          nextFloatingTop = Math.round(rect.bottom + 8);
        }
        // Hysteresis prevents flicker near the trigger boundary:
        // as soon as the top project bar scrolls out of view, smoothly glide the left sidebar up to fill the top.
        if (!projectTopFilledRef.current && rect.bottom <= filledTop + 14) {
          nextTopFilled = true;
        } else if (projectTopFilledRef.current && rect.bottom > filledTop + 34) {
          nextTopFilled = false;
        }
      }
    } else {
      const scrollY = typeof window !== "undefined" ? window.scrollY : 0;
      nextTopFilled = scrollY > 40;
    }

    projectTopFilledRef.current = nextTopFilled;
    const nextDockedTop = nextTopFilled ? filledTop : restTop;

    setProjectFloatingTop((prev) => (prev === nextFloatingTop ? prev : nextFloatingTop));
    setProjectDockedTop((prev) => (prev === nextDockedTop ? prev : nextDockedTop));
    setIsProjectSidebarTopFilled((prev) => (prev === nextTopFilled ? prev : nextTopFilled));
  }, []);

  const openProjectLeftPeek = useCallback(() => {
    cancelProjectPeekClose();
    syncProjectFloatingTop();
    setIsProjectLeftPeeking(true);
  }, [cancelProjectPeekClose, syncProjectFloatingTop]);

  const scheduleProjectLeftPeekClose = useCallback(() => {
    cancelProjectPeekClose();
    if (isResizingProjectSidebar) return;
    const activeEl = document.activeElement;
    if (
      activeEl &&
      projectSidebarRef.current &&
      projectSidebarRef.current.contains(activeEl) &&
      (activeEl.tagName === "INPUT" || activeEl.tagName === "TEXTAREA")
    ) {
      return;
    }
    projectPeekCloseTimerRef.current = window.setTimeout(() => {
      setIsProjectLeftPeeking(false);
      projectPeekCloseTimerRef.current = null;
    }, 220);
  }, [cancelProjectPeekClose, isResizingProjectSidebar]);

  const togglePreviewCollapsed = useCallback(() => {
    cancelProjectPeekClose();
    setIsPreviewCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("gk_project_preview_collapsed_v1", next ? "1" : "0");
      } catch {}
      setIsProjectLeftPeeking(false);
      return next;
    });
  }, [cancelProjectPeekClose]);

  const startProjectSidebarResize = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      cancelProjectPeekClose();
      const startX = e.clientX;
      const startW = projectSidebarWidth;
      setIsResizingProjectSidebar(true);
      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";

      let latestW = startW;
      const onMove = (ev: PointerEvent) => {
        const nextW = Math.max(300, Math.min(620, Math.round(startW + (ev.clientX - startX))));
        latestW = nextW;
        setProjectSidebarWidth(nextW);
      };
      const onUp = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onUp);
        setIsResizingProjectSidebar(false);
        document.body.style.cursor = "";
        document.body.style.userSelect = "";
        try {
          localStorage.setItem("gk_project_sidebar_width_v1", String(latestW));
        } catch {}
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
    },
    [cancelProjectPeekClose, projectSidebarWidth]
  );

  useEffect(() => {
    if (!showDetailTabConfig) return;
    const onPointerDown = (e: PointerEvent) => {
      if (detailTabConfigRef.current && !detailTabConfigRef.current.contains(e.target as Node)) {
        setShowDetailTabConfig(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowDetailTabConfig(false);
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [showDetailTabConfig]);

  useEffect(() => {
    if (detailSubTab === "checklist") return;
    let rafId = 0;
    const scheduleSync = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        syncProjectFloatingTop();
      });
    };
    scheduleSync();
    const onScroll = (ev: Event) => {
      const target = ev.target as Node | null;
      if (target && projectSidebarRef.current && projectSidebarRef.current.contains(target)) return;
      scheduleSync();
    };
    window.addEventListener("resize", scheduleSync, { passive: true });
    document.addEventListener("scroll", onScroll, { passive: true, capture: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", scheduleSync);
      document.removeEventListener("scroll", onScroll, true);
    };
  }, [isPreviewCollapsed, detailSubTab, syncProjectFloatingTop]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (detailSubTab === "checklist") return;
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key === "\\") {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA") return;
        e.preventDefault();
        togglePreviewCollapsed();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [detailSubTab, togglePreviewCollapsed]);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [showCategoryMenu, setShowCategoryMenu] = useState<boolean>(false);
  const [newCategoryDraft, setNewCategoryDraft] = useState<string>("");
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [editingCategoryName, setEditingCategoryName] = useState<string>("");
  const [showMoreMenu, setShowMoreMenu] = useState<boolean>(false);
  const [showExportFabMenu, setShowExportFabMenu] = useState<boolean>(false);
  const [isSwatchEditorOpen, setIsSwatchEditorOpen] = useState<boolean>(false);
  const [isPosterModalOpen, setIsPosterModalOpen] = useState<boolean>(false);
  const [posterInitialStyle, setPosterInitialStyle] = useState<PosterStylePreset>("wireframe");
  const [parallaxSourceOverride, setParallaxSourceOverride] = useState<string | null>(null);
  const [aiLiveStage, setAiLiveStage] = useState<AiLiveStageState | null>(null);
  const [isEditingTitle, setIsEditingTitle] = useState<boolean>(false);
  const [titleInput, setTitleInput] = useState<string>(project.title);
  const [isEditingPartName, setIsEditingPartName] = useState<boolean>(false);
  const [partNameInput, setPartNameInput] = useState<string>("");
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const addPartFileRef = useRef<HTMLInputElement>(null);
  const touchStartXRef = useRef<number | null>(null);

  const safePartIdx = Math.min(
    Math.max(0, activePartIndex),
    Math.max(0, project.parts.length - 1)
  );
  const activePart: PartCanvas | undefined = project.parts[safePartIdx];
  const activePartImageSrc = useMemo(() => resolvePartImageSrc(activePart), [activePart]);

  // Self-heal corrupted sourceImageDataUrl (e.g. if an older save accidentally passed a SyntheticEvent)
  useEffect(() => {
    if (!activePart || isValidImageSrc(activePart.sourceImageDataUrl) || !activePart.studioSession) {
      return;
    }
    let cancelled = false;
    reconstructCompositeFromSession(activePart.studioSession).then((repairedUrl) => {
      if (cancelled || !repairedUrl) return;
      onUpdateProject((prev) => ({
        ...prev,
        coverImageDataUrl: isValidImageSrc(prev.coverImageDataUrl)
          ? prev.coverImageDataUrl
          : repairedUrl,
        parts: prev.parts.map((pt) =>
          pt.id === activePart.id ? { ...pt, sourceImageDataUrl: repairedUrl } : pt
        ),
        updatedAt: Date.now(),
      }));
    });
    return () => {
      cancelled = true;
    };
  }, [activePart, onUpdateProject]);

  useEffect(() => {
    setTitleInput(project.title);
  }, [project.title]);

  // Sync active part index whenever switching to a different project (including right after importing .gkmix)
  useEffect(() => {
    const nextIdx = Math.min(
      Math.max(0, project.lastActivePartIndex ?? 0),
      Math.max(0, project.parts.length - 1)
    );
    setActivePartIndex(nextIdx);
    setParallaxSourceOverride(null);
  }, [project.id]);

  // Clear temporary AI parallax override whenever switching parts inside the project
  useEffect(() => {
    setParallaxSourceOverride(null);
  }, [activePartIndex]);

  useEffect(() => {
    if (activePart) {
      setPartNameInput(activePart.partName);
      if (
        !selectedNodeId ||
        !activePart.nodes.some((n) => n.id === selectedNodeId)
      ) {
        setSelectedNodeId(activePart.nodes[0]?.id || null);
      }
    }
  }, [activePart, selectedNodeId]);

  const partColors: ColorData[] = useMemo(() => {
    if (!activePart) return [];
    return floatingNodesToColors(activePart.nodes, catalogPaints);
  }, [activePart, catalogPaints]);

  const selectedNode: FloatingSwatchNode | null = useMemo(() => {
    if (!activePart || activePart.nodes.length === 0) return null;
    return (
      activePart.nodes.find((n) => n.id === selectedNodeId) ||
      activePart.nodes[0]
    );
  }, [activePart, selectedNodeId]);

  const checklistStats = useMemo(
    () =>
      computeChecklistStats(
        project.partsChecklist ?? createEmptyChecklist(project.title)
      ),
    [project.partsChecklist, project.title]
  );

  const currentCategory = categories.find((c) => c.id === project.categoryId);

  const updateActivePart = (
    updater: (part: PartCanvas) => PartCanvas,
    coverOverride?: string
  ) => {
    if (!activePart) return;
    onUpdateProject((prevProj) => {
      const idxToUpdate = Math.min(
        Math.max(0, activePartIndex),
        Math.max(0, prevProj.parts.length - 1)
      );
      const nextParts = prevProj.parts.map((p, idx) =>
        idx === idxToUpdate ? updater(p) : p
      );
      const shouldSyncCover =
        Boolean(coverOverride) && !prevProj.customCoverImageDataUrl && idxToUpdate === 0;
      return {
        ...prevProj,
        coverImageDataUrl: shouldSyncCover ? coverOverride : prevProj.coverImageDataUrl,
        updatedAt: Date.now(),
        parts: nextParts,
      };
    });
  };

  const handleUpdateColorsFromEditor = (
    updater: (prev: ColorData[]) => ColorData[]
  ) => {
    updateActivePart((part) => {
      const currentColors = floatingNodesToColors(part.nodes, catalogPaints);
      const nextColors = updater(currentColors);
      const nextNodes = colorsToFloatingNodes(nextColors);
      return {
        ...part,
        nodes: nextNodes.map((n) => {
          const prevNode = part.nodes.find((pn) => pn.id === n.id);
          return prevNode
            ? {
                ...n,
                basePaintHex: prevNode.basePaintHex,
                tintBadgeText: prevNode.tintBadgeText,
                recipeSummary: prevNode.recipeSummary,
              }
            : n;
        }),
      };
    });
  };

  const handleReplaceNodePaint = (newPaint: CatalogPaint) => {
    if (!selectedNode) return;
    updateActivePart((part) => ({
      ...part,
      nodes: part.nodes.map((n) =>
        n.id === selectedNode.id
          ? {
              ...n,
              paintBrand: newPaint.brand,
              paintCode: newPaint.code,
              paintName: newPaint.name,
              hex: newPaint.hex.toUpperCase(),
            }
          : n
      ),
    }));
  };

  const handleChangeCategory = (catId: string | null) => {
    setShowCategoryMenu(false);
    setEditingCategoryId(null);
    onUpdateProject((prev) => ({
      ...prev,
      categoryId: catId,
      updatedAt: Date.now(),
    }));
  };

  const handleQuickAddCategory = () => {
    const clean = newCategoryDraft.trim();
    if (!clean || !onChangeCategories) return;
    const created: PaletteCategory = {
      id: `cat-${Date.now().toString(36)}`,
      name: clean,
      createdAt: Date.now(),
    };
    onChangeCategories((prev) => [...prev, created]);
    setNewCategoryDraft("");
    onUpdateProject((prev) => ({
      ...prev,
      categoryId: created.id,
      updatedAt: Date.now(),
    }));
    setToastMessage(`已新建分类「${clean}」并归入当前工程`);
    setTimeout(() => setToastMessage(null), 2400);
  };

  const handleQuickRenameCategory = (catId: string) => {
    const clean = editingCategoryName.trim();
    setEditingCategoryId(null);
    if (!clean || !onChangeCategories) return;
    onChangeCategories((prev) =>
      prev.map((c) => (c.id === catId ? { ...c, name: clean } : c))
    );
  };

  const handleQuickDeleteCategory = (catId: string) => {
    if (!onChangeCategories) return;
    onChangeCategories((prev) => prev.filter((c) => c.id !== catId));
    if (project.categoryId === catId) {
      onUpdateProject((prev) => ({
        ...prev,
        categoryId: null,
        updatedAt: Date.now(),
      }));
    }
  };

  const handleSaveTitle = () => {
    setIsEditingTitle(false);
    if (titleInput.trim() && titleInput.trim() !== project.title) {
      onUpdateProject({
        ...project,
        title: titleInput.trim(),
        updatedAt: Date.now(),
      });
    }
  };

  const handleSavePartName = () => {
    setIsEditingPartName(false);
    if (partNameInput.trim() && activePart && partNameInput.trim() !== activePart.partName) {
      updateActivePart((part) => ({
        ...part,
        partName: partNameInput.trim(),
      }));
    }
  };

  const handlePersistUploadedBaseImage = async (
    imageDataUrl: string,
    fileName?: string
  ) => {
    const now = Date.now();
    const thumb = (await createCoverThumbnail(imageDataUrl)) || imageDataUrl;
    const cleanName = (fileName || "").replace(/\.[^.]+$/, "").trim();
    let createdIdx = 0;
    onUpdateProject((prev) => {
      const nextPartName = cleanName || `零件 ${prev.parts.length + 1}`;
      const newPart: PartCanvas = {
        id: `part-${now}`,
        partName: nextPartName,
        sourceImageDataUrl: imageDataUrl,
        nodes: [],
        steps: inferStepsFromNodes([]),
        createdAt: now,
      };
      const nextParts = [...prev.parts, newPart];
      createdIdx = nextParts.length - 1;
      return {
        ...prev,
        coverImageDataUrl: prev.coverImageDataUrl || thumb,
        updatedAt: now,
        parts: nextParts,
      };
    });
    setActivePartIndex(createdIdx);
    setToastMessage("已将上传图片保存为工程零件底图（退出后也会持久保留）");
    setTimeout(() => setToastMessage(null), 2600);
  };

  const handleAddNewPartImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== "string") return;
      await handlePersistUploadedBaseImage(reader.result, file.name);
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleDeleteCurrentPart = () => {
    if (project.parts.length <= 1) {
      onDeleteProject(project.id);
      return;
    }
    const nextParts = project.parts.filter((_, idx) => idx !== safePartIdx);
    onUpdateProject({
      ...project,
      updatedAt: Date.now(),
      parts: nextParts,
    });
    setActivePartIndex(Math.max(0, safePartIdx - 1));
    setShowMoreMenu(false);
  };

  const handleApplyAiReplaceCoverAndPart = async (
    imageDataUrl: string,
    appliedLabel: string
  ) => {
    const now = Date.now();
    const thumb = (await createCoverThumbnail(imageDataUrl)) || imageDataUrl;
    onUpdateProject((prev) => {
      if (prev.parts.length === 0 || !activePart) {
        const firstPart: PartCanvas = {
          id: `part-ai-${now}`,
          partName: appliedLabel || "AI 涂装效果图",
          sourceImageDataUrl: imageDataUrl,
          aiLastAppliedLabel: appliedLabel,
          nodes: [],
          steps: [],
          createdAt: now,
        };
        return {
          ...prev,
          coverImageDataUrl: thumb,
          customCoverImageDataUrl: imageDataUrl,
          partsChecklist: prev.partsChecklist
            ? {
                ...prev.partsChecklist,
                coverImageDataUrl: imageDataUrl,
                updatedAt: now,
              }
            : prev.partsChecklist,
          parts: [firstPart],
          updatedAt: now,
        };
      }
      const targetId = activePart.id;
      const nextParts = prev.parts.map((pt) => {
        if (pt.id !== targetId) return pt;
        return {
          ...pt,
          originalBeforeAiImageDataUrl:
            pt.originalBeforeAiImageDataUrl || pt.sourceImageDataUrl,
          sourceImageDataUrl: imageDataUrl,
          aiLastAppliedLabel: appliedLabel,
        };
      });
      return {
        ...prev,
        coverImageDataUrl: thumb,
        customCoverImageDataUrl: imageDataUrl,
        partsChecklist: prev.partsChecklist
          ? {
              ...prev.partsChecklist,
              coverImageDataUrl: imageDataUrl,
              updatedAt: now,
            }
          : prev.partsChecklist,
        parts: nextParts,
        updatedAt: now,
      };
    });
    setToastMessage("已将 AI 效果图设为当前色卡与取件表底图（可随时还原原图）");
    setTimeout(() => setToastMessage(null), 2800);
  };

  const handleAppendAiNewPart = async (
    imageDataUrl: string,
    partName: string,
    appliedLabel: string
  ) => {
    const now = Date.now();
    const thumb = (await createCoverThumbnail(imageDataUrl)) || imageDataUrl;
    const clonedNodes = (activePart?.nodes || []).map((n, i) => ({
      ...n,
      id: `${n.id}-ai-${now}-${i}`,
    }));
    const newPart: PartCanvas = {
      id: `part-ai-${now}`,
      partName: partName || `AI 效果图 ${project.parts.length + 1}`,
      sourceImageDataUrl: imageDataUrl,
      aiLastAppliedLabel: appliedLabel,
      nodes: clonedNodes,
      steps: activePart?.steps ? [...activePart.steps] : inferStepsFromNodes(clonedNodes),
      createdAt: now,
    };
    let nextIndex = project.parts.length;
    onUpdateProject((prev) => {
      nextIndex = prev.parts.length;
      return {
        ...prev,
        coverImageDataUrl: thumb,
        customCoverImageDataUrl: imageDataUrl,
        partsChecklist: prev.partsChecklist
          ? {
              ...prev.partsChecklist,
              coverImageDataUrl: imageDataUrl,
              updatedAt: now,
            }
          : prev.partsChecklist,
        parts: [...prev.parts, newPart],
        updatedAt: now,
      };
    });
    setActivePartIndex(nextIndex);
    setToastMessage(
      `已添加为新零件「${newPart.partName}」并同步封面，可直接进入色卡排版或导出方案名片`
    );
    setTimeout(() => setToastMessage(null), 3200);
  };

  const handleRestoreBeforeAiImage = async () => {
    if (!activePart?.originalBeforeAiImageDataUrl) return;
    const restoredSrc = activePart.originalBeforeAiImageDataUrl;
    const thumb = (await createCoverThumbnail(restoredSrc)) || restoredSrc;
    onUpdateProject((prev) => ({
      ...prev,
      coverImageDataUrl: thumb,
      customCoverImageDataUrl: undefined,
      partsChecklist: prev.partsChecklist
        ? {
            ...prev.partsChecklist,
            coverImageDataUrl: undefined,
            updatedAt: Date.now(),
          }
        : prev.partsChecklist,
      parts: prev.parts.map((pt) =>
        pt.id === activePart.id
          ? {
              ...pt,
              sourceImageDataUrl: restoredSrc,
              originalBeforeAiImageDataUrl: undefined,
              aiLastAppliedLabel: undefined,
            }
          : pt
      ),
      updatedAt: Date.now(),
    }));
    setToastMessage("已无损还原至 AI 润色前的原始底图");
    setTimeout(() => setToastMessage(null), 2400);
  };

  const handleExportCurrentPartPng = async () => {
    if (!activePart || !activePartImageSrc) return;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = async () => {
      const markers = partColors.map((c) => ({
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
      await exportAnnotatedImage(img, markers, swatchSettings);
    };
    img.src = activePartImageSrc;
  };

  const isProjectArcAutoHide = detailSubTab !== "checklist" && isPreviewCollapsed;
  const isProjectArcPeekOpen =
    isProjectArcAutoHide && (isProjectLeftPeeking || isResizingProjectSidebar || isEditingPartName);

  const partStageCard =
    activePart || (detailSubTab === "ai" && aiLiveStage) ? (
      <div
        className={`gk-panel-card bp-subcard-lg min-w-0 flex flex-col overflow-hidden rounded-3xl border border-slate-200/85 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm ${
          detailSubTab === "checklist"
            ? ""
            : isProjectArcAutoHide
            ? "lg:h-full lg:max-h-full"
            : ""
        }`}
        onTouchStart={(e) => {
          touchStartXRef.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (touchStartXRef.current == null) return;
          const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
          const dx = endX - touchStartXRef.current;
          touchStartXRef.current = null;
          if (Math.abs(dx) > 48) {
            if (dx < 0 && safePartIdx < project.parts.length - 1) {
              setActivePartIndex(safePartIdx + 1);
            } else if (dx > 0 && safePartIdx > 0) {
              setActivePartIndex(safePartIdx - 1);
            }
          }
        }}
      >
        {/* Fixed Top Header Strip inside all 4 borders */}
        <div className="shrink-0 px-3 sm:px-4 pt-3 sm:pt-3.5 pb-2.5 border-b border-slate-100 dark:border-slate-800/80 space-y-2">
          {/* Row 1: Current Part Title (Left) + Always-Pinned Backdrop Picker & Arc Auto-Hide Toggle (Right) */}
          <div className="flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <span className="bp-badge rounded-full bg-coral/15 border border-coral/35 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-coral whitespace-nowrap shrink-0 tabular-nums">
                {activePart
                  ? `零件 ${safePartIdx + 1}/${project.parts.length}`
                  : "AI 润色画布"}
              </span>
              {activePart ? (
                isEditingPartName ? (
                  <input
                    type="text"
                    value={partNameInput}
                    onChange={(e) => setPartNameInput(e.target.value)}
                    onBlur={handleSavePartName}
                    onKeyDown={(e) => e.key === "Enter" && handleSavePartName()}
                    autoFocus
                    className="bp-input min-w-0 rounded-lg border border-coral bg-white dark:bg-slate-900 px-2 py-0.5 text-xs font-bold text-slate-900 dark:text-white focus:outline-none"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsEditingPartName(true)}
                    className="flex items-center gap-1 text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white hover:text-coral transition cursor-pointer min-w-0"
                  >
                    <span className="truncate">{activePart.partName}</span>
                    <PencilSimpleIcon className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  </button>
                )
              ) : (
                <span className="truncate text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
                  {project.title}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {/* 3-Mode Neutral Studio Backdrop Picker (Light Studio / 18% Mid-Grey / Dark Studio) */}
              <div
                className="bp-stage-backdrop-picker inline-flex h-7 items-center gap-1.5 rounded-full border border-slate-200/90 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-800/80 px-2 shrink-0"
                title="切换预览画布背景（浅灰棚 / 18%中性灰 / 暗棚）"
              >
                {(
                  [
                    { id: "light", label: "浅灰棚", swatch: "#EEF1F5", border: "#CBD5E1" },
                    { id: "neutral", label: "18%中性灰", swatch: "#808080", border: "#64748B" },
                    { id: "dark", label: "暗棚", swatch: "#141923", border: "#334155" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleChangeStageBackdrop(opt.id)}
                    className={`bp-dot h-3.5 w-3.5 rounded-full transition cursor-pointer shrink-0 ${
                      stageBackdrop === opt.id
                        ? "opacity-100"
                        : "opacity-75 hover:opacity-100"
                    }`}
                    style={{
                      backgroundColor: opt.swatch,
                      border: `1px solid ${opt.border}`,
                      outline:
                        stageBackdrop === opt.id
                          ? "2px solid var(--accent-color, #FF5D47)"
                          : undefined,
                      outlineOffset: stageBackdrop === opt.id ? "1px" : undefined,
                    }}
                    title={`画布背景：${opt.label}`}
                    aria-label={`画布背景：${opt.label}`}
                  />
                ))}
              </div>

              {detailSubTab !== "checklist" && (
                <button
                  type="button"
                  onClick={togglePreviewCollapsed}
                  className={`hidden lg:inline-flex h-7 items-center justify-center gap-1 rounded-full border px-2.5 text-[11px] font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
                    isPreviewCollapsed
                      ? "bp-pill-active border-accent bg-accent text-white"
                      : "bp-pill border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-coral hover:text-coral"
                  }`}
                  title={
                    isPreviewCollapsed
                      ? "固定左侧参考图到工作区（快捷键 ⌘\\）"
                      : "切换为 Arc 自动隐藏侧边栏：鼠标移至左边缘自动滑出（快捷键 ⌘\\）"
                  }
                >
                  {isPreviewCollapsed ? (
                    <>
                      <PushPinIcon className="h-3.5 w-3.5 shrink-0" weight="fill" />
                      <span>固定侧边栏</span>
                    </>
                  ) : (
                    <>
                      <SidebarSimpleIcon className="h-3.5 w-3.5 shrink-0" weight="bold" />
                      <span>自动隐藏</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Row 2: Horizontally Scrollable Part Pills + Always-Pinned '+' Add Part Button */}
          <div className="flex items-center gap-1.5 min-w-0">
            <div className="flex-1 min-w-0 flex items-center gap-1.5 overflow-x-auto no-scrollbar py-2 -my-2 px-1 -mx-1">
              {project.parts.map((partItem, pIdx) => (
                <button
                  key={partItem.id}
                  type="button"
                  onClick={() => setActivePartIndex(pIdx)}
                  className={`inline-flex h-7 items-center justify-center rounded-full px-2.5 text-[11px] font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
                    pIdx === safePartIdx
                      ? "bp-pill-active bg-slate-900 dark:bg-white text-white dark:text-slate-950 shadow-xs"
                      : "bp-pill bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
                  }`}
                >
                  #{pIdx + 1} {partItem.partName.slice(0, 8)}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => addPartFileRef.current?.click()}
              className="bp-pill inline-flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-coral hover:text-coral transition cursor-pointer shrink-0"
              title="添加新零件图"
              aria-label="添加新零件图"
            >
              <PlusIcon className="h-3.5 w-3.5" weight="bold" />
            </button>
          </div>
        </div>

        {/* Native Scrollable Stage Body inside card borders (guaranteed macOS trackpad & wheel scrolling in both Docked and Arc Floating modes) */}
        <div
          className={
            detailSubTab === "checklist"
              ? "min-h-0"
              : "lg:flex-1 lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain"
          }
        >
        <div className="p-3 sm:p-4 pt-3 space-y-2.5">

        {/* Annotated Preview Stage OR Full Unclipped AI Comparison Stage */}
        <div
          data-stage-backdrop={stageBackdrop}
          className={`bp-canvas-stage relative rounded-2xl border transition-colors ${
            detailSubTab === "ai" && aiLiveStage
              ? "flex flex-col items-stretch justify-start min-h-[240px] p-2 sm:p-2.5 overflow-visible"
              : "flex items-center justify-center min-h-[280px] sm:min-h-[360px] lg:min-h-[380px] lg:max-h-[calc(100dvh-230px)] overflow-hidden p-2.5"
          } ${
            stageBackdrop === "dark"
              ? "bg-[#121620] border-slate-800"
              : stageBackdrop === "neutral"
              ? "bg-[#808080] border-slate-500/40"
              : "bg-[#F1F3F6] dark:bg-[#1A1F2B] border-slate-200/90 dark:border-slate-700/80"
          }`}
          style={
            stageBackdrop === "light"
              ? {
                  backgroundImage:
                    "radial-gradient(rgba(100, 116, 139, 0.16) 1px, transparent 1px)",
                  backgroundSize: "16px 16px",
                }
              : undefined
          }
        >
          {project.parts.length > 1 && safePartIdx > 0 && (
            <div
              className={`absolute left-3 z-30 -translate-y-1/2 ${
                detailSubTab === "ai" && aiLiveStage ? "top-[160px]" : "top-1/2"
              }`}
            >
              <button
                type="button"
                onClick={() => setActivePartIndex(safePartIdx - 1)}
                className="bp-btn flex h-8 w-8 items-center justify-center rounded-full bg-slate-900/75 text-white border border-white/20 backdrop-blur-md hover:bg-slate-900 transition cursor-pointer"
                title="上一个零件"
              >
                <CaretLeftIcon className="h-4 w-4" weight="bold" />
              </button>
            </div>
          )}

          {detailSubTab === "ai" && aiLiveStage ? (
            <AiLiveComparisonStage stage={aiLiveStage} />
          ) : activePart ? (
            <ProjectAnnotatedCanvas
              imageSrc={activePartImageSrc}
              alt={activePart.partName}
              colors={partColors}
              selectedId={selectedNode?.id || null}
              swatchSettings={swatchSettings}
              readOnly={false}
              maxHeightPx={
                typeof window !== "undefined"
                  ? Math.max(320, window.innerHeight - 260)
                  : 560
              }
              onSelect={(cOrId) => {
                const id = typeof cOrId === "string" ? cOrId : cOrId?.id;
                if (id) setSelectedNodeId(id);
              }}
              onUpdatePosition={(id, nx, ny) => {
                updateActivePart((part) => ({
                  ...part,
                  nodes: part.nodes.map((n) =>
                    n.id === id ? { ...n, offsetX: nx, offsetY: ny } : n
                  ),
                }));
              }}
            />
          ) : null}

          {project.parts.length > 1 && safePartIdx < project.parts.length - 1 && (
            <div
              className={`absolute right-3 z-30 -translate-y-1/2 ${
                detailSubTab === "ai" && aiLiveStage ? "top-[160px]" : "top-1/2"
              }`}
            >
              <button
                type="button"
                onClick={() => setActivePartIndex(safePartIdx + 1)}
                className="bp-btn flex h-8 w-8 items-center justify-center rounded-full bg-slate-900/75 text-white border border-white/20 backdrop-blur-md hover:bg-slate-900 transition cursor-pointer"
                title="下一个零件"
              >
                <CaretRightIcon className="h-4 w-4" weight="bold" />
              </button>
            </div>
          )}
        </div>

        {/* Docked Style Reference Strip ("图2 · 风格样板参考") directly inside the Left Sticky Stage when in AI mode */}
        {detailSubTab === "ai" && aiLiveStage && (
          <AiStyleRefDock dock={aiLiveStage.refDock} />
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 px-0.5 pt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="truncate">
            {detailSubTab === "ai"
              ? aiLiveStage?.generatedImageUrl
                ? "左右拖动滑块对比原图与 AI 效果图"
                : "图1 本体 + 图2 参考预览 · 生成后可在此滑动对比"
              : "拖拽画面色卡可自由移动 · 点按色卡查看详情"}
          </span>
          {activePart && (
            <div className="flex items-center gap-2 shrink-0">
              {onSendImageToColoring && activePartImageSrc && (
                <button
                  type="button"
                  onClick={() =>
                    onSendImageToColoring(
                      activePartImageSrc,
                      `${project.title} · ${activePart.partName}`,
                      true,
                      { projectId: project.id, partId: activePart.id }
                    )
                  }
                  className="bp-pill gk-btn-secondary inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:border-coral border border-slate-200 dark:border-slate-700 px-3 text-xs font-semibold text-slate-800 dark:text-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  title="返回模拟试色台继续对当前试色项目进行上色与调整"
                >
                  <PaintBrushIcon className="h-3.5 w-3.5 shrink-0" weight="bold" />
                  <span>试色改色</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsSwatchEditorOpen(true)}
                className="bp-pill-active gk-btn-primary inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-accent hover:bg-accent-hover px-3.5 text-xs font-semibold text-white shadow-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <SlidersHorizontalIcon className="h-3.5 w-3.5 shrink-0" weight="bold" />
                <span>进入排版工作台 →</span>
              </button>
            </div>
          )}
        </div>
        </div>
        </div>
      </div>
    ) : null;

  const detailTabsMeta: Record<
    DetailSubTabId,
    { id: DetailSubTabId; label: string; icon: React.ReactNode; badge?: React.ReactNode }
  > = {
    ai: {
      id: "ai",
      label: "AI 润色",
      icon: <SparkleIcon className="h-4 w-4 shrink-0" weight="fill" />,
      badge: (
        <>
          {aiLiveStage?.rendering && detailSubTab !== "ai" && (
            <span className="ml-0.5 rounded-full bg-amber-500/20 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-amber-600 dark:text-amber-300 animate-pulse">
              生成中 {aiLiveStage.elapsedSec}s
            </span>
          )}
          {!aiLiveStage?.rendering && aiLiveStage?.generatedImageUrl && detailSubTab !== "ai" && (
            <span
              className="ml-0.5 h-2 w-2 rounded-full bg-emerald-500 shrink-0"
              title="AI 涂装效果图已就绪"
            />
          )}
        </>
      ),
    },
    steps: {
      id: "steps",
      label: `涂装工序 (${activePart?.steps.length || 0})`,
      icon: <ListChecksIcon className="h-4 w-4 shrink-0" weight="bold" />,
    },
    checklist: {
      id: "checklist",
      label: `取件表 (${checklistStats.partsCount}/${checklistStats.regionsCount})`,
      icon: <PuzzlePieceIcon className="h-4 w-4 shrink-0" weight="bold" />,
    },
    paints: {
      id: "paints",
      label: `油漆详情 (${activePart?.nodes.length || 0})`,
      icon: <PaletteIcon className="h-4 w-4 shrink-0" weight="bold" />,
    },
  };

  const detailHiddenSet = new Set<DetailSubTabId>(detailTabsConfig.hidden);
  const visibleDetailTabs = detailTabsConfig.order.filter((id) => !detailHiddenSet.has(id));
  const hiddenDetailTabs = detailTabsConfig.order.filter((id) => detailHiddenSet.has(id));
  const isDetailTabsCustomized =
    detailTabsConfig.hidden.length > 0 ||
    detailTabsConfig.order.some((id, idx) => id !== DEFAULT_DETAIL_TAB_ORDER[idx]);

  const moveDetailTab = (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx || toIdx < 0 || toIdx >= detailTabsConfig.order.length) return;
    const nextOrder = [...detailTabsConfig.order];
    const [moved] = nextOrder.splice(fromIdx, 1);
    nextOrder.splice(toIdx, 0, moved);
    updateDetailTabsConfig({ ...detailTabsConfig, order: nextOrder });
  };

  const toggleDetailTabHidden = (id: DetailSubTabId) => {
    const isCurrentlyHidden = detailHiddenSet.has(id);
    if (!isCurrentlyHidden && visibleDetailTabs.length <= 1) return;
    const nextHidden = isCurrentlyHidden
      ? detailTabsConfig.hidden.filter((h) => h !== id)
      : [...detailTabsConfig.hidden, id];
    updateDetailTabsConfig({ ...detailTabsConfig, hidden: nextHidden });
    if (!isCurrentlyHidden && detailSubTab === id) {
      const nextHiddenSet = new Set<DetailSubTabId>(nextHidden);
      const firstVisible = detailTabsConfig.order.find((t) => !nextHiddenSet.has(t));
      if (firstVisible) setDetailSubTab(firstVisible);
    }
  };

  const subTabBar = (
    <div ref={subTabBarRef} className="flex flex-wrap items-center justify-center lg:justify-between gap-2 relative z-30">
      <div className="flex items-center gap-2 max-w-full">
        <div className="bp-segmented inline-flex rounded-full border border-white/50 dark:border-slate-700/80 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl p-1 shadow-md max-w-full overflow-x-auto no-scrollbar">
          {visibleDetailTabs.map((tabId) => {
            const meta = detailTabsMeta[tabId];
            const isActive = detailSubTab === tabId;
            const isDragging = draggingDetailTab === tabId;
            const isDropOver = dragOverDetailTab === tabId && draggingDetailTab !== tabId;
            return (
              <button
                key={tabId}
                type="button"
                draggable
                onDragStart={(e) => {
                  setDraggingDetailTab(tabId);
                  e.dataTransfer.effectAllowed = "move";
                  e.dataTransfer.setData("text/plain", tabId);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "move";
                  if (dragOverDetailTab !== tabId) setDragOverDetailTab(tabId);
                }}
                onDragLeave={() => {
                  if (dragOverDetailTab === tabId) setDragOverDetailTab(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (draggingDetailTab && draggingDetailTab !== tabId) {
                    const fromIdx = detailTabsConfig.order.indexOf(draggingDetailTab);
                    const toIdx = detailTabsConfig.order.indexOf(tabId);
                    if (fromIdx !== -1 && toIdx !== -1) moveDetailTab(fromIdx, toIdx);
                  }
                  setDraggingDetailTab(null);
                  setDragOverDetailTab(null);
                }}
                onDragEnd={() => {
                  setDraggingDetailTab(null);
                  setDragOverDetailTab(null);
                }}
                onClick={() => setDetailSubTab(tabId)}
                className={`bp-segmented-item flex items-center gap-1.5 rounded-full px-3 sm:px-4 py-1.5 sm:py-2 text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                  isActive
                    ? "bp-segmented-item-active bg-coral text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                } ${isDragging ? "opacity-45" : ""} ${
                  isDropOver ? "ring-2 ring-accent ring-inset" : ""
                }`}
                title={`${meta.label}（可左右拖拽调整顺序）`}
              >
                {meta.icon}
                <span>{meta.label}</span>
                {meta.badge}
              </button>
            );
          })}
        </div>

        {/* Detail Sub-Tabs Order & Hide/Show Popover Button */}
        <div ref={detailTabConfigRef} className="relative shrink-0">
          <button
            type="button"
            onClick={() => setShowDetailTabConfig((v) => !v)}
            className={`bp-btn h-8 px-2.5 flex items-center justify-center gap-1 rounded-full border text-xs font-bold transition cursor-pointer whitespace-nowrap ${
              showDetailTabConfig
                ? "bp-pill-active border-accent bg-accent text-white"
                : "border-slate-200/80 dark:border-slate-700/80 bg-white/90 dark:bg-slate-900/90 text-slate-600 dark:text-slate-300 hover:border-accent hover:text-accent shadow-2xs"
            }`}
            title="自定义工程详情标签顺序与显示/隐藏（保存在本地浏览器）"
            aria-label="Customize detail tabs"
          >
            <ArrowsLeftRightIcon className="w-3.5 h-3.5 shrink-0" weight="bold" />
            {hiddenDetailTabs.length > 0 && (
              <span className="font-mono text-[10px] font-semibold leading-none tabular-nums">
                +{hiddenDetailTabs.length}
              </span>
            )}
          </button>

          {showDetailTabConfig && (
            <div className="bp-subcard-lg absolute right-0 top-full mt-2 z-50 w-68 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 shadow-2xl space-y-2.5">
              <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-100 dark:border-slate-800">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                    自定义详情标签栏
                  </div>
                  <div className="text-[10px] text-slate-400">
                    拖拽排序 · 隐藏不常用页签
                  </div>
                </div>
                {isDetailTabsCustomized && (
                  <button
                    type="button"
                    onClick={() =>
                      updateDetailTabsConfig({ order: [...DEFAULT_DETAIL_TAB_ORDER], hidden: [] })
                    }
                    className="bp-pill inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-[10px] font-bold text-slate-600 dark:text-slate-300 hover:border-accent hover:text-accent cursor-pointer shrink-0"
                  >
                    <ArrowCounterClockwiseIcon className="w-3 h-3" weight="bold" />
                    <span>恢复默认</span>
                  </button>
                )}
              </div>

              {hiddenDetailTabs.length > 0 && (
                <div className="space-y-1 pb-2 border-b border-slate-100 dark:border-slate-800">
                  <div className="text-[10px] font-bold text-slate-400">
                    已隐藏标签（点击可临时直达）：
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {hiddenDetailTabs.map((id) => {
                      const meta = detailTabsMeta[id];
                      return (
                        <button
                          key={`dt-jump-${id}`}
                          type="button"
                          onClick={() => {
                            setDetailSubTab(id);
                            setShowDetailTabConfig(false);
                          }}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold transition cursor-pointer ${
                            detailSubTab === id
                              ? "bp-pill-active border-accent bg-accent text-white"
                              : "bp-pill border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-accent"
                          }`}
                        >
                          {meta.icon}
                          <span>{meta.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="space-y-1">
                {detailTabsConfig.order.map((id, idx) => {
                  const meta = detailTabsMeta[id];
                  const isHidden = detailHiddenSet.has(id);
                  const isLastVisible = !isHidden && visibleDetailTabs.length <= 1;
                  return (
                    <div
                      key={`dt-cfg-${id}`}
                      draggable
                      onDragStart={(e) => {
                        setDraggingDetailTab(id);
                        e.dataTransfer.effectAllowed = "move";
                        e.dataTransfer.setData("text/plain", id);
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.dataTransfer.dropEffect = "move";
                        if (dragOverDetailTab !== id) setDragOverDetailTab(id);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (draggingDetailTab && draggingDetailTab !== id) {
                          const fromIdx = detailTabsConfig.order.indexOf(draggingDetailTab);
                          const toIdx = detailTabsConfig.order.indexOf(id);
                          if (fromIdx !== -1 && toIdx !== -1) moveDetailTab(fromIdx, toIdx);
                        }
                        setDraggingDetailTab(null);
                        setDragOverDetailTab(null);
                      }}
                      onDragEnd={() => {
                        setDraggingDetailTab(null);
                        setDragOverDetailTab(null);
                      }}
                      className={`bp-subcard flex items-center justify-between gap-1.5 rounded-xl border px-2 py-1.5 select-none ${
                        isHidden
                          ? "border-slate-200/70 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 opacity-65"
                          : "border-slate-200/90 dark:border-slate-700/80 bg-white dark:bg-slate-800/70"
                      }`}
                    >
                      <div className="flex items-center gap-1.5 min-w-0 flex-1 cursor-grab active:cursor-grabbing">
                        <DotsSixVerticalIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" weight="bold" />
                        <span className="text-slate-600 dark:text-slate-300 shrink-0">{meta.icon}</span>
                        <span
                          className={`truncate text-xs font-bold ${
                            isHidden
                              ? "line-through text-slate-400"
                              : "text-slate-800 dark:text-slate-100"
                          }`}
                        >
                          {meta.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveDetailTab(idx, idx - 1)}
                          className="p-1 rounded-md text-slate-500 hover:text-accent disabled:opacity-25 cursor-pointer"
                          title="前移"
                        >
                          <ArrowUpIcon className="w-3 h-3" weight="bold" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === detailTabsConfig.order.length - 1}
                          onClick={() => moveDetailTab(idx, idx + 1)}
                          className="p-1 rounded-md text-slate-500 hover:text-accent disabled:opacity-25 cursor-pointer"
                          title="后移"
                        >
                          <ArrowDownIcon className="w-3 h-3" weight="bold" />
                        </button>
                        <button
                          type="button"
                          disabled={isLastVisible}
                          onClick={() => toggleDetailTabHidden(id)}
                          className={`p-1 rounded-md transition cursor-pointer disabled:opacity-30 ${
                            isHidden
                              ? "text-slate-400 hover:text-emerald-600"
                              : "text-emerald-600 dark:text-emerald-400 hover:text-rose-500"
                          }`}
                          title={isLastVisible ? "至少保留 1 个显示标签" : isHidden ? "恢复显示" : "隐藏标签"}
                        >
                          {isHidden ? (
                            <EyeSlashIcon className="w-3.5 h-3.5" weight="bold" />
                          ) : (
                            <EyeIcon className="w-3.5 h-3.5" weight="bold" />
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-1 text-[10px] text-slate-400 leading-snug">
                配置自动保存至当前浏览器本地；也可直接拖动标签排序。
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-4 pb-8 animate-fadeIn relative">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-full border-2 border-accent bg-slate-900/90 text-white px-4 py-2 text-xs font-bold shadow-lg backdrop-blur-md">
          <CheckIcon className="h-4 w-4 text-accent" weight="bold" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* 1. Top Navigation & Project Action Bar (elevates above subTabBar z-30 when menus open so dropdowns are never click-blocked) */}
      <div
        ref={projectTopBarRef}
        className={`gk-project-topbar bp-subcard-lg relative ${
          showCategoryMenu || showMoreMenu ? "z-[70]" : "z-40"
        } flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 rounded-2xl border border-slate-200/85 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 sm:px-3.5 py-2.5 shadow-xs ${
          isMobileTopBarHidden ? "pr-[48px] lg:pr-3.5" : ""
        }`}
      >
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="bp-pill inline-flex h-9 lg:h-[34px] box-border items-center justify-center gap-1 rounded-[6px] bg-slate-100 dark:bg-slate-800 px-2.5 sm:px-3 text-xs font-extrabold text-slate-700 dark:text-slate-200 hover:bg-slate-200 transition cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeftIcon className="h-3.5 w-3.5 shrink-0" weight="bold" />
            <span className="leading-none">返回</span>
          </button>

          {isEditingTitle ? (
            <input
              type="text"
              value={titleInput}
              onChange={(e) => setTitleInput(e.target.value)}
              onBlur={handleSaveTitle}
              onKeyDown={(e) => e.key === "Enter" && handleSaveTitle()}
              autoFocus
              className="bp-input h-9 lg:h-[34px] box-border rounded-[6px] border border-coral bg-white dark:bg-slate-900 px-2.5 text-sm font-bold text-slate-900 dark:text-white focus:outline-none"
            />
          ) : (
            <button
              type="button"
              onClick={() => setIsEditingTitle(true)}
              className="group flex items-center gap-1 text-left min-w-0 cursor-pointer h-9 lg:h-[34px]"
              title="点击修改工程名称"
            >
              <h2 className="truncate text-sm sm:text-base font-bold text-slate-900 dark:text-white max-w-[105px] sm:max-w-[260px] lg:max-w-[320px]">
                {project.title}
              </h2>
              <PencilSimpleIcon className="h-3.5 w-3.5 text-slate-400 opacity-0 group-hover:opacity-100 transition shrink-0" />
            </button>
          )}
        </div>

        {/* Right: [还原原图 (when AI replaced)] + [📁 分类：xxx ⌄] + [宽屏模式 (pro only)] + [•••] */}
        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap shrink-0">
          {activePart?.originalBeforeAiImageDataUrl && (
            <button
              type="button"
              onClick={handleRestoreBeforeAiImage}
              className="bp-pill inline-flex h-9 lg:h-[34px] box-border items-center justify-center gap-1 rounded-[6px] border border-amber-500/45 bg-amber-500/10 px-2 sm:px-2.5 text-[11px] sm:text-xs font-extrabold text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 transition cursor-pointer whitespace-nowrap"
              title="还原 AI 润色替换之前的原始底图"
            >
              <ArrowCounterClockwiseIcon className="h-3.5 w-3.5 shrink-0" weight="bold" />
              <span className="leading-none">还原原图</span>
            </button>
          )}

          {/* Category Reassignment Dropdown Pill ([📁 分类：xxx ⌄]) */}
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => {
                setShowCategoryMenu((v) => !v);
                setShowMoreMenu(false);
              }}
              className="bp-pill inline-flex h-9 lg:h-[34px] box-border items-center justify-center gap-1 sm:gap-1.5 rounded-[6px] border border-slate-200/90 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-800 px-2.5 sm:px-3 text-[11px] sm:text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-coral transition cursor-pointer whitespace-nowrap"
            >
              <FolderIcon className="h-3.5 w-3.5 text-coral shrink-0" weight="fill" />
              <span className="truncate max-w-[78px] sm:max-w-none leading-none">
                <span className="hidden sm:inline">分类：</span>
                {currentCategory ? currentCategory.name : "未分类"}
              </span>
              <CaretDownIcon className="h-3 w-3 opacity-60 shrink-0" />
            </button>

            {showCategoryMenu && (
              <>
                <div
                  className="fixed inset-0 z-[90]"
                  onClick={() => {
                    setShowCategoryMenu(false);
                    setEditingCategoryId(null);
                  }}
                />
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="bp-subcard-lg absolute right-0 top-full mt-2 z-[100] min-w-[228px] rounded-2xl border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 shadow-2xl space-y-1"
                >
                  <button
                    type="button"
                    onClick={() => handleChangeCategory(null)}
                    className={`w-full rounded-xl px-2.5 py-1.5 text-left text-xs font-bold transition cursor-pointer ${
                      !project.categoryId
                        ? "bp-pill-active bg-coral text-white"
                        : "text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                  >
                    未分类
                  </button>
                  <div className="max-h-48 overflow-y-auto space-y-0.5 pr-0.5">
                    {categories.map((cat) => {
                      const isEditing = editingCategoryId === cat.id;
                      const isActive = project.categoryId === cat.id;
                      return (
                        <div key={cat.id} className="flex items-center gap-1 group">
                          {isEditing ? (
                            <div className="flex flex-1 items-center gap-1">
                              <input
                                type="text"
                                value={editingCategoryName}
                                onChange={(e) => setEditingCategoryName(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") handleQuickRenameCategory(cat.id);
                                  if (e.key === "Escape") setEditingCategoryId(null);
                                }}
                                autoFocus
                                className="bp-input flex-1 min-w-0 rounded-lg border border-coral bg-white dark:bg-slate-800 px-2 py-1 text-xs font-bold text-slate-900 dark:text-white outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => handleQuickRenameCategory(cat.id)}
                                className="bp-pill rounded-lg bg-coral px-2 py-1 text-[10px] font-semibold text-white cursor-pointer shrink-0"
                              >
                                保存
                              </button>
                            </div>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => handleChangeCategory(cat.id)}
                                className={`flex-1 min-w-0 truncate rounded-xl px-2.5 py-1.5 text-left text-xs font-bold transition cursor-pointer ${
                                  isActive
                                    ? "bp-pill-active bg-coral text-white"
                                    : "text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                                }`}
                              >
                                {cat.name}
                              </button>
                              {onChangeCategories && (
                                <div className="flex items-center gap-0.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setEditingCategoryId(cat.id);
                                      setEditingCategoryName(cat.name);
                                    }}
                                    className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-coral transition cursor-pointer"
                                    title="重命名分类"
                                  >
                                    <PencilSimpleIcon className="h-3.5 w-3.5" weight="bold" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleQuickDeleteCategory(cat.id);
                                    }}
                                    className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-500 transition cursor-pointer"
                                    title="删除分类"
                                  >
                                    <TrashIcon className="h-3.5 w-3.5" weight="bold" />
                                  </button>
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {onChangeCategories && (
                    <div className="pt-1.5 mt-1 border-t border-slate-200/80 dark:border-slate-700/80 flex items-center gap-1.5">
                      <input
                        type="text"
                        value={newCategoryDraft}
                        onChange={(e) => setNewCategoryDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleQuickAddCategory();
                          }
                        }}
                        placeholder="输入新分类名称…"
                        className="bp-input flex-1 min-w-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-[11px] font-bold text-slate-900 dark:text-white outline-none focus:border-coral"
                      />
                      <button
                        type="button"
                        disabled={!newCategoryDraft.trim()}
                        onClick={handleQuickAddCategory}
                        className="bp-btn gk-btn-primary rounded-lg bg-coral px-2.5 py-1 text-[11px] font-semibold text-white disabled:opacity-40 cursor-pointer shrink-0"
                      >
                        + 新建
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {onToggleWideMode && (
            <button
              type="button"
              onClick={onToggleWideMode}
              title={
                isWideMode
                  ? "恢复左侧源图像画布，切换回双栏对照布局"
                  : "隐藏左侧源图像画布，全宽浏览涂装库"
              }
              className={`hidden lg:inline-flex h-[34px] box-border items-center justify-center gap-1 rounded-[6px] border px-2.5 sm:px-3 text-[11px] sm:text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
                isWideMode
                  ? "bp-pill-active border-accent bg-accent text-white shadow-xs"
                  : "bp-pill border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[#334155] dark:text-slate-300 hover:text-accent hover:border-accent/40"
              }`}
            >
              {isWideMode ? (
                <>
                  <ArrowsInSimpleIcon className="h-3.5 w-3.5 shrink-0" weight="bold" />
                  <span className="leading-none">{lang === "zh" ? "恢复双栏" : "Dual View"}</span>
                </>
              ) : (
                <>
                  <ArrowsOutSimpleIcon className="h-3.5 w-3.5 text-accent shrink-0" weight="bold" />
                  <span className="leading-none">{lang === "zh" ? "宽屏模式" : "Wide Mode"}</span>
                </>
              )}
            </button>
          )}

          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => {
                setShowMoreMenu((v) => !v);
                setShowCategoryMenu(false);
                setShowExportFabMenu(false);
              }}
              className="bp-pill inline-flex h-9 w-9 lg:h-[34px] lg:w-[34px] box-border items-center justify-center rounded-[6px] text-coral hover:bg-coral/10 transition cursor-pointer shrink-0"
              title="更多项目操作"
            >
              <DotsThreeIcon className="h-5 w-5" weight="bold" />
            </button>

            {showMoreMenu && (
              <>
                <div
                  className="fixed inset-0 z-[90]"
                  onClick={() => setShowMoreMenu(false)}
                />
                <div className="bp-subcard-lg absolute right-0 top-full mt-2 z-[100] min-w-[220px] rounded-2xl border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-900 p-1.5 shadow-2xl space-y-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setShowMoreMenu(false);
                      addPartFileRef.current?.click();
                    }}
                    className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
                  >
                    <PlusIcon className="h-4 w-4 text-coral shrink-0" weight="bold" />
                    <span>添加新零件工程图</span>
                  </button>
                  {activePart?.sourceImageDataUrl && (
                    <button
                      type="button"
                      onClick={async () => {
                        setShowMoreMenu(false);
                        const thumb = await createCoverThumbnail(activePart.sourceImageDataUrl);
                        onUpdateProject({
                          ...project,
                          coverImageDataUrl: thumb,
                          customCoverImageDataUrl: thumb,
                          updatedAt: Date.now(),
                        });
                        setToastMessage("已设为项目封面");
                        setTimeout(() => setToastMessage(null), 2000);
                      }}
                      className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
                    >
                      <ImageSquareIcon className="h-4 w-4 text-accent shrink-0" weight="bold" />
                      <span>将当前零件设为封面</span>
                    </button>
                  )}
                  {project.parts.length > 1 && (
                    <button
                      type="button"
                      onClick={handleDeleteCurrentPart}
                      className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 whitespace-nowrap cursor-pointer"
                    >
                      <TrashIcon className="h-4 w-4 shrink-0" weight="bold" />
                      <span>删除当前零件图</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setShowMoreMenu(false);
                      onDeleteProject(project.id);
                    }}
                    className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 whitespace-nowrap cursor-pointer"
                  >
                    <TrashIcon className="h-4 w-4 shrink-0" weight="bold" />
                    <span>删除整个工程</span>
                  </button>
                </div>
              </>
            )}
          </div>

          <input
            ref={addPartFileRef}
            type="file"
            accept="image/*"
            onChange={handleAddNewPartImage}
            className="hidden"
          />
        </div>
      </div>

      {/* Workspace: checklist renders full-width workbench; AI Studio panel stays mounted via CSS hidden so tab switches never cancel rendering or lose selected style/preview */}
      {detailSubTab === "checklist" && (
        <PartsChecklistWorkbench
          project={project}
          onUpdateChecklist={(updater) =>
            onUpdateProject((prev) => ({
              ...prev,
              partsChecklist: updater(
                prev.partsChecklist ?? createEmptyChecklist(prev.title)
              ),
              updatedAt: Date.now(),
            }))
          }
          isExpanded={isChecklistExpanded || !activePart}
          onToggleExpand={
            activePart
              ? () => setIsChecklistExpanded((v) => !v)
              : undefined
          }
          topLeftStage={activePart && !isChecklistExpanded ? partStageCard : undefined}
          topTabBar={subTabBar}
          isWideMode={isWideMode || !onToggleWideMode}
          onNavigateToPaintTab={() => setDetailSubTab("paints")}
          onNavigateToColoringStudio={() => {
            if (onSendImageToColoring && activePart && activePartImageSrc) {
              onSendImageToColoring(
                activePartImageSrc,
                `${project.title} · ${activePart.partName}`,
                true,
                { projectId: project.id, partId: activePart.id }
              );
            } else if (activePart) {
              setIsSwatchEditorOpen(true);
            } else {
              setDetailSubTab("paints");
            }
          }}
          lang={lang}
        />
      )}

      <div
        className={
          detailSubTab === "checklist"
            ? "hidden"
            : "relative flex flex-col lg:flex-row lg:items-start gap-4"
        }
      >
      {/* Arc-style Left Edge Hover Trigger Rail when reference stage is auto-hidden */}
      {isProjectArcAutoHide && partStageCard && isPresent && (
        <div
          onMouseEnter={openProjectLeftPeek}
          onClick={openProjectLeftPeek}
          style={{ top: `${projectFloatingTop}px` }}
          className={`hidden lg:flex fixed left-0 bottom-3 w-4 z-40 items-center justify-start group cursor-pointer transition-opacity duration-150 ${
            isProjectArcPeekOpen ? "opacity-0 pointer-events-none" : "opacity-100"
          }`}
          title="移至左侧边缘滑出参考图预览栏（快捷键 ⌘\\ 固定/自动隐藏）"
        >
          <div className="bp-pill ml-0.5 flex flex-col items-center justify-center gap-1.5 rounded-r-lg border border-l-0 border-slate-300/80 dark:border-slate-600/80 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md py-3 px-0.5 shadow-sm group-hover:bg-accent group-hover:border-accent transition-all duration-150">
            <span className="h-6 w-1 rounded-full bg-slate-400 dark:bg-slate-500 group-hover:bg-white transition-colors" />
            {aiLiveStage?.generatedImageUrl && (
              <span
                className="h-1.5 w-1.5 rounded-full bg-emerald-500 group-hover:bg-white"
                title="AI 效果图已就绪"
              />
            )}
          </div>
        </div>
      )}

      {/* 2. Left Stage Column: Single mounted DOM switching smoothly between Docked Sticky and Arc Floating Peek */}
      {partStageCard && (
        <div
          ref={projectSidebarRef}
          onMouseEnter={isProjectArcAutoHide ? openProjectLeftPeek : undefined}
          onMouseLeave={isProjectArcAutoHide ? scheduleProjectLeftPeekClose : undefined}
          style={{
            ["--gk-pro-sidebar-w" as any]: `${projectSidebarWidth}px`,
            ["--gk-pro-sidebar-top" as any]: `${projectFloatingTop}px`,
            ["--gk-docked-sidebar-top" as any]: `${projectDockedTop}px`,
          }}
          className={`relative min-w-0 ${
            isProjectArcAutoHide
              ? `lg:flex lg:flex-col gk-arc-sidebar-floating ${
                  isResizingProjectSidebar ? "gk-arc-sidebar-resizing" : ""
                } ${
                  isProjectArcPeekOpen
                    ? "gk-arc-sidebar-floating-open"
                    : "gk-arc-sidebar-floating-hidden"
                }`
              : `lg:shrink-0 lg:sticky lg:self-start gk-arc-sidebar-docked ${
                  isProjectSidebarTopFilled ? "gk-arc-sidebar-scrolled" : ""
                }`
          }`}
        >
          {partStageCard}

          {/* Right-Edge Drag-to-Resize Rail (drag 300px~620px, double-click resets to 440px) */}
          <div
            onPointerDown={startProjectSidebarResize}
            onDoubleClick={() => {
              setProjectSidebarWidth(440);
              try {
                localStorage.setItem("gk_project_sidebar_width_v1", "440");
              } catch {}
            }}
            className="hidden lg:flex absolute top-3 bottom-3 -right-2.5 w-3 cursor-col-resize items-center justify-center group z-30 select-none"
            title="左右拖拽调节左侧预览栏宽度（双击恢复默认宽度）"
          >
            <span
              className={`w-[3px] rounded-full transition-all duration-150 ${
                isResizingProjectSidebar
                  ? "h-24 bg-accent opacity-100"
                  : "h-12 bg-slate-300/70 dark:bg-slate-600/70 opacity-0 group-hover:opacity-100 group-hover:bg-accent"
              }`}
            />
          </div>
        </div>
      )}

      {/* Right inspector column (expands smoothly to 100% width when left stage is auto-hidden) */}
      <div className="lg:flex-1 min-w-0 flex flex-col gap-4 pr-1.5 pb-28 lg:pb-20">
      {/* 3. Floating Liquid Glass Sub-Tab Switcher: [AI 润色 | 涂装工序 | 取件表 | 油漆详情] */}
      {subTabBar}

      {/* 3.5 Sub-Tab 1: AI 润色 (Kept mounted across all sub-tabs so in-flight generation, selected style, and preview result are never lost!) */}
      <div className={detailSubTab === "ai" ? "block" : "hidden"}>
        <AiPaintStudioPanel
          projectTitle={project.title}
          activePart={activePart}
          activePartImageSrc={activePartImageSrc}
          hasExternalStage={Boolean(partStageCard)}
          onPersistUploadedBaseImage={handlePersistUploadedBaseImage}
          onReplaceCoverAndPartImage={handleApplyAiReplaceCoverAndPart}
          onAppendAsNewPart={handleAppendAiNewPart}
          onRestoreOriginalBeforeAi={
            activePart?.originalBeforeAiImageDataUrl
              ? handleRestoreBeforeAiImage
              : undefined
          }
          onOpenParallaxCard={async (sourceUrl) => {
            if (!activePart) {
              const fallbackSrc =
                sourceUrl || aiLiveStage?.generatedImageUrl || aiLiveStage?.beforeSrc || "";
              if (fallbackSrc) {
                await handlePersistUploadedBaseImage(
                  fallbackSrc,
                  aiLiveStage?.generatedLabel || "零件 1"
                );
              } else {
                setToastMessage("请先上传或生成一张模型图片，再进入 2.5D 视差卡片工作台");
                setTimeout(() => setToastMessage(null), 3000);
                return;
              }
            }
            setParallaxSourceOverride(sourceUrl || aiLiveStage?.generatedImageUrl || null);
            setPosterInitialStyle("parallax");
            setIsPosterModalOpen(true);
          }}
          onStageStateChange={setAiLiveStage}
        />
      </div>

      {/* 4. Sub-Tab 4: 油漆详情 (Horizontal Paint Carousel + Module A Lightness/Chroma + Module B Nearest Matches) */}
      {detailSubTab === "paints" && (
        <div className="space-y-4">
          {!activePart || activePart.nodes.length === 0 ? (
            <div className="bp-dashed-box rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/50 p-8 text-center space-y-3">
              <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                {activePart ? "当前零件尚未指派悬浮色卡" : "当前工程尚未添加零件底图"}
              </p>
              <p className="text-[11px] text-slate-400">
                {activePart
                  ? "可直接打开色卡排版工作台在当前图上取色配漆，或在「AI 润色」将效果图存为新零件后再排版。"
                  : "请先在「AI 润色」上传模型照或点击左侧 + 号添加首个零件底图。"}
              </p>
              {activePart && (
                <button
                  type="button"
                  onClick={() => setIsSwatchEditorOpen(true)}
                  className="bp-btn gk-btn-primary inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-extrabold text-white cursor-pointer"
                >
                  <PaletteIcon className="h-3.5 w-3.5" weight="bold" />
                  <span>进入色卡排版工作台（在当前图上取色配漆）</span>
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Horizontal Carousel of Assigned Paint Cards with Real Bottle Thumbnails */}
              <div className="flex items-stretch gap-3 overflow-x-auto pb-1.5 pr-1.5 no-scrollbar lg:grid lg:grid-cols-2 2xl:grid-cols-3 lg:overflow-visible">
                {activePart.nodes.map((node, idx) => {
                  const isSelected = selectedNode?.id === node.id;
                  const matchedCatalogPaint = catalogPaints.find(
                    (p) => p.code.trim().toUpperCase() === node.paintCode.trim().toUpperCase()
                  );
                  const liveTintRecipe = matchedCatalogPaint
                    ? computeBrandTintRecipe(node.hex, matchedCatalogPaint, lang)
                    : null;
                  const isFineTuned =
                    Boolean(node.basePaintHex && node.basePaintHex.toUpperCase() !== node.hex.toUpperCase()) ||
                    Boolean(liveTintRecipe && !liveTintRecipe.isDirectSpray);
                  const baseHexForBadge =
                    node.basePaintHex || (liveTintRecipe ? liveTintRecipe.basePaint.hex : undefined);
                  const compactBadge =
                    node.tintBadgeText ||
                    (liveTintRecipe && !liveTintRecipe.isDirectSpray ? liveTintRecipe.compactBadgeText : undefined);

                  return (
                    <button
                      key={node.id}
                      type="button"
                      onClick={() => setSelectedNodeId(node.id)}
                      className={`bp-subcard bp-subcard-interactive group flex items-center gap-3 rounded-2xl border p-3 text-left transition shrink-0 min-w-[240px] max-w-[280px] lg:min-w-0 lg:max-w-none cursor-pointer ${
                        isSelected
                          ? "bp-subcard-active border-coral bg-white dark:bg-slate-900 ring-2 ring-coral/35 shadow-md"
                          : "border-slate-200/85 dark:border-slate-800 bg-white/85 dark:bg-slate-900/80 hover:border-slate-300"
                      }`}
                    >
                      {/* Pure Color Swatch (Hover for Bottle Thumbnail) + 16x16px Original Base Paint Corner Dot */}
                      <PaintBottleHover
                        brand={node.paintBrand}
                        code={node.paintCode}
                        name={node.paintName}
                        hex={node.hex}
                        className="shrink-0"
                      >
                        <div
                          className="bp-swatch relative h-14 w-14 rounded-xl border border-black/10 dark:border-white/10 shrink-0 overflow-hidden flex items-center justify-center"
                          style={{ backgroundColor: node.hex }}
                        >
                          <span className="bp-badge absolute left-1 top-1 rounded bg-slate-900/80 px-1 py-px font-mono text-[9px] font-semibold text-white">
                            #{idx + 1}
                          </span>
                          {isFineTuned && baseHexForBadge && (
                            <span
                              title={`基底主漆原瓶色 (${baseHexForBadge})`}
                              className="bp-inset-swatch absolute right-1 top-1 h-4 w-4 rounded-[6px] border border-white/95 ring-1 ring-black/20 shadow-xs"
                              style={{ backgroundColor: baseHexForBadge }}
                            />
                          )}
                        </div>
                      </PaintBottleHover>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="truncate text-[11px] font-extrabold text-coral">
                            {localizedBrand(node.paintBrand, lang)} {node.paintCode}
                            {!isFineTuned ? " (直喷)" : ""}
                          </span>
                          <span
                            className="bp-badge rounded px-1.5 py-0.5 font-mono text-[10px] font-bold shadow-2xs border border-black/15 dark:border-white/15"
                            style={{
                              backgroundColor: node.hex,
                              color: getContrastColor(node.hex),
                            }}
                          >
                            {node.hex}
                          </span>
                        </div>
                        <div className="truncate text-xs font-bold text-slate-900 dark:text-white">
                          {node.paintName}
                        </div>
                        {isFineTuned && compactBadge && baseHexForBadge ? (
                          <div
                            title={node.recipeSummary || liveTintRecipe?.spokenInstruction || compactBadge}
                            className="inline-flex items-center gap-1 h-[18px] px-1.5 max-w-full rounded bg-amber-500/15 border border-amber-500/35 text-amber-800 dark:text-amber-200 truncate"
                          >
                            <span className="inline-flex h-2.5 w-4 shrink-0 overflow-hidden rounded-[2px] border border-black/30">
                              <span className="flex-1 h-full" style={{ backgroundColor: baseHexForBadge }} />
                              <span className="flex-1 h-full" style={{ backgroundColor: node.hex }} />
                            </span>
                            <span className="text-[9px] font-mono font-semibold truncate">{compactBadge}</span>
                          </div>
                        ) : (
                          <div className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 truncate flex items-center">
                            <CheckCircleIcon className="h-3 w-3 inline-block mr-1 shrink-0 text-emerald-500" weight="fill" />
                            <span className="truncate">现成品牌漆直喷 · 点击展开明度与微调</span>
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Dynamic Detail Modules for Selected Paint Card: Module A (Lightness/Chroma) + Module B (Nearest Matches) */}
              {selectedNode && (
                <div className="grid grid-cols-1 2xl:grid-cols-2 gap-4 items-start">
                  <div className="min-w-0">
                    <LightnessAndChromaModule
                      hex={selectedNode.hex}
                      lang={lang}
                    />
                  </div>
                  <div className="min-w-0">
                    <NearestMatchesModule
                      hex={selectedNode.hex}
                      lang={lang}
                      currentBrand={selectedNode.paintBrand}
                      currentCode={selectedNode.paintCode}
                      onReplacePaint={handleReplaceNodePaint}
                    />
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* 5. Sub-Tab 2: 涂装工序 (Apple Shortcuts Vertical Workflow) */}
      {detailSubTab === "steps" && activePart && (
        <PaintingStepBuilderView
          steps={activePart.steps}
          nodes={activePart.nodes}
          onChangeSteps={(nextSteps: PaintingStep[]) =>
            updateActivePart((part) => ({ ...part, steps: nextSteps }))
          }
          lang={lang}
        />
      )}
      </div>
      </div>

      {/* Bottom-Right Floating Export Button (Portaled to body so view zoom transform never traps fixed positioning) */}
      {typeof document !== "undefined" &&
        createPortal(
          <motion.div
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
            animate={
              isPresent
                ? { opacity: 1, scale: 1 }
                : prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.9 }
            }
            transition={{ duration: 0.16, ease: [0.32, 0.72, 0, 1] }}
            transformTemplate={clearDetailFabIdentityTransform}
            className={`fixed bottom-24 right-5 lg:bottom-6 lg:right-6 z-[65] overflow-visible ${
              isPresent ? "" : "pointer-events-none"
            }`}
          >
        {showExportFabMenu && (
          <>
            <div
              className="fixed inset-0 z-40 bg-slate-950/12 dark:bg-black/30 backdrop-blur-[1px]"
              onClick={() => setShowExportFabMenu(false)}
            />
            <div className="gk-fab-popover bp-subcard-lg absolute bottom-[72px] right-0 z-50 w-[284px] sm:w-[304px] rounded-2xl border border-slate-200/90 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 p-2 shadow-[0_20px_48px_-12px_rgba(15,23,42,0.28)] space-y-1">
              <div className="px-2.5 pt-1 pb-1 text-[11px] font-semibold tracking-wide text-slate-400 dark:text-slate-500">
                导出与分享工程
              </div>
              <button
                type="button"
                onClick={async () => {
                  setShowExportFabMenu(false);
                  setParallaxSourceOverride(null);
                  if (activePart) {
                    setPosterInitialStyle("wireframe");
                    setIsPosterModalOpen(true);
                    return;
                  }
                  const fallbackSrc =
                    aiLiveStage?.generatedImageUrl || aiLiveStage?.beforeSrc || "";
                  if (fallbackSrc) {
                    await handlePersistUploadedBaseImage(
                      fallbackSrc,
                      aiLiveStage?.generatedLabel || "零件 1"
                    );
                    setPosterInitialStyle("wireframe");
                    setIsPosterModalOpen(true);
                    return;
                  }
                  setToastMessage("请先上传至少一张零件底图或将 AI 效果图存为新零件，再导出方案名片");
                  setTimeout(() => setToastMessage(null), 3000);
                }}
                className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-accent/10 transition cursor-pointer group"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent/12 text-accent group-hover:bg-accent group-hover:text-white transition-colors">
                  <QrCodeIcon className="h-[18px] w-[18px]" weight="bold" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13.5px] font-bold leading-snug text-slate-900 dark:text-white">
                    导出涂装方案名片
                  </span>
                  <span className="block text-[11px] font-medium leading-snug text-slate-500 dark:text-slate-400 truncate">
                    高清长图 · 全息闪卡 · 扫码还原
                  </span>
                </span>
              </button>
              <button
                type="button"
                onClick={async () => {
                  setShowExportFabMenu(false);
                  setParallaxSourceOverride(null);
                  if (activePart) {
                    setPosterInitialStyle("parallax");
                    setIsPosterModalOpen(true);
                    return;
                  }
                  const fallbackSrc =
                    aiLiveStage?.generatedImageUrl || aiLiveStage?.beforeSrc || "";
                  if (fallbackSrc) {
                    await handlePersistUploadedBaseImage(
                      fallbackSrc,
                      aiLiveStage?.generatedLabel || "零件 1"
                    );
                    setPosterInitialStyle("parallax");
                    setIsPosterModalOpen(true);
                    return;
                  }
                  setToastMessage("请先上传至少一张零件底图或生成 AI 效果图，再制作 2.5D 视差卡片");
                  setTimeout(() => setToastMessage(null), 3000);
                }}
                className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-amber-500/12 transition cursor-pointer group"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 group-hover:bg-amber-500 group-hover:text-white transition-colors">
                  <SparkleIcon className="h-[18px] w-[18px]" weight="fill" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13.5px] font-bold leading-snug text-slate-900 dark:text-white">
                    2.5D 视差卡片（Banana 3）
                  </span>
                  <span className="block text-[11px] font-medium leading-snug text-slate-500 dark:text-slate-400 truncate">
                    原生透明拆层 · 3D 法线点光源 · 独立 HTML
                  </span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowExportFabMenu(false);
                  exportGKMixArchive(project, safePartIdx);
                }}
                className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-accent/10 transition cursor-pointer group"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 group-hover:bg-emerald-500 group-hover:text-white transition-colors">
                  <DownloadSimpleIcon className="h-[18px] w-[18px]" weight="bold" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13.5px] font-bold leading-snug text-slate-900 dark:text-white">
                    导出 .gkmix 完整工程包
                  </span>
                  <span className="block text-[11px] font-medium leading-snug text-slate-500 dark:text-slate-400 truncate">
                    打包色卡叠加 · 取件表 · 视差图层 · 工序
                  </span>
                </span>
              </button>
            </div>
          </>
        )}

        <GlisseClearWrapper
          variant="clear"
          interactive
          className="gk-glisse-fab-shell rounded-full"
          fallbackClassName="contents"
        >
          <button
            type="button"
            onClick={() => {
              setShowExportFabMenu((v) => !v);
              setShowMoreMenu(false);
              setShowCategoryMenu(false);
            }}
            style={{ width: "58px", height: "58px" }}
            className="bp-fab flex items-center justify-center rounded-full bg-accent text-white border border-slate-200/80 dark:border-slate-700 shadow-[0_6px_20px_rgba(15,23,42,0.18)] hover:scale-105 active:scale-95 transition cursor-pointer"
            title="导出涂装方案名片或 .gkmix 工程文件"
            aria-label="导出涂装方案名片或 .gkmix 工程文件"
          >
            <ExportIcon className="h-[26px] w-[26px]" weight="bold" />
          </button>
        </GlisseClearWrapper>
          </motion.div>,
          document.body
        )}

      {/* Shared Swatch Editor Modal */}
      {activePart && (
        <SwatchEditorModal
          isOpen={isSwatchEditorOpen}
          onClose={() => setIsSwatchEditorOpen(false)}
          title={`${project.title} · ${activePart.partName} 色卡排版`}
          imageSrc={activePartImageSrc}
          colors={partColors}
          selectedColor={
            partColors.find((c) => c.id === selectedNode?.id) || partColors[0] || null
          }
          onSelectColor={(c) => setSelectedNodeId(c.id)}
          onUpdateColors={handleUpdateColorsFromEditor}
          onUpdateImageAndColors={(newImageSrc, nextColors) => {
            const nextNodes = colorsToFloatingNodes(nextColors);
            updateActivePart(
              (part) => ({
                ...part,
                sourceImageDataUrl: newImageSrc,
                nodes: nextNodes.map((n) => {
                  const prevNode = part.nodes.find((pn) => pn.id === n.id);
                  return prevNode
                    ? {
                        ...n,
                        basePaintHex: prevNode.basePaintHex,
                        tintBadgeText: prevNode.tintBadgeText,
                        recipeSummary: prevNode.recipeSummary,
                      }
                    : n;
                }),
              }),
              newImageSrc
            );
            if (!project.customCoverImageDataUrl && safePartIdx === 0) {
              createCoverThumbnail(newImageSrc).then((thumb) => {
                if (!thumb) return;
                onUpdateProject((prevProj) =>
                  !prevProj.customCoverImageDataUrl
                    ? { ...prevProj, coverImageDataUrl: thumb }
                    : prevProj
                );
              });
            }
          }}
          settings={swatchSettings}
          onUpdateSettings={onUpdateSwatchSettings}
          lang={lang}
        />
      )}

      {/* Share QR Poster Modal */}
      {activePart && (
        <ProjectSharePosterModal
          isOpen={isPosterModalOpen}
          onClose={() => {
            setIsPosterModalOpen(false);
            setParallaxSourceOverride(null);
          }}
          project={project}
          part={activePart}
          activePartIndex={safePartIdx}
          onSelectPartIndex={(nextIdx) => {
            setParallaxSourceOverride(null);
            setActivePartIndex(nextIdx);
          }}
          catalogPaints={catalogPaints}
          swatchSettings={swatchSettings}
          onUpdateSwatchSettings={onUpdateSwatchSettings}
          onUpdatePartParallaxAssets={(targetPartId, nextAssets) => {
            onUpdateProject((prevProj) => ({
              ...prevProj,
              updatedAt: Date.now(),
              parts: prevProj.parts.map((p) =>
                p.id === targetPartId ? { ...p, parallaxAssets: nextAssets } : p
              ),
            }));
          }}
          onOpenSwatchEditor={() => setIsSwatchEditorOpen(true)}
          initialStylePreset={posterInitialStyle}
          parallaxSourceOverride={parallaxSourceOverride}
          lang={lang}
        />
      )}
    </div>
  );
};

export default PaintProjectDetailView;

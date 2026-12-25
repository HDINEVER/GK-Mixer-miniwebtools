import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { FloatingSwatchNode, PartCanvas } from "../../types";
import { GlisseClearWrapper } from "../GlisseGlassBox";
import {
  AI_PRESET_STYLES,
  AfdianRuntimeConfig,
  AiChannelMode,
  AiPresetStyle,
  AiPresetSubStyle,
  AiRenderQuality,
  AiStudioMode,
  BYOK_PROVIDER_PRESETS,
  ByokConfig,
  ByokProviderId,
  DEFAULT_OFFICIAL_PRICING_MATRIX,
  DEFAULT_POSTER_TEMPLATES,
  DETAIL_CRAFT_OPTIONS,
  DetailCraftId,
  LIGHTING_POS_OPTIONS,
  LightingPosId,
  OFFICIAL_MODEL_CATALOG,
  OfficialModelKey,
  OfficialPricingMatrix,
  PRIMER_TONE_OPTIONS,
  PrimerToneId,
  POSTER_ASPECT_OPTIONS,
  POSTER_PAPER_OPTIONS,
  PosterAbstractPaperId,
  PosterAspectId,
  PosterCustomTexts,
  PosterStyleTemplate,
  REFINE_FINISH_OPTIONS,
  RefineFinishStyle,
  RefineUnpaintedPolicy,
  STUDIO_BG_OPTIONS,
  SURFACE_FINISH_OPTIONS,
  StudioBgId,
  SurfaceFinishId,
  WalletInfo,
  buildPosterPromptBlocks,
  buildPresetPromptBlocks,
  buildRefinePromptBlocks,
  fetchPosterTemplates,
  fetchPresetStyles,
  fetchWalletStatus,
  getOrCreateWalletPasskey,
  getPosterTextSlots,
  loadByokConfig,
  loadCustomPosterTemplates,
  loadPreferredChannel,
  loadPreferredOfficialModel,
  loadPreferredQuality,
  recoverWalletByOrderNo,
  redeemCreditCode,
  resolveEffectivePresetDefaults,
  runAiPaintRender,
  saveByokConfig,
  saveCustomPosterTemplates,
  savePreferredChannel,
  savePreferredOfficialModel,
  savePreferredQuality,
  saveWalletPasskey,
  testByokConnection,
  toStyleThumbUrl,
} from "../../utils/aiPaintStudio";
import {
  DEFAULT_POSE_COACH_COST,
  DEFAULT_POSE_COACH_MODEL,
  POSE_CAMERA_OPTIONS,
  POSE_FX_OPTIONS,
  POSE_GROUNDING_OPTIONS,
  POSE_PRESETS,
  PoseCameraAngleId,
  PoseCoachAnalysis,
  PoseFxId,
  PoseGroundingId,
  PosePresetId,
  buildPosePromptBlocks,
  getPosePresetById,
  runAiPoseCoach,
} from "../../utils/poseStudio";
import { PoseOverlaySvg, PosePresetThumb } from "./PoseCoachOverlay";
import { PresetCraftStackBuilder } from "./PresetCraftStackBuilder";
import { AfdianSponsorWall } from "../AfdianSponsorWall";
import { replaceRefBackgroundWithWhite } from "../../utils/refBackgroundRemoval";
import { localizedBrand } from "../../utils/paintCatalog";
import {
  createAndCopyShareLink,
  WALLET_UPDATED_EVENT,
} from "../../utils/shareLink";
import { downloadPasskeyBackupCard } from "../../utils/passkeyBackupCard";
import { toast } from "../../utils/toastBus";
import MorphStateIcon from "../MorphStateIcon";
import {
  createStoreZipBlob,
  dataUrlToBytes,
  sanitizeZipFilename,
  triggerBlobDownload,
} from "../../utils/zipDownload";
import {
  ArrowCounterClockwiseIcon,
  ArrowSquareOutIcon,
  ArrowsLeftRightIcon,
  CaretDown as CaretDownIcon,
  CaretLeft as CaretLeftIcon,
  CaretRight as CaretRightIcon,
  CaretUp as CaretUpIcon,
  CheckCircleIcon,
  CheckIcon,
  FileZip as FileZipIcon,
  FrameCornersIcon,
  X as XIcon,
  CircleNotchIcon,
  CopyIcon,
  DownloadSimpleIcon,
  ImageSquareIcon,
  KeyIcon,
  LightningIcon,
  LinkSimpleIcon,
  MagicWandIcon,
  PaletteIcon,
  PencilSimpleIcon,
  PlusIcon,
  ShareNetworkIcon,
  ShieldCheckIcon,
  SparkleIcon,
  TrashIcon,
  UploadSimpleIcon,
  WalletIcon,
  WarningIcon,
  PersonArmsSpreadIcon,
  CameraIcon,
  EyeIcon,
  EyeSlashIcon,
  ScanIcon,
  TargetIcon,
  StethoscopeIcon,
  WrenchIcon,
} from "@phosphor-icons/react";

export interface AiStyleRefDockState {
  mode: AiStudioMode;
  useStyleRef: boolean;
  onToggleStyleRef: (checked: boolean) => void;
  autoWhiteBgOnUpload: boolean;
  onToggleAutoWhiteBg: (checked: boolean) => void;
  removingRefBg: boolean;
  removeRefBgStatus: string;
  customStyleRefRawSrc: string | null;
  customStyleRefSrc: string | null;
  customStyleRefHasWhiteBg: boolean;
  customStyleRefUseWhiteBg: boolean;
  onToggleCustomWhiteBg: () => void;
  onRunWhiteBgRemoval: () => void;
  onRequestUploadStyleRef: () => void;
  onClearCustomStyleRef: () => void;
  presetRefItems: { url: string; label: string; hasPreview: boolean }[];
  siblingSubStyles: {
    id: string;
    name: string;
    sampleImageUrl: string;
    active: boolean;
    hasThumb: boolean;
  }[];
  isSubStyleMulti: boolean;
  onSelectSubStyle: (subId: string) => void;
  processSummary: string;
  activePosterTemplate?: PosterStyleTemplate;
  activePosePresetId?: PosePresetId;
}

export interface AiStagePoseOverlayState {
  analysis: PoseCoachAnalysis | null;
  target: "before" | "after";
  visible: boolean;
  activeOverlayId: string | null;
  activeColorKey: string | null;
  analyzing: boolean;
  coachCost: number;
  coachModelLabel: string;
  isByok: boolean;
  isUnlimited: boolean;
  onToggleVisible: () => void;
  onRunCoach: (target: "before" | "after") => void;
}

export interface AiRenderHistoryItem {
  id: string;
  imageDataUrl: string;
  label: string;
  quality: AiRenderQuality;
  createdAt: number;
  saved?: boolean;
}

export interface AiLiveStageState {
  beforeSrc: string;
  dualRawRefSrc: string | null;
  generatedImageUrl: string | null;
  generatedLabel: string;
  hasSavedResult: boolean;
  unsavedCount: number;
  renderHistory: AiRenderHistoryItem[];
  activeHistoryId: string | null;
  onSelectHistory: (id: string) => void;
  onStepHistory: (delta: -1 | 1) => void;
  onRemoveHistory: (id: string) => void;
  onDownloadAllZip: () => void;
  rendering: boolean;
  elapsedSec: number;
  activeEngineLabel: string;
  renderQuality: AiRenderQuality;
  onRequestUpload: () => void;
  onApplyReplace: () => void;
  onApplyNewPart: () => void;
  onDownloadResult: () => void;
  onShareResult: () => void;
  sharingResult: boolean;
  onClearResult: () => void;
  poseOverlay?: AiStagePoseOverlayState;
  refDock: AiStyleRefDockState;
}

/** 渲染在左侧主预览台 (partStageCard) 内的无遮挡底图与前后分割对比画布 */
export const AiLiveComparisonStage: React.FC<{
  stage: AiLiveStageState;
}> = ({ stage }) => {
  const [splitPercent, setSplitPercent] = useState<number>(50);
  const [holdingOriginal, setHoldingOriginal] = useState<boolean>(false);
  const [beforeAspect, setBeforeAspect] = useState<number | null>(null);
  const [afterAspect, setAfterAspect] = useState<number | null>(null);

  useEffect(() => {
    if (stage.generatedImageUrl) {
      setSplitPercent(50);
      setAfterAspect(null);
    }
  }, [stage.generatedImageUrl]);

  useEffect(() => {
    setBeforeAspect(null);
  }, [stage.beforeSrc]);

  const hasAspectMismatch =
    beforeAspect != null &&
    afterAspect != null &&
    Math.abs(Math.log(beforeAspect / afterAspect)) > 0.14;

  if (!stage.beforeSrc) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 p-8 text-center min-h-[260px]">
        <ImageSquareIcon className="h-12 w-12 text-slate-500" />
        <p className="text-xs sm:text-sm font-bold text-slate-300">
          尚未上传模型底图，请上传一张素组、灰模或模拟上色照片
        </p>
        <button
          type="button"
          onClick={stage.onRequestUpload}
          className="gk-btn-primary inline-flex items-center gap-1.5 rounded-xl bg-coral px-4 py-2 text-xs font-extrabold text-white cursor-pointer"
        >
          <UploadSimpleIcon className="h-4 w-4" weight="bold" />
          <span>上传模型照片</span>
        </button>
      </div>
    );
  }

  return (
    <div className="relative w-full flex flex-col items-stretch justify-start select-none gap-2">
      {stage.rendering && (
        <div
          role="status"
          aria-live="polite"
          className="bp-ai-progress bp-subcard w-full rounded-xl border border-accent/40 bg-white/95 dark:bg-slate-900/95 p-2.5 sm:p-3 space-y-2 shadow-sm shrink-0"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="bp-badge bp-badge-accent inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-accent text-white">
                <CircleNotchIcon className="h-3.5 w-3.5 animate-spin" weight="bold" />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    正在绘制漆面与刻线细节
                  </span>
                  <span className="bp-badge rounded-md border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-700 dark:text-slate-200 truncate max-w-[180px]">
                    {stage.activeEngineLabel}
                  </span>
                </div>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                  可自由切换对比已有生成图或浏览其他标签，异常时自动原路退回点数
                </p>
              </div>
            </div>

            <span className="bp-badge shrink-0 rounded-lg border border-accent/35 bg-accent/10 px-2 py-1 font-mono text-xs font-semibold text-accent tabular-nums">
              {stage.elapsedSec}s
            </span>
          </div>

          <div className="bp-ai-progress-track relative h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
            <div className="gk-ai-indeterminate-bar h-full w-2/5 rounded-full bg-accent" />
          </div>
        </div>
      )}

      {stage.generatedImageUrl ? (
        <>
          <div
            className="bp-stage-img relative w-full flex items-center justify-center rounded-lg overflow-hidden"
            style={
              stage.generatedImageUrl.startsWith("data:image/png")
                ? {
                    backgroundImage:
                      "repeating-conic-gradient(#334155 0% 25%, #1e293b 0% 50%)",
                    backgroundSize: "14px 14px",
                  }
                : undefined
            }
          >
            {(() => {
              const showAfterPoseOverlay = Boolean(
                !holdingOriginal &&
                  stage.poseOverlay?.visible &&
                  stage.poseOverlay.target === "after" &&
                  stage.poseOverlay.analysis
              );
              const showBeforePoseOverlayWhileHolding = Boolean(
                holdingOriginal &&
                  stage.poseOverlay?.visible &&
                  stage.poseOverlay.target === "before" &&
                  stage.poseOverlay.analysis
              );
              const hideSplitForOverlay = hasAspectMismatch || showAfterPoseOverlay;
              return (
                <>
                  <div className="relative inline-flex max-w-full items-center justify-center">
                    <img
                      src={holdingOriginal ? stage.beforeSrc : stage.generatedImageUrl}
                      alt="AI 涂装效果图"
                      onLoad={(e) => {
                        const img = e.currentTarget;
                        if (img.naturalWidth > 0 && img.naturalHeight > 0) {
                          const ratio = img.naturalWidth / img.naturalHeight;
                          if (holdingOriginal) {
                            setBeforeAspect(ratio);
                          } else {
                            setAfterAspect(ratio);
                          }
                        }
                      }}
                      className="bp-stage-img max-h-[320px] sm:max-h-[360px] lg:max-h-[min(390px,45dvh)] w-auto max-w-full object-contain rounded-lg block"
                      draggable={false}
                    />
                    {showAfterPoseOverlay && stage.poseOverlay?.analysis && (
                      <PoseOverlaySvg
                        overlays={stage.poseOverlay.analysis.overlays}
                        aspectRatio={afterAspect}
                        activeOverlayId={stage.poseOverlay.activeOverlayId}
                        activeColorKey={stage.poseOverlay.activeColorKey}
                      />
                    )}
                    {showBeforePoseOverlayWhileHolding && stage.poseOverlay?.analysis && (
                      <PoseOverlaySvg
                        overlays={stage.poseOverlay.analysis.overlays}
                        aspectRatio={beforeAspect}
                        activeOverlayId={stage.poseOverlay.activeOverlayId}
                        activeColorKey={stage.poseOverlay.activeColorKey}
                      />
                    )}
                  </div>

                  {/* Hidden probe to measure beforeSrc aspect ratio when split-overlay is hidden */}
                  {!holdingOriginal && hideSplitForOverlay && (
                    <img
                      src={stage.beforeSrc}
                      alt=""
                      aria-hidden="true"
                      onLoad={(e) => {
                        const img = e.currentTarget;
                        if (img.naturalWidth > 0 && img.naturalHeight > 0) {
                          setBeforeAspect(img.naturalWidth / img.naturalHeight);
                        }
                      }}
                      className="hidden"
                    />
                  )}

                  {!holdingOriginal && !hideSplitForOverlay && (
                    <div
                      className="absolute inset-0 flex items-center justify-center pointer-events-none"
                      style={{
                        clipPath: `inset(0 ${100 - splitPercent}% 0 0)`,
                      }}
                    >
                      <img
                        src={stage.beforeSrc}
                        alt="原始底图"
                        onLoad={(e) => {
                          const img = e.currentTarget;
                          if (img.naturalWidth > 0 && img.naturalHeight > 0) {
                            setBeforeAspect(img.naturalWidth / img.naturalHeight);
                          }
                        }}
                        className="bp-stage-img max-h-[320px] sm:max-h-[360px] lg:max-h-[min(390px,45dvh)] w-auto max-w-full object-contain rounded-lg block"
                        draggable={false}
                      />
                    </div>
                  )}

                  {!hideSplitForOverlay && (
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={splitPercent}
                      onChange={(e) => setSplitPercent(Number(e.target.value))}
                      aria-label="原图与AI效果图对比滑杆"
                      className="peer absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-20"
                    />
                  )}

                  {!holdingOriginal && !hideSplitForOverlay && (
                    <div
                      className="bp-compare-divider absolute inset-y-0 z-10 pointer-events-none"
                      style={{ left: `${splitPercent}%` }}
                    >
                      <div className="bp-compare-line relative -translate-x-1/2 h-full w-[2px] bg-white/95 shadow-[0_0_0_1px_rgba(15,23,42,0.55),0_0_10px_rgba(15,23,42,0.45)]">
                        <span className="absolute top-1.5 left-1/2 -translate-x-1/2 h-1.5 w-1.5 rounded-[1px] bg-accent border border-slate-900" />
                        <span className="absolute bottom-1.5 left-1/2 -translate-x-1/2 h-1.5 w-1.5 rounded-[1px] bg-accent border border-slate-900" />
                      </div>
                      <div className="bp-compare-handle absolute top-1/2 -translate-y-1/2 -translate-x-1/2 flex h-8 w-8 items-center justify-center rounded-md border-[1.5px] border-slate-900 dark:border-slate-400 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-[2px_2px_0px_#0F172A] transition-transform duration-150 peer-hover:scale-105 peer-active:scale-95 peer-focus-visible:ring-2 peer-focus-visible:ring-accent">
                        <ArrowsLeftRightIcon className="h-3.5 w-3.5 text-slate-900 dark:text-slate-100" weight="bold" />
                      </div>
                      <span className="bp-compare-readout absolute top-[calc(50%+22px)] -translate-x-1/2 rounded border border-slate-900 bg-slate-900/90 px-1.5 py-0.5 font-mono text-[9px] font-semibold tracking-tight text-white tabular-nums shadow-[1.5px_1.5px_0px_#0F172A] opacity-0 transition-opacity duration-150 peer-hover:opacity-100 peer-active:opacity-100">
                        {Math.round(splitPercent)}%
                      </span>
                    </div>
                  )}

                  {(!hideSplitForOverlay || holdingOriginal) && (
                    <span className="bp-compare-badge absolute top-2 left-2 z-10 rounded-md bg-slate-900/90 border border-white/25 px-2 py-0.5 font-mono text-[10px] font-extrabold text-slate-100 pointer-events-none">
                      原图 (图1)
                    </span>
                  )}
                  <span className="bp-compare-badge bp-compare-badge-accent absolute top-2 right-2 z-10 max-w-[calc(100%-96px)] truncate rounded-md bg-accent/92 border border-slate-900/70 px-2 py-0.5 text-[9.5px] font-extrabold text-white pointer-events-none">
                    ✓ {stage.generatedLabel || "AI 效果图"} · {stage.renderQuality === "1K" ? "1080p" : "2K"}
                  </span>

                  {/* Pose Studio quick overlay controls on generated image */}
                  {stage.refDock.mode === "pose" && stage.poseOverlay && (
                    <div className="absolute bottom-2 left-2 z-30 flex items-center gap-1.5">
                      {stage.poseOverlay.target === "after" && stage.poseOverlay.analysis ? (
                        <button
                          type="button"
                          onClick={stage.poseOverlay.onToggleVisible}
                          className={`bp-btn inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10.5px] font-extrabold cursor-pointer ${
                            stage.poseOverlay.visible
                              ? "bg-emerald-600/95 border-emerald-300/60 text-white"
                              : "bg-slate-900/85 border-white/25 text-slate-200 hover:bg-slate-900"
                          }`}
                        >
                          {stage.poseOverlay.visible ? (
                            <EyeIcon className="h-3.5 w-3.5 shrink-0" weight="bold" />
                          ) : (
                            <EyeSlashIcon className="h-3.5 w-3.5 shrink-0" weight="bold" />
                          )}
                          <span>{stage.poseOverlay.visible ? "隐藏骨骼拆解" : "显示骨骼拆解"}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={stage.poseOverlay.analyzing}
                          onClick={() => stage.poseOverlay?.onRunCoach("after")}
                          className="bp-btn inline-flex items-center gap-1 rounded-lg bg-slate-900/90 hover:bg-slate-900 border border-emerald-400/50 px-2 py-1 text-[10.5px] font-extrabold text-emerald-300 disabled:opacity-50 cursor-pointer"
                          title="使用 Gemini Helium 拆解这张新姿势图的骨骼曲线与空间覆盖框"
                        >
                          {stage.poseOverlay.analyzing ? (
                            <CircleNotchIcon className="h-3.5 w-3.5 animate-spin shrink-0" />
                          ) : (
                            <ScanIcon className="h-3.5 w-3.5 shrink-0" weight="bold" />
                          )}
                          <span>
                            {stage.poseOverlay.analyzing
                              ? "拆解中..."
                              : `拆解新图骨骼${
                                  stage.poseOverlay.isByok || stage.poseOverlay.isUnlimited
                                    ? ""
                                    : ` (${stage.poseOverlay.coachCost}点)`
                                }`}
                          </span>
                        </button>
                      )}
                    </div>
                  )}

                  <button
                    type="button"
                    onMouseDown={() => setHoldingOriginal(true)}
                    onMouseUp={() => setHoldingOriginal(false)}
                    onMouseLeave={() => setHoldingOriginal(false)}
                    onTouchStart={() => setHoldingOriginal(true)}
                    onTouchEnd={() => setHoldingOriginal(false)}
                    className="bp-btn absolute bottom-2 right-2 z-30 rounded-lg bg-slate-900/90 hover:bg-slate-900 border border-white/25 px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer"
                  >
                    按住看原图
                  </button>
                </>
              );
            })()}
          </div>

          {/* Action Bar directly under the Large Comparison Preview */}
          <div className="w-full flex flex-wrap items-center gap-1.5 pt-1 z-30">
            <button
              type="button"
              onClick={stage.onApplyReplace}
              className="gk-btn-primary flex-1 inline-flex h-8 items-center justify-center gap-1 rounded-lg bg-coral hover:opacity-95 px-2.5 text-[11px] font-semibold text-white cursor-pointer whitespace-nowrap"
            >
              <CheckCircleIcon className="h-3.5 w-3.5 shrink-0" weight="fill" />
              <span>设为底图</span>
            </button>
            <button
              type="button"
              onClick={stage.onApplyNewPart}
              className="bp-pill flex-1 inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white/95 dark:bg-slate-800 px-2.5 text-[11px] font-extrabold text-slate-800 dark:text-slate-100 cursor-pointer whitespace-nowrap"
              title="将当前 AI 效果图添加为涂装库新零件，可直接取色排色卡与导出方案名片"
            >
              <PlusIcon className="h-3.5 w-3.5 text-coral shrink-0" weight="bold" />
              <span>存为新零件</span>
            </button>
            <button
              type="button"
              onClick={stage.onDownloadResult}
              className="bp-pill inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white/95 dark:bg-slate-800 px-2.5 text-[11px] font-extrabold text-slate-700 dark:text-slate-200 cursor-pointer whitespace-nowrap"
            >
              <DownloadSimpleIcon className="h-3.5 w-3.5 shrink-0" weight="bold" />
              <span>下载</span>
            </button>
            <button
              type="button"
              disabled={stage.sharingResult}
              onClick={stage.onShareResult}
              className="bp-pill inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-coral/50 bg-coral/10 px-2.5 text-[11px] font-extrabold text-coral hover:bg-coral/15 disabled:opacity-50 cursor-pointer whitespace-nowrap"
              title="生成带预览图的站内分享链接（首次分享赠 +5 点）"
            >
              {stage.sharingResult ? (
                <CircleNotchIcon className="h-3.5 w-3.5 animate-spin shrink-0" />
              ) : (
                <LinkSimpleIcon className="h-3.5 w-3.5 shrink-0" weight="bold" />
              )}
              <span>{stage.sharingResult ? "生成中..." : "分享链接"}</span>
            </button>
            <button
              type="button"
              onClick={stage.onClearResult}
              className="bp-pill inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white/95 dark:bg-slate-800 px-2 text-[11px] font-bold text-slate-600 dark:text-slate-300 cursor-pointer whitespace-nowrap"
              title="清除当前对比预览，返回原始底图"
            >
              <ArrowCounterClockwiseIcon className="h-3.5 w-3.5 shrink-0" />
            </button>
          </div>
          <div
            className={`bp-status-banner w-full rounded-lg px-2.5 py-1 text-[10px] font-bold flex items-center justify-between gap-2 ${
              stage.unsavedCount === 0
                ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30"
                : "bg-amber-500/12 text-amber-800 dark:text-amber-300 border border-amber-500/35"
            }`}
          >
            <span className="min-w-0 flex-1 inline-flex items-center gap-1.5">
              {stage.unsavedCount === 0 ? (
                <>
                  <CheckIcon className="w-3.5 h-3.5 shrink-0" weight="bold" />
                  <span>本次 {stage.renderHistory.length} 张效果图已保存（刷新前可随时切换对比或写入工程）</span>
                </>
              ) : (
                <>
                  <WarningIcon className="w-3.5 h-3.5 shrink-0" weight="bold" />
                  <span>本次有 {stage.unsavedCount} 张效果图仅暂存在当前页面，刷新将丢失，请及时下载或打包保存</span>
                </>
              )}
            </span>
          </div>

          {/* Session Render History Filmstrip (Horizontal scroll + Prev/Next + 1-click ZIP Batch Download) */}
          {stage.renderHistory.length > 0 && (
            <div className="bp-subcard w-full rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-white/80 dark:bg-slate-900/75 p-2 space-y-1.5 z-30">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-[10px] font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                    生成记录 ({stage.renderHistory.findIndex((h) => h.id === stage.activeHistoryId) + 1}/{stage.renderHistory.length})
                  </span>
                  {stage.renderHistory.length > 1 && (
                    <div className="inline-flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => stage.onStepHistory(-1)}
                        className="bp-pill inline-flex h-5 w-5 items-center justify-center rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-coral hover:text-coral cursor-pointer"
                        title="查看上一张生成效果图"
                      >
                        <CaretLeftIcon className="h-3 w-3" weight="bold" />
                      </button>
                      <button
                        type="button"
                        onClick={() => stage.onStepHistory(1)}
                        className="bp-pill inline-flex h-5 w-5 items-center justify-center rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-coral hover:text-coral cursor-pointer"
                        title="查看下一张生成效果图"
                      >
                        <CaretRightIcon className="h-3 w-3" weight="bold" />
                      </button>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={stage.onDownloadAllZip}
                  className="bp-pill inline-flex items-center gap-1 rounded-md border border-coral/50 bg-coral/10 px-2 py-0.5 text-[10px] font-extrabold text-coral hover:bg-coral/15 transition cursor-pointer whitespace-nowrap shrink-0"
                  title="将本次生成的全部效果图打包成一个 ZIP 压缩包下载"
                >
                  <FileZipIcon className="h-3 w-3 shrink-0" weight="bold" />
                  <span>打包下载 ({stage.renderHistory.length}张 ZIP)</span>
                </button>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 touch-pan-x">
                {stage.renderHistory.map((item, idx) => {
                  const isCurrent = item.id === stage.activeHistoryId;
                  return (
                    <div
                      key={item.id}
                      className={`bp-media-thumb group relative shrink-0 rounded-lg border-2 overflow-hidden transition cursor-pointer ${
                        isCurrent
                          ? "bp-media-thumb-active border-coral ring-1 ring-coral/40 shadow-xs"
                          : "border-slate-200 dark:border-slate-700 opacity-80 hover:opacity-100 hover:border-slate-400"
                      }`}
                      style={{ width: 64, height: 48 }}
                      onClick={() => stage.onSelectHistory(item.id)}
                      title={`#${idx + 1} ${item.label} (${item.quality === "1K" ? "1080p" : "2K"})${item.saved ? " · 已保存" : ""}`}
                    >
                      <img
                        src={item.imageDataUrl}
                        alt={item.label}
                        className="h-full w-full object-cover"
                        draggable={false}
                      />
                      <span className="bp-swatch-overlay-badge absolute left-0.5 bottom-0.5 rounded bg-slate-950/75 px-1 py-0.25 font-mono text-[8.5px] font-semibold text-white leading-none">
                        #{idx + 1}
                      </span>
                      {item.saved && (
                        <span
                          className="absolute right-0.5 bottom-0.5 h-2 w-2 rounded-full bg-emerald-400 border border-slate-950/70"
                          title="已保存"
                        />
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          stage.onRemoveHistory(item.id);
                        }}
                        className="absolute right-0.5 top-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-slate-950/80 text-white opacity-0 group-hover:opacity-100 hover:bg-rose-500 transition cursor-pointer"
                        title="从此记录条移除"
                      >
                        <XIcon className="h-2.5 w-2.5" weight="bold" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      ) : (
        <>
        <div className="relative w-full flex items-center justify-center">
          <div className="relative inline-flex max-w-full items-center justify-center">
            <img
              src={stage.beforeSrc}
              alt="待处理模型底图"
              onLoad={(e) => {
                const img = e.currentTarget;
                if (img.naturalWidth > 0 && img.naturalHeight > 0) {
                  setBeforeAspect(img.naturalWidth / img.naturalHeight);
                }
              }}
              className="bp-stage-img max-h-[320px] sm:max-h-[360px] lg:max-h-[min(390px,45dvh)] w-auto max-w-full object-contain rounded-lg block"
              draggable={false}
            />
            {stage.refDock.mode === "pose" &&
              stage.poseOverlay?.visible &&
              stage.poseOverlay.target === "before" &&
              stage.poseOverlay.analysis && (
                <PoseOverlaySvg
                  overlays={stage.poseOverlay.analysis.overlays}
                  aspectRatio={beforeAspect}
                  activeOverlayId={stage.poseOverlay.activeOverlayId}
                  activeColorKey={stage.poseOverlay.activeColorKey}
                />
              )}
          </div>
          <span className="bp-swatch-overlay-badge absolute top-2 left-2 z-10 rounded-full bg-slate-900/80 border border-white/15 px-2.5 py-0.5 text-[10px] font-extrabold text-slate-200 pointer-events-none">
            图1 · {stage.refDock.mode === "pose" ? "待诊断 / 待摆拍原图" : "涂装本体"}
          </span>
          {stage.refDock.mode === "pose" &&
            stage.poseOverlay &&
            stage.poseOverlay.target === "before" &&
            stage.poseOverlay.analysis && (
              <button
                type="button"
                onClick={stage.poseOverlay.onToggleVisible}
                className={`bp-btn absolute top-2 right-2 z-20 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold cursor-pointer ${
                  stage.poseOverlay.visible
                    ? "bg-emerald-600/95 border-emerald-300/60 text-white"
                    : "bg-slate-900/85 border-white/25 text-slate-200 hover:bg-slate-900"
                }`}
              >
                {stage.poseOverlay.visible ? (
                  <EyeIcon className="h-3 w-3 shrink-0" weight="bold" />
                ) : (
                  <EyeSlashIcon className="h-3 w-3 shrink-0" weight="bold" />
                )}
                <span>{stage.poseOverlay.visible ? "隐藏骨骼标注" : "显示骨骼标注"}</span>
              </button>
            )}
          {stage.dualRawRefSrc && (
            <div className="bp-subcard absolute bottom-2.5 left-2.5 flex items-center gap-2 rounded-xl bg-slate-900/90 border border-white/15 p-1.5 pr-3 text-[11px] text-white backdrop-blur-md">
              <img
                src={stage.dualRawRefSrc}
                alt="素组原图参考"
                className="bp-media-thumb h-9 w-9 rounded-lg object-cover border border-white/20"
              />
              <div>
                <div className="font-extrabold text-emerald-400 leading-tight">
                  双图联合锁定已就绪
                </div>
                <div className="text-[10px] text-slate-300 leading-tight">
                  原图锁定锐利刻线 + 模拟上色提供分色
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Even when viewing original base image, keep session history filmstrip accessible */}
        {stage.renderHistory.length > 0 && (
          <div className="bp-subcard w-full rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-white/85 dark:bg-slate-900/75 p-2 space-y-1.5 z-30">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-semibold text-slate-700 dark:text-slate-200">
                本次已生成 {stage.renderHistory.length} 张效果图（点击缩略图随时对比）
              </span>
              <button
                type="button"
                onClick={stage.onDownloadAllZip}
                className="bp-pill inline-flex items-center gap-1 rounded-md border border-coral/50 bg-coral/10 px-2 py-0.5 text-[10px] font-extrabold text-coral hover:bg-coral/15 transition cursor-pointer whitespace-nowrap shrink-0"
              >
                <FileZipIcon className="h-3 w-3 shrink-0" weight="bold" />
                <span>打包下载 ZIP</span>
              </button>
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 touch-pan-x">
              {stage.renderHistory.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => stage.onSelectHistory(item.id)}
                  className="bp-media-thumb relative shrink-0 rounded-lg border border-slate-300 dark:border-slate-700 overflow-hidden hover:border-coral transition cursor-pointer"
                  style={{ width: 60, height: 44 }}
                  title={`点击查看对比 #${idx + 1} ${item.label}`}
                >
                  <img src={item.imageDataUrl} alt={item.label} className="h-full w-full object-cover" />
                  <span className="bp-swatch-overlay-badge absolute left-0.5 bottom-0.5 rounded bg-slate-950/75 px-1 py-0.25 font-mono text-[8.5px] font-semibold text-white leading-none">
                    #{idx + 1}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
        </>
      )}
    </div>
  );
};

/**
 * 海报模板无 IP 预览缩略图：
 * - 所有内置海报模板均绑定了基于原创测试素体 GK-00 生成的轻量 `.webp` 预览图（`/ai-style-thumbs/poster_*.webp`）；
 * - 自定义模板或图片加载失败时，自动降级为 100% 原创无 IP 矢量微缩版式预览卡。
 */
const PosterTemplateThumb: React.FC<{
  tpl: PosterStyleTemplate;
  className?: string;
}> = ({ tpl, className = "h-[58px] w-[44px]" }) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [tpl.thumbImage]);

  if (tpl.thumbImage && !imgFailed) {
    return (
      <div
        className={`gk-optical-thumb relative shrink-0 overflow-hidden rounded-[10px] bg-slate-100 dark:bg-slate-800 ${className}`}
      >
        <img
          src={tpl.thumbImage}
          alt={`${tpl.name} 局部风格缩略图`}
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="gk-optical-thumb-img h-full w-full object-cover"
        />
      </div>
    );
  }

  const renderSvg = () => {
    switch (tpl.id) {
      case "enamel_pin_card":
        return (
          <svg viewBox="0 0 60 80" className="h-full w-full block" aria-hidden="true">
            <rect width="60" height="80" fill="#ECEFF5" />
            {/* Die-cut chamfered white hanging card */}
            <polygon points="10,7 50,7 54,11 54,73 10,73 6,69 6,11" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
            {/* Top mecha illustration strip */}
            <polygon points="10,7 50,7 54,11 54,24 6,24 6,11" fill="#1E3A8A" />
            <polygon points="28,7 50,7 54,11 54,24 38,24" fill="#3B82F6" opacity="0.85" />
            <polygon points="18,12 26,12 24,20 16,20" fill="#F59E0B" />
            {/* Hang slot */}
            <rect x="13" y="10.5" width="12" height="3.2" rx="1.6" fill="#ECEFF5" />
            {/* Red street label */}
            <rect x="11" y="28" width="14" height="4.5" rx="1" fill="#EF4444" />
            {/* Center glossy SD enamel pin emblem with drop shadow */}
            <circle cx="31" cy="43" r="11" fill="#0F172A" opacity="0.14" />
            <polygon points="30,30 39,36 37,48 23,48 21,36" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.4" strokeLinejoin="round" />
            <polygon points="26,35 34,35 32,41 28,41" fill="#EF4444" />
            <rect x="27" y="42" width="6" height="3" fill="#2563EB" />
            {/* Graffiti accent & hazard stripes */}
            <path d="M27 56 L36 52 L44 57 L48 53" stroke="#0F172A" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="11" y="54" width="11" height="3.2" rx="0.8" fill="#2563EB" />
            <rect x="11" y="59" width="8" height="2.4" rx="0.6" fill="#94A3B8" />
            <rect x="38" y="65" width="11" height="3.2" fill="#FACC15" />
            <rect x="24" y="68" width="10" height="1.8" rx="0.9" fill="#EF4444" />
          </svg>
        );
      case "sky_hobby_special":
        return (
          <svg viewBox="0 0 60 80" className="h-full w-full block" aria-hidden="true">
            <defs>
              <linearGradient id="gkSkyGrad" x1="0" y1="0" x2="0.4" y2="1">
                <stop offset="0%" stopColor="#77ACE5" />
                <stop offset="55%" stopColor="#CDE2F8" />
                <stop offset="100%" stopColor="#F1F6FC" />
              </linearGradient>
            </defs>
            <rect width="60" height="80" fill="url(#gkSkyGrad)" />
            {/* Soft daylight cloud */}
            <ellipse cx="44" cy="24" rx="20" ry="8" fill="#FFFFFF" opacity="0.72" />
            <ellipse cx="16" cy="54" rx="18" ry="7" fill="#FFFFFF" opacity="0.68" />
            {/* Giant blue Swiss issue number & diagonal stripes top-left */}
            <text x="5" y="21" fill="#1D4ED8" opacity="0.78" fontSize="16" fontWeight="900" fontFamily="sans-serif">012</text>
            <rect x="6" y="24" width="23" height="2.8" fill="#1D4ED8" opacity="0.72" />
            <rect x="6" y="29" width="19" height="2" fill="#2563EB" opacity="0.58" />
            <path d="M6 35 L9 32 M11 35 L14 32 M16 35 L19 32 M21 35 L24 32" stroke="#1D4ED8" strokeWidth="1.8" opacity="0.7" />
            {/* Heroic low-angle rising mecha silhouette */}
            <polygon points="24,80 31,42 46,35 60,44 60,80" fill="#1E293B" />
            <polygon points="28,80 34,46 46,40 55,48 52,80" fill="#F8FAFC" />
            <polygon points="36,44 45,41 44,53 35,55" fill="#2563EB" />
            <polygon points="39,47 43,46 43,53 39,54" fill="#DC2626" />
            <polygon points="48,37 59,28 57,41" fill="#E2E8F0" />
          </svg>
        );
      case "dark_magazine_cover":
        return (
          <svg viewBox="0 0 60 80" className="h-full w-full block" aria-hidden="true">
            <rect width="60" height="80" fill="#161920" />
            {/* Giant bold white magazine masthead behind mecha head */}
            <text x="4" y="22" fill="#FFFFFF" fontSize="18" fontWeight="900" letterSpacing="-1" fontFamily="sans-serif">GKM</text>
            <rect x="44" y="4" width="12" height="16" fill="#CBD5E1" opacity="0.88" />
            <text x="46" y="14" fill="#0F172A" fontSize="6.5" fontWeight="800" fontFamily="monospace">017</text>
            {/* Dark studio full-body angular hero overlapping masthead */}
            <polygon points="31,13 38,20 48,21 53,58 43,76 21,76 17,48 25,22" fill="#E2E8F0" />
            <polygon points="26,25 40,25 38,39 24,39" fill="#1E293B" />
            <polygon points="44,21 53,23 51,54 43,52" fill="#64748B" />
            <polygon points="30,15 35,15 34,18 31,18" fill="#F97316" />
            {/* Thin spaced horizontal feature title */}
            <rect x="5" y="42" width="50" height="3.2" fill="#FFFFFF" opacity="0.92" />
            {/* Lower-left editorial TOC lines */}
            <rect x="5" y="56" width="13" height="2" fill="#FFFFFF" opacity="0.85" />
            <rect x="5" y="60" width="17" height="1.5" fill="#94A3B8" opacity="0.75" />
            <rect x="5" y="64" width="15" height="1.5" fill="#94A3B8" opacity="0.65" />
            <rect x="5" y="68" width="19" height="1.5" fill="#94A3B8" opacity="0.55" />
          </svg>
        );
      case "swiss_grain_archive":
        return (
          <svg viewBox="0 0 60 80" className="h-full w-full block" aria-hidden="true">
            <rect width="60" height="80" fill="#8EA6CB" />
            {/* Swiss grid hairlines & bold white title */}
            <line x1="4" y1="6" x2="56" y2="6" stroke="#FFFFFF" strokeWidth="0.8" opacity="0.85" />
            <text x="4" y="15" fill="#FFFFFF" fontSize="8.5" fontWeight="900" fontFamily="sans-serif">RX-SPEC</text>
            <line x1="4" y1="19" x2="56" y2="19" stroke="#FFFFFF" strokeWidth="0.6" opacity="0.6" />
            {/* Dramatic close-up dark angular bust */}
            <polygon points="2,24 22,36 30,27 38,36 58,24 58,30 43,43 58,52 58,80 2,80 2,52 17,43 2,30" fill="#1E2534" />
            {/* Glowing visor & inner core */}
            <rect x="24" y="42" width="4.5" height="2.2" fill="#34D399" />
            <rect x="31.5" y="42" width="4.5" height="2.2" fill="#34D399" />
            <polygon points="28,45 32,45 31,52 29,52" fill="#EF4444" />
            <rect x="25" y="55" width="23" height="13" rx="1.5" fill="#EF4444" opacity="0.88" />
            {/* Crisp white orthographic schematic overlay */}
            <circle cx="11" cy="54" r="4.5" fill="none" stroke="#FFFFFF" strokeWidth="0.9" />
            <line x1="6.5" y1="54" x2="15.5" y2="54" stroke="#FFFFFF" strokeWidth="0.7" />
            <rect x="37" y="65" width="16" height="8" rx="1.5" fill="none" stroke="#FFFFFF" strokeWidth="0.8" />
            <line x1="4" y1="75" x2="56" y2="75" stroke="#FFFFFF" strokeWidth="0.6" opacity="0.7" />
          </svg>
        );
      case "monochrome_chiaroscuro":
        return (
          <svg viewBox="0 0 60 80" className="h-full w-full block" aria-hidden="true">
            <rect width="60" height="80" fill="#1D1E20" />
            {/* Stark hard-edged chiaroscuro off-white silkscreen blocks */}
            <polygon points="10,12 24,18 22,40 12,44 8,32" fill="#ECECE6" />
            <polygon points="29,15 38,20 35,29 27,26" fill="#ECECE6" />
            <polygon points="12,45 26,42 46,66 36,75 18,58" fill="#ECECE6" />
            <polygon points="10,56 18,62 14,78 6,78" fill="#ECECE6" />
            {/* Sharp ink cut lines */}
            <line x1="16" y1="16" x2="15" y2="38" stroke="#1D1E20" strokeWidth="1.8" />
            <line x1="20" y1="46" x2="38" y2="66" stroke="#1D1E20" strokeWidth="2.2" />
            {/* Quiet minimal typography in black negative space */}
            <text x="33" y="42" fill="#ECECE6" fontSize="9.5" fontWeight="900" fontFamily="sans-serif">08</text>
            <rect x="46" y="36" width="9" height="1.5" fill="#ECECE6" opacity="0.85" />
            <rect x="46" y="39.5" width="7" height="1.2" fill="#ECECE6" opacity="0.65" />
          </svg>
        );
      case "serenity_echo_editorial":
        return (
          <svg viewBox="0 0 60 80" className="h-full w-full block" aria-hidden="true">
            {/* Crisp white editorial outer frame + powder ice-blue inner poster field */}
            <rect width="60" height="80" fill="#FFFFFF" />
            <rect x="2.2" y="2.2" width="55.6" height="75.6" fill="#B8CCE4" />
            {/* Solid editorial serif masthead + cascading hollow outline echo rows */}
            <text x="30" y="14" textAnchor="middle" fill="#FFFFFF" fontSize="9.8" fontWeight="700" fontFamily="Georgia, serif" letterSpacing="0.5">SERENITY</text>
            <text x="30" y="24" textAnchor="middle" fill="none" stroke="#FFFFFF" strokeWidth="0.45" opacity="0.72" fontSize="9.8" fontFamily="Georgia, serif" letterSpacing="0.5">SERENITY</text>
            <text x="30" y="34" textAnchor="middle" fill="none" stroke="#FFFFFF" strokeWidth="0.45" opacity="0.6" fontSize="9.8" fontFamily="Georgia, serif" letterSpacing="0.5">SERENITY</text>
            <text x="30" y="44" textAnchor="middle" fill="none" stroke="#FFFFFF" strokeWidth="0.45" opacity="0.48" fontSize="9.8" fontFamily="Georgia, serif" letterSpacing="0.5">SERENITY</text>
            {/* Break-out V-fin tips extending past the white side borders */}
            <polygon points="0,8 23,23 21,27 0,13" fill="#B5B2BE" stroke="#525366" strokeWidth="0.6" />
            <polygon points="60,8 37,23 39,27 60,13" fill="#B5B2BE" stroke="#525366" strokeWidth="0.6" />
            {/* Heroic close-up cool grey-lavender mecha bust breaking past bottom border */}
            <polygon points="26,12 34,12 36,24 44,32 45,45 60,50 60,80 0,80 0,52 15,45 16,32 24,24" fill="#B9B7C5" stroke="#4B4C5E" strokeWidth="0.7" />
            {/* Visor shadow & glowing emerald twin eyes + glowing red chin */}
            <polygon points="20,30 40,30 37,37 23,37" fill="#1E1B29" />
            <polygon points="22,33 28,34 27,36 22,35.5" fill="#4ADE80" />
            <polygon points="38,33 32,34 33,36 38,35.5" fill="#4ADE80" />
            <rect x="28.4" y="40" width="3.2" height="5.5" rx="1" fill="#F43F5E" />
            {/* Vivid glowing neon crimson-magenta psycho-frame chest core */}
            <polygon points="24,52 53,51 50,68 25,67" fill="#E11D48" />
            <polygon points="27,54 49,53.5 47,65 28,64.5" fill="#FB7185" opacity="0.72" />
            {/* Delicate tilted white wireframe square accent over cheek/visor */}
            <rect x="31" y="29" width="11" height="10" fill="none" stroke="#FFFFFF" strokeWidth="0.55" opacity="0.75" transform="rotate(14 36.5 34)" />
            {/* Tiny centered white geometric emblem & editorial caption footer */}
            <circle cx="30" cy="67" r="2" fill="none" stroke="#FFFFFF" strokeWidth="1" />
            <rect x="13" y="72" width="34" height="1.2" fill="#FFFFFF" opacity="0.9" />
            <rect x="18" y="74.5" width="24" height="1" fill="#FFFFFF" opacity="0.75" />
          </svg>
        );
      default:
        return (
          <svg viewBox="0 0 60 80" className="h-full w-full block" aria-hidden="true">
            <rect width="60" height="80" fill="#EFE6D5" />
            <polygon points="0,48 48,0 60,0 60,18 14,64 0,64" fill="#1D4ED8" opacity="0.88" />
            <polygon points="0,66 60,6 60,12 6,66" fill="#D97706" opacity="0.9" />
            <line x1="6" y1="14" x2="26" y2="14" stroke="#1E293B" strokeWidth="0.9" opacity="0.5" />
            <rect x="42" y="64" width="5" height="5" fill="#1D4ED8" />
            <rect x="49" y="64" width="5" height="5" fill="#D97706" />
            <rect x="42" y="71" width="5" height="5" fill="#334155" />
            <rect x="49" y="71" width="5" height="5" fill="#94A3B8" />
          </svg>
        );
    }
  };

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-lg border border-slate-300/80 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 ${className}`}
    >
      {renderSvg()}
    </div>
  );
};

/** 停靠在左侧主舞台下方的「图2 · 当前风格缩略图」极简展示条（仅显示当前选中的风格缩略图 + 点击放大 + 上传自定义参考） */
export const AiStyleRefDock: React.FC<{
  dock: AiStyleRefDockState;
}> = ({ dock }) => {
  const [zoomedImg, setZoomedImg] = useState<{ src: string; label: string } | null>(null);

  const renderLightbox = () =>
    zoomedImg ? (
      <div
        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-6 cursor-zoom-out"
        onClick={() => setZoomedImg(null)}
      >
        <div
          className="relative max-w-2xl max-h-[85vh] rounded-2xl border border-white/20 bg-slate-950 p-3 shadow-2xl space-y-2"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between gap-4 px-1">
            <span className="text-xs font-semibold text-white">{zoomedImg.label}</span>
            <button
              type="button"
              onClick={() => setZoomedImg(null)}
              className="rounded-lg bg-white/10 hover:bg-white/20 px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer"
            >
              关闭
            </button>
          </div>
          <img
            src={zoomedImg.src}
            alt={zoomedImg.label}
            className="max-h-[75vh] w-auto max-w-full rounded-xl object-contain bg-slate-900 mx-auto"
          />
        </div>
      </div>
    ) : null;

  if (dock.mode === "pose") {
    const activePose = getPosePresetById(dock.activePosePresetId || "heroic_s_stand");
    return (
      <div className="bp-subcard rounded-xl border border-slate-200/85 dark:border-slate-700/80 bg-slate-50/90 dark:bg-slate-800/60 p-2.5 text-slate-800 dark:text-slate-100">
        <div className="flex items-center gap-2.5">
          {activePose.thumbImage ? (
            <button
              type="button"
              onClick={() =>
                setZoomedImg({
                  src: activePose.thumbImage!,
                  label: `目标姿势预览 · ${activePose.name}`,
                })
              }
              className="shrink-0 rounded-lg cursor-zoom-in transition hover:scale-[1.03]"
              title="点击放大查看动作效果预览"
            >
              <PosePresetThumb poseId={activePose.id} className="h-[52px] w-[40px]" />
            </button>
          ) : (
            <PosePresetThumb poseId={activePose.id} className="h-[52px] w-[40px]" />
          )}
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5">
                <span className="bp-badge rounded bg-emerald-500/12 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                  摆拍工坊 · 6 层语法
                </span>
                <span className="bp-badge rounded bg-indigo-500/12 border border-indigo-400/35 px-1.5 py-0.5 text-[9px] font-extrabold text-indigo-600 dark:text-indigo-300">
                  {activePose.spineShape} · {activePose.silhouetteLabel}
                </span>
              </div>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">
                视觉体检 (Gemini Helium) + AI 改姿势
              </span>
            </div>
            <div className="text-[11px] text-slate-700 dark:text-slate-200 truncate">
              <span className="font-extrabold">当前目标姿势：</span>
              <span>{dock.processSummary}</span>
            </div>
          </div>
        </div>
        {renderLightbox()}
      </div>
    );
  }
  if (dock.mode === "poster") {
    const activePoster = dock.activePosterTemplate;
    return (
      <div className="bp-subcard rounded-xl border border-slate-200/85 dark:border-slate-700/80 bg-slate-50/90 dark:bg-slate-800/60 p-2.5 text-slate-800 dark:text-slate-100">
        <div className="flex items-center gap-2.5">
          {activePoster &&
            (activePoster.thumbImage ? (
              <button
                type="button"
                onClick={() =>
                  setZoomedImg({
                    src: activePoster.styleRefImage || activePoster.thumbImage!,
                    label: `海报模板预览 · ${activePoster.name}`,
                  })
                }
                className="shrink-0 rounded-lg cursor-zoom-in transition hover:scale-[1.03]"
                title="点击放大查看高清海报风格预览"
              >
                <PosterTemplateThumb tpl={activePoster} className="h-[52px] w-[40px]" />
              </button>
            ) : (
              <PosterTemplateThumb tpl={activePoster} className="h-[52px] w-[40px]" />
            ))}
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="bp-badge rounded bg-coral/12 border border-coral/30 px-2 py-0.5 text-[10px] font-semibold text-coral">
                  完整单幅海报模式
                </span>
                {activePoster?.styleRefImage && (
                  <span className="bp-badge rounded bg-emerald-500/12 border border-emerald-400/35 px-1.5 py-0.5 text-[9px] font-extrabold text-emerald-700 dark:text-emerald-300">
                    画风样板直传 · AI 风格锁定
                  </span>
                )}
                {activePoster?.compositionMode === "reframe" && (
                  <span className="bp-badge rounded bg-indigo-500/12 border border-indigo-400/35 px-1.5 py-0.5 text-[9px] font-extrabold text-indigo-600 dark:text-indigo-300">
                    专属海报镜头重构
                  </span>
                )}
              </div>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">
                {activePoster?.styleRefImage
                  ? "图2风格直传 · 推荐 Nano Banana 3"
                  : "单图直出 · 推荐 Nano Banana 3"}
              </span>
            </div>
            <div className="text-[11px] text-slate-700 dark:text-slate-200 truncate">
              <span className="font-extrabold">当前海报模板：</span>
              <span>{dock.processSummary}</span>
            </div>
          </div>
        </div>
        {renderLightbox()}
      </div>
    );
  }
  const primaryRef = dock.customStyleRefSrc
    ? {
        src: dock.customStyleRefSrc,
        label:
          dock.customStyleRefUseWhiteBg && dock.customStyleRefHasWhiteBg
            ? "自定义参考 · 纯白底"
            : "自定义参考 · 原图",
      }
    : dock.mode === "preset" && dock.presetRefItems.length > 0 && dock.presetRefItems[0].hasPreview
    ? {
        src: toStyleThumbUrl(dock.presetRefItems[0].url),
        label: `局部漆面 · ${dock.presetRefItems[0].label}`,
      }
    : null;

  return (
    <div className="bp-subcard rounded-xl border border-slate-200/85 dark:border-slate-700/80 bg-slate-50/90 dark:bg-slate-800/60 p-2.5 text-slate-800 dark:text-slate-100">
      <div className="flex items-center gap-2.5">
        {/* Click-to-zoom Style Reference Thumbnail */}
        {primaryRef ? (
          <button
            type="button"
            onClick={() => setZoomedImg(primaryRef)}
            className="bp-media-frame relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700 bg-white cursor-zoom-in group"
            title="点击放大查看图2涂装细节"
          >
            <img
              src={primaryRef.src}
              alt={primaryRef.label}
              className={`h-full w-full object-cover transition group-hover:scale-105 ${
                dock.useStyleRef ? "opacity-100" : "opacity-35 grayscale"
              }`}
            />
            {dock.removingRefBg && (
              <div className="absolute inset-0 flex items-center justify-center bg-slate-950/65">
                <CircleNotchIcon className="h-4 w-4 text-coral animate-spin" />
              </div>
            )}
          </button>
        ) : (
          <button
            type="button"
            onClick={dock.onRequestUploadStyleRef}
            className="bp-dashed-box flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 dark:border-slate-600 bg-white/80 dark:bg-slate-900/50 hover:border-coral text-[9px] font-bold text-slate-500 dark:text-slate-400 hover:text-coral transition cursor-pointer"
            title="上传自定义涂装参考样板"
          >
            <ImageSquareIcon className="h-4 w-4 mb-0.5" />
            <span>{dock.presetRefItems.length > 0 ? "云端图" : "传图2"}</span>
          </button>
        )}

        {/* Controls & Status (Single Clean Row, No Duplicate Sub-Style Buttons) */}
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex items-center gap-2 min-w-0">
              <span className="bp-badge rounded bg-coral/12 border border-coral/30 px-1.5 py-0.5 text-[10px] font-semibold text-coral shrink-0">
                {primaryRef
                  ? primaryRef.label
                  : dock.presetRefItems.length > 0
                  ? `云端参考 · ${dock.presetRefItems.map((i) => i.label).join("+")}`
                  : "图2 · 风格样板"}
              </span>
              <label className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={dock.useStyleRef}
                  onChange={(e) => dock.onToggleStyleRef(e.target.checked)}
                  className="h-3.5 w-3.5 accent-coral rounded cursor-pointer"
                />
                <span>参考质感</span>
              </label>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {dock.customStyleRefRawSrc && (
                <>
                  {dock.customStyleRefHasWhiteBg ? (
                    <button
                      type="button"
                      disabled={dock.removingRefBg}
                      onClick={dock.onToggleCustomWhiteBg}
                      className="bp-pill rounded-md border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 cursor-pointer"
                    >
                      {dock.customStyleRefUseWhiteBg ? "切原图" : "纯白底"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={dock.removingRefBg}
                      onClick={dock.onRunWhiteBgRemoval}
                      className="bp-pill rounded-md border border-coral/40 bg-coral/10 px-2 py-0.5 text-[10px] font-bold text-coral cursor-pointer"
                    >
                      {dock.removingRefBg ? "处理中..." : "换白底"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={dock.onClearCustomStyleRef}
                    className="bp-pill rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:text-slate-300 hover:text-rose-500 cursor-pointer"
                  >
                    清除
                  </button>
                </>
              )}
              <button
                type="button"
                disabled={dock.removingRefBg}
                onClick={dock.onRequestUploadStyleRef}
                className="bp-pill inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-0.5 text-[10px] font-extrabold text-slate-800 dark:text-slate-100 hover:border-coral transition cursor-pointer"
              >
                <UploadSimpleIcon className="h-3 w-3 text-coral" weight="bold" />
                <span>{dock.customStyleRefRawSrc ? "换图2" : "传参考图"}</span>
              </button>
            </div>
          </div>

          <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug truncate" title={dock.processSummary}>
            当前工序：{dock.processSummary}
          </p>
        </div>
      </div>

      {/* Fullscreen Lightbox when clicking thumbnail */}
      {renderLightbox()}
    </div>
  );
};

interface AiPaintStudioPanelProps {
  projectTitle: string;
  activePart?: PartCanvas;
  activePartImageSrc?: string;
  hasExternalStage?: boolean;
  onStageStateChange?: (stage: AiLiveStageState) => void;
  onPersistUploadedBaseImage?: (imageDataUrl: string, fileName?: string) => void | Promise<void>;
  onReplaceCoverAndPartImage: (imageDataUrl: string, appliedLabel: string) => void;
  onAppendAsNewPart: (imageDataUrl: string, partName: string, appliedLabel: string) => void;
  onRestoreOriginalBeforeAi?: () => void;
  onOpenParallaxCard?: (sourceImageUrl?: string) => void;
}

const RECHARGE_TIERS = [
  { id: "lite", name: "轻量尝鲜包", price: "¥9.9", points: 60, summary: "主力 8~12 张 · 快出 15~20 张", badge: "尝鲜" },
  { id: "monthly", name: "月度发电会员", price: "¥15/月", points: 100, summary: "主力 14~20 张 · 快出 25~33 张", badge: "月卡" },
  { id: "main", name: "主力涂装包", price: "¥29.9", points: 220, summary: "主力 31~44 张 · 旗舰 14~27 张", badge: "推荐" },
  { id: "studio", name: "工作室进阶包", price: "¥69.9", points: 550, summary: "主力 78~110 张 · 旗舰 36~68 张", badge: "" },
  { id: "bulk", name: "重度囤点包", price: "¥139", points: 1200, summary: "主力 171~240 张 · 旗舰 80~150 张", badge: "超值" },
];

export const AiPaintStudioPanel: React.FC<AiPaintStudioPanelProps> = ({
  projectTitle,
  activePart,
  activePartImageSrc,
  hasExternalStage = false,
  onStageStateChange,
  onPersistUploadedBaseImage,
  onReplaceCoverAndPartImage,
  onAppendAsNewPart,
  onRestoreOriginalBeforeAi,
  onOpenParallaxCard,
}) => {
  const hasStudioRawRef = Boolean(
    activePart?.studioSession?.rawSourceImageDataUrl &&
      activePart.studioSession.rawSourceImageDataUrl.startsWith("data:image")
  );

  const [mode, setMode] = useState<AiStudioMode>(() =>
    hasStudioRawRef ? "refine" : "preset"
  );
  const [channel, setChannel] = useState<AiChannelMode>(() => loadPreferredChannel());
  const [officialModel, setOfficialModel] = useState<OfficialModelKey>(() =>
    loadPreferredOfficialModel()
  );
  const [renderQuality, setRenderQuality] = useState<AiRenderQuality>(() => loadPreferredQuality());
  const [drawerTab, setDrawerTab] = useState<"none" | "models" | "wallet" | "byok">("none");
  const [modelDrawerFilter, setModelDrawerFilter] = useState<
    "all" | "quickrouter" | "transparent" | "ark"
  >("all");
  const topToolbarRef = useRef<HTMLDivElement>(null);

  // Source image states
  const [customUploadedSrc, setCustomUploadedSrc] = useState<string | null>(null);
  const [useUnpaintedRawInPreset, setUseUnpaintedRawInPreset] = useState<boolean>(hasStudioRawRef);
  const [useDualRefInRefine, setUseDualRefInRefine] = useState<boolean>(hasStudioRawRef);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Dynamic Preset Manifest + Process Configurator options
  const [presetStyles, setPresetStyles] = useState<AiPresetStyle[]>(AI_PRESET_STYLES);
  const [selectedPresetId, setSelectedPresetId] = useState<string>(AI_PRESET_STYLES[0].id);
  const [selectedSubStyleIds, setSelectedSubStyleIds] = useState<string[]>(
    AI_PRESET_STYLES[0].subStyles?.[0] ? [AI_PRESET_STYLES[0].subStyles[0].id] : []
  );
  const [finishId, setFinishId] = useState<SurfaceFinishId>(AI_PRESET_STYLES[0].defaultFinish);
  const [crafts, setCrafts] = useState<DetailCraftId[]>([...AI_PRESET_STYLES[0].defaultCrafts]);
  const [bgId, setBgId] = useState<StudioBgId>(AI_PRESET_STYLES[0].defaultBg);
  const [lightingId, setLightingId] = useState<LightingPosId>(AI_PRESET_STYLES[0].defaultLighting);
  const [primerToneId, setPrimerToneId] = useState<PrimerToneId>("mid_grey");

  // Style Reference Sample image (backend R2/static preset slot + user custom upload with local AI white-bg)
  const [customStyleRefRawSrc, setCustomStyleRefRawSrc] = useState<string | null>(null);
  const [customStyleRefWhiteBgSrc, setCustomStyleRefWhiteBgSrc] = useState<string | null>(null);
  const [customStyleRefUseWhiteBg, setCustomStyleRefUseWhiteBg] = useState<boolean>(true);
  const [autoWhiteBgOnUpload, setAutoWhiteBgOnUpload] = useState<boolean>(true);
  const [removingRefBg, setRemovingRefBg] = useState<boolean>(false);
  const [removeRefBgStatus, setRemoveRefBgStatus] = useState<string>("");
  const refBgJobIdRef = useRef<number>(0);
  const customStyleRefSrc = useMemo(() => {
    if (!customStyleRefRawSrc) return null;
    if (customStyleRefUseWhiteBg && customStyleRefWhiteBgSrc) {
      return customStyleRefWhiteBgSrc;
    }
    return customStyleRefRawSrc;
  }, [customStyleRefRawSrc, customStyleRefWhiteBgSrc, customStyleRefUseWhiteBg]);
  const [useStyleRef, setUseStyleRef] = useState<boolean>(true);
  const [loadedRefMap, setLoadedRefMap] = useState<Record<string, boolean>>({});
  const [serverStyleRefMap, setServerStyleRefMap] = useState<Record<string, boolean>>({});
  const [previewTab, setPreviewTab] = useState<"result" | "ref">("ref");
  const styleRefInputRef = useRef<HTMLInputElement>(null);

  const [injectPalette, setInjectPalette] = useState<boolean>(
    Boolean(activePart?.nodes && activePart.nodes.length > 0)
  );
  const [extraPrompt, setExtraPrompt] = useState<string>("");
  const [showFullPromptPreview, setShowFullPromptPreview] = useState<boolean>(false);

  // Refine Mode options
  const [refineFinish, setRefineFinish] = useState<RefineFinishStyle>("matte_studio");
  const [unpaintedPolicy, setUnpaintedPolicy] = useState<RefineUnpaintedPolicy>("keep_clean");

  // Mode 3: Full-Frame Featured Model Poster (Extensible Templates + Custom User Prompts)
  const [builtinPosterTemplates, setBuiltinPosterTemplates] = useState<PosterStyleTemplate[]>(
    DEFAULT_POSTER_TEMPLATES
  );
  const [customPosterTemplates, setCustomPosterTemplates] = useState<PosterStyleTemplate[]>(() =>
    loadCustomPosterTemplates()
  );
  const allPosterTemplates = useMemo(
    () => [...builtinPosterTemplates, ...customPosterTemplates],
    [builtinPosterTemplates, customPosterTemplates]
  );
  const [selectedPosterTemplateId, setSelectedPosterTemplateId] = useState<string>(
    DEFAULT_POSTER_TEMPLATES[0].id
  );
  const [posterTextsByTemplate, setPosterTextsByTemplate] = useState<
    Record<string, PosterCustomTexts>
  >({});
  const activePosterTemplate = useMemo(
    () =>
      allPosterTemplates.find((t) => t.id === selectedPosterTemplateId) ||
      allPosterTemplates[0] ||
      DEFAULT_POSTER_TEMPLATES[0],
    [allPosterTemplates, selectedPosterTemplateId]
  );
  const activePosterTextSlots = useMemo(
    () => getPosterTextSlots(activePosterTemplate.id),
    [activePosterTemplate.id]
  );
  const activePosterTexts: PosterCustomTexts = useMemo(
    () => posterTextsByTemplate[activePosterTemplate.id] || {},
    [posterTextsByTemplate, activePosterTemplate.id]
  );
  const handleChangePosterTextField = (
    key: "mainTitle" | "issueTag" | "subtitle",
    value: string
  ) => {
    setPosterTextsByTemplate((prev) => ({
      ...prev,
      [activePosterTemplate.id]: {
        ...(prev[activePosterTemplate.id] || {}),
        [key]: value,
      },
    }));
  };
  const handleResetActivePosterTexts = () => {
    setPosterTextsByTemplate((prev) => {
      if (!prev[activePosterTemplate.id]) return prev;
      const next = { ...prev };
      delete next[activePosterTemplate.id];
      return next;
    });
  };
  const [posterAspect, setPosterAspect] = useState<PosterAspectId>("auto");
  const [posterPaper, setPosterPaper] = useState<PosterAbstractPaperId>("vintage_cream");
  const [posterIncludeGuides, setPosterIncludeGuides] = useState<boolean>(true);
  const [posterIncludeSwatches, setPosterIncludeSwatches] = useState<boolean>(true);
  const [posterAutoFixStiffPose, setPosterAutoFixStiffPose] = useState<boolean>(false);

  // Mode 4: Pose Studio (A: AI Pose Re-render + B: Gemini Helium Vision Coach)
  const [poseId, setPoseId] = useState<PosePresetId>("heroic_s_stand");
  const [poseCameraId, setPoseCameraId] = useState<PoseCameraAngleId>("low_wide");
  const [poseGroundingId, setPoseGroundingId] = useState<PoseGroundingId>("grounded");
  const [poseFxId, setPoseFxId] = useState<PoseFxId>("clean_physical");
  const [poseApplyCoachTips, setPoseApplyCoachTips] = useState<boolean>(true);
  const [poseCoachCost, setPoseCoachCost] = useState<number>(DEFAULT_POSE_COACH_COST);
  const [poseCoachModel, setPoseCoachModel] = useState<string>(DEFAULT_POSE_COACH_MODEL);
  const [poseCoachBeforeAnalysis, setPoseCoachBeforeAnalysis] =
    useState<PoseCoachAnalysis | null>(null);
  const [poseCoachAfterMap, setPoseCoachAfterMap] = useState<
    Record<string, PoseCoachAnalysis>
  >({});
  const [poseCoachLoading, setPoseCoachLoading] = useState<boolean>(false);
  const [poseOverlayVisible, setPoseOverlayVisible] = useState<boolean>(true);
  const [poseHoverOverlayId, setPoseHoverOverlayId] = useState<string | null>(null);
  const [poseHoverColorKey, setPoseHoverColorKey] = useState<string | null>(null);
  const [poseCheckedStepIds, setPoseCheckedStepIds] = useState<Record<string, boolean>>({});
  const activePosePreset = useMemo(() => getPosePresetById(poseId), [poseId]);
  const [showPosterTemplateForm, setShowPosterTemplateForm] = useState<boolean>(false);
  const [editingPosterTemplateId, setEditingPosterTemplateId] = useState<string | null>(null);
  const [posterTplNameInput, setPosterTplNameInput] = useState<string>("");
  const [posterTplBadgeInput, setPosterTplBadgeInput] = useState<string>("");
  const [posterTplPromptInput, setPosterTplPromptInput] = useState<string>("");
  const [posterTplSupportsPaper, setPosterTplSupportsPaper] = useState<boolean>(false);

  // Wallet & Credits
  const [passkey, setPasskey] = useState<string>(() => getOrCreateWalletPasskey());
  const [restorePasskeyInput, setRestorePasskeyInput] = useState<string>("");
  const [showRestorePasskey, setShowRestorePasskey] = useState<boolean>(false);
  const [wallet, setWallet] = useState<WalletInfo | null>(null);
  const [officialReady, setOfficialReady] = useState<boolean>(true);
  const [officialProviders, setOfficialProviders] = useState<{
    quickrouter: boolean;
    ark: boolean;
  }>({ quickrouter: true, ark: true });
  const [pricingMatrix, setPricingMatrix] = useState<OfficialPricingMatrix>(
    DEFAULT_OFFICIAL_PRICING_MATRIX
  );
  const [redeemInput, setRedeemInput] = useState<string>("");
  const [redeeming, setRedeeming] = useState<boolean>(false);
  const [restoringPasskey, setRestoringPasskey] = useState<boolean>(false);
  const [postRedeemBackupPoints, setPostRedeemBackupPoints] = useState<number | null>(null);
  const [sharingLink, setSharingLink] = useState<boolean>(false);
  const [afdianConfig, setAfdianConfig] = useState<AfdianRuntimeConfig | null>(null);

  const activeModelMeta =
    OFFICIAL_MODEL_CATALOG.find((m) => m.key === officialModel) || OFFICIAL_MODEL_CATALOG[0];
  const activeModelPricing =
    pricingMatrix[officialModel] || DEFAULT_OFFICIAL_PRICING_MATRIX["gemini-3.1-flash-image"];
  const activeCost1k = activeModelPricing.cost1k;
  const activeCost2k = activeModelPricing.cost2k;
  const activeRenderCost = renderQuality === "1K" ? activeCost1k : activeCost2k;

  // BYOK state
  const [byok, setByok] = useState<ByokConfig>(() => loadByokConfig());
  const [testingByok, setTestingByok] = useState<boolean>(false);
  const [byokStatusMsg, setByokStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Render execution state + Session render history filmstrip (up to 16 drafts in memory until refresh)
  const [rendering, setRendering] = useState<boolean>(false);
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [renderHistory, setRenderHistory] = useState<AiRenderHistoryItem[]>([]);
  const [activeHistoryId, setActiveHistoryId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedPasskey, setCopiedPasskey] = useState<boolean>(false);
  const [poseDiagnosisExpanded, setPoseDiagnosisExpanded] = useState<boolean>(true);
  const [poseParamsExpanded, setPoseParamsExpanded] = useState<boolean>(false);
  const [shutterZoomOpen, setShutterZoomOpen] = useState<boolean>(false);
  const [enginePopoverOpen, setEnginePopoverOpen] = useState<boolean>(false);
  const enginePopoverRef = useRef<HTMLDivElement | null>(null);
  const shouldReduceMotion = useReducedMotion();
  const isMacPlatform = useMemo(
    () =>
      typeof navigator !== "undefined" &&
      /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent || ""),
    []
  );

  const activeHistoryItem = useMemo(
    () => renderHistory.find((item) => item.id === activeHistoryId) || null,
    [renderHistory, activeHistoryId]
  );
  const generatedImageUrl = activeHistoryItem?.imageDataUrl || null;
  const generatedLabel = activeHistoryItem?.label || "";
  const hasSavedGeneratedImage = Boolean(activeHistoryItem?.saved);
  const unsavedHistoryCount = useMemo(
    () => renderHistory.filter((item) => !item.saved).length,
    [renderHistory]
  );

  // Warn user before refreshing or closing browser tab if any unsaved AI renders are still in memory
  useEffect(() => {
    if (unsavedHistoryCount === 0) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = `当前有 ${unsavedHistoryCount} 张尚未保存的 AI 涂装效果图，刷新或离开页面将丢失。`;
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, [unsavedHistoryCount]);

  const rechargeUrlUnifans =
    afdianConfig?.homeUrl ||
    (import.meta as any).env?.VITE_RECHARGE_URL_CN ||
    (import.meta as any).env?.VITE_RECHARGE_URL ||
    (import.meta as any).env?.VITE_RECHARGE_URL_UNIFANS ||
    "https://ifdian.net/a/hdinever";
  const rechargeUrlGlobal = (import.meta as any).env?.VITE_RECHARGE_URL_GLOBAL || "";

  const getTierCheckoutUrl = (tierId: string): string => {
    const directUrl = afdianConfig?.planUrls?.[tierId];
    if (directUrl && /^https?:\/\//i.test(directUrl)) {
      return directUrl;
    }
    const planId = afdianConfig?.planIds?.[tierId];
    if (planId) {
      return `https://ifdian.net/order/create?plan_id=${encodeURIComponent(planId)}`;
    }
    return rechargeUrlUnifans;
  };

  // Reset part-specific overrides when user switches part tab
  useEffect(() => {
    setUseUnpaintedRawInPreset(hasStudioRawRef);
    setUseDualRefInRefine(hasStudioRawRef);
    setInjectPalette(Boolean(activePart?.nodes && activePart.nodes.length > 0));
    setCustomUploadedSrc(null);
    setActiveHistoryId(null);
    setPoseCoachBeforeAnalysis(null);
    setPoseCheckedStepIds({});
    setErrorMsg(null);
  }, [activePart?.id, hasStudioRawRef]);

  // Load dynamic preset manifest (/ai-style-refs/presets.json) & poster templates (/ai-style-refs/posters.json)
  useEffect(() => {
    let cancelled = false;
    fetchPresetStyles().then((loaded) => {
      if (cancelled || !loaded || loaded.length === 0) return;
      setPresetStyles(loaded);
    });
    fetchPosterTemplates().then((loaded) => {
      if (cancelled || !loaded || loaded.length === 0) return;
      setBuiltinPosterTemplates(loaded);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSelectPosterTemplate = (tpl: PosterStyleTemplate) => {
    setSelectedPosterTemplateId(tpl.id);
    if (tpl.defaultPaper) {
      setPosterPaper(tpl.defaultPaper);
    }
    if (tpl.defaultAspect) {
      setPosterAspect(tpl.defaultAspect);
    }
  };

  const handleOpenNewPosterTemplate = () => {
    setEditingPosterTemplateId(null);
    setPosterTplNameInput("");
    setPosterTplBadgeInput("自定义");
    setPosterTplPromptInput("");
    setPosterTplSupportsPaper(false);
    setShowPosterTemplateForm(true);
  };

  const handleEditCustomPosterTemplate = (tpl: PosterStyleTemplate) => {
    setEditingPosterTemplateId(tpl.id);
    setPosterTplNameInput(tpl.name);
    setPosterTplBadgeInput(tpl.badge || "自定义");
    setPosterTplPromptInput(tpl.prompt);
    setPosterTplSupportsPaper(Boolean(tpl.supportsPaper));
    setShowPosterTemplateForm(true);
  };

  const handleSaveCustomPosterTemplate = () => {
    const cleanName = posterTplNameInput.trim();
    const cleanPrompt = posterTplPromptInput.trim();
    if (!cleanName || !cleanPrompt) {
      setErrorMsg("请填写海报模板名称和提示词内容");
      return;
    }
    const cleanBadge = posterTplBadgeInput.trim() || "自定义";
    const nextItem: PosterStyleTemplate = {
      id: editingPosterTemplateId || `custom_poster_${Date.now().toString(36)}`,
      name: cleanName,
      badge: cleanBadge,
      desc: cleanPrompt.slice(0, 42) + (cleanPrompt.length > 42 ? "…" : ""),
      prompt: cleanPrompt,
      defaultAspect: posterAspect,
      defaultPaper: posterPaper,
      supportsPaper: posterTplSupportsPaper,
      isCustom: true,
      enabled: true,
    };
    const nextList = editingPosterTemplateId
      ? customPosterTemplates.map((item) => (item.id === editingPosterTemplateId ? nextItem : item))
      : [...customPosterTemplates, nextItem];
    setCustomPosterTemplates(nextList);
    saveCustomPosterTemplates(nextList);
    setSelectedPosterTemplateId(nextItem.id);
    setShowPosterTemplateForm(false);
    setEditingPosterTemplateId(null);
    setErrorMsg(null);
    flashNotice(`已保存特色海报模板「${cleanName}」`);
  };

  const handleDeleteCustomPosterTemplate = (id: string) => {
    const nextList = customPosterTemplates.filter((item) => item.id !== id);
    setCustomPosterTemplates(nextList);
    saveCustomPosterTemplates(nextList);
    if (selectedPosterTemplateId === id) {
      setSelectedPosterTemplateId(builtinPosterTemplates[0]?.id || DEFAULT_POSTER_TEMPLATES[0].id);
    }
    flashNotice("已删除自定义海报模板");
  };

  // Sync wallet balance live when user earns +5 share credits from Project Poster or Swatch Export modals
  useEffect(() => {
    const onWalletUpdated = (e: Event) => {
      const nextWallet = (e as CustomEvent<WalletInfo>).detail;
      if (nextWallet && typeof nextWallet.credits === "number") {
        setWallet(nextWallet);
      }
    };
    window.addEventListener(WALLET_UPDATED_EVENT, onWalletUpdated);
    return () => window.removeEventListener(WALLET_UPDATED_EVENT, onWalletUpdated);
  }, []);

  // Surface Afdian OAuth2 callback notice if user just returned from Afdian login
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("gk_afdian_oauth_notice");
      if (!raw) return;
      sessionStorage.removeItem("gk_afdian_oauth_notice");
      const parsed = JSON.parse(raw);
      if (parsed?.error) {
        setErrorMsg(parsed.error);
      } else if (parsed?.passkey) {
        setPasskey(parsed.passkey);
        flashNotice(
          parsed.bound === "new"
            ? "✓ 已绑定爱发电账号！以后换设备可直接一键登录同步点数"
            : "✓ 已通过爱发电账号同步通行证与剩余点数！"
        );
      }
    } catch {
      // ignore parse errors
    }
  }, []);

  // Fetch wallet credits & model pricing matrix
  useEffect(() => {
    let cancelled = false;
    fetchWalletStatus(passkey)
      .then((res) => {
        if (cancelled) return;
        setWallet(res.wallet);
        setOfficialReady(res.officialReady);
        if (res.afdianConfig) {
          setAfdianConfig(res.afdianConfig);
        }
        if (res.officialProviders) {
          setOfficialProviders(res.officialProviders);
          setOfficialModel((prev) => {
            const meta = OFFICIAL_MODEL_CATALOG.find((m) => m.key === prev);
            const prevProvider = meta?.provider || "quickrouter";
            const prevReady =
              prevProvider === "quickrouter"
                ? res.officialProviders!.quickrouter
                : res.officialProviders!.ark;
            if (!prevReady && res.defaultOfficialModel) {
              return res.defaultOfficialModel;
            }
            return prev;
          });
        }
        if (res.pricingMatrix) {
          setPricingMatrix({
            ...DEFAULT_OFFICIAL_PRICING_MATRIX,
            ...res.pricingMatrix,
          });
        }
        if (typeof res.poseCoachCost === "number" && Number.isFinite(res.poseCoachCost)) {
          setPoseCoachCost(res.poseCoachCost);
        }
        if (typeof res.poseCoachModel === "string" && res.poseCoachModel.trim()) {
          setPoseCoachModel(res.poseCoachModel.trim());
        }
        if (Array.isArray(res.availableStyleRefs)) {
          const nextMap: Record<string, boolean> = {};
          for (const refPath of res.availableStyleRefs) {
            nextMap[refPath] = true;
          }
          setServerStyleRefMap(nextMap);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [passkey]);

  // Elapsed timer while rendering
  useEffect(() => {
    if (!rendering) {
      setElapsedSec(0);
      return;
    }
    const start = Date.now();
    const timer = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - start) / 1000));
    }, 500);
    return () => window.clearInterval(timer);
  }, [rendering]);

  const flashNotice = (msg: string) => {
    toast(msg);
  };

  const primaryBeforeSrc = useMemo(() => {
    if (customUploadedSrc) return customUploadedSrc;
    if (
      mode === "preset" &&
      useUnpaintedRawInPreset &&
      activePart?.studioSession?.rawSourceImageDataUrl
    ) {
      return activePart.studioSession.rawSourceImageDataUrl;
    }
    return activePartImageSrc || activePart?.sourceImageDataUrl || "";
  }, [
    customUploadedSrc,
    mode,
    useUnpaintedRawInPreset,
    activePart?.studioSession?.rawSourceImageDataUrl,
    activePartImageSrc,
    activePart?.sourceImageDataUrl,
  ]);

  const effectiveDualRawRef = useMemo(() => {
    if (
      mode === "refine" &&
      !customUploadedSrc &&
      useDualRefInRefine &&
      activePart?.studioSession?.rawSourceImageDataUrl
    ) {
      return activePart.studioSession.rawSourceImageDataUrl;
    }
    return null;
  }, [mode, customUploadedSrc, useDualRefInRefine, activePart?.studioSession?.rawSourceImageDataUrl]);

  const activePresetObj = useMemo(
    () => presetStyles.find((s) => s.id === selectedPresetId) || presetStyles[0] || AI_PRESET_STYLES[0],
    [presetStyles, selectedPresetId]
  );

  const isSubStyleMulti = activePresetObj.subStyleSelection === "multiple";
  const isPrimerPreset =
    mode === "preset" &&
    (activePresetObj.modeType === "primer" || activePresetObj.id === "primer_grey");

  const activeSubStyles: AiPresetSubStyle[] = useMemo(() => {
    if (!activePresetObj.subStyles || activePresetObj.subStyles.length === 0) return [];
    const matched = activePresetObj.subStyles.filter((s) => selectedSubStyleIds.includes(s.id));
    if (matched.length === 0) return [activePresetObj.subStyles[0]];
    return isSubStyleMulti ? matched : [matched[0]];
  }, [activePresetObj, selectedSubStyleIds, isSubStyleMulti]);

  const primarySubStyleObj: AiPresetSubStyle | null = activeSubStyles[0] || null;

  const activeDefaults = useMemo(
    () => resolveEffectivePresetDefaults(activePresetObj, primarySubStyleObj),
    [activePresetObj, primarySubStyleObj]
  );

  const probeUrls = useMemo(() => {
    const urls: string[] = [];
    for (const sub of activePresetObj.subStyles || []) {
      if (sub.sampleImageUrl && !urls.includes(sub.sampleImageUrl)) {
        urls.push(sub.sampleImageUrl);
      }
    }
    if (activePresetObj.sampleImageUrl && !urls.includes(activePresetObj.sampleImageUrl)) {
      urls.push(activePresetObj.sampleImageUrl);
    }
    return urls;
  }, [activePresetObj.subStyles, activePresetObj.sampleImageUrl]);

  const loadedPresetRefItems = useMemo(() => {
    const isRefReady = (url: string) =>
      loadedRefMap[url] === true || serverStyleRefMap[url] === true;
    if (activeSubStyles.length > 0) {
      const subItems = activeSubStyles
        .filter((sub) => isRefReady(sub.sampleImageUrl))
        .slice(0, 2)
        .map((sub) => ({
          url: sub.sampleImageUrl,
          label: sub.name,
          hasPreview: loadedRefMap[sub.sampleImageUrl] === true,
        }));
      if (subItems.length > 0) return subItems;
    }
    if (isRefReady(activePresetObj.sampleImageUrl)) {
      return [
        {
          url: activePresetObj.sampleImageUrl,
          label: activePresetObj.name,
          hasPreview: loadedRefMap[activePresetObj.sampleImageUrl] === true,
        },
      ];
    }
    return [];
  }, [activeSubStyles, activePresetObj, loadedRefMap, serverStyleRefMap]);

  const effectiveStyleRefSrc = useMemo(() => {
    if (!useStyleRef) return null;
    if (customStyleRefSrc) return customStyleRefSrc;
    if (mode === "preset" && loadedPresetRefItems.length > 0) return loadedPresetRefItems[0].url;
    return null;
  }, [useStyleRef, customStyleRefSrc, mode, loadedPresetRefItems]);

  const activeStyleRefLabels = useMemo(() => {
    if (!useStyleRef) return [];
    if (customStyleRefSrc) return ["自定义作品样板"];
    if (mode === "preset") return loadedPresetRefItems.map((i) => i.label);
    return [];
  }, [useStyleRef, customStyleRefSrc, mode, loadedPresetRefItems]);

  const applyPresetDefaults = (p: AiPresetStyle, sub?: AiPresetSubStyle | null) => {
    const d = resolveEffectivePresetDefaults(p, sub);
    setFinishId(d.finish);
    setCrafts([...d.crafts]);
    setBgId(d.bg);
    setLightingId(d.lighting);
    setPrimerToneId("mid_grey");
    if (p.modeType === "primer" || p.id === "primer_grey") {
      setInjectPalette(false);
    } else if (activePart?.nodes && activePart.nodes.length > 0) {
      setInjectPalette(true);
    }
  };

  const handleSelectPreset = (presetId: string) => {
    setSelectedPresetId(presetId);
    const p = presetStyles.find((s) => s.id === presetId);
    if (p) {
      const firstSub = p.subStyles?.[0] || null;
      setSelectedSubStyleIds(firstSub ? [firstSub.id] : []);
      applyPresetDefaults(p, firstSub);
    } else {
      setSelectedSubStyleIds([]);
    }
  };

  const handleSelectSubStyle = (subId: string) => {
    const sub = activePresetObj.subStyles?.find((s) => s.id === subId) || null;
    if (isSubStyleMulti) {
      setSelectedSubStyleIds((prev) => {
        const exists = prev.includes(subId);
        if (exists) {
          return prev.length <= 1 ? prev : prev.filter((id) => id !== subId);
        }
        return [...prev, subId];
      });
    } else {
      setSelectedSubStyleIds([subId]);
      if (sub) {
        applyPresetDefaults(activePresetObj, sub);
      }
    }
  };

  const isFinishOverridden = mode === "preset" && !isPrimerPreset && finishId !== activeDefaults.finish;
  const isPrimerToneOverridden = isPrimerPreset && primerToneId !== "mid_grey";
  const isBgOverridden = mode === "preset" && bgId !== activeDefaults.bg;
  const isLightingOverridden = mode === "preset" && lightingId !== activeDefaults.lighting;
  const isCraftsOverridden = useMemo(() => {
    if (mode !== "preset" || isPrimerPreset) return false;
    const def = [...activeDefaults.crafts].sort().join(",");
    const cur = [...crafts].sort().join(",");
    return def !== cur;
  }, [mode, isPrimerPreset, activeDefaults.crafts, crafts]);
  const hasAnyOverride = isPrimerPreset
    ? isPrimerToneOverridden || isBgOverridden || isLightingOverridden
    : isFinishOverridden || isBgOverridden || isLightingOverridden || isCraftsOverridden;

  const toggleCraft = (craftId: DetailCraftId) => {
    setCrafts((prev) =>
      prev.includes(craftId) ? prev.filter((id) => id !== craftId) : [...prev, craftId]
    );
  };

  const runWhiteBgRemovalForCustomRef = async (rawSrc: string) => {
    const jobId = ++refBgJobIdRef.current;
    setRemovingRefBg(true);
    setRemoveRefBgStatus("正在准备本地 AI 换白底...");
    setErrorMsg(null);
    try {
      const whiteBgDataUrl = await replaceRefBackgroundWithWhite(rawSrc, {
        maxEdge: 1536,
        backgroundHex: "#FFFFFF",
        onProgress: (p) => {
          if (refBgJobIdRef.current !== jobId) return;
          setRemoveRefBgStatus(p.message);
        },
      });
      if (refBgJobIdRef.current !== jobId) return;
      setCustomStyleRefWhiteBgSrc(whiteBgDataUrl);
      setCustomStyleRefUseWhiteBg(true);
      flashNotice("✓ 已用本地 AI 将参考图背景替换为纯白底（0 点数消耗），可随时切回原图");
    } catch (err: any) {
      if (refBgJobIdRef.current !== jobId) return;
      setCustomStyleRefUseWhiteBg(false);
      flashNotice(
        `⚠ 参考图本地换白底失败（${err?.message || "请检查网络加载模型"}），已保留原参考图`
      );
    } finally {
      if (refBgJobIdRef.current === jobId) {
        setRemovingRefBg(false);
        setRemoveRefBgStatus("");
      }
    }
  };

  const handleClearCustomStyleRef = () => {
    refBgJobIdRef.current += 1;
    setCustomStyleRefRawSrc(null);
    setCustomStyleRefWhiteBgSrc(null);
    setCustomStyleRefUseWhiteBg(true);
    setRemovingRefBg(false);
    setRemoveRefBgStatus("");
  };

  const handleUploadStyleRef = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        const uploadedDataUrl = reader.result;
        refBgJobIdRef.current += 1;
        setCustomStyleRefRawSrc(uploadedDataUrl);
        setCustomStyleRefWhiteBgSrc(null);
        setCustomStyleRefUseWhiteBg(autoWhiteBgOnUpload);
        setUseStyleRef(true);
        setPreviewTab("ref");
        if (autoWhiteBgOnUpload) {
          void runWhiteBgRemovalForCustomRef(uploadedDataUrl);
        } else {
          flashNotice("✓ 已加载自定义参考样板图，生成时将自动学习其喷涂笔触并叠加工序积木");
        }
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const activePoseAnalysis: PoseCoachAnalysis | null = useMemo(() => {
    if (generatedImageUrl && activeHistoryId && poseCoachAfterMap[activeHistoryId]) {
      return poseCoachAfterMap[activeHistoryId];
    }
    return poseCoachBeforeAnalysis;
  }, [generatedImageUrl, activeHistoryId, poseCoachAfterMap, poseCoachBeforeAnalysis]);

  const activePoseOverlayTarget: "before" | "after" = useMemo(() => {
    if (generatedImageUrl && activeHistoryId && poseCoachAfterMap[activeHistoryId]) {
      return "after";
    }
    return "before";
  }, [generatedImageUrl, activeHistoryId, poseCoachAfterMap]);

  const handleSelectPosePreset = (nextPoseId: PosePresetId) => {
    const preset = getPosePresetById(nextPoseId);
    setPoseId(nextPoseId);
    setPoseCameraId(preset.defaultCamera);
    setPoseGroundingId(preset.defaultGrounding);
    setPoseFxId(preset.defaultFx);
  };

  const handleRunPoseCoach = async (target: "before" | "after") => {
    const targetSrc = target === "after" ? generatedImageUrl : primaryBeforeSrc;
    if (!targetSrc) {
      setErrorMsg("请先上传一张模型照片再进行摆拍诊断");
      return;
    }
    if (channel === "byok" && !byok.apiKey.trim()) {
      setDrawerTab("byok");
      setErrorMsg("请先在顶部「自带 API」中填写你的 API Key");
      return;
    }
    setPoseCoachLoading(true);
    setErrorMsg(null);
    try {
      const res = await runAiPoseCoach({
        channel,
        passkey,
        byok,
        imageSrc: targetSrc,
        mode: target === "after" ? "breakdown" : "diagnose",
        targetPoseLabel:
          target === "before" ? `${activePosePreset.name}（${activePosePreset.spineShape}）` : undefined,
      });
      if (res.wallet) {
        setWallet(res.wallet);
        try {
          window.dispatchEvent(new Event(WALLET_UPDATED_EVENT));
        } catch {
          /* ignore */
        }
      }
      if (target === "after" && activeHistoryId) {
        setPoseCoachAfterMap((prev) => ({ ...prev, [activeHistoryId]: res.analysis }));
      } else {
        setPoseCoachBeforeAnalysis(res.analysis);
        setPoseCheckedStepIds({});
      }
      setPoseOverlayVisible(true);
      setPoseDiagnosisExpanded(true);
      flashNotice(
        target === "after"
          ? `已拆解新姿势骨骼与空间框（${res.modelUsed}）`
          : `摆拍体检完成（动态分 ${res.analysis.dynamismScore}/100 · ${res.modelUsed}），彩色引导线已叠加至左侧原图`
      );
    } catch (err: any) {
      if (err?.wallet) {
        setWallet(err.wallet);
      }
      if (err?.code === "INSUFFICIENT_CREDITS") {
        setDrawerTab("wallet");
      }
      setErrorMsg(err?.message || "摆拍视觉诊断失败，请稍后重试");
    } finally {
      setPoseCoachLoading(false);
    }
  };

  const promptAssembly = useMemo(() => {
    const nodes: FloatingSwatchNode[] = activePart?.nodes || [];
    const hasStyleRefImage = Boolean(effectiveStyleRefSrc);
    const isCustomStyleRef = Boolean(useStyleRef && customStyleRefSrc);
    if (mode === "preset") {
      return buildPresetPromptBlocks({
        presetId: selectedPresetId,
        subStyleIds: activeSubStyles.map((s) => s.id),
        presetsList: presetStyles,
        finishId,
        crafts,
        bgId,
        lightingId,
        primerToneId,
        hasStyleRefImage,
        styleRefLabels: activeStyleRefLabels,
        isCustomStyleRef,
        nodes,
        injectPalette,
        extraUserPrompt: extraPrompt,
      });
    }
    if (mode === "poster") {
      return buildPosterPromptBlocks({
        template: activePosterTemplate,
        aspectRatio: posterAspect,
        paperId: posterPaper,
        includeTechGuides: posterIncludeGuides,
        includeMiniSwatches: posterIncludeSwatches,
        hasStyleRefImage: Boolean(activePosterTemplate.styleRefImage),
        nodes,
        injectPalette,
        posterTexts: activePosterTexts,
        autoFixStiffPose: posterAutoFixStiffPose,
        extraUserPrompt: extraPrompt,
      });
    }
    if (mode === "pose") {
      return buildPosePromptBlocks({
        poseId,
        cameraId: poseCameraId,
        groundingId: poseGroundingId,
        fxId: poseFxId,
        bgId,
        lightingId,
        hasDualRawImage: Boolean(effectiveDualRawRef),
        coachAnalysis: poseCoachBeforeAnalysis,
        applyCoachTips: poseApplyCoachTips,
        extraUserPrompt: extraPrompt,
      });
    }
    return buildRefinePromptBlocks({
      hasDualRawImage: Boolean(effectiveDualRawRef),
      hasStyleRefImage,
      isCustomStyleRef,
      finishStyle: refineFinish,
      unpaintedPolicy,
      crafts,
      bgId,
      lightingId,
      nodes,
      injectPalette,
      extraUserPrompt: extraPrompt,
    });
  }, [
    mode,
    selectedPresetId,
    activeSubStyles,
    presetStyles,
    finishId,
    crafts,
    bgId,
    lightingId,
    primerToneId,
    effectiveStyleRefSrc,
    activeStyleRefLabels,
    useStyleRef,
    customStyleRefSrc,
    activePart?.nodes,
    injectPalette,
    extraPrompt,
    effectiveDualRawRef,
    refineFinish,
    unpaintedPolicy,
    activePosterTemplate,
    activePosterTexts,
    posterAspect,
    posterPaper,
    posterIncludeGuides,
    posterIncludeSwatches,
    posterAutoFixStiffPose,
    poseId,
    poseCameraId,
    poseGroundingId,
    poseFxId,
    poseCoachBeforeAnalysis,
    poseApplyCoachTips,
  ]);
  const finalPrompt = promptAssembly.prompt;

  const subStyleSummaryText = activeSubStyles.map((s) => s.name).join(" + ");

  const currentModeSummaryLabel = useMemo(() => {
    if (mode === "preset") {
      return subStyleSummaryText
        ? `AI ${activePresetObj.name} · ${subStyleSummaryText}`
        : `AI ${activePresetObj.name}`;
    }
    if (mode === "poster") {
      const ratioLabel = posterAspect === "auto" ? "原比例" : posterAspect;
      return `AI 特色海报 · ${activePosterTemplate.name} (${ratioLabel})`;
    }
    if (mode === "pose") {
      return `AI 摆拍 · ${activePosePreset.name}`;
    }
    const r = REFINE_FINISH_OPTIONS.find((f) => f.id === refineFinish);
    return r ? `AI 精修 · ${r.name.replace(/（.*）/, "")}` : "AI 模拟上色精修";
  }, [
    mode,
    activePresetObj.name,
    subStyleSummaryText,
    refineFinish,
    activePosterTemplate.name,
    posterAspect,
    activePosePreset.name,
  ]);

  const handleChannelSwitch = (next: AiChannelMode) => {
    if (next === "official" && channel === "official") {
      setDrawerTab((t) => (t === "models" ? "none" : "models"));
      return;
    }
    setChannel(next);
    savePreferredChannel(next);
    setErrorMsg(null);
    if (next === "byok" && !byok.apiKey.trim()) {
      setDrawerTab("byok");
    } else if (next === "byok" && drawerTab === "models") {
      setDrawerTab("none");
    } else if (drawerTab === "byok" && next === "official") {
      setDrawerTab("none");
    }
  };

  const handleSelectOfficialModel = (key: OfficialModelKey) => {
    setOfficialModel(key);
    savePreferredOfficialModel(key);
    setErrorMsg(null);
    const meta = OFFICIAL_MODEL_CATALOG.find((m) => m.key === key);
    const price = pricingMatrix[key] || DEFAULT_OFFICIAL_PRICING_MATRIX[key];
    if (meta) {
      flashNotice(
        `已切换官方模型：${meta.label}（1080p ${price.cost1k}点 / 2K ${price.cost2k}点）`
      );
    }
  };

  const handleUploadFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === "string") {
        setActiveHistoryId(null);
        setErrorMsg(null);
        // If this project has no persisted part image yet, auto-persist directly into project.parts
        // so the uploaded photo survives leaving & re-entering the project AND unlocks poster export immediately.
        if ((!activePart || !activePartImageSrc) && onPersistUploadedBaseImage) {
          setCustomUploadedSrc(null);
          await onPersistUploadedBaseImage(reader.result, file.name);
        } else {
          setCustomUploadedSrc(reader.result);
        }
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleProviderChange = (providerId: ByokProviderId) => {
    const preset =
      BYOK_PROVIDER_PRESETS.find((p) => p.id === providerId) || BYOK_PROVIDER_PRESETS[0];
    const updated: ByokConfig = {
      ...byok,
      provider: providerId,
      baseUrl: preset.defaultBaseUrl,
      model: preset.defaultModel,
    };
    setByok(updated);
    saveByokConfig(updated);
    setByokStatusMsg(null);
  };

  const handleSaveByokField = (patch: Partial<ByokConfig>) => {
    const updated = { ...byok, ...patch };
    setByok(updated);
    saveByokConfig(updated);
    setByokStatusMsg(null);
  };

  const handleTestByok = async () => {
    if (!byok.apiKey.trim()) {
      setByokStatusMsg({ ok: false, text: "请先粘贴你的 API Key" });
      return;
    }
    setTestingByok(true);
    setByokStatusMsg(null);
    try {
      const msg = await testByokConnection(byok);
      setByokStatusMsg({ ok: true, text: msg });
    } catch (err: any) {
      setByokStatusMsg({ ok: false, text: err?.message || "连接测试失败" });
    } finally {
      setTestingByok(false);
    }
  };

  const handleRedeem = async () => {
    const raw = redeemInput.trim().replace(/\s+/g, "");
    if (!raw) return;
    setRedeeming(true);
    setErrorMsg(null);
    try {
      // Smart detect: if user pastes a Passkey (GKM-XXXX-XXXX-XXXX) directly into the redeem box, switch/sync to it!
      const upper = raw.toUpperCase();
      if (/^GKM-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(upper)) {
        saveWalletPasskey(upper);
        setPasskey(upper);
        setRedeemInput("");
        const status = await fetchWalletStatus(upper);
        setWallet(status.wallet);
        if (status.afdianConfig) setAfdianConfig(status.afdianConfig);
        if (status.wallet.unlimited) {
          flashNotice(`✓ 已激活管理员测试通行证 (${upper}) · ∞ 无限免扣点`);
        } else {
          flashNotice(`✓ 已切换至通行证 ${upper}（当前剩余 ${status.wallet.credits} 点）`);
        }
        return;
      }

      const res = await redeemCreditCode(passkey, raw);
      setRedeemInput("");
      if (res.recoveredFromOrder && res.boundPasskey) {
        saveWalletPasskey(res.boundPasskey);
        setPasskey(res.boundPasskey);
        setWallet(res.wallet);
        flashNotice(
          `✓ 该订单已绑定通行证 ${res.boundPasskey}，已为你自动找回并同步剩余 ${res.wallet.credits} 点！`
        );
      } else if (res.alreadyOnCurrentPasskey) {
        setWallet(res.wallet);
        flashNotice(`✓ 该订单已充入当前通行证，当前剩余 ${res.wallet.credits} 点`);
      } else {
        setWallet(res.wallet);
        setPostRedeemBackupPoints(res.addedPoints || 0);
        flashNotice(`充值成功 +${res.addedPoints} 点，请保存下方通行证备份卡防丢失`);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || "订单号或兑换码核销失败");
    } finally {
      setRedeeming(false);
    }
  };

  const handleRestorePasskey = async () => {
    const candidate = restorePasskeyInput.trim().replace(/\s+/g, "");
    if (!candidate) return;
    setErrorMsg(null);

    // Support recovering remaining balance via Afdian order number (16-36 digits) directly!
    if (/^\d{16,36}$/.test(candidate)) {
      setRestoringPasskey(true);
      try {
        const res = await recoverWalletByOrderNo(passkey, candidate);
        const targetKey = res.boundPasskey || res.wallet.passkey;
        if (targetKey) {
          saveWalletPasskey(targetKey);
          setPasskey(targetKey);
        }
        setWallet(res.wallet);
        setShowRestorePasskey(false);
        setRestorePasskeyInput("");
        if ((res.addedPoints || 0) > 0) {
          setPostRedeemBackupPoints(res.addedPoints || 0);
          flashNotice(`订单核销成功 +${res.addedPoints} 点，当前剩余 ${res.wallet.credits} 点`);
        } else {
          flashNotice(
            `✓ 已凭爱发电订单号找回通行证 (${targetKey})，当前剩余 ${res.wallet.credits} 点`
          );
        }
      } catch (err: any) {
        setErrorMsg(err?.message || "未查到该爱发电订单记录，请确认订单号完整");
      } finally {
        setRestoringPasskey(false);
      }
      return;
    }

    const upper = candidate.toUpperCase();
    if (!saveWalletPasskey(upper)) {
      setErrorMsg("请输入通行证密钥（GKM-XXXX-XXXX-XXXX）或 20+ 位爱发电订单号");
      return;
    }
    setPasskey(upper);
    setShowRestorePasskey(false);
    setRestorePasskeyInput("");
    flashNotice("已切换并同步通行证密钥");
  };

  const handleStartRender = async () => {
    if (!primaryBeforeSrc) {
      setErrorMsg("请先上传一张素组/灰模或模拟上色模型照片");
      return;
    }
    if (channel === "byok" && !byok.apiKey.trim()) {
      setDrawerTab("byok");
      setErrorMsg("请先填写你的自带 API Key，或切换到「官方 Seedream」通道");
      return;
    }

    setRendering(true);
    setErrorMsg(null);

    try {
      const inputSources = effectiveDualRawRef
        ? [effectiveDualRawRef, primaryBeforeSrc]
        : [primaryBeforeSrc];
      const posterStyleRefPath =
        mode === "poster" && activePosterTemplate.styleRefImage
          ? activePosterTemplate.styleRefImage
          : null;
      const styleRefMode: "none" | "preset" | "custom" =
        mode === "pose"
          ? "none"
          : mode === "poster"
          ? posterStyleRefPath
            ? "preset"
            : "none"
          : !useStyleRef
          ? "none"
          : customStyleRefSrc
          ? "custom"
          : mode === "preset" && loadedPresetRefItems.length > 0
          ? "preset"
          : "none";

      const isTransparentBg = mode !== "poster" && bgId === "transparent";
      const res = await runAiPaintRender({
        channel,
        passkey,
        byok,
        officialModel,
        prompt: finalPrompt,
        promptBlocks: promptAssembly.blocks,
        rawImageSources: inputSources,
        styleRefMode,
        presetStyleRefPath:
          styleRefMode === "preset"
            ? posterStyleRefPath || loadedPresetRefItems[0]?.url || null
            : null,
        presetStyleRefPaths:
          styleRefMode === "preset"
            ? posterStyleRefPath
              ? [posterStyleRefPath]
              : loadedPresetRefItems.map((i) => i.url)
            : undefined,
        fallbackStyleRefPath:
          styleRefMode === "preset"
            ? posterStyleRefPath || activePresetObj.sampleImageUrl
            : null,
        customStyleRefSrc: styleRefMode === "custom" ? customStyleRefSrc : null,
        size: renderQuality,
        aspectRatioOverride:
          mode === "poster" && posterAspect !== "auto" ? posterAspect : undefined,
        preserveComposition:
          mode === "pose"
            ? false
            : mode !== "poster" ||
              (activePosterTemplate.compositionMode !== "reframe" &&
                !posterAutoFixStiffPose &&
                posterAspect === "auto"),
        background: isTransparentBg ? "transparent" : "auto",
        outputFormat: isTransparentBg ? "png" : undefined,
      });

      const newItem: AiRenderHistoryItem = {
        id: `ai-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        imageDataUrl: res.imageDataUrl,
        label: currentModeSummaryLabel || "AI 涂装效果图",
        quality: renderQuality,
        createdAt: Date.now(),
        saved: false,
      };
      setRenderHistory((prev) => [...prev, newItem].slice(-16));
      setActiveHistoryId(newItem.id);
      setPreviewTab("result");
      if (res.wallet) {
        setWallet(res.wallet);
      }
      flashNotice("AI 涂装效果图已生成，已自动归入底部缩略图条，可滑动对比或打包 ZIP");
    } catch (err: any) {
      if (err?.wallet) {
        setWallet(err.wallet);
      }
      if (err?.code === "INSUFFICIENT_CREDITS") {
        setDrawerTab("wallet");
      }
      setErrorMsg(err?.message || "生成失败，请稍后重试");
    } finally {
      setRendering(false);
    }
  };

  const markHistorySaved = (id: string) => {
    setRenderHistory((prev) =>
      prev.map((item) => (item.id === id ? { ...item, saved: true } : item))
    );
  };

  const handleStartRenderRef = useRef(handleStartRender);
  handleStartRenderRef.current = handleStartRender;

  // Close in-place engine popover on outside click or Escape
  useEffect(() => {
    if (!enginePopoverOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (enginePopoverRef.current && !enginePopoverRef.current.contains(e.target as Node)) {
        setEnginePopoverOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setEnginePopoverOpen(false);
        setShutterZoomOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [enginePopoverOpen]);

  useEffect(() => {
    if (!shutterZoomOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShutterZoomOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [shutterZoomOpen]);

  // Global studio shutter shortcut: Cmd+Enter (macOS) / Ctrl+Enter (Windows/Linux)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key !== "Enter") return;
      if (rendering || removingRefBg || !primaryBeforeSrc || showPosterTemplateForm) return;
      const target = e.target as HTMLElement | null;
      if (target && target.tagName === "TEXTAREA") return;
      e.preventDefault();
      setEnginePopoverOpen(false);
      void handleStartRenderRef.current();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [rendering, removingRefBg, primaryBeforeSrc, showPosterTemplateForm]);

  const shutterPreview = useMemo(() => {
    if (mode === "pose") {
      const p = getPosePresetById(poseId);
      return { src: p.thumbImage || null, label: p.name };
    }
    if (mode === "poster") {
      return { src: activePosterTemplate.thumbImage || null, label: activePosterTemplate.name };
    }
    if (mode === "preset") {
      const thumbSrc = customStyleRefSrc
        ? customStyleRefSrc
        : loadedPresetRefItems[0]?.hasPreview
        ? toStyleThumbUrl(loadedPresetRefItems[0].url)
        : null;
      return { src: thumbSrc, label: activePresetObj.name };
    }
    return { src: primaryBeforeSrc || null, label: "精修原图" };
  }, [
    mode,
    poseId,
    activePosterTemplate,
    customStyleRefSrc,
    loadedPresetRefItems,
    activePresetObj.name,
    primaryBeforeSrc,
  ]);

  const shutterProgressPct = rendering
    ? Math.min(93, Math.max(12, Math.round(100 * (1 - Math.exp(-(elapsedSec + 1.2) / 14)))))
    : 0;

  const shutterActionLabel = useMemo(() => {
    if (mode === "poster") return generatedImageUrl ? "重绘海报" : "生成海报";
    if (mode === "pose") return generatedImageUrl ? "重绘摆拍" : "生成摆拍";
    if (mode === "refine") return generatedImageUrl ? "重新精修" : "精修成品";
    return generatedImageUrl ? "重绘涂装" : "生成涂装";
  }, [mode, generatedImageUrl]);

  const handleDownloadResult = () => {
    if (!generatedImageUrl || !activeHistoryItem) return;
    const ext = generatedImageUrl.startsWith("data:image/png") ? "png" : "jpg";
    const a = document.createElement("a");
    a.href = generatedImageUrl;
    a.download = `${sanitizeZipFilename(projectTitle || "GK-Mixer")}-${sanitizeZipFilename(
      generatedLabel || "AI涂装"
    )}.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    markHistorySaved(activeHistoryItem.id);
  };

  const handleDownloadAllHistoryZip = () => {
    if (renderHistory.length === 0) return;
    try {
      const entries = renderHistory.map((item, idx) => {
        const { bytes, ext } = dataUrlToBytes(item.imageDataUrl);
        const seq = String(idx + 1).padStart(2, "0");
        const qTag = item.quality === "1K" ? "1080p" : "2K";
        const safeLabel = sanitizeZipFilename(item.label || "AI涂装");
        return {
          filename: `${seq}-${safeLabel}-${qTag}.${ext}`,
          bytes,
        };
      });
      const blob = createStoreZipBlob(entries);
      const zipName = `${sanitizeZipFilename(projectTitle || "GK-Mixer")}-AI涂装效果图(${renderHistory.length}张).zip`;
      triggerBlobDownload(blob, zipName);
      setRenderHistory((prev) => prev.map((item) => ({ ...item, saved: true })));
      flashNotice(`已打包下载全部 ${renderHistory.length} 张效果图 (${zipName})`);
    } catch (err: any) {
      setErrorMsg(err?.message || "打包下载失败，请尝试单张下载");
    }
  };

  const handleStepHistory = (delta: -1 | 1) => {
    if (renderHistory.length === 0) return;
    const idx = renderHistory.findIndex((h) => h.id === activeHistoryId);
    const nextIdx =
      idx === -1
        ? renderHistory.length - 1
        : (idx + delta + renderHistory.length) % renderHistory.length;
    setActiveHistoryId(renderHistory[nextIdx].id);
  };

  const handleRemoveHistoryItem = (id: string) => {
    setRenderHistory((prev) => {
      const idx = prev.findIndex((item) => item.id === id);
      const next = prev.filter((item) => item.id !== id);
      if (activeHistoryId === id) {
        if (next.length === 0) {
          setActiveHistoryId(null);
        } else {
          const fallbackIdx = Math.min(idx, next.length - 1);
          setActiveHistoryId(next[fallbackIdx].id);
        }
      }
      return next;
    });
  };

  const processSummaryText = useMemo(() => {
    if (mode === "pose") {
      const camLabel = POSE_CAMERA_OPTIONS.find((c) => c.id === poseCameraId)?.label || "";
      const grdLabel = POSE_GROUNDING_OPTIONS.find((g) => g.id === poseGroundingId)?.label || "";
      return `${activePosePreset.name}（${activePosePreset.badge}）· ${camLabel} · ${grdLabel}`;
    }
    if (mode === "poster") {
      const ratioLabel = posterAspect === "auto" ? "跟随原图比例" : posterAspect;
      const paperName = activePosterTemplate.supportsPaper
        ? ` · ${
            POSTER_PAPER_OPTIONS.find((p) => p.id === posterPaper)?.name.replace(/（.*）/, "") ||
            "复古米白纸基"
          }`
        : "";
      return `${activePosterTemplate.name} · ${ratioLabel}${paperName}${
        posterIncludeGuides ? " · 制图辅线" : ""
      }${posterIncludeSwatches ? " · 微缩色卡" : ""}`;
    }
    const coreText =
      mode === "preset"
        ? isPrimerPreset
          ? `${activePresetObj.name}(${
              PRIMER_TONE_OPTIONS.find((t) => t.id === primerToneId)?.name || "标准中灰"
            })`
          : `${activePresetObj.name}${
              subStyleSummaryText ? `(${subStyleSummaryText})` : ""
            } · ${SURFACE_FINISH_OPTIONS.find((f) => f.id === finishId)?.name || ""}`
        : REFINE_FINISH_OPTIONS.find((f) => f.id === refineFinish)?.name.replace("（推荐）", "") ||
          "";
    const bgName = STUDIO_BG_OPTIONS.find((b) => b.id === bgId)?.name || "";
    const lightName = LIGHTING_POS_OPTIONS.find((l) => l.id === lightingId)?.name || "";
    const refCountText =
      activeStyleRefLabels.length > 0 ? ` · 已挂${activeStyleRefLabels.length}张参考图` : "";
    return `${coreText} · ${bgName} · ${lightName}${refCountText}`;
  }, [
    mode,
    activePosterTemplate,
    posterAspect,
    posterPaper,
    posterIncludeGuides,
    posterIncludeSwatches,
    isPrimerPreset,
    activePresetObj.name,
    primerToneId,
    subStyleSummaryText,
    finishId,
    refineFinish,
    bgId,
    lightingId,
    activeStyleRefLabels.length,
    activePosePreset.name,
    activePosePreset.badge,
    poseCameraId,
    poseGroundingId,
  ]);

  const siblingSubStylesDock = useMemo(() => {
    if (mode !== "preset" || !activePresetObj.subStyles || activePresetObj.subStyles.length <= 1) {
      return [];
    }
    return activePresetObj.subStyles.map((sub) => ({
      id: sub.id,
      name: sub.name,
      sampleImageUrl: sub.sampleImageUrl,
      active: activeSubStyles.some((s) => s.id === sub.id),
      hasThumb: loadedRefMap[sub.sampleImageUrl] === true,
    }));
  }, [mode, activePresetObj.subStyles, activeSubStyles, loadedRefMap]);

  const handleDownloadPasskeyBackup = () => {
    const ok = downloadPasskeyBackupCard({
      passkey,
      credits: wallet ? wallet.credits : 0,
      unlimited: wallet?.unlimited,
    });
    if (ok) {
      flashNotice("✓ 已导出通行证备份卡 PNG，请保存至相册或备忘录防丢失");
    }
  };

  const handleShareWorkLink = async (imageOverride?: string) => {
    const targetImg = imageOverride || generatedImageUrl || primaryBeforeSrc;
    if (!targetImg) {
      setErrorMsg("请先上传模型照片或生成效果图后再生成分享链接");
      return;
    }
    setSharingLink(true);
    setErrorMsg(null);
    try {
      const swatches = (activePart?.nodes || [])
        .map((n) => n.hex)
        .filter((h) => /^#[0-9A-Fa-f]{6}$/.test(h))
        .slice(0, 6);
      const res = await createAndCopyShareLink({
        kind: generatedImageUrl ? "ai_render" : "project_poster",
        title: `${projectTitle}${activePart?.partName ? ` · ${activePart.partName}` : ""}`,
        subtitle: generatedImageUrl
          ? `${generatedLabel || currentModeSummaryLabel} · ${processSummaryText}`
          : processSummaryText,
        imageDataUrl: targetImg,
        swatches,
      });
      if (res.wallet) setWallet(res.wallet);
      if (res.rewardGranted && res.addedPoints > 0) {
        flashNotice(
          `站内分享链接已复制，首次分享已赠 +${res.addedPoints} 灵感点，粘贴到微信/X/Telegram 将自动展示作品预览卡`
        );
      } else if (res.copied) {
        flashNotice("✓ 分享链接已复制！粘贴到微信/X/Telegram 将自动展示作品预览卡");
      } else {
        flashNotice(`✓ 分享链接已生成：${res.shareUrl}`);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || "生成分享链接失败，请稍后重试");
    } finally {
      setSharingLink(false);
    }
  };

  const stageCallbacksRef = useRef({
    onRequestUpload: () => {},
    onApplyReplace: () => {},
    onApplyNewPart: () => {},
    onDownloadResult: () => {},
    onShareResult: () => {},
    onClearResult: () => {},
    onSelectHistory: (_id: string) => {},
    onStepHistory: (_delta: -1 | 1) => {},
    onRemoveHistory: (_id: string) => {},
    onDownloadAllZip: () => {},
    onToggleStyleRef: (_v: boolean) => {},
    onToggleAutoWhiteBg: (_v: boolean) => {},
    onToggleCustomWhiteBg: () => {},
    onRunWhiteBgRemoval: () => {},
    onRequestUploadStyleRef: () => {},
    onClearCustomStyleRef: () => {},
    onSelectSubStyle: (_id: string) => {},
  });
  stageCallbacksRef.current = {
    onRequestUpload: () => fileInputRef.current?.click(),
    onApplyReplace: () => {
      if (!generatedImageUrl || !activeHistoryItem) return;
      onReplaceCoverAndPartImage(generatedImageUrl, generatedLabel);
      markHistorySaved(activeHistoryItem.id);
      setActiveHistoryId(null);
    },
    onApplyNewPart: () => {
      if (!generatedImageUrl || !activeHistoryItem) return;
      onAppendAsNewPart(
        generatedImageUrl,
        generatedLabel || "AI 涂装效果图",
        generatedLabel
      );
      markHistorySaved(activeHistoryItem.id);
      setActiveHistoryId(null);
    },
    onDownloadResult: handleDownloadResult,
    onShareResult: () => {
      void handleShareWorkLink(generatedImageUrl || undefined);
    },
    onClearResult: () => setActiveHistoryId(null),
    onSelectHistory: (id: string) => setActiveHistoryId(id),
    onStepHistory: (delta: -1 | 1) => handleStepHistory(delta),
    onRemoveHistory: (id: string) => handleRemoveHistoryItem(id),
    onDownloadAllZip: handleDownloadAllHistoryZip,
    onToggleStyleRef: (v: boolean) => setUseStyleRef(v),
    onToggleAutoWhiteBg: (v: boolean) => setAutoWhiteBgOnUpload(v),
    onToggleCustomWhiteBg: () => setCustomStyleRefUseWhiteBg((prev) => !prev),
    onRunWhiteBgRemoval: () => {
      if (customStyleRefRawSrc) void runWhiteBgRemovalForCustomRef(customStyleRefRawSrc);
    },
    onRequestUploadStyleRef: () => styleRefInputRef.current?.click(),
    onClearCustomStyleRef: handleClearCustomStyleRef,
    onSelectSubStyle: (subId: string) => handleSelectSubStyle(subId),
    onTogglePoseOverlay: () => setPoseOverlayVisible((v) => !v),
    onRunPoseCoach: (target: "before" | "after") => {
      void handleRunPoseCoach(target);
    },
  };

  const activeProviderMeta =
    BYOK_PROVIDER_PRESETS.find((p) => p.id === byok.provider) || BYOK_PROVIDER_PRESETS[0];

  // Sync live visual stage + docked style reference state to parent left column (partStageCard)
  useEffect(() => {
    const activeEngineLabel =
      channel === "official"
        ? activeModelMeta.label
        : byok.model.trim() || activeProviderMeta.name;
    onStageStateChange?.({
      beforeSrc: primaryBeforeSrc,
      dualRawRefSrc: effectiveDualRawRef,
      generatedImageUrl,
      generatedLabel,
      hasSavedResult: hasSavedGeneratedImage,
      unsavedCount: unsavedHistoryCount,
      renderHistory,
      activeHistoryId,
      onSelectHistory: (id) => stageCallbacksRef.current.onSelectHistory(id),
      onStepHistory: (delta) => stageCallbacksRef.current.onStepHistory(delta),
      onRemoveHistory: (id) => stageCallbacksRef.current.onRemoveHistory(id),
      onDownloadAllZip: () => stageCallbacksRef.current.onDownloadAllZip(),
      rendering,
      elapsedSec,
      activeEngineLabel,
      renderQuality,
      onRequestUpload: () => stageCallbacksRef.current.onRequestUpload(),
      onApplyReplace: () => stageCallbacksRef.current.onApplyReplace(),
      onApplyNewPart: () => stageCallbacksRef.current.onApplyNewPart(),
      onDownloadResult: () => stageCallbacksRef.current.onDownloadResult(),
      onShareResult: () => stageCallbacksRef.current.onShareResult(),
      sharingResult: sharingLink,
      onClearResult: () => stageCallbacksRef.current.onClearResult(),
      poseOverlay: {
        analysis: activePoseAnalysis,
        target: activePoseOverlayTarget,
        visible: poseOverlayVisible,
        activeOverlayId: poseHoverOverlayId,
        activeColorKey: poseHoverColorKey,
        analyzing: poseCoachLoading,
        coachCost: poseCoachCost,
        coachModelLabel: poseCoachModel,
        isByok: channel === "byok",
        isUnlimited: Boolean(wallet?.unlimited),
        onToggleVisible: () => stageCallbacksRef.current.onTogglePoseOverlay(),
        onRunCoach: (target) => stageCallbacksRef.current.onRunPoseCoach(target),
      },
      refDock: {
        mode,
        useStyleRef,
        onToggleStyleRef: (v) => stageCallbacksRef.current.onToggleStyleRef(v),
        autoWhiteBgOnUpload,
        onToggleAutoWhiteBg: (v) => stageCallbacksRef.current.onToggleAutoWhiteBg(v),
        removingRefBg,
        removeRefBgStatus,
        customStyleRefRawSrc,
        customStyleRefSrc,
        customStyleRefHasWhiteBg: Boolean(customStyleRefWhiteBgSrc),
        customStyleRefUseWhiteBg,
        onToggleCustomWhiteBg: () => stageCallbacksRef.current.onToggleCustomWhiteBg(),
        onRunWhiteBgRemoval: () => stageCallbacksRef.current.onRunWhiteBgRemoval(),
        onRequestUploadStyleRef: () => stageCallbacksRef.current.onRequestUploadStyleRef(),
        onClearCustomStyleRef: () => stageCallbacksRef.current.onClearCustomStyleRef(),
        presetRefItems: loadedPresetRefItems,
        siblingSubStyles: siblingSubStylesDock,
        isSubStyleMulti,
        onSelectSubStyle: (id) => stageCallbacksRef.current.onSelectSubStyle(id),
        processSummary: processSummaryText,
        activePosterTemplate,
        activePosePresetId: poseId,
      },
    });
  }, [
    onStageStateChange,
    primaryBeforeSrc,
    effectiveDualRawRef,
    generatedImageUrl,
    generatedLabel,
    hasSavedGeneratedImage,
    unsavedHistoryCount,
    renderHistory,
    activeHistoryId,
    rendering,
    sharingLink,
    elapsedSec,
    channel,
    activeModelMeta.label,
    activeProviderMeta.name,
    byok.model,
    renderQuality,
    mode,
    useStyleRef,
    autoWhiteBgOnUpload,
    removingRefBg,
    removeRefBgStatus,
    customStyleRefRawSrc,
    customStyleRefSrc,
    customStyleRefWhiteBgSrc,
    customStyleRefUseWhiteBg,
    loadedPresetRefItems,
    siblingSubStylesDock,
    isSubStyleMulti,
    processSummaryText,
    activePosterTemplate,
    poseId,
    activePoseAnalysis,
    activePoseOverlayTarget,
    poseOverlayVisible,
    poseHoverOverlayId,
    poseHoverColorKey,
    poseCoachLoading,
    poseCoachCost,
    poseCoachModel,
    wallet?.unlimited,
  ]);

  return (
    <div className="space-y-3.5">
      {/* 1. Compact Channel & Source Toolbar Card */}
      <div
        ref={topToolbarRef}
        className="bp-subcard rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 p-3 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Channel Switcher */}
          <div className="bp-segmented inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 p-0.5">
            <button
              type="button"
              onClick={() => handleChannelSwitch("official")}
              className={`bp-segmented-item inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                channel === "official"
                  ? "bp-segmented-item-active bg-slate-900 text-white dark:bg-white dark:text-slate-950 shadow-xs"
                  : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
              }`}
              title={channel === "official" ? "点击展开/收起官方模型切换面板" : "切换到官方多模型通道"}
            >
              <LightningIcon
                className={`h-3.5 w-3.5 shrink-0 ${
                  channel === "official" ? "text-current opacity-95" : "text-amber-500 dark:text-amber-400"
                }`}
                weight="fill"
              />
              <span>官方 · {activeModelMeta.shortLabel}</span>
              <span
                className={`bp-badge rounded px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                  channel === "official"
                    ? "gk-active-inline-badge"
                    : "bg-slate-200/80 dark:bg-slate-700/80 text-slate-700 dark:text-slate-200"
                }`}
              >
                {wallet ? (wallet.unlimited ? "∞ 管理员" : `${wallet.credits}点`) : "..."}
              </span>
            </button>
            <button
              type="button"
              onClick={() => handleChannelSwitch("byok")}
              className={`bp-segmented-item inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                channel === "byok"
                  ? "bp-segmented-item-active bg-slate-900 text-white dark:bg-white dark:text-slate-950 shadow-xs"
                  : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <KeyIcon
                className={`h-3.5 w-3.5 shrink-0 ${
                  channel === "byok" ? "text-current opacity-95" : "text-emerald-600 dark:text-emerald-400"
                }`}
                weight="bold"
              />
              <span>自带 API 免费用</span>
              {byok.apiKey.trim() && (
                <span
                  className={`h-2 w-2 rounded-full ${
                    channel === "byok"
                      ? "bg-emerald-300 ring-[1.5px] ring-current/80"
                      : "bg-emerald-500"
                  }`}
                  title="已配置本地 API Key"
                />
              )}
            </button>
          </div>

          {/* Right Quick Actions: Upload / Restore / Model Picker / Wallet or BYOK Config */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="bp-pill inline-flex h-8 items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-xs font-extrabold text-slate-700 dark:text-slate-200 hover:border-coral transition cursor-pointer"
            >
              <UploadSimpleIcon className="h-3.5 w-3.5 text-coral" weight="bold" />
              <span>{customUploadedSrc ? "换一张照片" : "上传素组/灰模照"}</span>
            </button>

            {customUploadedSrc && (
              <>
                {onPersistUploadedBaseImage && (
                  <button
                    type="button"
                    onClick={async () => {
                      const src = customUploadedSrc;
                      setCustomUploadedSrc(null);
                      setActiveHistoryId(null);
                      await onPersistUploadedBaseImage(src);
                    }}
                    className="bp-pill inline-flex h-8 items-center gap-1 rounded-xl border border-coral/45 bg-coral/10 px-2.5 text-xs font-extrabold text-coral hover:bg-coral/15 transition cursor-pointer"
                    title="将当前临时上传的照片持久化保存为本工程的新零件"
                  >
                    <PlusIcon className="h-3.5 w-3.5 shrink-0" weight="bold" />
                    <span>存为工程零件</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setCustomUploadedSrc(null);
                    setActiveHistoryId(null);
                  }}
                  className="bp-pill inline-flex h-8 items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-2.5 text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  <ArrowCounterClockwiseIcon className="h-3.5 w-3.5" />
                  <span>用当前零件图</span>
                </button>
              </>
            )}

            {activePart?.originalBeforeAiImageDataUrl && onRestoreOriginalBeforeAi && (
              <button
                type="button"
                onClick={() => {
                  onRestoreOriginalBeforeAi();
                  setActiveHistoryId(null);
                }}
                className="bp-pill inline-flex h-8 items-center gap-1 rounded-xl border border-amber-500/45 bg-amber-500/10 px-2.5 text-xs font-extrabold text-amber-700 dark:text-amber-300 cursor-pointer"
                title="还原 AI 替换前的原始底图"
              >
                <ArrowCounterClockwiseIcon className="h-3.5 w-3.5" weight="bold" />
                <span>还原原图</span>
              </button>
            )}

            {channel === "official" ? (
              <>
                <button
                  type="button"
                  onClick={() => setDrawerTab((t) => (t === "models" ? "none" : "models"))}
                  className={`inline-flex h-8 items-center gap-1 rounded-xl border px-2.5 text-xs font-extrabold transition cursor-pointer ${
                    drawerTab === "models"
                      ? "bp-subcard-active border-coral bg-coral/10 text-coral"
                      : "bp-pill border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-coral"
                  }`}
                >
                  <SparkleIcon className="h-3.5 w-3.5 text-coral" weight="fill" />
                  <span>切换模型 ({OFFICIAL_MODEL_CATALOG.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDrawerTab((t) => (t === "wallet" ? "none" : "wallet"))}
                  className={`inline-flex h-8 items-center gap-1 rounded-xl border px-2.5 text-xs font-extrabold transition cursor-pointer ${
                    drawerTab === "wallet"
                      ? "bp-subcard-active border-coral bg-coral/10 text-coral"
                      : "bp-pill border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-coral"
                  }`}
                >
                  <WalletIcon className="h-3.5 w-3.5 text-coral" weight="bold" />
                  <span>充值 / 通行证</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setDrawerTab((t) => (t === "byok" ? "none" : "byok"))}
                className={`inline-flex h-8 items-center gap-1 rounded-xl border px-2.5 text-xs font-extrabold transition cursor-pointer ${
                  drawerTab === "byok"
                    ? "bp-subcard-active border-coral bg-coral/10 text-coral"
                    : "bp-pill border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-coral"
                }`}
              >
                <KeyIcon className="h-3.5 w-3.5 text-emerald-500" weight="bold" />
                <span>配置 API Key</span>
              </button>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleUploadFile}
              className="hidden"
            />
          </div>
        </div>

        {/* Dedicated Official Multi-Model Switcher Drawer */}
        {channel === "official" && drawerTab === "models" && (
          <div className="bp-module-card rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-950/70 p-3 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold text-slate-900 dark:text-white">
                  官方生图引擎切换
                </span>
                <span
                  className={`bp-badge rounded px-1.5 py-0.5 text-[10px] font-bold ${
                    officialProviders.quickrouter
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      : "bg-slate-200/80 dark:bg-slate-800 text-slate-500"
                  }`}
                >
                  QuickRouter {officialProviders.quickrouter ? "已接入" : "待配 Key"}
                </span>
                <span
                  className={`bp-badge rounded px-1.5 py-0.5 text-[10px] font-bold ${
                    officialProviders.ark
                      ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                      : "bg-slate-200/80 dark:bg-slate-800 text-slate-500"
                  }`}
                >
                  豆包暂留 {officialProviders.ark ? "可用" : "未配置"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDrawerTab("none")}
                className="text-[11px] font-bold text-slate-500 hover:text-coral cursor-pointer"
              >
                收起
              </button>
            </div>

            {/* Category Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "all", label: `全部模型 (${OFFICIAL_MODEL_CATALOG.length})` },
                  {
                    id: "quickrouter",
                    label: `QuickRouter 主力 (${OFFICIAL_MODEL_CATALOG.filter((m) => m.provider === "quickrouter").length})`,
                  },
                  {
                    id: "transparent",
                    label: `支持透明 PNG (${OFFICIAL_MODEL_CATALOG.filter((m) => m.supportsTransparent).length})`,
                  },
                  {
                    id: "ark",
                    label: `豆包暂留 (${OFFICIAL_MODEL_CATALOG.filter((m) => m.provider === "ark").length})`,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setModelDrawerFilter(tab.id)}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-extrabold transition cursor-pointer ${
                    modelDrawerFilter === tab.id
                      ? "bp-pill-active border-coral bg-coral/12 text-coral"
                      : "bp-pill border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-coral/60"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Model Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {OFFICIAL_MODEL_CATALOG.filter((item) => {
                if (modelDrawerFilter === "quickrouter") return item.provider === "quickrouter";
                if (modelDrawerFilter === "ark") return item.provider === "ark";
                if (modelDrawerFilter === "transparent") return item.supportsTransparent;
                return true;
              }).map((item) => {
                const isSelected = officialModel === item.key;
                const price = pricingMatrix[item.key] || DEFAULT_OFFICIAL_PRICING_MATRIX[item.key];
                const isProviderReady =
                  item.provider === "quickrouter"
                    ? officialProviders.quickrouter
                    : officialProviders.ark;

                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleSelectOfficialModel(item.key)}
                    className={`rounded-xl border p-2.5 text-left transition cursor-pointer flex flex-col justify-between gap-1.5 ${
                      isSelected
                        ? "bp-subcard-active border-coral bg-white dark:bg-slate-900 ring-2 ring-coral/30"
                        : "bp-subcard border-slate-200 dark:border-slate-800 bg-white/85 dark:bg-slate-900/70 hover:border-coral/60"
                    } ${!isProviderReady ? "opacity-65" : ""}`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-start justify-between gap-1.5">
                        <span className="text-xs font-bold text-slate-900 dark:text-white leading-tight">
                          {item.label}
                        </span>
                        {isSelected ? (
                          <CheckCircleIcon className="h-4 w-4 text-coral shrink-0" weight="fill" />
                        ) : item.badge ? (
                          <span
                            className={`bp-badge shrink-0 rounded px-1.5 py-0.5 text-[9px] font-semibold ${
                              item.provider === "ark"
                                ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                                : "bg-coral/12 text-coral"
                            }`}
                          >
                            {item.badge}
                          </span>
                        ) : null}
                      </div>
                      <p className="text-[10px] leading-snug text-slate-500 dark:text-slate-400">
                        {item.desc}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-slate-200/70 dark:border-slate-800/70">
                      <span className="font-mono text-[9px] text-slate-400 truncate">
                        {item.key}
                      </span>
                      <span
                        className={`bp-badge shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${
                          item.provider === "ark"
                            ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                            : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                        }`}
                      >
                        {price.cost1k}/{price.cost2k} 点
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Nano Banana 3 Exclusive 3D / Parallax Capabilities Spotlight */}
            <div className="bp-subcard rounded-xl border border-amber-400/40 bg-amber-500/[0.06] dark:bg-amber-950/25 p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="bp-badge rounded bg-amber-500/20 px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-amber-700 dark:text-amber-300">
                    Nano Banana 3 新特性
                  </span>
                  <span className="text-[11px] font-semibold text-slate-800 dark:text-slate-100">
                    原生 RGBA 透明拆层 · 3D 法线点光源 · 2.5D 视差卡片
                  </span>
                </div>
                <p className="text-[10px] leading-snug text-slate-600 dark:text-slate-300">
                  支持一键拆出透明主体 + 洁净补全底景、单图生成 3D 法线贴图实现 WebGL2 实时点光源打光，以及可改字换语、单独隐底框的 2.5D 视差收藏卡。
                </p>
              </div>
              {onOpenParallaxCard && (
                <button
                  type="button"
                  onClick={() => {
                    setDrawerTab(null);
                    onOpenParallaxCard(generatedImageUrl || primaryBeforeSrc || undefined);
                  }}
                  className="bp-btn gk-btn-secondary shrink-0 inline-flex h-8 items-center justify-center gap-1 rounded-xl border border-amber-500/40 bg-white dark:bg-slate-900 px-3 text-[11px] font-semibold text-amber-700 dark:text-amber-300 hover:border-amber-500 transition cursor-pointer whitespace-nowrap"
                >
                  <SparkleIcon className="h-3.5 w-3.5" weight="fill" />
                  <span>去制作 2.5D 视差卡片 →</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Inline Expandable Wallet / Redeem Accordion */}
        {drawerTab === "wallet" && (
          <div className="bp-module-card rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-950/70 p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-slate-900 dark:text-white">
                  灵感点账户：{wallet?.unlimited ? "∞ 无限测试额度" : `${wallet ? wallet.credits : 0} 点`}（当前 {activeModelMeta.shortLabel} 每次 {activeCost1k}/{activeCost2k} 点）
                </span>
                {wallet?.unlimited && (
                  <span className="bp-badge rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                    管理员测试通行证 · 免扣点
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 flex-wrap shrink-0">
                {afdianConfig?.oauthEnabled && (
                  <a
                    href={`/api/afdian-oauth?action=start&passkey=${encodeURIComponent(passkey)}`}
                    className="bp-pill inline-flex items-center gap-1 rounded-md border border-coral/50 bg-coral/10 px-2 py-0.5 text-[11px] font-extrabold text-coral hover:bg-coral/15 transition"
                    title="使用爱发电账号一键登录，跨设备自动同步通行证与剩余点数"
                  >
                    <LightningIcon className="h-3 w-3" weight="fill" />
                    <span>爱发电一键同步</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setShowRestorePasskey((v) => !v)}
                  className="text-[11px] font-bold text-coral hover:underline cursor-pointer"
                >
                  {showRestorePasskey ? "取消恢复" : "恢复通行证 / 查订单余额"}
                </button>
              </div>
            </div>

            {/* Post-Recharge Mandatory Passkey Backup Reminder */}
            {postRedeemBackupPoints !== null && (
              <div className="bp-subcard-active rounded-xl border border-amber-500/60 bg-amber-500/10 p-2.5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2 text-[11px] leading-relaxed text-amber-900 dark:text-amber-200">
                    <ShieldCheckIcon className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" weight="fill" />
                    <div>
                      <div className="font-semibold">
                        充值成功 +{postRedeemBackupPoints} 点！请立即保存通行证防丢失
                      </div>
                      <div className="text-[10px] opacity-90">
                        全部点数严格绑定在通行证 <code className="font-mono font-semibold">{passkey}</code> 上，清除浏览器缓存或换设备后凭此密钥即可 100% 找回余额。
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPostRedeemBackupPoints(null)}
                    className="text-[10px] font-bold text-amber-700 dark:text-amber-300 hover:underline shrink-0 cursor-pointer"
                  >
                    已保存
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleDownloadPasskeyBackup}
                    className="bp-pill-active gk-btn-primary inline-flex items-center gap-1 rounded-lg bg-coral px-2.5 py-1 text-[11px] font-extrabold text-white cursor-pointer"
                  >
                    <DownloadSimpleIcon className="h-3.5 w-3.5" weight="bold" />
                    <span>一键导出通行证备份卡 (PNG)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(passkey);
                      setCopiedPasskey(true);
                      window.setTimeout(() => setCopiedPasskey(false), 1800);
                      flashNotice("已复制通行证密钥，请粘贴到备忘录保存");
                    }}
                    className="bp-pill inline-flex items-center gap-1 rounded-lg border border-amber-500/50 bg-white dark:bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
                  >
                    <MorphStateIcon
                      active={copiedPasskey}
                      idle={<CopyIcon className="h-3 w-3" />}
                      done={<CheckIcon className="h-3 w-3 text-emerald-500" weight="bold" />}
                    />
                    <span className={copiedPasskey ? "text-emerald-600 dark:text-emerald-400" : ""}>
                      {copiedPasskey ? "已复制密钥" : "复制通行证密钥"}
                    </span>
                  </button>
                </div>
              </div>
            )}

            {/* One-Time Free +5 Share Reward Onboarding Strip */}
            {!wallet?.unlimited && !wallet?.shareRewardClaimed && (
              <div className="bp-subcard flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/[0.08] px-2.5 py-2 text-[11px]">
                <div className="flex items-center gap-1.5 text-slate-800 dark:text-slate-100 min-w-0">
                  <ShareNetworkIcon className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" weight="bold" />
                  <span className="font-bold">
                    免费体验：生成任意作品（渲染图 / 工序名片 / 色卡图）的站内分享链接，即赠一次性 <strong className="text-coral">+5 灵感点</strong>
                  </span>
                </div>
                {primaryBeforeSrc && (
                  <button
                    type="button"
                    disabled={sharingLink}
                    onClick={() => void handleShareWorkLink()}
                    className="bp-pill inline-flex items-center gap-1 rounded-md border border-emerald-600/45 bg-white dark:bg-slate-900 px-2.5 py-1 text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300 hover:border-coral hover:text-coral disabled:opacity-50 cursor-pointer shrink-0"
                  >
                    {sharingLink ? (
                      <CircleNotchIcon className="h-3 w-3 animate-spin" />
                    ) : (
                      <LinkSimpleIcon className="h-3 w-3" weight="bold" />
                    )}
                    <span>{sharingLink ? "生成中..." : "立即分享领 +5 点"}</span>
                  </button>
                )}
              </div>
            )}

            {showRestorePasskey ? (
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={restorePasskeyInput}
                  onChange={(e) => setRestorePasskeyInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && void handleRestorePasskey()}
                  placeholder="粘贴 GKM-xxxx 通行证 或 爱发电订单号找回剩余点数"
                  className="bp-input flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-slate-900 dark:text-white"
                />
                <button
                  type="button"
                  disabled={restoringPasskey || !restorePasskeyInput.trim()}
                  onClick={() => void handleRestorePasskey()}
                  className="bp-pill-active gk-btn-primary inline-flex items-center gap-1 rounded-lg bg-slate-900 dark:bg-white px-3 py-1.5 text-xs font-extrabold text-white dark:text-slate-950 disabled:opacity-50 cursor-pointer shrink-0"
                >
                  {restoringPasskey && <CircleNotchIcon className="h-3.5 w-3.5 animate-spin" />}
                  <span>恢复 / 绑定</span>
                </button>
              </div>
            ) : (
              <div className="bp-subcard flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 px-2.5 py-1.5">
                <div className="flex flex-col min-w-0">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    专属通行证：<code className="font-mono font-bold text-slate-900 dark:text-white">{passkey}</code>
                  </span>
                  <span className="text-[10px] text-slate-400 dark:text-slate-500">
                    点数绑定在此通行证，清缓存/换设备前建议导出备份卡保存
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleDownloadPasskeyBackup}
                    className="bp-pill inline-flex items-center gap-1 rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-1 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:text-coral cursor-pointer"
                    title="导出通行证备份卡图片到相册/电脑，防止清缓存丢失点数"
                  >
                    <DownloadSimpleIcon className="h-3 w-3" weight="bold" />
                    <span>导出备份卡</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(passkey);
                      setCopiedPasskey(true);
                      window.setTimeout(() => setCopiedPasskey(false), 1800);
                      flashNotice("已复制通行证密钥，可粘贴到其他设备同步点数");
                    }}
                    className="bp-pill inline-flex items-center gap-1 rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:text-coral cursor-pointer"
                  >
                    <MorphStateIcon
                      active={copiedPasskey}
                      idle={<CopyIcon className="h-3 w-3" />}
                      done={<CheckIcon className="h-3 w-3 text-emerald-500" weight="bold" />}
                    />
                    <span className={copiedPasskey ? "text-emerald-600 dark:text-emerald-400" : ""}>
                      {copiedPasskey ? "已复制" : "复制"}
                    </span>
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={redeemInput}
                onChange={(e) => setRedeemInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleRedeem()}
                placeholder="输入爱发电订单号（纯数字）或 GKM-xxx 兑换码"
                className="bp-input flex-1 min-w-[190px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 font-mono text-xs text-slate-900 dark:text-white"
              />
              <button
                type="button"
                disabled={redeeming || !redeemInput.trim()}
                onClick={handleRedeem}
                className="bp-pill-active gk-btn-primary inline-flex items-center gap-1 rounded-xl bg-coral hover:opacity-95 disabled:opacity-50 px-3.5 py-1.5 text-xs font-extrabold text-white cursor-pointer"
              >
                {redeeming ? (
                  <CircleNotchIcon className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CheckIcon className="h-3.5 w-3.5" weight="bold" />
                )}
                <span>核销到账</span>
              </button>
            </div>

              <div className="space-y-2.5 pt-1">
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-1.5">
                  {RECHARGE_TIERS.map((t) => {
                    const tierHref = getTierCheckoutUrl(t.id);
                    return (
                      <a
                        key={t.id}
                        href={tierHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`group block rounded-xl border px-2.5 py-2 text-[11px] transition hover:border-coral ${
                          t.badge === "推荐"
                            ? "bp-subcard-active border-coral/60 bg-coral/10 dark:bg-coral/15"
                            : "bp-subcard border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                        }`}
                        title={`前往爱发电选择「${t.name}」(${t.price} · ${t.points}点)`}
                      >
                        <div className="flex items-center justify-between gap-1 font-bold text-slate-900 dark:text-white">
                          <span className="truncate">{t.name}</span>
                          {t.badge ? (
                            <span className="bp-badge rounded bg-coral px-1 py-0.5 text-[9px] font-semibold text-white shrink-0">
                              {t.badge}
                            </span>
                          ) : (
                            <ArrowSquareOutIcon className="h-3 w-3 text-slate-400 group-hover:text-coral shrink-0" />
                          )}
                        </div>
                        <div className="mt-1 font-extrabold text-coral tabular-nums">
                          {t.price} · {t.points}点
                        </div>
                        <div className="mt-0.5 text-[10px] leading-snug text-slate-500 dark:text-slate-400">
                          {t.summary}
                        </div>
                      </a>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="text-slate-500 dark:text-slate-400">
                    点击任意套餐直达爱发电下单；付款后复制「订单号」粘贴上方框 1 秒到账，换设备也可直接贴原订单号找回剩余点数
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    {rechargeUrlUnifans && (
                      <a
                        href={rechargeUrlUnifans}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bp-pill-active gk-btn-primary inline-flex items-center gap-1 rounded-lg bg-coral hover:opacity-95 px-2.5 py-1 text-xs font-extrabold text-white"
                      >
                        <span>前往爱发电充值</span>
                        <ArrowSquareOutIcon className="h-3.5 w-3.5" />
                      </a>
                    )}
                    {rechargeUrlGlobal && (
                      <a
                        href={rechargeUrlGlobal}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bp-pill inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs font-extrabold text-slate-800 dark:text-slate-100"
                      >
                        <span>海外通道</span>
                        <ArrowSquareOutIcon className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </div>

                {/* Live Afdian Sponsor Wall (auto-hides if empty in compact mode) */}
                <AfdianSponsorWall compact fallbackHomeUrl={rechargeUrlUnifans} />
              </div>
          </div>
        )}

        {/* Inline Expandable BYOK 3-line Setup Accordion */}
        {drawerTab === "byok" && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-950/70 p-3 space-y-2.5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {BYOK_PROVIDER_PRESETS.map((p) => {
                const selected = byok.provider === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleProviderChange(p.id)}
                    className={`rounded-xl border p-2 text-left transition cursor-pointer ${
                      selected
                        ? "bp-subcard-active border-coral bg-white dark:bg-slate-900 ring-2 ring-coral/30"
                        : "bp-subcard border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/70"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-bold text-slate-900 dark:text-white truncate">
                        {p.name}
                      </span>
                      {selected && (
                        <CheckCircleIcon className="h-3.5 w-3.5 text-coral shrink-0" weight="fill" />
                      )}
                    </div>
                    <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                      {p.badge}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
              <div className="sm:col-span-5 space-y-1">
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 dark:text-slate-300">
                  <span>API Key（仅存本地浏览器）</span>
                  {activeProviderMeta.keyApplyUrl && (
                    <a
                      href={activeProviderMeta.keyApplyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 text-coral hover:underline"
                    >
                      <span>获取 Key</span>
                      <ArrowSquareOutIcon className="h-3 w-3" />
                    </a>
                  )}
                </div>
                <input
                  type="password"
                  value={byok.apiKey}
                  onChange={(e) => handleSaveByokField({ apiKey: e.target.value })}
                  placeholder={activeProviderMeta.placeholderKey}
                  className="bp-input w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-slate-900 dark:text-white"
                />
              </div>
              <div className="sm:col-span-4 space-y-1">
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300">
                  模型 ID
                </label>
                <input
                  type="text"
                  value={byok.model}
                  onChange={(e) => handleSaveByokField({ model: e.target.value })}
                  placeholder={activeProviderMeta.defaultModel}
                  className="bp-input w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-slate-900 dark:text-white"
                />
              </div>
              <div className="sm:col-span-3">
                <button
                  type="button"
                  disabled={testingByok}
                  onClick={handleTestByok}
                  className="bp-btn w-full inline-flex h-[34px] items-center justify-center gap-1 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 px-2.5 text-xs font-extrabold cursor-pointer"
                >
                  {testingByok ? (
                    <CircleNotchIcon className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <CheckCircleIcon className="h-3.5 w-3.5" weight="bold" />
                  )}
                  <span>测试连通</span>
                </button>
              </div>
            </div>

            {byok.provider === "custom" && (
              <input
                type="text"
                value={byok.baseUrl}
                onChange={(e) => handleSaveByokField({ baseUrl: e.target.value })}
                placeholder="自定义 Base URL，如 https://api.openai.com/v1"
                className="bp-input w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-slate-900 dark:text-white"
              />
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="flex flex-wrap items-center gap-1">
                {activeProviderMeta.modelSuggestions.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => handleSaveByokField({ model: m })}
                    className={`rounded px-1.5 py-0.5 font-mono text-[10px] border cursor-pointer ${
                      byok.model === m
                        ? "bp-pill-active border-coral bg-coral/15 text-coral font-bold"
                        : "bp-pill border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
              {byokStatusMsg && (
                <span
                  className={`font-bold ${
                    byokStatusMsg.ok ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600"
                  }`}
                >
                  {byokStatusMsg.ok ? "✓ " : "⚠ "}
                  {byokStatusMsg.text}
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 2. Main Process-Block Configurator (Left) + Sample & Result Preview (Right) */}
      <div className="bp-subcard rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 p-3.5 sm:p-4 space-y-4">
        {/* Hidden input for uploading user custom paint reference */}
        <input
          ref={styleRefInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleUploadStyleRef}
        />

        {/* Hidden probe images to check which /ai-style-thumbs/<id>.jpg cropped swatches exist */}
        {mode === "preset" && !customStyleRefSrc && (
          <>
            {probeUrls.map((url) => {
              const thumbUrl = toStyleThumbUrl(url);
              return (
                <img
                  key={url}
                  src={thumbUrl}
                  alt=""
                  className="hidden"
                  onLoad={() =>
                    setLoadedRefMap((prev) => (prev[url] === true ? prev : { ...prev, [url]: true }))
                  }
                  onError={() =>
                    setLoadedRefMap((prev) => (prev[url] === false ? prev : { ...prev, [url]: false }))
                  }
                />
              );
            })}
          </>
        )}

        {/* Four Core Modes - Compact Responsive Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          <button
            type="button"
            onClick={() => setMode("preset")}
            className={`rounded-xl border px-2.5 py-2 text-left transition cursor-pointer flex items-center justify-between gap-1 min-w-0 ${
              mode === "preset"
                ? "bp-subcard-active border-coral bg-white dark:bg-slate-900 ring-2 ring-coral/35 shadow-xs"
                : "bp-subcard border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 hover:border-slate-300"
            }`}
          >
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-900 dark:text-white min-w-0">
              <PaletteIcon className="h-3.5 w-3.5 text-coral shrink-0" weight="fill" />
              <span className="truncate whitespace-nowrap">素组涂装</span>
            </span>
            {mode === "preset" && (
              <CheckCircleIcon className="h-3.5 w-3.5 text-coral shrink-0" weight="fill" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMode("refine")}
            className={`rounded-xl border px-2.5 py-2 text-left transition cursor-pointer flex items-center justify-between gap-1 min-w-0 ${
              mode === "refine"
                ? "bp-subcard-active border-coral bg-white dark:bg-slate-900 ring-2 ring-coral/35 shadow-xs"
                : "bp-subcard border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 hover:border-slate-300"
            }`}
          >
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-900 dark:text-white min-w-0">
              <MagicWandIcon className="h-3.5 w-3.5 text-coral shrink-0" weight="fill" />
              <span className="truncate whitespace-nowrap">模拟精修</span>
            </span>
            {mode === "refine" && (
              <CheckCircleIcon className="h-3.5 w-3.5 text-coral shrink-0" weight="fill" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMode("poster")}
            className={`rounded-xl border px-2.5 py-2 text-left transition cursor-pointer flex items-center justify-between gap-1 min-w-0 ${
              mode === "poster"
                ? "bp-subcard-active border-coral bg-white dark:bg-slate-900 ring-2 ring-coral/35 shadow-xs"
                : "bp-subcard border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 hover:border-slate-300"
            }`}
          >
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-900 dark:text-white min-w-0">
              <FrameCornersIcon className="h-3.5 w-3.5 text-coral shrink-0" weight="fill" />
              <span className="truncate whitespace-nowrap">特色海报</span>
            </span>
            {mode === "poster" && (
              <CheckCircleIcon className="h-3.5 w-3.5 text-coral shrink-0" weight="fill" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMode("pose")}
            className={`rounded-xl border px-2.5 py-2 text-left transition cursor-pointer flex items-center justify-between gap-1 min-w-0 ${
              mode === "pose"
                ? "bp-subcard-active border-coral bg-white dark:bg-slate-900 ring-2 ring-coral/35 shadow-xs"
                : "bp-subcard border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 hover:border-slate-300"
            }`}
          >
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-900 dark:text-white min-w-0">
              <PersonArmsSpreadIcon className="h-3.5 w-3.5 text-coral shrink-0" weight="fill" />
              <span className="truncate whitespace-nowrap">摆拍工坊</span>
            </span>
            {mode === "pose" && (
              <CheckCircleIcon className="h-3.5 w-3.5 text-coral shrink-0" weight="fill" />
            )}
          </button>
        </div>

        {/* Nano Banana 3 Quick 2.5D Parallax Card Bridge (shown when Banana 3 is active or after generating an AI image) */}
        {onOpenParallaxCard &&
          (officialModel === "gemini-nano-banana-3" ||
            (channel === "byok" && /nano-banana-3/i.test(byok.model || "")) ||
            Boolean(generatedImageUrl)) && (
          <div className="bp-subcard flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/40 bg-amber-500/[0.06] dark:bg-amber-950/25 px-3 py-2">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <SparkleIcon className="h-4 w-4 text-amber-500 shrink-0" weight="fill" />
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-slate-900 dark:text-white leading-tight truncate">
                  Nano Banana 3 · 2.5D 视差卡片与 WebGL2 3D 打光
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight truncate">
                  原生透明拆层 + 3D 法线点光源 + 可改字/隐底框，支持导出 4s 视频与独立 HTML 3D 卡片
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpenParallaxCard(generatedImageUrl || primaryBeforeSrc || undefined)}
              className="bp-pill inline-flex items-center gap-1 rounded-lg border border-amber-500/45 bg-amber-500/12 px-2.5 py-1 text-[11px] font-extrabold text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 transition cursor-pointer shrink-0 whitespace-nowrap"
            >
              <span>制作 2.5D 视差卡 →</span>
            </button>
          </div>
        )}

        {/* Smart StudioSession Source Switcher (Preset mode hosts raw-source toggle inside its Spine Base Block) */}
        {!customUploadedSrc && hasStudioRawRef && mode !== "poster" && mode !== "preset" && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 py-1.5 text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
            {mode === "preset" ? (
              <>
                <span>
                  试色底图源：「{useUnpaintedRawInPreset ? "原始未上色素组图" : "当前模拟上色图"}」
                </span>
                <button
                  type="button"
                  onClick={() => setUseUnpaintedRawInPreset((v) => !v)}
                  className="underline font-extrabold cursor-pointer shrink-0"
                >
                  切换底图源
                </button>
              </>
            ) : (
              <>
                <span>
                  {useDualRefInRefine
                    ? "✓ 已启用「原始素组 + 模拟上色」双图锁定精修"
                    : "当前为单图精修模式"}
                </span>
                <button
                  type="button"
                  onClick={() => setUseDualRefInRefine((v) => !v)}
                  className="underline font-extrabold cursor-pointer shrink-0"
                >
                  {useDualRefInRefine ? "切为单图" : "启用双图锁定"}
                </button>
              </>
            )}
          </div>
        )}

        {/* Split Workbench: Full-width Process Configurator when Left Sticky Stage handles Preview/Ref; Split on Mobile or Collapsed Wide Mode */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* LEFT: 5-Step Process Configurator */}
          <div className={`${hasExternalStage ? "lg:col-span-12" : "lg:col-span-7"} space-y-3`}>
            {mode === "preset" ? (
              <PresetCraftStackBuilder
                presetStyles={presetStyles}
                selectedPresetId={selectedPresetId}
                activePresetObj={activePresetObj}
                activeSubStyles={activeSubStyles}
                primarySubStyleObj={primarySubStyleObj}
                isSubStyleMulti={isSubStyleMulti}
                isPrimerPreset={isPrimerPreset}
                finishId={finishId}
                primerToneId={primerToneId}
                crafts={crafts}
                bgId={bgId}
                lightingId={lightingId}
                loadedRefMap={loadedRefMap}
                serverStyleRefMap={serverStyleRefMap}
                hasAnyOverride={hasAnyOverride}
                isFinishOverridden={isFinishOverridden}
                isPrimerToneOverridden={isPrimerToneOverridden}
                isCraftsOverridden={isCraftsOverridden}
                isBgOverridden={isBgOverridden}
                isLightingOverridden={isLightingOverridden}
                paletteNodes={activePart?.nodes || []}
                injectPalette={injectPalette}
                hasStudioRawRef={hasStudioRawRef}
                customUploadedSrc={customUploadedSrc}
                useUnpaintedRawInPreset={useUnpaintedRawInPreset}
                rendering={rendering}
                onSelectPreset={handleSelectPreset}
                onSelectSubStyle={handleSelectSubStyle}
                onSelectFinish={setFinishId}
                onSelectPrimerTone={setPrimerToneId}
                onToggleCraft={toggleCraft}
                onSelectBg={setBgId}
                onSelectLighting={setLightingId}
                onResetDefaults={() => applyPresetDefaults(activePresetObj, primarySubStyleObj)}
                onToggleInjectPalette={setInjectPalette}
                onToggleRawSource={() => setUseUnpaintedRawInPreset((v) => !v)}
                onFocusRefPreview={() => setPreviewTab("ref")}
              />
            ) : mode === "poster" ? (
              <>
                {/* Mode 3 Step 01: Extensible Single-Frame Poster Templates */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[11px] font-semibold tracking-wide text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5">
                      <FrameCornersIcon className="h-3.5 w-3.5 text-coral shrink-0" weight="fill" />
                      <span>01 特色海报模板（完整单幅 · 不拼接不拉扯比例）</span>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        showPosterTemplateForm
                          ? setShowPosterTemplateForm(false)
                          : handleOpenNewPosterTemplate()
                      }
                      className="bp-pill inline-flex items-center gap-1 rounded-lg border border-coral/40 bg-coral/10 px-2 py-0.5 text-[10px] font-extrabold text-coral hover:bg-coral/15 transition cursor-pointer"
                    >
                      <PlusIcon className="h-3 w-3 shrink-0" weight="bold" />
                      <span>{showPosterTemplateForm ? "收起新建" : "新增提示词模板"}</span>
                    </button>
                  </div>

                  {showPosterTemplateForm && (
                    <div className="bp-subcard rounded-xl border border-coral/40 bg-white/95 dark:bg-slate-900/95 p-3 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-slate-900 dark:text-white">
                          {editingPosterTemplateId ? "编辑自定义特色海报模板" : "新增自定义特色海报模板"}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          自动保存至本机，随时复用
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <input
                          type="text"
                          value={posterTplNameInput}
                          onChange={(e) => setPosterTplNameInput(e.target.value)}
                          placeholder="模板名称（如：赛博霓虹杂志）"
                          className="bp-input sm:col-span-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-coral"
                        />
                        <input
                          type="text"
                          value={posterTplBadgeInput}
                          onChange={(e) => setPosterTplBadgeInput(e.target.value)}
                          placeholder="角标（如：赛博风）"
                          className="bp-input rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-coral"
                        />
                      </div>
                      <textarea
                        rows={3}
                        value={posterTplPromptInput}
                        onChange={(e) => setPosterTplPromptInput(e.target.value)}
                        placeholder="输入这张特色海报的专属风格提示词（系统会自动附加「完整单幅不拼接 + 锁定原机比例不拉扯」保护指令）..."
                        className="bp-input w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-2 text-xs text-slate-800 dark:text-slate-100 outline-none focus:border-coral resize-y"
                      />
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={posterTplSupportsPaper}
                            onChange={(e) => setPosterTplSupportsPaper(e.target.checked)}
                            className="h-3.5 w-3.5 accent-coral rounded cursor-pointer"
                          />
                          <span>启用纸基色调选项（米白/蓝图/暗黑）</span>
                        </label>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setShowPosterTemplateForm(false);
                              setEditingPosterTemplateId(null);
                            }}
                            className="bp-pill rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[11px] font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
                          >
                            取消
                          </button>
                          <button
                            type="button"
                            onClick={handleSaveCustomPosterTemplate}
                            className="bp-btn gk-btn-primary rounded-lg bg-coral px-3 py-1 text-[11px] font-semibold text-white cursor-pointer"
                          >
                            保存模板
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {allPosterTemplates.map((tpl) => {
                      const active = activePosterTemplate.id === tpl.id;
                      return (
                        <div
                          key={tpl.id}
                          role="button"
                          tabIndex={0}
                          title={`${tpl.name} — ${tpl.desc}`}
                          onClick={() => handleSelectPosterTemplate(tpl)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              handleSelectPosterTemplate(tpl);
                            }
                          }}
                          className={`group relative flex flex-col overflow-hidden rounded-2xl border p-1.5 text-left transition-[border-color,background-color,box-shadow,transform] duration-150 active:scale-[0.98] cursor-pointer ${
                            active
                              ? "bp-subcard-active border-coral bg-white dark:bg-slate-900 ring-2 ring-coral/25"
                              : "bp-subcard border-slate-200/90 dark:border-slate-800 bg-white/85 dark:bg-slate-900/75 hover:border-slate-300 dark:hover:border-slate-700"
                          }`}
                        >
                          <div className="relative w-full">
                            <PosterTemplateThumb
                              tpl={tpl}
                              className="aspect-[3/4] w-full rounded-[11px]"
                            />
                            {active && (
                              <span
                                aria-hidden="true"
                                className="absolute top-1.5 left-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-coral text-white shadow-sm"
                              >
                                <CheckIcon className="h-3 w-3" weight="bold" />
                              </span>
                            )}
                            <div className="absolute top-1.5 right-1.5 flex items-center gap-1">
                              {tpl.isCustom && (
                                <>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleEditCustomPosterTemplate(tpl);
                                    }}
                                    className="rounded-md bg-white/92 dark:bg-slate-900/90 p-1 text-slate-600 dark:text-slate-300 hover:text-coral shadow-xs cursor-pointer"
                                    title="编辑模板提示词"
                                  >
                                    <PencilSimpleIcon className="h-3 w-3" weight="bold" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDeleteCustomPosterTemplate(tpl.id);
                                    }}
                                    className="rounded-md bg-white/92 dark:bg-slate-900/90 p-1 text-slate-600 dark:text-slate-300 hover:text-rose-500 shadow-xs cursor-pointer"
                                    title="删除自定义模板"
                                  >
                                    <TrashIcon className="h-3 w-3" weight="bold" />
                                  </button>
                                </>
                              )}
                              {!tpl.isCustom && (
                                <span className="rounded-md bg-white/92 dark:bg-slate-900/90 px-1.5 py-0.5 text-[9px] font-semibold text-slate-600 dark:text-slate-200 shadow-xs ring-1 ring-black/5 dark:ring-white/10">
                                  {tpl.badge}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="px-1 pt-1.5 pb-0.5 min-w-0">
                            <div className="text-[11.5px] font-semibold text-slate-900 dark:text-white leading-tight truncate">
                              {tpl.name}
                            </div>
                            <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400 leading-snug truncate">
                              {tpl.desc}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Mode 3 Step 02: Poster Aspect Ratio (Defaults to Auto = Original Photo Aspect) */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold tracking-wide text-slate-800 dark:text-slate-200">
                      02 海报画幅比例
                    </span>
                    <span className="text-[10px] font-bold text-coral">
                      {posterAspect === "auto"
                        ? "自动锁定原图比例（零拉伸）"
                        : `输出 ${posterAspect}（仅延展背景，主体不拉伸）`}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {POSTER_ASPECT_OPTIONS.map((opt) => {
                      const active = posterAspect === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setPosterAspect(opt.id)}
                          className={`rounded-xl border px-2.5 py-1.5 text-left transition cursor-pointer ${
                            active
                              ? "bp-subcard-active border-coral bg-coral/10 text-coral ring-1 ring-coral/40"
                              : "bp-subcard border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/70 text-slate-700 dark:text-slate-300 hover:border-slate-300"
                          }`}
                        >
                          <div className="text-[11px] font-semibold">{opt.label}</div>
                          <div className="text-[9px] opacity-75 truncate">{opt.desc}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Mode 3 Step 03: Optional Art Paper Tone & Layout Accents */}
                <div className="space-y-1.5">
                  <span className="block text-[11px] font-semibold tracking-wide text-slate-800 dark:text-slate-200">
                    {activePosterTemplate.supportsPaper
                      ? "03 海报纸基与版面点缀"
                      : "03 版面点缀元素（选配）"}
                  </span>
                  {activePosterTemplate.supportsPaper && (
                    <div className="grid grid-cols-3 gap-1.5">
                      {POSTER_PAPER_OPTIONS.map((opt) => {
                        const active = posterPaper === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setPosterPaper(opt.id)}
                            className={`rounded-xl border px-2.5 py-1.5 text-[11px] transition cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                              active
                                ? "bp-subcard-active border-coral bg-coral/10 text-coral font-semibold ring-1 ring-coral/40"
                                : "bp-subcard border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/70 font-bold text-slate-700 dark:text-slate-300 hover:border-slate-300"
                            }`}
                          >
                            <span
                              className="h-2.5 w-2.5 rounded-full border border-black/25 shrink-0"
                              style={{ backgroundColor: opt.swatchHex }}
                            />
                            <span className="truncate">{opt.name.replace(/（.*）/, "")}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                  <div className="flex flex-wrap items-center gap-3 pt-0.5">
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={posterIncludeGuides}
                        onChange={(e) => setPosterIncludeGuides(e.target.checked)}
                        className="h-3.5 w-3.5 accent-coral rounded cursor-pointer"
                      />
                      <span>含标徽编号与制图引导线</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={posterIncludeSwatches}
                        onChange={(e) => setPosterIncludeSwatches(e.target.checked)}
                        className="h-3.5 w-3.5 accent-coral rounded cursor-pointer"
                      />
                      <span>含角落微缩配色色卡</span>
                    </label>
                    <label
                      className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-300 cursor-pointer"
                      title="应用 6 层摆拍语法轻度消除原图站尸僵硬感（微耸肩 · 收下巴 · 轻拧腰 · 亮武器面）"
                    >
                      <input
                        type="checkbox"
                        checked={posterAutoFixStiffPose}
                        onChange={(e) => setPosterAutoFixStiffPose(e.target.checked)}
                        className="h-3.5 w-3.5 accent-coral rounded cursor-pointer"
                      />
                      <span>自动优化站尸姿态（微耸肩 · 轻拧腰 · 亮武器面）</span>
                    </label>
                  </div>
                </div>
              </>
            ) : mode === "pose" ? (
              <>
                {/* Mode 4 Part B: Compact Single-Line Vision Pose Diagnosis Instrument Strip */}
                <div className="bp-subcard rounded-2xl border border-slate-200/85 dark:border-slate-800 bg-white/85 dark:bg-slate-900/75 px-3 py-2 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <ScanIcon
                        className="h-4 w-4 text-slate-500 dark:text-slate-400 shrink-0"
                        weight="duotone"
                      />
                      <span
                        className="text-[12px] font-semibold tracking-tight text-slate-900 dark:text-white shrink-0"
                        title={`视觉模型：${poseCoachModel}`}
                      >
                        姿态视觉诊断
                      </span>

                      {/* 5-color interactive legend dots (hover / tap reveals 5-layer color key) */}
                      <div className="gk-legend-trigger relative inline-flex items-center">
                        <button
                          type="button"
                          aria-label="查看 5 色骨骼引导线图例"
                          className="inline-flex items-center gap-1 rounded-full border border-slate-200/80 dark:border-slate-700/80 bg-slate-50/90 dark:bg-slate-800/80 px-2 py-1 cursor-help transition hover:border-slate-300 dark:hover:border-slate-600"
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                          <span className="h-1.5 w-1.5 rounded-full bg-cyan-500" />
                          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                          <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                          <span className="h-1.5 w-1.5 rounded-full bg-purple-500" />
                        </button>
                        <div className="gk-legend-popover absolute bottom-[calc(100%+8px)] left-0 z-40 w-max rounded-xl border border-slate-200/90 dark:border-slate-700/90 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-2.5 py-2 shadow-lg">
                          <div className="text-[9.5px] font-semibold text-slate-400 mb-1.5">
                            画面叠加引导线色标
                          </div>
                          <div className="grid grid-cols-1 gap-1 text-[10.5px] font-medium text-slate-700 dark:text-slate-200">
                            <span className="inline-flex items-center gap-1.5">
                              <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
                              绿 · S/Z 脊柱核心轴
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <span className="h-2 w-2 rounded-full bg-cyan-500 shrink-0" />
                              青 · 肩髋反向倾角线
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <span className="h-2 w-2 rounded-full bg-amber-500 shrink-0" />
                              橙 · 腰部扭转箭头
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <span className="h-2 w-2 rounded-full bg-rose-500 shrink-0" />
                              红 · 双腿折线与重心
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <span className="h-2 w-2 rounded-full bg-purple-500 shrink-0" />
                              紫 · 武器/盾牌空间填补框
                            </span>
                          </div>
                        </div>
                      </div>

                      {!activePoseAnalysis ? (
                        <span className="hidden sm:inline text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          标注骨骼线 · 生成掰关节清单
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setPoseDiagnosisExpanded((v) => !v)}
                          className="inline-flex items-center gap-1 rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-slate-700 dark:text-slate-200 hover:text-coral transition cursor-pointer tabular-nums"
                          title={poseDiagnosisExpanded ? "折叠诊断报告" : "展开诊断报告"}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              activePoseAnalysis.dynamismScore >= 75
                                ? "bg-emerald-500"
                                : activePoseAnalysis.dynamismScore >= 50
                                ? "bg-amber-500"
                                : "bg-rose-500"
                            }`}
                          />
                          <span>{activePoseAnalysis.dynamismScore}/100</span>
                          {poseDiagnosisExpanded ? (
                            <CaretUpIcon className="h-2.5 w-2.5 opacity-60" weight="bold" />
                          ) : (
                            <CaretDownIcon className="h-2.5 w-2.5 opacity-60" weight="bold" />
                          )}
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {activePoseAnalysis && (
                        <button
                          type="button"
                          onClick={() => setPoseOverlayVisible((v) => !v)}
                          className="bp-pill inline-flex items-center gap-1 rounded-full border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1 text-[10.5px] font-semibold text-slate-600 dark:text-slate-200 cursor-pointer"
                          title="显示或隐藏左侧画面骨骼引导线"
                        >
                          {poseOverlayVisible ? (
                            <EyeIcon className="h-3.5 w-3.5 text-slate-700 dark:text-slate-200 shrink-0" weight="bold" />
                          ) : (
                            <EyeSlashIcon className="h-3.5 w-3.5 text-slate-400 shrink-0" weight="bold" />
                          )}
                          <span>{poseOverlayVisible ? "引导线" : "已隐藏"}</span>
                        </button>
                      )}
                      {/* Restrained secondary button — leaves full accent saturation solely to the bottom Generate Shutter */}
                      <button
                        type="button"
                        disabled={poseCoachLoading || !primaryBeforeSrc}
                        onClick={() => void handleRunPoseCoach("before")}
                        className="bp-pill inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-800/90 hover:border-slate-400 dark:hover:border-slate-500 disabled:opacity-45 px-3 py-1 text-[11px] font-semibold text-slate-800 dark:text-slate-100 transition active:scale-[0.97] cursor-pointer whitespace-nowrap"
                      >
                        {poseCoachLoading ? (
                          <CircleNotchIcon className="h-3.5 w-3.5 animate-spin shrink-0 text-slate-500" />
                        ) : (
                          <SparkleIcon className="h-3.5 w-3.5 shrink-0 text-slate-500 dark:text-slate-300" weight="duotone" />
                        )}
                        <span>
                          {poseCoachLoading
                            ? "诊断中..."
                            : poseCoachBeforeAnalysis
                            ? "重新诊断"
                            : "诊断原图"}
                        </span>
                        <span className="font-mono text-[10px] font-medium text-slate-400 dark:text-slate-400 tabular-nums">
                          {channel === "byok"
                            ? "免费"
                            : wallet?.unlimited
                            ? "免扣"
                            : `${poseCoachCost}点`}
                        </span>
                      </button>
                    </div>
                  </div>

                  <AnimatePresence initial={false}>
                    {activePoseAnalysis && poseDiagnosisExpanded && (
                      <motion.div
                        key="pose-diagnosis-body"
                        initial={shouldReduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={shouldReduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                        transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                      {/* Score + Detected Subject & Loadout */}
                      <div className="rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-white/90 dark:bg-slate-900/85 p-2.5 space-y-2">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-900 dark:text-white">
                                {activePoseAnalysis.mode === "breakdown" ? (
                                  <>
                                    <ScanIcon className="w-3.5 h-3.5 text-slate-500 shrink-0" weight="bold" />
                                    <span>新姿势骨骼拆解</span>
                                  </>
                                ) : (
                                  <>
                                    <StethoscopeIcon className="w-3.5 h-3.5 text-slate-500 shrink-0" weight="bold" />
                                    <span>站尸动态评分</span>
                                  </>
                                )}
                              </span>
                              <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 truncate">
                                {activePoseAnalysis.detectedSubject}
                              </span>
                            </div>
                          </div>
                          <span
                            className={`bp-badge rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                              activePoseAnalysis.dynamismScore >= 75
                                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                : activePoseAnalysis.dynamismScore >= 50
                                ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                                : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                            }`}
                          >
                            {activePoseAnalysis.dynamismScore} / 100
                          </span>
                        </div>

                        <div className="h-1.5 w-full rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              activePoseAnalysis.dynamismScore >= 75
                                ? "bg-emerald-500"
                                : activePoseAnalysis.dynamismScore >= 50
                                ? "bg-amber-500"
                                : "bg-rose-500"
                            }`}
                            style={{ width: `${activePoseAnalysis.dynamismScore}%` }}
                          />
                        </div>

                        <p className="text-[11px] font-bold text-slate-700 dark:text-slate-200 leading-relaxed">
                          {activePoseAnalysis.summary}
                        </p>

                        {(activePoseAnalysis.detectedLoadout.length > 0 ||
                          activePoseAnalysis.issues.length > 0) && (
                          <div className="flex flex-wrap gap-1">
                            {activePoseAnalysis.detectedLoadout.map((item, idx) => (
                              <span
                                key={`ld-${idx}`}
                                className="bp-badge rounded-full border border-sky-500/25 bg-sky-500/10 px-2 py-0.5 text-[9.5px] font-bold text-sky-700 dark:text-sky-300"
                              >
                                武装 · {item}
                              </span>
                            ))}
                            {activePoseAnalysis.issues.map((iss, idx) => (
                              <span
                                key={`is-${idx}`}
                                className="bp-badge rounded-full border border-rose-500/25 bg-rose-500/10 px-2 py-0.5 text-[9.5px] font-bold text-rose-700 dark:text-rose-300"
                              >
                                {iss}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* AI Recommended Target Poses (1-click apply to Section A!) */}
                      {activePoseAnalysis.recommendedPoses.length > 0 && (
                        <div className="space-y-1">
                          <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-slate-600 dark:text-slate-300">
                            <TargetIcon className="w-3 h-3 text-slate-400 shrink-0" weight="bold" />
                            <span>AI 推荐去站尸方案（点击应用预设）</span>
                          </span>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                            {activePoseAnalysis.recommendedPoses.map((rec) => {
                              const presetObj = getPosePresetById(rec.poseId);
                              const isSelected = poseId === rec.poseId;
                              return (
                                <button
                                  key={rec.poseId}
                                  type="button"
                                  onClick={() => {
                                    handleSelectPosePreset(rec.poseId);
                                    flashNotice(`已应用 AI 推荐姿势：${presetObj.name}`);
                                  }}
                                  className={`rounded-xl border px-2.5 py-1.5 text-left transition cursor-pointer flex items-center gap-2 ${
                                    isSelected
                                      ? "bp-subcard-active border-coral bg-coral/10 ring-1 ring-coral/40"
                                      : "bp-subcard border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-900/80 hover:border-coral"
                                  }`}
                                >
                                  <TargetIcon className="h-3.5 w-3.5 text-coral shrink-0" weight="bold" />
                                  <div className="min-w-0 flex-1">
                                    <div className="text-[10.5px] font-bold text-slate-900 dark:text-white truncate">
                                      {presetObj.name}
                                    </div>
                                    <div className="text-[9.5px] text-slate-500 dark:text-slate-400 truncate">
                                      {rec.reason}
                                    </div>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Interactive Physical Joint Adjustment Checklist (hover highlights SVG overlay!) */}
                      {activePoseAnalysis.checklist.length > 0 && (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-slate-600 dark:text-slate-300">
                              <WrenchIcon className="w-3 h-3 text-slate-400 shrink-0" weight="bold" />
                              <span>实体掰关节清单（悬停联动高亮画面箭头）</span>
                            </span>
                            <span className="font-mono text-[9.5px] font-bold text-slate-400 tabular-nums">
                              {
                                activePoseAnalysis.checklist.filter((c) => poseCheckedStepIds[c.id])
                                  .length
                              }
                              /{activePoseAnalysis.checklist.length}
                            </span>
                          </div>
                          <div className="space-y-1">
                            {activePoseAnalysis.checklist.map((step) => {
                              const checked = Boolean(poseCheckedStepIds[step.id]);
                              const dotClass =
                                step.colorKey === "spine"
                                  ? "bg-emerald-500"
                                  : step.colorKey === "tilt"
                                  ? "bg-cyan-500"
                                  : step.colorKey === "twist"
                                  ? "bg-amber-500"
                                  : step.colorKey === "limb"
                                  ? "bg-rose-500"
                                  : step.colorKey === "space"
                                  ? "bg-purple-500"
                                  : "bg-slate-500";
                              return (
                                <div
                                  key={step.id}
                                  onMouseEnter={() => {
                                    setPoseHoverOverlayId(step.overlayId || null);
                                    setPoseHoverColorKey(step.colorKey);
                                  }}
                                  onMouseLeave={() => {
                                    setPoseHoverOverlayId(null);
                                    setPoseHoverColorKey(null);
                                  }}
                                  className={`rounded-xl border px-2.5 py-1.5 transition flex items-start gap-2 ${
                                    checked
                                      ? "border-emerald-500/35 bg-emerald-500/[0.06] opacity-75"
                                      : "border-slate-200/80 dark:border-slate-700/80 bg-white/90 dark:bg-slate-900/80 hover:border-coral/60"
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={(e) =>
                                      setPoseCheckedStepIds((prev) => ({
                                        ...prev,
                                        [step.id]: e.target.checked,
                                      }))
                                    }
                                    className="mt-0.5 h-3.5 w-3.5 accent-emerald-600 rounded cursor-pointer shrink-0"
                                  />
                                  <div className="min-w-0 flex-1 space-y-0.5">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span className={`h-2 w-2 rounded-full shrink-0 ${dotClass}`} />
                                      <span className="bp-badge rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.25 text-[9.5px] font-semibold text-slate-700 dark:text-slate-200">
                                        {step.part}
                                      </span>
                                      <span
                                        className={`text-[11px] font-bold text-slate-900 dark:text-white ${
                                          checked ? "line-through opacity-70" : ""
                                        }`}
                                      >
                                        {step.action}
                                      </span>
                                    </div>
                                    {step.detail && (
                                      <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
                                        {step.detail}
                                      </p>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Camera Shooting Advice */}
                      <div className="rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-white/80 dark:bg-slate-900/75 px-2.5 py-1.5 flex items-start gap-2">
                        <CameraIcon className="h-3.5 w-3.5 text-accent mt-0.5 shrink-0" weight="duotone" />
                        <div className="text-[10px] text-slate-600 dark:text-slate-300 leading-snug">
                          <span className="font-semibold text-slate-800 dark:text-slate-100">
                            拍摄机位建议：
                          </span>
                          {activePoseAnalysis.cameraTip.angle} · {activePoseAnalysis.cameraTip.focalHint}
                        </div>
                      </div>
                    </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Mode 4 Part A Step 01: 4-Column Portrait Pose Gallery Grid (Zero Horizontal Dead Space) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[11.5px] font-semibold tracking-wide text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5">
                      <PersonArmsSpreadIcon
                        className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400 shrink-0"
                        weight="duotone"
                      />
                      <span>01 目标姿态</span>
                    </span>
                    <span className="font-mono text-[10px] text-slate-400">
                      Lv.1 保真微调 · Lv.3 强透视浮空
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {POSE_PRESETS.map((preset) => {
                      const active = poseId === preset.id;
                      const isAiRec = Boolean(
                        activePoseAnalysis?.recommendedPoses.some((r) => r.poseId === preset.id)
                      );
                      const tierShort =
                        preset.tier === "lv1" ? "Lv.1" : preset.tier === "lv2" ? "Lv.2" : "Lv.3";
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          title={`${preset.spineShape} · ${preset.silhouetteLabel} — ${preset.desc}`}
                          onClick={() => handleSelectPosePreset(preset.id)}
                          className={`group relative flex flex-col overflow-hidden rounded-2xl border p-1.5 text-left transition-[border-color,background-color,box-shadow,transform] duration-150 active:scale-[0.98] cursor-pointer ${
                            active
                              ? "bp-subcard-active border-coral bg-white dark:bg-slate-900 ring-2 ring-coral/25"
                              : "bp-subcard border-slate-200/90 dark:border-slate-800 bg-white/85 dark:bg-slate-900/75 hover:border-slate-300 dark:hover:border-slate-700"
                          }`}
                        >
                          <div className="relative w-full">
                            <PosePresetThumb
                              poseId={preset.id}
                              className="aspect-[3/4] w-full rounded-[11px]"
                            />
                            {active ? (
                              <span
                                aria-hidden="true"
                                className="absolute top-1.5 left-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-coral text-white shadow-sm"
                              >
                                <CheckIcon className="h-3 w-3" weight="bold" />
                              </span>
                            ) : isAiRec ? (
                              <span className="absolute top-1.5 left-1.5 rounded-full bg-coral/90 px-1.5 py-0.5 text-[8.5px] font-semibold text-white shadow-xs">
                                推荐
                              </span>
                            ) : null}
                            <span className="absolute top-1.5 right-1.5 rounded-md bg-white/92 dark:bg-slate-900/90 px-1.5 py-0.5 font-mono text-[9px] font-semibold tracking-tight text-slate-600 dark:text-slate-300 shadow-xs ring-1 ring-black/5 dark:ring-white/10">
                              {tierShort}
                            </span>
                          </div>
                          <div className="px-1 pt-1.5 pb-0.5 min-w-0">
                            <div className="text-[11.5px] font-semibold text-slate-900 dark:text-white leading-tight truncate">
                              {preset.name}
                            </div>
                            <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400 leading-snug truncate">
                              {preset.shortDesc}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Mode 4 Part A Step 02: Collapsible Compact Studio Parameters Strip */}
                {(() => {
                  const activeCamLabel =
                    POSE_CAMERA_OPTIONS.find((c) => c.id === poseCameraId)?.label || "广角仰拍";
                  const activeGrdLabel =
                    POSE_GROUNDING_OPTIONS.find((g) => g.id === poseGroundingId)?.label || "接地";
                  const activeFxLabel =
                    poseFxId === "subtle_thruster_arc" ? "微光效" : "无特效";
                  const activeBgLabel =
                    STUDIO_BG_OPTIONS.find((b) => b.id === bgId)?.name || "棚拍灰";
                  const activeLightLabel =
                    LIGHTING_POS_OPTIONS.find((l) => l.id === lightingId)?.name || "标准主光";

                  return (
                    <div className="bp-subcard rounded-2xl border border-slate-200/85 dark:border-slate-800 bg-white/85 dark:bg-slate-900/75 px-3 py-2 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setPoseParamsExpanded((v) => !v)}
                          className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <CameraIcon
                            className="h-4 w-4 text-slate-500 dark:text-slate-400 shrink-0"
                            weight="duotone"
                          />
                          <span className="text-[11.5px] font-semibold text-slate-900 dark:text-white shrink-0">
                            机位与棚拍参数
                          </span>
                          <span className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                            {activeCamLabel} · {activeGrdLabel.replace("实体棚拍", "")} ·{" "}
                            {activeFxLabel} · {activeBgLabel} · {activeLightLabel}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPoseParamsExpanded((v) => !v)}
                          className="bp-pill shrink-0 inline-flex items-center gap-1 rounded-full border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1 text-[10.5px] font-semibold text-slate-600 dark:text-slate-200 cursor-pointer"
                        >
                          <span>{poseParamsExpanded ? "收起" : "微调"}</span>
                          {poseParamsExpanded ? (
                            <CaretUpIcon className="h-3 w-3 opacity-60" weight="bold" />
                          ) : (
                            <CaretDownIcon className="h-3 w-3 opacity-60" weight="bold" />
                          )}
                        </button>
                      </div>

                      <AnimatePresence initial={false}>
                        {poseParamsExpanded && (
                          <motion.div
                            key="pose-params-body"
                            initial={shouldReduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={shouldReduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                            className="overflow-hidden"
                          >
                            <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                          <div className="space-y-1">
                            <span className="block text-[10.5px] font-semibold text-slate-500 dark:text-slate-400">
                              机位视角
                            </span>
                            <div className="grid grid-cols-3 gap-1.5">
                              {POSE_CAMERA_OPTIONS.map((cam) => {
                                const active = poseCameraId === cam.id;
                                return (
                                  <button
                                    key={cam.id}
                                    type="button"
                                    onClick={() => setPoseCameraId(cam.id)}
                                    className={`rounded-xl border px-2 py-1.5 text-left transition cursor-pointer ${
                                      active
                                        ? "bp-subcard-active border-coral bg-coral/10 text-coral ring-1 ring-coral/40"
                                        : "bp-subcard border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/70 text-slate-700 dark:text-slate-300"
                                    }`}
                                  >
                                    <div className="text-[11px] font-semibold">{cam.label}</div>
                                    <div className="text-[9px] opacity-75 truncate">{cam.desc}</div>
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <div className="space-y-1">
                              <span className="block text-[10.5px] font-semibold text-slate-500 dark:text-slate-400">
                                接地方式
                              </span>
                              <div className="grid grid-cols-2 gap-1.5">
                                {POSE_GROUNDING_OPTIONS.map((grd) => {
                                  const active = poseGroundingId === grd.id;
                                  return (
                                    <button
                                      key={grd.id}
                                      type="button"
                                      onClick={() => setPoseGroundingId(grd.id)}
                                      className={`rounded-xl border px-2 py-1.5 text-center text-[11px] transition cursor-pointer ${
                                        active
                                          ? "bp-subcard-active border-coral bg-coral/10 text-coral font-semibold ring-1 ring-coral/40"
                                          : "bp-subcard border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/70 font-medium text-slate-700 dark:text-slate-300"
                                      }`}
                                    >
                                      {grd.label}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            <div className="space-y-1">
                              <span className="block text-[10.5px] font-semibold text-slate-500 dark:text-slate-400">
                                动势光效
                              </span>
                              <div className="grid grid-cols-2 gap-1.5">
                                {POSE_FX_OPTIONS.map((fx) => {
                                  const active = poseFxId === fx.id;
                                  return (
                                    <button
                                      key={fx.id}
                                      type="button"
                                      onClick={() => setPoseFxId(fx.id)}
                                      className={`rounded-xl border px-2 py-1.5 text-center text-[11px] transition cursor-pointer ${
                                        active
                                          ? "bp-subcard-active border-coral bg-coral/10 text-coral font-semibold ring-1 ring-coral/40"
                                          : "bp-subcard border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/70 font-medium text-slate-700 dark:text-slate-300"
                                      }`}
                                    >
                                      {fx.label}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          </div>

                          <div className="space-y-1">
                            <span className="block text-[10.5px] font-semibold text-slate-500 dark:text-slate-400">
                              摄影背景
                            </span>
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                              {STUDIO_BG_OPTIONS.map((bg) => {
                                const active = bgId === bg.id;
                                const isTransparent = bg.swatchHex === "transparent";
                                return (
                                  <button
                                    key={bg.id}
                                    type="button"
                                    onClick={() => setBgId(bg.id)}
                                    className={`rounded-xl border px-2.5 py-1.5 text-[11px] transition cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                                      active
                                        ? "bp-subcard-active border-coral bg-coral/10 text-coral font-semibold ring-1 ring-coral/40"
                                        : "bp-subcard border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/70 font-medium text-slate-700 dark:text-slate-300 hover:border-slate-300"
                                    }`}
                                  >
                                    <span
                                      className="h-2.5 w-2.5 rounded-full border border-black/20 shrink-0"
                                      style={
                                        isTransparent
                                          ? {
                                              backgroundImage:
                                                "repeating-conic-gradient(#cbd5e1 0% 25%, #ffffff 0% 50%)",
                                              backgroundSize: "6px 6px",
                                            }
                                          : { backgroundColor: bg.swatchHex }
                                      }
                                    />
                                    <span className="truncate">{bg.name}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <div className="space-y-1">
                            <span className="block text-[10.5px] font-semibold text-slate-500 dark:text-slate-400">
                              打光位置
                            </span>
                            <div className="grid grid-cols-3 gap-1.5">
                              {LIGHTING_POS_OPTIONS.map((light) => {
                                const active = lightingId === light.id;
                                return (
                                  <button
                                    key={light.id}
                                    type="button"
                                    onClick={() => setLightingId(light.id)}
                                    className={`rounded-xl border px-2.5 py-1.5 text-center text-[11px] transition cursor-pointer ${
                                      active
                                        ? "bp-subcard-active border-coral bg-coral/10 text-coral font-semibold ring-1 ring-coral/40"
                                        : "bp-subcard border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/70 font-medium text-slate-700 dark:text-slate-300 hover:border-slate-300"
                                    }`}
                                  >
                                    {light.name}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {poseCoachBeforeAnalysis && (
                            <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-700 dark:text-slate-300 cursor-pointer pt-0.5">
                              <input
                                type="checkbox"
                                checked={poseApplyCoachTips}
                                onChange={(e) => setPoseApplyCoachTips(e.target.checked)}
                                className="h-3.5 w-3.5 accent-emerald-600 rounded cursor-pointer"
                              />
                              <span>将上方视觉诊断出的武装与修正要点联动注入重绘提示词</span>
                            </label>
                          )}
                        </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })()}
              </>
            ) : (
              <>
                {/* Mode 2 Step 01: Edge Refine Finish */}
                <div className="space-y-1.5">
                  <span className="block text-[11px] font-semibold tracking-wide text-slate-800 dark:text-slate-200">
                    01 溢色修复漆面
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {REFINE_FINISH_OPTIONS.map((opt) => {
                      const active = refineFinish === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setRefineFinish(opt.id)}
                          className={`rounded-xl border px-2.5 py-2 text-center text-[11px] transition cursor-pointer ${
                            active
                              ? "bp-subcard-active border-coral bg-coral/10 text-coral font-semibold ring-1 ring-coral/40"
                              : "bp-subcard border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/70 font-bold text-slate-700 dark:text-slate-300 hover:border-slate-300"
                          }`}
                        >
                          {opt.name.replace("（推荐）", "")}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Mode 2 Step 02: Unpainted Policy */}
                <div className="space-y-1.5">
                  <span className="block text-[11px] font-semibold tracking-wide text-slate-800 dark:text-slate-200">
                    02 未涂留白处理
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setUnpaintedPolicy("keep_clean")}
                      className={`rounded-xl border px-2.5 py-1.5 text-center text-[11px] transition cursor-pointer ${
                        unpaintedPolicy === "keep_clean"
                          ? "bp-subcard-active border-coral bg-coral/10 text-coral font-semibold ring-1 ring-coral/40"
                          : "bp-subcard border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/70 font-bold text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      保留干净白/浅灰外甲
                    </button>
                    <button
                      type="button"
                      onClick={() => setUnpaintedPolicy("harmonize_complete")}
                      className={`rounded-xl border px-2.5 py-1.5 text-center text-[11px] transition cursor-pointer ${
                        unpaintedPolicy === "harmonize_complete"
                          ? "bp-subcard-active border-coral bg-coral/10 text-coral font-semibold ring-1 ring-coral/40"
                          : "bp-subcard border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/70 font-bold text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      自动协调补全分色
                    </button>
                  </div>
                </div>
              </>
            )}

            {/* Step 03: Detail Crafts (Refine mode only; Preset mode hosts craft stacking inside its Magnetic Spine) */}
            {mode === "refine" && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold tracking-wide text-slate-800 dark:text-slate-200">
                    03 工艺细节（可多选）
                  </span>
                  <div className="flex items-center gap-1.5">
                    {isCraftsOverridden && (
                      <span className="bp-badge rounded bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-extrabold text-amber-700 dark:text-amber-300">
                        已手动覆盖
                      </span>
                    )}
                    <span className="text-[10px] text-slate-400">
                      已选 {crafts.length} 项
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {DETAIL_CRAFT_OPTIONS.map((craft) => {
                    const active = crafts.includes(craft.id);
                    return (
                      <button
                        key={craft.id}
                        type="button"
                        onClick={() => toggleCraft(craft.id)}
                        className={`rounded-xl border px-2.5 py-1.5 text-center text-[11px] transition cursor-pointer inline-flex items-center justify-center gap-1 ${
                          active
                            ? "bp-subcard-active border-coral bg-coral/10 text-coral font-semibold ring-1 ring-coral/40"
                            : "bp-subcard border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/70 font-bold text-slate-700 dark:text-slate-300 hover:border-slate-300"
                        }`}
                      >
                        {active && <CheckIcon className="h-3 w-3 shrink-0" weight="bold" />}
                        <span>{craft.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Studio Background (Refine mode only; Preset & Pose host studio params in their own compact surfaces) */}
            {mode === "refine" && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold tracking-wide text-slate-800 dark:text-slate-200">
                  {isPrimerPreset || mode === "pose" ? "03 摄影背景" : "04 摄影背景"}
                </span>
                {isBgOverridden && (
                  <span className="bp-badge rounded bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-extrabold text-amber-700 dark:text-amber-300">
                    已手动覆盖
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {STUDIO_BG_OPTIONS.map((bg) => {
                  const active = bgId === bg.id;
                  const isTransparent = bg.swatchHex === "transparent";
                  return (
                    <button
                      key={bg.id}
                      type="button"
                      onClick={() => setBgId(bg.id)}
                      className={`rounded-xl border px-2.5 py-1.5 text-[11px] transition cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                        active
                          ? "bp-subcard-active border-coral bg-coral/10 text-coral font-semibold ring-1 ring-coral/40"
                          : "bp-subcard border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/70 font-bold text-slate-700 dark:text-slate-300 hover:border-slate-300"
                      }`}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full border border-black/20 shrink-0"
                        style={
                          isTransparent
                            ? {
                                backgroundImage:
                                  "repeating-conic-gradient(#cbd5e1 0% 25%, #ffffff 0% 50%)",
                                backgroundSize: "6px 6px",
                              }
                            : { backgroundColor: bg.swatchHex }
                        }
                      />
                      <span className="truncate">{bg.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            )}

            {/* Studio Lighting Position (Refine mode only) */}
            {mode === "refine" && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold tracking-wide text-slate-800 dark:text-slate-200">
                  {isPrimerPreset || mode === "pose" ? "04 打光位置" : "05 打光位置"}
                </span>
                {isLightingOverridden && (
                  <span className="bp-badge rounded bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-extrabold text-amber-700 dark:text-amber-300">
                    已手动覆盖
                  </span>
                )}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {LIGHTING_POS_OPTIONS.map((light) => {
                  const active = lightingId === light.id;
                  return (
                    <button
                      key={light.id}
                      type="button"
                      onClick={() => setLightingId(light.id)}
                      className={`rounded-xl border px-2.5 py-1.5 text-center text-[11px] transition cursor-pointer ${
                        active
                          ? "bp-subcard-active border-coral bg-coral/10 text-coral font-semibold ring-1 ring-coral/40"
                          : "bp-subcard border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/70 font-bold text-slate-700 dark:text-slate-300 hover:border-slate-300"
                      }`}
                    >
                      {light.name}
                    </button>
                  );
                })}
              </div>
            </div>
            )}
          </div>

          {/* RIGHT: Inline Sample Reference & Generated Effect Preview (shown on mobile or when left stage is collapsed) */}
          <div
            className={`${
              hasExternalStage ? "lg:hidden" : "lg:col-span-5"
            } bp-subcard space-y-2.5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-950/60 p-3`}
          >
            {/* Preview Window Switcher Tabs */}
            <div className="flex items-center justify-between gap-1.5">
              <div className="bp-segmented inline-flex rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setPreviewTab("result")}
                  className={`bp-segmented-item px-2.5 py-1 rounded-lg font-extrabold transition cursor-pointer ${
                    previewTab === "result"
                      ? "bp-segmented-item-active bg-coral text-white"
                      : "text-slate-600 dark:text-slate-300"
                  }`}
                >
                  效果图预览
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTab("ref")}
                  className={`bp-segmented-item px-2.5 py-1 rounded-lg font-extrabold transition cursor-pointer ${
                    previewTab === "ref"
                      ? "bp-segmented-item-active bg-slate-900 dark:bg-white text-white dark:text-slate-900"
                      : "text-slate-600 dark:text-slate-300"
                  }`}
                >
                  风格样板参考
                </button>
              </div>

              <span className="bp-badge rounded-full bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700 dark:text-emerald-300">
                无悬浮色卡
              </span>
            </div>

            {/* Preview Viewport */}
            {previewTab === "result" && generatedImageUrl ? (
              <div className="space-y-2.5">
                <div
                  className="bp-media-frame relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                  style={
                    generatedImageUrl.startsWith("data:image/png")
                      ? {
                          backgroundImage:
                            "repeating-conic-gradient(#e2e8f0 0% 25%, #ffffff 0% 50%)",
                          backgroundSize: "14px 14px",
                        }
                      : undefined
                  }
                >
                  <img
                    src={generatedImageUrl}
                    alt={generatedLabel || "AI 涂装效果图"}
                    className="h-full w-full object-contain"
                  />
                  <span className="bp-swatch-overlay-badge absolute top-2 left-2 rounded-lg bg-black/65 backdrop-blur-sm px-2 py-0.5 text-[10px] font-extrabold text-white">
                    ✓ {generatedLabel} · {renderQuality === "1K" ? "1080p" : "2K"}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (activeHistoryItem) markHistorySaved(activeHistoryItem.id);
                      onReplaceCoverAndPartImage(generatedImageUrl, generatedLabel);
                      setActiveHistoryId(null);
                    }}
                    className="gk-btn-primary inline-flex h-8 items-center justify-center gap-1 rounded-lg bg-coral hover:opacity-95 px-2 text-[11px] font-semibold text-white cursor-pointer"
                  >
                    <CheckCircleIcon className="h-3.5 w-3.5 shrink-0" weight="fill" />
                    <span>设为底图</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (activeHistoryItem) markHistorySaved(activeHistoryItem.id);
                      onAppendAsNewPart(
                        generatedImageUrl,
                        generatedLabel || "AI 涂装效果图",
                        generatedLabel
                      );
                      setActiveHistoryId(null);
                    }}
                    className="bp-pill inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 text-[11px] font-extrabold text-slate-800 dark:text-slate-100 cursor-pointer"
                    title="将当前 AI 效果图添加为涂装库新零件，可直接取色排色卡与导出方案名片"
                  >
                    <PlusIcon className="h-3.5 w-3.5 text-coral shrink-0" weight="bold" />
                    <span>存为新零件</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadResult}
                    className="bp-pill inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 text-[11px] font-extrabold text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    <DownloadSimpleIcon className="h-3.5 w-3.5 shrink-0" weight="bold" />
                    <span>下载</span>
                  </button>
                </div>
                {renderHistory.length > 0 && (
                  <div className="space-y-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                          历史 ({renderHistory.findIndex((h) => h.id === activeHistoryId) + 1}/{renderHistory.length})
                        </span>
                        {renderHistory.length > 1 && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleStepHistory(-1)}
                              className="bp-pill inline-flex h-5 w-5 items-center justify-center rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 cursor-pointer"
                              title="上一张"
                            >
                              <CaretLeftIcon className="h-3 w-3" weight="bold" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleStepHistory(1)}
                              className="bp-pill inline-flex h-5 w-5 items-center justify-center rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 cursor-pointer"
                              title="下一张"
                            >
                              <CaretRightIcon className="h-3 w-3" weight="bold" />
                            </button>
                          </>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={handleDownloadAllHistoryZip}
                        className="bp-pill inline-flex items-center gap-1 rounded-md border border-coral/50 bg-coral/10 px-2 py-0.5 text-[10px] font-extrabold text-coral cursor-pointer"
                      >
                        <FileZipIcon className="h-3 w-3" weight="bold" />
                        <span>打包 ZIP ({renderHistory.length})</span>
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 touch-pan-x">
                      {renderHistory.map((item, idx) => (
                        <button
                          key={`emb-${item.id}`}
                          type="button"
                          onClick={() => setActiveHistoryId(item.id)}
                          className={`bp-media-thumb relative shrink-0 rounded-md border-2 overflow-hidden cursor-pointer ${
                            item.id === activeHistoryId
                              ? "bp-media-thumb-active border-coral"
                              : "border-slate-200 dark:border-slate-700 opacity-75 hover:opacity-100"
                          }`}
                          style={{ width: 52, height: 38 }}
                        >
                          <img src={item.imageDataUrl} alt={item.label} className="h-full w-full object-cover" />
                          <span className="bp-swatch-overlay-badge absolute left-0.5 bottom-0.5 rounded bg-black/75 px-1 font-mono text-[8px] font-semibold text-white">
                            #{idx + 1}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <div
                  className={`bp-status-banner rounded-lg px-2.5 py-1 text-[10px] font-semibold flex items-center gap-1.5 ${
                    unsavedHistoryCount === 0
                      ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30"
                      : "bg-amber-500/12 text-amber-800 dark:text-amber-300 border border-amber-500/35"
                  }`}
                >
                  {unsavedHistoryCount === 0 ? (
                    <>
                      <CheckIcon className="w-3.5 h-3.5 shrink-0" weight="bold" />
                      <span>本次 {renderHistory.length} 张效果图已保存</span>
                    </>
                  ) : (
                    <>
                      <WarningIcon className="w-3.5 h-3.5 shrink-0" weight="bold" />
                      <span>本次有 {unsavedHistoryCount} 张效果图尚未保存，刷新将丢失，请及时下载或打包 ZIP</span>
                    </>
                  )}
                </div>
              </div>
            ) : previewTab === "result" && !generatedImageUrl ? (
              <div className="gk-empty-plate bp-dashed-box relative flex aspect-[4/3] w-full flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300/90 dark:border-slate-700/90 bg-white/75 dark:bg-slate-900/50 p-6 text-center">
                <span className="gk-plate-corner gk-plate-corner-tl" aria-hidden="true" />
                <span className="gk-plate-corner gk-plate-corner-tr" aria-hidden="true" />
                <span className="gk-plate-corner gk-plate-corner-bl" aria-hidden="true" />
                <span className="gk-plate-corner gk-plate-corner-br" aria-hidden="true" />

                <div className="mb-3 flex items-center gap-1" aria-hidden="true">
                  <span
                    className="h-1 w-3 rounded-full opacity-40"
                    style={{ backgroundColor: "var(--accent-color)" }}
                  />
                  <span
                    className="h-1 w-5 rounded-full opacity-90"
                    style={{ backgroundColor: "var(--accent-color)" }}
                  />
                  <span
                    className="h-1 w-3 rounded-full opacity-25"
                    style={{ backgroundColor: "var(--accent-color)" }}
                  />
                </div>

                <div className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-2xl border border-[var(--accent-color)]/20 bg-[var(--accent-soft)] text-[var(--accent-color)]">
                  {rendering ? (
                    <CircleNotchIcon className="h-5 w-5 animate-spin" weight="bold" />
                  ) : (
                    <SparkleIcon className="h-5 w-5" weight="duotone" />
                  )}
                </div>
                <p className="text-xs font-bold text-slate-800 dark:text-slate-100 tabular-nums">
                  {rendering
                    ? `正在渲染 ${renderQuality === "1K" ? "1080p" : "2K"} 涂装成品 · ${elapsedSec}s`
                    : "选择左侧工序后点击生成"}
                </p>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  生成后可滑动对比原图，并一键写入涂装工程或打包导出
                </p>
              </div>
            ) : mode === "pose" ? (
              <div className="bp-media-frame relative w-full overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-900/5 dark:bg-slate-900/60 flex items-center justify-center p-2 min-h-[220px]">
                {primaryBeforeSrc ? (
                  <div className="relative inline-flex max-w-full items-center justify-center">
                    <img
                      src={primaryBeforeSrc}
                      alt="摆拍诊断预览"
                      className="max-h-[260px] w-auto max-w-full object-contain rounded-lg block"
                    />
                    {poseOverlayVisible &&
                      activePoseOverlayTarget === "before" &&
                      activePoseAnalysis && (
                        <PoseOverlaySvg
                          overlays={activePoseAnalysis.overlays}
                          activeOverlayId={poseHoverOverlayId}
                          activeColorKey={poseHoverColorKey}
                        />
                      )}
                  </div>
                ) : (
                  <p className="text-xs font-bold text-slate-400">请先上传模型照片</p>
                )}
              </div>
            ) : mode === "poster" ? (
              /* Mode 3 Poster Info Preview (single complete full-frame poster, optional HD style ref) */
              <div className="bp-dashed-box flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900/70 p-4 text-center">
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  <span className="bp-badge rounded bg-coral/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-coral">
                    {activePosterTemplate.badge} · {posterAspect === "auto" ? "跟随原图比例" : posterAspect}
                  </span>
                  {activePosterTemplate.styleRefImage && (
                    <span className="bp-badge rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                      图2画风样板直传
                    </span>
                  )}
                </div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  {activePosterTemplate.name}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-[260px] leading-relaxed">
                  {activePosterTemplate.styleRefImage
                    ? "自动附带无版权高清插画风格样板（JPEG）直传大模型，仅学笔触光效不换机体"
                    : "完整单幅海报直出（不拼接、不拉伸主体比例），点击下方快门即可出图"}
                </p>
              </div>
            ) : (
              /* Reference Image Slot (Preset/Sub-Style Close-Up Samples OR User Custom Upload) */
              <div className="space-y-2">
                {customStyleRefSrc ? (
                  <div className="bp-media-frame relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white">
                    <img
                      src={customStyleRefSrc}
                      alt="自定义样板参考图"
                      className={`h-full w-full object-contain transition ${
                        useStyleRef ? "opacity-100" : "opacity-40 grayscale"
                      }`}
                    />
                    <span
                      className={`bp-swatch-overlay-badge absolute top-2 left-2 rounded-lg backdrop-blur-sm px-2 py-0.5 text-[10px] font-extrabold text-white ${
                        customStyleRefUseWhiteBg && customStyleRefWhiteBgSrc
                          ? "bg-emerald-600/90"
                          : "bg-black/65"
                      }`}
                    >
                      {customStyleRefUseWhiteBg && customStyleRefWhiteBgSrc
                        ? "自定义参考样板 · 纯白底"
                        : "自定义参考样板 · 原图"}
                    </span>
                    {removingRefBg && (
                      <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-slate-950/70 backdrop-blur-xs p-3 text-center">
                        <CircleNotchIcon className="h-6 w-6 text-coral animate-spin" weight="bold" />
                        <p className="text-[11px] font-extrabold text-white">
                          {removeRefBgStatus || "正在本地 AI 替换为纯白背景..."}
                        </p>
                        <p className="text-[10px] text-slate-300">
                          纯浏览器本地运行 · 不消耗任何点数
                        </p>
                      </div>
                    )}
                  </div>
                ) : mode === "preset" && loadedPresetRefItems.length > 0 ? (
                  loadedPresetRefItems.every((i) => i.hasPreview) ? (
                    loadedPresetRefItems.length > 1 ? (
                      <div className="grid grid-cols-2 gap-1.5 aspect-[4/3] w-full">
                        {loadedPresetRefItems.slice(0, 2).map((item, idx) => (
                          <div
                            key={item.url}
                            className="bp-media-frame relative h-full w-full overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                          >
                            <img
                              src={toStyleThumbUrl(item.url)}
                              alt={`${item.label} 局部漆面切片`}
                              className={`h-full w-full object-cover transition ${
                                useStyleRef ? "opacity-100" : "opacity-40 grayscale"
                              }`}
                            />
                            <span className="bp-swatch-overlay-badge absolute top-1.5 left-1.5 rounded-md bg-black/70 backdrop-blur-sm px-1.5 py-0.5 text-[9px] font-extrabold text-white">
                              局部#{idx + 2} · {item.label}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="bp-media-frame relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                        <img
                          src={toStyleThumbUrl(loadedPresetRefItems[0].url)}
                          alt={`${loadedPresetRefItems[0].label} 局部漆面切片`}
                          className={`h-full w-full object-contain transition ${
                            useStyleRef ? "opacity-100" : "opacity-40 grayscale"
                          }`}
                        />
                        <span className="bp-swatch-overlay-badge absolute top-2 left-2 rounded-lg bg-black/65 backdrop-blur-sm px-2 py-0.5 text-[10px] font-extrabold text-white">
                          局部质感 · {loadedPresetRefItems[0].label}
                        </span>
                        <span className="bp-swatch-overlay-badge absolute bottom-2 right-2 rounded-md bg-emerald-600/90 px-1.5 py-0.5 text-[9px] font-extrabold text-white">
                          云端私有 R2 整图推理
                        </span>
                      </div>
                    )
                  ) : (
                    <div
                      className={`bp-dashed-box flex aspect-[4/3] w-full flex-col items-center justify-center rounded-xl border border-emerald-500/35 bg-emerald-500/[0.06] dark:bg-emerald-950/30 p-3 text-center gap-2 transition ${
                        useStyleRef ? "opacity-100" : "opacity-50"
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                        <CheckCircleIcon className="h-4 w-4 shrink-0" weight="fill" />
                        <span>云端私有风格样板已挂载</span>
                      </span>
                      <div className="flex flex-wrap items-center justify-center gap-1.5">
                        {loadedPresetRefItems.slice(0, 2).map((item, idx) => (
                          <span
                            key={item.url}
                            className="bp-badge rounded-md bg-white/90 dark:bg-slate-900/90 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-extrabold text-slate-800 dark:text-slate-100"
                          >
                            图{idx + 2} · {item.label}
                          </span>
                        ))}
                      </div>
                      <span className="text-[10px] text-slate-600 dark:text-slate-400 leading-relaxed max-w-[260px]">
                        原图存放在私有 R2 空间，生图时由后端私密调用（不对外暴露原图）；也可点下方「传参考图」临时替换
                      </span>
                    </div>
                  )
                ) : (
                  <button
                    type="button"
                    onClick={() => styleRefInputRef.current?.click()}
                    className="bp-dashed-box flex aspect-[4/3] w-full flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/70 dark:bg-slate-900/50 p-4 text-center hover:border-coral transition cursor-pointer"
                  >
                    <ImageSquareIcon className="h-7 w-7 text-slate-400 mb-1.5" weight="duotone" />
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                      上传他人作品 / 局部特写参考图（选填）
                    </span>
                    <span className="mt-1 text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed">
                      可直接上传别人的涂装/局部装甲特写作为参考，或等待放入槽位：{" "}
                      <code className="font-mono text-coral">
                        {(activeSubStyles.length > 0
                          ? activeSubStyles.slice(0, 2).map((s) => s.sampleImageUrl)
                          : [activePresetObj.sampleImageUrl]
                        ).join(" / ")}
                      </code>
                    </span>
                  </button>
                )}

                {/* Quick Sub-Style Reference Filmstrip under Preview (when using preset subclasses) */}
                {!customStyleRefSrc &&
                  mode === "preset" &&
                  activePresetObj.subStyles &&
                  activePresetObj.subStyles.length > 1 && (
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
                        <span className="font-bold">
                          同类参考样板快切（{activePresetObj.subStyles.length} 款）
                        </span>
                        <span className="font-semibold">
                          {isSubStyleMulti ? "可多选叠加" : "点击即刻切换图2"}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                        {activePresetObj.subStyles.map((sub) => {
                          const subActive = activeSubStyles.some((s) => s.id === sub.id);
                          const hasThumb = loadedRefMap[sub.sampleImageUrl] === true;
                          return (
                            <button
                              key={sub.id}
                              type="button"
                              onClick={() => handleSelectSubStyle(sub.id)}
                              className={`group shrink-0 flex items-center gap-1.5 rounded-lg border px-1.5 py-1 transition cursor-pointer ${
                                subActive
                                  ? "bp-subcard-active border-coral bg-coral/10 text-coral ring-1 ring-coral/30"
                                  : "bp-subcard border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-slate-400"
                              }`}
                            >
                              {hasThumb && (
                                <img
                                  src={toStyleThumbUrl(sub.sampleImageUrl)}
                                  alt={`${sub.name} 局部漆面切片`}
                                  className="bp-media-thumb h-6 w-6 rounded object-cover border border-slate-200/70 bg-white shrink-0"
                                />
                              )}
                              <span className="text-[10px] font-extrabold whitespace-nowrap">
                                {isSubStyleMulti && subActive ? `✓ ${sub.name}` : sub.name}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={useStyleRef}
                        onChange={(e) => setUseStyleRef(e.target.checked)}
                        className="h-3.5 w-3.5 accent-coral rounded cursor-pointer"
                      />
                      <span>多图参考学习笔触</span>
                    </label>
                    <label
                      className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-400 cursor-pointer"
                      title="上传自定义参考图时自动用本地 AI 将杂乱背景替换为纯净白底 (#FFFFFF)，零点数消耗"
                    >
                      <input
                        type="checkbox"
                        checked={autoWhiteBgOnUpload}
                        onChange={(e) => setAutoWhiteBgOnUpload(e.target.checked)}
                        className="h-3.5 w-3.5 accent-coral rounded cursor-pointer"
                      />
                      <span>上传自动换白底</span>
                    </label>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {customStyleRefRawSrc && (
                      <>
                        {customStyleRefWhiteBgSrc ? (
                          <button
                            type="button"
                            disabled={removingRefBg}
                            onClick={() => setCustomStyleRefUseWhiteBg((prev) => !prev)}
                            className={`bp-pill inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-extrabold transition cursor-pointer ${
                              customStyleRefUseWhiteBg
                                ? "border-emerald-500/50 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300"
                                : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:border-coral"
                            }`}
                          >
                            <MagicWandIcon className="h-3 w-3" weight="bold" />
                            <span>{customStyleRefUseWhiteBg ? "切回原图" : "用纯白底"}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={removingRefBg}
                            onClick={() => void runWhiteBgRemovalForCustomRef(customStyleRefRawSrc)}
                            className="bp-pill inline-flex items-center gap-1 rounded-lg border border-coral/50 bg-coral/10 px-2 py-1 text-[10px] font-extrabold text-coral hover:bg-coral/15 disabled:opacity-50 cursor-pointer"
                          >
                            {removingRefBg ? (
                              <CircleNotchIcon className="h-3 w-3 animate-spin" weight="bold" />
                            ) : (
                              <MagicWandIcon className="h-3 w-3" weight="bold" />
                            )}
                            <span>{removingRefBg ? "换白底中..." : "AI 换纯白底"}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={handleClearCustomStyleRef}
                          className="bp-pill inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1 text-[10px] font-bold text-slate-600 dark:text-slate-300 hover:border-rose-400 cursor-pointer"
                        >
                          <ArrowCounterClockwiseIcon className="h-3 w-3" weight="bold" />
                          <span>清自定义</span>
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      disabled={removingRefBg}
                      onClick={() => styleRefInputRef.current?.click()}
                      className="bp-pill inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1 text-[10px] font-extrabold text-slate-800 dark:text-slate-200 hover:border-coral disabled:opacity-50 cursor-pointer"
                    >
                      <UploadSimpleIcon className="h-3 w-3 text-coral" weight="bold" />
                      <span>{customStyleRefRawSrc ? "换参考图" : "传参考图"}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Active Process Pill Summary */}
            <div className="bp-subcard rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 px-2.5 py-2 text-[10px] text-slate-600 dark:text-slate-400 leading-relaxed">
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {mode === "poster" ? "当前海报设置：" : "当前工序："}
              </span>
              <span>
                {mode === "poster"
                  ? processSummaryText
                  : mode === "preset"
                  ? isPrimerPreset
                    ? `${activePresetObj.name}(${
                        PRIMER_TONE_OPTIONS.find((t) => t.id === primerToneId)?.name || "标准中灰"
                      })`
                    : `${activePresetObj.name}${
                        subStyleSummaryText ? `(${subStyleSummaryText})` : ""
                      } · ${SURFACE_FINISH_OPTIONS.find((f) => f.id === finishId)?.name}`
                  : REFINE_FINISH_OPTIONS.find((f) => f.id === refineFinish)?.name.replace(
                      "（推荐）",
                      ""
                    )}
                {mode !== "poster"
                  ? ` · ${STUDIO_BG_OPTIONS.find((b) => b.id === bgId)?.name} · ${
                      LIGHTING_POS_OPTIONS.find((l) => l.id === lightingId)?.name
                    }${
                      activeStyleRefLabels.length > 0
                        ? ` · 已挂${activeStyleRefLabels.length}张参考图`
                        : ""
                    }`
                  : ""}
              </span>
            </div>
          </div>
        </div>

        {/* Project Paint Swatch Palette Auto-Injection (Preset mode hosts this cleanly inside its Spine Base Block) */}
        {mode !== "preset" && !isPrimerPreset && activePart && activePart.nodes.length > 0 && (
          <div className="bp-subcard rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/50 p-2.5 space-y-2">
            <label className="flex items-center justify-between gap-2 cursor-pointer">
              <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                自动融合当前项目油漆色卡 ({activePart.nodes.length} 色 · 仅作配色指令，图内不画悬浮色卡)
              </span>
              <input
                type="checkbox"
                checked={injectPalette}
                onChange={(e) => setInjectPalette(e.target.checked)}
                className="h-4 w-4 accent-coral rounded cursor-pointer"
              />
            </label>
            {injectPalette && (
              <div className="flex flex-wrap gap-1.5">
                {activePart.nodes.slice(0, 6).map((n) => (
                  <span
                    key={n.id}
                    className="bp-badge inline-flex items-center gap-1 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:text-slate-200"
                  >
                    <span
                      className="bp-dot h-2.5 w-2.5 rounded-full border border-black/15"
                      style={{ backgroundColor: n.hex }}
                    />
                    <span>
                      {localizedBrand(n.paintBrand, "zh")} {n.paintCode}
                    </span>
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Extra Prompt Tweak (Mode 1/2) OR Per-Poster Typography Customization (Mode 3) + Prompt Preview */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-extrabold text-slate-700 dark:text-slate-300">
              {mode === "poster"
                ? `海报标题与文案定制（${activePosterTemplate.name} · 留空用默认）`
                : "追加细节指令（选填）"}
            </label>
            <div className="flex items-center gap-2 shrink-0">
              {mode === "poster" &&
                Object.values(activePosterTexts).some((v) => Boolean(v && v.trim())) && (
                  <button
                    type="button"
                    onClick={handleResetActivePosterTexts}
                    className="text-[10px] font-bold text-slate-400 hover:text-coral transition cursor-pointer"
                  >
                    恢复默认字
                  </button>
                )}
              <button
                type="button"
                onClick={() => setShowFullPromptPreview((v) => !v)}
                className="text-[11px] font-bold text-coral hover:underline cursor-pointer"
              >
                {showFullPromptPreview
                  ? "收起积木提示词"
                  : `查看积木提示词 (${promptAssembly.blocks.length} 块)`}
              </button>
            </div>
          </div>

          {mode === "poster" ? (
            <div className="bp-subcard rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-900/60 p-2.5 space-y-2">
              <div
                className={`grid grid-cols-1 ${
                  activePosterTextSlots.length >= 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"
                } gap-2`}
              >
                {activePosterTextSlots.map((slot) => (
                  <div key={slot.key} className="space-y-1 min-w-0">
                    <div className="flex items-center justify-between gap-1 text-[10px]">
                      <span className="font-semibold text-slate-700 dark:text-slate-200 truncate">
                        {slot.label}
                      </span>
                      <span className="font-mono text-[9.5px] text-slate-400 shrink-0">
                        {slot.defaultText ? `默认 ${slot.defaultText}` : "默认纯画无字"}
                      </span>
                    </div>
                    <input
                      type="text"
                      value={activePosterTexts[slot.key] || ""}
                      onChange={(e) => handleChangePosterTextField(slot.key, e.target.value)}
                      placeholder={slot.placeholder}
                      className="bp-input w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-slate-900 dark:text-white placeholder:font-normal placeholder:text-slate-400"
                    />
                  </div>
                ))}
              </div>
              <input
                type="text"
                value={extraPrompt}
                onChange={(e) => setExtraPrompt(e.target.value)}
                placeholder="补充排版或文字配色微调（选填，例如：大标题改成暗红色、左下角小字改中文、保留无字留白...）"
                className="bp-input w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-[11px] text-slate-900 dark:text-white"
              />
            </div>
          ) : (
            <input
              type="text"
              value={extraPrompt}
              onChange={(e) => setExtraPrompt(e.target.value)}
              placeholder="例如：天线改成金属金色、胸口加一点轻微掉漆、盾牌做红色分色..."
              className="bp-input w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white"
            />
          )}
          {showFullPromptPreview && (
            <div className="bp-subcard rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-2.5 space-y-1.5 max-h-60 overflow-y-auto">
              <div className="flex items-center justify-between px-0.5 pb-1 text-[10px] text-slate-500 dark:text-slate-400">
                <span>三段式结构（正向短词流 + 参考图指令 + 反向避坑）</span>
                <span className="font-mono font-bold text-slate-700 dark:text-slate-300">
                  最终提示词长度：{finalPrompt.length} 字
                </span>
              </div>
              {promptAssembly.blocks.map((block) => {
                const isNegative = block.section === "negative";
                return (
                  <div
                    key={block.id}
                    className={`bp-subcard rounded-lg border px-2 py-1.5 text-[11px] leading-relaxed ${
                      isNegative
                        ? "border-rose-500/35 bg-rose-500/[0.06] text-slate-700 dark:text-slate-300"
                        : block.isOverride
                        ? "border-amber-500/40 bg-amber-500/10 text-slate-800 dark:text-slate-200"
                        : "border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-slate-900/70 text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 mb-0.5 flex-wrap">
                      <span
                        className={`bp-badge rounded px-1.5 py-0.5 text-[9px] font-semibold ${
                          isNegative
                            ? "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                            : "bg-slate-900/10 dark:bg-white/10 text-slate-800 dark:text-slate-100"
                        }`}
                      >
                        {block.label}
                      </span>
                      {isNegative && (
                        <span className="bp-badge rounded bg-rose-500/15 px-1 py-0.5 text-[9px] font-extrabold text-rose-700 dark:text-rose-300">
                          反向避坑
                        </span>
                      )}
                      {block.isOverride && (
                        <span className="bp-badge rounded bg-amber-500/20 px-1 py-0.5 text-[9px] font-extrabold text-amber-700 dark:text-amber-300">
                          手动覆盖优先
                        </span>
                      )}
                      {block.requiresStyleRef && (
                        <span className="bp-badge rounded bg-emerald-500/15 px-1 py-0.5 text-[9px] font-extrabold text-emerald-700 dark:text-emerald-300">
                          随参考图自动联动
                        </span>
                      )}
                    </div>
                    <div>{block.text}</div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Error Alert */}
        {errorMsg && (
          <div className="bp-status-banner flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs font-bold text-rose-600 dark:text-rose-300">
            <WarningIcon className="h-4 w-4 shrink-0 mt-0.5" weight="fill" />
            <div className="flex-1 space-y-1">
              <div>{errorMsg}</div>
              {!officialReady && channel === "official" && (
                <button
                  type="button"
                  onClick={() => handleChannelSwitch("byok")}
                  className="underline font-extrabold text-coral cursor-pointer"
                >
                  立即切换到「自带 API 免费用」→
                </button>
              )}
            </div>
          </div>
        )}

        {/* Centered Native Double-Ring Camera Shutter Island (Zero Stretched Void, Single-Click Instant Shoot) */}
        <div className="sticky bottom-[calc(4.25rem_+_max(0.75rem,env(safe-area-inset-bottom,0.75rem)))] lg:bottom-3.5 z-30 flex flex-col items-center pointer-events-none px-1 sm:px-2">
          {channel === "official" &&
            !activeModelPricing.supportsTransparent &&
            mode !== "poster" &&
            bgId === "transparent" && (
              <div className="pointer-events-auto mb-1.5 rounded-full border border-amber-400/40 bg-amber-50/95 dark:bg-amber-950/90 backdrop-blur-md px-3 py-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-300 shadow-sm">
                透明 PNG 请切换 Nano Banana 3 或 GPT Image 2.6
              </div>
            )}

          <div
            ref={enginePopoverRef}
            className="pointer-events-auto relative max-w-full"
          >
            {/* Origin-Aware In-Place Engine Popover (Motion AnimatePresence enter + exit, outside GlisseClearWrapper) */}
            <AnimatePresence>
              {channel === "official" && enginePopoverOpen && (
                <motion.div
                  key="engine-popover"
                  role="listbox"
                  aria-label="选择 AI 生图引擎"
                  initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 6 }}
                  transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
                  style={{ transformOrigin: "bottom left" }}
                  className="gk-engine-popover bp-subcard-lg absolute bottom-[calc(100%+12px)] left-1/2 -translate-x-1/2 sm:left-0 sm:translate-x-0 z-50 w-[min(348px,calc(100vw-2rem))] rounded-2xl border border-slate-200/90 dark:border-slate-700/90 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl p-2 shadow-2xl"
                >
                <div className="flex items-center justify-between gap-2 px-2 pb-1.5 mb-1 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-[11px] font-semibold text-slate-800 dark:text-slate-100">
                    切换 AI 生图引擎
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setEnginePopoverOpen(false);
                      setDrawerTab("models");
                      topToolbarRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
                    }}
                    className="text-[10px] font-semibold text-slate-400 hover:text-coral transition cursor-pointer"
                  >
                    全部特性说明 ↗
                  </button>
                </div>
                <div className="max-h-[280px] overflow-y-auto space-y-1 pr-0.5">
                  {OFFICIAL_MODEL_CATALOG.map((item) => {
                    const isSelected = officialModel === item.key;
                    const price =
                      pricingMatrix[item.key] || DEFAULT_OFFICIAL_PRICING_MATRIX[item.key];
                    const isProviderReady =
                      item.provider === "quickrouter"
                        ? officialProviders.quickrouter
                        : officialProviders.ark;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          handleSelectOfficialModel(item.key);
                          setEnginePopoverOpen(false);
                        }}
                        className={`w-full rounded-xl px-2.5 py-2 text-left transition flex items-center justify-between gap-2 cursor-pointer ${
                          isSelected
                            ? "bg-coral/10 text-slate-900 dark:text-white ring-1 ring-coral/35"
                            : "hover:bg-slate-100/90 dark:hover:bg-slate-800/80 text-slate-800 dark:text-slate-100"
                        } ${!isProviderReady ? "opacity-60" : ""}`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[11.5px] font-semibold truncate">
                              {item.label}
                            </span>
                            {item.supportsTransparent && (
                              <span className="rounded bg-slate-200/80 dark:bg-slate-700/80 px-1 py-0.25 font-mono text-[8.5px] font-semibold text-slate-600 dark:text-slate-300 shrink-0">
                                RGBA
                              </span>
                            )}
                            {item.badge && !isSelected && (
                              <span className="rounded bg-slate-100 dark:bg-slate-800 px-1 py-0.25 text-[8.5px] font-semibold text-slate-500 dark:text-slate-400 shrink-0">
                                {item.badge}
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                            {item.desc}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="font-mono text-[10px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                            {price.cost1k}/{price.cost2k}点
                          </span>
                          {isSelected && (
                            <CheckCircleIcon className="h-3.5 w-3.5 text-coral shrink-0" weight="fill" />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
              )}
            </AnimatePresence>

            <GlisseClearWrapper
              variant="clear"
              className="gk-glisse-sticky-dock gk-ai-sticky-dock gk-camera-island px-2.5 sm:px-3 py-1.5"
              fallbackClassName="bp-subcard-lg gk-ai-sticky-dock gk-camera-island border border-slate-300/90 dark:border-slate-600/85 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl px-2.5 sm:px-3 py-1.5 shadow-[0_-4px_20px_-6px_rgba(15,23,42,0.10),0_14px_34px_-8px_rgba(15,23,42,0.22)]"
            >
              <div className="flex items-center gap-2 sm:gap-3">
                {/* Left Camera Dial Zone: Engine Selector + 1K/2K Resolution Switch */}
                <div className="flex items-center gap-1.5 shrink-0">
                  {channel === "official" ? (
                    <button
                      type="button"
                      aria-haspopup="listbox"
                      aria-expanded={enginePopoverOpen}
                      onClick={() => setEnginePopoverOpen((v) => !v)}
                      className="bp-pill h-[36px] max-w-[132px] sm:max-w-[148px] inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 dark:border-slate-700 bg-white/85 dark:bg-slate-800/85 hover:border-slate-300 dark:hover:border-slate-600 px-2.5 text-[11px] font-semibold text-slate-800 dark:text-slate-100 transition active:scale-[0.97] cursor-pointer"
                      title={`当前引擎：${activeModelMeta.label}（点击切换）`}
                    >
                      <LightningIcon
                        className="h-3.5 w-3.5 text-amber-500 shrink-0"
                        weight="fill"
                      />
                      <span className="truncate">{activeModelMeta.shortLabel}</span>
                      {enginePopoverOpen ? (
                        <CaretUpIcon className="h-3 w-3 opacity-55 shrink-0" weight="bold" />
                      ) : (
                        <CaretDownIcon className="h-3 w-3 opacity-55 shrink-0" weight="bold" />
                      )}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setDrawerTab("byok");
                        topToolbarRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
                      }}
                      className="bp-pill h-[36px] max-w-[130px] inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 dark:border-slate-700 bg-white/85 dark:bg-slate-800/85 px-2.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 transition active:scale-[0.97] cursor-pointer"
                      title="点击配置自带 API"
                    >
                      <KeyIcon className="h-3.5 w-3.5 text-slate-500 shrink-0" weight="bold" />
                      <span className="truncate">{byok.model || "自带 API"}</span>
                    </button>
                  )}

                  <div
                    role="radiogroup"
                    aria-label="输出分辨率"
                    className="gk-quality-seg h-[36px] shrink-0 select-none"
                  >
                    <span
                      aria-hidden="true"
                      className="gk-quality-seg-thumb"
                      style={{
                        transform:
                          renderQuality === "2K" ? "translateX(100%)" : "translateX(0%)",
                      }}
                    />
                    <button
                      type="button"
                      role="radio"
                      aria-checked={renderQuality === "1K"}
                      onClick={() => {
                        setRenderQuality("1K");
                        savePreferredQuality("1K");
                      }}
                      title={
                        channel === "official"
                          ? `1080p 标准高清（${activeCost1k} 点）`
                          : "1080p 快速出图"
                      }
                      className={`relative z-10 px-2.5 text-[11px] font-semibold font-mono tabular-nums transition-colors cursor-pointer ${
                        renderQuality === "1K"
                          ? "text-slate-900 dark:text-white"
                          : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      }`}
                    >
                      1K
                    </button>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={renderQuality === "2K"}
                      onClick={() => {
                        setRenderQuality("2K");
                        savePreferredQuality("2K");
                      }}
                      title={
                        channel === "official"
                          ? `2K Pro 精修超清（${activeCost2k} 点）`
                          : "2K Pro 高清出图"
                      }
                      className={`relative z-10 px-2.5 text-[11px] font-semibold font-mono tabular-nums transition-colors cursor-pointer ${
                        renderQuality === "2K"
                          ? "text-slate-900 dark:text-white"
                          : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      }`}
                    >
                      2K
                    </button>
                  </div>
                </div>

                {/* Center Focal Point: Native Double-Ring Camera Shutter Button (Single-Click Instant Shoot!) */}
                <button
                  type="button"
                  disabled={rendering || removingRefBg || !primaryBeforeSrc}
                  onClick={handleStartRender}
                  aria-label={
                    rendering
                      ? `正在渲染 ${renderQuality}（${elapsedSec} 秒）`
                      : `${shutterActionLabel}（快捷键 ${isMacPlatform ? "Cmd+Enter" : "Ctrl+Enter"}）`
                  }
                  title={
                    rendering
                      ? `渲染中 ${shutterProgressPct}%`
                      : `单击快门立即${shutterActionLabel}（${isMacPlatform ? "⌘↵" : "Ctrl↵"}）`
                  }
                  className={`gk-camera-shutter shrink-0 cursor-pointer ${
                    rendering ? "gk-shutter-rendering" : ""
                  }`}
                >
                  {/* Precision Outer Ring + Real-Time Circular Progress Arc */}
                  <svg
                    viewBox="0 0 54 54"
                    aria-hidden="true"
                    className="gk-camera-shutter-ring"
                  >
                    <circle cx="27" cy="27" r="24" className="gk-camera-shutter-track" />
                    {rendering && (
                      <circle
                        cx="27"
                        cy="27"
                        r="24"
                        className="gk-camera-shutter-arc"
                        strokeDasharray={150.8}
                        strokeDashoffset={150.8 * (1 - shutterProgressPct / 100)}
                      />
                    )}
                  </svg>

                  {/* Inner Tactile Shutter Core (Morphs to Rounded Capturing Square + Live Timer while Rendering) */}
                  <span className="gk-camera-shutter-core">
                    {rendering ? (
                      <span className="font-mono text-[10.5px] font-bold tracking-tight tabular-nums leading-none">
                        {elapsedSec}s
                      </span>
                    ) : removingRefBg ? (
                      <CircleNotchIcon className="h-4 w-4 animate-spin" weight="bold" />
                    ) : mode === "pose" ? (
                      <CameraIcon className="h-[19px] w-[19px]" weight="fill" />
                    ) : (
                      <SparkleIcon className="h-[19px] w-[19px]" weight="fill" />
                    )}
                  </span>
                </button>

                {/* Right Viewfinder Gallery Thumb & Micro-Telemetry */}
                <div className="flex items-center gap-2 pr-1 shrink-0">
                  {shutterPreview.src ? (
                    <button
                      type="button"
                      onClick={() => setShutterZoomOpen(true)}
                      className="gk-optical-thumb relative h-[40px] w-[31px] shrink-0 overflow-hidden rounded-[8px] bg-slate-100 dark:bg-slate-800 cursor-zoom-in transition hover:scale-[1.04] active:scale-[0.96]"
                      title={`当前目标：${shutterPreview.label}（点击放大预览）`}
                    >
                      <img
                        key={shutterPreview.src}
                        src={shutterPreview.src}
                        alt={shutterPreview.label}
                        className="gk-shutter-thumb-swap h-full w-full object-cover"
                      />
                    </button>
                  ) : (
                    <span className="flex h-[40px] w-[31px] shrink-0 items-center justify-center rounded-[8px] border border-slate-200/80 dark:border-slate-700/80 bg-slate-100/80 dark:bg-slate-800/80 text-slate-400">
                      <ImageSquareIcon className="h-4 w-4" weight="duotone" />
                    </span>
                  )}

                  <div className="hidden min-[440px]:flex flex-col justify-center min-w-[66px] max-w-[96px]">
                    <span className="text-[11.5px] font-semibold leading-tight text-slate-900 dark:text-white truncate">
                      {rendering
                        ? `渲染 ${renderQuality}`
                        : removingRefBg
                        ? "本地去背中"
                        : shutterActionLabel}
                    </span>
                    <span className="mt-0.5 font-mono text-[9.5px] font-medium leading-tight text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                      {rendering
                        ? `${shutterProgressPct}% · ${elapsedSec}s`
                        : `${
                            channel === "official"
                              ? wallet?.unlimited
                                ? "免扣"
                                : `${activeRenderCost}点`
                              : "自有"
                          } · ${isMacPlatform ? "⌘↵" : "Ctrl↵"}`}
                    </span>
                  </div>
                </div>
              </div>
            </GlisseClearWrapper>
          </div>
        </div>

        {/* Viewfinder Quick-Peek Lightbox when clicking thumbnail next to Camera Shutter */}
        <AnimatePresence>
          {shutterZoomOpen && shutterPreview.src && (
            <motion.div
              key="shutter-lightbox"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
              className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-6 cursor-zoom-out"
              onClick={() => setShutterZoomOpen(false)}
            >
              <motion.div
                initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 4 }}
                transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
                className="relative max-w-xl max-h-[85vh] rounded-2xl border border-white/20 bg-slate-950 p-3 shadow-2xl space-y-2"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between gap-4 px-1">
                  <span className="text-xs font-semibold text-white">
                    目标参考 · {shutterPreview.label}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShutterZoomOpen(false)}
                    className="rounded-lg bg-white/10 hover:bg-white/20 px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer"
                  >
                    关闭
                  </button>
                </div>
                <img
                  src={shutterPreview.src}
                  alt={shutterPreview.label}
                  className="max-h-[75vh] w-auto max-w-full rounded-xl object-contain bg-slate-900 mx-auto"
                />
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

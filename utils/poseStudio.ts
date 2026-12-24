import {
  AiChannelMode,
  ByokConfig,
  LIGHTING_POS_OPTIONS,
  LightingPosId,
  PromptBlock,
  STUDIO_BG_OPTIONS,
  StudioBgId,
  WalletInfo,
  assembleStructuredPrompt,
  prepareImageForAiApi,
} from "./aiPaintStudio";

export type PosePresetId =
  | "heroic_s_stand"
  | "guard_weapon_face"
  | "diamond_charge"
  | "upward_sweep"
  | "low_crouch_dash"
  | "wide_perspective_slash"
  | "aerial_triangle_hover"
  | "full_burst_x";

export type PoseFidelityTier = "lv1" | "lv2" | "lv3";
export type PoseCameraAngleId = "eye_level" | "low_wide" | "slight_high";
export type PoseGroundingId = "grounded" | "aerial";
export type PoseFxId = "clean_physical" | "subtle_thruster_arc";

export interface PosePresetDef {
  id: PosePresetId;
  name: string;
  badge: string;
  tier: PoseFidelityTier;
  tierLabel: string;
  spineShape: string;
  silhouetteLabel: string;
  shortDesc: string;
  desc: string;
  defaultCamera: PoseCameraAngleId;
  defaultGrounding: PoseGroundingId;
  defaultFx: PoseFxId;
  /** 原创无 IP 测试素体安全预览缩略图路径（WebP） */
  thumbImage?: string;
  promptFragment: string;
}

export const DEFAULT_POSE_COACH_COST = 1;
export const DEFAULT_POSE_COACH_MODEL = "gemini-helium";

export const POSE_PRESETS: PosePresetDef[] = [
  {
    id: "heroic_s_stand",
    name: "王道英雄站姿",
    badge: "Lv.1 极高保真",
    tier: "lv1",
    tierLabel: "保真微调 · 最稳不崩件",
    spineShape: "S 字微扭",
    silhouetteLabel: "稳重站姿",
    shortDesc: "耸肩微拧腰 · 消除僵硬站姿",
    desc: "耸肩收下巴 + S 轴微拧腰 + 腋下留缝 + 沉髋分腿脚踝内扣，专治呆板站尸",
    defaultCamera: "low_wide",
    defaultGrounding: "grounded",
    defaultFx: "clean_physical",
    thumbImage: "/ai-style-thumbs/pose_heroic_s_stand.webp",
    promptFragment:
      "将图1的站尸站姿微调为顶级模型展品的「王道英雄站姿（Katoki / Heroic S-Stance）」：不改变大动作幅度以极致保真装甲刻线与水贴，但彻底消除笔直僵硬感——① 头部下巴微收、视线向侧前方微偏；② 双肩轻微上提呈硬朗怒り肩，肩线与髋线呈微妙反向倾斜，腰部水平轻拧约 15°~20° 并微挺胸压出克制 S 字脊柱曲线；③ 双臂手肘略微外张，刻意在腋下与腰侧留出清晰的背景负空间缝隙，绝不贴死躯干；④ 手持武器/盾牌略微外转亮出宽面与层次；⑤ 双腿自然向八字分开跨立、微沉重心、脚踝轻微内扣稳稳踩实地面",
  },
  {
    id: "guard_weapon_face",
    name: "持械亮面戒备",
    badge: "Lv.1 高保真",
    tier: "lv1",
    tierLabel: "保真微调 · 亮出武装",
    spineShape: "く 字折曲",
    silhouetteLabel: "不对称警戒",
    shortDesc: "亮出武装宽面 · 错位戒备",
    desc: "肩髋反向倾斜 + 亮出武器宽面/盾面 + 异侧手脚错位，突出装备质感",
    defaultCamera: "eye_level",
    defaultGrounding: "grounded",
    defaultFx: "clean_physical",
    thumbImage: "/ai-style-thumbs/pose_guard_weapon_face.webp",
    promptFragment:
      "将图1重排为极具张力的「持械亮面戒备姿态」：① 躯干微向前倾并拧转压出利落「く」字轴线，肩线与髋线形成明确反向倾斜；② 持武器的手臂手肘适度外张，手腕刻意呈 90° 直角或与小臂呈一条直线，将武器宽面（剑刃平面、枪身侧面或盾牌正面）清晰亮向镜头，主动覆盖身侧空白画面，严禁让武器侧面对着镜头变成细条；③ 副手/盾牌向外抬起留出躯干与手臂之间的清晰透空隙；④ 下肢呈前后错步微屈膝重心前压，前探手臂与前跨腿保持异侧错位避免顺拐，脚掌内扣抓地",
  },
  {
    id: "diamond_charge",
    name: "低重心菱形蓄力",
    badge: "Lv.2 接地张力",
    tier: "lv2",
    tierLabel: "接地大片 · ◇ 菱形剪影",
    spineShape: "逆く 字",
    silhouetteLabel: "◇ 菱形大框",
    shortDesc: "沉髋大跨步 · ◇ 菱形蓄力",
    desc: "深度沉髋大跨步 + 双脚内扣蹬地 + 武器/大剑斜拉形成菱形对角张力",
    defaultCamera: "low_wide",
    defaultGrounding: "grounded",
    defaultFx: "clean_physical",
    thumbImage: "/ai-style-thumbs/pose_diamond_charge.webp",
    promptFragment:
      "将图1重排为力量感爆棚的「低重心 ◇ 菱形蓄力姿态」：① 整机（含武装与背包）宏观外轮廓收束进醒目的「◇ 菱形」对角几何框架；② 深度沉髋大幅张开双腿跨步，双膝屈曲且双脚脚踝强劲内扣蹬地（内回し踏ん張り）传递沉重钢铁重量感；③ 上半身强烈水平拧转并压出「逆く」字核心折曲，双肩上提压低重心，下巴内收目光凌厉锁向前方；④ 主武器（大剑、光束军刀或重型步枪）以锐角斜向高举或背拉，完整亮出宽阔面并填满画面对角大面积负空间，另一侧手臂外展平衡构图",
  },
  {
    id: "upward_sweep",
    name: "下切上挑斩击",
    badge: "Lv.2 接地张力",
    tier: "lv2",
    tierLabel: "接地大片 · 弧线动势",
    spineShape: "S 字强扭",
    silhouetteLabel: "大弧线挥斩",
    shortDesc: "由下至上大弧线挥斩爆发",
    desc: "由下至上挥斩/横扫动势 + 强拧腰纵转 + 副手高举填补上方空间",
    defaultCamera: "low_wide",
    defaultGrounding: "grounded",
    defaultFx: "subtle_thruster_arc",
    thumbImage: "/ai-style-thumbs/pose_upward_sweep.webp",
    promptFragment:
      "将图1重排为富有瞬间爆发力的「由下至上挥斩 / 突袭上挑姿态」：① 躯干同时施加大幅度水平拧腰与纵向俯仰旋转，压出极具张力的强「S」字脊柱线条，肩线与髋线大幅错斜；② 主持械臂与武器保持近乎一条直线斜向下后方蓄势或正由下向上划出大弧线挥斩，清晰亮出武器宽面并填补侧下方空间；③ 副手（或盾牌/副武装臂）大幅抬高、手肘强劲外张，主动覆盖画面正上方与另一侧留白；④ 双腿深沉大跨步，前景支撑腿屈膝前顶、脚踝微内扣稳稳发力",
  },
  {
    id: "low_crouch_dash",
    name: "单膝蹲伏突进",
    badge: "Lv.2 低重心",
    tier: "lv2",
    tierLabel: "接地大片 · > 字伏击",
    spineShape: "> 字前压",
    silhouetteLabel: "低姿掠地",
    shortDesc: "深屈膝后脚点地 · 低姿突进",
    desc: "深屈膝外展 + 后脚脚尖点地 + 副手撑地或后展 + 武器横斜填补空白",
    defaultCamera: "eye_level",
    defaultGrounding: "grounded",
    defaultFx: "clean_physical",
    thumbImage: "/ai-style-thumbs/pose_low_crouch_dash.webp",
    promptFragment:
      "将图1重排为敏捷凌厉的「低重心单膝蹲伏 / 贴地突进姿态」：① 深度下压胯部，躯干强烈前压折出锐利「>」字核心曲线，头部微向纵深偏转并凝视前方；② 前腿膝盖外展深屈、脚掌稳踩地面，后腿膝盖大幅外翻深弯、仅脚尖触地随时爆发冲刺；③ 一侧手臂外张屈肘（或顺势轻撑地面/向后上方架起），刻意拉开手臂与大腿之间的负空间距离；④ 另一侧手臂斜向伸展紧握武器（或顺势贴身亮出宽面），用武器线条横向/斜向填补画面一侧的空旷区域",
  },
  {
    id: "wide_perspective_slash",
    name: "广角强透视破框斩",
    badge: "Lv.3 广角大片",
    tier: "lv3",
    tierLabel: "动感大片 · 梯形透视",
    spineShape: "逆S 字",
    silhouetteLabel: "近大远小梯形",
    shortDesc: "广角近大远小 · 破框突刺",
    desc: "广角微仰拍 + 武器尖端冲向镜头角做极致近大远小 + 逆 S/Z 浮空双腿",
    defaultCamera: "low_wide",
    defaultGrounding: "aerial",
    defaultFx: "subtle_thruster_arc",
    thumbImage: "/ai-style-thumbs/pose_wide_perspective_slash.webp",
    promptFragment:
      "将图1重排为极具视觉冲击力的「广角梯形透视破框斩 / 突刺大片」：① 明确采用略广角低机位镜头制造强烈「近大远小」透视张力，将主武器尖端（大剑/光束军刀/长枪口）陡峭急折地压向画面左上或右上近景边角，完整展示武器宽面并主导画面对角线；② 机甲高耸怒り肩、上半身大幅横纵双轴扭转压出「逆S」字脊柱，肩髋强烈错斜；③ 双腿呈凌空不对称黄金节奏：前景腿深折成锐利「Z」字凸显膝甲与脚掌透视，远景腿向对角舒展成舒缓「逆S」字延伸出画面平衡感；④ 背包/羽翼自然向后上方张开填补剩余负空间",
  },
  {
    id: "aerial_triangle_hover",
    name: "浮空稳态三角",
    badge: "Lv.3 浮空大片",
    tier: "lv3",
    tierLabel: "浮空大片 · △ 三角剪影",
    spineShape: "Z / く 字",
    silhouetteLabel: "△ 稳态三角",
    shortDesc: "去支架浮空 · △ 三角剪影",
    desc: "隐去支架凌空悬浮 + 背包/羽翼填左空 + 武器填右空 + 一腿深 Z 一腿舒展",
    defaultCamera: "low_wide",
    defaultGrounding: "aerial",
    defaultFx: "clean_physical",
    thumbImage: "/ai-style-thumbs/pose_aerial_triangle_hover.webp",
    promptFragment:
      "将图1重排为经典高机动「凌空 △ 稳态三角剪影大片」（自动隐去塑料支架呈现自然悬浮）：① 整机、背包推进翼与武器共同围合出一个稳重饱满的宏观「△ 三角形」构图；② 背部推进器/羽翼/推进荚大幅上下或「八」字展开，主动覆盖画面左上方空白；③ 躯干高机动前倾并水平拧转呈利落「く」或「Z」字，双肩上提、头部微向纵深压低；④ 持武器手臂与躯干拉开清晰空隙，武器以果断角度向画面另一侧斜伸填满右侧负空间并清晰亮面；⑤ 双腿一深一浅错落凌空——远侧腿深屈折出干脆「Z」字、近侧腿顺势斜下方伸直呈微「く」字拉长视觉比例",
  },
  {
    id: "full_burst_x",
    name: "全武装 X 字展开",
    badge: "Lv.3 全弹张力",
    tier: "lv3",
    tierLabel: "浮空大片 · X 字剪影",
    spineShape: "S 字展开",
    silhouetteLabel: "X 四向放射",
    shortDesc: "四向全弹展开 · X 字张力",
    desc: "适配双枪/双刀/浮游炮/大背包，正面四向 X 型展开填满四角负空间",
    defaultCamera: "low_wide",
    defaultGrounding: "aerial",
    defaultFx: "subtle_thruster_arc",
    thumbImage: "/ai-style-thumbs/pose_full_burst_x.webp",
    promptFragment:
      "将图1重排为张力拉满的「全武装正面 X 字放射展开大片」（尤其适合双枪、双刀、浮游炮或大型背包机体）：① 从正面略仰视看整体剪影构成鲜明饱满的「X」字交叉框架，四肢、双武器与背部装备/浮游炮分别向画面四个对角线方向展开，彻底填满四周负空间；② 躯干并非呆板正对，而是带明显水平拧腰与微挺胸的「S」字弹性曲线，肩线与髋线反向错斜，耸肩收下巴聚焦镜头；③ 双臂充分张开远离躯干，前手与后手武器形成前后景深层次；④ 双腿大幅向两侧张开并错开膝盖屈曲度（一腿微曲承力、一腿斜展），隐去支架呈现极具压迫感的霸气展品气场",
  },
];

export const POSE_CAMERA_OPTIONS: Array<{
  id: PoseCameraAngleId;
  label: string;
  desc: string;
  promptFragment: string;
}> = [
  {
    id: "eye_level",
    label: "展品平视",
    desc: "中性标准焦段 · 还原精密比例",
    promptFragment: "采用 50mm~85mm 模型棚拍标准焦段平视略低机位，畸变极小，忠实呈现涂装分色与精密装甲比例",
  },
  {
    id: "low_wide",
    label: "广角仰拍",
    desc: "低机位アオリ · 强巨物透视",
    promptFragment: "采用 28mm~35mm 略广角低机位仰拍（アオリ视角），放大前景武器尖端或前脚的近大远小透视，赋予 18 米巨型机甲般的英雄压迫感",
  },
  {
    id: "slight_high",
    label: "微俯视构图",
    desc: "略高机位 · 展示肩背与武装全貌",
    promptFragment: "采用略微从斜上方俯视的电影棚拍机位，清晰展示头部天线、肩甲顶面细节、背包展开结构与立体空间纵深",
  },
];

export const POSE_GROUNDING_OPTIONS: Array<{
  id: PoseGroundingId;
  label: string;
  promptFragment: string;
}> = [
  {
    id: "grounded",
    label: "实体棚拍接地",
    promptFragment: "双脚（或支撑点）真实稳固贴合于摄影棚台面，脚底投下柔和真实的实体接触阴影，彻底无悬浮漂浮穿帮感",
  },
  {
    id: "aerial",
    label: "浮空去支架",
    promptFragment: "呈现高机动凌空悬浮/跃起姿态，自然隐去透明塑料支架与支撑杆，在摄影棚空间中保持干脆克制的实体微缩模型光影与景深",
  },
];

export const POSE_FX_OPTIONS: Array<{
  id: PoseFxId;
  label: string;
  promptFragment: string;
}> = [
  {
    id: "clean_physical",
    label: "纯净实拍（无特效）",
    promptFragment: "严格保持真实实体塑料/GK模型棚拍摄影质感，不添加浮夸动漫爆炸或多余 CG 光污染，仅靠精准关节姿态、阴影与材质反光出大片",
  },
  {
    id: "subtle_thruster_arc",
    label: "微光束 / 喷口尾焰",
    promptFragment: "在保持真实实体模型摄影质感基础上，仅在武器刃口（如光束军刀挥斩弧线）或背部推进喷口处点缀极其克制通透的微弱发光残影与喷射方向光效，强化视觉动势",
  },
];

export interface PoseChecklistItem {
  id: string;
  part: "头部" | "肩部" | "腰部" | "手臂" | "武器/盾牌" | "背包" | "腿脚" | "机位";
  action: string;
  detail: string;
  colorKey: "spine" | "tilt" | "twist" | "limb" | "space" | "camera";
  overlayId?: string;
}

export interface PoseOverlayArrow {
  id: string;
  kind: "twist" | "tilt" | "limb" | "weapon" | "motion";
  from: [number, number];
  to: [number, number];
  curved?: boolean;
  label: string;
}

export interface PoseOverlayLegLine {
  id: string;
  points: Array<[number, number]>;
  label: string;
}

export interface PoseOverlaySpaceZone {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  angleDeg?: number;
  label: string;
}

export interface PoseOverlayData {
  spine: {
    shapeLabel: string;
    points: Array<[number, number]>;
  };
  shoulderLine?: { a: [number, number]; b: [number, number]; label?: string };
  hipLine?: { a: [number, number]; b: [number, number]; label?: string };
  arrows: PoseOverlayArrow[];
  legLines: PoseOverlayLegLine[];
  spaceZones: PoseOverlaySpaceZone[];
  silhouette?: {
    shape: "triangle" | "diamond" | "x";
    label: string;
    points: Array<[number, number]>;
  };
}

export interface PoseCoachAnalysis {
  mode: "diagnose" | "breakdown";
  dynamismScore: number;
  detectedSubject: string;
  detectedLoadout: string[];
  summary: string;
  issues: string[];
  recommendedPoses: Array<{
    poseId: PosePresetId;
    reason: string;
  }>;
  checklist: PoseChecklistItem[];
  cameraTip: {
    angle: string;
    focalHint: string;
  };
  overlays: PoseOverlayData;
}

export interface PoseCoachApiResponse {
  ok: boolean;
  channel: AiChannelMode;
  costCredits: number;
  modelUsed: string;
  wallet?: WalletInfo;
  analysis: PoseCoachAnalysis;
  error?: string;
  code?: string;
}

export function getPosePresetById(id: PosePresetId): PosePresetDef {
  return POSE_PRESETS.find((p) => p.id === id) || POSE_PRESETS[0];
}

export function buildPosePromptBlocks(opts: {
  poseId: PosePresetId;
  cameraId: PoseCameraAngleId;
  groundingId: PoseGroundingId;
  fxId: PoseFxId;
  bgId: StudioBgId;
  lightingId: LightingPosId;
  hasDualRawImage: boolean;
  coachAnalysis?: PoseCoachAnalysis | null;
  applyCoachTips?: boolean;
  extraUserPrompt?: string;
}): { blocks: PromptBlock[]; prompt: string; overriddenLabels: string[] } {
  const preset = getPosePresetById(opts.poseId);
  const cam = POSE_CAMERA_OPTIONS.find((c) => c.id === opts.cameraId) || POSE_CAMERA_OPTIONS[0];
  const ground = POSE_GROUNDING_OPTIONS.find((g) => g.id === opts.groundingId) || POSE_GROUNDING_OPTIONS[0];
  const fx = POSE_FX_OPTIONS.find((f) => f.id === opts.fxId) || POSE_FX_OPTIONS[0];
  const bg = STUDIO_BG_OPTIONS.find((b) => b.id === opts.bgId);
  const lighting = LIGHTING_POS_OPTIONS.find((l) => l.id === opts.lightingId);

  const dualNote = opts.hasDualRawImage
    ? "同时严格对照图2（同机体补充视角）保持侧面/背面装甲、背包推进器与武装细节完全一致；"
    : "";

  const blocks: PromptBlock[] = [
    {
      id: "pose_identity_lock",
      label: "00 机体身份与涂装100%锁定",
      text: `请以专业高端实体模型摄影师视角，基于图1模型照片重新摆拍一张完整单幅实拍棚拍大片：100% 忠实保留图1模型的机体型号、头部天线、装甲刻线、涂装配色、漆面质感（消光/半光/金属色）与身上全部已装备的武器/盾牌/背包，${dualNote}严禁擅自更换机体、删减或凭空魔改装甲造型，严格输出真实可动实体模型实拍质感`,
      kind: "core",
      section: "ref",
    },
    {
      id: "pose_preset_core",
      label: `01 目标摆拍语法 · ${preset.name}（${preset.spineShape}）`,
      text: preset.promptFragment,
      kind: "process",
      section: "positive",
    },
    {
      id: "pose_camera_ground",
      label: `02 机位与接地 · ${cam.label} / ${ground.label}`,
      text: `${cam.promptFragment}；${ground.promptFragment}；${fx.promptFragment}`,
      kind: "process",
      section: "positive",
    },
  ];

  if (bg) {
    blocks.push({
      id: "pose_bg",
      label: `03 棚拍背景 · ${bg.name}`,
      text: bg.promptFragment,
      kind: "process",
      section: "positive",
    });
  }

  if (lighting) {
    blocks.push({
      id: "pose_lighting",
      label: `04 棚拍布光 · ${lighting.name}`,
      text: lighting.promptFragment,
      kind: "process",
      section: "positive",
    });
  }

  if (opts.applyCoachTips && opts.coachAnalysis) {
    const loadoutText =
      opts.coachAnalysis.detectedLoadout.length > 0
        ? `原机已识别武装：${opts.coachAnalysis.detectedLoadout.join("、")}；`
        : "";
    const topActions = opts.coachAnalysis.checklist
      .slice(0, 5)
      .map((c) => `${c.part}：${c.action}`)
      .join("；");
    if (loadoutText || topActions) {
      blocks.push({
        id: "pose_coach_directives",
        label: "05 联动视觉诊断修正要点",
        text: `${loadoutText}重点落实以下去站尸修正：${topActions}`,
        kind: "process",
        section: "positive",
      });
    }
  }

  const extra = (opts.extraUserPrompt || "").trim();
  if (extra) {
    blocks.push({
      id: "extra",
      label: "追加摆拍微调指令",
      text: extra,
      kind: "extra",
      section: "positive",
    });
  }

  blocks.push({
    id: "pose_guard",
    label: "纯净出图与防崩坏约束",
    text: "严禁在生成画面上绘制任何教学箭头、文字标注、骨骼线、网格或水印；严禁上下左右分屏拼贴；严禁肢体穿模、多出手臂、武器断裂弯曲、关节脱臼、动漫平涂插画风或廉价光滑塑料CG感，保证整机比例自然硬朗、真实微缩模型摄影景深",
    kind: "rule",
    section: "negative",
  });

  return {
    blocks,
    prompt: assembleStructuredPrompt(blocks),
    overriddenLabels: [],
  };
}

export async function runAiPoseCoach(params: {
  channel: AiChannelMode;
  passkey: string;
  byok: ByokConfig;
  imageSrc: string;
  mode: "diagnose" | "breakdown";
  targetPoseLabel?: string;
}): Promise<PoseCoachApiResponse> {
  // Compress to 1280px JPEG for rapid, crisp Gemini Helium vision analysis
  const preparedImg = await prepareImageForAiApi(params.imageSrc, 1280);
  const resp = await fetch("/api/ai-pose-coach", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      channel: params.channel,
      passkey: params.passkey,
      byok: params.channel === "byok" ? params.byok : undefined,
      image: preparedImg,
      mode: params.mode,
      targetPoseLabel: params.targetPoseLabel || undefined,
    }),
  });
  const data = (await resp.json().catch(() => ({}))) as PoseCoachApiResponse;
  if (!resp.ok || !data.ok) {
    const err = new Error(data?.error || `摆拍视觉诊断失败 (HTTP ${resp.status})`) as Error & {
      code?: string;
      wallet?: WalletInfo;
    };
    err.code = data?.code;
    err.wallet = data?.wallet;
    throw err;
  }
  return data;
}

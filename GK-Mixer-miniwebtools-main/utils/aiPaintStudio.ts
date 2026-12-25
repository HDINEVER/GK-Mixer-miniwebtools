import { FloatingSwatchNode } from "../types";
import { localizedBrand } from "./paintCatalog";

export type AiStudioMode = "preset" | "refine" | "poster" | "pose";

export type PosterAspectId = "auto" | "3:4" | "4:3" | "2:3" | "4:5" | "1:1";
export type PosterSplitAspect = PosterAspectId;
export type PosterPhotoGradingId = "editorial" | "dramatic" | "clean_daylight";
export type PosterAbstractPaperId = "vintage_cream" | "blueprint_cool" | "bauhaus_dark";

export interface PosterTextSlotDef {
  key: "mainTitle" | "issueTag" | "subtitle";
  label: string;
  defaultText: string;
  placeholder: string;
  promptTarget: string;
}

export type PosterCustomTexts = Partial<Record<PosterTextSlotDef["key"], string>>;

export function getPosterTextSlots(templateId: string): PosterTextSlotDef[] {
  switch (templateId) {
    case "dark_magazine_cover":
      return [
        {
          key: "mainTitle",
          label: "顶部巨型大刊头",
          defaultText: "GKM",
          placeholder: "如：RX-93 / HI-NU / ACE / 机动",
          promptTarget: "顶部巨幅纯白极粗无衬线压头大刊头（精准替换默认 GKM）",
        },
        {
          key: "issueTag",
          label: "右上角期号",
          defaultText: "017",
          placeholder: "如：001 / 093 / 2026",
          promptTarget: "右上角浅灰垂直栏内的期刊期号数字（精准替换默认 017）",
        },
        {
          key: "subtitle",
          label: "封面专题副标题",
          defaultText: "CUSTOM ACE",
          placeholder: "如：HI-NU VER.KA / 海牛精涂特辑",
          promptTarget: "画面中部宽字距副标题与左侧斜体专题主标",
        },
      ];
    case "constructivist_geo":
      return [
        {
          key: "mainTitle",
          label: "右下机型主标题",
          defaultText: "PROJECT-01",
          placeholder: "如：HI-NU GUNDAM / RX-93",
          promptTarget: "海报右下角现代几何版画主标题与机体代号",
        },
        {
          key: "issueTag",
          label: "角落编号",
          defaultText: "00-01",
          placeholder: "如：00-93 / NO.01",
          promptTarget: "海报右下角极简几何编号数字",
        },
        {
          key: "subtitle",
          label: "左上标注短语",
          defaultText: "SYSTEM-DESIGN",
          placeholder: "如：CUSTOM BUILD / 构成主义特装",
          promptTarget: "海报左上角极简工程标注短语",
        },
      ];
    case "enamel_pin_card":
      return [
        {
          key: "mainTitle",
          label: "黑色涂鸦大字",
          defaultText: "MECHA",
          placeholder: "如：HI-NU / AERIAL / FREEDOM",
          promptTarget: "白色纸卡中下方张力十足的黑色手写涂鸦滴墨大字机体代号",
        },
        {
          key: "issueTag",
          label: "红色斜切标签",
          defaultText: "CUSTOM",
          placeholder: "如：UNIT-01 / LIMITED / ACE",
          promptTarget: "纸卡左上方醒目红色斜切装饰标签块内的白色斜体文字",
        },
        {
          key: "subtitle",
          label: "左下撞色标语",
          defaultText: "MECHA ART",
          placeholder: "如：GK MIXER / STUDIO PIN",
          promptTarget: "纸卡左下角粗体蓝红撞色无衬线标语",
        },
      ];
    case "sky_hobby_special":
      return [
        {
          key: "mainTitle",
          label: "左上粗黑主标题",
          defaultText: "CUSTOM UNIT",
          placeholder: "如：ENHANCED HI-NU / RX-93 VER.KA",
          promptTarget: "左上角晴空区域的大型粗黑几何无衬线机型主标题",
        },
        {
          key: "issueTag",
          label: "超大号期数",
          defaultText: "012",
          placeholder: "如：001 / 093 / 2026",
          promptTarget: "左上角晴空区域的超大号半透明粗体期数编号（精准替换默认 012）",
        },
        {
          key: "subtitle",
          label: "刊眉 / 规格副标",
          defaultText: "MECHA HOBBY SPECIAL",
          placeholder: "如：1/100 MASTER GRADE CUSTOM",
          promptTarget: "左上角最上方刊眉与主标题下方的规格副标题",
        },
      ];
    case "swiss_grain_archive":
      return [
        {
          key: "mainTitle",
          label: "顶部机体大标题",
          defaultText: "PROTOTYPE UNIT",
          placeholder: "如：HI-NU GUNDAM / SAZABI",
          promptTarget: "海报顶部瑞士网格中的白色粗体机体大标题",
        },
        {
          key: "issueTag",
          label: "左上型号代码",
          defaultText: "RX-00",
          placeholder: "如：RX-93-v2 / MSN-04",
          promptTarget: "海报左上角超粗无衬线型号代码",
        },
        {
          key: "subtitle",
          label: "规格横幅副标",
          defaultText: "FULL ARMOR SPECIFICATION",
          placeholder: "如：PSYCHO-FRAME CUSTOM",
          promptTarget: "主标题下方左右对齐的白色无衬线规格副标题",
        },
      ];
    case "monochrome_chiaroscuro":
      return [
        {
          key: "mainTitle",
          label: "右侧核心编号",
          defaultText: "08",
          placeholder: "如：93 / 01 / ν",
          promptTarget: "画面右侧深炭黑负空间内的浅灰白色核心编号大字",
        },
        {
          key: "subtitle",
          label: "旁侧极简代号",
          defaultText: "CUSTOM UNIT",
          placeholder: "如：海牛特装型 / HI-NU CUSTOM",
          promptTarget: "编号旁侧极度克制的浅灰白色中/英文机型或作品名称",
        },
      ];
    case "serenity_echo_editorial":
      return [
        {
          key: "mainTitle",
          label: "顶部衬线残影大字",
          defaultText: "SERENITY",
          placeholder: "如：SERENITY / ETERNITY / HI-NU / SOLACE",
          promptTarget: "背景顶部满宽的纯白高瘦现代衬线主标题与其下方 4 层纵向重复的极细白色镂空描边残影大字",
        },
        {
          key: "issueTag",
          label: "右侧日期 / 编号",
          defaultText: "260412",
          placeholder: "如：240213 / NO.093 / 2026",
          promptTarget: "画面中右侧边缘的小号纯白无衬线日期编号",
        },
        {
          key: "subtitle",
          label: "底部居中宣言短句",
          defaultText: "FINDING TRANQUILITY AND INNER HARMONY IN STEEL AND LIGHT",
          placeholder: "如：静谧钢铁与微光 / CALMNESS AMIDST CHAOS",
          promptTarget: "画面底部居中 2~3 行紧凑全大写纯白无衬线诗意宣言短句",
        },
      ];
    case "illust_splatter_cel":
    case "illust_chromatic_flare":
    case "illust_dark_ova_cel":
    case "illust_mecha_concept":
    case "illust_ink_crosshatch":
    case "illust_clean_line_white":
      return [
        {
          key: "mainTitle",
          label: "插画主标题（选填）",
          defaultText: "",
          placeholder: "留空保持纯插画无字；或输入机型代号如 RX-93",
          promptTarget: "画面角落或留白区极克制的艺术画集标题文字",
        },
        {
          key: "subtitle",
          label: "角标署名 / 编号（选填）",
          defaultText: "",
          placeholder: "留空无字；或输入如 CUSTOM ART / NO.01",
          promptTarget: "画面右下角微小克制的画册角标编号或署名",
        },
      ];
    default:
      return [
        {
          key: "mainTitle",
          label: "海报主标题",
          defaultText: "MECHA SPEC",
          placeholder: "如：HI-NU GUNDAM / 海牛改色",
          promptTarget: "海报最醒目的主标题文字",
        },
        {
          key: "issueTag",
          label: "编号 / 期数",
          defaultText: "NO.01",
          placeholder: "如：001 / 093",
          promptTarget: "海报角落或刊头的编号/期数文字",
        },
        {
          key: "subtitle",
          label: "副标题 / 标注",
          defaultText: "CUSTOM EDITION",
          placeholder: "如：1/100 精涂收藏版",
          promptTarget: "海报副标题与版面标注文字",
        },
      ];
  }
}

export interface PosterStyleTemplate {
  id: string;
  name: string;
  badge: string;
  desc: string;
  prompt: string;
  negativePrompt?: string;
  defaultAspect?: PosterAspectId;
  defaultPaper?: PosterAbstractPaperId;
  supportsPaper?: boolean;
  /** preserve = 尽量保留原图全身比例与构图；reframe = 允许按海报特征重塑镜头（如 Q 版挂卡 / 晴空低角仰拍 / 胸像特写） */
  compositionMode?: "preserve" | "reframe";
  /** 原创无 IP 测试素体安全预览缩略图路径（如 /ai-style-thumbs/poster_constructivist_geo.webp） */
  thumbImage?: string;
  /** 供全图像大模型直传识别的压缩 JPEG 无 IP 风格参考图路径（如 /ai-style-thumbs/poster_illust_*_ref.jpg） */
  styleRefImage?: string;
  isCustom?: boolean;
  enabled?: boolean;
}

export const POSTER_ASPECT_OPTIONS: Array<{
  id: PosterAspectId;
  label: string;
  desc: string;
}> = [
  { id: "auto", label: "跟随原图比例", desc: "默认推荐 · 零拉伸不裁切" },
  { id: "3:4", label: "3:4 竖版画报", desc: "经典展品立幅海报" },
  { id: "4:3", label: "4:3 横版画册", desc: "横向机体 / 宽构图展页" },
  { id: "2:3", label: "2:3 海报立幅", desc: "适合手机壁纸与印刷" },
  { id: "4:5", label: "4:5 社媒封面", desc: "小红书 / IG 紧凑比例" },
  { id: "1:1", label: "1:1 方形展卡", desc: "均衡居中收藏卡片" },
];

export const DEFAULT_POSTER_TEMPLATES: PosterStyleTemplate[] = [
  {
    id: "constructivist_geo",
    name: "构成主义几何画报",
    badge: "几何版画",
    desc: "复古艺术纸基与斜切几何色带，美术馆限量丝网版画构图",
    defaultAspect: "auto",
    defaultPaper: "vintage_cream",
    supportsPaper: true,
    compositionMode: "preserve",
    thumbImage: "/ai-style-thumbs/poster_constructivist_geo.webp",
    enabled: true,
    prompt:
      "将图1的完整模型主体整体演绎为一幅统一的现代构成主义（Constructivist / Bauhaus）几何平面艺术海报：严格保留图1模型的完整轮廓、机械比例、姿态朝向与核心配色，把整台机体与背景融入同一套精密几何块面、斜切色带、圆弧与充裕负空间留白的现代艺术版画构图中；不要做成粗糙低幼的 Low-Poly 或简单线条描边，呈现出美术馆限量丝网版画与独立设计画册的高级印刷质感",
    negativePrompt:
      "上下拼接，左右分屏，双图对比，拼贴分割线，随意拉伸压扁机体比例，改变机体型号或姿势，低幼卡通感，长段乱码文字，水印边框",
  },
  {
    id: "enamel_pin_card",
    name: "潮玩搪瓷徽章背卡",
    badge: "潮玩挂卡",
    desc: "Q版烤漆金属徽章 + 顶部机甲半身彩绘 + 异形挂孔纸卡棚拍",
    defaultAspect: "1:1",
    supportsPaper: false,
    compositionMode: "reframe",
    thumbImage: "/ai-style-thumbs/poster_enamel_pin_card.webp",
    enabled: true,
    prompt:
      "将图1的模型主体创意演绎为一幅高质感「潮玩机甲金属烤漆徽章与潮流背卡」平拍棚拍作品：在纯净柔和的浅灰白影棚背景正中，摆放一张切角异形哑光白色厚纸质收藏挂卡（左上角带圆角长条吊挂孔，卡片边缘在桌面投下真实柔和自然投影）。卡片整体呈现三层视觉编排：① 卡片顶部约 1/4 区域铺满锐利赛璐璐风格的图1机甲半身斜角特写彩绘，严格还原图1模型的头部天线、装甲造型与核心配色；② 卡片正中央固定一枚立体的「二头身 Q 版（SD Chibi）硬质珐琅金属烤漆徽章」，将图1完整机甲（含主武器与核心涂装配色）转化为粗黑电镀金属包边、高亮泽填色烤漆质感的 Q 版金属胸针，表面带细微金属反光并在白纸背卡上投下清晰真实的立体悬浮阴影；③ 白色纸卡留白区铺陈酷炫的工业潮玩平面设计：微弱浅灰电路板几何底纹、醒目的红色斜切装饰标签块、张力十足的黑色手写涂鸦滴墨英文机体代号（如 MECHA / UNIT 风格，严禁照抄外部商标）、蓝红撞色无衬线标语「MECHA ART」、极细微机械参数算式、三角警示符、点阵圆孔、垂直条形码与右下角亮黄斜纹警示条，呈现出独立潮玩品牌限量实拍周边质感",
    negativePrompt:
      "上下拼接，左右分屏，双图对比，严禁出现 REDIC、BANDAI、GUNDAM 等第三方版权商标字样，避免廉价塑料贴纸感、Q版走形失真、模糊糊成一团的乱码文字或杂乱背景",
  },
  {
    id: "sky_hobby_special",
    name: "晴空巨构机甲特刊",
    badge: "晴空仰拍",
    desc: "低机位仰视 18 米实机巨物感，晴空流云与瑞士大号刊号排版",
    defaultAspect: "2:3",
    supportsPaper: false,
    compositionMode: "reframe",
    thumbImage: "/ai-style-thumbs/poster_sky_hobby_special.webp",
    enabled: true,
    prompt:
      "将图1的模型主体演绎为一幅「晴空低机位巨构机甲特刊」摄影海报：严格忠实保留图1模型的完整机械设计、头部造型、外甲刻线、水贴细节与核心涂装配色，将拍摄机位下沉为极具仰视压迫感的广角低角度仰拍（Low-Angle Heroic Shot），使模型主体从画面右下方拔地而起、巍峨耸立，呈现仿佛 18 米真实巨型机甲矗立户外的宏伟尺度感；背景为清澈通透的晴朗日光蔚蓝天空与蓬松柔和的逆光白云，自然太阳高光在装甲棱边勾勒出通透的大气空气透视与真实金属/消光漆面反光；画面左上角充裕的晴空负空间中，叠印呼应机体主色的半透明瑞士几何无衬线杂志排版——上方小号刊眉、超大粗体期数编号（如 012）、紧凑粗黑全大写英文型号与规格副标题、几行整齐的极细机械技术说明文字，以及下方一排利落的 45° 倾斜平行条纹装饰带，文字自然穿插于机甲肩甲与天线后方形成真实空间纵深",
    negativePrompt:
      "上下拼接，左右分屏，严禁出现 GUNDAM HOBBY LIFE、BANDAI、NAOKI 等第三方刊物与作者商标，避免廉价抠图贴纸边缘、违和合成感、畸形拉伸比例或杂乱乱码文字",
  },
  {
    id: "dark_magazine_cover",
    name: "暗棚硬核模型志封面",
    badge: "硬核月刊",
    desc: "深灰暗棚硬朗轮廓光 + 穿插压头大刊头 + 日系模型特刊版式",
    defaultAspect: "3:4",
    supportsPaper: false,
    compositionMode: "preserve",
    thumbImage: "/ai-style-thumbs/poster_dark_magazine_cover.webp",
    enabled: true,
    prompt:
      "将图1的模型主体打造为一幅顶级日系硬核模型收藏志（Dark Studio Mecha Magazine Cover）完整封面大片：100% 保持图1模型的精确机械比例、站姿轮廓、装甲分色、精细刻线与核心配色不变，置于深邃高级的哑光暗炭灰影棚背景中，施加锐利克制的棚拍硬朗主光与边缘轮廓光，淋漓尽致地凸显每块装甲的折面明暗、细微涂装质感与高精度金属内构细节；画面编排极具出版物级空间层级感：① 顶部铺满巨幅纯白极粗无衬线英文大刊头（如「GKM」或「MHL」三字母巨型标题），机甲头部与天线自然穿插遮挡在大刊头前方形成立体破框景深；右上角配浅灰垂直条状期刊期号栏（如「017」与细微目录标签）；② 画面左侧机身旁排布一行动感倾斜粗体专题主标与贯穿画面中部的极细字重宽字距英文大副标题（如「MY CUSTOM ACE」风格，与机甲胸腹自然叠加）；③ 左下角暗部留白整齐排布克制的白字杂志特辑目录条与小号灰色分栏小字，整体宛如书店精装实体高端模型特刊封面",
    negativePrompt:
      "上下拼接，左右分屏，严禁照抄 GHL、ガンダムホビーライフ、MAX渡边、GBWC 等真实第三方刊物商标与人名，避免廉价塑料反光、过度饱和霓虹灯、杂乱遮脸文字或比例变形",
  },
  {
    id: "swiss_grain_archive",
    name: "冷调颗粒机设档案",
    badge: "颗粒机设",
    desc: "胸像特写发光眼/内构 + 胶片噪点冷灰蓝底 + 瑞士矢量线稿档案",
    defaultAspect: "2:3",
    supportsPaper: false,
    compositionMode: "reframe",
    thumbImage: "/ai-style-thumbs/poster_swiss_grain_archive.webp",
    enabled: true,
    prompt:
      "将图1的模型主体演绎为一幅现代瑞士平面主义「冷调胶片颗粒机设档案海报」（Swiss Brutalist Mecha Graphic Poster）：严格忠实保留图1模型的头部面罩、V字天线、肩胸装甲几何结构与核心主色系，重构为极具视觉冲击力的对称微仰「头部与胸甲大特写近景」构图，背景为高级低饱和冷雾灰蓝色（Periwinkle Slate Blue）哑光海报底面；大幅强化实体模型摄影的暗部体积阴影，令双目监视器与胸口核心装甲缝隙散发出炽热通透的自发光辉（呼应原机监视器/内构发光色），并在整幅画面施加细腻均匀的复古胶片噪点与 Risograph 油墨印刷颗粒质感；版面精准覆盖纯粹洁白的瑞士网格信息图表：顶部极细横线与左右角标元数据、醒目极粗无衬线英文型号与机体大标题、四角精致的「+」十字套准准星、左右两侧小号工整的武装与装备参数清单、机身左中部的地球经纬线方向图标，以及叠印在深色胸甲右侧的精细白色纯矢量线稿（包含该机体的迷你全身正面/侧面三视图线稿、武装轮廓图与底部圆角细框内的轨道星图），底部以三栏极细英文档案简介与细横线收尾，宛如独立平面设计大师限量丝网印刷海报",
    negativePrompt:
      "上下拼接，左右分屏，严禁出现 Owen Roe、Anaheim Electronics、Vist Foundation、Unicorn Gundam 等特定第三方设计师署名与非本机IP文字，避免廉价数码光滑磨皮感、五颜六色杂乱发光或乱码错字",
  },
  {
    id: "monochrome_chiaroscuro",
    name: "双色极简明暗版画",
    badge: "双色版画",
    desc: "极致纯黑负空间 + 暖灰白硬边高光剪影，美术馆级双色丝网版画",
    defaultAspect: "3:4",
    supportsPaper: false,
    compositionMode: "preserve",
    thumbImage: "/ai-style-thumbs/poster_monochrome_chiaroscuro.webp",
    enabled: true,
    prompt:
      "将图1的模型主体高度提炼为一幅极简主义「双色高反差明暗丝网版画海报」（Two-Tone High-Contrast Chiaroscuro Silkscreen Poster）：整幅画面严格限定仅使用两种哑光平面油墨色——深邃纯正的哑光炭黑底色（#1D1E20）与温润干净的浅象牙灰白（#ECECE6），完全剔除所有中间灰阶、渐变过渡与彩色；100% 依据图1模型的真实机械轮廓、装甲块面、武器枪械与姿态朝向，施以极具戏剧张力的强侧逆光硬边明暗切割，使模型的受光装甲棱面、监视器高光、肩部刻线与手持武装转化为刀刻般锐利精准的灰白几何块面与纤细黑线细节，而背光侧的躯干与背景则彻底融隐于大面积深炭黑负空间之中，形成惊艳的虚实留白想象力；在画面中右侧大块沉静黑色负空间内，仅以极度克制的浅灰白色无衬线字体排布一行精炼雅致的机型编号与中/英文代号（如「UNIT 08 // CUSTOM」风格，不喧宾夺主），呈现顶级独立艺术展馆限量双色丝网版画的高级冷峻美学",
    negativePrompt:
      "严禁出现彩色、中间灰阶渐变、写实照片阴影、模糊素描笔触、上下左右分屏，严禁照抄「第08MS小队」或「機動戦士ガンダム」等原作品固定IP标题，避免细节糊成白块或丢失机械硬朗折面",
  },
  {
    id: "serenity_echo_editorial",
    name: "衬线残影噪点画报",
    badge: "衬线残影",
    desc: "浅雾蓝白边破框胸像 + 高瘦衬线镂空叠影 + 重颗粒发光核心",
    defaultAspect: "4:5",
    supportsPaper: false,
    compositionMode: "reframe",
    thumbImage: "/ai-style-thumbs/poster_serenity_echo_editorial.webp",
    enabled: true,
    prompt:
      "将图1的模型主体演绎为一幅极具先锋独立平面美学的「浅雾蓝白边破框 · 衬线残影重噪点艺术画报」（Editorial Serif Echo & Heavy Film Grain Mecha Poster）：严格忠实保留图1模型的头部面罩、V字天线、肩胸装甲刻线、微缩警示水贴与核心配色特征，重构为极具压迫感与雕塑感的微仰「头部与胸甲近景大特写」；① 构图与破框景深：画面外缘包裹一圈利落克制的窄纯白印刷白边，内部为低饱和哑光浅雾冰蓝色（#B8CCE4）底面，而机甲宽阔的头部天线尖端与两侧肩甲大胆冲破白边延伸至画幅最边缘，形成极强的前景破框立体层次；② 标志性衬线残影背景排版：在浅雾蓝背景顶部满宽排布一行高瘦优雅、笔画粗细对比强烈的纯白现代艺术衬线英文大标题（如「SERENITY」风格），并在其正下方纵向连续叠印 3～4 行完全相同的极细白色镂空描边轮廓残影字，机甲头雕与天线稳稳立于文字前方形成前后遮挡纵深；③ 重胶片噪点与发光核心反差：对整幅画面（包括冷雾白灰哑光装甲、背景与发光区）统一覆盖细腻密集的复古高感光胶片颗粒与 Risograph 细砂印刷噪点质感，令装甲呈低饱和微冷淡紫灰白柔光阴影；同时让双目监视器透出清冽通透的翠绿/青色微光，并让胸口内构装甲缝隙、下巴或能量槽散发出极具情绪张力的炽热霓虹洋红/猩红（或呼应原机核心发光色）自发光辉，带有微弱网点星斑与漫射溢光映照在邻近装甲内壁上；④ 克制细节与底部诗歌脚注：在眼部与面颊斜上方叠印一枚极其纤细的微倾半透明白色线框小方框取景器；胸口发光区下方居中点缀一枚极简白色几何星徽小图腾，底部居中排布 2～3 行紧凑的全大写纯白小号几何无衬线诗意短句，并在中左（DAILY POSTER）、中右（六位日期码）、左下与右下四角对称点缀极小号白色元数据标注，呈现独立海报设计师每日限定艺术印刷品的高级空灵质感",
    negativePrompt:
      "上下拼接，左右分屏，严禁出现 GNENDRAAW 等第三方个人署名或 BANDAI、GUNDAM 商标字样，避免光滑无颗粒的廉价 3D 塑料渲染感、过度花哨的多彩霓虹光污染、遮挡眼睛的杂乱大字或机械结构变形",
  },
  {
    id: "illust_splatter_cel",
    name: "逆光喷溅硬派赛璐璐",
    badge: "喷溅赛璐璐",
    desc: "硬切纯白爆光 + 紫红/暖金逆光染边 + 喷溅光尘与同心圆光环",
    defaultAspect: "3:4",
    supportsPaper: false,
    compositionMode: "reframe",
    thumbImage: "/ai-style-thumbs/poster_illust_splatter_cel.webp",
    styleRefImage: "/ai-style-thumbs/poster_illust_splatter_cel_ref.jpg",
    enabled: true,
    prompt:
      "将图1的模型主体重绘为一幅极具视觉冲击力的「日系硬派图形赛璐璐 · 强逆光喷溅粒子海报插画」（Hard-Edge Graphic Anime Cel & Overexposed Splatter-Dust Key-Art）：【绝对锁定原机】100% 严格忠实保留图1模型的原始涂装配色方案、头部面罩/眼部造型、天线形状、肩胸装甲结构、自带盾牌与武器背包轮廓，绝对禁止篡改原机外甲底漆颜色，严禁凭空增添原机不存在的巨型羽翼背包、发光裂纹、多余天线或更换其他机体零件；【动作构图与硬派画风】重构为极具压迫感的低角度大仰拍上半身突进英雄特写，在画面右下角前景以图1自身重度景深虚化的巨型手部/前臂压境制造强烈空间纵深，采用锋利粗黑墨线勾边、厚重实心纯黑凹槽暗影块与受光面强曝光纯白（#FFFFFF）硬边高光切面的日系硬派图形赛璐璐画风（杜绝柔和灰蒙 3D 感）；【标志性逆光与粒子特效】背景为刺眼纯净的纯白天空（#FFFFFF），头顶背景隐约套印极淡的半透明粉紫/洋红同心圆冲击波光环，机身背后飘散高明度过曝消融的左暖金/右珊瑚粉光雾气浪；环境逆光仅在原机装甲与盾牌暗部边缘打出鲜明的紫洋红与暖琥珀轮廓染边（绝不覆盖原机主漆色）；在装甲暗影面、盾面与前景空气中密集铺撒大小不一的不规则白色/淡紫/金橙色笔刷喷溅式细碎光尘与火星点阵，头肩排气口爆发风格化手绘赛璐璐白蓝爆焰烟簇，并叠加斜向高速动态模糊的暗色长条碎屑（纯画无字、无水印）",
    negativePrompt:
      "上下拼接，左右分屏，擅自修改图1原机涂装底色，凭空添加原机没有的巨型羽翼背包、发光精神骨架裂纹、独角兽/报丧女妖部件或 V 字天线，柔和 3D CG 塑料感，多余文字水印边框",
  },
  {
    id: "illust_chromatic_flare",
    name: "色散耀斑剧场版插画",
    badge: "色散耀斑",
    desc: "大倾角疾冲构图 + 翠青气焰流光 + 双冰蓝喷口焰束与 RGB 色散",
    defaultAspect: "3:4",
    supportsPaper: false,
    compositionMode: "reframe",
    thumbImage: "/ai-style-thumbs/poster_illust_chromatic_flare.webp",
    styleRefImage: "/ai-style-thumbs/poster_illust_chromatic_flare_ref.jpg",
    enabled: true,
    prompt:
      "将图1的模型主体重绘为一幅顶级「日系剧场版色散耀斑动感机甲厚涂插画」（Theatrical Japanese Mecha Action Painting with Chromatic Aberration & Lens Flares）：【绝对锁定原机】100% 严格忠实保留图1模型的原始涂装主配色、头部造型、眼部/护目镜特征、装甲分块、武器与机械轮廓，绝对禁止将原机改涂为红色或其他非原机配色，严禁照搬参考图的其他机体结构；【倾角动作与厚涂画风】重构为极具速度感的极端大倾角（Dutch Angle）斜向突进特写构图——左侧前景以图1自身巨大肩甲强势压入镜头，躯干与头部斜向疾冲，右上方远景配合强烈透视压缩的握拳/武装蓄力，采用充满笔触张力的日系剧场版金属赛璐璐厚涂与锐利深墨刻线；【标志性光效与光学色散】画面右上与左下角为强曝光纯白（#FFFFFF）爆裂径向强光，周身缠绕灵动流动的半透明翠青/薄荷绿高能气焰流光丝带；眼部/监视器划出一道极细凌厉的横向激光镜头耀斑（Lens Flare），胸肩姿态微调喷口猛烈喷射双道炽白→冰蓝锥形高能微推焰束，下腹侧方迸发耀眼暖金能量闪光；全图高反差亮边与前景高速掠过的大块重度动态模糊暗色碎屑边缘均带有鲜明的光学 RGB 三原色色散彩虹边（Chromatic Aberration），呈现院线级动作大片海报张力（纯画无字、无水印）",
    negativePrompt:
      "上下拼接，左右分屏，擅自把图1原机改漆成红色或其他颜色，凭空增添沙扎比独眼/动力管/其他高达装甲部件，静态站尸，写实塑料棚拍照，3D CG 僵硬渲染，多余文字水印边框",
  },
  {
    id: "illust_dark_ova_cel",
    name: "黑底 OVA 精描赛璐璐",
    badge: "黑底赛璐璐",
    desc: "纯黑极净背景 + 极细黑线 OVA 精描平涂 + 喷笔金属高光胸像",
    defaultAspect: "3:4",
    supportsPaper: false,
    compositionMode: "reframe",
    thumbImage: "/ai-style-thumbs/poster_illust_dark_ova_cel.webp",
    styleRefImage: "/ai-style-thumbs/poster_illust_dark_ova_cel_ref.jpg",
    enabled: true,
    prompt:
      "将图1的模型主体重绘为一幅高规格「日系黑底 OVA 剧场版精描赛璐璐机甲胸像插画」（Dark-Ground Japanese OVA Anime Cel Bust）：严格忠实保留图1模型的头部面罩、天线、领口、胸甲与肩甲几何结构及核心配色方案，重构为充满张力的微侧 3/4 胸像大特写（头部、双肩与上胸饱满占据画幅约 85%）；背景为绝对纯净深邃的实色纯黑（#000000），零粒子、零杂物、零背景干扰；全图采用高预算日系 OVA 动画精修作画技法——极细均匀锐利的黑色墨线轮廓与精密刻线勾勒，装甲主体呈干净利落的哑光动画赛璐璐平涂明暗色块，金属饰件、领口或散热格栅施以柔和丝滑的喷笔渐变金属高光带与锐利线性反光，双目/监视器透出高饱和自发光并带克制柔和辉光晕染，宛如顶级蓝光限定版精装动画设定封面（纯画无字、无水印）",
    negativePrompt:
      "上下拼接，左右分屏，写实模型照片，3D 塑料反光，脏污旧化噪点，杂乱背景元素，照搬参考图机体结构或多余头饰，文字水印边框",
  },
  {
    id: "illust_mecha_concept",
    name: "机设马克笔设定原画",
    badge: "机设原画",
    desc: "浅灰暗角棚底 + 手绘黑墨精线 + 工业马克笔平涂全身设定立绘",
    defaultAspect: "3:4",
    supportsPaper: false,
    compositionMode: "preserve",
    thumbImage: "/ai-style-thumbs/poster_illust_mecha_concept.webp",
    styleRefImage: "/ai-style-thumbs/poster_illust_mecha_concept_ref.jpg",
    enabled: true,
    prompt:
      "将图1的完整模型主体重绘为一幅顶级日系机甲设计师画册风格的「手绘黑墨精线 · 工业马克笔全身设定原画」（Master Mecha Designer Concept Sheet & Copic Marker Art）：100% 严格忠实保留图1模型的全身机械比例、头身轮廓、外甲分块、手持武装与核心配色方案，呈经典微微俯视的 3/4 帅气立绘站姿完整居中，四周留出克制平衡的呼吸空间；背景为干净高级的浅冷灰中心柔光渐变暗角纸底（无地面杂物）；全图以自信利落的手绘黑色针管笔/蘸水笔精准勾勒外轮廓与高密度机械刻线、转轴关节与微小红色/深灰警示标识，上色采用克制高级的酒精马克笔（Copic Marker）与水粉平涂质感，硬边明暗块面清晰利落、色彩略带温润纸面低饱和高级灰调，彻底去除 3D CG 塑料光泽感，呈现大师级官方机设设定集原画质感（纯画无字、无水印）",
    negativePrompt:
      "上下拼接，左右分屏，写实塑料棚拍反光，3D CG 渲染，强霓虹眩光，畸形裁切头脚，照搬参考图的其他机体零件或浮游炮，乱码文字水印",
  },
  {
    id: "illust_ink_crosshatch",
    name: "彩墨钢笔排线素描",
    badge: "钢笔排线",
    desc: "纯白画纸 + 密集斜向黑钢笔交叉排线重墨阴影 + 局部彩铅点染",
    defaultAspect: "3:4",
    supportsPaper: false,
    compositionMode: "reframe",
    thumbImage: "/ai-style-thumbs/poster_illust_ink_crosshatch.webp",
    styleRefImage: "/ai-style-thumbs/poster_illust_ink_crosshatch_ref.jpg",
    enabled: true,
    prompt:
      "将图1的模型主体重绘为一幅张力十足的「纯白画纸 · 密集黑钢笔排线与局部彩墨点染手绘插画」（Colored Fineliner & Crosshatch Ink Mecha Sketch）：严格忠实保留图1模型的头部面罩、天线、肩胸装甲结构、武装与核心涂装色系，重构为极具力量感的半身/腰以上 3/4 动感特写构图，主体边缘与底部自然以手绘排线笔触渐隐融入纯白画纸（#FFFFFF）；技法上呈现标志性的密集斜向黑色针管笔/圆珠笔交叉排线（Directional Crosshatching）来雕刻所有装甲阴影过渡，在深凹缝隙与内构关节大胆压入浓郁实心黑墨暗块，与大片干净留白的受光亮面形成强烈黑白视觉反差；同时仅在核心分色外甲与发光部件上施以鲜明利落的彩色排线笔触（呼应图1原有主色如钴蓝、绯红、暖金与翠绿监视器微光），保留手绘纸面笔锋与极微缩手写机械标线，宛如机甲画师亲笔原稿（纯画无字、无水印）",
    negativePrompt:
      "上下拼接，左右分屏，写实摄影照片，光滑 3D CG 渲染，油画厚涂，杂乱彩色背景，照搬参考图机体结构或 V 字天线，水印标题边框",
  },
  {
    id: "illust_clean_line_white",
    name: "白底精线清透设定画",
    badge: "白底精线",
    desc: "纯白极净留白 + 建筑制图级极细精线 + 极浅冷灰两阶平涂胸像",
    defaultAspect: "3:4",
    supportsPaper: false,
    compositionMode: "reframe",
    thumbImage: "/ai-style-thumbs/poster_illust_clean_line_white.webp",
    styleRefImage: "/ai-style-thumbs/poster_illust_clean_line_white_ref.jpg",
    enabled: true,
    prompt:
      "将图1的模型主体重绘为一幅极具高级极简美学的「纯白底建筑级极细精线 · 高明度清透设定插画」（High-Key Pure-White Architectural Clean-Line Mecha Cel Art）：严格忠实保留图1模型的头部造型、天线、肩胸装甲刻线与核心配色逻辑，重构为沉静克制的 3/4 头部与上胸近景胸像特写，上方与背景保留大片绝对洁净的纯白负空间（#FFFFFF）；全图以建筑制图针管笔般极其纤细、均匀锐利的深灰黑色精线精确描绘每一道装甲接缝、C 面折角、圆孔铆钉与散热格栅；色彩上追求极致的清透高明度质感——主外甲保持明澈干净的浅白/原机清透主色，仅以极浅柔和的冷灰两阶平涂环境阴影勾勒立体层次，搭配克制低饱和暖灰褐机械内构与细微精致的红色微缩警示条，仅在双目监视器处点亮一抹清冽通透的微光，零重黑阴影、零杂乱噪点、零油腻渐变，宛如顶级日系极简工业美学画集扉页（纯画无字、无水印）",
    negativePrompt:
      "上下拼接，左右分屏，暗黑重阴影，写实照片塑料反光，浓重颗粒噪点，油腻渐变光效，照搬参考图独角兽独角或 V 字天线，乱码文字水印边框",
  },
];

export const POSTER_GRADING_OPTIONS: Array<{
  id: PosterPhotoGradingId;
  name: string;
  promptFragment: string;
}> = [
  {
    id: "editorial",
    name: "画册胶片调色（默认）",
    promptFragment:
      "施加克制而高级的独立摄影画册级色彩分级（Color Grading），自然过渡中间调与材质锐度",
  },
  {
    id: "dramatic",
    name: "深邃棚拍高对比",
    promptFragment:
      "增强暗部棚拍压暗氛围与冷暖边缘高光轮廓光，凸显机械装甲立体体积感",
  },
  {
    id: "clean_daylight",
    name: "清爽中性写实",
    promptFragment:
      "保持纯净通透的白平衡与低饱和克制质感，还原真实模型桌面近摄摄影观感",
  },
];

export const POSTER_PAPER_OPTIONS: Array<{
  id: PosterAbstractPaperId;
  name: string;
  swatchHex: string;
  promptFragment: string;
}> = [
  {
    id: "vintage_cream",
    name: "复古米白纸基（推荐）",
    swatchHex: "#EFE6D5",
    promptFragment:
      "整幅海报采用温润做旧感米白/暖灰艺术版画纸基（带细腻微颗粒纸纹），搭配高饱和主色块与深炭黑印刷体细节",
  },
  {
    id: "blueprint_cool",
    name: "冷调蓝图纸基",
    swatchHex: "#E8EFF8",
    promptFragment:
      "整幅海报采用工程蓝图浅冷灰纸底与细密建筑制图坐标标尺线，色面与原机甲配色形成理性工业美感",
  },
  {
    id: "bauhaus_dark",
    name: "暗夜构成主义黑底",
    swatchHex: "#151923",
    promptFragment:
      "整幅海报采用深炭黑艺术印刷纸底配合高对比几何色面、亮白工程引导线与丝网印刷质感颗粒，视觉冲击力强",
  },
];
export type AiChannelMode = "official" | "byok";
export type AiRenderQuality = "1K" | "2K";
export type ByokProviderId = "quickrouter" | "ark" | "gemini" | "openai" | "custom";

export interface ByokConfig {
  provider: ByokProviderId;
  apiKey: string;
  baseUrl: string;
  model: string;
}

export interface WalletInfo {
  passkey: string;
  credits: number;
  totalPurchased: number;
  totalUsed: number;
  trialGranted?: boolean;
  shareRewardClaimed?: boolean;
  shareRewardAt?: number;
  isAdmin?: boolean;
  unlimited?: boolean;
}

export type OfficialProviderId = "quickrouter" | "ark";

export type OfficialModelKey =
  | "gemini-3.1-flash-image"
  | "gemini-3.1-flash-image-preview"
  | "gemini-nano-banana-3"
  | "gemini-nano-banana-2.1"
  | "gemini-3-pro-image"
  | "gpt-image-2.6-sunburst"
  | "gpt-image-2.6-flare"
  | "grok-imagine-image"
  | "qwen-image-3.0-pro"
  | "seedream-5.5"
  | "seedream-5.0-pro";

export interface OfficialModelPricing {
  cost1k: number;
  cost2k: number;
  supportsTransparent: boolean;
  provider?: OfficialProviderId;
}

export type OfficialPricingMatrix = Record<OfficialModelKey, OfficialModelPricing>;

export interface OfficialModelCatalogItem {
  key: OfficialModelKey;
  provider: OfficialProviderId;
  label: string;
  shortLabel: string;
  desc: string;
  badge?: string;
  cost1k: number;
  cost2k: number;
  supportsTransparent: boolean;
}

export const OFFICIAL_MODEL_CATALOG: OfficialModelCatalogItem[] = [
  {
    key: "gemini-3.1-flash-image",
    provider: "quickrouter",
    label: "Gemini 3.1 Flash",
    shortLabel: "Gemini 3.1",
    desc: "极速均衡首选 · 多图质感迁移稳定",
    badge: "主力推荐",
    cost1k: 5,
    cost2k: 7,
    supportsTransparent: false,
  },
  {
    key: "gemini-3.1-flash-image-preview",
    provider: "quickrouter",
    label: "Gemini 3.1 Flash Preview",
    shortLabel: "G3.1 Preview",
    desc: "预览高速通道 · 适合多轮试色迭代",
    cost1k: 5,
    cost2k: 7,
    supportsTransparent: false,
  },
  {
    key: "gemini-nano-banana-3",
    provider: "quickrouter",
    label: "Nano Banana 3",
    shortLabel: "Banana 3",
    desc: "原生透明 RGBA 拆层 · 3D 法线深度打光 · 支持 2.5D 视差卡片",
    badge: "透明 · 3D",
    cost1k: 7,
    cost2k: 10,
    supportsTransparent: true,
  },
  {
    key: "gemini-nano-banana-2.1",
    provider: "quickrouter",
    label: "Nano Banana 2.1",
    shortLabel: "Banana 2.1",
    desc: "Nano Banana 2 升级版 · 多轮角色与细节一致性强",
    badge: "新上线",
    cost1k: 5,
    cost2k: 7,
    supportsTransparent: false,
  },
  {
    key: "gemini-3-pro-image",
    provider: "quickrouter",
    label: "Gemini 3 Pro Image",
    shortLabel: "Gemini 3 Pro",
    desc: "旗舰精细重绘 · 复杂刻线与光影层次强",
    badge: "旗舰精细",
    cost1k: 10,
    cost2k: 15,
    supportsTransparent: false,
  },
  {
    key: "gpt-image-2.6-sunburst",
    provider: "quickrouter",
    label: "GPT Image 2.6 Sunburst",
    shortLabel: "GPT 2.6 Sunburst",
    desc: "顶配重涂与指令遵循 · 支持透明免抠 PNG",
    badge: "透明 PNG",
    cost1k: 8,
    cost2k: 14,
    supportsTransparent: true,
  },
  {
    key: "gpt-image-2.6-flare",
    provider: "quickrouter",
    label: "GPT Image 2.6 Flare",
    shortLabel: "GPT 2.6 Flare",
    desc: "轻量高性价比 · 支持透明免抠 PNG",
    badge: "透明 PNG",
    cost1k: 5,
    cost2k: 8,
    supportsTransparent: true,
  },
  {
    key: "grok-imagine-image",
    provider: "quickrouter",
    label: "Grok Imagine",
    shortLabel: "Grok Imagine",
    desc: "高性价比快出 · 创意涂装与战损氛围感强",
    cost1k: 3,
    cost2k: 4,
    supportsTransparent: false,
  },
  {
    key: "qwen-image-3.0-pro",
    provider: "quickrouter",
    label: "Qwen Image 3.0 Pro",
    shortLabel: "Qwen 3.0 Pro",
    desc: "通义千问 3.0 专业版 · 中文复杂指令与质感精细",
    badge: "新上线",
    cost1k: 5,
    cost2k: 9,
    supportsTransparent: false,
  },
  {
    key: "seedream-5.5",
    provider: "ark",
    label: "Seedream 5.5",
    shortLabel: "豆包 5.5",
    desc: "豆包暂留备用 · 支持透明免抠 PNG",
    badge: "豆包暂留",
    cost1k: 4,
    cost2k: 6,
    supportsTransparent: true,
  },
  {
    key: "seedream-5.0-pro",
    provider: "ark",
    label: "Seedream 5.0 Pro",
    shortLabel: "豆包 5.0 Pro",
    desc: "豆包暂留备用 · 经典重涂大模型",
    badge: "豆包暂留",
    cost1k: 8,
    cost2k: 12,
    supportsTransparent: false,
  },
];

export const DEFAULT_OFFICIAL_PRICING_MATRIX: OfficialPricingMatrix = OFFICIAL_MODEL_CATALOG.reduce(
  (acc, item) => {
    acc[item.key] = {
      cost1k: item.cost1k,
      cost2k: item.cost2k,
      supportsTransparent: item.supportsTransparent,
      provider: item.provider,
    };
    return acc;
  },
  {} as OfficialPricingMatrix
);

export interface AfdianRuntimeConfig {
  apiReady: boolean;
  homeUrl: string;
  planUrls: Record<string, string>;
  planIds: Record<string, string>;
  oauthEnabled: boolean;
}

export interface WalletStatusResponse {
  ok: boolean;
  officialReady: boolean;
  officialProviders?: {
    quickrouter: boolean;
    ark: boolean;
  };
  defaultOfficialModel?: OfficialModelKey;
  kvReady: boolean;
  r2Ready?: boolean;
  availableStyleRefs?: string[];
  costPerRender: number;
  costPerRender1k?: number;
  costPerRender2k?: number;
  poseCoachCost?: number;
  poseCoachModel?: string;
  shareRewardCredits?: number;
  afdianConfig?: AfdianRuntimeConfig;
  pricingMatrix?: Partial<OfficialPricingMatrix>;
  wallet: WalletInfo;
  addedPoints?: number;
  alreadyOnCurrentPasskey?: boolean;
  recoveredFromOrder?: boolean;
  recovered?: boolean;
  boundPasskey?: string;
  orderNo?: string;
  redeemSource?: string;
  error?: string;
}

export interface AiPresetSubStyle {
  id: string;
  name: string;
  badge: string;
  sampleImageUrl: string;
  defaultFinish?: SurfaceFinishId;
  defaultCrafts?: DetailCraftId[];
  defaultBg?: StudioBgId;
  defaultLighting?: LightingPosId;
  prompt: string;
  negativePrompt?: string;
  enabled?: boolean;
}

export interface AiPresetStyle {
  id: string;
  name: string;
  badge: string;
  modeType?: "standard" | "primer";
  sampleImageUrl: string;
  defaultFinish: SurfaceFinishId;
  defaultCrafts: DetailCraftId[];
  defaultBg: StudioBgId;
  defaultLighting: LightingPosId;
  prompt: string;
  negativePrompt?: string;
  subStyleSelection?: "single" | "multiple";
  subStyleTitle?: string;
  subStyles?: AiPresetSubStyle[];
  enabled?: boolean;
}

export interface PromptBlock {
  id: string;
  label: string;
  text: string;
  kind: "core" | "process" | "ref" | "palette" | "rule" | "extra";
  section?: "positive" | "ref" | "negative";
  isOverride?: boolean;
  requiresStyleRef?: boolean;
}

export type SurfaceFinishId = "matte" | "semi_gloss" | "gloss" | "metallic_pearl";
export type DetailCraftId = "panel_lining" | "decals" | "metallic_frame" | "led_glow";
export type StudioBgId = "white_studio" | "dark_studio" | "cutting_mat" | "hangar_bay" | "transparent";
export type LightingPosId = "soft_dual" | "top_key" | "rim_dramatic";
export type PrimerToneId =
  | "light_grey"
  | "mid_grey"
  | "dark_grey"
  | "black_primer"
  | "oxide_red"
  | "pink_primer";

export type RefineFinishStyle = "matte_studio" | "anime_cel_refine" | "metallic_gloss_refine";
export type RefineUnpaintedPolicy = "keep_clean" | "harmonize_complete";

export const SURFACE_FINISH_OPTIONS: {
  id: SurfaceFinishId;
  name: string;
  promptFragment: string;
  negativeFragment: string;
}[] = [
  {
    id: "matte",
    name: "纯哑光 / 消光",
    promptFragment: "纯哑光消光保护漆面，无反光无油光，漫反射细腻均匀",
    negativeFragment: "强镜面反光，亮面油光，塑料油亮",
  },
  {
    id: "semi_gloss",
    name: "半消光 / 缎面",
    promptFragment: "半消光缎面硝基漆面，边缘克制丝绸微光",
    negativeFragment: "刺眼强镜面反光，粗糙干粉感",
  },
  {
    id: "gloss",
    name: "镜面亮光 / 光油",
    promptFragment: "真实模型高光泽光油清漆实拍效果，漆面平滑通透并带柔和摄影棚柔光箱自然反光，保留实体板件倒角厚感",
    negativeFragment: "死板纯哑光，粗糙磨砂颗粒",
  },
  {
    id: "metallic_pearl",
    name: "金属珠光漆面",
    promptFragment: "实体微粒金属漆与珍珠云母偏光喷涂实拍质感，曲面弧度呈现克制真实的细微金属闪烁与均匀漆膜颗粒",
    negativeFragment: "廉价塑料光泽，粗糙颗粒",
  },
];

export const DETAIL_CRAFT_OPTIONS: {
  id: DetailCraftId;
  name: string;
  promptFragment: string;
}[] = [
  {
    id: "panel_lining",
    name: "精密渗线",
    promptFragment: "全身机械刻线与缝隙深灰黑色精密渗线勾勒，锐利干净",
  },
  {
    id: "decals",
    name: "警示水贴",
    promptFragment: "装甲平面点缀适量微缩机甲警示水贴与机体编号",
  },
  {
    id: "metallic_frame",
    name: "金属骨架分色",
    promptFragment: "外露关节骨架、液压杆与喷口采用枪铁、钛金金属分色",
  },
  {
    id: "led_glow",
    name: "监视器发光",
    promptFragment: "头部主监视器与感应器呈克制真实的微弱反光或实体LED灯珠微光（无夸张激光刺眼眩光或全屏泛光）",
  },
];

export const STUDIO_BG_OPTIONS: {
  id: StudioBgId;
  name: string;
  swatchHex: string;
  promptFragment: string;
}[] = [
  {
    id: "white_studio",
    name: "纯白 / 浅灰无影棚",
    swatchHex: "#E5E7EB",
    promptFragment: "纯净浅灰白实体模型微距无影棚实拍背景，无杂物，自然柔和漫反射",
  },
  {
    id: "dark_studio",
    name: "纯黑 / 深灰暗棚",
    swatchHex: "#1E293B",
    promptFragment: "深灰至纯黑实体模型微距暗棚实拍背景，自然单反景深与柔和受光过渡",
  },
  {
    id: "cutting_mat",
    name: "模型切割垫桌面",
    swatchHex: "#1F3A3D",
    promptFragment: "深绿灰刻度切割垫桌面微距实拍，带自然桌面景深",
  },
  {
    id: "hangar_bay",
    name: "格纳库整备台",
    swatchHex: "#334155",
    promptFragment: "微缩写实机甲格纳库整备架背景，轻微背景虚化",
  },
  {
    id: "transparent",
    name: "透明免抠 PNG",
    swatchHex: "transparent",
    promptFragment: "纯透明免抠背景，无地台无阴影，边缘锐利完整，透明通道PNG输出",
  },
];

export const LIGHTING_POS_OPTIONS: {
  id: LightingPosId;
  name: string;
  promptFragment: string;
}[] = [
  {
    id: "soft_dual",
    name: "双侧均匀柔光",
    promptFragment: "柔和棚拍双侧均匀柔光，色彩还原精准，暗部清晰",
  },
  {
    id: "top_key",
    name: "顶部神光主光",
    promptFragment: "顶部高角度主光配轻底部补光，突出头部胸肩立体体块",
  },
  {
    id: "rim_dramatic",
    name: "侧逆轮廓光",
    promptFragment: "单侧棚拍柔光主光配合适度轮廓补光，在真实暗棚中自然勾勒实体模型轮廓并保留暗部漆面细节（无刺眼过曝边线）",
  },
];

export const PRIMER_TONE_OPTIONS: {
  id: PrimerToneId;
  name: string;
  badge: string;
  swatchHex: string;
  promptFragment: string;
}[] = [
  {
    id: "light_grey",
    name: "浅灰水补土",
    badge: "#1200",
    swatchHex: "#C7CDD4",
    promptFragment: "#1200超细浅灰水补土，明亮纯净浅冷灰色全哑光灰模质感，凸显锐利刻线折角",
  },
  {
    id: "mid_grey",
    name: "标准中灰",
    badge: "#1000",
    swatchHex: "#8E96A0",
    promptFragment: "#1000标准中性灰水补土，均衡沉稳中灰色全哑光原型灰模质感，阴影起伏对比清晰",
  },
  {
    id: "dark_grey",
    name: "深灰机械补土",
    badge: "#1500",
    swatchHex: "#545C66",
    promptFragment: "#1500深炭灰机械水补土，厚重冷峻深炭灰色全哑光底漆质感，强化体积感与棱线",
  },
  {
    id: "black_primer",
    name: "黑水补土",
    badge: "Evo黑",
    swatchHex: "#23272D",
    promptFragment: "深黑哑光水补土底漆，暗部深邃凝实，受光棱角呈丝绒般微弱素胚高光",
  },
  {
    id: "oxide_red",
    name: "红蜡 / 铁红补土",
    badge: "红蜡原型",
    swatchHex: "#8F3B34",
    promptFragment: "原型雕塑红蜡氧化铁红水补土，温暖厚实砖红色全哑光底漆质感，凸显曲面雕塑层次",
  },
  {
    id: "pink_primer",
    name: "粉红水补土",
    badge: "红黄打底",
    swatchHex: "#D88C9A",
    promptFragment: "高发色淡粉红水补土，柔和细腻淡粉色全哑光均匀底漆，无塑料透光感",
  },
];

export const AI_PRESET_STYLES: AiPresetStyle[] = [
  {
    id: "clean_rg",
    name: "纯色平喷",
    badge: "4项参考",
    sampleImageUrl: "/ai-style-refs/clean_rg.jpg",
    subStyleSelection: "single",
    subStyleTitle: "01-B 平喷细分风格（单选 · 切换不同出图参考样板）",
    defaultFinish: "matte",
    defaultCrafts: ["panel_lining", "decals"],
    defaultBg: "white_studio",
    defaultLighting: "soft_dual",
    prompt: "纯色平喷直喷工艺，饱和忠实还原目标漆面分色，消除素组塑料水口与半透明感，漆面均匀平整",
    negativePrompt: "预置黑边阴影，重度阴影晕染，战损掉漆，脏污油渍，卡通粗黑描边，水彩，油画笔刷",
    enabled: true,
    subStyles: [
      {
        id: "clean_matte",
        name: "经典消光平喷",
        badge: "展品全消光",
        sampleImageUrl: "/ai-style-refs/clean_matte.jpg",
        defaultFinish: "matte",
        defaultCrafts: ["panel_lining", "decals"],
        defaultBg: "white_studio",
        defaultLighting: "soft_dual",
        prompt: "高饱和纯正消光平喷，零预置阴影，漆面平整细腻无颗粒，深灰精密渗线，锐利白色警示水贴点缀，明快干净",
        enabled: true,
      },
      {
        id: "clean_gk_split",
        name: "GK多阶冷灰分色",
        badge: "精密分色",
        sampleImageUrl: "/ai-style-refs/clean_gk_split.jpg",
        defaultFinish: "matte",
        defaultCrafts: ["panel_lining", "decals", "metallic_frame"],
        defaultBg: "white_studio",
        defaultLighting: "soft_dual",
        prompt: "精密多阶冷灰分色平喷，低饱和莫兰迪冷灰与同色深浅甲片分色，高密度锐利机械刻线渗线，细密警示水贴与金属细节",
        enabled: true,
      },
      {
        id: "clean_satin_dark",
        name: "暗棚缎面半消光",
        badge: "硬朗高反差",
        sampleImageUrl: "/ai-style-refs/clean_satin_dark.jpg",
        defaultFinish: "semi_gloss",
        defaultCrafts: ["panel_lining", "decals", "metallic_frame"],
        defaultBg: "dark_studio",
        defaultLighting: "rim_dramatic",
        prompt: "高反差暗调缎面半消光平喷，漆面克制丝绸柔光，冷白与高纯度主色凸显犀利装甲折面与体块力量感",
        enabled: true,
      },
      {
        id: "clean_rg_white",
        name: "清爽浅色棚拍风",
        badge: "清透平喷",
        sampleImageUrl: "/ai-style-refs/clean_rg_white.jpg",
        defaultFinish: "semi_gloss",
        defaultCrafts: ["panel_lining"],
        defaultBg: "white_studio",
        defaultLighting: "soft_dual",
        prompt: "通透清爽浅色调棚拍平喷，柔光均匀打亮，低对比清新发色，轻渗线干净克制，素雅精涂展品感",
        enabled: true,
      },
    ],
  },
  {
    id: "max_shadow",
    name: "阴影涂装",
    badge: "2项重度",
    sampleImageUrl: "/ai-style-refs/max_shadow.jpg",
    subStyleSelection: "single",
    subStyleTitle: "01-B 阴影重度选择（单选 · 切换柔和/重度 MAX 样板）",
    defaultFinish: "matte",
    defaultCrafts: ["panel_lining", "decals", "metallic_frame"],
    defaultBg: "white_studio",
    defaultLighting: "top_key",
    prompt: "MAX黑底预置阴影喷涂工艺，装甲棱线、转折角与刻线边缘自然立体阴影过渡，装甲板面中心柔和提亮，厚重体积感与高级发色层次",
    negativePrompt: "扁平无立体感平涂，战损泥锈掉漆，卡通粗黑描边，水彩，油画笔刷",
    enabled: true,
    subStyles: [
      {
        id: "shadow_soft_max",
        name: "细腻亮调 MAX",
        badge: "柔和微阴影",
        sampleImageUrl: "/ai-style-refs/shadow_soft_max.jpg",
        defaultFinish: "matte",
        defaultCrafts: ["panel_lining", "decals"],
        defaultBg: "white_studio",
        defaultLighting: "soft_dual",
        prompt: "清透克制亮调微阴影喷涂，浅灰与同色暗调沿装甲边线轻扫柔雾阴影，明快洁净不显脏黑，细腻消光体积感",
        enabled: true,
      },
      {
        id: "shadow_heavy_max",
        name: "重度硬核 MAX",
        badge: "深邃高反差",
        sampleImageUrl: "/ai-style-refs/shadow_heavy_max.jpg",
        defaultFinish: "matte",
        defaultCrafts: ["panel_lining", "decals", "metallic_frame"],
        defaultBg: "dark_studio",
        defaultLighting: "top_key",
        prompt: "经典黑底重度高反差MAX阴影，装甲棱线与凹槽深邃凝实黑灰阴影，板面中心强烈提亮，戏剧化钢铁体块反差",
        enabled: true,
      },
    ],
  },
  {
    id: "anime_cel",
    name: "漫画风二次元涂装",
    badge: "3项画风",
    sampleImageUrl: "/ai-style-refs/anime_cel.jpg",
    subStyleSelection: "single",
    subStyleTitle: "01-B 二次元画风选择（单选 · 切换赛璐璐/漫画样板）",
    defaultFinish: "matte",
    defaultCrafts: ["panel_lining"],
    defaultBg: "white_studio",
    defaultLighting: "soft_dual",
    prompt: "手涂二次元漫画涂装，清晰粗黑色外轮廓勾线与机械刻线描边，硬边缘明暗色块，强烈明暗对比，破次元平面错觉",
    negativePrompt: "柔和渐变，真实金属反光，强镜面反光，水彩，油画笔刷",
    enabled: true,
    subStyles: [
      {
        id: "anime_cel_classic",
        name: "经典赛璐璐",
        badge: "三层色块",
        sampleImageUrl: "/ai-style-refs/anime_cel_classic.jpg",
        defaultFinish: "matte",
        defaultCrafts: ["panel_lining"],
        defaultBg: "white_studio",
        defaultLighting: "soft_dual",
        prompt: "经典二次元赛璐璐平涂风格，清晰粗黑色轮廓勾线，每种颜色用白色高光、基本色、深暗色三层色块划分明暗关系，没有柔和渐变，干净锐利黑色卡通轮廓",
        enabled: true,
      },
      {
        id: "anime_cel_manga",
        name: "高密度硬核漫画",
        badge: "密集勾线",
        sampleImageUrl: "/ai-style-refs/anime_cel_manga.jpg",
        defaultFinish: "matte",
        defaultCrafts: ["panel_lining"],
        defaultBg: "white_studio",
        defaultLighting: "soft_dual",
        prompt: "高密度硬核日系漫画风格，密集黑墨结构描线与斜向排线阴影，大面积纯黑死暗块与锐利刀锋高光条，点缀复古漫画网点颗粒",
        enabled: true,
      },
      {
        id: "anime_cel_paint",
        name: "手绘插画厚涂风",
        badge: "质感笔触",
        sampleImageUrl: "/ai-style-refs/anime_cel_paint.jpg",
        defaultFinish: "matte",
        defaultCrafts: ["panel_lining"],
        defaultBg: "cutting_mat",
        defaultLighting: "soft_dual",
        prompt: "手绘插画厚涂二次元风格，清晰黑色结构描边，色块内部保留微妙手工笔触肌理、冷暖灰层次与手绘高光扫痕",
        negativePrompt: "柔和3D渲染渐变，真实金属镜面反光，强镜面反光，塑料油光",
        enabled: true,
      },
    ],
  },
  {
    id: "heavy_weathering",
    name: "战损旧化涂装",
    badge: "可多选5项",
    sampleImageUrl: "/ai-style-refs/heavy_weathering.jpg",
    subStyleSelection: "multiple",
    subStyleTitle: "01-B 细分旧化工艺（可多选叠加 · 最多附 2 张参考图）",
    defaultFinish: "matte",
    defaultCrafts: ["panel_lining", "decals", "metallic_frame"],
    defaultBg: "dark_studio",
    defaultLighting: "rim_dramatic",
    prompt: "写实军事微缩战损旧化涂装，历经实战洗礼的钢铁重量感与真实岁月磨损痕迹",
    negativePrompt: "崭新无瑕素组塑料感，卡通粗黑描边，脏乱糊成一团看不清结构，水彩，油画笔刷",
    enabled: true,
    subStyles: [
      {
        id: "weathering_chipping",
        name: "海绵/笔涂掉漆",
        badge: "掉漆剥落",
        sampleImageUrl: "/ai-style-refs/weathering_chipping.jpg",
        defaultFinish: "matte",
        defaultCrafts: ["panel_lining", "decals", "metallic_frame"],
        defaultBg: "dark_studio",
        defaultLighting: "rim_dramatic",
        prompt: "高频磨损部位海绵拍涂与极细面相笔点绘掉漆，装甲棱角、裙甲盾牌边沿与关节处暗灰底层与银色露金属划痕，克制自然",
        enabled: true,
      },
      {
        id: "weathering_wash",
        name: "水洗渍洗滤镜",
        badge: "滤镜旧化",
        sampleImageUrl: "/ai-style-refs/weathering_wash.jpg",
        defaultFinish: "matte",
        defaultCrafts: ["panel_lining", "decals"],
        defaultBg: "white_studio",
        defaultLighting: "soft_dual",
        prompt: "高精度珐琅水洗渍洗与色彩滤镜，机械铆钉、装甲凹槽与检修口深棕灰黑油泥渗渍，单向竖向重力油渍拉丝滤镜",
        enabled: true,
      },
      {
        id: "weathering_grimdark",
        name: "暗黑珐琅旧化",
        badge: "Grimdark",
        sampleImageUrl: "/ai-style-refs/weathering_grimdark.jpg",
        defaultFinish: "matte",
        defaultCrafts: ["panel_lining", "metallic_frame", "led_glow"],
        defaultBg: "dark_studio",
        defaultLighting: "rim_dramatic",
        prompt: "重工业暗黑写实珐琅旧化，深沉暗棕黑旧化罩染后凸面局部擦亮还原，深邃暗角积聚陈年油垢与冷峻工业压迫感",
        enabled: true,
      },
      {
        id: "weathering_drybrush",
        name: "干扫边缘质感",
        badge: "棱边金属",
        sampleImageUrl: "/ai-style-refs/weathering_drybrush.jpg",
        defaultFinish: "matte",
        defaultCrafts: ["panel_lining", "metallic_frame"],
        defaultBg: "dark_studio",
        defaultLighting: "top_key",
        prompt: "硬毛平笔高反差边缘干扫金属磨亮，消光装甲凸起棱线、散热格栅、关节骨架与铆钉顶点锋利钢银色金属擦亮高光与粗粝金属颗粒",
        enabled: true,
      },
      {
        id: "weathering_rust_mud",
        name: "粉彩泥锈战损",
        badge: "泥锈烟熏",
        sampleImageUrl: "/ai-style-refs/weathering_rust_mud.jpg",
        defaultFinish: "matte",
        defaultCrafts: ["panel_lining", "decals", "metallic_frame"],
        defaultBg: "dark_studio",
        defaultLighting: "rim_dramatic",
        prompt: "粉彩干粉、铁锈氧化流痕与泥土积垢，铆钉下方红褐色垂直流锈痕，喷口炮口黑色烟熏积碳晕染，小腿足部干燥泥沙粉尘堆叠",
        enabled: true,
      },
    ],
  },
  {
    id: "candy_metallic",
    name: "金属/珍珠/电镀特效涂装",
    badge: "4项子工艺",
    sampleImageUrl: "/ai-style-refs/candy_metallic.jpg",
    subStyleSelection: "single",
    subStyleTitle: "01-B 细分金属工艺（单选 · 独立材质参考槽位）",
    defaultFinish: "gloss",
    defaultCrafts: ["metallic_frame", "led_glow"],
    defaultBg: "dark_studio",
    defaultLighting: "rim_dramatic",
    prompt: "真实实体拼装模型的高端金属与特种电镀喷涂实拍效果，精细漆膜光泽与克制自然的摄影棚金属反射过渡",
    negativePrompt: "廉价素组塑料感，脏污泥锈战损，卡通粗黑描边，水彩，油画笔刷，假3D CG渲染图，过度HDR液态水银特效",
    enabled: true,
    subStyles: [
      {
        id: "metallic_chrome",
        name: "铬合金镜面电镀",
        badge: "镜面电镀",
        sampleImageUrl: "/ai-style-refs/metallic_chrome.jpg",
        defaultFinish: "gloss",
        defaultCrafts: ["metallic_frame", "led_glow"],
        defaultBg: "dark_studio",
        defaultLighting: "rim_dramatic",
        prompt: "亮光黑底打底后薄喷真实电镀银与冷烤漆的实体模型摄影质感，曲面转角呈现实拍级清晰而不刺眼的摄影棚柔光箱倒影与锐利分色边界，内构采用写实钛金与枪铁实色漆对比",
        enabled: true,
      },
      {
        id: "metallic_candy",
        name: "糖果透明叠喷",
        badge: "电镀糖果",
        sampleImageUrl: "/ai-style-refs/metallic_candy.jpg",
        defaultFinish: "gloss",
        defaultCrafts: ["metallic_frame", "led_glow"],
        defaultBg: "dark_studio",
        defaultLighting: "rim_dramatic",
        prompt: "黑底亮银加光油隔离多层透明色糖果喷涂实拍质感，深邃通透的实体多层烤漆色泽，细微均匀底层银粉金属颗粒在柔光下真实泛光",
        enabled: true,
      },
      {
        id: "metallic_pearl",
        name: "珍珠/云母偏光",
        badge: "珍珠云母",
        sampleImageUrl: "/ai-style-refs/metallic_pearl.jpg",
        defaultFinish: "metallic_pearl",
        defaultCrafts: ["panel_lining", "metallic_frame"],
        defaultBg: "dark_studio",
        defaultLighting: "top_key",
        prompt: "细腻珍珠粉与云母片偏光罩染，漆面均匀悬浮柔和细闪，随曲面弧度流露淡雅丝绸偏光过渡，温润陶瓷细闪",
        enabled: true,
      },
      {
        id: "metallic_color",
        name: "常规彩色金属漆",
        badge: "彩色金属",
        sampleImageUrl: "/ai-style-refs/metallic_color.jpg",
        defaultFinish: "metallic_pearl",
        defaultCrafts: ["panel_lining", "metallic_frame"],
        defaultBg: "white_studio",
        defaultLighting: "soft_dual",
        prompt: "工业阳极氧化风彩色金属实色漆，细腻均匀铝粉金属粒子融入漆膜，硬朗沉稳金属颗粒反光",
        enabled: true,
      },
    ],
  },
  {
    id: "gk_detail_scribe",
    name: "GK 增刻改造",
    badge: "2项·仅供参考",
    sampleImageUrl: "/ai-style-refs/gk_detail_scribe.jpg",
    subStyleSelection: "single",
    subStyleTitle: "01-B 增刻参考样板（单选 · 生成刻线仅供手工推刀改造参考）",
    defaultFinish: "matte",
    defaultCrafts: ["panel_lining", "decals", "metallic_frame"],
    defaultBg: "dark_studio",
    defaultLighting: "top_key",
    prompt: "高端树脂 GK 改件精密增刻与分色改造效果，在保持原机轮廓与比例前提下，为大片平滑外甲补充符合机械结构的几何刻线、胶板落差台阶、微型凹槽散热口与多阶同色分色块，搭配极细锐利渗线与克制金属细节件点缀",
    negativePrompt: "涂鸦式凌乱随机线条，破坏原有装甲大轮廓与对称比例，改变机体型号或姿势，脏污战损泥锈，卡通粗黑描边",
    enabled: true,
    subStyles: [
      {
        id: "gk_scribe_micro",
        name: "极精密刻线 & 金属点缀",
        badge: "微距高密刻线",
        sampleImageUrl: "/ai-style-refs/gk_scribe_micro.jpg",
        defaultFinish: "matte",
        defaultCrafts: ["panel_lining", "decals", "metallic_frame"],
        defaultBg: "dark_studio",
        defaultLighting: "soft_dual",
        prompt: "大师级微距 GK 精密加刻线与胶板改造，平滑装甲表面补充 0.15mm/0.2mm 级锐利几何刻线、阶梯式胶板落差与微型凹孔细节，冷白与浅灰多阶同色块分色，局部点缀香槟金与枪铁色金属蚀刻件及喷口内构，极细深灰渗线与小面积高精警示水贴，细腻纯消光漆面",
        enabled: true,
      },
      {
        id: "gk_scribe_full",
        name: "暗棚 GK 展品增刻",
        badge: "整机高密分色",
        sampleImageUrl: "/ai-style-refs/gk_scribe_full.jpg",
        defaultFinish: "matte",
        defaultCrafts: ["panel_lining", "decals", "metallic_frame"],
        defaultBg: "dark_studio",
        defaultLighting: "top_key",
        prompt: "顶级展品级 GK 改件全身增刻改造，大面积平滑外甲按工业机械逻辑切分多阶同色灰白与主色块，增加错落有致的硬朗折线刻线、装甲叠层落差、小型散热格栅与锐利警示水贴，全机紧致消光发色与深邃暗棚顶部主光立体质感",
        enabled: true,
      },
    ],
  },
  {
    id: "primer_grey",
    name: "喷灰",
    badge: "水补土灰模",
    modeType: "primer",
    sampleImageUrl: "/ai-style-refs/primer_grey.jpg",
    defaultFinish: "matte",
    defaultCrafts: [],
    defaultBg: "white_studio",
    defaultLighting: "top_key",
    prompt: "模型原型修件阶段喷灰水补土涂装，全机均匀薄喷超细水补土彻底覆盖原有杂色与塑料半透明感，纯净单色原型素胚，高清凸显装甲C面折角、机械刻线锐利度与雕塑起伏",
    negativePrompt: "彩色分色色块，金属漆，亮面镜面反光，水贴标志，发光件，旧化掉漆，塑料半透明感，卡通描边",
    enabled: true,
  },
];

function resolveSampleUrl(rawSample: string, fallbackId: string): string {
  const s = String(rawSample || `${fallbackId}.jpg`).trim();
  if (s.startsWith("/") || s.startsWith("http")) return s;
  return `/ai-style-refs/${s}`;
}

/**
 * Converts a private R2 `/ai-style-refs/<name>` reference path into its public
 * 256x256 cropped paint-finish macro swatch `/ai-style-thumbs/<name>`.
 */
export function toStyleThumbUrl(sampleImageUrl?: string): string {
  const s = String(sampleImageUrl || "").trim();
  if (!s) return "";
  if (s.startsWith("/ai-style-refs/")) {
    return s.replace(/^\/ai-style-refs\//, "/ai-style-thumbs/");
  }
  return s;
}

export async function fetchPresetStyles(): Promise<AiPresetStyle[]> {
  if (typeof window === "undefined") return AI_PRESET_STYLES;
  try {
    const resp = await fetch("/ai-style-refs/presets.json", { cache: "no-cache" });
    if (!resp.ok) return AI_PRESET_STYLES;
    const raw = await resp.json();
    if (!Array.isArray(raw)) return AI_PRESET_STYLES;
    const valid: AiPresetStyle[] = raw
      .filter((item: any) => item && item.enabled !== false && item.id && item.name && item.prompt)
      .map((item: any) => {
        const subStyles: AiPresetSubStyle[] | undefined = Array.isArray(item.subStyles)
          ? item.subStyles
              .filter((sub: any) => sub && sub.enabled !== false && sub.id && sub.name && sub.prompt)
              .map((sub: any) => ({
                id: String(sub.id),
                name: String(sub.name),
                badge: String(sub.badge || ""),
                sampleImageUrl: resolveSampleUrl(sub.sampleImage, sub.id),
                defaultFinish: SURFACE_FINISH_OPTIONS.some((f) => f.id === sub.defaultFinish)
                  ? (sub.defaultFinish as SurfaceFinishId)
                  : undefined,
                defaultCrafts: Array.isArray(sub.defaultCrafts)
                  ? sub.defaultCrafts.filter((c: any) =>
                      DETAIL_CRAFT_OPTIONS.some((opt) => opt.id === c)
                    )
                  : undefined,
                defaultBg: STUDIO_BG_OPTIONS.some((b) => b.id === sub.defaultBg)
                  ? (sub.defaultBg as StudioBgId)
                  : undefined,
                defaultLighting: LIGHTING_POS_OPTIONS.some((l) => l.id === sub.defaultLighting)
                  ? (sub.defaultLighting as LightingPosId)
                  : undefined,
                prompt: String(sub.prompt),
                negativePrompt:
                  typeof sub.negativePrompt === "string" && sub.negativePrompt.trim()
                    ? sub.negativePrompt.trim()
                    : undefined,
                enabled: sub.enabled !== false,
              }))
          : undefined;

        return {
          id: String(item.id),
          name: String(item.name),
          badge: String(item.badge || ""),
          modeType: item.modeType === "primer" ? ("primer" as const) : undefined,
          sampleImageUrl: resolveSampleUrl(item.sampleImage, item.id),
          defaultFinish: (SURFACE_FINISH_OPTIONS.some((f) => f.id === item.defaultFinish)
            ? item.defaultFinish
            : "semi_gloss") as SurfaceFinishId,
          defaultCrafts: Array.isArray(item.defaultCrafts)
            ? item.defaultCrafts.filter((c: any) =>
                DETAIL_CRAFT_OPTIONS.some((opt) => opt.id === c)
              )
            : ["panel_lining"],
          defaultBg: (STUDIO_BG_OPTIONS.some((b) => b.id === item.defaultBg)
            ? item.defaultBg
            : "white_studio") as StudioBgId,
          defaultLighting: (LIGHTING_POS_OPTIONS.some((l) => l.id === item.defaultLighting)
            ? item.defaultLighting
            : "soft_dual") as LightingPosId,
          prompt: String(item.prompt),
          negativePrompt:
            typeof item.negativePrompt === "string" && item.negativePrompt.trim()
              ? item.negativePrompt.trim()
              : undefined,
          subStyleSelection:
            subStyles && subStyles.length > 0
              ? item.subStyleSelection === "multiple"
                ? "multiple"
                : "single"
              : undefined,
          subStyleTitle:
            typeof item.subStyleTitle === "string" && item.subStyleTitle.trim()
              ? item.subStyleTitle.trim()
              : undefined,
          subStyles: subStyles && subStyles.length > 0 ? subStyles : undefined,
          enabled: item.enabled !== false,
        };
      });
    return valid.length > 0 ? valid : AI_PRESET_STYLES;
  } catch {
    return AI_PRESET_STYLES;
  }
}

export function resolveEffectivePresetDefaults(
  preset: AiPresetStyle,
  subStyle?: AiPresetSubStyle | null
): {
  finish: SurfaceFinishId;
  crafts: DetailCraftId[];
  bg: StudioBgId;
  lighting: LightingPosId;
} {
  return {
    finish: subStyle?.defaultFinish || preset.defaultFinish,
    crafts: subStyle?.defaultCrafts ? [...subStyle.defaultCrafts] : [...preset.defaultCrafts],
    bg: subStyle?.defaultBg || preset.defaultBg,
    lighting: subStyle?.defaultLighting || preset.defaultLighting,
  };
}

export const NO_SWATCH_UI_RULE =
  "【绝对禁止规则】画面中只能出现纯粹的模型实物与摄影棚环境，严禁在生成结果中保留或生成任何悬浮色卡方块、色号标签、编号圆点、引线框、价格文字、水印或UI界面元素。";

export const REFINE_FINISH_OPTIONS: {
  id: RefineFinishStyle;
  name: string;
  desc: string;
  promptFragment: string;
  negativeFragment: string;
}[] = [
  {
    id: "matte_studio",
    name: "真实消光喷涂质感（推荐）",
    desc: "清除涂色边缘溢出与数字平涂假感，转化为真实喷笔雾化消光漆面与清晰刻线",
    promptFragment:
      "真实微缩模型硝基漆半消光/消光喷涂质感，自然微距棚拍漫反射与清晰机械刻线黑色渗线，消除电子填色平面感",
    negativeFragment: "电子涂抹感，边缘溢色，强镜面塑料油光",
  },
  {
    id: "anime_cel_refine",
    name: "二次元漫画勾线精修",
    desc: "严格沿用你的模拟分色方案，修复溢色并重绘为硬边三层色块+粗黑勾线漫画涂装",
    promptFragment:
      "严格沿用已上色部位配色方案，大师级二次元赛璐璐漫画涂装，干净锐利粗黑轮廓勾线与刻线描边，白色高光、基本色、深暗色三层硬边色块，纯哑光消光质感",
    negativeFragment: "柔和渐变，真实金属反光，强镜面反光，塑料油光，水彩，油画笔刷",
  },
  {
    id: "metallic_gloss_refine",
    name: "金属/糖果亮光精修",
    desc: "严格沿用你的模拟分色方案，修复溢色并升级为高反光金属/糖果镜面烤漆质感",
    promptFragment:
      "严格沿用已上色部位配色方案，外甲升级为真实模型高光泽金属/糖果喷涂实体摄影质感，内构精密枪铁金属实色分色，摄影棚柔光箱自然反光与锐利机械刻线",
    negativeFragment: "粗糙粉感纯哑光，边缘溢色，脏污磨损，假CG渲染图",
  },
];

export const BYOK_PROVIDER_PRESETS: {
  id: ByokProviderId;
  name: string;
  badge: string;
  defaultBaseUrl: string;
  defaultModel: string;
  modelSuggestions: string[];
  keyApplyUrl: string;
  placeholderKey: string;
}[] = [
  {
    id: "quickrouter",
    name: "QuickRouter.AI 聚合图像网关",
    badge: "多模型推荐",
    defaultBaseUrl: "https://api.quickrouter.ai",
    defaultModel: "gemini-3.1-flash-image",
    modelSuggestions: [
      "gemini-3.1-flash-image",
      "gemini-3.1-flash-image-preview",
      "gemini-nano-banana-3",
      "gemini-nano-banana-2.1",
      "gemini-3-pro-image",
      "gpt-image-2.6-sunburst",
      "gpt-image-2.6-flare",
      "grok-imagine-image",
      "qwen-image-3.0-pro",
    ],
    keyApplyUrl: "https://api.quickrouter.ai/",
    placeholderKey: "粘贴 QuickRouter.AI 的 sk-... API Key",
  },
  {
    id: "ark",
    name: "火山引擎 · 豆包 Seedream",
    badge: "暂留备用",
    defaultBaseUrl: "https://ark.cn-beijing.volces.com/api/v3",
    defaultModel: "doubao-seedream-5-5-261028",
    modelSuggestions: [
      "doubao-seedream-5-5-261028",
      "doubao-seedream-5-0-pro-260628",
      "doubao-seedream-5-0-flash-260915",
      "doubao-seedream-5-0-lite-260128",
      "doubao-seedream-4-5-251128",
    ],
    keyApplyUrl: "https://console.volcengine.com/ark/region:ark+cn-beijing/apiKey",
    placeholderKey: "粘贴火山方舟 API Key（如 ark-...）",
  },
  {
    id: "gemini",
    name: "Google Gemini 图像模型",
    badge: "海外极速",
    defaultBaseUrl: "https://generativelanguage.googleapis.com/v1beta",
    defaultModel: "gemini-3.1-flash-image",
    modelSuggestions: [
      "gemini-3.1-flash-image",
      "gemini-nano-banana-3",
      "gemini-nano-banana-2.1",
      "gemini-3-pro-image",
      "gemini-2.5-flash-image",
    ],
    keyApplyUrl: "https://aistudio.google.com/apikey",
    placeholderKey: "粘贴 AIzaSy 开头的 Gemini API Key",
  },
  {
    id: "openai",
    name: "OpenAI GPT-Image",
    badge: "高阶多图精修",
    defaultBaseUrl: "https://api.openai.com/v1",
    defaultModel: "gpt-image-2.6-sunburst",
    modelSuggestions: [
      "gpt-image-2.6-sunburst",
      "gpt-image-2.6-flare",
      "gpt-image-2",
      "gpt-image-1.5",
    ],
    keyApplyUrl: "https://platform.openai.com/api-keys",
    placeholderKey: "粘贴 sk-... 开头的 OpenAI API Key",
  },
  {
    id: "custom",
    name: "OpenAI 兼容接口 (Grok / 中转站)",
    badge: "自定义 BaseURL",
    defaultBaseUrl: "https://api.x.ai/v1",
    defaultModel: "grok-imagine-image",
    modelSuggestions: [
      "grok-imagine-image-2.0",
      "grok-imagine-image",
      "qwen-image-3.0-pro",
      "gpt-image-2.6-sunburst",
      "doubao-seedream-5-5-261028",
      "doubao-seedream-5-0-pro-260628",
    ],
    keyApplyUrl: "",
    placeholderKey: "粘贴对应平台的 Bearer API Key",
  },
];

// ==========================================
// Prompt Builder with Project Paint Swatches
// ==========================================
const IP_SENSITIVE_TERMS_RE =
  /(?:高达|敢达|万代|战锤|圣衣|夏亚|阿姆罗|独角兽|扎古|吉翁|联邦|新安洲|自由|强袭|能天使|风灵|元祖|沙扎比|牛高达|Gundam|Gunpla|Bandai|Warhammer|Zeon|EFSF|MS\s*)/gi;

const PAINT_BRAND_SENSITIVE_RE =
  /(?:郡士|盖亚|田宫|匠域|星影|优速达|晨光|万代|Tamiya|Mr\.?Hobby|Mr\.?Color|Gaia|Jumpwind|Finisher)/gi;

export function buildProjectPaletteClause(nodes: FloatingSwatchNode[]): string {
  if (!nodes || nodes.length === 0) return "";
  const seen = new Set<string>();
  const items: string[] = [];
  for (const n of nodes) {
    const hex = (n.hex || "").toUpperCase();
    if (!hex || seen.has(hex)) continue;
    seen.add(hex);
    const brandZh = n.paintBrand ? localizedBrand(n.paintBrand, "zh") : "";
    const cleanBrand = brandZh.replace(PAINT_BRAND_SENSITIVE_RE, "").trim();
    const cleanName = String(n.paintName || "")
      .replace(IP_SENSITIVE_TERMS_RE, "")
      .replace(/\s{2,}/g, " ")
      .trim();
    const label = [cleanBrand, cleanName].filter(Boolean).join(" ").trim();
    items.push(label ? `${label}(${hex})` : `指定色(${hex})`);
    if (items.length >= 6) break;
  }
  if (items.length === 0) return "";
  return `目标涂装配色融合：${items.join("、")}`;
}

export const BASE_NEGATIVE_TERMS =
  "模糊，噪点，轮廓模糊，变形，残缺，多余部件，旋转机位，背面视角，更换拍摄角度，改变画面宽高比，重新构图，3D CG渲染图，Blender效果图，虚幻引擎游戏截图，过度HDR高光溢光，虚假水银液态涂抹感，科幻霓虹眩光，水印文字，悬浮色卡方块，色号标签，UI边框";

const GLOSS_CONFLICT_NEGATIVE_TOKENS = new Set([
  "真实金属反光",
  "强镜面反光",
  "亮面光泽",
  "亮面油光",
  "真实金属镜面反光",
  "亮面镜面反光",
  "塑料油光",
  "刺眼强镜面反光",
]);

function buildMergedNegativeText(parts: string[], allowGlossOrMetallic: boolean): string {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of parts) {
    if (!part) continue;
    for (const raw of part.split(/[，,、；;。\n]+/)) {
      const tok = raw.trim();
      if (!tok || seen.has(tok)) continue;
      if (allowGlossOrMetallic && GLOSS_CONFLICT_NEGATIVE_TOKENS.has(tok)) continue;
      seen.add(tok);
      out.push(tok);
    }
  }
  return out.join("，");
}

export function assembleStructuredPrompt(blocks: PromptBlock[]): string {
  const active = blocks.filter((b) => b && typeof b.text === "string" && b.text.trim());
  const hasSections = active.some(
    (b) => b.section === "positive" || b.section === "ref" || b.section === "negative"
  );
  if (!hasSections) {
    return active.map((b) => b.text.trim()).join(" ");
  }

  const stripEndPunct = (s: string) => s.trim().replace(/[。；，、,\s]+$/g, "");
  const refParts: string[] = [];
  const posParts: string[] = [];
  const ruleParts: string[] = [];

  for (const b of active) {
    const clean = stripEndPunct(b.text);
    if (!clean) continue;
    if (b.section === "ref") {
      refParts.push(clean);
    } else if (b.section === "negative") {
      ruleParts.push(clean);
    } else {
      const shortTag = b.label
        ? b.label
            .replace(/^\d{2}(?:-[A-Z])?\s*/, "")
            .replace(/\s*[（(].*?[)）]/g, "")
            .trim()
        : "";
      posParts.push(shortTag && !clean.startsWith("【") ? `[${shortTag}] ${clean}` : clean);
    }
  }

  // Structured LEGO Block formatting improves multimodal attention separation vs flat text
  const lines: string[] = [];
  if (refParts.length > 0) {
    lines.push(`【01 主体结构与构图锁定 / Subject & Spatial Lock】\n${refParts.join("；")}。`);
  }
  if (posParts.length > 0) {
    lines.push(`【02 涂装工艺与视觉表现 / Paint & Finish Recipe】\n${posParts.join("；")}。`);
  }
  if (ruleParts.length > 0) {
    lines.push(`【03 严格避坑与禁止约束 / Strict Negative Guardrails】\n${ruleParts.join("；")}。`);
  }
  return lines.join("\n\n");
}

export function buildProcessClause(opts: {
  finishId: SurfaceFinishId;
  crafts: DetailCraftId[];
  bgId: StudioBgId;
  lightingId: LightingPosId;
}): string {
  const finish = SURFACE_FINISH_OPTIONS.find((f) => f.id === opts.finishId);
  const bg = STUDIO_BG_OPTIONS.find((b) => b.id === opts.bgId);
  const lighting = LIGHTING_POS_OPTIONS.find((l) => l.id === opts.lightingId);
  const craftClauses = opts.crafts
    .map((id) => DETAIL_CRAFT_OPTIONS.find((c) => c.id === id)?.promptFragment)
    .filter(Boolean);
  return [
    finish?.promptFragment,
    ...craftClauses,
    bg?.promptFragment,
    lighting?.promptFragment,
  ]
    .filter(Boolean)
    .join("，");
}

export function buildPresetPromptBlocks(opts: {
  presetId: string;
  subStyleId?: string | null;
  subStyleIds?: string[];
  presetsList?: AiPresetStyle[];
  finishId: SurfaceFinishId;
  crafts: DetailCraftId[];
  bgId: StudioBgId;
  lightingId: LightingPosId;
  primerToneId?: PrimerToneId;
  hasStyleRefImage: boolean;
  styleRefLabels?: string[];
  isCustomStyleRef?: boolean;
  nodes: FloatingSwatchNode[];
  injectPalette: boolean;
  extraUserPrompt?: string;
}): { blocks: PromptBlock[]; prompt: string; overriddenLabels: string[] } {
  const list = opts.presetsList && opts.presetsList.length > 0 ? opts.presetsList : AI_PRESET_STYLES;
  const preset = list.find((p) => p.id === opts.presetId) || list[0];
  const isPrimerMode = preset.modeType === "primer" || preset.id === "primer_grey";
  const isScribeMode = preset.id === "gk_detail_scribe";

  let activeSubStyles: AiPresetSubStyle[] = [];
  if (!isPrimerMode && preset.subStyles && preset.subStyles.length > 0) {
    if (Array.isArray(opts.subStyleIds) && opts.subStyleIds.length > 0) {
      if (preset.subStyleSelection === "multiple") {
        activeSubStyles = preset.subStyles.filter((s) => opts.subStyleIds!.includes(s.id));
      } else {
        const picked = preset.subStyles.find((s) => s.id === opts.subStyleIds![0]);
        if (picked) activeSubStyles = [picked];
      }
    } else if (opts.subStyleId) {
      const picked = preset.subStyles.find((s) => s.id === opts.subStyleId);
      if (picked) activeSubStyles = [picked];
    }
    if (activeSubStyles.length === 0) {
      activeSubStyles = [preset.subStyles[0]];
    }
  }

  const defaults = resolveEffectivePresetDefaults(preset, activeSubStyles[0] || null);

  const finish = SURFACE_FINISH_OPTIONS.find((f) => f.id === opts.finishId);
  const bg = STUDIO_BG_OPTIONS.find((b) => b.id === opts.bgId);
  const lighting = LIGHTING_POS_OPTIONS.find((l) => l.id === opts.lightingId);
  const primerTone =
    PRIMER_TONE_OPTIONS.find((t) => t.id === (opts.primerToneId || "mid_grey")) ||
    PRIMER_TONE_OPTIONS[1];

  const isFinishOverride = !isPrimerMode && opts.finishId !== defaults.finish;
  const isPrimerToneOverride = isPrimerMode && primerTone.id !== "mid_grey";
  const isBgOverride = opts.bgId !== defaults.bg;
  const isLightingOverride = opts.lightingId !== defaults.lighting;

  const overriddenLabels: string[] = [];
  if (isPrimerToneOverride) overriddenLabels.push(`补土颜色(${primerTone.name})`);
  if (isFinishOverride && finish) overriddenLabels.push(`漆面质感(${finish.name})`);
  if (isBgOverride && bg) overriddenLabels.push(`摄影背景(${bg.name})`);
  if (isLightingOverride && lighting) overriddenLabels.push(`打光位置(${lighting.name})`);

  const blocks: PromptBlock[] = [];

  // 1. Lead with clear, concise structure-lock & reference-role instruction (prevents style image from hijacking model shape/colors)
  const paletteClause =
    !isPrimerMode && opts.injectPalette ? buildProjectPaletteClause(opts.nodes) : "";
  const colorLockClause = isPrimerMode
    ? "将图1模型整体均匀喷涂为指定水补土单色底漆"
    : paletteClause
    ? opts.nodes.length <= 2
      ? "保持图1原有的浅白/主副分色布局与区块边界不变（严禁整机染成单一色调），并将对应区域精准校色为指定项目油漆色卡"
      : "仅按指定项目配色重新分色，保留清晰装甲块面分色边界"
    : "严格保持图1原有的全部配色区块分布与白色/浅灰装甲分色不变（白色部分保持洁白或亮银白，主色保持原分区，严禁将整台模型染成单一蓝色或其他单色）";

  if (opts.hasStyleRefImage) {
    const labels = (opts.styleRefLabels || []).filter(Boolean);
    const lockPrefix =
      "严格把图1作为不可移动的像素对齐底图进行原位重绘（100%保持图1的画面宽高比、1.00x镜头缩放倍率、主体在画面中的精确X/Y像素坐标、四边裁切边界、机位视角、机体朝向、动作姿势与所有机械零件轮廓；画幅边缘被截断的部件维持原位截断，严禁拉远镜头zoom out、推近放大、居中平移、补全边缘外景或改变构图）";
    const refText = isPrimerMode
      ? `${lockPrefix}；将图1模型整体均匀喷涂为指定水补土单色底漆，仅参考图2「${labels[0] || "喷灰原型"}」的水补土哑光颗粒质感，绝不照搬图2的画幅方向、镜头远近、造型或背景`
      : isScribeMode
      ? `${lockPrefix}，${colorLockClause}；允许在图1原本平滑的大块装甲表面按对称机械逻辑补充精细刻线、胶板落差与微型凹槽分色细节（供手工刻线改造参考）；仅提取图2${labels[0] ? `（${labels[0]}）` : ""}的刻线排布密度、多阶分色节奏与漆面质感，彻底忽略图2的画幅比例、镜头远近、留白边距或机体造型`
      : labels.length > 1
      ? `${lockPrefix}，${colorLockClause}；仅提取图2（${labels[0]}）与图3（${labels[1]}）的表面涂装笔触与漆面质感，彻底忽略图2或图3的画幅比例、镜头远近、留白边距、机体造型与配色`
      : `${lockPrefix}，${colorLockClause}；仅提取图2${labels[0] ? `（${labels[0]}）` : ""}的表面涂装笔触与漆面质感，彻底忽略图2的画幅比例、镜头远近、留白边距、机体造型与配色`;
    blocks.push({
      id: "style_ref",
      label: opts.isCustomStyleRef
        ? "00 主体构图锁定 + 自定义样板参考"
        : isScribeMode
        ? "00 构图锁定 + GK 增刻参考"
        : labels.length > 1
        ? `00 主体构图锁定 + 双参考 (${labels.slice(0, 2).join("+")})`
        : "00 主体构图锁定 + 风格参考",
      text: refText,
      kind: "ref",
      section: "ref",
      requiresStyleRef: true,
    });
  } else {
    blocks.push({
      id: "structure_lock",
      label: isScribeMode ? "00 构图锁定 + 表面增刻改造" : "00 主体结构与像素构图锁定",
      text: isScribeMode
        ? `严格把图1作为不可移动的像素对齐底图进行原位 GK 增刻改造与涂装设计（100%锁定图1的画面宽高比、1.00x镜头缩放、主体像素坐标、四边裁切边界、机位视角与外甲大轮廓，严禁拉远推近、居中平移或更改机甲型号），${colorLockClause}；仅在图1原有装甲表面按对称机械逻辑补充精细刻线、胶板落差与微型凹槽分色细节`
        : `严格把图1作为不可移动的像素对齐底图进行原位涂装重绘（100%锁定图1的画面宽高比、1.00x镜头缩放倍率、主体在画面中的精确X/Y像素坐标、四边裁切边界、机位视角、机体朝向与机械零件轮廓；边缘被截断的零件保持原位截断，严禁拉远镜头、推近、居中平移或重构构图），${colorLockClause}`,
      kind: "rule",
      section: "ref",
    });
  }

  const isCelPreset = preset.id === "anime_cel";
  const realismLead = isCelPreset
    ? "真实模型二次元手涂改色棚拍实景"
    : "真实 1/100~1/144 实体拼装塑料模型单反微距实拍摄影（保留真实塑料板件厚薄倒角、细腻空气喷涂漆膜微粒与自然棚拍光影过渡）";

  // 2. Concise core paint technique (avoid repeating parent + subStyle boilerplate when subStyle is selected)
  if (isPrimerMode) {
    blocks.push({
      id: "primer_tone",
      label: `01 补土 · ${primerTone.name}`,
      text: `${primerTone.promptFragment}，彻底覆盖塑料半透明感，凸显清晰机械刻线与折角`,
      kind: "process",
      section: "positive",
      isOverride: isPrimerToneOverride,
    });
  } else if (activeSubStyles.length > 0) {
    const subPromptText = activeSubStyles.map((s) => s.prompt).join("，");
    const subNames = activeSubStyles.map((s) => s.name).join(" + ");
    blocks.push({
      id: "preset_core",
      label: `01 技法 · ${preset.name} (${subNames})`,
      text: `基于${realismLead}，呈现${subPromptText}`,
      kind: "core",
      section: "positive",
    });
  } else {
    blocks.push({
      id: "preset_core",
      label: `01 技法 · ${preset.name}`,
      text: `基于${realismLead}，呈现${preset.prompt}`,
      kind: "core",
      section: "positive",
    });
  }

  if (!isPrimerMode) {
    if (finish) {
      blocks.push({
        id: "finish",
        label: `02 漆面 · ${finish.name}`,
        text: finish.promptFragment,
        kind: "process",
        section: "positive",
        isOverride: isFinishOverride,
      });
    }

    const craftTexts = opts.crafts
      .map((id) => DETAIL_CRAFT_OPTIONS.find((c) => c.id === id)?.promptFragment)
      .filter(Boolean) as string[];
    if (craftTexts.length > 0) {
      const craftNames = opts.crafts
        .map((id) => DETAIL_CRAFT_OPTIONS.find((c) => c.id === id)?.name)
        .filter(Boolean)
        .join("/");
      blocks.push({
        id: "crafts",
        label: `03 工艺 (${craftNames})`,
        text: craftTexts.join("，"),
        kind: "process",
        section: "positive",
      });
    }
  }

  if (bg) {
    blocks.push({
      id: "studio_bg",
      label: `${isPrimerMode ? "02" : "04"} 背景 · ${bg.name}`,
      text: `在不移动主体像素位置、不缩放镜头和不改变构图裁切的前提下，仅将背景呈${bg.promptFragment}`,
      kind: "process",
      section: "positive",
      isOverride: isBgOverride,
    });
  }

  if (lighting) {
    blocks.push({
      id: "lighting",
      label: `${isPrimerMode ? "03" : "05"} 布光 · ${lighting.name}`,
      text: lighting.promptFragment,
      kind: "process",
      section: "positive",
      isOverride: isLightingOverride,
    });
  }

  if (paletteClause) {
    blocks.push({
      id: "palette",
      label: "项目色卡配色",
      text: paletteClause,
      kind: "palette",
      section: "positive",
    });
  }

  const extra = (opts.extraUserPrompt || "").trim();
  if (extra) {
    blocks.push({
      id: "extra",
      label: "追加细节指令",
      text: extra,
      kind: "extra",
      section: "positive",
    });
  }

  if (overriddenLabels.length > 0) {
    blocks.push({
      id: "override_precedence",
      label: "手动参数优先",
      text: `其中${overriddenLabels.join("、")}严格按上述要求呈现`,
      kind: "rule",
      section: "positive",
      isOverride: true,
    });
  }

  const allowGlossOrMetallic =
    !isPrimerMode &&
    (opts.finishId === "gloss" ||
      opts.finishId === "metallic_pearl" ||
      preset.id === "candy_metallic" ||
      opts.crafts.includes("metallic_frame"));
  const subNegatives = activeSubStyles
    .map((s) => s.negativePrompt || "")
    .filter(Boolean);
  const nonCelPhotographyNegative =
    !isPrimerMode && !isCelPreset
      ? "游戏概念原画，纯平面数字插画，假CG金属渲染，全屏发光特效"
      : "";
  const negativeMerged = buildMergedNegativeText(
    [
      preset.negativePrompt || "",
      ...subNegatives,
      nonCelPhotographyNegative,
      BASE_NEGATIVE_TERMS,
      opts.bgId === "transparent"
        ? "纯透明背景无地台无阴影，严禁生成背景底座，不要出现白底或灰底"
        : "严禁拉远推近镜头、居中偏移、补全画幅外未拍到的部位、整机串色染成单一颜色",
    ],
    allowGlossOrMetallic
  );

  blocks.push({
    id: "clean_guard",
    label: "画质、构图锁定与避坑约束",
    text: negativeMerged,
    kind: "rule",
    section: "negative",
  });

  return {
    blocks,
    prompt: assembleStructuredPrompt(blocks),
    overriddenLabels,
  };
}

export function buildPresetRenderPrompt(opts: {
  presetId: string;
  subStyleId?: string | null;
  subStyleIds?: string[];
  presetsList?: AiPresetStyle[];
  finishId: SurfaceFinishId;
  crafts: DetailCraftId[];
  bgId: StudioBgId;
  lightingId: LightingPosId;
  primerToneId?: PrimerToneId;
  hasStyleRefImage: boolean;
  styleRefLabels?: string[];
  isCustomStyleRef?: boolean;
  nodes: FloatingSwatchNode[];
  injectPalette: boolean;
  extraUserPrompt?: string;
}): string {
  return buildPresetPromptBlocks(opts).prompt;
}

export function buildRefinePromptBlocks(opts: {
  hasDualRawImage: boolean;
  hasStyleRefImage: boolean;
  isCustomStyleRef?: boolean;
  finishStyle: RefineFinishStyle;
  unpaintedPolicy: RefineUnpaintedPolicy;
  crafts: DetailCraftId[];
  bgId: StudioBgId;
  lightingId: LightingPosId;
  nodes: FloatingSwatchNode[];
  injectPalette: boolean;
  extraUserPrompt?: string;
}): { blocks: PromptBlock[]; prompt: string; overriddenLabels: string[] } {
  const finishObj =
    REFINE_FINISH_OPTIONS.find((f) => f.id === opts.finishStyle) ||
    REFINE_FINISH_OPTIONS[0];
  const bg = STUDIO_BG_OPTIONS.find((b) => b.id === opts.bgId);
  const lighting = LIGHTING_POS_OPTIONS.find((l) => l.id === opts.lightingId);

  const unpaintedClause =
    opts.unpaintedPolicy === "keep_clean"
      ? "未涂色的原始灰白装甲保持干净白色或浅冷灰消光漆面"
      : "未涂色留白区域按已上色部位配色逻辑协调补全对称分色";

  const baseInstruction = opts.hasDualRawImage
    ? "严格把图1作为不可移动的像素对齐底层（1.00x缩放、原图坐标与四边裁切界线），精准还原图2指定的模拟分色位置，清除边缘溢色、锯齿毛边与漏涂断层，严禁拉远推近或平移构图"
    : "严格把图1作为不可移动的像素对齐底层（100%保持原图1.00x缩放、X/Y像素位置、四边裁切界线、机械结构与已上色配色不变），仅在原位做实拍级漆面精修并清除跨缝溢色毛边与电子填色假感，严禁移动或缩放构图位置";

  const blocks: PromptBlock[] = [
    {
      id: "refine_core",
      label: opts.hasDualRawImage ? "00 双图锁定精修" : "00 主体锁定 + 溢色修复",
      text: `${baseInstruction}，${unpaintedClause}`,
      kind: "core",
      section: "ref",
    },
    {
      id: "refine_finish",
      label: `01 漆面 · ${finishObj.name.replace(/（.*）/, "")}`,
      text:
        opts.finishStyle === "anime_cel_refine"
          ? finishObj.promptFragment
          : `真实实体拼装模型单反微距实拍摄影质感，${finishObj.promptFragment}`,
      kind: "process",
      section: "positive",
    },
  ];

  const craftTexts = opts.crafts
    .map((id) => DETAIL_CRAFT_OPTIONS.find((c) => c.id === id)?.promptFragment)
    .filter(Boolean) as string[];
  if (craftTexts.length > 0) {
    const craftNames = opts.crafts
      .map((id) => DETAIL_CRAFT_OPTIONS.find((c) => c.id === id)?.name)
      .filter(Boolean)
      .join("/");
    blocks.push({
      id: "crafts",
      label: `02 工艺 (${craftNames})`,
      text: craftTexts.join("，"),
      kind: "process",
      section: "positive",
    });
  }

  if (bg) {
    blocks.push({
      id: "studio_bg",
      label: `03 背景 · ${bg.name}`,
      text: `在不移动主体像素位置与缩放比例的前提下，仅将背景呈${bg.promptFragment}`,
      kind: "process",
      section: "positive",
    });
  }

  if (lighting) {
    blocks.push({
      id: "lighting",
      label: `04 布光 · ${lighting.name}`,
      text: lighting.promptFragment,
      kind: "process",
      section: "positive",
    });
  }

  const paletteClause = opts.injectPalette ? buildProjectPaletteClause(opts.nodes) : "";
  if (paletteClause) {
    blocks.push({
      id: "palette",
      label: "项目色卡配色",
      text: paletteClause,
      kind: "palette",
      section: "positive",
    });
  }

  const extra = (opts.extraUserPrompt || "").trim();
  if (extra) {
    blocks.push({
      id: "extra",
      label: "追加细节指令",
      text: extra,
      kind: "extra",
      section: "positive",
    });
  }

  if (opts.hasStyleRefImage) {
    const styleRefIdx = opts.hasDualRawImage ? "图3" : "图2";
    blocks.push({
      id: "style_ref",
      label: opts.isCustomStyleRef ? "自定义样板参考" : "样板质感参考",
      text: `同时参考${styleRefIdx}的表面漆面质感与涂装工艺，绝不照搬${styleRefIdx}的机体造型或配色`,
      kind: "ref",
      section: "ref",
      requiresStyleRef: true,
    });
  }

  const allowGlossRefine =
    opts.finishStyle === "metallic_gloss_refine" || opts.crafts.includes("metallic_frame");
  const refineNegative = buildMergedNegativeText(
    [
      finishObj.negativeFragment,
      opts.finishStyle !== "anime_cel_refine"
        ? "游戏概念原画，纯平面数字插画，假CG金属渲染"
        : "",
      BASE_NEGATIVE_TERMS,
      opts.bgId === "transparent"
        ? "纯透明背景无地台无阴影，不要保留灰白背景"
        : "严禁拉远推近镜头、居中偏移、补全画幅外未拍到的部位、跨缝溢色串色",
    ],
    allowGlossRefine
  );

  blocks.push({
    id: "clean_guard",
    label: "画质、构图锁定与避坑约束",
    text: refineNegative,
    kind: "rule",
    section: "negative",
  });

  return {
    blocks,
    prompt: assembleStructuredPrompt(blocks),
    overriddenLabels: [],
  };
}

export function buildRefineRenderPrompt(opts: {
  hasDualRawImage: boolean;
  hasStyleRefImage: boolean;
  isCustomStyleRef?: boolean;
  finishStyle: RefineFinishStyle;
  unpaintedPolicy: RefineUnpaintedPolicy;
  crafts: DetailCraftId[];
  bgId: StudioBgId;
  lightingId: LightingPosId;
  nodes: FloatingSwatchNode[];
  injectPalette: boolean;
  extraUserPrompt?: string;
}): string {
  return buildRefinePromptBlocks(opts).prompt;
}

const CUSTOM_POSTER_TEMPLATES_STORAGE_KEY = "gk_ai_custom_poster_templates_v1";

export function loadCustomPosterTemplates(): PosterStyleTemplate[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(CUSTOM_POSTER_TEMPLATES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item.id === "string" && typeof item.name === "string" && typeof item.prompt === "string")
      .map((item) => ({
        id: String(item.id),
        name: String(item.name).trim(),
        badge: String(item.badge || "自定义").trim() || "自定义",
        desc: String(item.desc || "自定义特色海报提示词模板").trim(),
        prompt: String(item.prompt).trim(),
        negativePrompt: typeof item.negativePrompt === "string" ? item.negativePrompt.trim() : undefined,
        defaultAspect: (item.defaultAspect as PosterAspectId) || "auto",
        defaultPaper: (item.defaultPaper as PosterAbstractPaperId) || "vintage_cream",
        supportsPaper: Boolean(item.supportsPaper),
        isCustom: true,
        enabled: true,
      }))
      .filter((item) => item.name && item.prompt);
  } catch {
    return [];
  }
}

export function saveCustomPosterTemplates(list: PosterStyleTemplate[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(CUSTOM_POSTER_TEMPLATES_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore storage quota
  }
}

export async function fetchPosterTemplates(): Promise<PosterStyleTemplate[]> {
  try {
    const resp = await fetch(`/ai-style-refs/posters.json?t=${Date.now()}`, {
      cache: "no-store",
    });
    if (!resp.ok) return DEFAULT_POSTER_TEMPLATES;
    const raw = await resp.json();
    if (!Array.isArray(raw) || raw.length === 0) return DEFAULT_POSTER_TEMPLATES;
    const parsed: PosterStyleTemplate[] = raw
      .filter((item) => item && item.enabled !== false && item.id && item.name && item.prompt)
      .map((item) => ({
        id: String(item.id),
        name: String(item.name),
        badge: String(item.badge || "海报模板"),
        desc: String(item.desc || ""),
        prompt: String(item.prompt),
        negativePrompt: typeof item.negativePrompt === "string" ? item.negativePrompt : undefined,
        defaultAspect: (item.defaultAspect as PosterAspectId) || "auto",
        defaultPaper: (item.defaultPaper as PosterAbstractPaperId) || "vintage_cream",
        supportsPaper: item.supportsPaper !== false,
        compositionMode: item.compositionMode === "reframe" ? "reframe" : "preserve",
        thumbImage:
          typeof item.thumbImage === "string"
            ? item.thumbImage
            : DEFAULT_POSTER_TEMPLATES.find((d) => d.id === String(item.id))?.thumbImage,
        styleRefImage:
          typeof item.styleRefImage === "string"
            ? item.styleRefImage
            : DEFAULT_POSTER_TEMPLATES.find((d) => d.id === String(item.id))?.styleRefImage,
        isCustom: false,
        enabled: true,
      }));
    return parsed.length > 0 ? parsed : DEFAULT_POSTER_TEMPLATES;
  } catch {
    return DEFAULT_POSTER_TEMPLATES;
  }
}

export function buildPosterPromptBlocks(opts: {
  template: PosterStyleTemplate;
  aspectRatio: PosterAspectId;
  paperId?: PosterAbstractPaperId;
  includeTechGuides: boolean;
  includeMiniSwatches: boolean;
  hasStyleRefImage?: boolean;
  nodes: FloatingSwatchNode[];
  injectPalette: boolean;
  posterTexts?: PosterCustomTexts;
  autoFixStiffPose?: boolean;
  extraUserPrompt?: string;
}): { blocks: PromptBlock[]; prompt: string; overriddenLabels: string[] } {
  const tpl = opts.template || DEFAULT_POSTER_TEMPLATES[0];
  const paperObj = tpl.supportsPaper
    ? POSTER_PAPER_OPTIONS.find((p) => p.id === opts.paperId) || POSTER_PAPER_OPTIONS[0]
    : null;

  const isAutoRatio = opts.aspectRatio === "auto";
  const isReframe = tpl.compositionMode === "reframe" || Boolean(opts.autoFixStiffPose);
  const framingClause = isReframe
    ? isAutoRatio
      ? "严格忠实保留图1模型的机体型号、头部天线、装甲特征、装备轮廓与核心配色方案；允许按照下方海报风格与去站尸微调指令优化机位与姿态（微耸肩、收下巴、微拧腰与自然分腿），严禁擅自更换机体或扭曲机械结构"
      : `输出纵横比为 ${opts.aspectRatio} 的完整单幅海报；严格忠实保留图1模型的机体型号、装甲特征与核心配色方案，并按照下方海报风格的镜头构图与姿态微调进行编排，严禁横向/纵向压扁拉伸`
    : isAutoRatio
    ? "严格保持与图1一致的原始画幅比例与完整构图，100% 锁定图1模型主体的原始外形轮廓、机械比例、视角朝向与动作姿态，严禁拉伸、压扁或扭曲主体"
    : `输出纵横比为 ${opts.aspectRatio} 的完整单幅海报；100% 锁定图1模型主体的自然机械比例、外形轮廓、视角朝向与动作姿态，严禁任何横向或纵向拉伸/压扁变形，仅通过自然延展或合理留白构图四周背景来适配 ${opts.aspectRatio} 画幅`;

  const blocks: PromptBlock[] = [
    {
      id: "poster_single_frame_lock",
      label: `00 单幅完整构图 · ${isAutoRatio ? "跟随原图比例" : opts.aspectRatio}`,
      text: `请基于上传的图1模型照片，创作一张完整、统一的单幅艺术海报（严禁上下拼接、严禁左右分屏、严禁制作双图对照或画中画拼贴）。${framingClause}`,
      kind: "core",
      section: "ref",
    },
    {
      id: "poster_template_core",
      label: `01 海报风格 · ${tpl.name}`,
      text: tpl.prompt,
      kind: "process",
      section: "positive",
    },
  ];

  if (opts.hasStyleRefImage && tpl.styleRefImage) {
    blocks.push({
      id: "poster_style_ref",
      label: "插画风格样板参考（图2 · 仅学画风与光效，严锁原机配色造型）",
      text: "同时将图2作为纯粹的「艺术画风、动作镜头与粒子光效参考样板」：仅精准学习图2的插画绘制媒介、勾线粗细、硬派赛璐璐/排线/马克笔明暗逻辑、镜头动势与喷溅粒子/同心圆光环/耀斑色散特效；绝对禁止照搬图2的机体头雕、面罩、天线、背包、盾牌或涂装底色，必须 100% 忠实保留图1用户模型的原始涂装配色方案、机体造型特征与自有武装",
      kind: "ref",
      section: "ref",
      requiresStyleRef: true,
    });
  }

  if (paperObj) {
    blocks.push({
      id: "poster_paper",
      label: `02 纸底与色调 · ${paperObj.name.replace(/（.*）/, "")}`,
      text: paperObj.promptFragment,
      kind: "process",
      section: "positive",
    });
  }

  if (opts.autoFixStiffPose) {
    blocks.push({
      id: "poster_destiff_pose",
      label: "去站尸姿态微调（6层摆拍语法）",
      text: "在严格锁定图1机体型号、装甲分色与武装前提下，自然消除原始站尸僵硬感：微耸双肩（怒り肩）并下巴微收，令肩线与髋线呈轻微反向倾斜，躯干带克制的 S 字微扭与前倾，双臂手肘略外张露出腋下负空间缝隙，武器/盾牌自然转出宽面以平衡画面留白，双腿微开并呈现重心蹬地感",
      kind: "process",
      section: "positive",
    });
  }

  const detailTags: string[] = [];
  if (opts.includeTechGuides) {
    detailTags.push(
      "在整幅海报留白区域点缀纤细极简的工程制图十字线、弧线标尺、机甲徽章或微小现代编号排版"
    );
  }
  if (opts.includeMiniSwatches) {
    detailTags.push("在海报角落排列一组极简微缩几何色块色卡（提取自模型核心配色）");
  }
  if (detailTags.length > 0) {
    blocks.push({
      id: "poster_details",
      label: `${paperObj ? "03" : "02"} 版面点缀与细节`,
      text: detailTags.join("；"),
      kind: "process",
      section: "positive",
    });
  }

  const paletteClause = opts.injectPalette ? buildProjectPaletteClause(opts.nodes) : "";
  if (paletteClause) {
    blocks.push({
      id: "palette",
      label: "项目色卡联动配色",
      text: `整幅海报的主体与平面配色严格呼应：${paletteClause}`,
      kind: "palette",
      section: "positive",
    });
  }

  const textSlots = getPosterTextSlots(tpl.id);
  const customTextDirectives: string[] = [];
  if (opts.posterTexts) {
    for (const slot of textSlots) {
      const val = (opts.posterTexts[slot.key] || "").trim();
      if (val) {
        customTextDirectives.push(`${slot.promptTarget}精准渲染为「${val}」`);
      }
    }
  }
  if (customTextDirectives.length > 0) {
    blocks.push({
      id: "poster_custom_texts",
      label: `海报文字定制 · ${customTextDirectives.length} 处`,
      text: `请严格按以下用户自定义文案渲染海报对应位置的文字（逐字准确拼写、字体风格与版面融为一体，严禁拼错字母或把默认旧字与新字重叠在一起）：${customTextDirectives.join("；")}`,
      kind: "extra",
      section: "positive",
      isOverride: true,
    });
  }

  const extra = (opts.extraUserPrompt || "").trim();
  if (extra) {
    blocks.push({
      id: "extra",
      label: "追加海报文字/画面微调",
      text: extra,
      kind: "extra",
      section: "positive",
    });
  }

  blocks.push({
    id: "poster_guard",
    label: "完整单幅与防变形约束",
    text:
      tpl.negativePrompt ||
      "严禁上下拼接或左右分屏，严禁拉伸压扁或随意裁切拉扯模型比例，避免擅自更换机体造型、杂乱乱码文字、低质水印或多余边框",
    kind: "rule",
    section: "negative",
  });

  return {
    blocks,
    prompt: assembleStructuredPrompt(blocks),
    overriddenLabels: [],
  };
}

export function buildSplitArtPosterPromptBlocks(opts: {
  aspectRatio: PosterSplitAspect;
  gradingId?: PosterPhotoGradingId;
  paperId: PosterAbstractPaperId;
  includeTechGuides: boolean;
  includeMiniSwatches: boolean;
  nodes: FloatingSwatchNode[];
  injectPalette: boolean;
  extraUserPrompt?: string;
}): { blocks: PromptBlock[]; prompt: string; overriddenLabels: string[] } {
  return buildPosterPromptBlocks({
    template: DEFAULT_POSTER_TEMPLATES[0],
    aspectRatio: opts.aspectRatio,
    paperId: opts.paperId,
    includeTechGuides: opts.includeTechGuides,
    includeMiniSwatches: opts.includeMiniSwatches,
    nodes: opts.nodes,
    injectPalette: opts.injectPalette,
    extraUserPrompt: opts.extraUserPrompt,
  });
}

// ==========================================
// LocalStorage: Wallet Passkey & BYOK Config
// ==========================================
const PASSKEY_STORAGE_KEY = "gk_ai_wallet_passkey_v1";
const BYOK_STORAGE_KEY = "gk_ai_byok_config_v1";
const CHANNEL_STORAGE_KEY = "gk_ai_channel_pref_v1";
const QUALITY_STORAGE_KEY = "gk_ai_quality_pref_v1";
const OFFICIAL_MODEL_STORAGE_KEY = "gk_ai_official_model_v1";

function randomBlock(len = 4): string {
  const chars = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  const arr = new Uint8Array(len);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < len; i++) arr[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(arr)
    .map((b) => chars[b % chars.length])
    .join("");
}

export function generateNewPasskey(): string {
  return `GKM-${randomBlock(4)}-${randomBlock(4)}-${randomBlock(4)}`;
}

export function getOrCreateWalletPasskey(): string {
  if (typeof window === "undefined") return "GKM-DEMO-2026-INIT";
  const existing = localStorage.getItem(PASSKEY_STORAGE_KEY);
  if (existing && /^GKM-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(existing)) {
    return existing;
  }
  const created = generateNewPasskey();
  localStorage.setItem(PASSKEY_STORAGE_KEY, created);
  return created;
}

export function saveWalletPasskey(nextKey: string): boolean {
  const cleaned = nextKey.trim().toUpperCase();
  if (!/^GKM-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(cleaned)) {
    return false;
  }
  localStorage.setItem(PASSKEY_STORAGE_KEY, cleaned);
  return true;
}

export function loadByokConfig(): ByokConfig {
  const preset = BYOK_PROVIDER_PRESETS[0];
  const fallback: ByokConfig = {
    provider: preset.id,
    apiKey: "",
    baseUrl: preset.defaultBaseUrl,
    model: preset.defaultModel,
  };
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(BYOK_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return {
      provider: parsed.provider || fallback.provider,
      apiKey: parsed.apiKey || "",
      baseUrl: parsed.baseUrl || fallback.baseUrl,
      model: parsed.model || fallback.model,
    };
  } catch {
    return fallback;
  }
}

export function saveByokConfig(cfg: ByokConfig): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(BYOK_STORAGE_KEY, JSON.stringify(cfg));
}

export function loadPreferredChannel(): AiChannelMode {
  if (typeof window === "undefined") return "official";
  const saved = localStorage.getItem(CHANNEL_STORAGE_KEY);
  if (saved === "byok" || saved === "official") return saved;
  return "official";
}

export function savePreferredChannel(ch: AiChannelMode): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(CHANNEL_STORAGE_KEY, ch);
}

export function loadPreferredQuality(): AiRenderQuality {
  if (typeof window === "undefined") return "2K";
  const saved = localStorage.getItem(QUALITY_STORAGE_KEY);
  if (saved === "1K" || saved === "2K") return saved;
  return "2K";
}

export function savePreferredQuality(q: AiRenderQuality): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(QUALITY_STORAGE_KEY, q);
}

const VALID_OFFICIAL_MODEL_KEYS = new Set<string>(
  OFFICIAL_MODEL_CATALOG.map((item) => item.key)
);

export function loadPreferredOfficialModel(): OfficialModelKey {
  if (typeof window === "undefined") return "gemini-3.1-flash-image";
  const saved = localStorage.getItem(OFFICIAL_MODEL_STORAGE_KEY);
  if (saved && VALID_OFFICIAL_MODEL_KEYS.has(saved)) {
    return saved as OfficialModelKey;
  }
  return "gemini-3.1-flash-image";
}

export function savePreferredOfficialModel(m: OfficialModelKey): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(OFFICIAL_MODEL_STORAGE_KEY, m);
}

// ==========================================
// Client Image Compression (<1600px JPEG Data URI)
// ==========================================
export async function prepareImageForAiApi(
  imageSrc: string,
  maxEdge = 1536
): Promise<string> {
  if (!imageSrc) throw new Error("图片为空");
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        if (!w || !h) {
          reject(new Error("无法读取图片尺寸"));
          return;
        }
        const scale = Math.min(1, maxEdge / Math.max(w, h));
        const targetW = Math.max(64, Math.round(w * scale));
        const targetH = Math.max(64, Math.round(h * scale));
        const canvas = document.createElement("canvas");
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas 初始化失败"));
          return;
        }
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);
        resolve(canvas.toDataURL("image/jpeg", 0.89));
      } catch (e) {
        reject(e);
      }
    };
    img.onerror = () => reject(new Error("加载参考图片失败"));
    img.src = imageSrc;
  });
}

// ==========================================
// API Client Calls
// ==========================================
export async function fetchWalletStatus(passkey: string): Promise<WalletStatusResponse> {
  const resp = await fetch("/api/ai-wallet", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "status", passkey }),
  });
  const data = await resp.json();
  if (!resp.ok || !data.ok) {
    throw new Error(data?.error || "获取点数状态失败");
  }
  return data;
}

export async function redeemCreditCode(
  passkey: string,
  code: string
): Promise<WalletStatusResponse> {
  const resp = await fetch("/api/ai-wallet", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "redeem", passkey, code }),
  });
  const data = await resp.json();
  if (!resp.ok || !data.ok) {
    throw new Error(data?.error || "核销失败，请检查订单号或兑换码");
  }
  return data;
}

export async function recoverWalletByOrderNo(
  passkey: string,
  orderNo: string
): Promise<WalletStatusResponse> {
  const resp = await fetch("/api/ai-wallet", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "recover_by_order", passkey, orderNo }),
  });
  const data = await resp.json();
  if (!resp.ok || !data.ok) {
    throw new Error(data?.error || "未能凭该订单号找回通行证与余额");
  }
  return data;
}

export function consumeAfdianOAuthCallbackFromUrl(): {
  bound: "new" | "sync" | null;
  passkey: string | null;
  error: string | null;
} {
  if (typeof window === "undefined") {
    return { bound: null, passkey: null, error: null };
  }
  const url = new URL(window.location.href);
  const returnedPasskey = url.searchParams.get("afdian_passkey");
  const boundFlag = url.searchParams.get("afdian_bound");
  const oauthErr = url.searchParams.get("afdian_oauth_err");

  if (!returnedPasskey && !oauthErr) {
    return { bound: null, passkey: null, error: null };
  }

  url.searchParams.delete("afdian_passkey");
  url.searchParams.delete("afdian_bound");
  url.searchParams.delete("afdian_oauth_err");
  window.history.replaceState({}, "", url.toString());

  if (oauthErr) {
    return { bound: null, passkey: null, error: oauthErr };
  }
  if (returnedPasskey && saveWalletPasskey(returnedPasskey)) {
    return {
      bound: boundFlag === "new" ? "new" : "sync",
      passkey: returnedPasskey.trim().toUpperCase(),
      error: null,
    };
  }
  return { bound: null, passkey: null, error: null };
}

export async function testByokConnection(byok: ByokConfig): Promise<string> {
  const resp = await fetch("/api/ai-render", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      channel: "byok",
      testOnly: true,
      byok,
    }),
  });
  const data = await resp.json();
  if (!resp.ok || !data.ok) {
    throw new Error(data?.error || "连通性测试未通过，请检查 Key 与模型名称");
  }
  return data.message || "连通性测试成功";
}

const SUPPORTED_ASPECT_RATIOS: { label: string; value: number }[] = [
  { label: "1:1", value: 1 },
  { label: "2:3", value: 2 / 3 },
  { label: "3:2", value: 3 / 2 },
  { label: "3:4", value: 3 / 4 },
  { label: "4:3", value: 4 / 3 },
  { label: "4:5", value: 4 / 5 },
  { label: "5:4", value: 5 / 4 },
  { label: "9:16", value: 9 / 16 },
  { label: "16:9", value: 16 / 9 },
  { label: "21:9", value: 21 / 9 },
];

function detectImageAspectRatioLabel(imageSrc: string): Promise<string | undefined> {
  if (!imageSrc) return Promise.resolve(undefined);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const w = img.naturalWidth || img.width;
      const h = img.naturalHeight || img.height;
      if (!w || !h) {
        resolve(undefined);
        return;
      }
      const ratio = w / h;
      let best = SUPPORTED_ASPECT_RATIOS[0];
      let bestDiff = Math.abs(Math.log(ratio / best.value));
      for (const candidate of SUPPORTED_ASPECT_RATIOS) {
        const diff = Math.abs(Math.log(ratio / candidate.value));
        if (diff < bestDiff) {
          best = candidate;
          bestDiff = diff;
        }
      }
      resolve(best.label);
    };
    img.onerror = () => resolve(undefined);
    img.src = imageSrc;
  });
}

export async function runAiPaintRender(params: {
  channel: AiChannelMode;
  passkey: string;
  byok?: ByokConfig;
  officialModel?: OfficialModelKey;
  prompt: string;
  promptBlocks?: PromptBlock[];
  rawImageSources: string[];
  styleRefMode?: "none" | "preset" | "custom";
  presetStyleRefPath?: string | null;
  presetStyleRefPaths?: string[];
  fallbackStyleRefPath?: string | null;
  customStyleRefSrc?: string | null;
  size?: "1K" | "2K";
  aspectRatioOverride?: string;
  preserveComposition?: boolean;
  background?: "auto" | "transparent";
  outputFormat?: "png" | "jpeg";
}): Promise<{
  imageDataUrl: string;
  modelUsed: string;
  officialModelUsed?: OfficialModelKey;
  styleRefApplied?: boolean;
  styleRefCount?: number;
  wallet?: WalletInfo;
  costCredits?: number;
}> {
  const [compressedImages, primaryAspectRatio] = await Promise.all([
    Promise.all(params.rawImageSources.map((src) => prepareImageForAiApi(src, 1536))),
    params.aspectRatioOverride
      ? Promise.resolve(params.aspectRatioOverride)
      : detectImageAspectRatioLabel(params.rawImageSources[0] || ""),
  ]);

  let compressedCustomRef: string | undefined;
  if (params.styleRefMode === "custom" && params.customStyleRefSrc) {
    compressedCustomRef = await prepareImageForAiApi(params.customStyleRefSrc, 1536);
  }

  const resp = await fetch("/api/ai-render", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      channel: params.channel,
      passkey: params.passkey,
      byok: params.channel === "byok" ? params.byok : undefined,
      officialModel: params.channel === "official" ? params.officialModel || "seedream-5.5" : undefined,
      prompt: params.prompt,
      promptBlocks: params.promptBlocks,
      images: compressedImages,
      aspectRatio: primaryAspectRatio,
      styleRefMode: params.styleRefMode || "none",
      presetStyleRefPath:
        params.styleRefMode === "preset" ? params.presetStyleRefPath || undefined : undefined,
      presetStyleRefPaths:
        params.styleRefMode === "preset" && params.presetStyleRefPaths?.length
          ? params.presetStyleRefPaths
          : undefined,
      fallbackStyleRefPath:
        params.styleRefMode === "preset" ? params.fallbackStyleRefPath || undefined : undefined,
      customStyleRefImage: compressedCustomRef,
      size: params.size || "2K",
      preserveComposition: params.preserveComposition !== false,
      background: params.background,
      outputFormat: params.outputFormat,
    }),
  });

  const data = await resp.json();
  if (!resp.ok || !data.ok) {
    const err: any = new Error(data?.error || "AI 生成失败，请稍后重试");
    err.code = data?.code;
    err.wallet = data?.wallet;
    throw err;
  }

  return {
    imageDataUrl: data.imageDataUrl,
    modelUsed: data.modelUsed,
    officialModelUsed: data.officialModelUsed,
    styleRefApplied: data.styleRefApplied,
    styleRefCount: data.styleRefCount,
    wallet: data.wallet,
    costCredits: data.costCredits,
  };
}

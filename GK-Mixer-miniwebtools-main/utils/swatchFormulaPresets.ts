import { CatalogPaint, Language, SwatchAdditiveRole, SwatchFormulaAdditive } from "../types";
import { localizedBrand } from "./paintCatalog";

export const FORMULA_AMOUNT_OPTIONS = [
  "少量",
  "5%",
  "10%",
  "20%",
  "30%",
  "50%",
  "叠喷",
  "封层",
] as const;

export const isMetallicFinish = (finish?: string | null): boolean => {
  const f = (finish || "").toLowerCase();
  return (
    f === "metallic" ||
    f === "extrametal" ||
    f === "primemetal" ||
    f === "hyper" ||
    f === "pearl"
  );
};

export const isClearOrTopcoatPaint = (paint: CatalogPaint): boolean => {
  const f = (paint.finish || "").toLowerCase();
  if (f === "clear") return true;
  const name = paint.name || "";
  const code = paint.code || "";
  const hay = `${code} ${name} ${paint.set || ""}`;
  // Exclude opaque matte/semi-gloss solid colors (e.g. 消光白, 消光黑, 半光泽白, 半光泽黑)
  if (f === "standard" && /消光[白黑红蓝黄绿灰棕紫]|半光泽[白黑红蓝黄绿灰棕紫]|flat\s+(white|black|red|blue|yellow|green|grey|gray|brown)/i.test(name)) {
    return false;
  }
  return /光油|保护漆|透明|添加剂|消光剂|平滑剂|varnish|topcoat|clear\s*(gloss|flat|matt|semi|red|blue|yellow|orange|green|smoke|purple)|flat\s*base|ex-03|ex-04|ex-09|ex-10|gx100|gx113|gx114|c046|c181|c182/i.test(
    hay
  );
};

export const inferAdditiveRoleFromPaint = (paint: CatalogPaint): SwatchAdditiveRole => {
  if (isMetallicFinish(paint.finish)) return "metallic";
  const f = (paint.finish || "").toLowerCase();
  const hay = `${paint.code} ${paint.name}`;
  if (/光油|消光|半光|保护漆|varnish|topcoat|ex-03|ex-04|ex-09|ex-10|gx100|gx113|gx114/i.test(hay)) {
    return "topcoat";
  }
  if (f === "clear" || /透明|clear/i.test(hay)) return "clear";
  return "mix";
};

export const defaultAmountForRole = (role: SwatchAdditiveRole): string => {
  if (role === "topcoat") return "封层";
  if (role === "clear") return "叠喷";
  return "少量";
};

export const catalogPaintToAdditive = (
  paint: CatalogPaint,
  lang: Language = "zh",
  explicitRole?: SwatchAdditiveRole,
  explicitAmount?: string
): SwatchFormulaAdditive => {
  const role = explicitRole ?? inferAdditiveRoleFromPaint(paint);
  const brandLabel = localizedBrand(paint.brand, lang);
  const cleanName = (paint.name || "").split("/")[0].replace(/<br\s*\/?>/gi, " ").trim();
  const code = (paint.code || "").trim();
  const shortCore = cleanName.length > 8 ? `${code}` : `${code} ${cleanName}`.trim();
  return {
    id: `add-${paint.id}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    role,
    label: `${brandLabel} ${code} ${cleanName}`.trim(),
    shortLabel: `${brandLabel} ${shortCore}`.trim(),
    amount: explicitAmount ?? defaultAmountForRole(role),
    hex: (paint.hex || "#94A3B8").toUpperCase(),
    brand: paint.brand,
    code: paint.code,
    finish: paint.finish,
  };
};

export interface QuickAdditivePreset {
  key: string;
  role: SwatchAdditiveRole;
  label: string;
  shortLabel: string;
  amount: string;
  hex: string;
  brand?: string;
  code?: string;
  finish?: string;
}

export const QUICK_TOPCOAT_PRESETS: QuickAdditivePreset[] = [
  {
    key: "preset-gloss-topcoat",
    role: "topcoat",
    label: "亮光光油 (Gloss Clear)",
    shortLabel: "亮光光油",
    amount: "封层",
    hex: "#E0F2FE",
    finish: "clear",
  },
  {
    key: "preset-semi-gloss-topcoat",
    role: "topcoat",
    label: "半光保护漆 (Semi-Gloss)",
    shortLabel: "半光保护漆",
    amount: "封层",
    hex: "#E2E8F0",
    finish: "clear",
  },
  {
    key: "preset-matte-topcoat",
    role: "topcoat",
    label: "消光保护漆 (Flat Matte)",
    shortLabel: "消光保护漆",
    amount: "封层",
    hex: "#CBD5E1",
    finish: "clear",
  },
  {
    key: "preset-gx100",
    role: "topcoat",
    label: "郡士 GX100 超级光油",
    shortLabel: "郡士 GX100 光油",
    amount: "封层",
    hex: "#DBEAFE",
    brand: "Mr.Hobby",
    code: "GX100",
    finish: "clear",
  },
  {
    key: "preset-gx113",
    role: "topcoat",
    label: "郡士 GX113 UV消光",
    shortLabel: "郡士 GX113 消光",
    amount: "封层",
    hex: "#CBD5E1",
    brand: "Mr.Hobby",
    code: "GX113",
    finish: "clear",
  },
  {
    key: "preset-ex03",
    role: "topcoat",
    label: "盖亚 EX-03 亮光光油",
    shortLabel: "盖亚 EX-03 光油",
    amount: "封层",
    hex: "#E0F2FE",
    brand: "Gaia",
    code: "EX-03",
    finish: "clear",
  },
  {
    key: "preset-ex04",
    role: "topcoat",
    label: "盖亚 EX-04 消光保护漆",
    shortLabel: "盖亚 EX-04 消光",
    amount: "封层",
    hex: "#CBD5E1",
    brand: "Gaia",
    code: "EX-04",
    finish: "clear",
  },
  {
    key: "preset-clear-red",
    role: "clear",
    label: "透明红 叠喷",
    shortLabel: "透明红",
    amount: "叠喷",
    hex: "#DC2626",
    finish: "clear",
  },
  {
    key: "preset-clear-blue",
    role: "clear",
    label: "透明蓝 叠喷",
    shortLabel: "透明蓝",
    amount: "叠喷",
    hex: "#2563EB",
    finish: "clear",
  },
  {
    key: "preset-clear-smoke",
    role: "clear",
    label: "透明黑 / 烟熏灰 叠喷",
    shortLabel: "透明黑",
    amount: "叠喷",
    hex: "#334155",
    finish: "clear",
  },
];

export const QUICK_METALLIC_PRESETS: QuickAdditivePreset[] = [
  {
    key: "preset-starbright-silver",
    role: "metallic",
    label: "盖亚 121 星光银",
    shortLabel: "盖亚 121 星光银",
    amount: "少量",
    hex: "#D4D8DF",
    brand: "Gaia",
    code: "121",
    finish: "metallic",
  },
  {
    key: "preset-starbright-gold",
    role: "metallic",
    label: "盖亚 122 星光金",
    shortLabel: "盖亚 122 星光金",
    amount: "少量",
    hex: "#D4AF37",
    brand: "Gaia",
    code: "122",
    finish: "metallic",
  },
  {
    key: "preset-starbright-iron",
    role: "metallic",
    label: "盖亚 125 星光铁",
    shortLabel: "盖亚 125 星光铁",
    amount: "少量",
    hex: "#525864",
    brand: "Gaia",
    code: "125",
    finish: "metallic",
  },
  {
    key: "preset-gx210",
    role: "metallic",
    label: "郡士 GX210 蓝金",
    shortLabel: "郡士 GX210 蓝金",
    amount: "少量",
    hex: "#C9A84C",
    brand: "Mr.Hobby",
    code: "GX210",
    finish: "metallic",
  },
  {
    key: "preset-sm206",
    role: "metallic",
    label: "郡士 SM206 超级铬银2",
    shortLabel: "郡士 SM206 铬银",
    amount: "少量",
    hex: "#C5CBD3",
    brand: "Mr.Hobby",
    code: "SM206",
    finish: "metallic",
  },
  {
    key: "preset-pearl-white",
    role: "metallic",
    label: "珠光白 / 珍珠粉",
    shortLabel: "珠光白",
    amount: "少量",
    hex: "#F1F5F9",
    finish: "pearl",
  },
];

export const presetToAdditive = (preset: QuickAdditivePreset): SwatchFormulaAdditive => ({
  id: `${preset.key}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
  role: preset.role,
  label: preset.label,
  shortLabel: preset.shortLabel,
  amount: preset.amount,
  hex: preset.hex,
  brand: preset.brand,
  code: preset.code,
  finish: preset.finish,
});

export const cycleFormulaAmount = (current?: string): string => {
  const idx = FORMULA_AMOUNT_OPTIONS.indexOf((current || "") as (typeof FORMULA_AMOUNT_OPTIONS)[number]);
  if (idx === -1) return FORMULA_AMOUNT_OPTIONS[0];
  return FORMULA_AMOUNT_OPTIONS[(idx + 1) % FORMULA_AMOUNT_OPTIONS.length];
};

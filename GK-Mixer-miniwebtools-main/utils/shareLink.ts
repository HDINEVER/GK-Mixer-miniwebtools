import { getOrCreateWalletPasskey, WalletInfo } from "./aiPaintStudio";

export type ShareCardKind = "ai_render" | "project_poster" | "swatch_card";

export interface CreateShareLinkOptions {
  kind: ShareCardKind;
  title: string;
  subtitle?: string;
  imageDataUrl?: string;
  swatches?: string[];
}

export interface CreateShareLinkResult {
  shareId: string;
  shareUrl: string;
  ogImageUrl: string;
  copied: boolean;
  rewardGranted: boolean;
  alreadyClaimed: boolean;
  addedPoints: number;
  rewardReason: string;
  wallet?: WalletInfo;
}

export const WALLET_UPDATED_EVENT = "gk-wallet-updated";

const KIND_BADGE: Record<ShareCardKind, string> = {
  ai_render: "AI 涂装效果图",
  project_poster: "涂装配方与工序名片",
  swatch_card: "模型配色色卡",
};

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("无法加载分享预览图片"));
    img.src = src;
  });
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number
): number {
  const chars = Array.from(text);
  let line = "";
  let lineCount = 0;
  let currentY = y;

  for (let i = 0; i < chars.length; i++) {
    const testLine = line + chars[i];
    if (ctx.measureText(testLine).width > maxWidth && line.length > 0) {
      lineCount += 1;
      if (lineCount >= maxLines) {
        const trimmed = line.slice(0, Math.max(1, line.length - 1)) + "…";
        ctx.fillText(trimmed, x, currentY);
        return currentY + lineHeight;
      }
      ctx.fillText(line, x, currentY);
      line = chars[i];
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currentY);
    currentY += lineHeight;
  }
  return currentY;
}

/**
 * 将用户的模型渲染图 / 项目工序图 / 色卡图合成为标准 1200×630 Open Graph 社交宣传预览图 (JPEG)。
 * 适配微信、X (Twitter summary_large_image)、Telegram、Discord 与 QQ 链接卡片抓取。
 */
export async function composeOgSharePreviewCard(
  opts: CreateShareLinkOptions
): Promise<string> {
  const W = 1200;
  const H = 630;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return opts.imageDataUrl || "";
  }

  // 1. Editorial warm studio backdrop
  ctx.fillStyle = "#F6F4EF";
  ctx.fillRect(0, 0, W, H);

  // Subtle dot grid on left preview zone
  ctx.fillStyle = "rgba(28, 25, 23, 0.08)";
  for (let gx = 24; gx < 730; gx += 20) {
    for (let gy = 24; gy < H - 24; gy += 20) {
      ctx.fillRect(gx, gy, 2, 2);
    }
  }

  // Outer editorial hairline frame
  ctx.strokeStyle = "#1C1917";
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, W - 36, H - 36);

  // 2. Left Artwork Stage (x: 36..732, y: 36..594)
  const stageX = 38;
  const stageY = 38;
  const stageW = 688;
  const stageH = 554;

  ctx.fillStyle = "#EAE5DC";
  ctx.fillRect(stageX, stageY, stageW, stageH);
  ctx.strokeStyle = "#1C1917";
  ctx.lineWidth = 2;
  ctx.strokeRect(stageX, stageY, stageW, stageH);

  if (opts.imageDataUrl) {
    try {
      const img = await loadHtmlImage(opts.imageDataUrl);
      const pad = 16;
      const availW = stageW - pad * 2;
      const availH = stageH - pad * 2;
      const scale = Math.min(availW / img.width, availH / img.height);
      const drawW = Math.round(img.width * scale);
      const drawH = Math.round(img.height * scale);
      const dx = stageX + Math.round((stageW - drawW) / 2);
      const dy = stageY + Math.round((stageH - drawH) / 2);
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(dx - 2, dy - 2, drawW + 4, drawH + 4);
      ctx.drawImage(img, dx, dy, drawW, drawH);
    } catch {
      // Fallback placeholder if image fails to decode
    }
  }

  // 3. Right Brand & Product Info Panel (x: 748..1164)
  const panelX = 752;
  const panelW = 410;

  // Brand tag
  ctx.fillStyle = "#FF5D47";
  ctx.fillRect(panelX, 46, 178, 34);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = '800 18px "PingFang SC", "Noto Sans SC", system-ui, sans-serif';
  ctx.textBaseline = "middle";
  ctx.fillText(KIND_BADGE[opts.kind] || "GK-Mixer 作品", panelX + 14, 63);

  // Brand logo title
  ctx.fillStyle = "#1C1917";
  ctx.font = '900 32px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textBaseline = "top";
  ctx.fillText("GK-MIXER", panelX, 102);

  // Divider
  ctx.fillStyle = "#1C1917";
  ctx.fillRect(panelX, 148, panelW, 2);

  // Work Title
  ctx.fillStyle = "#1C1917";
  ctx.font = '900 30px "PingFang SC", "Noto Sans SC", system-ui, sans-serif';
  let cursorY = drawWrappedText(
    ctx,
    opts.title.trim() || "模型喷涂配色方案",
    panelX,
    170,
    panelW,
    42,
    2
  );

  // Subtitle / Process description
  ctx.fillStyle = "#57534E";
  ctx.font = '600 19px "PingFang SC", "Noto Sans SC", system-ui, sans-serif';
  cursorY = drawWrappedText(
    ctx,
    opts.subtitle?.trim() || "真实颜料物理混色 · 悬浮色卡标注 · AI 涂装效果图",
    panelX,
    cursorY + 10,
    panelW,
    29,
    3
  );

  // Swatch strip (if provided)
  const cleanSwatches = (opts.swatches || [])
    .filter((s) => /^#[0-9A-Fa-f]{6}$/.test(s))
    .slice(0, 6);
  if (cleanSwatches.length > 0) {
    const swY = Math.min(cursorY + 20, 415);
    const swSize = 44;
    const swGap = 12;
    cleanSwatches.forEach((hex, idx) => {
      const sx = panelX + idx * (swSize + swGap);
      ctx.fillStyle = hex;
      ctx.fillRect(sx, swY, swSize, swSize);
      ctx.strokeStyle = "#1C1917";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(sx, swY, swSize, swSize);
    });
  }

  // Bottom promotional CTA block
  const ctaY = 486;
  ctx.fillStyle = "#1C1917";
  ctx.fillRect(panelX, ctaY, panelW, 106);

  ctx.fillStyle = "#FF8B7A";
  ctx.font = '800 16px "PingFang SC", "Noto Sans SC", system-ui, sans-serif';
  ctx.fillText("免费在线模型喷涂调色 & AI 涂装工作台", panelX + 18, ctaY + 18);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = '700 18px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText("gk-colormixer.com.hdinever.top", panelX + 18, ctaY + 50);

  ctx.fillStyle = "#D6D3D1";
  ctx.font = '600 14px "PingFang SC", "Noto Sans SC", system-ui, sans-serif';
  ctx.fillText("点击链接查看高清作品 · 立即试色调漆 →", panelX + 18, ctaY + 78);

  // Export JPEG with automatic quality step-down to keep payload lightweight (~80-160KB)
  let out = canvas.toDataURL("image/jpeg", 0.84);
  if (out.length > 600_000) {
    out = canvas.toDataURL("image/jpeg", 0.72);
  }
  return out;
}

/**
 * 创建带 Open Graph 预览图的站内分享短链，并自动为当前通行证领取一次性 +5 灵感点奖励。
 */
export async function createAndCopyShareLink(
  opts: CreateShareLinkOptions
): Promise<CreateShareLinkResult> {
  const passkey = getOrCreateWalletPasskey();
  const ogCardDataUrl = await composeOgSharePreviewCard(opts);

  const resp = await fetch("/api/share", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      passkey,
      kind: opts.kind,
      title: opts.title,
      subtitle: opts.subtitle,
      swatches: opts.swatches,
      imageDataUrl: ogCardDataUrl,
    }),
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok || !data?.ok || !data?.shareUrl) {
    throw new Error(data?.error || "生成分享链接失败，请稍后重试");
  }

  let copied = false;
  try {
    await navigator.clipboard?.writeText(data.shareUrl);
    copied = true;
  } catch {
    copied = false;
  }

  if (data.wallet && typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(WALLET_UPDATED_EVENT, { detail: data.wallet }));
  }

  return {
    shareId: data.shareId,
    shareUrl: data.shareUrl,
    ogImageUrl: data.ogImageUrl,
    copied,
    rewardGranted: Boolean(data.rewardGranted),
    alreadyClaimed: Boolean(data.alreadyClaimed),
    addedPoints: Number(data.addedPoints || 0),
    rewardReason: String(data.rewardReason || ""),
    wallet: data.wallet,
  };
}

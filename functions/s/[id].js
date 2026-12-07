/**
 * 站内作品分享落地页 — GET /s/:id
 * 为微信 / X (Twitter) / Telegram / Discord / QQ 自动输出完整 Open Graph & Twitter Card 预览图与产品推广文案，
 * 同时为点击进来的用户展示高清作品与「免费体验 GK-Mixer」直达按钮。
 */
import { escapeHtml } from "../_lib/colorCard.js";
import { getShareSnapshot } from "../_lib/aiStudio.js";

const DEFAULT_SITE = "https://gk-colormixer.com.hdinever.top";

const KIND_LABELS = {
  ai_render: "AI 涂装效果图",
  project_poster: "涂装配方与工序名片",
  swatch_card: "模型配色色卡图",
};

export function renderShareLandingHtml(snapshot, origin) {
  const site = (origin || DEFAULT_SITE).replace(/\/+$/, "");
  const kindLabel = KIND_LABELS[snapshot?.kind] || "GK-Mixer 涂装作品";
  const title = snapshot?.title
    ? `${snapshot.title} · GK-Mixer`
    : "GK-Mixer · 模型喷涂调色 & AI 涂装实验室";
  const description = snapshot?.subtitle
    ? `${snapshot.subtitle}｜打开 GK-Mixer 免费体验真实颜料物理混色、悬浮色卡标注与 AI 涂装模拟。`
    : "免费在线模型喷涂调色模拟器：真实颜料物理混色、悬浮色卡标注、涂装工序与 AI 涂装效果图。";
  const ogImage =
    snapshot && snapshot.imageBase64
      ? `${site}/api/share?id=${encodeURIComponent(snapshot.id)}&raw=1`
      : `${site}/og-image.png`;
  const canonical = snapshot
    ? `${site}/s/${encodeURIComponent(snapshot.id)}`
    : `${site}/`;
  const swatches = Array.isArray(snapshot?.swatches) ? snapshot.swatches : [];

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <link rel="canonical" href="${escapeHtml(canonical)}" />

  <!-- Open Graph (微信 / Telegram / Discord / Facebook / 飞书) -->
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="GK-Mixer 模型调色实验室" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:url" content="${escapeHtml(canonical)}" />
  <meta property="og:image" content="${escapeHtml(ogImage)}" />
  <meta property="og:image:secure_url" content="${escapeHtml(ogImage)}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:type" content="${escapeHtml(snapshot?.mimeType || "image/jpeg")}" />

  <!-- WeChat / QQ / Schema.org itemprops -->
  <meta itemprop="name" content="${escapeHtml(title)}" />
  <meta itemprop="description" content="${escapeHtml(description)}" />
  <meta itemprop="image" content="${escapeHtml(ogImage)}" />

  <!-- X / Twitter Large Card -->
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(title)}" />
  <meta name="twitter:description" content="${escapeHtml(description)}" />
  <meta name="twitter:image" content="${escapeHtml(ogImage)}" />

  <style>
    :root { color-scheme: light; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      font-family: "Plus Jakarta Sans", ui-sans-serif, system-ui, -apple-system, "PingFang SC", "Noto Sans SC", "Segoe UI", sans-serif;
      background-color: #f8fafc;
      background-image:
        linear-gradient(to right, rgba(15, 23, 42, 0.05) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(15, 23, 42, 0.05) 1px, transparent 1px);
      background-size: 24px 24px;
      color: #0f172a;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    .shell {
      width: min(860px, 100%);
      background: #ffffff;
      border: 1.5px solid #0f172a;
      border-radius: 6px;
      box-shadow: 3px 3px 0 #0f172a;
      overflow: hidden;
    }
    .topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 13px 20px;
      border-bottom: 1px dashed #94a3b8;
      background: #f4f7fb;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
      font-weight: 900;
      font-size: 15px;
      letter-spacing: 0.02em;
    }
    .badge {
      font-size: 11px;
      font-weight: 800;
      padding: 3px 9px;
      border-radius: 4px;
      border: 1.5px solid #0f172a;
      box-shadow: 2px 2px 0 #0f172a;
      background: #2563eb;
      color: #fff;
      letter-spacing: 0.02em;
    }
    .stage {
      background-color: #f1f5f9;
      background-image:
        linear-gradient(to right, rgba(15, 23, 42, 0.04) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(15, 23, 42, 0.04) 1px, transparent 1px);
      background-size: 24px 24px;
      padding: 18px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .stage img {
      display: block;
      width: 100%;
      max-height: 620px;
      object-fit: contain;
      border: 1.5px solid #0f172a;
      border-radius: 4px;
      background: #0f172a;
    }
    .content {
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    h1 {
      margin: 0;
      font-size: clamp(18px, 3vw, 24px);
      font-weight: 900;
      line-height: 1.25;
      color: #0f172a;
    }
    .sub {
      margin: 0;
      font-size: 13px;
      line-height: 1.6;
      color: #475569;
    }
    .swatches {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .swatch {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      border: 1px solid #cbd5e1;
      border-radius: 4px;
      background: #f8fafc;
      padding: 4px 8px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 11px;
      font-weight: 700;
    }
    .dot {
      width: 12px;
      height: 12px;
      border-radius: 2px;
      border: 1px solid rgba(15,23,42,0.28);
      display: inline-block;
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding-top: 12px;
      border-top: 1px dashed #94a3b8;
    }
    .features {
      font-size: 12px;
      color: #64748b;
      font-weight: 600;
    }
    .cta {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      text-decoration: none;
      background: #2563eb;
      color: #ffffff;
      padding: 10px 20px;
      font-size: 13px;
      font-weight: 800;
      border: 1.5px solid #0f172a;
      border-radius: 5px;
      box-shadow: 2px 2px 0 #0f172a;
      transition: transform 0.12s ease, box-shadow 0.12s ease, opacity 0.12s ease;
    }
    .cta:hover {
      opacity: 0.94;
      transform: translate(1px, 1px);
      box-shadow: 1px 1px 0 #0f172a;
    }
    .expired {
      font-size: 12px;
      color: #b45309;
      background: #fef3c7;
      border: 1px solid #f59e0b;
      padding: 8px 12px;
    }
  </style>
</head>
<body>
  <main class="shell">
    <header class="topbar">
      <div class="brand">
        <span>GK-Mixer</span>
        <span class="badge">${escapeHtml(kindLabel)}</span>
      </div>
      <span style="font-size:12px;color:#78716c;font-weight:700;">模型调色 · 工序色卡 · AI 涂装</span>
    </header>

    <div class="stage">
      <img src="${escapeHtml(ogImage)}" alt="${escapeHtml(title)}" width="1200" height="630" />
    </div>

    <section class="content">
      ${
        !snapshot
          ? `<div class="expired">该作品分享链接已过期或不存在，你仍可直接进入 GK-Mixer 免费体验全部调色与涂装工具。</div>`
          : ""
      }
      <h1>${escapeHtml(snapshot?.title || "GK-Mixer 模型喷涂调色 & AI 涂装实验室")}</h1>
      <p class="sub">${escapeHtml(description)}</p>
      ${
        swatches.length > 0
          ? `<div class="swatches">${swatches
              .map(
                (hex) =>
                  `<span class="swatch"><span class="dot" style="background:${escapeHtml(hex)}"></span>${escapeHtml(hex)}</span>`
              )
              .join("")}</div>`
          : ""
      }
      <div class="actions">
        <span class="features">物理颜料混色 · 全品牌漆库匹配 · 悬浮色卡导出 · AI 涂装润色</span>
        <a class="cta" href="${escapeHtml(site)}/">免费打开 GK-Mixer 工作台 →</a>
      </div>
    </section>
  </main>
</body>
</html>`;
}

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const id = context.params?.id || "";
  const snapshot = await getShareSnapshot(context.env, id);
  const html = renderShareLandingHtml(snapshot, url.origin);
  return new Response(html, {
    status: snapshot ? 200 : 404,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": snapshot ? "public, max-age=1800" : "no-store",
    },
  });
}

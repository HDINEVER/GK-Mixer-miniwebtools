/**
 * API 路由：POST /api/ai-render
 * 支持两种模式：
 * 1. 官方 Seedream 通道 (channel: "official") —— 校验通行证点数、调用火山方舟 Seedream，失败自动退点
 * 2. 自带 API 通道 (channel: "byok") —— 无状态解决浏览器 CORS，0 点数扣费，支持火山豆包 / Gemini / OpenAI / 兼容中转站
 */
import { processAiRenderRequest } from "../_lib/aiStudio.js";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function onRequest(context) {
  const { request, env } = context;

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  if (request.method !== "POST") {
    return new Response(JSON.stringify({ ok: false, error: "Method not allowed" }), {
      status: 405,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json; charset=utf-8" },
    });
  }

  const clientIp =
    request.headers.get("CF-Connecting-IP") ||
    request.headers.get("X-Forwarded-For")?.split(",")[0]?.trim() ||
    "unknown";

  const SAFE_STYLE_REF_RE = /^\/ai-style-(?:refs|thumbs)\/[a-zA-Z0-9._-]+\.(jpg|jpeg|png|webp)$/i;

  const loadStaticAsset = async (assetPath) => {
    if (!SAFE_STYLE_REF_RE.test(assetPath)) return null;

    // 1. For private `/ai-style-refs/*`, prefer private Cloudflare R2 bucket first
    if (
      assetPath.startsWith("/ai-style-refs/") &&
      env &&
      env.STYLE_REFS_R2 &&
      typeof env.STYLE_REFS_R2.get === "function"
    ) {
      const fileName = assetPath.replace(/^\/ai-style-refs\//, "");
      try {
        let obj = await env.STYLE_REFS_R2.get(fileName);
        if (!obj) {
          obj = await env.STYLE_REFS_R2.get(`ai-style-refs/${fileName}`);
        }
        if (obj) {
          const buffer = await obj.arrayBuffer();
          if (buffer && buffer.byteLength > 0) {
            const lower = fileName.toLowerCase();
            const mimeType =
              obj.httpMetadata?.contentType ||
              (lower.endsWith(".png")
                ? "image/png"
                : lower.endsWith(".webp")
                ? "image/webp"
                : "image/jpeg");
            return { buffer, mimeType };
          }
        }
      } catch {
        // Fallback to static ASSETS if R2 lookup fails transiently
      }
    }

    // 2. Fallback to Cloudflare static ASSETS / local dev
    const assetUrl = new URL(assetPath, request.url);
    const resp =
      env && env.ASSETS && typeof env.ASSETS.fetch === "function"
        ? await env.ASSETS.fetch(assetUrl)
        : await fetch(assetUrl.toString());
    if (!resp || !resp.ok) return null;
    const contentType = String(resp.headers.get("content-type") || "").toLowerCase();
    // Guard against SPA index.html fallback when image asset does not exist yet
    if (!contentType.startsWith("image/")) return null;
    const buffer = await resp.arrayBuffer();
    if (!buffer || buffer.byteLength === 0) return null;
    return { buffer, mimeType: contentType };
  };

  try {
    const body = await request.json();
    const result = await processAiRenderRequest(env, body, clientIp, { loadStaticAsset });
    return new Response(JSON.stringify(result), {
      status: 200,
      headers: {
        ...CORS_HEADERS,
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    const status =
      err?.code === "INSUFFICIENT_CREDITS"
        ? 402
        : err?.code === "OFFICIAL_NOT_CONFIGURED"
        ? 503
        : 400;
    return new Response(
      JSON.stringify({
        ok: false,
        code: err?.code || "RENDER_FAILED",
        error: err?.message || "AI 图像生成失败，请稍后重试",
        wallet: err?.wallet || undefined,
      }),
      {
        status,
        headers: {
          ...CORS_HEADERS,
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
        },
      }
    );
  }
}

/**
 * API 路由：
 * - POST /api/share：保存作品分享预览图（AI 渲染图 / 项目名片工序图 / 色卡标注图），返回带 Open Graph 预览的站内短链 /s/:id，并为首次分享的通行证发放一次性 +5 灵感点。
 * - GET  /api/share?id=<id>&raw=1：直接输出 1200×630 OG 预览图片二进制流（供微信 / X / Telegram / Discord 抓取卡片封面）。
 */
import {
  createShareSnapshot,
  decodeBase64Bytes,
  getShareSnapshot,
} from "../_lib/aiStudio.js";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (request.method === "GET") {
    const id = url.searchParams.get("id") || "";
    const raw = url.searchParams.get("raw") === "1";
    const snapshot = await getShareSnapshot(env, id);

    if (!snapshot) {
      return new Response("Share not found", { status: 404, headers: CORS_HEADERS });
    }

    if (raw) {
      if (!snapshot.imageBase64) {
        return Response.redirect(`${url.origin}/og-image.png`, 302);
      }
      const bytes = decodeBase64Bytes(snapshot.imageBase64);
      return new Response(bytes, {
        status: 200,
        headers: {
          ...CORS_HEADERS,
          "Content-Type": snapshot.mimeType || "image/jpeg",
          "Cache-Control": "public, max-age=604800, immutable",
        },
      });
    }

    return new Response(
      JSON.stringify({
        ok: true,
        id: snapshot.id,
        kind: snapshot.kind,
        title: snapshot.title,
        subtitle: snapshot.subtitle,
        swatches: snapshot.swatches || [],
        createdAt: snapshot.createdAt,
        ogImageUrl: snapshot.imageBase64
          ? `${url.origin}/api/share?id=${snapshot.id}&raw=1`
          : `${url.origin}/og-image.png`,
      }),
      {
        status: 200,
        headers: {
          ...CORS_HEADERS,
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "public, max-age=300",
        },
      }
    );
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

  try {
    const body = await request.json();
    const result = await createShareSnapshot(env, body, clientIp, url.origin);
    return new Response(JSON.stringify(result), {
      status: 200,
      headers: {
        ...CORS_HEADERS,
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: err?.message || "创建分享链接失败",
      }),
      {
        status: 400,
        headers: {
          ...CORS_HEADERS,
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
        },
      }
    );
  }
}

/**
 * API 路由：GET /api/afdian-sponsors
 * 拉取爱发电创作者赞助者名单（通过 Cloudflare KV 缓存 1 小时），用于站内「发电鸣谢墙」。
 */
import { fetchAfdianSponsors } from "../_lib/aiStudio.js";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function onRequest(context) {
  const { request, env } = context;

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  if (request.method !== "GET") {
    return new Response(JSON.stringify({ ok: false, error: "Method not allowed" }), {
      status: 405,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json; charset=utf-8" },
    });
  }

  try {
    const result = await fetchAfdianSponsors(env);
    return new Response(JSON.stringify(result), {
      status: 200,
      headers: {
        ...CORS_HEADERS,
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "public, max-age=300",
      },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({
        ok: true,
        configured: false,
        totalCount: 0,
        sponsors: [],
        error: err?.message || "加载发电鸣谢失败",
      }),
      {
        status: 200,
        headers: {
          ...CORS_HEADERS,
          "Content-Type": "application/json; charset=utf-8",
        },
      }
    );
  }
}

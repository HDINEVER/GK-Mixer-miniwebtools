/**
 * API 路由：POST /api/ai-pose-coach
 * 基于 Gemini Helium 视觉分析，对高达/GK/机甲站尸照进行 6 层摆拍语法诊断，
 * 或对已生成的新姿势图进行骨骼/空间拆解，输出归一化坐标 JSON 与掰关节清单。
 * 官方通道按次扣点（默认 1 点），异常自动退回；支持自带 API 0 点透传。
 */
import { processPoseCoachRequest } from "../_lib/aiStudio.js";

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

  try {
    const body = await request.json();
    const result = await processPoseCoachRequest(env, body, clientIp);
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
        code: err?.code || "POSE_COACH_FAILED",
        error: err?.message || "摆拍视觉诊断失败，请稍后重试",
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

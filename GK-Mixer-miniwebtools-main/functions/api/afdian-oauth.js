/**
 * API 路由：GET /api/afdian-oauth
 * - ?action=start&passkey=GKM-xxxx -> 跳转至爱发电 OAuth2 授权登录页
 * - ?code=...&state=...           -> 爱发电授权回调，绑定/恢复通行证并跳回主站
 */
import { completeAfdianOAuth, startAfdianOAuth } from "../_lib/aiStudio.js";

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const action = url.searchParams.get("action") || "";
  const code = url.searchParams.get("code") || "";
  const state = url.searchParams.get("state") || "";
  const clientIp =
    request.headers.get("CF-Connecting-IP") ||
    request.headers.get("X-Forwarded-For")?.split(",")[0]?.trim() ||
    "unknown";

  try {
    if (action === "start") {
      const passkey = url.searchParams.get("passkey") || "";
      const redirectUrl = await startAfdianOAuth(env, passkey, url.origin);
      return Response.redirect(redirectUrl, 302);
    }

    if (code && state) {
      const result = await completeAfdianOAuth(env, code, state, url.origin, clientIp);
      const backUrl = new URL(url.origin);
      backUrl.searchParams.set("afdian_passkey", result.passkey);
      backUrl.searchParams.set("afdian_bound", result.newlyBound ? "new" : "sync");
      return Response.redirect(backUrl.toString(), 302);
    }

    return new Response("Missing OAuth2 parameters", { status: 400 });
  } catch (err) {
    const failUrl = new URL(url.origin);
    failUrl.searchParams.set("afdian_oauth_err", String(err?.message || "爱发电登录失败").slice(0, 120));
    return Response.redirect(failUrl.toString(), 302);
  }
}

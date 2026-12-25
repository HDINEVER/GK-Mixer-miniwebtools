/**
 * GK-Mixer AI 涂装与模拟上色精修网关 + 轻量通行证点数账本
 * 同时兼容 Cloudflare Pages Functions (Web Crypto / Fetch) 与本地 Vite Node 中间件。
 */

export const DEFAULT_ARK_BASE_URL = "https://ark.cn-beijing.volces.com/api/v3";
export const DEFAULT_ARK_MODEL = "doubao-seedream-5-5-261028";
export const DEFAULT_QUICKROUTER_BASE_URL = "https://api.quickrouter.ai";
export const DEFAULT_QUICKROUTER_MODEL = "gemini-3.1-flash-image";
export const DEFAULT_QUICKROUTER_VISION_MODEL = "gemini-helium";
export const COST_PER_POSE_COACH = 1;
export const DEFAULT_AFDIAN_USER_ID = "8ca6ef6efad511eca82152540025c377";
export const DEFAULT_AFDIAN_API_BASE_URL = "https://ifdian.net/api/open";
export const DEFAULT_AFDIAN_HOME_URL = "https://ifdian.net/a/hdinever";
export const FREE_TRIAL_CREDITS = 0;
export const SHARE_REWARD_CREDITS = 5;

export const OFFICIAL_QUICKROUTER_MODELS = {
  "gemini-3.1-flash-image": {
    key: "gemini-3.1-flash-image",
    provider: "quickrouter",
    protocol: "gemini-v1beta",
    defaultModelId: "gemini-3.1-flash-image",
    label: "Gemini 3.1 Flash",
    cost1k: 5,
    cost2k: 7,
    supportsTransparent: false,
  },
  "gemini-3.1-flash-image-preview": {
    key: "gemini-3.1-flash-image-preview",
    provider: "quickrouter",
    protocol: "gemini-v1beta",
    defaultModelId: "gemini-3.1-flash-image-preview",
    label: "Gemini 3.1 Flash Preview",
    cost1k: 5,
    cost2k: 7,
    supportsTransparent: false,
  },
  "gemini-nano-banana-3": {
    key: "gemini-nano-banana-3",
    provider: "quickrouter",
    protocol: "gemini-v1beta",
    defaultModelId: "gemini-nano-banana-3",
    label: "Nano Banana 3",
    cost1k: 7,
    cost2k: 10,
    supportsTransparent: true,
  },
  "gemini-nano-banana-2.1": {
    key: "gemini-nano-banana-2.1",
    provider: "quickrouter",
    protocol: "gemini-v1beta",
    defaultModelId: "gemini-nano-banana-2.1",
    label: "Nano Banana 2.1",
    cost1k: 5,
    cost2k: 7,
    supportsTransparent: false,
  },
  "gemini-3-pro-image": {
    key: "gemini-3-pro-image",
    provider: "quickrouter",
    protocol: "gemini-v1beta",
    defaultModelId: "gemini-3-pro-image",
    label: "Gemini 3 Pro Image",
    cost1k: 10,
    cost2k: 15,
    supportsTransparent: false,
  },
  "gpt-image-2.6-sunburst": {
    key: "gpt-image-2.6-sunburst",
    provider: "quickrouter",
    protocol: "openai-gpt-image",
    defaultModelId: "gpt-image-2.6-sunburst",
    label: "GPT Image 2.6 Sunburst",
    cost1k: 8,
    cost2k: 14,
    supportsTransparent: true,
  },
  "gpt-image-2.6-flare": {
    key: "gpt-image-2.6-flare",
    provider: "quickrouter",
    protocol: "openai-gpt-image",
    defaultModelId: "gpt-image-2.6-flare",
    label: "GPT Image 2.6 Flare",
    cost1k: 5,
    cost2k: 8,
    supportsTransparent: true,
  },
  "grok-imagine-image": {
    key: "grok-imagine-image",
    provider: "quickrouter",
    protocol: "openai-grok",
    defaultModelId: "grok-imagine-image",
    label: "Grok Imagine",
    cost1k: 3,
    cost2k: 4,
    supportsTransparent: false,
  },
  "qwen-image-3.0-pro": {
    key: "qwen-image-3.0-pro",
    provider: "quickrouter",
    protocol: "openai-qwen",
    defaultModelId: "qwen-image-3.0-pro",
    label: "Qwen Image 3.0 Pro",
    cost1k: 5,
    cost2k: 9,
    supportsTransparent: false,
  },
};

export const OFFICIAL_ARK_MODELS = {
  "seedream-5.5": {
    key: "seedream-5.5",
    provider: "ark",
    protocol: "ark-seedream",
    defaultModelId: "doubao-seedream-5-5-261028",
    label: "Seedream 5.5",
    cost1k: 4,
    cost2k: 6,
    supportsTransparent: true,
  },
  "seedream-5.0-pro": {
    key: "seedream-5.0-pro",
    provider: "ark",
    protocol: "ark-seedream",
    defaultModelId: "doubao-seedream-5-0-pro-260628",
    label: "Seedream 5.0 Pro",
    cost1k: 8,
    cost2k: 12,
    supportsTransparent: false,
  },
};

export const OFFICIAL_MODELS = {
  ...OFFICIAL_QUICKROUTER_MODELS,
  ...OFFICIAL_ARK_MODELS,
};

export const COST_PER_RENDER_1K = OFFICIAL_QUICKROUTER_MODELS["gemini-3.1-flash-image"].cost1k;
export const COST_PER_RENDER_2K = OFFICIAL_QUICKROUTER_MODELS["gemini-3.1-flash-image"].cost2k;
export const COST_PER_RENDER = COST_PER_RENDER_2K;

export function resolveOfficialRenderSpec(rawModelKey, rawSize, env) {
  const defaultKey =
    env && env.QUICKROUTER_API_KEY
      ? DEFAULT_QUICKROUTER_MODEL
      : "seedream-5.5";
  const normalizedModel = String(rawModelKey || defaultKey).trim().toLowerCase();

  let modelMeta = OFFICIAL_MODELS[normalizedModel];
  if (!modelMeta) {
    if (normalizedModel.includes("5-0") || normalizedModel.includes("5.0")) {
      modelMeta = OFFICIAL_ARK_MODELS["seedream-5.0-pro"];
    } else if (normalizedModel.includes("5-5") || normalizedModel.includes("5.5") || normalizedModel.includes("seedream")) {
      modelMeta = OFFICIAL_ARK_MODELS["seedream-5.5"];
    } else {
      modelMeta = OFFICIAL_MODELS[defaultKey];
    }
  }

  let modelId = modelMeta.defaultModelId;
  if (modelMeta.key === "seedream-5.5") {
    modelId =
      (env && env.ARK_MODEL_55) ||
      (env && env.ARK_SEEDREAM_MODEL && /5-5|5\.5/i.test(env.ARK_SEEDREAM_MODEL)
        ? env.ARK_SEEDREAM_MODEL
        : modelMeta.defaultModelId);
  } else if (modelMeta.key === "seedream-5.0-pro") {
    modelId = (env && env.ARK_MODEL_50_PRO) || modelMeta.defaultModelId;
  }

  const normalizedSize = String(rawSize || "2K").trim().toUpperCase();
  const is1K = normalizedSize === "1K" || normalizedSize === "1080P";
  return {
    key: modelMeta.key,
    provider: modelMeta.provider,
    protocol: modelMeta.protocol,
    modelId,
    modelLabel: modelMeta.label,
    size: is1K ? "1K" : "2K",
    sizeLabel: is1K ? "1080p" : "2K",
    cost: is1K ? modelMeta.cost1k : modelMeta.cost2k,
    supportsTransparent: modelMeta.supportsTransparent,
  };
}

export function resolveRenderQuality(rawSize) {
  const normalized = String(rawSize || "2K").trim().toUpperCase();
  if (normalized === "1K" || normalized === "1080P") {
    return { size: "1K", cost: COST_PER_RENDER_1K, label: "1080p" };
  }
  return { size: "2K", cost: COST_PER_RENDER_2K, label: "2K" };
}

// Local / fallback in-memory store when Cloudflare KV (AI_CREDITS_KV) is not yet bound
const memoryStore = new Map();

function getCrypto() {
  if (typeof globalThis.crypto !== "undefined" && globalThis.crypto.subtle) {
    return globalThis.crypto;
  }
  throw new Error("Web Crypto API unavailable in current runtime");
}

function bytesToHex(bytes) {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  if (typeof Buffer !== "undefined") {
    return Buffer.from(bytes).toString("base64");
  }
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64ToUint8Array(b64) {
  if (typeof Buffer !== "undefined") {
    return new Uint8Array(Buffer.from(b64, "base64"));
  }
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

export async function hmacHex(secret, message) {
  const cryptoObj = getCrypto();
  const enc = new TextEncoder();
  const key = await cryptoObj.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await cryptoObj.subtle.sign("HMAC", key, enc.encode(message));
  return bytesToHex(new Uint8Array(sig)).toUpperCase();
}

async function sha256Short(text) {
  const cryptoObj = getCrypto();
  const digest = await cryptoObj.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text)
  );
  return bytesToHex(new Uint8Array(digest)).slice(0, 16);
}

/**
 * Pure-JS RFC-1321 MD5 (UTF-8 -> 32-char lowercase hex).
 * Works identically in Cloudflare Pages Functions, Workers, and Node.js Vite dev.
 */
export function md5Hex(input) {
  const bytes = new TextEncoder().encode(String(input ?? ""));
  const bitLen = bytes.length * 8;
  const paddedLen = (((bytes.length + 8) >> 6) + 1) << 6;
  const buf = new Uint8Array(paddedLen);
  buf.set(bytes);
  buf[bytes.length] = 0x80;
  const view = new DataView(buf.buffer);
  view.setUint32(paddedLen - 8, bitLen >>> 0, true);
  view.setUint32(paddedLen - 4, Math.floor(bitLen / 0x100000000) >>> 0, true);

  let a0 = 0x67452301;
  let b0 = 0xefcdab89;
  let c0 = 0x98badcfe;
  let d0 = 0x10325476;

  const S = [
    7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
    5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
    6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
  ];
  const K = new Uint32Array(64);
  for (let i = 0; i < 64; i++) {
    K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000) >>> 0;
  }

  for (let offset = 0; offset < paddedLen; offset += 64) {
    const M = new Uint32Array(16);
    for (let j = 0; j < 16; j++) {
      M[j] = view.getUint32(offset + j * 4, true);
    }
    let A = a0;
    let B = b0;
    let C = c0;
    let D = d0;
    for (let i = 0; i < 64; i++) {
      let F = 0;
      let g = 0;
      if (i < 16) {
        F = (B & C) | (~B & D);
        g = i;
      } else if (i < 32) {
        F = (D & B) | (~D & C);
        g = (5 * i + 1) % 16;
      } else if (i < 48) {
        F = B ^ C ^ D;
        g = (3 * i + 5) % 16;
      } else {
        F = C ^ (B | ~D);
        g = (7 * i) % 16;
      }
      const temp = (A + F + K[i] + M[g]) >>> 0;
      const rot = (temp << S[i]) | (temp >>> (32 - S[i]));
      A = D;
      D = C;
      C = B;
      B = (B + rot) >>> 0;
    }
    a0 = (a0 + A) >>> 0;
    b0 = (b0 + B) >>> 0;
    c0 = (c0 + C) >>> 0;
    d0 = (d0 + D) >>> 0;
  }

  const out = new Uint8Array(16);
  const outView = new DataView(out.buffer);
  outView.setUint32(0, a0, true);
  outView.setUint32(4, b0, true);
  outView.setUint32(8, c0, true);
  outView.setUint32(12, d0, true);
  return bytesToHex(out);
}

// ==========================================
// KV / Memory Storage Abstraction
// ==========================================
async function storeGetJson(env, key) {
  const kv = env && env.AI_CREDITS_KV;
  if (kv && typeof kv.get === "function") {
    const raw = await kv.get(key);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }
  return memoryStore.get(key) || null;
}

async function storePutJson(env, key, value, ttlSeconds) {
  const kv = env && env.AI_CREDITS_KV;
  if (kv && typeof kv.put === "function") {
    const opts = ttlSeconds ? { expirationTtl: ttlSeconds } : undefined;
    await kv.put(key, JSON.stringify(value), opts);
    return;
  }
  memoryStore.set(key, value);
}

async function storeDelete(env, key) {
  const kv = env && env.AI_CREDITS_KV;
  if (kv && typeof kv.delete === "function") {
    await kv.delete(key);
    return;
  }
  memoryStore.delete(key);
}

function randomTokenHex(bytesLen = 16) {
  const bytes = new Uint8Array(bytesLen);
  getCrypto().getRandomValues(bytes);
  return bytesToHex(bytes);
}

export function normalizePasskey(raw) {
  const cleaned = String(raw || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, "");
  if (!/^GKM-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(cleaned)) {
    return null;
  }
  return cleaned;
}

export function isAdminUnlimitedPasskey(env, validKey) {
  if (!validKey || !env || !env.ADMIN_UNLIMITED_PASSKEYS) return false;
  const configured = String(env.ADMIN_UNLIMITED_PASSKEYS)
    .split(/[\s,;]+/)
    .map((s) => normalizePasskey(s))
    .filter(Boolean);
  return configured.includes(validKey);
}

export async function getOrInitWallet(env, passkey, clientIp = "unknown") {
  const validKey = normalizePasskey(passkey);
  if (!validKey) {
    throw new Error("无效的通行证密钥格式");
  }
  if (isAdminUnlimitedPasskey(env, validKey)) {
    return {
      passkey: validKey,
      credits: 999999,
      totalPurchased: 0,
      totalUsed: 0,
      trialGranted: false,
      isAdmin: true,
      unlimited: true,
      updatedAt: Date.now(),
    };
  }
  const storageKey = `wallet:${validKey}`;
  const existing = await storeGetJson(env, storageKey);
  if (existing && typeof existing.credits === "number") {
    return existing;
  }

  // New passkeys start at 0 credits to eliminate IP/incognito farming;
  // users can claim a one-time +5 credit bonus by generating a site share link,
  // or redeem a 0-yuan starter / paid CDK code.
  const initialCredits = FREE_TRIAL_CREDITS;

  const wallet = {
    passkey: validKey,
    credits: initialCredits,
    totalPurchased: 0,
    totalUsed: 0,
    trialGranted: initialCredits > 0,
    shareRewardClaimed: false,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  await storePutJson(env, storageKey, wallet);
  return wallet;
}

/**
 * 站内作品分享一次性奖励（每个通行证终身 1 次 +5 点，同公网 IP 30 天内最多 2 次防刷）
 */
export async function claimShareReward(env, passkey, clientIp = "unknown") {
  const wallet = await getOrInitWallet(env, passkey, clientIp);
  if (wallet.unlimited) {
    return {
      rewardGranted: false,
      alreadyClaimed: true,
      addedPoints: 0,
      reason: "admin_unlimited",
      wallet,
    };
  }
  if (wallet.shareRewardClaimed) {
    return {
      rewardGranted: false,
      alreadyClaimed: true,
      addedPoints: 0,
      reason: "already_claimed",
      wallet,
    };
  }

  // Per-IP anti-abuse rate cap (max 2 share rewards per IP per 30 days)
  if (clientIp && clientIp !== "unknown" && clientIp !== "127.0.0.1") {
    const ipHash = await sha256Short(`share-reward-ip:${clientIp}`);
    const ipKey = `share_reward_ip:${ipHash}`;
    const ipRecord = (await storeGetJson(env, ipKey)) || { count: 0 };
    if (ipRecord.count >= 2) {
      return {
        rewardGranted: false,
        alreadyClaimed: false,
        addedPoints: 0,
        reason: "ip_limit_reached",
        wallet,
      };
    }
    await storePutJson(
      env,
      ipKey,
      { count: ipRecord.count + 1, updatedAt: Date.now() },
      60 * 60 * 24 * 30
    );
  }

  const updated = {
    ...wallet,
    credits: wallet.credits + SHARE_REWARD_CREDITS,
    shareRewardClaimed: true,
    shareRewardAt: Date.now(),
    updatedAt: Date.now(),
  };
  await storePutJson(env, `wallet:${wallet.passkey}`, updated);
  return {
    rewardGranted: true,
    alreadyClaimed: false,
    addedPoints: SHARE_REWARD_CREDITS,
    reason: "granted",
    wallet: updated,
  };
}

function generateShareId(len = 9) {
  const alphabet = "23456789abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ";
  const bytes = new Uint8Array(len);
  getCrypto().getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < len; i++) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

const VALID_SHARE_KINDS = new Set(["ai_render", "project_poster", "swatch_card"]);
const SHARE_TTL_SECONDS = 60 * 60 * 24 * 90; // 90 days

export async function createShareSnapshot(env, body, clientIp = "unknown", siteOrigin = "") {
  const rawKind = String(body?.kind || "swatch_card").trim();
  const kind = VALID_SHARE_KINDS.has(rawKind) ? rawKind : "swatch_card";
  const title = String(body?.title || "GK-Mixer 涂装配色作品").trim().slice(0, 80);
  const subtitle = String(
    body?.subtitle || "模型喷涂调色模拟 · 悬浮色卡标注 · AI 涂装效果预览"
  )
    .trim()
    .slice(0, 160);
  const rawImage = String(body?.imageDataUrl || "").trim();
  const swatches = Array.isArray(body?.swatches)
    ? body.swatches
        .map((s) => String(s || "").trim())
        .filter((s) => /^#[0-9A-Fa-f]{6}$/.test(s))
        .slice(0, 8)
    : [];

  let mimeType = "";
  let imageBase64 = "";
  if (rawImage) {
    const parsed = parseDataUri(rawImage);
    // Cap payload to ~700KB base64 so KV writes stay fast and well under limits
    if (parsed.base64.length > 950_000) {
      throw new Error("分享预览图体积过大，请重试");
    }
    mimeType = parsed.mimeType;
    imageBase64 = parsed.base64;
  }

  const shareId = generateShareId(9);
  const record = {
    id: shareId,
    kind,
    title,
    subtitle,
    swatches,
    mimeType,
    imageBase64,
    createdAt: Date.now(),
  };

  await storePutJson(env, `share:${shareId}`, record, SHARE_TTL_SECONDS);

  let reward = {
    rewardGranted: false,
    alreadyClaimed: false,
    addedPoints: 0,
    reason: "no_passkey",
    wallet: null,
  };
  const validPasskey = normalizePasskey(body?.passkey);
  if (validPasskey) {
    reward = await claimShareReward(env, validPasskey, clientIp);
  }

  const cleanOrigin = String(siteOrigin || "https://gk-colormixer.com.hdinever.top").replace(
    /\/+$/,
    ""
  );
  return {
    ok: true,
    shareId,
    shareUrl: `${cleanOrigin}/s/${shareId}`,
    ogImageUrl: imageBase64
      ? `${cleanOrigin}/api/share?id=${shareId}&raw=1`
      : `${cleanOrigin}/og-image.png`,
    rewardGranted: reward.rewardGranted,
    alreadyClaimed: reward.alreadyClaimed,
    addedPoints: reward.addedPoints,
    rewardReason: reward.reason,
    wallet: reward.wallet || undefined,
  };
}

export async function getShareSnapshot(env, rawId) {
  const cleanId = String(rawId || "").trim().replace(/[^a-zA-Z0-9_-]/g, "");
  if (!cleanId || cleanId.length < 4 || cleanId.length > 32) return null;
  return storeGetJson(env, `share:${cleanId}`);
}

export function decodeBase64Bytes(b64) {
  return base64ToUint8Array(b64);
}

export async function deductWalletCredits(env, passkey, amount, clientIp) {
  const wallet = await getOrInitWallet(env, passkey, clientIp);
  if (wallet.unlimited) {
    return { ok: true, wallet };
  }
  if (wallet.credits < amount) {
    return { ok: false, wallet };
  }
  const updated = {
    ...wallet,
    credits: wallet.credits - amount,
    totalUsed: (wallet.totalUsed || 0) + amount,
    updatedAt: Date.now(),
  };
  await storePutJson(env, `wallet:${wallet.passkey}`, updated);
  return { ok: true, wallet: updated };
}

export async function refundWalletCredits(env, passkey, amount) {
  const validKey = normalizePasskey(passkey);
  if (!validKey) return null;
  if (isAdminUnlimitedPasskey(env, validKey)) {
    return getOrInitWallet(env, validKey);
  }
  const existing = await storeGetJson(env, `wallet:${validKey}`);
  if (!existing) return null;
  const updated = {
    ...existing,
    credits: existing.credits + amount,
    totalUsed: Math.max(0, (existing.totalUsed || 0) - amount),
    updatedAt: Date.now(),
  };
  await storePutJson(env, `wallet:${validKey}`, updated);
  return updated;
}

/**
 * 核销加密签名充值码：格式 GKM-<POINTS>-<NONCE8>-<SIG10>
 * 使用 scripts/generate-redeem-codes.mjs 与相同的 CREDITS_SIGNING_SECRET 离线批量签发，无需预写数据库！
 */
export async function redeemSignedCode(env, passkey, rawCode, clientIp) {
  const secret = (env && env.CREDITS_SIGNING_SECRET) || "";
  if (!secret) {
    throw new Error("服务端尚未配置 CREDITS_SIGNING_SECRET 充值签名密钥");
  }

  const code = String(rawCode || "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "");
  const match = code.match(/^GKM-(\d{1,6})-([A-Z0-9]{6,12})-([A-F0-9]{10,16})$/);
  if (!match) {
    throw new Error("兑换码格式不正确（示例：GKM-100-8F3K92AB-E49C10B27A）");
  }

  const points = parseInt(match[1], 10);
  const nonce = match[2];
  const providedSig = match[3];

  if (!Number.isFinite(points) || points <= 0 || points > 100000) {
    throw new Error("兑换码面额无效");
  }

  const expectedFullSig = await hmacHex(secret, `GKM-CDK:v1:${points}:${nonce}`);
  const expectedSig = expectedFullSig.slice(0, providedSig.length);
  if (expectedSig !== providedSig) {
    throw new Error("兑换码无效或校验未通过，请检查是否输错字符");
  }

  const usedKey = `cdk_used:${nonce}`;
  const alreadyUsed = await storeGetJson(env, usedKey);
  if (alreadyUsed) {
    throw new Error("该兑换码已被使用过，不可重复核销");
  }

  const wallet = await getOrInitWallet(env, passkey, clientIp);
  await storePutJson(env, usedKey, {
    nonce,
    points,
    redeemedBy: wallet.passkey,
    redeemedAt: Date.now(),
  });

  const updatedWallet = {
    ...wallet,
    credits: wallet.credits + points,
    totalPurchased: (wallet.totalPurchased || 0) + points,
    updatedAt: Date.now(),
  };
  await storePutJson(env, `wallet:${wallet.passkey}`, updatedWallet);
  return { addedPoints: points, wallet: updatedWallet };
}

// ==========================================
// 爱发电 OpenAPI 订单号自助核销（方案 B：主动查单验真 + KV 防重放）
// ==========================================
function parsePlanPointsMap(raw) {
  if (!raw) return {};
  try {
    const obj = JSON.parse(String(raw));
    return obj && typeof obj === "object" ? obj : {};
  } catch {
    return {};
  }
}

function matchTierPointsByUnitYuan(yuan) {
  if (!Number.isFinite(yuan) || yuan <= 0) return 0;
  // Exact 5-tier matches (with small tolerance for coupon/discount rounding)
  if (Math.abs(yuan - 139) <= 2) return 1200;
  if (Math.abs(yuan - 69.9) <= 1.5) return 550;
  if (Math.abs(yuan - 29.9) <= 1) return 220;
  if (Math.abs(yuan - 15) <= 0.6) return 100;
  if (Math.abs(yuan - 9.9) <= 0.6) return 60;
  // Fallback for arbitrary custom sponsorship amount (~¥0.165/pt)
  return Math.max(5, Math.round(yuan / 0.165));
}

export function resolveAfdianOrderPoints(order, env) {
  const planMap = parsePlanPointsMap(env && env.AFDIAN_PLAN_POINTS_MAP);
  const skuDetails = Array.isArray(order?.sku_detail) ? order.sku_detail : [];

  // 1. Explicit SKU mapping if configured
  if (skuDetails.length > 0 && Object.keys(planMap).length > 0) {
    let skuSum = 0;
    let allMapped = true;
    for (const sku of skuDetails) {
      const skuId = String(sku?.sku_id || "").trim();
      const count = Math.max(1, parseInt(String(sku?.count || 1), 10) || 1);
      const pts = Number(planMap[skuId]);
      if (Number.isFinite(pts) && pts > 0) {
        skuSum += pts * count;
      } else {
        allMapped = false;
      }
    }
    if (allMapped && skuSum > 0) {
      return skuSum;
    }
  }

  // 2. Explicit plan_id mapping if configured
  const planId = String(order?.plan_id || "").trim();
  const monthCount = Math.max(1, parseInt(String(order?.month || 1), 10) || 1);
  if (planId && Number(planMap[planId]) > 0) {
    return Math.round(Number(planMap[planId]) * monthCount);
  }

  // 3. Zero-config amount-based tier resolution (uses show_amount first so coupons/discounts don't shortchange tier, falls back to total_amount)
  const showAmt = parseFloat(String(order?.show_amount || "0"));
  const totalAmt = parseFloat(String(order?.total_amount || "0"));
  const effectiveAmt = Number.isFinite(showAmt) && showAmt > 0 ? showAmt : totalAmt;
  if (!Number.isFinite(effectiveAmt) || effectiveAmt <= 0) {
    return 0;
  }

  // If multiple units bought (e.g. month > 1 or sku_detail count > 1), match per-unit tier
  const totalSkuCount = skuDetails.reduce(
    (sum, s) => sum + Math.max(1, parseInt(String(s?.count || 1), 10) || 1),
    0
  );
  const qty = totalSkuCount > 1 ? totalSkuCount : monthCount;
  if (qty > 1) {
    return matchTierPointsByUnitYuan(effectiveAmt / qty) * qty;
  }
  return matchTierPointsByUnitYuan(effectiveAmt);
}

export async function queryAfdianOrderByNo(env, outTradeNo) {
  const apiToken = String((env && env.AFDIAN_API_TOKEN) || "").trim();
  const userId = String((env && env.AFDIAN_USER_ID) || DEFAULT_AFDIAN_USER_ID).trim();
  if (!apiToken) {
    throw new Error("服务端尚未配置爱发电 AFDIAN_API_TOKEN，暂无法在线核验订单号");
  }
  if (!userId) {
    throw new Error("服务端尚未配置爱发电 AFDIAN_USER_ID");
  }

  const paramsStr = JSON.stringify({ out_trade_no: outTradeNo });
  const ts = Math.floor(Date.now() / 1000);
  const sign = md5Hex(`${apiToken}params${paramsStr}ts${ts}user_id${userId}`);
  const payload = JSON.stringify({
    user_id: userId,
    params: paramsStr,
    ts,
    sign,
  });

  const primaryBase = String(
    (env && env.AFDIAN_API_BASE_URL) || DEFAULT_AFDIAN_API_BASE_URL
  ).replace(/\/+$/, "");
  const endpoints = [
    `${primaryBase}/query-order`,
    primaryBase.includes("ifdian.net")
      ? "https://afdian.com/api/open/query-order"
      : "https://ifdian.net/api/open/query-order",
  ];

  let lastErr = null;
  for (const endpoint of endpoints) {
    try {
      const resp = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
      });
      const data = await resp.json().catch(() => null);
      if (!resp.ok || !data) {
        lastErr = new Error(`爱发电查单接口返回异常 (HTTP ${resp.status})`);
        continue;
      }
      if (Number(data.ec) !== 200) {
        throw new Error(`爱发电接口校验失败：${data.em || `ec=${data.ec}`}`);
      }
      const list = Array.isArray(data?.data?.list) ? data.data.list : [];
      const matched = list.find(
        (item) => String(item?.out_trade_no || "").trim() === outTradeNo
      );
      return matched || null;
    } catch (err) {
      lastErr = err;
      if (String(err?.message || "").includes("爱发电接口校验失败")) {
        throw err;
      }
    }
  }
  throw lastErr || new Error("连接爱发电查单接口失败，请稍后重试");
}

export async function redeemAfdianOrder(env, passkey, rawOrderNo, clientIp) {
  const outTradeNo = String(rawOrderNo || "")
    .trim()
    .replace(/\s+/g, "");
  if (!/^\d{16,36}$/.test(outTradeNo)) {
    throw new Error("爱发电订单号格式不正确（通常为 20~30 位纯数字）");
  }

  const usedKey = `afdian_order_used:${outTradeNo}`;
  const alreadyUsed = await storeGetJson(env, usedKey);
  if (alreadyUsed) {
    const validPasskey = normalizePasskey(passkey);
    const boundPasskey = normalizePasskey(alreadyUsed.redeemedBy);
    if (boundPasskey) {
      const boundWallet = await getOrInitWallet(env, boundPasskey, clientIp);
      if (validPasskey && boundPasskey === validPasskey) {
        return {
          addedPoints: 0,
          alreadyOnCurrentPasskey: true,
          recoveredFromOrder: false,
          boundPasskey,
          wallet: boundWallet,
          source: "afdian_order",
          orderNo: outTradeNo,
        };
      }
      return {
        addedPoints: 0,
        alreadyOnCurrentPasskey: false,
        recoveredFromOrder: true,
        boundPasskey,
        wallet: boundWallet,
        source: "afdian_order_recover",
        orderNo: outTradeNo,
      };
    }
    throw new Error("该爱发电订单已核销过，点数不可重复领取");
  }

  const order = await queryAfdianOrderByNo(env, outTradeNo);
  if (!order) {
    throw new Error("未在爱发电查到该订单号，请核对是否复制完整（或刚付款请等待 5 秒后重试）");
  }
  if (Number(order.status) !== 2) {
    throw new Error("该订单尚未完成付款（或已退款），无法核销点数");
  }

  const points = resolveAfdianOrderPoints(order, env);
  if (!Number.isFinite(points) || points <= 0) {
    throw new Error("无法识别该订单对应的点数额度，请联系作者处理");
  }

  const wallet = await getOrInitWallet(env, passkey, clientIp);
  await storePutJson(env, usedKey, {
    outTradeNo,
    planId: order.plan_id || "",
    showAmount: order.show_amount || order.total_amount || "",
    points,
    redeemedBy: wallet.passkey,
    redeemedAt: Date.now(),
  });

  const updatedWallet = {
    ...wallet,
    credits: wallet.credits + points,
    totalPurchased: (wallet.totalPurchased || 0) + points,
    lastOrderNo: outTradeNo,
    updatedAt: Date.now(),
  };
  await storePutJson(env, `wallet:${wallet.passkey}`, updatedWallet);
  return {
    addedPoints: points,
    alreadyOnCurrentPasskey: false,
    recoveredFromOrder: false,
    boundPasskey: wallet.passkey,
    wallet: updatedWallet,
    source: "afdian_order",
    orderNo: outTradeNo,
  };
}

/**
 * 凭爱发电订单号查询并找回绑定的通行证与剩余点数（支持 Web 换设备 & iOS 仅凭订单号同步余额）
 */
export async function recoverWalletByAfdianOrder(env, rawOrderNo, fallbackPasskey, clientIp) {
  const outTradeNo = String(rawOrderNo || "")
    .trim()
    .replace(/\s+/g, "");
  if (!/^\d{16,36}$/.test(outTradeNo)) {
    throw new Error("请输入 16~36 位爱发电订单号");
  }
  const used = await storeGetJson(env, `afdian_order_used:${outTradeNo}`);
  if (used && used.redeemedBy) {
    const boundWallet = await getOrInitWallet(env, used.redeemedBy, clientIp);
    return {
      ok: true,
      recovered: true,
      addedPoints: 0,
      boundPasskey: boundWallet.passkey,
      orderNo: outTradeNo,
      wallet: boundWallet,
    };
  }
  // Order not yet redeemed -> verify via Afdian API and redeem directly onto current passkey
  const redeemed = await redeemAfdianOrder(env, fallbackPasskey, outTradeNo, clientIp);
  return {
    ok: true,
    recovered: Boolean(redeemed.recoveredFromOrder),
    addedPoints: redeemed.addedPoints || 0,
    boundPasskey: redeemed.boundPasskey || redeemed.wallet.passkey,
    orderNo: outTradeNo,
    wallet: redeemed.wallet,
  };
}

// ==========================================
// 爱发电「发电鸣谢墙」(query-sponsor + 1 小时 KV 缓存)
// ==========================================
export async function fetchAfdianSponsors(env) {
  const apiToken = String((env && env.AFDIAN_API_TOKEN) || "").trim();
  const userId = String((env && env.AFDIAN_USER_ID) || DEFAULT_AFDIAN_USER_ID).trim();
  const homeUrl = String(
    (env && (env.VITE_RECHARGE_URL_CN || env.VITE_RECHARGE_URL || env.AFDIAN_HOME_URL)) ||
      DEFAULT_AFDIAN_HOME_URL
  ).trim();

  if (!apiToken || !userId) {
    return {
      ok: true,
      configured: false,
      totalCount: 0,
      sponsors: [],
      homeUrl,
    };
  }

  const cacheKey = "afdian_sponsors_cache_v1";
  const cached = await storeGetJson(env, cacheKey);
  if (cached && Array.isArray(cached.sponsors) && Date.now() - (cached.cachedAt || 0) < 3600_000) {
    return {
      ok: true,
      configured: true,
      cached: true,
      totalCount: cached.totalCount || cached.sponsors.length,
      sponsors: cached.sponsors,
      homeUrl,
    };
  }

  const paramsStr = JSON.stringify({ page: 1, per_page: 50 });
  const ts = Math.floor(Date.now() / 1000);
  const sign = md5Hex(`${apiToken}params${paramsStr}ts${ts}user_id${userId}`);
  const payload = JSON.stringify({ user_id: userId, params: paramsStr, ts, sign });

  const primaryBase = String(
    (env && env.AFDIAN_API_BASE_URL) || DEFAULT_AFDIAN_API_BASE_URL
  ).replace(/\/+$/, "");
  const endpoints = [
    `${primaryBase}/query-sponsor`,
    primaryBase.includes("ifdian.net")
      ? "https://afdian.com/api/open/query-sponsor"
      : "https://ifdian.net/api/open/query-sponsor",
  ];

  let lastErr = null;
  for (const endpoint of endpoints) {
    try {
      const resp = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
      });
      const data = await resp.json().catch(() => null);
      if (!resp.ok || !data || Number(data.ec) !== 200) {
        lastErr = new Error(data?.em || `HTTP ${resp.status}`);
        continue;
      }
      const rawList = Array.isArray(data?.data?.list) ? data.data.list : [];
      const sponsors = rawList
        .map((item) => {
          const u = item?.user || {};
          const currentPlan = item?.current_plan || {};
          return {
            userId: String(u.user_id || "").slice(0, 32),
            name: String(u.name || "热心模友").slice(0, 28),
            avatar: String(u.avatar || "").startsWith("http") ? String(u.avatar) : "",
            allSumAmount: Number(item?.all_sum_amount || 0),
            planName: String(currentPlan?.name || "").slice(0, 24),
            lastPayTime: Number(item?.last_pay_time || 0),
          };
        })
        .filter((s) => s.name)
        .sort((a, b) => b.allSumAmount - a.allSumAmount || b.lastPayTime - a.lastPayTime)
        .slice(0, 36);

      const totalCount = Number(data?.data?.total_count || sponsors.length);
      await storePutJson(
        env,
        cacheKey,
        { totalCount, sponsors, cachedAt: Date.now() },
        3600
      );
      return {
        ok: true,
        configured: true,
        cached: false,
        totalCount,
        sponsors,
        homeUrl,
      };
    } catch (err) {
      lastErr = err;
    }
  }

  return {
    ok: true,
    configured: true,
    totalCount: 0,
    sponsors: [],
    homeUrl,
    warning: lastErr?.message || "拉取赞助者列表失败",
  };
}

// ==========================================
// 爱发电 OAuth2 一键登录与跨端同步通行证
// ==========================================
export function getAfdianRuntimeConfig(env) {
  const homeUrl = String(
    (env && (env.VITE_RECHARGE_URL_CN || env.VITE_RECHARGE_URL || env.AFDIAN_HOME_URL)) ||
      DEFAULT_AFDIAN_HOME_URL
  ).trim();
  const planUrls = parsePlanPointsMap(env && env.AFDIAN_TIER_URLS);
  const planIds = parsePlanPointsMap(env && env.AFDIAN_TIER_PLAN_IDS);
  const oauthEnabled = Boolean(
    env && env.AFDIAN_OAUTH_CLIENT_ID && env.AFDIAN_OAUTH_CLIENT_SECRET
  );
  return {
    apiReady: Boolean(env && env.AFDIAN_API_TOKEN),
    homeUrl,
    planUrls,
    planIds,
    oauthEnabled,
  };
}

export async function startAfdianOAuth(env, rawPasskey, origin) {
  const clientId = String((env && env.AFDIAN_OAUTH_CLIENT_ID) || "").trim();
  if (!clientId || !(env && env.AFDIAN_OAUTH_CLIENT_SECRET)) {
    throw new Error("服务端尚未配置 AFDIAN_OAUTH_CLIENT_ID / AFDIAN_OAUTH_CLIENT_SECRET");
  }
  const passkey = normalizePasskey(rawPasskey) || "";
  const state = randomTokenHex(16);
  const cleanOrigin = String(origin || "https://gk-colormixer.com.hdinever.top").replace(/\/+$/, "");
  const redirectUri = `${cleanOrigin}/api/afdian-oauth`;

  await storePutJson(
    env,
    `afdian_oauth_state:${state}`,
    { passkey, createdAt: Date.now() },
    600
  );

  const authUrl = new URL("https://ifdian.net/oauth2/authorize");
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", "basic");
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("state", state);
  return authUrl.toString();
}

export async function completeAfdianOAuth(env, code, state, origin, clientIp = "unknown") {
  const clientId = String((env && env.AFDIAN_OAUTH_CLIENT_ID) || "").trim();
  const clientSecret = String((env && env.AFDIAN_OAUTH_CLIENT_SECRET) || "").trim();
  if (!clientId || !clientSecret) {
    throw new Error("服务端未配置爱发电 OAuth2 密钥");
  }
  const cleanState = String(state || "").trim().replace(/[^a-f0-9]/gi, "");
  const stateKey = `afdian_oauth_state:${cleanState}`;
  const stateRecord = cleanState ? await storeGetJson(env, stateKey) : null;
  if (!stateRecord) {
    throw new Error("爱发电登录状态已过期，请返回页面重新点击登录");
  }
  await storeDelete(env, stateKey);

  const cleanOrigin = String(origin || "https://gk-colormixer.com.hdinever.top").replace(/\/+$/, "");
  const redirectUri = `${cleanOrigin}/api/afdian-oauth`;
  const formBody = new URLSearchParams({
    grant_type: "authorization_code",
    client_id: clientId,
    client_secret: clientSecret,
    code: String(code || "").trim(),
    redirect_uri: redirectUri,
  });

  const endpoints = [
    "https://ifdian.net/api/oauth2/access_token",
    "https://afdian.com/api/oauth2/access_token",
  ];
  let tokenData = null;
  for (const endpoint of endpoints) {
    try {
      const resp = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: formBody.toString(),
      });
      const json = await resp.json().catch(() => null);
      if (resp.ok && json && Number(json.ec) === 200 && json.data) {
        tokenData = json.data;
        break;
      }
    } catch {
      // try fallback domain
    }
  }
  if (!tokenData) {
    throw new Error("爱发电 OAuth2 授权换取用户标识失败，请重试");
  }

  const afdianUid = String(tokenData.user_private_id || tokenData.user_id || "").trim();
  if (!afdianUid) {
    throw new Error("未能从爱发电获取到用户唯一标识");
  }

  const bindingKey = `afdian_oauth_user:${afdianUid}`;
  const existingBinding = await storeGetJson(env, bindingKey);
  const incomingPasskey = normalizePasskey(stateRecord.passkey);

  if (existingBinding && normalizePasskey(existingBinding.passkey)) {
    const boundPasskey = normalizePasskey(existingBinding.passkey);
    let boundWallet = await getOrInitWallet(env, boundPasskey, clientIp);
    // If the user accumulated any credits on a temporary passkey before signing in, merge them safely
    if (incomingPasskey && incomingPasskey !== boundPasskey) {
      const tempWallet = await storeGetJson(env, `wallet:${incomingPasskey}`);
      if (tempWallet && !tempWallet.unlimited && Number(tempWallet.credits) > 0) {
        const mergedCredits = Number(tempWallet.credits);
        boundWallet = {
          ...boundWallet,
          credits: boundWallet.credits + mergedCredits,
          totalPurchased: (boundWallet.totalPurchased || 0) + (tempWallet.totalPurchased || 0),
          shareRewardClaimed: Boolean(boundWallet.shareRewardClaimed || tempWallet.shareRewardClaimed),
          afdianBound: true,
          updatedAt: Date.now(),
        };
        await storePutJson(env, `wallet:${boundPasskey}`, boundWallet);
        await storePutJson(env, `wallet:${incomingPasskey}`, {
          ...tempWallet,
          credits: 0,
          mergedInto: boundPasskey,
          updatedAt: Date.now(),
        });
      }
    }
    return { passkey: boundPasskey, afdianUid, newlyBound: false, wallet: boundWallet };
  }

  // First-time binding: bind current passkey (or generate a fresh one) to this Afdian account
  const targetPasskey =
    incomingPasskey ||
    `GKM-${randomTokenHex(2).toUpperCase()}-${randomTokenHex(2).toUpperCase()}-${randomTokenHex(2).toUpperCase()}`;
  const wallet = await getOrInitWallet(env, targetPasskey, clientIp);
  const updatedWallet = {
    ...wallet,
    afdianBound: true,
    updatedAt: Date.now(),
  };
  await storePutJson(env, `wallet:${targetPasskey}`, updatedWallet);
  await storePutJson(env, bindingKey, {
    passkey: targetPasskey,
    afdianUid,
    boundAt: Date.now(),
  });
  return { passkey: targetPasskey, afdianUid, newlyBound: true, wallet: updatedWallet };
}

// ==========================================
// Helper: Ensure image result is returned as Data URI (zero browser CORS taint)
// ==========================================
async function fetchUrlAsDataUri(imageUrl) {
  const resp = await fetch(imageUrl);
  if (!resp.ok) {
    throw new Error(`拉取生成结果图片失败 (HTTP ${resp.status})`);
  }
  const contentType = resp.headers.get("content-type") || "image/png";
  const mime = contentType.split(";")[0].trim() || "image/png";
  const buf = await resp.arrayBuffer();
  return `data:${mime};base64,${arrayBufferToBase64(buf)}`;
}

function parseDataUri(dataUri) {
  const m = String(dataUri || "").match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
  if (!m) {
    throw new Error("输入图片需为有效的 Base64 Data URI 格式");
  }
  const rawMime = m[1].toLowerCase() === "image/jpg" ? "image/jpeg" : m[1].toLowerCase();
  return {
    mimeType: rawMime,
    base64: m[2],
    normalizedDataUri: `data:${rawMime};base64,${m[2]}`,
  };
}

// ==========================================
// Provider 1: 火山引擎方舟 Doubao Seedream / SeedEdit
// ==========================================
export async function callVolcengineSeedream({
  apiKey,
  baseUrl = DEFAULT_ARK_BASE_URL,
  model = DEFAULT_ARK_MODEL,
  prompt,
  images = [],
  size = "2K",
  background = "auto",
  outputFormat,
}) {
  if (!apiKey) {
    throw new Error("未配置火山引擎 ARK_API_KEY");
  }
  const cleanBase = String(baseUrl || DEFAULT_ARK_BASE_URL).replace(/\/+$/, "");
  const endpoint = cleanBase.endsWith("/images/generations")
    ? cleanBase
    : `${cleanBase}/images/generations`;

  const targetModel = model || DEFAULT_ARK_MODEL;
  const wantsTransparent = background === "transparent";
  const normalizedImages = images.map((img) => parseDataUri(img).normalizedDataUri);

  const buildPayload = (imgField, sizeValue, includeBgOpts = true) => {
    const body = {
      model: targetModel,
      prompt,
      response_format: "url",
      size: sizeValue,
      stream: false,
      watermark: false,
    };
    if (includeBgOpts) {
      if (wantsTransparent) {
        body.output_format = "png";
        body.background = "transparent";
      } else if (outputFormat === "png" || outputFormat === "jpeg") {
        body.output_format = outputFormat;
      }
    }
    if (imgField !== undefined) {
      body.image = imgField;
    }
    return body;
  };

  const primaryImageParam =
    normalizedImages.length === 0
      ? undefined
      : normalizedImages.length === 1
      ? normalizedImages[0]
      : normalizedImages;

  let resp = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(buildPayload(primaryImageParam, size || "2K", true)),
  });

  // Fallback for older Seedream / SeedEdit models
  if (!resp.ok && resp.status === 400) {
    const errText = await resp.text();
    if (/copyright/i.test(errText)) {
      throw new Error(
        "火山 Seedream 触发了输出版权合规审核（常见于高辨识度经典机甲正脸或带版权标志的整机参考图，本次已退点/不扣费）。建议：① 取消勾选「多图参考」或更换为局部装甲特写参考图；② 稍微裁切/换角度重拍底图；③ 切换 Seedream 5.0 Pro 或其他引擎重试。"
      );
    }
    if (/sensitive|inappropriate|safety|content.?policy/i.test(errText)) {
      throw new Error(
        "火山 Seedream 触发了内容安全审核（本次已退点/不扣费），请调整提示词或更换清晰的模型实拍照后重试。"
      );
    }
    const hasBgOpts = wantsTransparent || outputFormat === "png" || outputFormat === "jpeg";
    if (hasBgOpts && (errText.includes("background") || errText.includes("output_format"))) {
      // Retry cleanly without 5.5-only params while preserving size and multi-image input
      const cleanRetryResp = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(buildPayload(primaryImageParam, size || "2K", false)),
      });
      if (cleanRetryResp.ok) {
        resp = cleanRetryResp;
      }
    }
    if (!resp.ok) {
      const fallbackBody = {
        model: targetModel,
        prompt,
        response_format: "b64_json",
        watermark: false,
      };
      if (normalizedImages.length > 0) {
        // Try last image (simulated colored or primary input) if model only accepts single string image
        fallbackBody.image =
          errText.includes("image") && normalizedImages.length > 1
            ? normalizedImages[normalizedImages.length - 1]
            : primaryImageParam;
      }
      if (!errText.includes("size")) {
        fallbackBody.size = "adaptive";
      }
      const retryResp = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(fallbackBody),
      });
      if (retryResp.ok) {
        resp = retryResp;
      } else {
        let msg = errText;
        try {
          const parsed = JSON.parse(errText);
          msg = parsed?.error?.message || msg;
        } catch {}
        throw new Error(`Seedream 接口返回错误 (400): ${msg}`);
      }
    }
  }

  if (!resp.ok) {
    const errRaw = await resp.text();
    let msg = errRaw;
    try {
      const parsed = JSON.parse(errRaw);
      msg = parsed?.error?.message || msg;
    } catch {}
    throw new Error(`Seedream 生成失败 (HTTP ${resp.status}): ${msg}`);
  }

  const json = await resp.json();
  const item = Array.isArray(json?.data) ? json.data[0] : null;
  if (!item) {
    throw new Error("Seedream 未返回有效图像数据");
  }
  const outMime = wantsTransparent || outputFormat === "png" ? "image/png" : "image/jpeg";
  if (item.b64_json) {
    const cleanB64 = String(item.b64_json).replace(/^data:image\/[^;]+;base64,/, "");
    return {
      imageDataUrl: `data:${outMime};base64,${cleanB64}`,
      modelUsed: targetModel,
    };
  }
  if (item.url) {
    const dataUrl = await fetchUrlAsDataUri(item.url);
    return {
      imageDataUrl: dataUrl,
      modelUsed: targetModel,
    };
  }
  throw new Error("Seedream 返回格式无法解析");
}

// ==========================================
// Provider 2: Google Gemini Image Edit (Native & QuickRouter /v1beta)
// ==========================================
export async function callGeminiImageEdit({
  apiKey,
  baseUrl = "https://generativelanguage.googleapis.com/v1beta",
  model = "gemini-3.1-flash-image",
  prompt,
  images = [],
  size = "2K",
  aspectRatio,
  preserveComposition = true,
  background = "auto",
  outputFormat,
}) {
  if (!apiKey) throw new Error("请输入 Google Gemini / QuickRouter API Key");
  let cleanBase = String(baseUrl || "https://generativelanguage.googleapis.com/v1beta").replace(/\/+$/, "");
  if (!/\/v1beta$/i.test(cleanBase) && !/\/v1$/i.test(cleanBase)) {
    cleanBase = `${cleanBase}/v1beta`;
  }
  const targetModel = model || "gemini-3.1-flash-image";
  const isGoogleOfficial = cleanBase.includes("generativelanguage.googleapis.com");
  const url = isGoogleOfficial
    ? `${cleanBase}/models/${encodeURIComponent(targetModel)}:generateContent?key=${encodeURIComponent(apiKey)}`
    : `${cleanBase}/models/${encodeURIComponent(targetModel)}:generateContent`;

  // Interleave strict bilingual image role & pixel-coordinate lock labels so Gemini does NOT zoom out, pan, recenter, or copy Image 2 framing
  const parts = [];
  images.forEach((img, idx) => {
    const parsed = parseDataUri(img);
    if (preserveComposition && idx === 0) {
      parts.push({
        text: "【图1：唯一像素对齐底图 / IMMUTABLE PIXEL-ALIGNED BASE LAYER】将图1视作锁定坐标的叠加底层：严格100%保持图1的画面宽高比、1.00x镜头缩放倍率、主体在画面中的精确X/Y像素坐标与四边裁切边界（边缘被截断的零件保持原位截断，严禁拉远zoom out、推近zoom in、居中位移或补全画幅外部位）；仅在此图原有轮廓像素之上重绘表面漆面、分色与质感。",
      });
    } else if (!preserveComposition && idx === 0) {
      parts.push({
        text: "【图1：机体身份与涂装锁定源图 / SUBJECT IDENTITY & PAINT LOCK】严格100%忠实保留图1模型的机体型号、头部天线、装甲刻线、涂装分色、水贴与手持/背部武装设计，严禁擅自更换机体或简化机械细节；允许完全按照下方指令重新编排身体姿态、关节角度与相机机位。",
      });
    } else if (images.length > 1 && idx > 0) {
      parts.push({
        text: preserveComposition
          ? `【图${idx + 1}：纯漆面微距质感调色板 / ABSTRACT SURFACE FINISH SWATCH ONLY】仅提取此图的表面喷涂颗粒、高光/阴影对比与涂装工艺，彻底忽略此图的构图比例、留白边距、镜头远近、机体造型与背景边界！`
          : `【图${idx + 1}：同机体多视角补充参考 / AUXILIARY ANGLE REFERENCE】仅用于补充参考图1同一台模型的侧面/背面装甲、背包与武器结构细节，保持机体造型100%一致。`,
      });
    }
    parts.push({
      inlineData: {
        mimeType: parsed.mimeType,
        data: parsed.base64,
      },
    });
  });
  const safeAspectRatio =
    typeof aspectRatio === "string" && /^\d{1,2}:\d{1,2}$/.test(aspectRatio.trim())
      ? aspectRatio.trim()
      : null;
  const framingLockTail =
    preserveComposition && images.length > 0
      ? `\n[IMMUTABLE PIXEL-ALIGNED IN-PLACE EDIT] Treat Image 1 as a locked trace/overlay grid${
          safeAspectRatio ? ` (${safeAspectRatio})` : ""
        }. Keep EXACT 1.00x scale, X/Y screen coordinates, crop boundaries, pose, viewpoint, and silhouette pixel-for-pixel aligned with Image 1 for an exact before/after slider match. ZERO camera zoom out, ZERO zoom in, ZERO panning or re-centering, and DO NOT extend or complete parts cut off at Image 1's frame edges.${
          images.length > 1
            ? " Strictly ignore the scale, camera distance, margins, pose, and mecha silhouette of Image 2+."
            : ""
        }`
      : "";
  parts.push({ text: `${prompt}${framingLockTail}` });

  const wantsTransparent = background === "transparent" && /nano-banana-3/i.test(targetModel);
  const buildBody = (imageConfigMode = "full") => {
    const generationConfig = {
      responseModalities: isGoogleOfficial ? ["TEXT", "IMAGE"] : ["IMAGE"],
    };
    if (imageConfigMode !== "none" && /gemini-3|nano-banana/i.test(targetModel)) {
      const imgCfg = {};
      if (safeAspectRatio) {
        imgCfg.aspectRatio = safeAspectRatio;
      }
      if (imageConfigMode === "full") {
        imgCfg.imageSize = String(size || "2K").toUpperCase() === "1K" ? "1K" : "2K";
      }
      if (wantsTransparent) {
        imgCfg.background = "TRANSPARENT";
        imgCfg.imageOutputOptions = { mimeType: "image/png" };
      } else if (outputFormat === "png" && /nano-banana-3/i.test(targetModel) && isGoogleOfficial) {
        imgCfg.imageOutputOptions = { mimeType: "image/png" };
      }
      if (Object.keys(imgCfg).length > 0) {
        generationConfig.imageConfig = imgCfg;
      }
    }
    return {
      contents: [{ role: "user", parts }],
      generationConfig,
    };
  };

  const initialMode = isGoogleOfficial
    ? "full"
    : safeAspectRatio || wantsTransparent
    ? "aspectOnly"
    : "none";
  let resp = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify(buildBody(initialMode)),
  });

  if (!resp.ok && resp.status === 400 && /gemini-3|nano-banana/i.test(targetModel) && initialMode !== "none") {
    const errText = await resp.text();
    if (/imageConfig|imageSize|aspectRatio|background|imageOutputOptions|Unknown name/i.test(errText)) {
      resp = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify(buildBody("none")),
      });
    } else {
      let msg = errText;
      try {
        msg = JSON.parse(errText)?.error?.message || msg;
      } catch {}
      throw new Error(`Gemini 接口错误 (HTTP 400): ${msg}`);
    }
  }

  if (!resp.ok) {
    const errRaw = await resp.text();
    let msg = errRaw;
    try {
      msg = JSON.parse(errRaw)?.error?.message || msg;
    } catch {}
    throw new Error(`Gemini 接口错误 (HTTP ${resp.status}): ${msg}`);
  }

  const json = await resp.json();
  const candidates = json?.candidates || [];
  for (const cand of candidates) {
    const cParts = cand?.content?.parts || [];
    for (const p of cParts) {
      const inline = p.inlineData || p.inline_data;
      if (inline?.data) {
        const mime = inline.mimeType || inline.mime_type || "image/png";
        return {
          imageDataUrl: `data:${mime};base64,${inline.data}`,
          modelUsed: targetModel,
        };
      }
      if (typeof p.text === "string") {
        const dataUriMatch = p.text.match(/data:image\/[a-zA-Z0-9+.-]+;base64,[A-Za-z0-9+/=]+/);
        if (dataUriMatch) {
          return { imageDataUrl: dataUriMatch[0], modelUsed: targetModel };
        }
        const mdUrlMatch = p.text.match(/!\[[^\]]*\]\((https?:\/\/[^\s)]+)\)/);
        if (mdUrlMatch) {
          return { imageDataUrl: await fetchUrlAsDataUri(mdUrlMatch[1]), modelUsed: targetModel };
        }
      }
    }
  }
  const finishReason = candidates[0]?.finishReason;
  const textSnippet = candidates
    .flatMap((c) => (Array.isArray(c?.content?.parts) ? c.content.parts : []))
    .map((p) => (typeof p?.text === "string" ? p.text.trim() : ""))
    .filter(Boolean)
    .join(" ")
    .slice(0, 120);
  const detail = [
    finishReason && finishReason !== "STOP" ? `状态:${finishReason}` : "",
    textSnippet ? `返回文本:${textSnippet}` : "",
  ]
    .filter(Boolean)
    .join(" · ");
  throw new Error(
    `Gemini (${targetModel}) 未返回生成图像${detail ? `（${detail}）` : ""}，请重试或切换其他模型`
  );
}

// ==========================================
// Provider 3: OpenAI (gpt-image-2.6 / gpt-image-1) & OpenAI-Compatible Gateways (QuickRouter / Grok / Qwen)
// ==========================================
async function extractOpenAiImageResult(json, targetModel) {
  const item =
    (Array.isArray(json?.data) ? json.data[0] : null) ||
    (Array.isArray(json?.output?.results) ? json.output.results[0] : null);
  if (item?.b64_json) {
    const cleanB64 = String(item.b64_json).replace(/^data:image\/[^;]+;base64,/, "");
    return { imageDataUrl: `data:image/png;base64,${cleanB64}`, modelUsed: targetModel };
  }
  if (item?.url) {
    return { imageDataUrl: await fetchUrlAsDataUri(item.url), modelUsed: targetModel };
  }
  throw new Error(`接口 (${targetModel}) 未返回有效图片数据`);
}

function resolveQwenPixelSize(size, aspectRatio) {
  const is1K = String(size || "2K").toUpperCase() === "1K";
  const ratioStr = typeof aspectRatio === "string" ? aspectRatio.trim() : "";
  const match = /^(\d{1,2}):(\d{1,2})$/.exec(ratioStr);
  if (!match) {
    return is1K ? "1024x1024" : "1536x1536";
  }
  const rw = Math.max(1, Number(match[1]));
  const rh = Math.max(1, Number(match[2]));
  const targetPixels = is1K ? 1024 * 1024 : 1536 * 1536;
  const scale = Math.sqrt(targetPixels / (rw * rh));
  const align16 = (val) => Math.max(512, Math.min(2048, Math.round((val * scale) / 16) * 16));
  let w = align16(rw);
  let h = align16(rh);
  // Keep 2K tier above 1K area threshold where aspect permits while staying within 2048x2048
  if (!is1K && w * h < 2_260_000) {
    const bump = Math.sqrt(2_360_000 / (w * h));
    w = Math.max(512, Math.min(2048, Math.round((w * bump) / 16) * 16));
    h = Math.max(512, Math.min(2048, Math.round((h * bump) / 16) * 16));
  }
  return `${w}x${h}`;
}

export async function callOpenAiCompatibleImage({
  apiKey,
  baseUrl = "https://api.openai.com/v1",
  model = "gpt-image-2.6-sunburst",
  prompt,
  images = [],
  size = "2K",
  aspectRatio,
  background = "auto",
  outputFormat,
}) {
  if (!apiKey) throw new Error("请输入 API Key");
  let cleanBase = String(baseUrl || "https://api.openai.com/v1").replace(/\/+$/, "");
  if (!/\/v\d+(?:beta|alpha)?$/i.test(cleanBase) && !/\/images\/(generations|edits)$/i.test(cleanBase)) {
    cleanBase = `${cleanBase}/v1`;
  }
  const targetModel = model || "gpt-image-2.6-sunburst";
  const wantsTransparent = background === "transparent";
  const isGptImage = /gpt-image/i.test(targetModel);
  const isXai = cleanBase.includes("api.x.ai") || /grok/i.test(targetModel);
  const isQwen = /qwen-image/i.test(targetModel);

  // 1. GPT-Image with reference images -> multipart /images/edits
  if (images.length > 0 && isGptImage) {
    const buildMultipart = ({ useArrayField = images.length > 1, includeExtraOpts = true } = {}) => {
      const form = new FormData();
      form.append("model", targetModel);
      form.append("prompt", prompt);
      if (includeExtraOpts) {
        form.append("quality", String(size || "2K").toUpperCase() === "1K" ? "medium" : "high");
        if (wantsTransparent) {
          form.append("background", "transparent");
          form.append("output_format", "png");
        } else if (outputFormat === "png" || outputFormat === "jpeg") {
          form.append("output_format", outputFormat);
        }
      }
      images.forEach((img, idx) => {
        const parsed = parseDataUri(img);
        const bytes = base64ToUint8Array(parsed.base64);
        const ext = parsed.mimeType.includes("png")
          ? "png"
          : parsed.mimeType.includes("webp")
          ? "webp"
          : "jpg";
        const blob = new Blob([bytes], { type: parsed.mimeType });
        form.append(useArrayField ? "image[]" : "image", blob, `ref_${idx}.${ext}`);
      });
      return form;
    };

    let resp = await fetch(`${cleanBase}/images/edits`, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
      body: buildMultipart({ useArrayField: images.length > 1, includeExtraOpts: true }),
    });

    if (!resp.ok && resp.status === 400) {
      const errFirst = await resp.text();
      const retryResp = await fetch(`${cleanBase}/images/edits`, {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}` },
        body: buildMultipart({ useArrayField: false, includeExtraOpts: false }),
      });
      if (retryResp.ok) {
        resp = retryResp;
      } else {
        let msg = errFirst;
        try {
          msg = JSON.parse(errFirst)?.error?.message || msg;
        } catch {}
        throw new Error(`GPT-Image 图像编辑失败 (HTTP 400): ${msg}`);
      }
    }

    if (!resp.ok) {
      const errRaw = await resp.text();
      let msg = errRaw;
      try {
        msg = JSON.parse(errRaw)?.error?.message || msg;
      } catch {}
      throw new Error(`GPT-Image 图像编辑失败 (HTTP ${resp.status}): ${msg}`);
    }

    return extractOpenAiImageResult(await resp.json(), targetModel);
  }

  // 2. Generic JSON /images/edits or /images/generations (Grok Imagine / Qwen Image / Text-to-Image)
  const normalizedImages = images.map((img) => parseDataUri(img).normalizedDataUri);

  const callJsonEndpoint = async (endpoint, payload) => {
    return fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(payload),
    });
  };

  const isDirectXai = cleanBase.includes("api.x.ai");
  const primaryEndpoint =
    normalizedImages.length > 0 && isXai
      ? `${cleanBase}/images/edits`
      : `${cleanBase}/images/generations`;

  const payload = {
    model: targetModel,
    prompt,
    response_format: "b64_json",
  };
  if (isQwen) {
    payload.size = resolveQwenPixelSize(size, aspectRatio);
  } else if (isXai) {
    // xAI Grok Imagine natively supports aspect_ratio and resolution ("1k" | "2k")
    const cleanAspect = String(aspectRatio || "").trim();
    if (cleanAspect && /^\d{1,2}:\d{1,2}$/.test(cleanAspect)) {
      payload.aspect_ratio = cleanAspect;
    }
    payload.resolution = String(size || "2K").toUpperCase() === "1K" ? "1k" : "2k";
  } else if (isGptImage) {
    payload.quality = String(size || "2K").toUpperCase() === "1K" ? "medium" : "high";
    if (wantsTransparent) {
      payload.background = "transparent";
      payload.output_format = "png";
    }
  }
  if (normalizedImages.length > 0) {
    if (isDirectXai) {
      payload.image_url = normalizedImages[0];
    } else if (isXai) {
      // Grok Imagine single-image edit works reliably on Target Model (Image 1); passing a 2nd Gundam reference causes model/subject blending
      payload.image = normalizedImages[0];
    } else if (isQwen) {
      // Qwen Image 3.0 Pro supports up to 3 reference images via /v1/images/generations
      const qwenRefs = normalizedImages.slice(0, 3);
      payload.image = qwenRefs.length === 1 ? qwenRefs[0] : qwenRefs;
    } else {
      payload.image = normalizedImages.length === 1 ? normalizedImages[0] : normalizedImages;
    }
  }

  let resp = await callJsonEndpoint(primaryEndpoint, payload);

  // Graceful fallback for gateways that reject extra params, array images, or route to /images/edits
  if (!resp.ok && (resp.status === 400 || resp.status === 404 || resp.status === 405)) {
    const firstErr = await resp.text();
    const fallbackEndpoint =
      isQwen && (resp.status === 404 || resp.status === 405) && normalizedImages.length > 0
        ? `${cleanBase}/images/edits`
        : `${cleanBase}/images/generations`;
    const fallbackPayload = {
      model: targetModel,
      prompt,
    };
    if (isQwen && payload.size) {
      fallbackPayload.size = payload.size;
    } else if (isXai && payload.aspect_ratio) {
      fallbackPayload.aspect_ratio = payload.aspect_ratio;
    }
    if (normalizedImages.length > 0) {
      if (isDirectXai) {
        fallbackPayload.image_url = normalizedImages[0];
      } else {
        fallbackPayload.image = normalizedImages[0];
      }
    }
    const retryResp = await callJsonEndpoint(fallbackEndpoint, fallbackPayload);
    if (retryResp.ok) {
      resp = retryResp;
    } else {
      let msg = firstErr;
      try {
        msg = JSON.parse(firstErr)?.error?.message || msg;
      } catch {}
      throw new Error(`图像接口错误 (HTTP ${resp.status}): ${msg}`);
    }
  }

  if (!resp.ok) {
    const errRaw = await resp.text();
    let msg = errRaw;
    try {
      msg = JSON.parse(errRaw)?.error?.message || msg;
    } catch {}
    throw new Error(`图像接口错误 (HTTP ${resp.status}): ${msg}`);
  }

  return extractOpenAiImageResult(await resp.json(), targetModel);
}

// ==========================================
// Provider 4: QuickRouter.AI Unified Multi-Engine Gateway
// ==========================================
export async function callQuickRouterImage({
  apiKey,
  baseUrl = DEFAULT_QUICKROUTER_BASE_URL,
  model = DEFAULT_QUICKROUTER_MODEL,
  protocol,
  prompt,
  images = [],
  size = "2K",
  aspectRatio,
  preserveComposition = true,
  background = "auto",
  outputFormat,
}) {
  if (!apiKey) {
    throw new Error("未配置 QuickRouter.AI API Key (QUICKROUTER_API_KEY)");
  }
  const cleanOrigin = String(baseUrl || DEFAULT_QUICKROUTER_BASE_URL)
    .replace(/\/+$/, "")
    .replace(/\/(v1beta|v1)$/i, "");
  const targetModel = model || DEFAULT_QUICKROUTER_MODEL;
  const useGemini =
    protocol === "gemini-v1beta" || /^(?:gemini-|nano-banana)/i.test(targetModel);

  if (useGemini) {
    return callGeminiImageEdit({
      apiKey,
      baseUrl: `${cleanOrigin}/v1beta`,
      model: targetModel,
      prompt,
      images,
      size,
      aspectRatio,
      preserveComposition,
      background,
      outputFormat,
    });
  }

  return callOpenAiCompatibleImage({
    apiKey,
    baseUrl: `${cleanOrigin}/v1`,
    model: targetModel,
    prompt,
    images,
    size,
    aspectRatio,
    background,
    outputFormat,
  });
}

// ==========================================
// Unified Request Handlers (used by Cloudflare Pages Functions & Vite Dev Server)
// ==========================================
const SAFE_PRESET_STYLE_REF_RE = /^\/ai-style-(?:refs|thumbs)\/[a-zA-Z0-9._-]+\.(jpg|jpeg|png|webp)$/i;

export function assemblePromptFromBlocks(promptBlocks, fallbackPrompt, styleRefAttached) {
  if (Array.isArray(promptBlocks) && promptBlocks.length > 0) {
    const activeBlocks = promptBlocks.filter((block) => {
      if (!block || typeof block.text !== "string") return false;
      if (block.requiresStyleRef && !styleRefAttached) return false;
      return Boolean(block.text.trim());
    });

    const hasSections = activeBlocks.some(
      (b) => b.section === "positive" || b.section === "ref" || b.section === "negative"
    );

    if (hasSections) {
      const stripEndPunct = (s) => s.trim().replace(/[。；，、,\s]+$/g, "");
      const refParts = [];
      const posParts = [];
      const ruleParts = [];

      for (const b of activeBlocks) {
        const clean = stripEndPunct(b.text);
        if (!clean) continue;
        if (b.section === "ref") {
          refParts.push(clean);
        } else if (b.section === "negative") {
          ruleParts.push(clean);
        } else {
          const shortTag = b.label
            ? String(b.label)
                .replace(/^\d{2}(?:-[A-Z])?\s*/, "")
                .replace(/\s*[（(].*?[)）]/g, "")
                .trim()
            : "";
          posParts.push(shortTag && !clean.startsWith("【") ? `[${shortTag}] ${clean}` : clean);
        }
      }

      // Structured LEGO Block formatting improves multimodal attention separation vs flat text
      const lines = [];
      if (refParts.length > 0) {
        lines.push(`【01 主体结构与构图锁定 / Subject & Spatial Lock】\n${refParts.join("；")}。`);
      }
      if (posParts.length > 0) {
        lines.push(`【02 涂装工艺与视觉表现 / Paint & Finish Recipe】\n${posParts.join("；")}。`);
      }
      if (ruleParts.length > 0) {
        lines.push(`【03 严格避坑与禁止约束 / Strict Negative Guardrails】\n${ruleParts.join("；")}。`);
      }
      if (lines.length > 0) {
        return lines.join("\n\n");
      }
    }

    const parts = activeBlocks.map((b) => b.text.trim()).filter(Boolean);
    if (parts.length > 0) {
      return parts.join(" ");
    }
  }
  return String(fallbackPrompt || "").trim();
}

export async function processWalletAction(env, body, clientIp = "unknown", options = {}) {
  const action = body?.action || "status";
  const passkey = body?.passkey;
  const quickrouterReady = Boolean(env && env.QUICKROUTER_API_KEY);
  const arkReady = Boolean(env && env.ARK_API_KEY);
  const officialReady = quickrouterReady || arkReady;
  const officialProviders = {
    quickrouter: quickrouterReady,
    ark: arkReady,
  };
  const defaultOfficialModel = quickrouterReady ? DEFAULT_QUICKROUTER_MODEL : "seedream-5.5";
  const kvReady = Boolean(env && env.AI_CREDITS_KV);
  const afdianConfig = getAfdianRuntimeConfig(env);
  const pricingMatrix = {};
  for (const [key, meta] of Object.entries(OFFICIAL_MODELS)) {
    pricingMatrix[key] = {
      cost1k: meta.cost1k,
      cost2k: meta.cost2k,
      supportsTransparent: meta.supportsTransparent,
      provider: meta.provider,
    };
  }

  if (action === "status") {
    const wallet = await getOrInitWallet(env, passkey, clientIp);
    const refSet = new Set();
    if (env && env.STYLE_REFS_R2 && typeof env.STYLE_REFS_R2.list === "function") {
      try {
        const listed = await env.STYLE_REFS_R2.list({ limit: 200 });
        for (const item of listed?.objects || []) {
          const cleanName = String(item?.key || "").replace(/^ai-style-refs\//, "");
          if (/^[a-zA-Z0-9._-]+\.(jpg|jpeg|png|webp)$/i.test(cleanName)) {
            refSet.add(`/ai-style-refs/${cleanName}`);
          }
        }
      } catch {
        // Ignore transient R2 list errors
      }
    }
    if (typeof options.listLocalStyleRefs === "function") {
      try {
        const localRefs = await options.listLocalStyleRefs();
        for (const refPath of localRefs || []) {
          if (SAFE_PRESET_STYLE_REF_RE.test(String(refPath))) {
            refSet.add(String(refPath));
          }
        }
      } catch {
        // Ignore local FS listing errors
      }
    }
    return {
      ok: true,
      officialReady,
      officialProviders,
      defaultOfficialModel,
      kvReady,
      r2Ready: Boolean(env && env.STYLE_REFS_R2),
      availableStyleRefs: Array.from(refSet).sort(),
      costPerRender: COST_PER_RENDER_2K,
      costPerRender1k: COST_PER_RENDER_1K,
      costPerRender2k: COST_PER_RENDER_2K,
      poseCoachCost: resolvePoseCoachCost(env),
      poseCoachModel: resolvePoseCoachModel(env),
      shareRewardCredits: SHARE_REWARD_CREDITS,
      afdianConfig,
      pricingMatrix,
      wallet,
    };
  }

  if (action === "recover_by_order") {
    const recovered = await recoverWalletByAfdianOrder(env, body?.orderNo || body?.code, passkey, clientIp);
    return {
      ok: true,
      officialReady,
      officialProviders,
      defaultOfficialModel,
      kvReady,
      costPerRender: COST_PER_RENDER_2K,
      costPerRender1k: COST_PER_RENDER_1K,
      costPerRender2k: COST_PER_RENDER_2K,
      poseCoachCost: resolvePoseCoachCost(env),
      poseCoachModel: resolvePoseCoachModel(env),
      shareRewardCredits: SHARE_REWARD_CREDITS,
      afdianConfig,
      pricingMatrix,
      recovered: recovered.recovered,
      addedPoints: recovered.addedPoints,
      boundPasskey: recovered.boundPasskey,
      orderNo: recovered.orderNo,
      wallet: recovered.wallet,
    };
  }

  if (action === "redeem") {
    const rawInput = String(body?.code || "").trim().replace(/\s+/g, "");
    const isAfdianOrderNo = /^\d{16,36}$/.test(rawInput);
    const result = isAfdianOrderNo
      ? await redeemAfdianOrder(env, passkey, rawInput, clientIp)
      : await redeemSignedCode(env, passkey, rawInput, clientIp);
    return {
      ok: true,
      officialReady,
      officialProviders,
      defaultOfficialModel,
      kvReady,
      costPerRender: COST_PER_RENDER_2K,
      costPerRender1k: COST_PER_RENDER_1K,
      costPerRender2k: COST_PER_RENDER_2K,
      poseCoachCost: resolvePoseCoachCost(env),
      poseCoachModel: resolvePoseCoachModel(env),
      shareRewardCredits: SHARE_REWARD_CREDITS,
      afdianConfig,
      pricingMatrix,
      addedPoints: result.addedPoints,
      alreadyOnCurrentPasskey: Boolean(result.alreadyOnCurrentPasskey),
      recoveredFromOrder: Boolean(result.recoveredFromOrder),
      boundPasskey: result.boundPasskey || result.wallet?.passkey,
      redeemSource: isAfdianOrderNo ? "afdian_order" : "cdk",
      wallet: result.wallet,
    };
  }

  throw new Error(`未知钱包操作: ${action}`);
}

export async function processAiRenderRequest(env, body, clientIp = "unknown", options = {}) {
  const channel = body?.channel === "byok" ? "byok" : "official";
  const quality = resolveRenderQuality(body?.size);
  const background = body?.background === "transparent" ? "transparent" : "auto";
  const outputFormat =
    background === "transparent"
      ? "png"
      : body?.outputFormat === "png" || body?.outputFormat === "jpeg"
      ? body.outputFormat
      : undefined;
  const rawPrompt = String(body?.prompt || "").trim();
  const images = Array.isArray(body?.images) ? body.images.filter(Boolean) : [];
  const preserveComposition = body?.preserveComposition !== false;
  const isConnectivityTest = Boolean(body?.testOnly);

  const officialSpecPreview =
    channel === "official" ? resolveOfficialRenderSpec(body?.officialModel, body?.size, env) : null;
  const resolvedTargetModelId =
    channel === "byok"
      ? String(body?.byok?.model || "").trim()
      : String(officialSpecPreview?.modelId || body?.officialModel || "").trim();
  const isGrokTarget =
    /grok/i.test(resolvedTargetModelId) ||
    (channel === "byok" && String(body?.byok?.baseUrl || "").toLowerCase().includes("api.x.ai"));
  const supportsMultiStyleRef = !isGrokTarget;

  // Server-side automatic attachment for preset style reference or user custom reference image
  const styleRefMode = !supportsMultiStyleRef
    ? "none"
    : body?.styleRefMode === "custom"
    ? "custom"
    : body?.styleRefMode === "preset"
    ? "preset"
    : "none";
  const MAX_PRESET_STYLE_REFS = 2;
  let styleRefAttached = false;
  let loadedRefPaths = [];
  const finalImages = [...images];

  if (styleRefMode === "custom") {
    const customImg = body?.customStyleRefImage;
    if (typeof customImg === "string" && customImg.startsWith("data:image")) {
      finalImages.push(customImg);
      styleRefAttached = true;
      loadedRefPaths = ["custom"];
    }
  } else if (styleRefMode === "preset") {
    const rawPaths = [];
    if (Array.isArray(body?.presetStyleRefPaths)) {
      for (const p of body.presetStyleRefPaths) rawPaths.push(String(p || "").trim());
    }
    if (body?.presetStyleRefPath) {
      rawPaths.push(String(body.presetStyleRefPath || "").trim());
    }
    const candidates = rawPaths.filter(
      (p, idx, arr) => p && SAFE_PRESET_STYLE_REF_RE.test(p) && arr.indexOf(p) === idx
    );

    if (typeof options?.loadStaticAsset === "function") {
      for (const candidatePath of candidates) {
        if (loadedRefPaths.length >= MAX_PRESET_STYLE_REFS) break;
        try {
          const asset = await options.loadStaticAsset(candidatePath);
          if (
            asset &&
            asset.buffer &&
            asset.buffer.byteLength > 0 &&
            String(asset.mimeType || "").startsWith("image/")
          ) {
            const cleanMime = asset.mimeType.split(";")[0].trim();
            finalImages.push(`data:${cleanMime};base64,${arrayBufferToBase64(asset.buffer)}`);
            loadedRefPaths.push(candidatePath);
          }
        } catch {
          // Missing candidate falls through cleanly
        }
      }

      if (loadedRefPaths.length === 0 && body?.fallbackStyleRefPath) {
        const fbPath = String(body.fallbackStyleRefPath || "").trim();
        if (SAFE_PRESET_STYLE_REF_RE.test(fbPath)) {
          try {
            const asset = await options.loadStaticAsset(fbPath);
            if (
              asset &&
              asset.buffer &&
              asset.buffer.byteLength > 0 &&
              String(asset.mimeType || "").startsWith("image/")
            ) {
              const cleanMime = asset.mimeType.split(";")[0].trim();
              finalImages.push(`data:${cleanMime};base64,${arrayBufferToBase64(asset.buffer)}`);
              loadedRefPaths.push(fbPath);
            }
          } catch {}
        }
      }
    }
    styleRefAttached = loadedRefPaths.length > 0;
  } else if (supportsMultiStyleRef && body?.hasStyleRefImage) {
    // Backward compatibility if a client already included style ref in images[]
    styleRefAttached = true;
    loadedRefPaths = ["legacy"];
  }

  const finalPrompt = assemblePromptFromBlocks(body?.promptBlocks, rawPrompt, styleRefAttached);

  if (!isConnectivityTest && !finalPrompt) {
    throw new Error("提示词不能为空");
  }
  if (!isConnectivityTest && finalImages.length === 0) {
    throw new Error("请至少提供一张模型底图");
  }

  // ------------------------------------------
  // Track A: BYOK (用户自带 API Key — 0 点数消耗，纯无状态透传)
  // ------------------------------------------
  if (channel === "byok") {
    const byok = body?.byok || {};
    const provider = byok.provider || "ark";
    const apiKey = String(byok.apiKey || "").trim();
    const baseUrl = String(byok.baseUrl || "").trim() || undefined;
    const model = String(byok.model || "").trim() || undefined;

    if (!apiKey) {
      throw new Error("请先填写你自己的 API Key");
    }

    if (isConnectivityTest) {
      // Lightweight 64x64 solid PNG (>=15px minimum required by Volcengine Seedream)
      const tinyTestImage =
        "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAAUUlEQVR42u3PMQ0AMAgAMJh/nRxcSJgKDpLWQbN64rIXxwkICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAjs+/MmA0Czug6eAAAAAElFTkSuQmCC";
      const testPrompt = "保持原图，极简灰白方块模型测试";
      if (provider === "quickrouter") {
        await callQuickRouterImage({
          apiKey,
          baseUrl: baseUrl || DEFAULT_QUICKROUTER_BASE_URL,
          model: model || DEFAULT_QUICKROUTER_MODEL,
          prompt: testPrompt,
          images: [tinyTestImage],
          size: "1K",
        });
      } else if (provider === "gemini") {
        await callGeminiImageEdit({ apiKey, baseUrl, model, prompt: testPrompt, images: [tinyTestImage], size: "1K" });
      } else if (provider === "ark") {
        await callVolcengineSeedream({
          apiKey,
          baseUrl,
          model,
          prompt: testPrompt,
          images: [tinyTestImage],
          size: "1K",
        });
      } else {
        await callOpenAiCompatibleImage({ apiKey, baseUrl, model, prompt: testPrompt, images: [], size: "1K" });
      }
      return { ok: true, tested: true, message: "API 连通性测试成功！" };
    }

    let result;
    if (provider === "quickrouter") {
      result = await callQuickRouterImage({
        apiKey,
        baseUrl: baseUrl || DEFAULT_QUICKROUTER_BASE_URL,
        model: model || DEFAULT_QUICKROUTER_MODEL,
        prompt: finalPrompt,
        images: finalImages,
        size: quality.size,
        aspectRatio: body?.aspectRatio,
        preserveComposition,
        background,
        outputFormat,
      });
    } else if (provider === "ark") {
      result = await callVolcengineSeedream({
        apiKey,
        baseUrl,
        model,
        prompt: finalPrompt,
        images: finalImages,
        size: quality.size,
        aspectRatio: body?.aspectRatio,
        background,
        outputFormat,
      });
    } else if (provider === "gemini") {
      result = await callGeminiImageEdit({
        apiKey,
        baseUrl,
        model,
        prompt: finalPrompt,
        images: finalImages,
        size: quality.size,
        aspectRatio: body?.aspectRatio,
        preserveComposition,
        background,
        outputFormat,
      });
    } else {
      result = await callOpenAiCompatibleImage({
        apiKey,
        baseUrl,
        model,
        prompt: finalPrompt,
        images: finalImages,
        size: quality.size,
        aspectRatio: body?.aspectRatio,
        background,
        outputFormat,
      });
    }

    return {
      ok: true,
      channel: "byok",
      imageDataUrl: result.imageDataUrl,
      modelUsed: result.modelUsed,
      styleRefApplied: styleRefAttached,
      styleRefCount: loadedRefPaths.length,
    };
  }

  // ------------------------------------------
  // Track B: Official Channel (QuickRouter.AI 多引擎 + 火山豆包 Seedream 暂留 — 扣减点数，失败自动退回)
  // ------------------------------------------
  const spec = resolveOfficialRenderSpec(body?.officialModel, body?.size, env);
  const quickrouterApiKey = env && env.QUICKROUTER_API_KEY;
  const arkApiKey = env && env.ARK_API_KEY;

  if (spec.provider === "quickrouter" && !quickrouterApiKey) {
    const err = new Error(
      arkApiKey
        ? `当前所选引擎 (${spec.modelLabel}) 需要服务端配置 QUICKROUTER_API_KEY；请先在 Cloudflare 填写密钥，或临时切换至下方豆包 Seedream /「自带 API」。`
        : "官方通道尚未在服务端配置 QUICKROUTER_API_KEY（或 ARK_API_KEY），请先在 Cloudflare 环境变量中填入密钥，或切换到「自带 API 免费用」模式。"
    );
    err.code = "OFFICIAL_NOT_CONFIGURED";
    throw err;
  }

  if (spec.provider === "ark" && !arkApiKey) {
    const err = new Error(
      quickrouterApiKey
        ? `豆包 ${spec.modelLabel} 尚未配置 ARK_API_KEY，请切换上方 QuickRouter.AI 引擎（如 Gemini 3.1 Flash / GPT Image 2.6）立即出图。`
        : "官方通道尚未在服务端配置密钥（你可先切换到「自带 API 免费用」模式立即使用）"
    );
    err.code = "OFFICIAL_NOT_CONFIGURED";
    throw err;
  }

  const passkey = body?.passkey;
  const deduction = await deductWalletCredits(env, passkey, spec.cost, clientIp);
  if (!deduction.ok) {
    const err = new Error(
      `当前通行证剩余点数不足（${spec.modelLabel} ${spec.sizeLabel} 需要 ${spec.cost} 点，当前剩余 ${deduction.wallet.credits} 点）。请充值点数、切换更省点模式，或使用「自带 API」。`
    );
    err.code = "INSUFFICIENT_CREDITS";
    err.wallet = deduction.wallet;
    throw err;
  }

  const effectiveBg = spec.supportsTransparent ? background : "auto";
  const effectiveFormat = spec.supportsTransparent ? outputFormat : undefined;

  try {
    const result =
      spec.provider === "quickrouter"
        ? await callQuickRouterImage({
            apiKey: quickrouterApiKey,
            baseUrl: (env && env.QUICKROUTER_BASE_URL) || DEFAULT_QUICKROUTER_BASE_URL,
            model: spec.modelId,
            protocol: spec.protocol,
            prompt: finalPrompt,
            images: finalImages,
            size: spec.size,
            aspectRatio: body?.aspectRatio,
            preserveComposition,
            background: effectiveBg,
            outputFormat: effectiveFormat,
          })
        : await callVolcengineSeedream({
            apiKey: arkApiKey,
            baseUrl: (env && env.ARK_BASE_URL) || DEFAULT_ARK_BASE_URL,
            model: spec.modelId,
            prompt: finalPrompt,
            images: finalImages,
            size: spec.size,
            aspectRatio: body?.aspectRatio,
            background: effectiveBg,
            outputFormat: effectiveFormat,
          });

    return {
      ok: true,
      channel: "official",
      imageDataUrl: result.imageDataUrl,
      modelUsed: result.modelUsed,
      officialModelUsed: spec.key,
      officialProviderUsed: spec.provider,
      styleRefApplied: styleRefAttached,
      styleRefCount: loadedRefPaths.length,
      sizeUsed: spec.size,
      costCredits: spec.cost,
      wallet: deduction.wallet,
    };
  } catch (renderErr) {
    // Upstream failed -> refund deducted credits immediately so user never loses points!
    const refundedWallet = await refundWalletCredits(env, passkey, spec.cost);
    renderErr.wallet = refundedWallet || deduction.wallet;
    throw renderErr;
  }
}

// ==========================================
// AI 摆拍教练 / 站尸诊断视觉分析 (默认 Gemini Helium，按次扣点，失败退点)
// ==========================================
const VALID_POSE_PRESET_IDS = [
  "heroic_s_stand",
  "guard_weapon_face",
  "diamond_charge",
  "upward_sweep",
  "low_crouch_dash",
  "wide_perspective_slash",
  "aerial_triangle_hover",
  "full_burst_x",
];

export function resolvePoseCoachCost(env) {
  const raw = env && env.POSE_COACH_COST != null ? Number(env.POSE_COACH_COST) : NaN;
  if (Number.isFinite(raw) && raw >= 0 && raw <= 20) return Math.round(raw);
  return COST_PER_POSE_COACH;
}

export function resolvePoseCoachModel(env) {
  const raw = env && env.QUICKROUTER_VISION_MODEL ? String(env.QUICKROUTER_VISION_MODEL).trim() : "";
  return raw || DEFAULT_QUICKROUTER_VISION_MODEL;
}

function clampNormCoord(v) {
  const num = Number(v);
  if (!Number.isFinite(num)) return 0.5;
  const scaled = num > 1.5 ? num / 1000 : num;
  return Math.max(0.02, Math.min(0.98, Math.round(scaled * 1000) / 1000));
}

function normalizePointPair(pt) {
  if (!Array.isArray(pt) || pt.length < 2) return null;
  const x = Number(pt[0]);
  const y = Number(pt[1]);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  return [clampNormCoord(x), clampNormCoord(y)];
}

function normalizePoseCoachPayload(raw, mode) {
  const safe = raw && typeof raw === "object" ? raw : {};
  const scoreRaw = Number(safe.dynamismScore);
  const dynamismScore = Number.isFinite(scoreRaw)
    ? Math.max(5, Math.min(100, Math.round(scoreRaw)))
    : mode === "breakdown"
    ? 84
    : 38;

  const detectedSubject = String(safe.detectedSubject || "人形机甲模型").trim().slice(0, 60);
  const detectedLoadout = Array.isArray(safe.detectedLoadout)
    ? safe.detectedLoadout
        .map((x) => String(x || "").trim())
        .filter(Boolean)
        .slice(0, 6)
    : [];
  const summary = String(
    safe.summary ||
      (mode === "breakdown"
        ? "已完成姿态几何与空间覆盖拆解，可对照骨骼引导线调整实体关节。"
        : "检测到躯干与肩髋偏平行、画面边角存在可利用负空间，建议按下方清单微调关节。")
  )
    .trim()
    .slice(0, 220);

  const issues = Array.isArray(safe.issues)
    ? safe.issues
        .map((x) => String(x || "").trim())
        .filter(Boolean)
        .slice(0, 5)
    : [];

  const recommendedPoses = [];
  if (Array.isArray(safe.recommendedPoses)) {
    for (const item of safe.recommendedPoses) {
      const pid = String(item?.poseId || "").trim();
      if (VALID_POSE_PRESET_IDS.includes(pid) && !recommendedPoses.some((r) => r.poseId === pid)) {
        recommendedPoses.push({
          poseId: pid,
          reason: String(item?.reason || "契合当前机体武装与比例").trim().slice(0, 90),
        });
      }
      if (recommendedPoses.length >= 3) break;
    }
  }
  if (recommendedPoses.length === 0) {
    recommendedPoses.push(
      { poseId: "heroic_s_stand", reason: "最稳妥的王道去站尸微调，极高保留机体漆面细节" },
      { poseId: "guard_weapon_face", reason: "转出武器/盾牌宽面并错开肩髋，立显展品张力" }
    );
  }

  const allowedParts = ["头部", "肩部", "腰部", "手臂", "武器/盾牌", "背包", "腿脚", "机位"];
  const allowedColorKeys = ["spine", "tilt", "twist", "limb", "space", "camera"];
  const checklist = Array.isArray(safe.checklist)
    ? safe.checklist
        .filter((it) => it && (it.action || it.detail))
        .slice(0, 8)
        .map((it, idx) => {
          const rawPart = String(it.part || "腰部").trim();
          const part = allowedParts.includes(rawPart) ? rawPart : "手臂";
          const rawColor = String(it.colorKey || "twist").trim();
          const colorKey = allowedColorKeys.includes(rawColor) ? rawColor : "twist";
          return {
            id: String(it.id || `step_${idx + 1}`).trim(),
            part,
            action: String(it.action || "").trim().slice(0, 48),
            detail: String(it.detail || "").trim().slice(0, 140),
            colorKey,
            overlayId: it.overlayId ? String(it.overlayId).trim() : undefined,
          };
        })
    : [];

  const cameraTip = {
    angle: String(safe.cameraTip?.angle || "手机降至机体胸口高度，微仰拍 10°~15°").trim().slice(0, 90),
    focalHint: String(
      safe.cameraTip?.focalHint || "切 0.8x~1x 略广角靠近前景武器或前脚，拉出近大远小透视"
    )
      .trim()
      .slice(0, 110),
  };

  const ov = safe.overlays && typeof safe.overlays === "object" ? safe.overlays : {};

  const spinePts = Array.isArray(ov.spine?.points)
    ? ov.spine.points.map(normalizePointPair).filter(Boolean).slice(0, 5)
    : [];
  const spine = {
    shapeLabel: String(ov.spine?.shapeLabel || "体干压【S字】").trim().slice(0, 28),
    points:
      spinePts.length >= 2
        ? spinePts
        : [
            [0.5, 0.24],
            [0.52, 0.42],
            [0.48, 0.56],
          ],
  };

  const sA = normalizePointPair(ov.shoulderLine?.a);
  const sB = normalizePointPair(ov.shoulderLine?.b);
  const shoulderLine =
    sA && sB
      ? { a: sA, b: sB, label: String(ov.shoulderLine?.label || "肩线倾角").trim().slice(0, 22) }
      : undefined;

  const hA = normalizePointPair(ov.hipLine?.a);
  const hB = normalizePointPair(ov.hipLine?.b);
  const hipLine =
    hA && hB
      ? { a: hA, b: hB, label: String(ov.hipLine?.label || "髋线反向倾斜").trim().slice(0, 22) }
      : undefined;

  const allowedKinds = ["twist", "tilt", "limb", "weapon", "motion"];
  const arrows = Array.isArray(ov.arrows)
    ? ov.arrows
        .map((ar, idx) => {
          const from = normalizePointPair(ar?.from);
          const to = normalizePointPair(ar?.to);
          if (!from || !to) return null;
          const kind = allowedKinds.includes(String(ar?.kind || "")) ? String(ar.kind) : "twist";
          return {
            id: String(ar?.id || `arrow_${idx + 1}`).trim(),
            kind,
            from,
            to,
            curved: Boolean(ar?.curved),
            label: String(ar?.label || "").trim().slice(0, 26),
          };
        })
        .filter(Boolean)
        .slice(0, 6)
    : [];

  const legLines = Array.isArray(ov.legLines)
    ? ov.legLines
        .map((lg, idx) => {
          const pts = Array.isArray(lg?.points)
            ? lg.points.map(normalizePointPair).filter(Boolean).slice(0, 4)
            : [];
          if (pts.length < 2) return null;
          return {
            id: String(lg?.id || `leg_${idx + 1}`).trim(),
            points: pts,
            label: String(lg?.label || "Z字折腿").trim().slice(0, 22),
          };
        })
        .filter(Boolean)
        .slice(0, 2)
    : [];

  const spaceZones = Array.isArray(ov.spaceZones)
    ? ov.spaceZones
        .map((zn, idx) => {
          const rawX = Number(zn?.x);
          const rawY = Number(zn?.y);
          const rawW = Number(zn?.w);
          const rawH = Number(zn?.h);
          if (![rawX, rawY, rawW, rawH].every(Number.isFinite)) return null;
          const x = clampNormCoord(rawX);
          const y = clampNormCoord(rawY);
          const wScaled = rawW > 1.5 ? rawW / 1000 : rawW;
          const hScaled = rawH > 1.5 ? rawH / 1000 : rawH;
          const w = Math.max(0.08, Math.min(0.65, Math.round(wScaled * 1000) / 1000));
          const h = Math.max(0.08, Math.min(0.65, Math.round(hScaled * 1000) / 1000));
          const angleDeg = Number.isFinite(Number(zn?.angleDeg))
            ? Math.max(-45, Math.min(45, Math.round(Number(zn.angleDeg))))
            : 0;
          return {
            id: String(zn?.id || `space_${idx + 1}`).trim(),
            x: Math.min(x, 0.96 - w),
            y: Math.min(y, 0.96 - h),
            w,
            h,
            angleDeg,
            label: String(zn?.label || "武器/装备填补空间").trim().slice(0, 26),
          };
        })
        .filter(Boolean)
        .slice(0, 3)
    : [];

  let silhouette;
  if (ov.silhouette && Array.isArray(ov.silhouette.points)) {
    const silPts = ov.silhouette.points.map(normalizePointPair).filter(Boolean).slice(0, 5);
    const shapeRaw = String(ov.silhouette.shape || "");
    const shape =
      shapeRaw === "triangle" || shapeRaw === "diamond" || shapeRaw === "x"
        ? shapeRaw
        : null;
    if (shape && silPts.length >= 3) {
      silhouette = {
        shape,
        label: String(ov.silhouette.label || "").trim().slice(0, 24),
        points: silPts,
      };
    }
  }

  return {
    mode,
    dynamismScore,
    detectedSubject,
    detectedLoadout,
    summary,
    issues,
    recommendedPoses,
    checklist,
    cameraTip,
    overlays: {
      spine,
      shoulderLine,
      hipLine,
      arrows,
      legLines,
      spaceZones,
      silhouette,
    },
  };
}

function buildPoseCoachSystemPrompt(mode, targetPoseLabel) {
  const modeGoal =
    mode === "breakdown"
      ? "当前任务是【已摆拍效果图的骨骼与构图拆解（breakdown）】：准确标出画面中已成立的躯干曲线（S/Z/く/>）、肩髋反向倾角、双腿折线（Z字/逆S字）、以及武器/盾牌/背包成功覆盖的空间区域，并给出玩家可以照着掰实体模型关节的复现清单。"
      : `当前任务是【站尸体检与实体掰关节教练（diagnose）】：审视用户上传的模型照片，找出导致“站尸僵硬感”的几何问题，并在原图坐标上画出彩色调整引导线与空间填补框${
          targetPoseLabel ? `（重点朝目标姿势「${targetPoseLabel}」方向给出针对性关节微调）` : ""
        }，同时从 8 个内置姿势 ID 中推荐最契合当前武装的 2~3 个方案。`;

  return `你是顶级高达/GK/机甲模型摆拍导演，精通 6 层机甲动态摆拍几何语法：
1. 脊柱体干线（绿线）：拒绝笔直「|」，必须压出 S / 逆S / Z / く / > 之一。
2. 肩髋错位与双轴扭转（青线+橙箭头）：肩线与髋线反向倾斜（Contrapposto），同时做水平拧腰 + 纵向前倾/后仰，配合微耸肩（怒り肩）与收下巴微偏头。
3. 肢体分离与双腿节奏（红线）：手肘外张留出腋下/腕与躯干负空间缝隙；浮空时一腿深 Z 折 + 一腿缓 S 舒展；接地时沉髋大跨步 + 脚踝内扣蹬地；前探手与前跨脚尽量异侧错开。
4. 武器/盾牌/背包填补空间（紫框）：亮出武器宽面或盾面（忌侧面成细棍），用武器、盾牌或背包翼填补画面空荡区域；持握角刻意呈一直线或 90°/锐角急折。
5. 宏观大剪影：收束进 △ 三角、◇ 菱形或 X 字大轮廓。
6. 机位与透视：略降机位微仰拍 + 略广角突出前景武器/前脚的近大远小透视。

${modeGoal}

可选内置推荐 poseId（仅能从以下 8 个精确值中挑选）：
- "heroic_s_stand"（王道英雄站姿 · Lv.1保真微调）
- "guard_weapon_face"（持械亮面戒备 · Lv.1保真）
- "diamond_charge"（低重心菱形蓄力 ◇ · Lv.2接地）
- "upward_sweep"（下切上挑斩击 · Lv.2接地）
- "low_crouch_dash"（单膝蹲伏突进 > · Lv.2低重心）
- "wide_perspective_slash"（广角强透视破框斩 · Lv.3强透视）
- "aerial_triangle_hover"（浮空稳态三角 △ · Lv.3浮空）
- "full_burst_x"（全武装 X 字展开 · Lv.3双枪/浮游炮/大背包）

坐标系严格规范（极其重要！）：
- 所有点位 [x, y] 与矩形 x, y, w, h 必须使用 0 到 1000 的整数坐标（原点 [0, 0] 为图像左上角，[1000, 1000] 为右下角），精准贴合图中模型头、肩、胸、腰、胯、膝、踝、武器及周边空白区真实位置！
- 所有标签文字必须简洁、锐利、用简体中文（不超过 12 个字），禁止英文乱码或空话。

请严格只输出纯 JSON 对象，不要包含 markdown 代码块或额外解释，JSON 结构如下：
{
  "dynamismScore": 35,
  "detectedSubject": "如：海牛高达 1/100 实体涂装模型",
  "detectedLoadout": ["光束步枪", "左臂盾牌", "翼状浮游炮背包"],
  "summary": "一句直击要害的总评（40~80字）",
  "issues": ["躯干笔直缺少S/く折曲", "双肩与髋线水平无倾角", "右侧画面大面积留白未用武器覆盖"],
  "recommendedPoses": [
    { "poseId": "heroic_s_stand", "reason": "简短推荐理由" },
    { "poseId": "guard_weapon_face", "reason": "简短推荐理由" }
  ],
  "checklist": [
    {
      "id": "c1",
      "part": "头部|肩部|腰部|手臂|武器/盾牌|背包|腿脚|机位",
      "action": "一句话动作标题（如：微耸双肩 + 下巴内收）",
      "detail": "具体实体掰关节度数与方向建议（30~60字）",
      "colorKey": "spine|tilt|twist|limb|space|camera",
      "overlayId": "关联的 spine / shoulder / hip / arrow_1 / leg_1 / space_1"
    }
  ],
  "cameraTip": {
    "angle": "机位高度与仰俯角建议",
    "focalHint": "广角焦段与前景透视建议"
  },
  "overlays": {
    "spine": {
      "shapeLabel": "体干压【S字】",
      "points": [[500, 220], [525, 380], [485, 540]]
    },
    "shoulderLine": { "a": [390, 310], "b": [610, 285], "label": "肩线右高左低" },
    "hipLine": { "a": [420, 535], "b": [585, 560], "label": "髋线反向倾斜" },
    "arrows": [
      { "id": "arrow_1", "kind": "twist", "from": [430, 445], "to": [575, 430], "curved": true, "label": "上半身逆时针拧腰" },
      { "id": "arrow_2", "kind": "limb", "from": [375, 360], "to": [310, 395], "curved": false, "label": "手肘外张留腋下空隙" }
    ],
    "legLines": [
      { "id": "leg_1", "points": [[455, 565], [410, 725], [385, 885]], "label": "前腿沉髋内扣蹬地" },
      { "id": "leg_2", "points": [[555, 570], [625, 735], [645, 885]], "label": "后腿缓S舒展" }
    ],
    "spaceZones": [
      { "id": "space_1", "x": 635, "y": 210, "w": 270, "h": 310, "angleDeg": -12, "label": "亮出武器宽面填此空" }
    ],
    "silhouette": {
      "shape": "triangle",
      "label": "整体收束△剪影",
      "points": [[500, 140], [180, 900], [840, 880]]
    }
  }
}`;
}

function extractJsonObjectFromText(rawText) {
  const txt = String(rawText || "").trim();
  if (!txt) throw new Error("视觉模型未返回内容");
  const fenced = txt.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : txt;
  try {
    return JSON.parse(candidate);
  } catch {
    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(candidate.slice(start, end + 1));
    }
    throw new Error("视觉诊断返回格式异常，已自动退回点数，请重试");
  }
}

async function callGeminiVisionPoseCoach({
  apiKey,
  baseUrl,
  model,
  imageDataUrl,
  systemPrompt,
  userPrompt,
}) {
  let cleanBase = String(baseUrl || DEFAULT_QUICKROUTER_BASE_URL).replace(/\/+$/, "");
  if (!/\/v1beta$/i.test(cleanBase) && !/\/v1$/i.test(cleanBase)) {
    cleanBase = `${cleanBase}/v1beta`;
  }
  const isGoogleOfficial = cleanBase.includes("generativelanguage.googleapis.com");
  const parsed = parseDataUri(imageDataUrl);
  const url = isGoogleOfficial
    ? `${cleanBase}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`
    : `${cleanBase}/models/${encodeURIComponent(model)}:generateContent`;

  const headers = { "Content-Type": "application/json" };
  if (!isGoogleOfficial) {
    headers.Authorization = `Bearer ${apiKey}`;
  }

  const resp = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [
        {
          role: "user",
          parts: [
            { inlineData: { mimeType: parsed.mimeType, data: parsed.base64 } },
            { text: userPrompt },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.25,
        responseMimeType: "application/json",
      },
    }),
  });

  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    const msg = data?.error?.message || data?.message || `HTTP ${resp.status}`;
    const err = new Error(`视觉分析请求失败 (${model}): ${msg}`);
    err.status = resp.status;
    throw err;
  }

  const parts = data?.candidates?.[0]?.content?.parts || [];
  const textOut = parts
    .map((p) => (typeof p?.text === "string" ? p.text : ""))
    .join("\n")
    .trim();
  return { parsedJson: extractJsonObjectFromText(textOut), modelUsed: model };
}

async function callOpenAiVisionPoseCoach({
  apiKey,
  baseUrl,
  model,
  imageDataUrl,
  systemPrompt,
  userPrompt,
}) {
  let cleanBase = String(baseUrl || "https://api.openai.com/v1").replace(/\/+$/, "");
  if (!/\/v1$/i.test(cleanBase)) {
    cleanBase = `${cleanBase}/v1`;
  }
  const resp = await fetch(`${cleanBase}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: model || "gpt-4o-mini",
      temperature: 0.25,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content: [
            { type: "image_url", image_url: { url: imageDataUrl } },
            { type: "text", text: userPrompt },
          ],
        },
      ],
    }),
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    const msg = data?.error?.message || data?.message || `HTTP ${resp.status}`;
    throw new Error(`视觉分析请求失败 (${model}): ${msg}`);
  }
  const textOut = data?.choices?.[0]?.message?.content || "";
  return { parsedJson: extractJsonObjectFromText(textOut), modelUsed: model || "gpt-4o-mini" };
}

export async function processPoseCoachRequest(env, body, clientIp = "unknown") {
  const channel = body?.channel === "byok" ? "byok" : "official";
  const mode = body?.mode === "breakdown" ? "breakdown" : "diagnose";
  const imageDataUrl = String(body?.image || "").trim();
  const targetPoseLabel = String(body?.targetPoseLabel || "").trim().slice(0, 60);

  if (!imageDataUrl || !imageDataUrl.startsWith("data:image")) {
    throw new Error("请先上传一张需要诊断或拆解的模型照片");
  }

  const systemPrompt = buildPoseCoachSystemPrompt(mode, targetPoseLabel);
  const userPrompt =
    mode === "breakdown"
      ? "请分析这张已经摆好姿势的模型照片，在 0~1000 坐标系上精准标出它的躯干曲线、肩髋倾角、双腿折线、武器/背包空间覆盖框与动作方向箭头，并整理出可供玩家复刻这套姿势的分关节掰动清单。"
      : `请以专业高达/GK摆拍导演视角，诊断这张模型照片的站尸问题，并在 0~1000 坐标系上精准标注各关节调整方向与建议用武器/盾牌/背包填补的空白区域${
          targetPoseLabel ? `（目标参考姿势：${targetPoseLabel}）` : ""
        }。`;

  // Track A: BYOK (0 credits)
  if (channel === "byok") {
    const byok = body?.byok || {};
    const provider = byok.provider || "quickrouter";
    const apiKey = String(byok.apiKey || "").trim();
    const baseUrl = String(byok.baseUrl || "").trim() || undefined;
    const rawByokModel = String(byok.model || "").trim();
    if (!apiKey) throw new Error("请先填写你自己的 API Key");

    let res;
    if (provider === "quickrouter" || provider === "gemini") {
      // If user's BYOK model is an image-only model, switch automatically to Gemini Helium vision model
      const visionModel =
        rawByokModel && !/image|banana|seedream|grok-imagine/i.test(rawByokModel)
          ? rawByokModel
          : provider === "gemini"
          ? "gemini-2.5-flash"
          : DEFAULT_QUICKROUTER_VISION_MODEL;
      res = await callGeminiVisionPoseCoach({
        apiKey,
        baseUrl:
          baseUrl ||
          (provider === "gemini"
            ? "https://generativelanguage.googleapis.com/v1beta"
            : DEFAULT_QUICKROUTER_BASE_URL),
        model: visionModel,
        imageDataUrl,
        systemPrompt,
        userPrompt,
      });
    } else {
      const visionModel =
        rawByokModel && !/image|seedream|banana/i.test(rawByokModel)
          ? rawByokModel
          : "gpt-4o-mini";
      res = await callOpenAiVisionPoseCoach({
        apiKey,
        baseUrl,
        model: visionModel,
        imageDataUrl,
        systemPrompt,
        userPrompt,
      });
    }

    return {
      ok: true,
      channel: "byok",
      costCredits: 0,
      modelUsed: res.modelUsed,
      analysis: normalizePoseCoachPayload(res.parsedJson, mode),
    };
  }

  // Track B: Official Channel (Gemini Helium via QuickRouter, deduct cost & auto-refund on failure)
  const quickrouterApiKey = env && env.QUICKROUTER_API_KEY;
  if (!quickrouterApiKey) {
    const err = new Error(
      "官方视觉通道尚未配置 QUICKROUTER_API_KEY，请先配置服务端密钥或切换到「自带 API」。"
    );
    err.code = "OFFICIAL_NOT_CONFIGURED";
    throw err;
  }

  const cost = resolvePoseCoachCost(env);
  const primaryModel = resolvePoseCoachModel(env);
  const passkey = body?.passkey;
  const deduction = await deductWalletCredits(env, passkey, cost, clientIp);
  if (!deduction.ok) {
    const err = new Error(
      `当前通行证剩余点数不足（Gemini Helium 摆拍视觉诊断需要 ${cost} 点，当前剩余 ${deduction.wallet.credits} 点）。`
    );
    err.code = "INSUFFICIENT_CREDITS";
    err.wallet = deduction.wallet;
    throw err;
  }

  const baseUrl = (env && env.QUICKROUTER_BASE_URL) || DEFAULT_QUICKROUTER_BASE_URL;
  const modelFallbacks = [primaryModel, "gemini-3.5-flash-lite", "gemini-3.1-flash-lite"].filter(
    (m, i, arr) => m && arr.indexOf(m) === i
  );

  let lastErr = null;
  try {
    for (const candidateModel of modelFallbacks) {
      try {
        const res = await callGeminiVisionPoseCoach({
          apiKey: quickrouterApiKey,
          baseUrl,
          model: candidateModel,
          imageDataUrl,
          systemPrompt,
          userPrompt,
        });
        return {
          ok: true,
          channel: "official",
          costCredits: cost,
          modelUsed: res.modelUsed,
          wallet: deduction.wallet,
          analysis: normalizePoseCoachPayload(res.parsedJson, mode),
        };
      } catch (err) {
        lastErr = err;
        // Only try fallback model on model-not-found / 404 / 400 unsupported model
        if (err?.status !== 404 && err?.status !== 400) {
          throw err;
        }
      }
    }
    throw lastErr || new Error("Gemini 视觉诊断调用失败");
  } catch (coachErr) {
    const refundedWallet = await refundWalletCredits(env, passkey, cost);
    coachErr.wallet = refundedWallet || deduction.wallet;
    throw coachErr;
  }
}

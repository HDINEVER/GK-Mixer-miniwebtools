import React, { useEffect, useMemo, useRef, useState } from "react";

export type ParallaxParticleMode = "none" | "embers" | "stardust" | "cyber";

export interface ParallaxLightPreset {
  id: string;
  label: string;
  hex: string;
}

export const PARALLAX_LIGHT_PRESETS: ParallaxLightPreset[] = [
  { id: "warm", label: "暖金灯", hex: "#FFD79A" },
  { id: "studio", label: "棚拍白", hex: "#F4F8FF" },
  { id: "ice", label: "冷冰蓝", hex: "#7DD3FC" },
  { id: "cyber", label: "赛博紫", hex: "#D8B4FE" },
];

export const PARALLAX_PARTICLE_PRESETS: Array<{
  id: ParallaxParticleMode;
  label: string;
}> = [
  { id: "none", label: "无粒子" },
  { id: "embers", label: "火星" },
  { id: "stardust", label: "星尘" },
  { id: "cyber", label: "荧光" },
];

export interface ParallaxOverlaySwatchItem {
  hex: string;
  label: string;
}

export interface ParallaxOverlayConfig {
  title: string;
  subtitle: string;
  badgeText: string;
  theme: "light" | "dark";
  accentHex: string;
  swatches: ParallaxOverlaySwatchItem[];
  showFrame: boolean;
  showSwatches: boolean;
  cornerRadius: number;
  /** Optional user-selected system or imported font family name */
  fontFamily?: string;
  /** Bumped when a local/custom FontFace finishes loading to force crisp canvas repaint */
  fontEpoch?: number;
}

// Gundam / Mecha Ver.Ka non-serif font stacks (preloaded in index.html)
const MECHA_TITLE_FONT =
  '"Chakra Petch", "Smiley Sans", "Noto Sans SC", "MiSans", "PingFang SC", sans-serif';
const MECHA_TECH_FONT =
  '"Barlow Condensed", "Chakra Petch", "MiSans", "Noto Sans SC", sans-serif';
const MECHA_BODY_FONT =
  '"Chakra Petch", "MiSans", "Noto Sans SC", "PingFang SC", sans-serif';

export function buildParallaxFontStack(
  customFamily: string | undefined,
  role: "title" | "tech" | "body" = "title"
): string {
  const base =
    role === "tech" ? MECHA_TECH_FONT : role === "body" ? MECHA_BODY_FONT : MECHA_TITLE_FONT;
  const cleaned = (customFamily || "")
    .replace(/[\r\n;{}<>]/g, "")
    .trim();
  if (!cleaned) return base;
  // Allow user to enter either a single family name or a comma-separated CSS stack
  const quoted = cleaned.includes(",")
    ? cleaned
    : `"${cleaned.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
  return `${quoted}, ${base}`;
}

const PARTICLE_COUNT = 12;

// Precomputed deterministic particle seeds on CPU (zero per-pixel hashing in fragment shader)
const PARTICLE_SEEDS = Array.from({ length: PARTICLE_COUNT }, (_, i) => {
  const s1 = Math.sin((i + 1) * 12.9898) * 43758.5453;
  const s2 = Math.sin((i + 1) * 78.233 + 1.7) * 43758.5453;
  const s3 = Math.sin((i + 1) * 39.425 + 4.1) * 43758.5453;
  return {
    x: s1 - Math.floor(s1),
    y: s2 - Math.floor(s2),
    r: 0.005 + (s3 - Math.floor(s3)) * 0.006,
    speed: 0.032 + (s1 - Math.floor(s1)) * 0.048,
    phase: i * 1.73,
  };
});

function computeParticleUniforms(timeSec: number, out: Float32Array): Float32Array {
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const p = PARTICLE_SEEDS[i];
    const px = (((p.x + Math.sin(timeSec * (0.45 + p.y * 0.4) + p.phase) * 0.032) % 1) + 1) % 1;
    const py = (((p.y - timeSec * p.speed) % 1) + 1) % 1;
    const twinkle = 0.52 + 0.48 * Math.sin(timeSec * 2.5 + p.phase);
    out[i * 4 + 0] = px;
    out[i * 4 + 1] = py;
    out[i * 4 + 2] = p.r;
    out[i * 4 + 3] = twinkle;
  }
  return out;
}

const VERTEX_SRC = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  vUv.y = 1.0 - vUv.y;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAGMENT_SRC = `#version 300 es
precision highp float;

in vec2 vUv;

uniform sampler2D uBg;
uniform sampler2D uBackFrame;
uniform sampler2D uHero;
uniform sampler2D uFrontHud;
uniform sampler2D uNormal;

uniform vec2 uView;
uniform vec2 uLight;
uniform vec3 uLightColor;
uniform vec2 uResolution;
uniform vec4 uParticles[${PARTICLE_COUNT}];

uniform float uDepth;
uniform float uLift;
uniform float uRelight;
uniform float uShowFrame;
uniform float uHasNormal;
uniform float uHasAlpha;
uniform float uHasCleanBg;
uniform float uParticleMode;
uniform float uRadiusPx;

out vec4 outColor;

vec3 sampleClamped(sampler2D tex, vec2 uv) {
  return texture(tex, clamp(uv, 0.002, 0.998)).rgb;
}

vec4 sampleBounds(sampler2D tex, vec2 uv) {
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
    return vec4(0.0);
  }
  return texture(tex, uv);
}

vec3 computeHeroNormal(vec2 uv) {
  vec2 px = vec2(1.4) / max(uResolution, vec2(256.0));
  if (uHasNormal > 0.5) {
    // 5-tap micro-filtered tangent normal suppresses 8-bit quantization flicker while preserving armor planes
    vec3 nm = sampleClamped(uNormal, uv) * 0.44
            + sampleClamped(uNormal, uv + vec2(px.x, 0.0)) * 0.14
            + sampleClamped(uNormal, uv - vec2(px.x, 0.0)) * 0.14
            + sampleClamped(uNormal, uv + vec2(0.0, px.y)) * 0.14
            + sampleClamped(uNormal, uv - vec2(0.0, px.y)) * 0.14;
    vec3 n = nm * 2.0 - 1.0;
    return normalize(vec3(n.x, -n.y, max(0.28, n.z)));
  }
  // Fast 4-tap central-difference surface relief normal fallback
  vec3 w = vec3(0.299, 0.587, 0.114);
  float lL = dot(sampleClamped(uHero, uv - vec2(px.x, 0.0)), w);
  float lR = dot(sampleClamped(uHero, uv + vec2(px.x, 0.0)), w);
  float lU = dot(sampleClamped(uHero, uv - vec2(0.0, px.y)), w);
  float lD = dot(sampleClamped(uHero, uv + vec2(0.0, px.y)), w);
  return normalize(vec3((lL - lR) * 2.6, (lU - lD) * 2.6, 0.72));
}

float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

void main() {
  vec2 pxPos = (vUv - 0.5) * uResolution;
  float sd = sdRoundBox(pxPos, uResolution * 0.5, min(uRadiusPx, min(uResolution.x, uResolution.y) * 0.45));
  float cornerAlpha = 1.0 - smoothstep(-1.0, 1.0, sd);
  if (cornerAlpha <= 0.001) {
    outColor = vec4(0.0);
    return;
  }

  // Hover-driven depth expansion: resting = calm flat card, hover / auto-orbit = vivid 3D relief pop-out
  float lift = clamp(uLift, 0.0, 1.0);
  float effDepth = uDepth * (0.06 + 0.94 * lift);
  float aspect = uResolution.x / max(1.0, uResolution.y);

  // 1. L1 Background Plate (recesses backward when lifted)
  vec2 bgUv = (vUv - 0.5) * (1.0 - 0.14 * effDepth) + 0.5 - uView * (0.064 * effDepth);
  vec3 col = sampleClamped(uBg, bgUv);
  if (uHasAlpha > 0.5 && uHasCleanBg < 0.5) {
    col *= 0.78;
  }

  // Soft studio point-light pool on background
  float bgLightDist = length((uLight - vUv) * vec2(aspect, 1.0));
  float bgLightGlow = 1.0 / (1.0 + bgLightDist * bgLightDist * 4.2);
  col += uLightColor * bgLightGlow * (0.08 + 0.12 * lift) * uRelight;

  // 2. L1.5 Back Mecha Blueprint Frame & Watermark (BEHIND the transparent Gundam!)
  if (uShowFrame > 0.5) {
    vec2 backHudUv = (vUv - 0.5) * (1.0 - 0.05 * effDepth) + 0.5 - uView * (0.022 * effDepth);
    vec4 backHud = sampleBounds(uBackFrame, backHudUv);
    col = mix(col, backHud.rgb, backHud.a);
  }

  // 3. L2 Hero Model Layer (pops forward on hover with slight relief scale + cast shadow + 3D point light)
  float heroPopScale = 1.0 - (0.036 * lift * min(1.3, uDepth));
  vec2 heroUv;
  if (uHasAlpha > 0.5) {
    heroUv = (vUv - 0.5) * heroPopScale + 0.5 + uView * (0.044 * effDepth);
  } else {
    float radial = smoothstep(0.75, 0.05, length(vUv - 0.5));
    heroUv = (vUv - 0.5) * (1.0 - 0.06 * effDepth) + 0.5 + uView * ((0.038 * radial - 0.016) * effDepth);
  }

  vec4 hero = sampleBounds(uHero, heroUv);
  float heroMask = uHasAlpha > 0.5 ? hero.a : 1.0;

  // Dynamic 3D shadow cast by transparent hero onto L1 + L1.5 (deepens dramatically on hover!)
  if (uHasAlpha > 0.5) {
    vec2 shadowOffset = (uLight - vec2(0.5)) * (0.022 + 0.028 * lift) + uView * (0.045 * effDepth);
    float shadowAlpha = sampleBounds(uHero, heroUv + shadowOffset).a;
    col *= (1.0 - shadowAlpha * (0.14 + 0.34 * lift) * min(1.25, uDepth));
  }

  // Real-time WebGL2 3D Point-Light Relighting (calm ambient when idle, vivid specular when lifted)
  vec3 heroRgb = hero.rgb;
  float effRelight = uRelight * (0.28 + 0.72 * lift);
  if (effRelight > 0.001) {
    vec3 N = computeHeroNormal(heroUv);
    vec3 L = normalize(vec3((uLight.x - vUv.x) * 2.25, -(uLight.y - vUv.y) * 2.25, 0.65));
    vec3 V = normalize(vec3(-uView.x * 0.48, uView.y * 0.48, 1.0));
    vec3 H = normalize(L + V);
    float dist = length((uLight - vUv) * vec2(aspect, 1.0));
    float atten = 1.0 / (1.0 + dist * dist * 2.2);
    float diff = max(dot(N, L), 0.0);
    float specPow = uHasNormal > 0.5 ? 24.0 : 18.0;
    float spec = pow(max(dot(N, H), 0.0), specPow);
    float rim = pow(1.0 - max(dot(N, V), 0.0), 2.4) * (0.12 + 0.2 * lift);
    vec3 lit = heroRgb * (0.72 + 0.58 * diff * atten * uLightColor)
             + uLightColor * (spec * (uHasNormal > 0.5 ? 0.52 : 0.3) + rim) * atten;
    heroRgb = mix(heroRgb, lit, effRelight);
  }

  col = mix(col, heroRgb, heroMask);

  // 4. Lightweight CPU-hoisted 3D Particles (only 12 simple distance checks per pixel)
  if (uParticleMode > 0.5) {
    vec2 pUv = vUv + uView * (0.068 * effDepth);
    vec3 pCol = uParticleMode < 1.5
      ? vec3(1.0, 0.55, 0.18)
      : (uParticleMode < 2.5 ? vec3(0.95, 0.98, 1.0) : vec3(0.28, 0.88, 1.0));
    float pAccum = 0.0;
    for (int i = 0; i < ${PARTICLE_COUNT}; i++) {
      vec4 pt = uParticles[i];
      vec2 delta = (pUv - pt.xy) * vec2(aspect, 1.0);
      float d2 = dot(delta, delta);
      float r2 = pt.z * pt.z * 5.2;
      if (d2 < r2) {
        pAccum += (1.0 - d2 / r2) * pt.w;
      }
    }
    col += pCol * min(1.0, pAccum * (0.45 + 0.45 * lift)) * 0.72;
  }

  // 5. L3 Front Floating Mecha Nameplate HUD (pops highest forward in front of Gundam!)
  if (uShowFrame > 0.5) {
    float hudPopScale = 1.0 - (0.018 * lift * min(1.2, uDepth));
    vec2 hudUv = (vUv - 0.5) * hudPopScale + 0.5 + uView * (0.072 * effDepth);
    // Subtle floating shadow under front nameplate when lifted
    if (lift > 0.02) {
      float hudShadow = sampleBounds(uFrontHud, hudUv - vec2(0.0, 0.01 * lift) + uView * (0.015 * effDepth)).a;
      col *= (1.0 - hudShadow * 0.24 * lift);
    }
    vec4 frontHud = sampleBounds(uFrontHud, hudUv);
    col = mix(col, frontHud.rgb, frontHud.a);
  }

  // Subtle metallic bevel sheen across card glass when tilted
  float sheenBand = smoothstep(0.38, 0.0, abs((vUv.x * 0.7 + vUv.y * 0.3) - (0.5 + uView.x * 0.36)));
  col += vec3(1.0) * sheenBand * (0.015 + 0.055 * lift);

  outColor = vec4(col, cornerAlpha);
}
`;

function hexToUnitRgb(hex: string): [number, number, number] {
  const clean = String(hex || "#F4F8FF").replace(/^#/, "");
  if (clean.length !== 6) return [1, 0.96, 0.9];
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return [
    Number.isFinite(r) ? r : 1,
    Number.isFinite(g) ? g : 0.96,
    Number.isFinite(b) ? b : 0.9,
  ];
}

function particleModeToFloat(mode: ParallaxParticleMode): number {
  if (mode === "embers") return 1;
  if (mode === "stardust") return 2;
  if (mode === "cyber") return 3;
  return 0;
}

/** Draw a 45° chamfered mecha plate path (selective corners) */
function drawChamferPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  cTL: number,
  cTR: number,
  cBR: number,
  cBL: number
) {
  ctx.beginPath();
  ctx.moveTo(x + cTL, y);
  ctx.lineTo(x + w - cTR, y);
  if (cTR > 0) ctx.lineTo(x + w, y + cTR);
  ctx.lineTo(x + w, y + h - cBR);
  if (cBR > 0) ctx.lineTo(x + w - cBR, y + h);
  ctx.lineTo(x + cBL, y + h);
  if (cBL > 0) ctx.lineTo(x, y + h - cBL);
  ctx.lineTo(x, y + cTL);
  if (cTL > 0) ctx.lineTo(x + cTL, y);
  ctx.closePath();
}

/**
 * Layer L1.5 (BEHIND the transparent hero model!):
 * Renders Gunpla Ver.Ka blueprint technical back-frame, giant subtle stencil watermark,
 * targeting reticle arc, and aerospace scale ticks so the Gundam's wings & armor
 * dramatically overlap IN FRONT of the frame for genuine 3D break-out depth!
 */
export function renderParallaxBackFrameCanvas(
  width: number,
  height: number,
  cfg: ParallaxOverlayConfig
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(64, Math.round(width));
  canvas.height = Math.max(64, Math.round(height));
  const ctx = canvas.getContext("2d");
  if (!ctx || !cfg.showFrame) return canvas;

  const w = canvas.width;
  const h = canvas.height;
  const s = Math.min(w, h) / 720;
  const isDark = cfg.theme === "dark";
  const accent = cfg.accentHex || "#38BDF8";

  const lineLight = isDark ? "rgba(255,255,255,0.16)" : "rgba(255,255,255,0.22)";
  const lineSoft = isDark ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.11)";

  // 1. Giant translucent Gundam Ver.Ka stencil watermark behind upper shoulders
  const watermarkText = (cfg.badgeText || cfg.title || "SPEC // 01")
    .replace(/·/g, " ")
    .trim()
    .toUpperCase()
    .slice(0, 18);
  if (watermarkText) {
    ctx.save();
    ctx.font = `800 ${Math.round(92 * s)}px ${buildParallaxFontStack(cfg.fontFamily, "tech")}`;
    ctx.fillStyle = isDark ? "rgba(255,255,255,0.055)" : "rgba(255,255,255,0.08)";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(watermarkText, w * 0.5, h * 0.28, w * 0.88);
    ctx.restore();
  }

  // 2. Subtle aerospace circular targeting ring behind mecha torso
  ctx.save();
  const cx = w * 0.5;
  const cy = h * 0.43;
  const ringR = Math.min(w, h) * 0.31;
  ctx.strokeStyle = lineSoft;
  ctx.lineWidth = Math.max(1, 1.4 * s);
  ctx.setLineDash([8 * s, 6 * s]);
  ctx.beginPath();
  ctx.arc(cx, cy, ringR, -Math.PI * 0.82, -Math.PI * 0.18);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, ringR, Math.PI * 0.18, Math.PI * 0.82);
  ctx.stroke();
  ctx.setLineDash([]);
  // Subtle inner horizon hairline
  ctx.strokeStyle = lineSoft;
  ctx.lineWidth = Math.max(1, 1.1 * s);
  ctx.beginPath();
  ctx.moveTo(w * 0.08, cy);
  ctx.lineTo(w * 0.24, cy);
  ctx.moveTo(w * 0.76, cy);
  ctx.lineTo(w * 0.92, cy);
  ctx.stroke();
  ctx.restore();

  // 3. Outer chamfered engineering blueprint perimeter frame (sits BEHIND wings & armor!)
  const inset = Math.round(20 * s);
  const ch = Math.round(18 * s);
  ctx.save();
  drawChamferPath(ctx, inset, inset, w - inset * 2, h - inset * 2, ch, ch, ch, ch);
  ctx.strokeStyle = lineLight;
  ctx.lineWidth = Math.max(1, 1.5 * s);
  ctx.stroke();

  // Left & right precision vertical ruler ticks along inner frame
  ctx.strokeStyle = lineLight;
  ctx.lineWidth = Math.max(1, 1.2 * s);
  const tickCount = 9;
  for (let i = 0; i < tickCount; i++) {
    const ty = h * 0.22 + (h * 0.46 * i) / (tickCount - 1);
    const len = i % 4 === 0 ? 11 * s : 5 * s;
    ctx.beginPath();
    ctx.moveTo(inset, ty);
    ctx.lineTo(inset + len, ty);
    ctx.moveTo(w - inset, ty);
    ctx.lineTo(w - inset - len, ty);
    ctx.stroke();
  }

  // Corner accent mechanical brackets on back frame
  const bLen = Math.round(16 * s);
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.65;
  ctx.lineWidth = Math.max(1.5, 2.2 * s);
  // Top-left chamfer accent
  ctx.beginPath();
  ctx.moveTo(inset, inset + ch + bLen);
  ctx.lineTo(inset, inset + ch);
  ctx.lineTo(inset + ch, inset);
  ctx.lineTo(inset + ch + bLen, inset);
  ctx.stroke();
  // Bottom-right chamfer accent
  ctx.beginPath();
  ctx.moveTo(w - inset, h - inset - ch - bLen);
  ctx.lineTo(w - inset, h - inset - ch);
  ctx.lineTo(w - inset - ch, h - inset);
  ctx.lineTo(w - inset - ch - bLen, h - inset);
  ctx.stroke();
  ctx.restore();

  return canvas;
}

/**
 * Layer L3 (IN FRONT of the transparent hero model!):
 * Renders crisp floating Gundam Ver.Ka mecha nameplate HUD, corner spec tag,
 * and chamfered metallic-framed paint recipe chips with non-serif mecha typography.
 */
export function renderParallaxFrontHudCanvas(
  width: number,
  height: number,
  cfg: ParallaxOverlayConfig
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(64, Math.round(width));
  canvas.height = Math.max(64, Math.round(height));
  const ctx = canvas.getContext("2d");
  if (!ctx || !cfg.showFrame) return canvas;

  const w = canvas.width;
  const h = canvas.height;
  const s = Math.min(w, h) / 720;
  const accent = cfg.accentHex || "#38BDF8";

  const titleFont = buildParallaxFontStack(cfg.fontFamily, "title");
  const techFont = buildParallaxFontStack(cfg.fontFamily, "tech");
  const bodyFont = buildParallaxFontStack(cfg.fontFamily, "body");

  // 1. Top-Left Floating Chamfered Spec Tag (clear of wings & head)
  const topY = Math.round(28 * s);
  const padX = Math.round(28 * s);
  const badgeText = (cfg.badgeText || "BANANA 3 · 2.5D").trim().toUpperCase();
  ctx.save();
  ctx.font = `700 ${Math.round(13.5 * s)}px ${techFont}`;
  const tagPadH = Math.round(14 * s);
  const tagW = Math.min(w * 0.56, Math.ceil(ctx.measureText(badgeText).width + tagPadH * 2 + 12 * s));
  const tagH = Math.round(27 * s);

  drawChamferPath(ctx, padX, topY, tagW, tagH, 0, Math.round(9 * s), 0, Math.round(6 * s));
  ctx.fillStyle = "rgba(9, 13, 24, 0.72)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.26)";
  ctx.lineWidth = Math.max(1, 1.2 * s);
  ctx.stroke();

  // Glowing accent left vertical rail
  ctx.fillStyle = accent;
  ctx.fillRect(padX, topY + Math.round(3 * s), Math.max(2.5, 3.5 * s), tagH - Math.round(9 * s));

  ctx.fillStyle = "#F8FAFC";
  ctx.textBaseline = "middle";
  ctx.fillText(badgeText, padX + Math.round(12 * s), topY + tagH * 0.52, tagW - Math.round(20 * s));

  // Top-right crisp micro telemetry mark
  const rightMark = "GKMIXER // SPEC";
  ctx.font = `700 ${Math.round(12 * s)}px ${techFont}`;
  ctx.textAlign = "right";
  ctx.fillStyle = "rgba(241, 245, 249, 0.78)";
  ctx.fillText(rightMark, w - padX, topY + tagH * 0.5);
  // Accent telemetry dot
  const markW = ctx.measureText(rightMark).width;
  ctx.beginPath();
  ctx.arc(w - padX - markW - Math.round(9 * s), topY + tagH * 0.5, Math.round(3 * s), 0, Math.PI * 2);
  ctx.fillStyle = accent;
  ctx.fill();
  ctx.restore();

  // 2. Bottom Floating Chamfered Mecha Nameplate Plate (distinct visual elevation over hero!)
  const hasTitle = Boolean(cfg.title.trim());
  const hasSub = Boolean(cfg.subtitle.trim());
  const hasSwatches = cfg.showSwatches && cfg.swatches.length > 0;

  if (hasTitle || hasSub || hasSwatches) {
    const platePadX = Math.round(18 * s);
    const platePadTop = Math.round(14 * s);
    const platePadBot = Math.round(14 * s);
    const titleH = hasTitle ? Math.round(34 * s) : 0;
    const subH = hasSub ? Math.round(18 * s) : 0;
    const swatchH = hasSwatches ? Math.round(28 * s) : 0;
    const gap1 = hasTitle && hasSub ? Math.round(4 * s) : 0;
    const gap2 = (hasTitle || hasSub) && hasSwatches ? Math.round(11 * s) : 0;
    const headerMicroH = Math.round(13 * s);
    const plateH =
      platePadTop + headerMicroH + Math.round(4 * s) + titleH + gap1 + subH + gap2 + swatchH + platePadBot;
    const plateX = padX;
    const plateW = w - padX * 2;
    const plateY = h - padX - plateH;
    const chamfer = Math.round(16 * s);

    ctx.save();
    // Frosted carbon-titanium chamfered plate
    drawChamferPath(ctx, plateX, plateY, plateW, plateH, Math.round(4 * s), chamfer, Math.round(4 * s), Math.round(10 * s));
    const plateGrad = ctx.createLinearGradient(plateX, plateY, plateX + plateW, plateY + plateH);
    plateGrad.addColorStop(0, "rgba(10, 15, 28, 0.82)");
    plateGrad.addColorStop(1, "rgba(18, 25, 42, 0.68)");
    ctx.fillStyle = plateGrad;
    ctx.fill();

    // Specular metallic top highlight border
    ctx.strokeStyle = "rgba(255, 255, 255, 0.24)";
    ctx.lineWidth = Math.max(1, 1.3 * s);
    ctx.stroke();

    // Accent laser vertical rail along left side of nameplate
    const railW = Math.max(3, 4 * s);
    ctx.fillStyle = accent;
    ctx.fillRect(plateX + Math.round(1 * s), plateY + Math.round(10 * s), railW, plateH - Math.round(24 * s));

    // Top micro technical label inside nameplate ("UNIT // COLOR SPECIFICATION")
    let cy = plateY + platePadTop;
    const tx = plateX + platePadX;
    const maxTextW = plateW - platePadX * 2 - Math.round(6 * s);

    ctx.font = `700 ${Math.round(10.5 * s)}px ${techFont}`;
    ctx.fillStyle = accent;
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText("MOBILE SUIT // PAINT SPECIFICATION", tx, cy);

    // Micro diagonal hazard stripes on top-right of nameplate
    const stripeBaseX = plateX + plateW - chamfer - Math.round(36 * s);
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    for (let i = 0; i < 4; i++) {
      const sx = stripeBaseX + i * Math.round(7 * s);
      ctx.beginPath();
      ctx.moveTo(sx, cy + Math.round(8 * s));
      ctx.lineTo(sx + Math.round(4 * s), cy);
      ctx.lineTo(sx + Math.round(7.5 * s), cy);
      ctx.lineTo(sx + Math.round(3.5 * s), cy + Math.round(8 * s));
      ctx.closePath();
      ctx.fill();
    }

    cy += headerMicroH + Math.round(4 * s);

    // Main Title in sharp Gundam non-serif mecha display font (or user-selected system font)
    if (hasTitle) {
      ctx.font = `800 ${Math.round(30 * s)}px ${titleFont}`;
      ctx.fillStyle = "#FFFFFF";
      ctx.textBaseline = "top";
      ctx.fillText(cfg.title.trim(), tx, cy, maxTextW);
      cy += titleH + gap1;
    }

    // Subtitle in clean technical grotesque (or user-selected system font)
    if (hasSub) {
      ctx.font = `600 ${Math.round(13.5 * s)}px ${bodyFont}`;
      ctx.fillStyle = "rgba(203, 213, 225, 0.92)";
      ctx.textBaseline = "top";
      ctx.fillText(cfg.subtitle.trim(), tx, cy, maxTextW);
      cy += subH + gap2;
    }

    // Chamfered Paint Recipe Swatch Chips (compact, architectural, aligned!)
    if (hasSwatches) {
      let cx = tx;
      const chipH = Math.round(24 * s);
      const chipGap = Math.round(7 * s);
      ctx.font = `700 ${Math.round(11.5 * s)}px ${bodyFont}`;

      for (const item of cfg.swatches.slice(0, 5)) {
        const label = item.label.slice(0, 12);
        const textW = ctx.measureText(label).width;
        const chipW = Math.round(textW + 26 * s);
        if (cx + chipW > plateX + plateW - platePadX) break;

        drawChamferPath(ctx, cx, cy, chipW, chipH, 0, Math.round(6 * s), 0, Math.round(4 * s));
        ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
        ctx.lineWidth = Math.max(0.8, 1 * s);
        ctx.stroke();

        // Crisp color bar indicator on chip left
        const barW = Math.round(6 * s);
        const barH = chipH - Math.round(8 * s);
        ctx.fillStyle = item.hex || "#94A3B8";
        ctx.fillRect(cx + Math.round(6 * s), cy + Math.round(4 * s), barW, barH);
        ctx.strokeStyle = "rgba(255,255,255,0.5)";
        ctx.lineWidth = Math.max(0.6, 0.8 * s);
        ctx.strokeRect(cx + Math.round(6 * s), cy + Math.round(4 * s), barW, barH);

        ctx.fillStyle = "#F1F5F9";
        ctx.textBaseline = "middle";
        ctx.fillText(label, cx + Math.round(17 * s), cy + chipH * 0.52);

        cx += chipW + chipGap;
      }
    }
    ctx.restore();
  }

  return canvas;
}

/** Backwards-compatible alias exporting the front HUD overlay */
export const renderParallaxOverlayCanvas = renderParallaxFrontHudCanvas;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${src.slice(0, 64)}`));
    img.src = src;
  });
}

/** Downscale large live-preview images to <= maxEdge for silky-smooth GPU cache hit rate */
function prepareTextureUploadSource(img: HTMLImageElement, maxEdge = 1024): TexImageSource {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  if (!w || !h || Math.max(w, h) <= maxEdge) return img;
  const scale = maxEdge / Math.max(w, h);
  const c = document.createElement("canvas");
  c.width = Math.max(2, Math.round(w * scale));
  c.height = Math.max(2, Math.round(h * scale));
  const ctx = c.getContext("2d");
  if (!ctx) return img;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

function compileProgram(gl: WebGL2RenderingContext): WebGLProgram | null {
  const vs = gl.createShader(gl.VERTEX_SHADER);
  const fs = gl.createShader(gl.FRAGMENT_SHADER);
  if (!vs || !fs) return null;
  gl.shaderSource(vs, VERTEX_SRC);
  gl.compileShader(vs);
  gl.shaderSource(fs, FRAGMENT_SRC);
  gl.compileShader(fs);
  const prog = gl.createProgram();
  if (!prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.error("Parallax WebGL2 link error:", gl.getProgramInfoLog(prog));
    gl.deleteProgram(prog);
    return null;
  }
  return prog;
}

function createTexture2D(
  gl: WebGL2RenderingContext,
  unit: number,
  fallbackRgba: [number, number, number, number]
): WebGLTexture | null {
  const tex = gl.createTexture();
  if (!tex) return null;
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    1,
    1,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    new Uint8Array(fallbackRgba)
  );
  gl.generateMipmap(gl.TEXTURE_2D);
  return tex;
}

function uploadTextureSource(
  gl: WebGL2RenderingContext,
  unit: number,
  tex: WebGLTexture | null,
  source: TexImageSource
) {
  if (!tex) return;
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  gl.generateMipmap(gl.TEXTURE_2D);
}

export interface ParallaxVideoAnimatorOptions {
  width: number;
  height: number;
  bgSrc: string;
  heroSrc: string;
  normalSrc?: string | null;
  backFrameCanvas?: HTMLCanvasElement | null;
  overlayCanvas: HTMLCanvasElement;
  hasRealHeroAlpha: boolean;
  hasCleanBg: boolean;
  depthStrength: number;
  relightStrength: number;
  lightColorHex: string;
  showFrame: boolean;
  particleMode: ParallaxParticleMode;
  cornerRadius: number;
}

export interface ParallaxVideoAnimator {
  renderFrame: (
    targetCtx: CanvasRenderingContext2D,
    params: {
      viewX: number;
      viewY: number;
      lightX: number;
      lightY: number;
      timeSec: number;
      lift?: number;
    }
  ) => void;
  dispose: () => void;
}

/**
 * Headless WebGL2 4-plane 2.5D Parallax animator for 30fps video recording & high-res PNG snapshot export.
 */
export async function createParallaxVideoAnimator(
  opts: ParallaxVideoAnimatorOptions
): Promise<ParallaxVideoAnimator | null> {
  const glCanvas = document.createElement("canvas");
  glCanvas.width = opts.width;
  glCanvas.height = opts.height;
  const gl = glCanvas.getContext("webgl2", {
    antialias: true,
    alpha: true,
    premultipliedAlpha: false,
    preserveDrawingBuffer: true,
  });
  if (!gl) return null;

  const prog = compileProgram(gl);
  if (!prog) return null;

  const [bgImg, heroImg, normalImg] = await Promise.all([
    loadImage(opts.bgSrc).catch(() => null),
    loadImage(opts.heroSrc).catch(() => null),
    opts.normalSrc ? loadImage(opts.normalSrc).catch(() => null) : Promise.resolve(null),
  ]);

  gl.useProgram(prog);
  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW
  );
  const aPos = gl.getAttribLocation(prog, "aPos");
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const texBg = createTexture2D(gl, 0, [16, 20, 30, 255]);
  const texBackFrame = createTexture2D(gl, 1, [0, 0, 0, 0]);
  const texHero = createTexture2D(gl, 2, [0, 0, 0, 0]);
  const texFrontHud = createTexture2D(gl, 3, [0, 0, 0, 0]);
  const texNormal = createTexture2D(gl, 4, [128, 128, 255, 255]);

  if (bgImg) uploadTextureSource(gl, 0, texBg, bgImg);
  if (opts.backFrameCanvas) uploadTextureSource(gl, 1, texBackFrame, opts.backFrameCanvas);
  if (heroImg) uploadTextureSource(gl, 2, texHero, heroImg);
  uploadTextureSource(gl, 3, texFrontHud, opts.overlayCanvas);
  if (normalImg) uploadTextureSource(gl, 4, texNormal, normalImg);

  gl.uniform1i(gl.getUniformLocation(prog, "uBg"), 0);
  gl.uniform1i(gl.getUniformLocation(prog, "uBackFrame"), 1);
  gl.uniform1i(gl.getUniformLocation(prog, "uHero"), 2);
  gl.uniform1i(gl.getUniformLocation(prog, "uFrontHud"), 3);
  gl.uniform1i(gl.getUniformLocation(prog, "uNormal"), 4);

  const uView = gl.getUniformLocation(prog, "uView");
  const uLight = gl.getUniformLocation(prog, "uLight");
  const uLightColor = gl.getUniformLocation(prog, "uLightColor");
  const uResolution = gl.getUniformLocation(prog, "uResolution");
  const uParticles = gl.getUniformLocation(prog, "uParticles");
  const uDepth = gl.getUniformLocation(prog, "uDepth");
  const uLift = gl.getUniformLocation(prog, "uLift");
  const uRelight = gl.getUniformLocation(prog, "uRelight");
  const uShowFrame = gl.getUniformLocation(prog, "uShowFrame");
  const uHasNormal = gl.getUniformLocation(prog, "uHasNormal");
  const uHasAlpha = gl.getUniformLocation(prog, "uHasAlpha");
  const uHasCleanBg = gl.getUniformLocation(prog, "uHasCleanBg");
  const uParticleMode = gl.getUniformLocation(prog, "uParticleMode");
  const uRadiusPx = gl.getUniformLocation(prog, "uRadiusPx");

  const lRgb = hexToUnitRgb(opts.lightColorHex);
  const pMode = particleModeToFloat(opts.particleMode);
  const particleBuf = new Float32Array(PARTICLE_COUNT * 4);

  return {
    renderFrame(targetCtx, { viewX, viewY, lightX, lightY, timeSec, lift = 1 }) {
      gl.viewport(0, 0, opts.width, opts.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(prog);
      gl.uniform2f(uView, viewX, viewY);
      gl.uniform2f(uLight, lightX, lightY);
      gl.uniform3f(uLightColor, lRgb[0], lRgb[1], lRgb[2]);
      gl.uniform2f(uResolution, opts.width, opts.height);
      if (pMode > 0.5) {
        gl.uniform4fv(uParticles, computeParticleUniforms(timeSec, particleBuf));
      }
      gl.uniform1f(uDepth, opts.depthStrength);
      gl.uniform1f(uLift, lift);
      gl.uniform1f(uRelight, opts.relightStrength);
      gl.uniform1f(uShowFrame, opts.showFrame ? 1 : 0);
      gl.uniform1f(uHasNormal, normalImg ? 1 : 0);
      gl.uniform1f(uHasAlpha, opts.hasRealHeroAlpha ? 1 : 0);
      gl.uniform1f(uHasCleanBg, opts.hasCleanBg ? 1 : 0);
      gl.uniform1f(uParticleMode, pMode);
      gl.uniform1f(uRadiusPx, opts.cornerRadius * (Math.min(opts.width, opts.height) / 480));
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      targetCtx.clearRect(0, 0, opts.width, opts.height);
      targetCtx.drawImage(glCanvas, 0, 0, opts.width, opts.height);
    },
    dispose() {
      gl.deleteTexture(texBg);
      gl.deleteTexture(texBackFrame);
      gl.deleteTexture(texHero);
      gl.deleteTexture(texFrontHud);
      gl.deleteTexture(texNormal);
      gl.deleteBuffer(vbo);
      gl.deleteProgram(prog);
    },
  };
}

export interface ParallaxCardStageProps {
  bgSrc: string;
  heroSrc: string;
  normalSrc?: string | null;
  hasRealHeroAlpha: boolean;
  hasCleanBg: boolean;
  overlayConfig: ParallaxOverlayConfig;
  width: number;
  aspectRatio: number;
  depthStrength: number;
  tiltMax: number;
  relightStrength: number;
  lightColorHex: string;
  particleMode: ParallaxParticleMode;
  idleSway: boolean;
  cornerRadius: number;
}

export const ParallaxCardStage: React.FC<ParallaxCardStageProps> = ({
  bgSrc,
  heroSrc,
  normalSrc,
  hasRealHeroAlpha,
  hasCleanBg,
  overlayConfig,
  width,
  aspectRatio,
  depthStrength,
  tiltMax,
  relightStrength,
  lightColorHex,
  particleMode,
  idleSway,
  cornerRadius,
}) => {
  const hitBoxRef = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [fontsReadyEpoch, setFontsReadyEpoch] = useState(0);

  // Trigger a clean overlay repaint once mecha webfonts finish loading
  useEffect(() => {
    if (typeof document === "undefined" || !("fonts" in document)) return;
    let active = true;
    document.fonts.ready.then(() => {
      if (active) setFontsReadyEpoch((v) => v + 1);
    });
    return () => {
      active = false;
    };
  }, []);

  const glStateRef = useRef<{
    gl: WebGL2RenderingContext;
    prog: WebGLProgram;
    vbo: WebGLBuffer | null;
    texBg: WebGLTexture | null;
    texBackFrame: WebGLTexture | null;
    texHero: WebGLTexture | null;
    texFrontHud: WebGLTexture | null;
    texNormal: WebGLTexture | null;
    hasNormalLoaded: boolean;
    uniforms: Record<string, WebGLUniformLocation | null>;
    particleBuf: Float32Array;
    rafId: number;
    scheduleFrame: () => void;
  } | null>(null);

  const pointerRef = useRef({
    active: false,
    tx: 0,
    ty: 0,
    vx: 0,
    vy: 0,
    lx: 0.38,
    ly: 0.28,
    curLx: 0.38,
    curLy: 0.28,
    lift: 0,
  });

  const displayH = Math.max(180, Math.round(width / Math.max(0.45, Math.min(2.2, aspectRatio))));
  const liveDpr = typeof window !== "undefined" ? Math.min(window.devicePixelRatio || 1, 1.5) : 1;

  const livePropsRef = useRef({
    depthStrength,
    tiltMax,
    relightStrength,
    lightColorHex,
    particleMode,
    idleSway,
    cornerRadius,
    showFrame: overlayConfig.showFrame,
    hasRealHeroAlpha,
    hasCleanBg,
    cw: Math.max(2, Math.round(width * liveDpr)),
    ch: Math.max(2, Math.round(displayH * liveDpr)),
    dpr: liveDpr,
  });
  livePropsRef.current = {
    depthStrength,
    tiltMax,
    relightStrength,
    lightColorHex,
    particleMode,
    idleSway,
    cornerRadius,
    showFrame: overlayConfig.showFrame,
    hasRealHeroAlpha,
    hasCleanBg,
    cw: Math.max(2, Math.round(width * liveDpr)),
    ch: Math.max(2, Math.round(displayH * liveDpr)),
    dpr: liveDpr,
  };

  const hudCanvasW = Math.max(480, Math.min(1024, Math.round(width * 1.6)));
  const hudCanvasH = Math.max(480, Math.min(1024, Math.round(displayH * 1.6)));

  // Generate L1.5 Back Blueprint Frame & L3 Front Mecha Nameplate HUD
  const backFrameCanvas = useMemo(
    () => renderParallaxBackFrameCanvas(hudCanvasW, hudCanvasH, overlayConfig),
    [hudCanvasW, hudCanvasH, overlayConfig, fontsReadyEpoch]
  );

  const frontHudCanvas = useMemo(
    () => renderParallaxFrontHudCanvas(hudCanvasW, hudCanvasH, overlayConfig),
    [hudCanvasW, hudCanvasH, overlayConfig, fontsReadyEpoch]
  );

  // Sync canvas backing size outside RAF (eliminates forced layout thrashing)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { cw, ch } = livePropsRef.current;
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
    }
    glStateRef.current?.scheduleFrame();
  }, [width, displayH]);

  // Initialize WebGL2 pipeline with on-demand RAF scheduling (0% GPU when resting!)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl2", {
      antialias: true,
      alpha: true,
      premultipliedAlpha: false,
      powerPreference: "high-performance",
    });
    if (!gl) {
      setWebglFailed(true);
      return;
    }

    const prog = compileProgram(gl);
    if (!prog) {
      setWebglFailed(true);
      return;
    }

    gl.useProgram(prog);
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );
    const aPos = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const texBg = createTexture2D(gl, 0, [16, 20, 30, 255]);
    const texBackFrame = createTexture2D(gl, 1, [0, 0, 0, 0]);
    const texHero = createTexture2D(gl, 2, [0, 0, 0, 0]);
    const texFrontHud = createTexture2D(gl, 3, [0, 0, 0, 0]);
    const texNormal = createTexture2D(gl, 4, [128, 128, 255, 255]);

    gl.uniform1i(gl.getUniformLocation(prog, "uBg"), 0);
    gl.uniform1i(gl.getUniformLocation(prog, "uBackFrame"), 1);
    gl.uniform1i(gl.getUniformLocation(prog, "uHero"), 2);
    gl.uniform1i(gl.getUniformLocation(prog, "uFrontHud"), 3);
    gl.uniform1i(gl.getUniformLocation(prog, "uNormal"), 4);

    const names = [
      "uView",
      "uLight",
      "uLightColor",
      "uResolution",
      "uParticles",
      "uDepth",
      "uLift",
      "uRelight",
      "uShowFrame",
      "uHasNormal",
      "uHasAlpha",
      "uHasCleanBg",
      "uParticleMode",
      "uRadiusPx",
    ];
    const uniforms: Record<string, WebGLUniformLocation | null> = {};
    for (const n of names) {
      uniforms[n] = gl.getUniformLocation(prog, n);
    }

    const particleBuf = new Float32Array(PARTICLE_COUNT * 4);
    let lastFrameTime = 0;
    let lastShadowCss = "";

    const renderFrame = (now: number) => {
      const st = glStateRef.current;
      if (!st) return;
      st.rafId = 0;

      const p = livePropsRef.current;
      const ptr = pointerRef.current;
      const t = now * 0.001;
      // Frame-rate-independent dt (keeps identical damping velocity across 60Hz, 120Hz ProMotion & 240Hz)
      const dt = lastFrameTime > 0 ? Math.min(0.05, Math.max(0.001, (now - lastFrameTime) * 0.001)) : 1 / 60;
      lastFrameTime = now;

      const wantElevated = ptr.active || p.idleSway;
      const goalLift = wantElevated ? 1 : 0;
      let goalX = ptr.tx;
      let goalY = ptr.ty;
      let goalLx = ptr.lx;
      let goalLy = ptr.ly;

      if (!ptr.active && p.idleSway) {
        goalX = Math.sin(t * 0.72) * 0.58;
        goalY = Math.cos(t * 0.54) * 0.34;
        goalLx = 0.5 + Math.cos(t * 0.72) * 0.34;
        goalLy = 0.4 + Math.sin(t * 0.9) * 0.24;
      } else if (!ptr.active) {
        goalX = 0;
        goalY = 0;
        goalLx = 0.38;
        goalLy = 0.28;
      }

      // Exponential dt-normalized damping (equivalent to 0.13 / 0.12 per 60Hz frame, never 2x twitchy on 120Hz)
      const posAlpha = 1 - Math.exp(-8.35 * dt);
      const liftAlpha = 1 - Math.exp(-7.67 * dt);
      ptr.vx += (goalX - ptr.vx) * posAlpha;
      ptr.vy += (goalY - ptr.vy) * posAlpha;
      ptr.curLx += (goalLx - ptr.curLx) * posAlpha;
      ptr.curLy += (goalLy - ptr.curLy) * posAlpha;
      ptr.lift += (goalLift - ptr.lift) * liftAlpha;

      if (Math.abs(goalX - ptr.vx) < 0.0006) ptr.vx = goalX;
      if (Math.abs(goalY - ptr.vy) < 0.0006) ptr.vy = goalY;
      if (Math.abs(goalLx - ptr.curLx) < 0.0006) ptr.curLx = goalLx;
      if (Math.abs(goalLy - ptr.curLy) < 0.0006) ptr.curLy = goalLy;
      if (Math.abs(goalLift - ptr.lift) < 0.0008) ptr.lift = goalLift;

      // Update GPU compositor transform without touching layout properties; only mutate boxShadow when rounded value changes
      if (cardRef.current) {
        const rx = (-ptr.vy * p.tiltMax * ptr.lift).toFixed(2);
        const ry = (ptr.vx * p.tiltMax * ptr.lift).toFixed(2);
        const sc = (1 + 0.028 * ptr.lift).toFixed(4);
        cardRef.current.style.transform = `perspective(1100px) rotateX(${rx}deg) rotateY(${ry}deg) scale(${sc})`;
        const shadowBlur = Math.round(28 + 30 * ptr.lift);
        const shadowY = Math.round(14 + 18 * ptr.lift);
        const shadowAlpha = (0.3 + 0.24 * ptr.lift).toFixed(2);
        const nextShadowCss = `0 ${shadowY}px ${shadowBlur}px -12px rgba(10, 15, 30, ${shadowAlpha}), 0 0 0 1px rgba(255, 255, 255, ${(0.18 + 0.16 * ptr.lift).toFixed(2)})`;
        if (nextShadowCss !== lastShadowCss) {
          lastShadowCss = nextShadowCss;
          cardRef.current.style.boxShadow = nextShadowCss;
        }
      }

      if (canvas.width !== p.cw || canvas.height !== p.ch) {
        canvas.width = p.cw;
        canvas.height = p.ch;
      }

      const lRgb = hexToUnitRgb(p.lightColorHex);
      const pMode = particleModeToFloat(p.particleMode);
      st.gl.viewport(0, 0, p.cw, p.ch);
      st.gl.clearColor(0, 0, 0, 0);
      st.gl.clear(st.gl.COLOR_BUFFER_BIT);
      st.gl.useProgram(st.prog);
      st.gl.uniform2f(st.uniforms.uView, ptr.vx, ptr.vy);
      st.gl.uniform2f(st.uniforms.uLight, ptr.curLx, ptr.curLy);
      st.gl.uniform3f(st.uniforms.uLightColor, lRgb[0], lRgb[1], lRgb[2]);
      st.gl.uniform2f(st.uniforms.uResolution, p.cw, p.ch);
      if (pMode > 0.5) {
        st.gl.uniform4fv(st.uniforms.uParticles, computeParticleUniforms(t, st.particleBuf));
      }
      st.gl.uniform1f(st.uniforms.uDepth, p.depthStrength);
      st.gl.uniform1f(st.uniforms.uLift, ptr.lift);
      st.gl.uniform1f(st.uniforms.uRelight, p.relightStrength);
      st.gl.uniform1f(st.uniforms.uShowFrame, p.showFrame ? 1 : 0);
      st.gl.uniform1f(st.uniforms.uHasNormal, st.hasNormalLoaded ? 1 : 0);
      st.gl.uniform1f(st.uniforms.uHasAlpha, p.hasRealHeroAlpha ? 1 : 0);
      st.gl.uniform1f(st.uniforms.uHasCleanBg, p.hasCleanBg ? 1 : 0);
      st.gl.uniform1f(st.uniforms.uParticleMode, pMode);
      st.gl.uniform1f(st.uniforms.uRadiusPx, p.cornerRadius * p.dpr);
      st.gl.drawArrays(st.gl.TRIANGLES, 0, 6);

      const isSettled =
        !ptr.active &&
        !p.idleSway &&
        pMode < 0.5 &&
        ptr.vx === goalX &&
        ptr.vy === goalY &&
        ptr.curLx === goalLx &&
        ptr.curLy === goalLy &&
        ptr.lift === goalLift;

      if (!isSettled) {
        st.rafId = requestAnimationFrame(renderFrame);
      } else {
        lastFrameTime = 0;
      }
    };

    const scheduleFrame = () => {
      const st = glStateRef.current;
      if (st && st.rafId === 0) {
        st.rafId = requestAnimationFrame(renderFrame);
      }
    };

    glStateRef.current = {
      gl,
      prog,
      vbo,
      texBg,
      texBackFrame,
      texHero,
      texFrontHud,
      texNormal,
      hasNormalLoaded: false,
      uniforms,
      particleBuf,
      rafId: 0,
      scheduleFrame,
    };

    scheduleFrame();

    return () => {
      const st = glStateRef.current;
      if (st) {
        if (st.rafId) cancelAnimationFrame(st.rafId);
        st.gl.deleteTexture(st.texBg);
        st.gl.deleteTexture(st.texBackFrame);
        st.gl.deleteTexture(st.texHero);
        st.gl.deleteTexture(st.texFrontHud);
        st.gl.deleteTexture(st.texNormal);
        st.gl.deleteBuffer(st.vbo);
        st.gl.deleteProgram(st.prog);
        glStateRef.current = null;
      }
    };
  }, []);

  // Wake renderer whenever visual controls change
  useEffect(() => {
    glStateRef.current?.scheduleFrame();
  }, [
    depthStrength,
    tiltMax,
    relightStrength,
    lightColorHex,
    particleMode,
    idleSway,
    cornerRadius,
    overlayConfig.showFrame,
    hasRealHeroAlpha,
    hasCleanBg,
  ]);

  // Upload downscaled background texture with GPU mipmaps
  useEffect(() => {
    let cancelled = false;
    if (!bgSrc) return;
    loadImage(bgSrc)
      .then((img) => {
        if (cancelled || !glStateRef.current) return;
        uploadTextureSource(
          glStateRef.current.gl,
          0,
          glStateRef.current.texBg,
          prepareTextureUploadSource(img, 1024)
        );
        glStateRef.current.scheduleFrame();
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [bgSrc]);

  // Upload L1.5 Back Blueprint Frame texture
  useEffect(() => {
    const st = glStateRef.current;
    if (!st) return;
    uploadTextureSource(st.gl, 1, st.texBackFrame, backFrameCanvas);
    st.scheduleFrame();
  }, [backFrameCanvas]);

  // Upload downscaled hero texture with GPU mipmaps
  useEffect(() => {
    let cancelled = false;
    if (!heroSrc) return;
    loadImage(heroSrc)
      .then((img) => {
        if (cancelled || !glStateRef.current) return;
        uploadTextureSource(
          glStateRef.current.gl,
          2,
          glStateRef.current.texHero,
          prepareTextureUploadSource(img, 1024)
        );
        glStateRef.current.scheduleFrame();
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [heroSrc]);

  // Upload L3 Front Mecha Nameplate HUD texture
  useEffect(() => {
    const st = glStateRef.current;
    if (!st) return;
    uploadTextureSource(st.gl, 3, st.texFrontHud, frontHudCanvas);
    st.scheduleFrame();
  }, [frontHudCanvas]);

  // Upload optional Nano Banana 3 normal map texture with GPU mipmaps
  useEffect(() => {
    let cancelled = false;
    const st = glStateRef.current;
    if (!st) return;
    if (!normalSrc) {
      st.hasNormalLoaded = false;
      st.scheduleFrame();
      return;
    }
    loadImage(normalSrc)
      .then((img) => {
        if (cancelled || !glStateRef.current) return;
        uploadTextureSource(
          glStateRef.current.gl,
          4,
          glStateRef.current.texNormal,
          prepareTextureUploadSource(img, 1024)
        );
        glStateRef.current.hasNormalLoaded = true;
        glStateRef.current.scheduleFrame();
      })
      .catch(() => {
        if (glStateRef.current) {
          glStateRef.current.hasNormalLoaded = false;
          glStateRef.current.scheduleFrame();
        }
      });
    return () => {
      cancelled = true;
    };
  }, [normalSrc]);

  const updatePointer = (clientX: number, clientY: number) => {
    // Measure strictly against the static un-transformed outer hitBoxRef so 3D rotation never creates bounding-box feedback jitter
    const el = hitBoxRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = Math.max(-1, Math.min(1, ((clientX - rect.left) / rect.width) * 2 - 1));
    const ny = Math.max(-1, Math.min(1, ((clientY - rect.top) / rect.height) * 2 - 1));
    pointerRef.current.active = true;
    pointerRef.current.tx = nx;
    pointerRef.current.ty = ny;
    pointerRef.current.lx = (nx + 1) * 0.5;
    pointerRef.current.ly = (ny + 1) * 0.5;
    glStateRef.current?.scheduleFrame();
  };

  return (
    <div
      ref={hitBoxRef}
      style={{
        width: `${width}px`,
        height: `${displayH}px`,
      }}
      className="relative select-none"
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") {
          updatePointer(e.clientX, e.clientY);
        }
      }}
      onPointerMove={(e) => {
        if (e.pointerType === "mouse" || e.buttons > 0) {
          updatePointer(e.clientX, e.clientY);
        }
      }}
      onPointerDown={(e) => {
        e.stopPropagation();
        updatePointer(e.clientX, e.clientY);
      }}
      onPointerLeave={() => {
        pointerRef.current.active = false;
        pointerRef.current.tx = 0;
        pointerRef.current.ty = 0;
        glStateRef.current?.scheduleFrame();
      }}
    >
      <div
        ref={cardRef}
        style={{
          width: `${width}px`,
          height: `${displayH}px`,
          borderRadius: `${cornerRadius}px`,
          willChange: "transform",
          contain: "layout paint",
          boxShadow:
            "0 14px 28px -12px rgba(10, 15, 30, 0.3), 0 0 0 1px rgba(255, 255, 255, 0.18)",
        }}
        className="pointer-events-none relative h-full w-full overflow-hidden bg-slate-950"
      >
        {webglFailed ? (
          <img
            src={heroSrc || bgSrc}
            alt={overlayConfig.title}
            className="h-full w-full object-cover"
            draggable={false}
          />
        ) : (
          <canvas ref={canvasRef} className="block h-full w-full" />
        )}
      </div>
    </div>
  );
};

export default ParallaxCardStage;

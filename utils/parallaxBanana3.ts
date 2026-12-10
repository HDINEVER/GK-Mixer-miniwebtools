import {
  AiChannelMode,
  AiRenderQuality,
  ByokConfig,
  WalletInfo,
  getOrCreateWalletPasskey,
  loadByokConfig,
  loadPreferredChannel,
  runAiPaintRender,
} from "./aiPaintStudio";

export type ParallaxLayerKind = "hero_rgba" | "bg_inpaint" | "normal_map";

export interface ParallaxLayerMeta {
  src: string;
  source: "banana3" | "local" | "upload";
  hasAlpha?: boolean;
  createdAt: number;
}

export interface ParallaxPromptPack {
  oneShotWebPrompt: string;
  heroRgbaPrompt: string;
  bgInpaintPrompt: string;
  normalMapPrompt: string;
  markdown: string;
}

const PIXEL_LOCK_CLAUSE =
  "Preserve the exact original framing, perspective, camera lens, lighting, brushwork, and exact pixel coordinates of Image 1—do not crop, zoom, pan, re-center, add borders, or shift any element.";

export function buildBanana3HeroCutoutPrompt(): string {
  return [
    "Extract ONLY the main hero scale model / mecha / figure subject (including attached weapons, wings, backpack, cables, hair, and stand base if directly connected) from Image 1 as an isolated foreground layer.",
    "Output a PNG with a 100% true transparent alpha background (RGBA PNG, no solid color fill, no white background, no black background, no checkerboard pattern, no drop shadow baked onto background).",
    "Remove all background scenery, studio backdrop, cutting mat, floating UI swatches, text labels, and watermarks cleanly around crisp silhouettes and fine antenna/detail edges.",
    PIXEL_LOCK_CLAUSE,
  ].join(" ");
}

export function buildBanana3BackgroundInpaintPrompt(): string {
  return [
    "Based on Image 1, generate a clean empty studio background photograph with the foreground model/figure completely removed.",
    "Match Image 1's exact camera lens perspective, studio ambient color palette, wall-to-tabletop horizon line, subtle softbox lighting falloff, and atmospheric tone.",
    "Reconstruct the empty backdrop and continuous studio floor surface cleanly where the model used to stand, adding subtle realistic studio lighting gradient and floor texture—with ZERO model, ZERO figure, ZERO shadow silhouette, ZERO floating swatch cards, and ZERO text/watermarks.",
    "Output a complete high-resolution photographic background image ready to serve as the L1 back plate behind a transparent foreground layer.",
  ].join(" ");
}

export function buildBanana3NormalMapPrompt(): string {
  return [
    "Generate an accurate 3D tangent-space RGB normal map of the main scale model / mecha / figure subject in Image 1 for WebGL2 real-time point-light relighting.",
    "Encode surface normals in standard OpenGL tangent space: flat forward-facing surfaces = neutral lavender-blue RGB(128,128,255), right-facing bevels = pinkish-red, left-facing bevels = cyan-green, upward-facing armor slopes = bright cyan-lavender, downward-facing undersides = deep purple.",
    "Capture crisp mechanical armor planes, panel-line bevels, cylindrical limbs, vents, and sculpted curvature with smooth shading and ZERO albedo color texture, ZERO painted shadows, and ZERO text/UI.",
    PIXEL_LOCK_CLAUSE,
  ].join(" ");
}

export function buildBanana3CopyablePromptPack(projectTitle: string): ParallaxPromptPack {
  const heroRgbaPrompt = buildBanana3HeroCutoutPrompt();
  const bgInpaintPrompt = buildBanana3BackgroundInpaintPrompt();
  const normalMapPrompt = buildBanana3NormalMapPrompt();
  const oneShotWebPrompt = [
    `Decompose this model photograph ("${projectTitle}") for a 2.5D parallax & 3D relightable collectible card using Nano Banana 3:`,
    `1) L1 Background Plate: Remove the hero model and seamlessly inpaint the clean continuous studio/environment background.`,
    `2) L2 Hero Foreground (Native RGBA Transparent PNG): Isolate ONLY the hero model on a 100% true transparent alpha background (no solid fill, no checkerboard).`,
    `3) 3D Normal Map: Output a pixel-aligned OpenGL tangent-space RGB normal map (128,128,255 base) for real-time WebGL2 point-light shading.`,
    PIXEL_LOCK_CLAUSE,
  ].join("\n");

  const markdown = [
    `# Nano Banana 3 · 2.5D 视差拆层与 3D 法线提示词 (${projectTitle})`,
    "",
    "## 一键综合提示词（Gemini Web / AI Studio）",
    "```text",
    oneShotWebPrompt,
    "```",
    "",
    "## L2 · 原生透明主体层（RGBA PNG）",
    "```text",
    heroRgbaPrompt,
    "```",
    "",
    "## L1 · 洁净补全背景层（Inpaint）",
    "```text",
    bgInpaintPrompt,
    "```",
    "",
    "## 3D 法线贴图（WebGL2 实时点光源打光）",
    "```text",
    normalMapPrompt,
    "```",
  ].join("\n");

  return {
    oneShotWebPrompt,
    heroRgbaPrompt,
    bgInpaintPrompt,
    normalMapPrompt,
    markdown,
  };
}

/**
 * Resolve channel & credentials for Nano Banana 3 calls from Export Modal.
 * Honors user's saved AI Studio preference (Official passkey or BYOK key).
 */
export function resolveBanana3RuntimeAuth(): {
  channel: AiChannelMode;
  passkey: string;
  byok: ByokConfig;
  byokReady: boolean;
} {
  const passkey = getOrCreateWalletPasskey();
  const savedChannel = loadPreferredChannel();
  const savedByok = loadByokConfig();
  const byokReady =
    savedChannel === "byok" &&
    Boolean(savedByok.apiKey && savedByok.apiKey.trim()) &&
    (savedByok.provider === "quickrouter" ||
      savedByok.provider === "gemini" ||
      /nano-banana-3/i.test(savedByok.model || ""));

  const banana3Byok: ByokConfig = {
    ...savedByok,
    model:
      savedByok.provider === "quickrouter" || savedByok.provider === "gemini"
        ? "gemini-nano-banana-3"
        : savedByok.model || "gemini-nano-banana-3",
  };

  return {
    channel: byokReady ? "byok" : "official",
    passkey,
    byok: banana3Byok,
    byokReady,
  };
}

/**
 * Inspect whether an image data URL / source genuinely contains transparent pixels (alpha < 245).
 */
export async function hasGenuineAlphaChannel(imageSrc: string): Promise<boolean> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const w = Math.min(256, img.naturalWidth || img.width || 0);
        const h = Math.min(256, img.naturalHeight || img.height || 0);
        if (!w || !h) {
          resolve(false);
          return;
        }
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) {
          resolve(false);
          return;
        }
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const data = ctx.getImageData(0, 0, w, h).data;
        let transparentCount = 0;
        const total = w * h;
        for (let i = 3; i < data.length; i += 4) {
          if (data[i] < 240) transparentCount++;
        }
        resolve(transparentCount / total >= 0.02);
      } catch {
        resolve(false);
      }
    };
    img.onerror = () => resolve(false);
    img.src = imageSrc;
  });
}

export async function runBanana3ParallaxLayer(params: {
  kind: ParallaxLayerKind;
  sourceImageSrc: string;
  quality?: AiRenderQuality;
  channelOverride?: AiChannelMode;
}): Promise<{
  imageDataUrl: string;
  hasAlpha: boolean;
  wallet?: WalletInfo;
  costCredits?: number;
  modelUsed: string;
}> {
  const auth = resolveBanana3RuntimeAuth();
  const channel: AiChannelMode =
    params.channelOverride || (auth.byokReady ? "byok" : "official");

  const prompt =
    params.kind === "hero_rgba"
      ? buildBanana3HeroCutoutPrompt()
      : params.kind === "bg_inpaint"
      ? buildBanana3BackgroundInpaintPrompt()
      : buildBanana3NormalMapPrompt();

  const res = await runAiPaintRender({
    channel,
    passkey: auth.passkey,
    byok: channel === "byok" ? auth.byok : undefined,
    officialModel: "gemini-nano-banana-3",
    prompt,
    rawImageSources: [params.sourceImageSrc],
    styleRefMode: "none",
    size: params.quality || "1K",
    // Critical: do NOT lock hero silhouette when asking Banana 3 to remove the hero for L1 background inpaint
    preserveComposition: params.kind !== "bg_inpaint",
    background: params.kind === "hero_rgba" ? "transparent" : "auto",
    outputFormat: "png",
  });

  const hasAlpha =
    params.kind === "hero_rgba" ? await hasGenuineAlphaChannel(res.imageDataUrl) : false;

  return {
    imageDataUrl: res.imageDataUrl,
    hasAlpha,
    wallet: res.wallet,
    costCredits: res.costCredits,
    modelUsed: res.modelUsed,
  };
}

/**
 * Locally synthesize a clean, silhouette-free studio backdrop matching the perimeter
 * ambient colors of the source photo (0 credits). Used automatically behind L2 transparent
 * hero layers whenever L1 has not been AI-generated yet, preventing double-ghost overlap.
 */
export async function synthesizeCleanStudioBackdrop(imageSrc: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const sw = Math.min(96, img.naturalWidth || img.width || 96);
        const sh = Math.min(96, img.naturalHeight || img.height || 96);
        const sampleCanvas = document.createElement("canvas");
        sampleCanvas.width = sw;
        sampleCanvas.height = sh;
        const sctx = sampleCanvas.getContext("2d", { willReadFrequently: true });
        if (!sctx) {
          resolve(imageSrc);
          return;
        }
        sctx.drawImage(img, 0, 0, sw, sh);
        const data = sctx.getImageData(0, 0, sw, sh).data;

        const avgBand = (yStart: number, yEnd: number) => {
          let r = 0,
            g = 0,
            b = 0,
            count = 0;
          for (let y = yStart; y < yEnd; y++) {
            for (let x = 0; x < sw; x++) {
              // Sample outer left/right 18% margins + top edge to avoid hero model in center
              if (y > sh * 0.14 && y < sh * 0.86 && x > sw * 0.16 && x < sw * 0.84) continue;
              const idx = (y * sw + x) * 4;
              r += data[idx];
              g += data[idx + 1];
              b += data[idx + 2];
              count++;
            }
          }
          if (!count) return [24, 28, 38] as [number, number, number];
          return [Math.round(r / count), Math.round(g / count), Math.round(b / count)] as [
            number,
            number,
            number,
          ];
        };

        const topCol = avgBand(0, Math.max(4, Math.floor(sh * 0.35)));
        const botCol = avgBand(Math.floor(sh * 0.65), sh);
        const lum = topCol[0] * 0.299 + topCol[1] * 0.587 + topCol[2] * 0.114;
        const isDark = lum < 128;

        const outW = 768;
        const outH = Math.max(384, Math.round((outW * sh) / Math.max(1, sw)));
        const canvas = document.createElement("canvas");
        canvas.width = outW;
        canvas.height = outH;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(imageSrc);
          return;
        }

        // 1. Vertical studio backdrop gradient matched to photo edge tone
        const vGrad = ctx.createLinearGradient(0, 0, 0, outH);
        vGrad.addColorStop(0, `rgb(${topCol[0]}, ${topCol[1]}, ${topCol[2]})`);
        vGrad.addColorStop(
          0.74,
          `rgb(${Math.round((topCol[0] + botCol[0]) * 0.5)}, ${Math.round((topCol[1] + botCol[1]) * 0.5)}, ${Math.round((topCol[2] + botCol[2]) * 0.5)})`
        );
        vGrad.addColorStop(1, `rgb(${botCol[0]}, ${botCol[1]}, ${botCol[2]})`);
        ctx.fillStyle = vGrad;
        ctx.fillRect(0, 0, outW, outH);

        // 2. Soft studio key-light cyclorama halo behind subject
        const rGrad = ctx.createRadialGradient(
          outW * 0.5,
          outH * 0.42,
          outW * 0.04,
          outW * 0.5,
          outH * 0.45,
          outW * 0.65
        );
        if (isDark) {
          rGrad.addColorStop(0, "rgba(148, 178, 224, 0.22)");
          rGrad.addColorStop(0.55, "rgba(71, 85, 105, 0.08)");
          rGrad.addColorStop(1, "rgba(0, 0, 0, 0.34)");
        } else {
          rGrad.addColorStop(0, "rgba(255, 255, 255, 0.55)");
          rGrad.addColorStop(0.65, "rgba(226, 232, 240, 0.14)");
          rGrad.addColorStop(1, "rgba(15, 23, 42, 0.14)");
        }
        ctx.fillStyle = rGrad;
        ctx.fillRect(0, 0, outW, outH);

        // 3. Subtle studio horizon tabletop reflection plane
        const floorY = Math.round(outH * 0.78);
        const fGrad = ctx.createLinearGradient(0, floorY, 0, outH);
        fGrad.addColorStop(0, isDark ? "rgba(255,255,255,0.06)" : "rgba(15,23,42,0.06)");
        fGrad.addColorStop(1, isDark ? "rgba(0,0,0,0.38)" : "rgba(15,23,42,0.14)");
        ctx.fillStyle = fGrad;
        ctx.fillRect(0, floorY, outW, outH - floorY);

        resolve(canvas.toDataURL("image/jpeg", 0.92));
      } catch {
        resolve(imageSrc);
      }
    };
    img.onerror = () => resolve(imageSrc);
    img.src = imageSrc;
  });
}

export interface StandaloneParallaxHtmlParams {
  title: string;
  subtitle: string;
  bgDataUrl: string;
  backFrameDataUrl?: string | null;
  heroDataUrl: string;
  overlayDataUrl: string;
  normalDataUrl?: string | null;
  hasRealHeroAlpha: boolean;
  aspectRatio: number;
  depthStrength: number;
  tiltMax: number;
  relightStrength: number;
  lightColorHex: string;
  showFrame: boolean;
  idleAutoRotate?: boolean;
  particleMode: "none" | "embers" | "stardust" | "cyber";
  theme: "light" | "dark";
  fontFamily?: string;
}

function escapeHtml(s: string): string {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Build a single self-contained interactive 2.5D Parallax + WebGL2 Point-Light HTML card
 * with mouse tilt, touch drag, optional gyroscope, frame-visibility toggle, and relight controls.
 */
export function buildStandaloneParallaxCardHtml(p: StandaloneParallaxHtmlParams): string {
  const safeTitle = escapeHtml(p.title || "GKMixer 2.5D Parallax Card");
  const safeSub = escapeHtml(p.subtitle || "Nano Banana 3 · 2.5D Layer Card");
  const payloadJson = JSON.stringify({
    bg: p.bgDataUrl,
    backFrame: p.backFrameDataUrl || "",
    hero: p.heroDataUrl,
    overlay: p.overlayDataUrl,
    normal: p.normalDataUrl || "",
    hasAlpha: p.hasRealHeroAlpha,
    aspect: Number(p.aspectRatio.toFixed(4)),
    depth: p.depthStrength,
    tiltMax: p.tiltMax,
    relight: p.relightStrength,
    lightHex: p.lightColorHex,
    showFrame: p.showFrame,
    idleAutoRotate: Boolean(p.idleAutoRotate),
    particles: p.particleMode,
    theme: p.theme,
  }).replace(/</g, "\\u003c");

  const safeFontPrefix = (p.fontFamily || "")
    .replace(/[\r\n;{}<>"]/g, "")
    .trim();
  const htmlFontStack = safeFontPrefix
    ? `"${safeFontPrefix}","Chakra Petch","MiSans","Noto Sans SC",-apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif`
    : `"Chakra Petch","MiSans","Noto Sans SC",-apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif`;

  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover" />
<title>${safeTitle} · 2.5D Parallax Card</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  html,body{height:100%;font-family:${htmlFontStack};overflow:hidden;touch-action:none}
  body{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:18px;
    background:${p.theme === "dark" ? "radial-gradient(circle at 50% 20%,#1e293b,#090d16 70%)" : "radial-gradient(circle at 50% 20%,#f8fafc,#dfe6f0 75%)"};
    color:${p.theme === "dark" ? "#f8fafc" : "#0f172a"}}
  .stage{position:relative;perspective:1200px;display:flex;align-items:center;justify-content:center;max-width:92vw;max-height:78vh}
  .card{position:relative;border-radius:20px;overflow:hidden;transform-style:preserve-3d;will-change:transform;contain:layout paint;
    box-shadow:0 18px 40px -14px rgba(10,15,30,.42),0 0 0 1px rgba(255,255,255,.22)}
  canvas{display:block;width:100%;height:100%}
  .hud{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px;font-size:12px;opacity:.92}
  .btn{appearance:none;border:1px solid rgba(148,163,184,.45);background:rgba(255,255,255,.14);backdrop-filter:blur(10px);
    color:inherit;padding:6px 12px;border-radius:999px;font-weight:700;font-size:12px;cursor:pointer}
  .btn.on{background:#3b82f6;border-color:#3b82f6;color:#fff}
  .meta{text-align:center;font-size:12px;opacity:.72}
</style>
</head>
<body>
  <div class="stage" id="stage">
    <div class="card" id="card"><canvas id="gl"></canvas></div>
  </div>
  <div class="hud">
    <button class="btn on" id="toggleFrame">铭牌底框: 开</button>
    <button class="btn" id="toggleSway">自动旋转: 关</button>
    <button class="btn on" id="toggleLight">3D 点光源: 开</button>
    <button class="btn" id="enableGyro">陀螺仪</button>
  </div>
  <div class="meta">${safeTitle} · ${safeSub} · Built with GKMixer × Nano Banana 3</div>
<script>
const CFG = ${payloadJson};
const card = document.getElementById('card');
const canvas = document.getElementById('gl');
const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: false });

function fitCard(){
  const maxW = Math.min(window.innerWidth * 0.9, 520);
  const maxH = window.innerHeight * 0.74;
  let w = maxW, h = w / CFG.aspect;
  if (h > maxH) { h = maxH; w = h * CFG.aspect; }
  card.style.width = Math.round(w) + 'px';
  card.style.height = Math.round(h) + 'px';
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  canvas.width = Math.max(2, Math.round(w * dpr));
  canvas.height = Math.max(2, Math.round(h * dpr));
}
fitCard();
window.addEventListener('resize', () => { fitCard(); wake(); });

const VS = \`#version 300 es
in vec2 aPos;
out vec2 vUv;
void main(){ vUv = aPos * 0.5 + 0.5; vUv.y = 1.0 - vUv.y; gl_Position = vec4(aPos, 0.0, 1.0); }\`;

const FS = \`#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uBg, uBackFrame, uHero, uOverlay, uNormal;
uniform vec2 uView, uLight, uRes;
uniform vec3 uLightColor;
uniform vec4 uParticles[12];
uniform float uDepth, uLift, uRelight, uShowFrame, uHasNormal, uHasAlpha, uParticleMode;
out vec4 outColor;

vec3 sampleSafe(sampler2D t, vec2 uv){ return texture(t, clamp(uv, 0.002, 0.998)).rgb; }
vec4 sampleSafe4(sampler2D t, vec2 uv){
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec4(0.0);
  return texture(t, uv);
}

vec3 computeNormal(vec2 uv){
  vec2 e = vec2(1.4) / max(uRes, vec2(256.0));
  if (uHasNormal > 0.5) {
    vec3 nm = sampleSafe(uNormal, uv) * 0.44
            + sampleSafe(uNormal, uv + vec2(e.x, 0.0)) * 0.14
            + sampleSafe(uNormal, uv - vec2(e.x, 0.0)) * 0.14
            + sampleSafe(uNormal, uv + vec2(0.0, e.y)) * 0.14
            + sampleSafe(uNormal, uv - vec2(0.0, e.y)) * 0.14;
    vec3 n = nm * 2.0 - 1.0;
    return normalize(vec3(n.x, -n.y, max(0.28, n.z)));
  }
  vec3 w = vec3(0.299,0.587,0.114);
  float lL = dot(sampleSafe(uHero, uv - vec2(e.x, 0.0)), w);
  float lR = dot(sampleSafe(uHero, uv + vec2(e.x, 0.0)), w);
  float lU = dot(sampleSafe(uHero, uv - vec2(0.0, e.y)), w);
  float lD = dot(sampleSafe(uHero, uv + vec2(0.0, e.y)), w);
  return normalize(vec3((lL - lR) * 2.6, (lU - lD) * 2.6, 0.72));
}

void main(){
  float lift = clamp(uLift, 0.0, 1.0);
  float d = uDepth * (0.06 + 0.94 * lift);
  float aspect = uRes.x / max(1.0, uRes.y);
  vec2 bgUv = (vUv - 0.5) * (1.0 - 0.14 * d) + 0.5 - uView * (0.064 * d);
  vec3 col = sampleSafe(uBg, bgUv);

  if (uShowFrame > 0.5) {
    vec2 bfUv = (vUv - 0.5) * (1.0 - 0.05 * d) + 0.5 - uView * (0.022 * d);
    vec4 bf = sampleSafe4(uBackFrame, bfUv);
    col = mix(col, bf.rgb, bf.a);
  }

  float popScale = 1.0 - (0.036 * lift * min(1.3, uDepth));
  vec2 heroUv = (vUv - 0.5) * popScale + 0.5 + uView * (0.044 * d);
  vec4 hero = sampleSafe4(uHero, heroUv);
  float heroMask = uHasAlpha > 0.5 ? hero.a : 1.0;

  if (uHasAlpha > 0.5) {
    vec2 shOff = (uLight - vec2(0.5)) * (0.022 + 0.028 * lift) + uView * (0.045 * d);
    float shA = sampleSafe4(uHero, heroUv + shOff).a;
    col *= (1.0 - shA * (0.14 + 0.34 * lift) * min(1.25, uDepth));
  }

  float effRelight = uRelight * (0.28 + 0.72 * lift);
  if (effRelight > 0.001) {
    vec3 N = computeNormal(heroUv);
    vec3 L = normalize(vec3((uLight.x - vUv.x) * 2.25, -(uLight.y - vUv.y) * 2.25, 0.65));
    vec3 V = normalize(vec3(-uView.x * 0.48, uView.y * 0.48, 1.0));
    vec3 H = normalize(L + V);
    float dist = length((uLight - vUv) * vec2(aspect, 1.0));
    float atten = 1.0 / (1.0 + dist * dist * 2.2);
    float diff = max(dot(N, L), 0.0);
    float spec = pow(max(dot(N, H), 0.0), uHasNormal > 0.5 ? 24.0 : 18.0);
    vec3 lit = hero.rgb * (0.72 + 0.58 * diff * atten * uLightColor) + uLightColor * spec * (uHasNormal > 0.5 ? 0.52 : 0.3) * atten;
    hero.rgb = mix(hero.rgb, lit, effRelight);
  }

  col = mix(col, hero.rgb, heroMask);

  if (uParticleMode > 0.5) {
    vec2 pUv = vUv + uView * (0.068 * d);
    vec3 pc = uParticleMode < 1.5 ? vec3(1.0, 0.55, 0.18) : (uParticleMode < 2.5 ? vec3(0.95, 0.98, 1.0) : vec3(0.28, 0.88, 1.0));
    float acc = 0.0;
    for (int i = 0; i < 12; i++) {
      vec4 pt = uParticles[i];
      vec2 dl = (pUv - pt.xy) * vec2(aspect, 1.0);
      float d2 = dot(dl, dl), r2 = pt.z * pt.z * 5.2;
      if (d2 < r2) acc += (1.0 - d2 / r2) * pt.w;
    }
    col += pc * min(1.0, acc * (0.45 + 0.45 * lift)) * 0.72;
  }

  if (uShowFrame > 0.5) {
    vec2 ovUv = (vUv - 0.5) * (1.0 - 0.018 * lift * min(1.2, uDepth)) + 0.5 + uView * (0.072 * d);
    vec4 ov = sampleSafe4(uOverlay, ovUv);
    col = mix(col, ov.rgb, ov.a);
  }
  outColor = vec4(col, 1.0);
}\`;

function makeShader(type, src){ const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
const prog = gl.createProgram();
gl.attachShader(prog, makeShader(gl.VERTEX_SHADER, VS));
gl.attachShader(prog, makeShader(gl.FRAGMENT_SHADER, FS));
gl.linkProgram(prog);
gl.useProgram(prog);

const buf = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, buf);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, -1,1, 1,-1, 1,1]), gl.STATIC_DRAW);
const loc = gl.getAttribLocation(prog, 'aPos');
gl.enableVertexAttribArray(loc);
gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

function makeTex(unit, src, fallbackColor){
  const tex = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(fallbackColor));
  gl.generateMipmap(gl.TEXTURE_2D);
  if (src) {
    const img = new Image();
    img.onload = () => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.generateMipmap(gl.TEXTURE_2D);
      wake();
    };
    img.src = src;
  }
  return tex;
}

makeTex(0, CFG.bg, [16,20,30,255]);
makeTex(1, CFG.backFrame, [0,0,0,0]);
makeTex(2, CFG.hero, [0,0,0,0]);
makeTex(3, CFG.overlay, [0,0,0,0]);
makeTex(4, CFG.normal, [128,128,255,255]);

gl.uniform1i(gl.getUniformLocation(prog, 'uBg'), 0);
gl.uniform1i(gl.getUniformLocation(prog, 'uBackFrame'), 1);
gl.uniform1i(gl.getUniformLocation(prog, 'uHero'), 2);
gl.uniform1i(gl.getUniformLocation(prog, 'uOverlay'), 3);
gl.uniform1i(gl.getUniformLocation(prog, 'uNormal'), 4);

const uView = gl.getUniformLocation(prog, 'uView');
const uLight = gl.getUniformLocation(prog, 'uLight');
const uRes = gl.getUniformLocation(prog, 'uRes');
const uLightColor = gl.getUniformLocation(prog, 'uLightColor');
const uParticles = gl.getUniformLocation(prog, 'uParticles');
const uDepth = gl.getUniformLocation(prog, 'uDepth');
const uLift = gl.getUniformLocation(prog, 'uLift');
const uRelight = gl.getUniformLocation(prog, 'uRelight');
const uShowFrame = gl.getUniformLocation(prog, 'uShowFrame');
const uHasNormal = gl.getUniformLocation(prog, 'uHasNormal');
const uHasAlpha = gl.getUniformLocation(prog, 'uHasAlpha');
const uParticleMode = gl.getUniformLocation(prog, 'uParticleMode');

function hexToRgb(h){ const c = h.replace('#',''); return [parseInt(c.slice(0,2),16)/255, parseInt(c.slice(2,4),16)/255, parseInt(c.slice(4,6),16)/255]; }
const lRgb = hexToRgb(CFG.lightHex || '#fff4e0');
const pMode = CFG.particles === 'embers' ? 1 : CFG.particles === 'stardust' ? 2 : CFG.particles === 'cyber' ? 3 : 0;
const pBuf = new Float32Array(48);
const seeds = Array.from({length:12}, (_, i) => {
  const s1 = Math.sin((i+1)*12.9898)*43758.5453, s2 = Math.sin((i+1)*78.233+1.7)*43758.5453;
  return { x: s1-Math.floor(s1), y: s2-Math.floor(s2), r: 0.005 + ((i*0.17)%0.006), sp: 0.032 + (i%4)*0.011, ph: i*1.73 };
});

let showFrame = !!CFG.showFrame, sway = !!CFG.idleAutoRotate, lightOn = CFG.relight > 0.01;
let tx = 0, ty = 0, vx = 0, vy = 0, lx = 0.38, ly = 0.28, curLx = 0.38, curLy = 0.28, lift = sway ? 1 : 0, active = false, raf = 0;

function wake(){ if (!raf) raf = requestAnimationFrame(loop); }

const btnFrame = document.getElementById('toggleFrame');
const btnSway = document.getElementById('toggleSway');
const btnLight = document.getElementById('toggleLight');
const btnGyro = document.getElementById('enableGyro');
const syncBtns = () => {
  btnFrame.classList.toggle('on', showFrame); btnFrame.textContent = '铭牌底框: ' + (showFrame ? '开' : '关');
  btnSway.classList.toggle('on', sway); btnSway.textContent = '自动旋转: ' + (sway ? '开' : '关');
  btnLight.classList.toggle('on', lightOn); btnLight.textContent = '3D 点光源: ' + (lightOn ? '开' : '关');
  wake();
};
syncBtns();
btnFrame.onclick = () => { showFrame = !showFrame; syncBtns(); };
btnSway.onclick = () => { sway = !sway; syncBtns(); };
btnLight.onclick = () => { lightOn = !lightOn; syncBtns(); };
btnGyro.onclick = async () => {
  if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
    try { await DeviceOrientationEvent.requestPermission(); } catch {}
  }
  window.addEventListener('deviceorientation', (e) => {
    if (e.gamma == null || e.beta == null) return;
    sway = false; active = true; syncBtns();
    tx = Math.max(-1, Math.min(1, e.gamma / 28));
    ty = Math.max(-1, Math.min(1, (e.beta - 42) / 28));
    lx = 0.5 + tx * 0.35; ly = 0.45 + ty * 0.3;
    wake();
  });
  btnGyro.classList.add('on');
};

const stage = document.getElementById('stage');
const onMove = (cx, cy) => {
  const r = stage.getBoundingClientRect();
  const nx = Math.max(-1, Math.min(1, ((cx - r.left) / r.width) * 2 - 1));
  const ny = Math.max(-1, Math.min(1, ((cy - r.top) / r.height) * 2 - 1));
  active = true; tx = nx; ty = ny; lx = (nx + 1) * 0.5; ly = (ny + 1) * 0.5;
  wake();
};
stage.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') onMove(e.clientX, e.clientY); });
stage.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || active) onMove(e.clientX, e.clientY); });
stage.addEventListener('pointerdown', (e) => { onMove(e.clientX, e.clientY); });
window.addEventListener('pointerup', () => { if (active) { active = false; tx = 0; ty = 0; wake(); } });
stage.addEventListener('pointerleave', () => { active = false; tx = 0; ty = 0; wake(); });

function loop(now){
  raf = 0;
  const t = now * 0.001;
  const wantLift = (active || sway) ? 1 : 0;
  let gx = tx, gy = ty, glx = lx, gly = ly;
  if (!active && sway) {
    gx = Math.sin(t * 0.72) * 0.58;
    gy = Math.cos(t * 0.54) * 0.34;
    glx = 0.5 + Math.cos(t * 0.72) * 0.34;
    gly = 0.4 + Math.sin(t * 0.9) * 0.24;
  } else if (!active) {
    gx = 0; gy = 0; glx = 0.38; gly = 0.28;
  }
  vx += (gx - vx) * 0.13; vy += (gy - vy) * 0.13;
  curLx += (glx - curLx) * 0.13; curLy += (gly - curLy) * 0.13;
  lift += (wantLift - lift) * 0.12;
  if (Math.abs(gx - vx) < 0.0006) vx = gx;
  if (Math.abs(gy - vy) < 0.0006) vy = gy;
  if (Math.abs(glx - curLx) < 0.0006) curLx = glx;
  if (Math.abs(gly - curLy) < 0.0006) curLy = gly;
  if (Math.abs(wantLift - lift) < 0.0008) lift = wantLift;

  card.style.transform = 'rotateY(' + (vx * CFG.tiltMax * lift).toFixed(2) + 'deg) rotateX(' + (-vy * CFG.tiltMax * lift).toFixed(2) + 'deg) scale(' + (1 + 0.028 * lift).toFixed(4) + ')';
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.uniform2f(uView, vx, vy);
  gl.uniform2f(uLight, curLx, curLy);
  gl.uniform2f(uRes, canvas.width, canvas.height);
  gl.uniform3f(uLightColor, lRgb[0], lRgb[1], lRgb[2]);
  if (pMode > 0.5) {
    for (let i = 0; i < 12; i++) {
      const s = seeds[i];
      pBuf[i*4] = (((s.x + Math.sin(t * 0.5 + s.ph) * 0.032) % 1) + 1) % 1;
      pBuf[i*4+1] = (((s.y - t * s.sp) % 1) + 1) % 1;
      pBuf[i*4+2] = s.r;
      pBuf[i*4+3] = 0.52 + 0.48 * Math.sin(t * 2.5 + s.ph);
    }
    gl.uniform4fv(uParticles, pBuf);
  }
  gl.uniform1f(uDepth, CFG.depth);
  gl.uniform1f(uLift, lift);
  gl.uniform1f(uRelight, lightOn ? CFG.relight : 0.0);
  gl.uniform1f(uShowFrame, showFrame ? 1.0 : 0.0);
  gl.uniform1f(uHasNormal, CFG.normal ? 1.0 : 0.0);
  gl.uniform1f(uHasAlpha, CFG.hasAlpha ? 1.0 : 0.0);
  gl.uniform1f(uParticleMode, pMode);
  gl.drawArrays(gl.TRIANGLES, 0, 6);
  if (active || sway || pMode > 0.5 || vx !== gx || vy !== gy || curLx !== glx || curLy !== gly || lift !== wantLift) wake();
}
wake();
</script>
</body>
</html>`;
}

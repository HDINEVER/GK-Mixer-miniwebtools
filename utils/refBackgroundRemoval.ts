/**
 * 浏览器端本地 AI 参考图去背景并合成纯白棚拍底色（#FFFFFF）
 * - 基于 @imgly/background-removal (ONNX/WASM/WebGPU)，按需动态加载，零 API 点数消耗
 * - 强制将透明抠图主体合成到纯白画布 (#FFFFFF) 并输出不透明高画质白底参考图，而非透明通道图
 */

export interface WhiteBgRemovalProgress {
  phase: "loading_model" | "segmenting" | "compositing";
  percent: number | null;
  message: string;
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("读取图片失败"));
    img.src = src;
  });
}

async function downscaleToBlobIfNeeded(imageSrc: string, maxEdge = 1536): Promise<Blob> {
  const img = await loadImageElement(imageSrc);
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  if (!w || !h) {
    throw new Error("无法读取参考图尺寸");
  }
  const scale = Math.min(1, maxEdge / Math.max(w, h));
  const targetW = Math.max(64, Math.round(w * scale));
  const targetH = Math.max(64, Math.round(h * scale));

  const canvas = document.createElement("canvas");
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 初始化失败");
  ctx.drawImage(img, 0, 0, targetW, targetH);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("预处理参考图失败"));
      },
      "image/png",
      1
    );
  });
}

async function compositeCutoutOnPureWhite(
  cutoutBlob: Blob,
  backgroundHex = "#FFFFFF"
): Promise<string> {
  const objectUrl = URL.createObjectURL(cutoutBlob);
  try {
    const img = await loadImageElement(objectUrl);
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    if (!w || !h) {
      throw new Error("抠图输出尺寸异常");
    }
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 初始化失败");

    // 关键：先铺满纯白底色 (#FFFFFF)，再绘制分离出的模型主体，保证输出为不透明纯白底参考图
    ctx.fillStyle = backgroundHex;
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);

    return canvas.toDataURL("image/jpeg", 0.93);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * 将用户上传的参考图在浏览器本地抠除杂乱背景并替换为纯净白色背景 (#FFFFFF)
 */
export async function replaceRefBackgroundWithWhite(
  imageSrc: string,
  options?: {
    maxEdge?: number;
    backgroundHex?: string;
    onProgress?: (p: WhiteBgRemovalProgress) => void;
  }
): Promise<string> {
  const onProgress = options?.onProgress;
  onProgress?.({
    phase: "loading_model",
    percent: null,
    message: "正在准备本地 AI 去背景引擎...",
  });

  const inputBlob = await downscaleToBlobIfNeeded(imageSrc, options?.maxEdge ?? 1536);

  const { removeBackground } = await import("@imgly/background-removal");

  const cutoutBlob = await removeBackground(inputBlob, {
    model: "isnet_quint8",
    output: {
      format: "image/png",
      quality: 1,
    },
    progress: (key: string, current: number, total: number) => {
      const pct =
        total > 0 ? Math.max(0, Math.min(100, Math.round((current / total) * 100))) : null;
      if (key.startsWith("fetch:")) {
        onProgress?.({
          phase: "loading_model",
          percent: pct,
          message:
            pct !== null
              ? `首次加载本地去背景模型 ${pct}%...`
              : "首次加载本地去背景模型...",
        });
      } else {
        onProgress?.({
          phase: "segmenting",
          percent: pct,
          message: "正在本地 AI 分离模型主体...",
        });
      }
    },
  });

  onProgress?.({
    phase: "compositing",
    percent: 95,
    message: "正在合成纯白棚拍背景...",
  });

  return compositeCutoutOnPureWhite(cutoutBlob, options?.backgroundHex ?? "#FFFFFF");
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("读取透明 PNG 失败"));
    };
    reader.onerror = () => reject(new Error("读取透明 PNG 失败"));
    reader.readAsDataURL(blob);
  });
}

/**
 * 浏览器本地免费 AI 分离透明主体（保留完整 4 通道 RGBA 透明 PNG，零 API 点数消耗）
 * 供 2.5D 视差卡片快速预览与免费拆层使用
 */
export async function extractLocalTransparentCutout(
  imageSrc: string,
  options?: {
    maxEdge?: number;
    onProgress?: (p: WhiteBgRemovalProgress) => void;
  }
): Promise<string> {
  const onProgress = options?.onProgress;
  onProgress?.({
    phase: "loading_model",
    percent: null,
    message: "正在准备本地透明抠图引擎...",
  });

  const inputBlob = await downscaleToBlobIfNeeded(imageSrc, options?.maxEdge ?? 1440);
  const { removeBackground } = await import("@imgly/background-removal");

  const cutoutBlob = await removeBackground(inputBlob, {
    model: "isnet_quint8",
    output: {
      format: "image/png",
      quality: 1,
    },
    progress: (key: string, current: number, total: number) => {
      const pct =
        total > 0 ? Math.max(0, Math.min(100, Math.round((current / total) * 100))) : null;
      if (key.startsWith("fetch:")) {
        onProgress?.({
          phase: "loading_model",
          percent: pct,
          message:
            pct !== null
              ? `首次加载本地分割模型 ${pct}%...`
              : "首次加载本地分割模型...",
        });
      } else {
        onProgress?.({
          phase: "segmenting",
          percent: pct,
          message: "正在本地分离透明主体图层...",
        });
      }
    },
  });

  onProgress?.({
    phase: "compositing",
    percent: 96,
    message: "正在封装 RGBA 透明 PNG 图层...",
  });

  return blobToDataUrl(cutoutBlob);
}

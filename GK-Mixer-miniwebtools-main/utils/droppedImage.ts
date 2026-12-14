const IMAGE_FILE_EXT_RE = /\.(png|jpe?g|webp|gif|bmp|avif|heic|heif|tiff?|svg)$/i;

/**
 * Returns true when a drag event carries external OS/Photos/Finder files
 * (and NOT internal DOM drag-to-reorder payloads).
 */
export function isExternalFileDrag(dt: DataTransfer | null | undefined): boolean {
  if (!dt) return false;
  if (dt.files && dt.files.length > 0) return true;
  if (dt.items && dt.items.length > 0) {
    for (let i = 0; i < dt.items.length; i++) {
      if (dt.items[i].kind === "file") return true;
    }
  }
  const types = Array.from(dt.types || []);
  return types.some(
    (t) =>
      t === "Files" ||
      t === "public.file-url" ||
      t.startsWith("image/") ||
      t === "public.jpeg" ||
      t === "public.png" ||
      t === "public.tiff" ||
      t === "public.heic" ||
      t === "public.image"
  );
}

function isLikelyImageFile(file: File): boolean {
  if (file.type && file.type.toLowerCase().startsWith("image/")) return true;
  if (file.name && IMAGE_FILE_EXT_RE.test(file.name)) return true;
  // macOS Photos / WebKit sometimes omits MIME type on dragged blobs; allow non-empty unnamed/unknown if no non-image MIME
  if (!file.type && file.size > 0) return true;
  return false;
}

/**
 * Extracts the best image File from a DataTransfer payload (handles Finder,
 * Windows Explorer, macOS Photos.app, iOS/iPadOS drag-and-drop, etc.).
 */
export function extractDroppedImageFile(dt: DataTransfer | null | undefined): File | null {
  if (!dt) return null;

  const candidates: File[] = [];

  // 1. Prefer DataTransferItemList (more reliable for macOS Photos & multi-flavor drags)
  if (dt.items && dt.items.length > 0) {
    for (let i = 0; i < dt.items.length; i++) {
      const item = dt.items[i];
      if (item.kind === "file") {
        const file = item.getAsFile();
        if (file && file.size > 0) {
          candidates.push(file);
        }
      }
    }
  }

  // 2. Also inspect dt.files
  if (candidates.length === 0 && dt.files && dt.files.length > 0) {
    for (let i = 0; i < dt.files.length; i++) {
      const file = dt.files[i];
      if (file && file.size > 0) {
        candidates.push(file);
      }
    }
  }

  if (candidates.length === 0) return null;

  // Prefer explicit image/* MIME first, then image extension, then untyped fallback
  const byMime = candidates.find((f) => f.type?.toLowerCase().startsWith("image/"));
  if (byMime) return byMime;
  const byExt = candidates.find((f) => IMAGE_FILE_EXT_RE.test(f.name || ""));
  if (byExt) return byExt;
  const likely = candidates.find(isLikelyImageFile);
  return likely || null;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("无法读取图片数据"));
      }
    };
    reader.onerror = () => reject(new Error("读取图片文件失败"));
    reader.readAsDataURL(file);
  });
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      if ((img.naturalWidth || img.width) > 0 && (img.naturalHeight || img.height) > 0) {
        resolve(img);
      } else {
        reject(new Error("图片尺寸无效"));
      }
    };
    img.onerror = () => reject(new Error("浏览器无法解码该图片格式"));
    img.src = src;
  });
}

function canvasToNormalizedDataUrl(source: CanvasImageSource, width: number, height: number): string {
  const maxDim = 4096;
  const scale = Math.min(1, maxDim / Math.max(width, height, 1));
  const w = Math.max(1, Math.round(width * scale));
  const h = Math.max(1, Math.round(height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("画布初始化失败");
  ctx.drawImage(source, 0, 0, w, h);
  return canvas.toDataURL("image/png");
}

/**
 * Robustly loads a dropped or picked image File (including Photos.app JPEG/PNG/TIFF/HEIC
 * where supported by the browser) into both an HTMLImageElement and a clean dataUrl.
 */
export async function loadImageFromFile(file: File): Promise<{
  file: File;
  img: HTMLImageElement;
  dataUrl: string;
}> {
  // Path 1: Fast ObjectURL decode (works great for large Photos.app images, TIFF/HEIC on Safari)
  const objectUrl = URL.createObjectURL(file);
  try {
    const rawImg = await loadHtmlImage(objectUrl);
    const w = rawImg.naturalWidth || rawImg.width;
    const h = rawImg.naturalHeight || rawImg.height;
    const isStandardWebType = /^image\/(png|jpe?g|webp|gif|bmp)$/i.test(file.type || "");
    let dataUrl: string;
    if (isStandardWebType) {
      dataUrl = await readFileAsDataUrl(file);
    } else {
      // Normalize TIFF/HEIC/AVIF/untyped blobs into standard PNG dataUrl so downstream canvases never fail
      dataUrl = canvasToNormalizedDataUrl(rawImg, w, h);
    }
    const finalImg = await loadHtmlImage(dataUrl);
    return { file, img: finalImg, dataUrl };
  } catch {
    // Path 2: Fallback to direct DataURL read
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const img = await loadHtmlImage(dataUrl);
      return { file, img, dataUrl };
    } catch {
      // Path 3: Fallback to createImageBitmap (some browsers decode HEIC/AVIF/TIFF via bitmap)
      if (typeof createImageBitmap === "function") {
        try {
          const bitmap = await createImageBitmap(file);
          try {
            const dataUrl = canvasToNormalizedDataUrl(bitmap, bitmap.width, bitmap.height);
            const img = await loadHtmlImage(dataUrl);
            return { file, img, dataUrl };
          } finally {
            bitmap.close();
          }
        } catch {
          // fall through to clear user error
        }
      }
      throw new Error(
        `无法解析「${file.name || "该图片"}」的格式（若为 HEIC/RAW，请在相册中导出为 JPG/PNG 后拖入）`
      );
    }
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

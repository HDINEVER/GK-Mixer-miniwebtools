#!/usr/bin/env node
/**
 * Generate tight cropped armor/paint macro texture swatches (`public/ai-style-thumbs/`)
 * from full style reference images (`public/ai-style-refs/`).
 *
 * Security / Copyright design:
 * - Full reference photos live ONLY in local `public/ai-style-refs/` (gitignored) and private Cloudflare R2 (`STYLE_REFS_R2`).
 * - Public web UI & `dist/` only expose small 256x256 cropped paint/armor surface swatches (`public/ai-style-thumbs/`),
 *   showing paint finish, shading transitions, panel lines, and weathering texture without exposing full kits.
 *
 * Usage:
 *   npm run r2:gen-thumbs
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
const refsDir = path.join(projectRoot, "public", "ai-style-refs");
const thumbsDir = path.join(projectRoot, "public", "ai-style-thumbs");

const pyScript = `
import glob, os, sys
from PIL import Image, ImageFilter, ImageStat, ImageOps

refs_dir, thumbs_dir = sys.argv[1], sys.argv[2]
os.makedirs(thumbs_dir, exist_ok=True)

files = sorted(
    f for f in os.listdir(refs_dir)
    if f.lower().endswith((".jpg", ".jpeg", ".png", ".webp"))
)

if not files:
    print("[r2:gen-thumbs] No local reference images found in", refs_dir)
    sys.exit(0)

count = 0
for fname in files:
    src_path = os.path.join(refs_dir, fname)
    # Output normalized .jpg preserving exact basename (presets.json uses same basename)
    stem, ext = os.path.splitext(fname)
    out_path = os.path.join(thumbs_dir, fname)

    with Image.open(src_path) as im_raw:
        im = ImageOps.exif_transpose(im_raw).convert("RGB")
        w, h = im.size
        # Crop tight square patch (~32% of short edge) targeting shoulder + half-chest armor junction
        # (offset left/right cx_r ~ 0.35..0.40 or 0.60..0.65 at cy_r ~ 0.38..0.46), avoiding full head.
        patch = max(135, min(w, h) * 32 // 100)
        patch = min(patch, w, h)

        gray = im.convert("L")
        edges = gray.filter(ImageFilter.FIND_EDGES)

        best_score = -1.0
        best_box = (
            max(0, min(w - patch, int(round(0.38 * w - patch / 2)))),
            max(int(h * 0.24), min(h - patch, int(round(0.41 * h - patch / 2)))),
        )
        best_box = (best_box[0], best_box[1], best_box[0] + patch, best_box[1] + patch)

        # Per-file manual macro focal overrides: (cx_r, cy_r, patch_short_edge_ratio)
        CROP_OVERRIDES = {
            # Close-up bust shot: focus squarely on carved chest armor, yellow intake vent, and green chest sensor (avoiding head)
            "gk_scribe_micro.jpg": (0.46, 0.59, 0.38),
        }

        if fname in CROP_OVERRIDES:
            ocx, ocy, oscale = CROP_OVERRIDES[fname]
            patch = min(w, h, max(135, int(round(min(w, h) * oscale))))
            ox0 = max(0, min(w - patch, int(round(ocx * w - patch / 2))))
            oy0 = max(0, min(h - patch, int(round(ocy * h - patch / 2))))
            best_box = (ox0, oy0, ox0 + patch, oy0 + patch)
        else:
            for cy_r in (0.37, 0.42, 0.47):
                for cx_r in (0.34, 0.39, 0.61, 0.66):
                    x0 = int(round(cx_r * w - patch / 2))
                    y0 = int(round(cy_r * h - patch / 2))
                    x0 = max(0, min(w - patch, x0))
                    y0 = max(int(h * 0.22), min(h - patch, y0))
                    box = (x0, y0, x0 + patch, y0 + patch)

                    edge_mean = ImageStat.Stat(edges.crop(box)).mean[0]
                    lum_std = ImageStat.Stat(gray.crop(box)).stddev[0]
                    # Prefer rich shoulder/chest painted detail & contrast, avoiding flat backdrop
                    score = edge_mean * 1.45 + lum_std * 0.75 - abs(cy_r - 0.41) * 8.0
                    if score > best_score:
                        best_score = score
                        best_box = box

        cropped = im.crop(best_box).resize((256, 256), Image.Resampling.LANCZOS)
        fmt = "PNG" if ext.lower() == ".png" else "WEBP" if ext.lower() == ".webp" else "JPEG"
        save_kwargs = {"quality": 86, "optimize": True} if fmt in ("JPEG", "WEBP") else {"optimize": True}
        cropped.save(out_path, format=fmt, **save_kwargs)
        count += 1

print(f"[r2:gen-thumbs] Generated {count} cropped macro texture swatches in {thumbs_dir}")
`;

execFileSync("python3", ["-c", pyScript, refsDir, thumbsDir], {
  cwd: projectRoot,
  stdio: "inherit",
});

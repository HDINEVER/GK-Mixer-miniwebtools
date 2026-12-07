import React, { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { rgbToHex } from "../utils/colorUtils";

export interface ColorLoupeHandle {
  updateAtClient: (
    clientX: number,
    clientY: number,
    rawTouchX?: number,
    rawTouchY?: number
  ) => void;
  hide: () => void;
}

interface ColorLoupeProps {
  active: boolean;
  canvas: HTMLCanvasElement | null;
}

// Exact integer pixel grid: 11x11 native source pixels x 11px each = 121px (zero blur)
const GRID_COUNT = 11;
const CELL_PX = 11;
const LOUPE_CANVAS_SIZE = GRID_COUNT * CELL_PX; // 121px
const LOUPE_RING_BORDER = 6; // live sampled color outer ring
const LOUPE_TOTAL_DIAMETER = LOUPE_CANVAS_SIZE + LOUPE_RING_BORDER * 2; // 133px
const LOUPE_CLEAR_GAP = 22; // gap between floating loupe and unobstructed target reticle
const READOUT_EXTRA_H = 26; // bottom HEX readout capsule height

// On touchscreens, sample point sits 64px ABOVE finger contact point so thumb never blocks target
export const TOUCH_FRONT_OFFSET_PX = 64;

/**
 * Resolves a mobile touch coordinate so the sampled pixel sits comfortably ABOVE
 * the user's finger (TOUCH_FRONT_OFFSET_PX = 64px), keeping both the model target
 * and the floating native-pixel loupe completely unobstructed.
 */
export const resolveTouchSamplePoint = (
  canvas: HTMLCanvasElement,
  touchClientX: number,
  touchClientY: number,
  frontOffsetPx: number = TOUCH_FRONT_OFFSET_PX
): { targetX: number; targetY: number; isInsideTouch: boolean } => {
  const rect = canvas.getBoundingClientRect();
  // Allow touching up to frontOffsetPx below the canvas bottom edge so the target reticle
  // can still smoothly reach the bottom-most row of pixels on the model.
  const isInsideTouch =
    rect.width > 0 &&
    rect.height > 0 &&
    touchClientX >= rect.left - 16 &&
    touchClientX <= rect.right + 16 &&
    touchClientY >= rect.top - 8 &&
    touchClientY <= rect.bottom + frontOffsetPx + 16;

  if (!isInsideTouch) {
    return { targetX: touchClientX, targetY: touchClientY, isInsideTouch: false };
  }

  const targetX = Math.max(rect.left + 1, Math.min(rect.right - 1, touchClientX));
  const targetY = Math.max(
    rect.top + 1,
    Math.min(rect.bottom - 1, touchClientY - frontOffsetPx)
  );

  return { targetX, targetY, isInsideTouch: true };
};

const ColorLoupe = forwardRef<ColorLoupeHandle, ColorLoupeProps>(({ active, canvas }, ref) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const reticleRef = useRef<HTMLDivElement>(null);
  const loupeBoxRef = useRef<HTMLDivElement>(null);
  const loupeRingRef = useRef<HTMLDivElement>(null);
  const loupeCanvasRef = useRef<HTMLCanvasElement>(null);
  const pointerCaretRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLSpanElement>(null);
  const hexTextRef = useRef<HTMLSpanElement>(null);
  const coordTextRef = useRef<HTMLSpanElement>(null);
  const touchGuideRef = useRef<HTMLDivElement>(null);
  const touchStemRef = useRef<HTMLDivElement>(null);
  const touchRingRef = useRef<HTMLDivElement>(null);

  const rafIdRef = useRef<number | null>(null);
  const pendingPointRef = useRef<{
    x: number;
    y: number;
    touchX?: number;
    touchY?: number;
  } | null>(null);
  const isVisibleRef = useRef(false);

  const hideNow = () => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    pendingPointRef.current = null;
    isVisibleRef.current = false;
    if (rootRef.current) {
      rootRef.current.style.opacity = "0";
      rootRef.current.style.visibility = "hidden";
    }
  };

  const renderFrame = () => {
    rafIdRef.current = null;
    const pt = pendingPointRef.current;
    if (
      !active ||
      !canvas ||
      !pt ||
      !rootRef.current ||
      !reticleRef.current ||
      !loupeBoxRef.current ||
      !loupeCanvasRef.current
    ) {
      hideNow();
      return;
    }

    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0 || canvas.width <= 0 || canvas.height <= 0) {
      hideNow();
      return;
    }

    const { x: clientX, y: clientY, touchX, touchY } = pt;
    const relX = (clientX - rect.left) / rect.width;
    const relY = (clientY - rect.top) / rect.height;

    if (relX < 0 || relY < 0 || relX > 1 || relY > 1) {
      hideNow();
      return;
    }

    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const srcX = Math.max(0, Math.min(Math.round((clientX - rect.left) * scaleX), canvas.width - 1));
    const srcY = Math.max(0, Math.min(Math.round((clientY - rect.top) * scaleY), canvas.height - 1));

    const srcCtx =
      canvas.getContext("2d", { willReadFrequently: true }) ?? canvas.getContext("2d");
    if (!srcCtx) {
      hideNow();
      return;
    }

    // Read the exact 11x11 native pixel patch directly so rendering is 100% crisp & exact
    const halfGrid = Math.floor(GRID_COUNT / 2); // 5
    const startX = srcX - halfGrid;
    const startY = srcY - halfGrid;

    let hex = "#000000";
    let centerR = 0;
    let centerG = 0;
    let centerB = 0;

    const loupe = loupeCanvasRef.current;
    const ctx = loupe.getContext("2d");
    if (!ctx) {
      hideNow();
      return;
    }

    try {
      // Clamp source read region to canvas bounds, render out-of-bounds as subtle checkerboard
      const readX = Math.max(0, startX);
      const readY = Math.max(0, startY);
      const readEndX = Math.min(canvas.width, startX + GRID_COUNT);
      const readEndY = Math.min(canvas.height, startY + GRID_COUNT);
      const readW = Math.max(0, readEndX - readX);
      const readH = Math.max(0, readEndY - readY);

      const patch = readW > 0 && readH > 0 ? srcCtx.getImageData(readX, readY, readW, readH).data : null;

      ctx.imageSmoothingEnabled = false;
      for (let gy = 0; gy < GRID_COUNT; gy++) {
        const sy = startY + gy;
        for (let gx = 0; gx < GRID_COUNT; gx++) {
          const sx = startX + gx;
          const dx = gx * CELL_PX;
          const dy = gy * CELL_PX;

          if (patch && sx >= readX && sx < readEndX && sy >= readY && sy < readEndY) {
            const idx = ((sy - readY) * readW + (sx - readX)) * 4;
            const r = patch[idx] ?? 0;
            const g = patch[idx + 1] ?? 0;
            const b = patch[idx + 2] ?? 0;
            const a = patch[idx + 3] ?? 255;

            if (a < 255) {
              // Checkerboard under semi-transparent pixels
              ctx.fillStyle = (gx + gy) % 2 === 0 ? "#cbd5e1" : "#94a3b8";
              ctx.fillRect(dx, dy, CELL_PX, CELL_PX);
              ctx.fillStyle = `rgba(${r},${g},${b},${(a / 255).toFixed(3)})`;
              ctx.fillRect(dx, dy, CELL_PX, CELL_PX);
            } else {
              ctx.fillStyle = `rgb(${r},${g},${b})`;
              ctx.fillRect(dx, dy, CELL_PX, CELL_PX);
            }

            if (gx === halfGrid && gy === halfGrid) {
              centerR = r;
              centerG = g;
              centerB = b;
              hex = rgbToHex(r, g, b);
            }
          } else {
            // Subtle dark checkerboard outside image boundary
            ctx.fillStyle = (gx + gy) % 2 === 0 ? "#1e293b" : "#0f172a";
            ctx.fillRect(dx, dy, CELL_PX, CELL_PX);
          }
        }
      }

      // Crisp 1px pixel grid hairlines so every native pixel boundary is unmistakable
      ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 1; i < GRID_COUNT; i++) {
        const p = i * CELL_PX + 0.5;
        ctx.moveTo(p, 0);
        ctx.lineTo(p, LOUPE_CANVAS_SIZE);
        ctx.moveTo(0, p);
        ctx.lineTo(LOUPE_CANVAS_SIZE, p);
      }
      ctx.stroke();

      // Exact center 1x1 pixel highlight box (double contrast: outer dark + inner white)
      const cPos = halfGrid * CELL_PX;
      ctx.strokeStyle = "rgba(15, 23, 42, 0.92)";
      ctx.lineWidth = 2.4;
      ctx.strokeRect(cPos - 0.5, cPos - 0.5, CELL_PX + 1, CELL_PX + 1);

      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 1.4;
      ctx.strokeRect(cPos + 0.5, cPos + 0.5, CELL_PX - 1, CELL_PX - 1);
    } catch (err) {
      console.error(err);
      hideNow();
      return;
    }

    // 1. Position unobstructed hollow target reticle directly at (clientX, clientY) on the model
    reticleRef.current.style.transform = `translate3d(${Math.round(clientX)}px, ${Math.round(clientY)}px, 0)`;

    // 2. Position floating Native-Pixel Loupe ABOVE the target reticle (never covers the model point!)
    const isTouch = typeof touchX === "number" && typeof touchY === "number";
    const vw = window.innerWidth || 1024;
    const vh = window.innerHeight || 768;
    const totalBoxH = LOUPE_TOTAL_DIAMETER + READOUT_EXTRA_H;

    let boxLeft = clientX - LOUPE_TOTAL_DIAMETER / 2;
    let boxTop = clientY - totalBoxH - LOUPE_CLEAR_GAP;
    let showBottomCaret = true;

    if (boxTop < 10) {
      if (isTouch) {
        // On touchscreen near top edge: shift loupe to left/right side so it STILL stays clear of the finger below
        showBottomCaret = false;
        const placeRight = clientX < vw * 0.5;
        boxLeft = placeRight
          ? clientX + 26
          : clientX - LOUPE_TOTAL_DIAMETER - 26;
        boxTop = Math.max(10, Math.min(vh - totalBoxH - 10, clientY - LOUPE_TOTAL_DIAMETER / 2));
      } else {
        // On desktop near top edge: flip cleanly below the target reticle
        showBottomCaret = false;
        boxTop = Math.min(vh - totalBoxH - 10, clientY + LOUPE_CLEAR_GAP);
      }
    }

    boxLeft = Math.max(10, Math.min(vw - LOUPE_TOTAL_DIAMETER - 10, boxLeft));
    loupeBoxRef.current.style.transform = `translate3d(${Math.round(boxLeft)}px, ${Math.round(boxTop)}px, 0)`;

    if (pointerCaretRef.current) {
      pointerCaretRef.current.style.display = showBottomCaret ? "block" : "none";
      const caretOffset = Math.max(
        20,
        Math.min(LOUPE_TOTAL_DIAMETER - 20, clientX - boxLeft)
      );
      pointerCaretRef.current.style.left = `${Math.round(caretOffset)}px`;
    }

    // 3. Touch-mode guide stem from finger contact (touchX, touchY) up to target reticle (clientX, clientY)
    if (touchGuideRef.current && touchStemRef.current && touchRingRef.current) {
      if (isTouch) {
        touchGuideRef.current.style.display = "block";
        touchRingRef.current.style.transform = `translate3d(${Math.round(touchX)}px, ${Math.round(touchY)}px, 0)`;
        const stemTop = Math.min(clientY, touchY);
        const stemLen = Math.max(0, Math.abs(touchY - clientY) - 18);
        touchStemRef.current.style.transform = `translate3d(${Math.round(clientX)}px, ${Math.round(stemTop + 9)}px, 0)`;
        touchStemRef.current.style.height = `${Math.round(stemLen)}px`;
      } else {
        touchGuideRef.current.style.display = "none";
      }
    }

    // 4. Update live sampled color ring & crisp dark HEX/RGB readout
    if (loupeRingRef.current) {
      loupeRingRef.current.style.borderColor = hex;
    }
    if (dotRef.current) {
      dotRef.current.style.backgroundColor = hex;
    }
    if (hexTextRef.current) {
      hexTextRef.current.textContent = hex;
    }
    if (coordTextRef.current) {
      coordTextRef.current.textContent = `${centerR},${centerG},${centerB}`;
    }

    if (!isVisibleRef.current) {
      rootRef.current.style.visibility = "visible";
      rootRef.current.style.opacity = "1";
      isVisibleRef.current = true;
    }
  };

  useImperativeHandle(ref, () => ({
    updateAtClient(
      clientX: number,
      clientY: number,
      rawTouchX?: number,
      rawTouchY?: number
    ) {
      pendingPointRef.current = {
        x: clientX,
        y: clientY,
        touchX: rawTouchX,
        touchY: rawTouchY,
      };
      if (rafIdRef.current === null) {
        rafIdRef.current = requestAnimationFrame(renderFrame);
      }
    },
    hide() {
      hideNow();
    },
  }));

  useEffect(() => {
    if (!active) {
      hideNow();
    }
  }, [active]);

  useEffect(() => {
    return () => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, []);

  return (
    <div
      ref={rootRef}
      className="pointer-events-none fixed inset-0 z-[85] transition-opacity duration-75"
      style={{ opacity: 0, visibility: "hidden" }}
    >
      {/* 1. Touch-Only Guide: subtle finger anchor ring + dotted stem pointing UP to the unobstructed target */}
      <div ref={touchGuideRef} style={{ display: "none" }}>
        <div
          ref={touchStemRef}
          className="fixed top-0 left-0 -ml-[1px] w-[2px]"
          style={{
            backgroundImage:
              "repeating-linear-gradient(to bottom, rgba(255,255,255,0.92) 0 4px, rgba(15,23,42,0.7) 4px 7px)",
            filter: "drop-shadow(0 0 2px rgba(0,0,0,0.65))",
          }}
        />
        <div
          ref={touchRingRef}
          className="fixed top-0 left-0 -ml-3 -mt-3 h-6 w-6 rounded-full"
          style={{
            border: "2px dashed rgba(255, 255, 255, 0.9)",
            boxShadow: "0 0 0 1.5px rgba(15, 23, 42, 0.65)",
            backgroundColor: "rgba(15, 23, 42, 0.14)",
          }}
        />
      </div>

      {/* 2. Unobstructed Hollow Crosshair Reticle directly on the exact model sample point */}
      <div
        ref={reticleRef}
        className="fixed top-0 left-0"
        style={{ willChange: "transform" }}
      >
        <svg
          width="26"
          height="26"
          viewBox="0 0 26 26"
          className="-ml-[13px] -mt-[13px] block overflow-visible"
        >
          {/* Dark outer halo for readability on pure white armor */}
          <g stroke="rgba(15,23,42,0.9)" strokeWidth="2.8" strokeLinecap="square" fill="none">
            <line x1="13" y1="1" x2="13" y2="8.5" />
            <line x1="13" y1="17.5" x2="13" y2="25" />
            <line x1="1" y1="13" x2="8.5" y2="13" />
            <line x1="17.5" y1="13" x2="25" y2="13" />
            <rect x="9.5" y="9.5" width="7" height="7" />
          </g>
          {/* Crisp white inner crosshair */}
          <g stroke="#FFFFFF" strokeWidth="1.3" strokeLinecap="square" fill="none">
            <line x1="13" y1="1" x2="13" y2="8.5" />
            <line x1="13" y1="17.5" x2="13" y2="25" />
            <line x1="1" y1="13" x2="8.5" y2="13" />
            <line x1="17.5" y1="13" x2="25" y2="13" />
            <rect x="9.5" y="9.5" width="7" height="7" />
          </g>
        </svg>
      </div>

      {/* 3. Floating Native-Pixel Grid Loupe (offset ABOVE target so model stays 100% visible) */}
      <div
        ref={loupeBoxRef}
        className="fixed top-0 left-0 flex flex-col items-center"
        style={{
          width: LOUPE_TOTAL_DIAMETER,
          willChange: "transform",
        }}
      >
        {/* Outer Live-Color Ring wrapping the crisp 11x11 native pixel canvas */}
        <div
          ref={loupeRingRef}
          className="relative rounded-full overflow-hidden"
          style={{
            width: LOUPE_TOTAL_DIAMETER,
            height: LOUPE_TOTAL_DIAMETER,
            borderWidth: LOUPE_RING_BORDER,
            borderStyle: "solid",
            borderColor: "#000000",
            boxShadow:
              "0 0 0 1.5px rgba(255,255,255,0.95), 0 0 0 3px rgba(15,23,42,0.85), 0 10px 28px rgba(0,0,0,0.45)",
          }}
        >
          <canvas
            ref={loupeCanvasRef}
            width={LOUPE_CANVAS_SIZE}
            height={LOUPE_CANVAS_SIZE}
            className="block rounded-full"
            style={{
              width: LOUPE_CANVAS_SIZE,
              height: LOUPE_CANVAS_SIZE,
              imageRendering: "pixelated",
            }}
          />
        </div>

        {/* High-Contrast Dark Readout Capsule (explicit inline rgba so NEVER invisible on white backgrounds!) */}
        <div
          className="relative -mt-2.5 flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[10.5px] font-extrabold whitespace-nowrap"
          style={{
            backgroundColor: "rgba(15, 23, 42, 0.94)",
            color: "#FFFFFF",
            border: "1.5px solid rgba(255, 255, 255, 0.28)",
            boxShadow: "0 4px 12px rgba(0, 0, 0, 0.42)",
          }}
        >
          <span
            ref={dotRef}
            className="inline-block h-2.5 w-2.5 rounded-xs shrink-0"
            style={{
              backgroundColor: "#000000",
              border: "1px solid rgba(255, 255, 255, 0.8)",
            }}
          />
          <span ref={hexTextRef} style={{ letterSpacing: "0.02em" }}>
            #000000
          </span>
          <span
            ref={coordTextRef}
            className="text-[9px] font-semibold"
            style={{ color: "rgba(203, 213, 225, 0.85)" }}
          >
            0,0,0
          </span>
        </div>

        {/* Small downward pointer triangle aimed toward target reticle */}
        <div
          ref={pointerCaretRef}
          className="absolute -bottom-[6px] -ml-[5px] h-0 w-0"
          style={{
            borderLeft: "5px solid transparent",
            borderRight: "5px solid transparent",
            borderTop: "6px solid rgba(15, 23, 42, 0.94)",
            filter: "drop-shadow(0 1px 1px rgba(255,255,255,0.35))",
          }}
        />
      </div>
    </div>
  );
});

ColorLoupe.displayName = "ColorLoupe";

export default ColorLoupe;

export const sampleCanvasAtClient = (
  canvas: HTMLCanvasElement,
  clientX: number,
  clientY: number
): { r: number; g: number; b: number; nx: number; ny: number } | null => {
  if (!canvas || canvas.width <= 0 || canvas.height <= 0) return null;
  const rect = canvas.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return null;
  if (
    clientX < rect.left ||
    clientY < rect.top ||
    clientX > rect.right ||
    clientY > rect.bottom
  ) {
    return null;
  }
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const x = Math.max(0, Math.min(Math.round((clientX - rect.left) * scaleX), canvas.width - 1));
  const y = Math.max(0, Math.min(Math.round((clientY - rect.top) * scaleY), canvas.height - 1));
  const ctx =
    canvas.getContext("2d", { willReadFrequently: true }) ?? canvas.getContext("2d");
  if (!ctx) return null;
  try {
    const pixel = ctx.getImageData(x, y, 1, 1).data;
    return {
      r: pixel[0] ?? 128,
      g: pixel[1] ?? 128,
      b: pixel[2] ?? 128,
      nx: Math.max(0, Math.min(1, x / canvas.width)),
      ny: Math.max(0, Math.min(1, y / canvas.height)),
    };
  } catch (err) {
    console.error(err);
    return null;
  }
};

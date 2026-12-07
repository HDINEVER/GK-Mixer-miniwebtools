import React, { useEffect, useRef, useState } from "react";
import { CheckIcon } from "@phosphor-icons/react";

interface FormulaAmountPopoverProps {
  value: string;
  onChange: (nextValue: string) => void;
  title?: string;
  compact?: boolean;
  placement?: "bottom" | "top";
}

const PCT_PRESETS = ["5%", "10%", "20%", "30%", "50%", "80%", "100%", "150%", "200%"];
const TAG_PRESETS = ["少量", "1:1", "1:2", "叠喷", "封层", "薄喷"];

const parsePctValue = (raw?: string): number => {
  if (!raw) return 20;
  const match = raw.match(/(\d+(?:\.\d+)?)\s*%/);
  if (match) {
    const n = Math.round(Number(match[1]));
    if (Number.isFinite(n)) return Math.min(200, Math.max(5, n));
  }
  if (raw === "少量") return 10;
  if (raw === "1:1") return 100;
  if (raw === "1:2") return 200;
  if (raw === "封层" || raw === "叠喷") return 50;
  return 20;
};

/**
 * Interactive popover for manually adjusting a composite paint additive's mix ratio
 * (supports 5%–200% slider, quick percentage/technique tags, and custom text entry).
 */
export const FormulaAmountPopover: React.FC<FormulaAmountPopoverProps> = ({
  value,
  onChange,
  title,
  compact = false,
  placement = "bottom",
}) => {
  const [open, setOpen] = useState(false);
  const [draftText, setDraftText] = useState(value || "少量");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDraftText(value || "少量");
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const sliderVal = parsePctValue(value);
  const sliderPct = Math.max(0, Math.min(100, ((sliderVal - 5) / (200 - 5)) * 100));

  const commitCustomText = () => {
    const cleaned = draftText.trim();
    if (cleaned) {
      onChange(cleaned);
    }
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative inline-flex items-center">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        className={`bp-pill rounded bg-white/85 dark:bg-slate-900/80 font-mono font-black border border-black/15 dark:border-white/15 hover:border-accent hover:text-accent transition cursor-pointer ${
          compact ? "px-1.5 py-0.5 text-[10px]" : "px-1.5 py-0.5 text-[10px]"
        }`}
        title={title || "点击手动调节混合比例（支持滑块 5%–200% / 快捷标签 / 自定义输入）"}
      >
        {value || "少量"}
      </button>

      {open && (
        <div
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
          className={`bp-subcard absolute left-0 ${
            placement === "top" ? "bottom-full mb-1.5" : "top-full mt-1.5"
          } z-50 w-64 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 p-2.5 shadow-xl space-y-2.5 text-left`}
        >
          {/* Header + live value */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold text-slate-700 dark:text-slate-200">
              调节混合比例 / 用量
            </span>
            <span className="font-mono text-xs font-black text-accent tabular-nums">
              {value || "少量"}
            </span>
          </div>

          {/* Manual Slider (5% ~ 200%, themed across all 5 UI styles via .bp-slider-track / .bp-slider-thumb-knob) */}
          <div className="space-y-1">
            <div className="relative flex items-center h-7 px-1.5">
              <div className="bp-slider-track relative w-full h-2 rounded-full overflow-hidden bg-slate-200/90 dark:bg-slate-700/80">
                <div
                  className="bp-slider-fill absolute left-0 top-0 bottom-0 rounded-full"
                  style={{
                    width: `${sliderPct}%`,
                    backgroundColor: "var(--accent-color)",
                  }}
                />
              </div>
              <div
                className="absolute top-1/2 pointer-events-none"
                style={{
                  left: `calc(6px + (100% - 12px) * ${sliderPct / 100})`,
                  transform: "translate3d(-50%, -50%, 0)",
                }}
              >
                <div className="bp-slider-thumb-knob w-5 h-3.5 rounded-full bg-white shadow-[0_2px_5px_rgba(0,0,0,0.22),0_1px_2px_rgba(0,0,0,0.1)] border border-black/[0.1] dark:border-white/20" />
              </div>
              <input
                type="range"
                min={5}
                max={200}
                step={5}
                value={sliderVal}
                onChange={(e) => {
                  const pct = `${e.target.value}%`;
                  setDraftText(pct);
                  onChange(pct);
                }}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer touch-none z-10"
                aria-label="混合比例百分比"
              />
            </div>
            <div className="flex justify-between font-mono text-[9.5px] text-slate-400 tabular-nums">
              <span>5%</span>
              <span>50%</span>
              <span>100% (1:1)</span>
              <span>200%</span>
            </div>
          </div>

          {/* Quick percentage buttons */}
          <div className="flex flex-wrap gap-1">
            {PCT_PRESETS.map((pct) => {
              const active = value === pct;
              return (
                <button
                  key={pct}
                  type="button"
                  onClick={() => {
                    setDraftText(pct);
                    onChange(pct);
                  }}
                  className={`rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-bold transition cursor-pointer ${
                    active
                      ? "bp-pill-active border-accent bg-accent text-white"
                      : "bp-pill border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-accent"
                  }`}
                >
                  {pct}
                </button>
              );
            })}
          </div>

          {/* Modeler technique / ratio presets */}
          <div className="flex flex-wrap gap-1 pt-1 border-t border-slate-100 dark:border-slate-800">
            {TAG_PRESETS.map((tag) => {
              const active = value === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => {
                    setDraftText(tag);
                    onChange(tag);
                  }}
                  className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold transition cursor-pointer ${
                    active
                      ? "bp-pill-active border-accent bg-accent text-white"
                      : "bp-pill border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-accent"
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>

          {/* Custom text input (e.g. "2滴", "65%", "湿喷2遍") */}
          <div className="flex items-center gap-1 pt-1 border-t border-slate-100 dark:border-slate-800">
            <input
              type="text"
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  commitCustomText();
                }
              }}
              placeholder="自定义 (如 65% / 3滴 / 湿喷)"
              className="bp-input min-w-0 flex-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-[11px] font-mono text-slate-800 dark:text-slate-100 outline-none focus:border-accent"
            />
            <button
              type="button"
              onClick={commitCustomText}
              className="bp-pill-active inline-flex items-center justify-center rounded-md bg-accent px-2 py-1 text-[11px] font-bold text-white cursor-pointer shrink-0"
              title="应用自定义用量"
            >
              <CheckIcon className="h-3.5 w-3.5" weight="bold" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default FormulaAmountPopover;

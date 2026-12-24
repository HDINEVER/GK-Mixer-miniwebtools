import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Glass } from "glisse";
import {
  CheckCircleIcon,
  InfoIcon,
  WarningIcon,
  XCircleIcon,
  XIcon,
} from "@phosphor-icons/react";
import {
  ToastItem,
  ToastTone,
  dismissToast,
  setToastsPaused,
  subscribeToasts,
} from "../utils/toastBus";
import { UIStyle, THEME_SYNC_EVENT, loadUIStyle } from "../utils/accentTheme";

const MAX_VISIBLE = 3;

function ToneIcon({ tone, ascii }: { tone: ToastTone; ascii?: boolean }) {
  if (ascii) {
    const tag =
      tone === "success"
        ? "[OK]"
        : tone === "warning"
        ? "[!]"
        : tone === "error"
        ? "[ERR]"
        : "[i]";
    const color =
      tone === "success"
        ? "text-emerald-600 dark:text-emerald-400"
        : tone === "warning"
        ? "text-amber-600 dark:text-amber-400"
        : tone === "error"
        ? "text-rose-600 dark:text-rose-400"
        : "text-[var(--accent-color)]";
    return <span className={`font-mono text-[11px] font-bold shrink-0 ${color}`}>{tag}</span>;
  }

  switch (tone) {
    case "success":
      return (
        <CheckCircleIcon
          className="h-4 w-4 text-emerald-500 dark:text-emerald-400 shrink-0"
          weight="fill"
        />
      );
    case "warning":
      return (
        <WarningIcon
          className="h-4 w-4 text-amber-500 dark:text-amber-400 shrink-0"
          weight="fill"
        />
      );
    case "error":
      return (
        <XCircleIcon
          className="h-4 w-4 text-rose-500 dark:text-rose-400 shrink-0"
          weight="fill"
        />
      );
    default:
      return (
        <InfoIcon
          className="h-4 w-4 text-[var(--accent-color)] shrink-0"
          weight="fill"
        />
      );
  }
}

interface ToastRowProps {
  item: ToastItem;
  depth: number; // 0 = front/newest
  expanded: boolean;
  uiStyle: UIStyle;
}

const ToastRow: React.FC<ToastRowProps> = ({ item, depth, expanded, uiStyle }) => {
  const [mounted, setMounted] = useState(false);
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef<{ y: number; time: number } | null>(null);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => setMounted(true));
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const isVisible = mounted && !item.exiting;
  const stackOffsetY = expanded ? -depth * 60 : -depth * 10;
  const stackScale = expanded ? 1 : Math.max(0.88, 1 - depth * 0.045);
  const stackOpacity = expanded ? 1 : Math.max(0.55, 1 - depth * 0.18);

  const transformStyle = !isVisible
    ? `translate3d(0, ${item.exiting ? 14 : 16}px, 0) scale(0.95)`
    : `translate3d(0, ${stackOffsetY + dragY}px, 0) scale(${stackScale})`;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement)?.closest("button")) return;
    dragStartRef.current = { y: e.clientY, time: Date.now() };
    setDragging(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore pointer capture failures
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const rawDy = e.clientY - dragStartRef.current.y;
    // Allow smooth downward drag; damp upward drag past boundary
    const dy = rawDy >= 0 ? rawDy : rawDy * 0.22;
    setDragY(dy);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const elapsed = Math.max(1, Date.now() - dragStartRef.current.time);
    const dy = e.clientY - dragStartRef.current.y;
    const velocity = dy / elapsed;
    dragStartRef.current = null;
    setDragging(false);
    if (dy >= 28 || velocity > 0.11) {
      dismissToast(item.id);
    } else {
      setDragY(0);
    }
  };

  const innerContent = (
    <>
      <ToneIcon tone={item.tone} ascii={uiStyle === "ascii"} />
      <div className="min-w-0 flex-1 leading-snug">
        <div className="text-xs font-semibold break-words">{item.message}</div>
        {item.description && (
          <div className="mt-0.5 text-[11px] opacity-75 break-words">{item.description}</div>
        )}
      </div>
      <button
        type="button"
        onClick={() => dismissToast(item.id)}
        aria-label="关闭提示"
        className="ml-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full opacity-55 hover:opacity-100 hover:bg-black/8 dark:hover:bg-white/12 transition-opacity cursor-pointer"
      >
        <XIcon className="h-3 w-3" weight="bold" />
      </button>
    </>
  );

  const toneBorderAccent =
    item.tone === "error"
      ? "border-rose-500/45"
      : item.tone === "warning"
      ? "border-amber-500/45"
      : "";

  return (
    <div
      role={item.tone === "error" ? "alert" : "status"}
      aria-live={item.tone === "error" ? "assertive" : "polite"}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      style={{
        transform: transformStyle,
        opacity: isVisible ? Math.max(0, stackOpacity - Math.max(0, dragY) / 90) : 0,
        zIndex: 30 - depth,
        transition: dragging
          ? "none"
          : "transform 220ms var(--gk-ease-out, cubic-bezier(0.23, 1, 0.32, 1)), opacity 180ms var(--gk-ease-out, cubic-bezier(0.23, 1, 0.32, 1))",
        touchAction: "none",
      }}
      className="gk-toast-item pointer-events-auto absolute bottom-0 left-0 right-0 mx-auto w-fit max-w-[min(440px,92vw)] flex justify-center select-none"
    >
      {uiStyle === "glisse" ? (
        <Glass
          variant="clear"
          className={`gk-glisse-toast gk-toast-surface max-w-full inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-slate-900 dark:text-white ${toneBorderAccent}`}
        >
          {innerContent}
        </Glass>
      ) : (
        <div
          className={`gk-toast-surface gk-toast-${uiStyle} max-w-full inline-flex items-center gap-2 px-4 py-2.5 ${toneBorderAccent}`}
        >
          {innerContent}
        </div>
      )}
    </div>
  );
};

export const GlobalToastViewport: React.FC = () => {
  const [items, setItems] = useState<ToastItem[]>([]);
  const [expanded, setExpanded] = useState(false);
  const [uiStyle, setUiStyle] = useState<UIStyle>(() => loadUIStyle());

  useEffect(() => {
    return subscribeToasts(setItems);
  }, []);

  useEffect(() => {
    const sync = () => setUiStyle(loadUIStyle());
    window.addEventListener(THEME_SYNC_EVENT, sync);
    return () => window.removeEventListener(THEME_SYNC_EVENT, sync);
  }, []);

  if (typeof document === "undefined" || items.length === 0) {
    return null;
  }

  const visible = items.slice(-MAX_VISIBLE);

  return createPortal(
    <div
      className="gk-toast-viewport pointer-events-none fixed inset-x-0 bottom-24 lg:bottom-6 z-[260] flex justify-center"
      onMouseEnter={() => {
        setExpanded(true);
        setToastsPaused(true);
      }}
      onMouseLeave={() => {
        setExpanded(false);
        setToastsPaused(false);
      }}
    >
      <div className="relative h-12 w-full">
        {visible.map((item, idx) => {
          const depth = visible.length - 1 - idx;
          return (
            <ToastRow
              key={item.id}
              item={item}
              depth={depth}
              expanded={expanded}
              uiStyle={uiStyle}
            />
          );
        })}
      </div>
    </div>,
    document.body
  );
};

export default GlobalToastViewport;

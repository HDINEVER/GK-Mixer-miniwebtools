export type ToastTone = "success" | "info" | "warning" | "error";

export interface ToastOptions {
  tone?: ToastTone;
  duration?: number;
  description?: string;
}

export interface ToastItem {
  id: string;
  message: string;
  description?: string;
  tone: ToastTone;
  duration: number;
  createdAt: number;
  remainingMs: number;
  startedAt: number;
  exiting: boolean;
}

type Listener = (items: ToastItem[]) => void;

const MAX_STACK = 4;
const EXIT_MS = 180;

let toasts: ToastItem[] = [];
let paused = false;
let idCounter = 0;
const listeners = new Set<Listener>();
const timers = new Map<string, number>();

function notify() {
  const snapshot = toasts.slice();
  listeners.forEach((fn) => fn(snapshot));
}

function clearTimer(id: string) {
  const t = timers.get(id);
  if (t !== undefined) {
    window.clearTimeout(t);
    timers.delete(id);
  }
}

function scheduleDismiss(item: ToastItem) {
  if (typeof window === "undefined") return;
  clearTimer(item.id);
  if (paused || item.exiting) return;
  const delay = Math.max(250, item.remainingMs);
  item.startedAt = Date.now();
  const handle = window.setTimeout(() => {
    dismissToast(item.id);
  }, delay);
  timers.set(item.id, handle);
}

export function setToastsPaused(nextPaused: boolean) {
  if (typeof window === "undefined") return;
  if (paused === nextPaused) return;
  paused = nextPaused;
  const now = Date.now();
  if (paused) {
    for (const item of toasts) {
      if (item.exiting) continue;
      clearTimer(item.id);
      const elapsed = now - item.startedAt;
      item.remainingMs = Math.max(400, item.remainingMs - elapsed);
    }
  } else {
    for (const item of toasts) {
      if (!item.exiting) {
        scheduleDismiss(item);
      }
    }
  }
}

if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    setToastsPaused(document.visibilityState === "hidden");
  });
}

export function dismissToast(id: string) {
  clearTimer(id);
  const target = toasts.find((t) => t.id === id);
  if (!target || target.exiting) return;
  target.exiting = true;
  notify();
  if (typeof window !== "undefined") {
    window.setTimeout(() => {
      toasts = toasts.filter((t) => t.id !== id);
      notify();
    }, EXIT_MS);
  } else {
    toasts = toasts.filter((t) => t.id !== id);
    notify();
  }
}

function inferTone(message: string): ToastTone {
  const clean = message.trim();
  if (/失败|错误|无法|严禁|不相溶|不足|未查到/.test(clean)) return "error";
  if (/注意|仅供参考|旧版存档|刷新将丢失|尚未保存|警告/.test(clean)) return "warning";
  if (/已切换|已载入|已恢复|已发送|已应用/.test(clean)) return "info";
  return "success";
}

function defaultDuration(tone: ToastTone): number {
  if (tone === "error") return 4200;
  if (tone === "warning") return 3800;
  return 2800;
}

function pushToast(message: string, options?: ToastOptions): string {
  const cleanMsg = message.replace(/^[✓✔⚠!]\s*/, "").trim();
  if (!cleanMsg) return "";

  const tone = options?.tone ?? inferTone(cleanMsg);
  const duration = options?.duration ?? defaultDuration(tone);
  const now = Date.now();

  // Deduplicate rapid identical active toast cleanly (refresh timer instead of cloning)
  const existing = toasts.find(
    (t) => !t.exiting && t.message === cleanMsg && now - t.createdAt < 2500
  );
  if (existing) {
    existing.tone = tone;
    existing.description = options?.description ?? existing.description;
    existing.duration = duration;
    existing.remainingMs = duration;
    existing.createdAt = now;
    scheduleDismiss(existing);
    notify();
    return existing.id;
  }

  const id = `gk-toast-${++idCounter}-${now}`;
  const item: ToastItem = {
    id,
    message: cleanMsg,
    description: options?.description,
    tone,
    duration,
    createdAt: now,
    remainingMs: duration,
    startedAt: now,
    exiting: false,
  };

  toasts = [...toasts.slice(-(MAX_STACK - 1)), item];
  scheduleDismiss(item);
  notify();
  return id;
}

export function subscribeToasts(listener: Listener): () => void {
  listeners.add(listener);
  listener(toasts.slice());
  return () => {
    listeners.delete(listener);
  };
}

interface ToastCallable {
  (message: string, options?: ToastOptions): string;
  success: (message: string, options?: Omit<ToastOptions, "tone">) => string;
  info: (message: string, options?: Omit<ToastOptions, "tone">) => string;
  warning: (message: string, options?: Omit<ToastOptions, "tone">) => string;
  error: (message: string, options?: Omit<ToastOptions, "tone">) => string;
  dismiss: (id: string) => void;
}

export const toast: ToastCallable = Object.assign(
  (message: string, options?: ToastOptions) => pushToast(message, options),
  {
    success: (message: string, options?: Omit<ToastOptions, "tone">) =>
      pushToast(message, { ...options, tone: "success" }),
    info: (message: string, options?: Omit<ToastOptions, "tone">) =>
      pushToast(message, { ...options, tone: "info" }),
    warning: (message: string, options?: Omit<ToastOptions, "tone">) =>
      pushToast(message, { ...options, tone: "warning" }),
    error: (message: string, options?: Omit<ToastOptions, "tone">) =>
      pushToast(message, { ...options, tone: "error" }),
    dismiss: dismissToast,
  }
);

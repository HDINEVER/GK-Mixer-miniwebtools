import React from "react";
import { OverlayScrollbarsComponent } from "overlayscrollbars-react";

interface OverlayScrollAreaProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  allowX?: boolean;
}

const DEFAULT_OPTIONS = {
  overflow: {
    x: "hidden" as const,
    y: "scroll" as const,
  },
  scrollbars: {
    theme: "os-theme-gk",
    visibility: "auto" as const,
    autoHide: "scroll" as const,
    autoHideDelay: 700,
    autoHideSuspend: false,
    dragScroll: true,
    clickScroll: true,
  },
};

const BOTH_AXIS_OPTIONS = {
  ...DEFAULT_OPTIONS,
  overflow: {
    x: "scroll" as const,
    y: "scroll" as const,
  },
};

/**
 * Zero-layout-shift floating overlay scroll container powered by OverlayScrollbars.
 * Keeps 100% native wheel/touch physics while floating the scrollbar thumb above content
 * (0px width consumed, zero horizontal jitter on content height changes).
 */
export const OverlayScrollArea: React.FC<OverlayScrollAreaProps> = ({
  children,
  className = "",
  style,
  allowX = false,
}) => {
  return (
    <OverlayScrollbarsComponent
      element="div"
      defer
      options={allowX ? BOTH_AXIS_OPTIONS : DEFAULT_OPTIONS}
      className={className}
      style={style}
    >
      {children}
    </OverlayScrollbarsComponent>
  );
};

export default OverlayScrollArea;

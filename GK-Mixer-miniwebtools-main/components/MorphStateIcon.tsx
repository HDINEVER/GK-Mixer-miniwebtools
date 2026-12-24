import React from "react";

interface MorphStateIconProps {
  active: boolean;
  idle: React.ReactNode;
  done: React.ReactNode;
  className?: string;
}

/**
 * In-place icon crossfade with subtle blur + scale morph (160ms ease-out).
 * Occupies a fixed grid cell so switching Copy -> Check never shifts button layout.
 */
export const MorphStateIcon: React.FC<MorphStateIconProps> = ({
  active,
  idle,
  done,
  className = "",
}) => {
  return (
    <span className={`gk-morph-icon-stack inline-grid place-items-center shrink-0 ${className}`}>
      <span
        aria-hidden={active}
        className={`gk-morph-icon-layer col-start-1 row-start-1 inline-flex items-center justify-center ${
          active ? "gk-morph-icon-out" : "gk-morph-icon-in"
        }`}
      >
        {idle}
      </span>
      <span
        aria-hidden={!active}
        className={`gk-morph-icon-layer col-start-1 row-start-1 inline-flex items-center justify-center ${
          active ? "gk-morph-icon-in" : "gk-morph-icon-out"
        }`}
      >
        {done}
      </span>
    </span>
  );
};

export default MorphStateIcon;

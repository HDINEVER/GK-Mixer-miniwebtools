import React, { useEffect, useState } from 'react';
import { Glass } from 'glisse';
import { loadUIStyle, THEME_SYNC_EVENT, UIStyle } from '../utils/accentTheme';

export const useIsGlisseStyle = (): boolean => {
  const [uiStyle, setUiStyle] = useState<UIStyle>(() => loadUIStyle());

  useEffect(() => {
    const sync = () => setUiStyle(loadUIStyle());
    window.addEventListener(THEME_SYNC_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(THEME_SYNC_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return uiStyle === 'glisse';
};

interface GlisseClearWrapperProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  interactive?: boolean;
  tint?: string;
  variant?: 'clear' | 'regular';
  fallbackClassName?: string;
  fallbackStyle?: React.CSSProperties;
}

/**
 * Renders a real 0kzh/glisse <Glass> surface when `uiStyle === 'glisse'`,
 * and falls back to a standard <div> for all other 5 UI styles with zero overhead.
 */
export const GlisseClearWrapper: React.FC<GlisseClearWrapperProps> = ({
  children,
  className = '',
  style,
  interactive = false,
  tint,
  variant = 'clear',
  fallbackClassName,
  fallbackStyle,
}) => {
  const isGlisse = useIsGlisseStyle();

  if (!isGlisse) {
    return (
      <div className={fallbackClassName ?? className} style={fallbackStyle ?? style}>
        {children}
      </div>
    );
  }

  return (
    <Glass
      variant={variant}
      interactive={interactive}
      tint={tint}
      className={className}
      style={style}
    >
      {children}
    </Glass>
  );
};

export default GlisseClearWrapper;

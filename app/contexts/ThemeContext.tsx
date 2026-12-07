'use client';

import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

type Theme = 'dark' | 'light';

interface ThemeContextType {
  theme: Theme;
  toggleTheme: (x?: number, y?: number) => void;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: 'dark',
  toggleTheme: () => {},
});

const SURFACE_CSS_VARS = [
  '--color-surface',
  '--color-surface-container',
  '--color-surface-high',
  '--color-surface-highest',
] as const;

function applyThemeToDom(targetTheme: Theme) {
  if (typeof window === 'undefined') return;
  const root = document.documentElement;

  if (targetTheme === 'light') {
    root.classList.add('light-theme');
    root.style.colorScheme = 'light';
    // Clear dark inline surface overrides synchronously so .light-theme takes effect immediately
    SURFACE_CSS_VARS.forEach((cssVar) => root.style.removeProperty(cssVar));
  } else {
    root.classList.remove('light-theme');
    root.style.colorScheme = 'dark';
    try {
      const saved = localStorage.getItem('elite_coach_brand_settings');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.colorSurface) root.style.setProperty('--color-surface', parsed.colorSurface);
        if (parsed.colorSurfaceContainer) root.style.setProperty('--color-surface-container', parsed.colorSurfaceContainer);
        if (parsed.colorSurfaceHigh) root.style.setProperty('--color-surface-high', parsed.colorSurfaceHigh);
        if (parsed.colorSurfaceHighest) root.style.setProperty('--color-surface-highest', parsed.colorSurfaceHighest);
      }
    } catch {
      // Ignore malformed localStorage payload
    }
  }
}

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const [theme, setTheme] = useState<Theme>('dark');
  const themeRef = useRef<Theme>('dark');

  useEffect(() => {
    const savedTheme: Theme = localStorage.getItem('app_theme') === 'light' ? 'light' : 'dark';
    themeRef.current = savedTheme;
    applyThemeToDom(savedTheme);
    setTheme(savedTheme);
  }, []);

  const toggleTheme = async (x?: number, y?: number) => {
    const nextTheme: Theme = themeRef.current === 'dark' ? 'light' : 'dark';
    themeRef.current = nextTheme;
    localStorage.setItem('app_theme', nextTheme);

    const originX = typeof x === 'number' ? x : window.innerWidth / 2;
    const originY = typeof y === 'number' ? y : 32;

    const commitTheme = () => {
      applyThemeToDom(nextTheme);
      flushSync(() => {
        setTheme(nextTheme);
      });
    };

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!document.startViewTransition || prefersReducedMotion) {
      commitTheme();
      return;
    }

    try {
      const transition = document.startViewTransition(() => {
        commitTheme();
      });

      await transition.ready;

      const radius = Math.hypot(
        Math.max(originX, window.innerWidth - originX),
        Math.max(originY, window.innerHeight - originY)
      );

      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${originX}px ${originY}px)`,
            `circle(${radius}px at ${originX}px ${originY}px)`,
          ],
        },
        {
          duration: 380,
          easing: 'ease-in-out',
          pseudoElement: '::view-transition-new(root)',
        }
      );
    } catch {
      // Ensure theme is always committed even if View Transition is aborted
      applyThemeToDom(nextTheme);
      setTheme(nextTheme);
    }
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);

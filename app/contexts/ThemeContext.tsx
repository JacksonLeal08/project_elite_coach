'use client';

import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

type Theme = 'dark' | 'light';

interface ThemeContextType {
  theme: Theme;
  toggleTheme: (x?: number, y?: number) => void;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: 'light',
  toggleTheme: () => {},
});

const LEGACY_INLINE_VARS = [
  '--color-primary',
  '--color-primary-dim',
  '--color-surface',
  '--color-surface-container',
  '--color-surface-high',
  '--color-surface-highest',
] as const;

function applyThemeToDom(targetTheme: Theme) {
  if (typeof window === 'undefined') return;
  const root = document.documentElement;

  // Never keep direct inline --color-* overrides; theme tokens live in CSS (:root vs html.light-theme)
  LEGACY_INLINE_VARS.forEach((cssVar) => root.style.removeProperty(cssVar));

  if (targetTheme === 'light') {
    root.classList.add('light-theme');
    root.style.colorScheme = 'light';
  } else {
    root.classList.remove('light-theme');
    root.style.colorScheme = 'dark';
  }
}

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  // Light theme is the default initial theme of the application
  const [theme, setTheme] = useState<Theme>('light');
  const themeRef = useRef<Theme>('light');

  useEffect(() => {
    const savedTheme: Theme = localStorage.getItem('app_theme') === 'dark' ? 'dark' : 'light';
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

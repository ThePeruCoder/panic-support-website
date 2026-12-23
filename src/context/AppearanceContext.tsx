import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';

export type Theme =
  | 'day'
  | 'night'
  | 'read'
  | 'ocean'
  | 'sage'
  | 'lavender'
  | 'rose'
  | 'midnight';
export type FontSize = 'normal' | 'large' | 'larger';

/** Every selectable theme, in picker order. */
export const THEMES: readonly Theme[] = [
  'day',
  'ocean',
  'sage',
  'lavender',
  'rose',
  'read',
  'night',
  'midnight',
];

/** Browser chrome colour per theme (matches --color-night-950 in index.css). */
export const THEME_META_COLOR: Record<Theme, string> = {
  day: '#f7f8f4',
  night: '#101713',
  read: '#f4efe2',
  ocean: '#eef5f5',
  sage: '#f2f6ee',
  lavender: '#f4f1f9',
  rose: '#faf2f1',
  midnight: '#0c1424',
};

interface Appearance {
  theme: Theme;
  fontSize: FontSize;
  setTheme: (theme: Theme) => void;
  setFontSize: (fontSize: FontSize) => void;
}

const STORAGE_KEY = 'psw_appearance';
const AppearanceContext = createContext<Appearance | null>(null);

function isTheme(value: string | undefined): value is Theme {
  return value !== undefined && (THEMES as readonly string[]).includes(value);
}

function readAppearance(): Pick<Appearance, 'theme' | 'fontSize'> {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const value = JSON.parse(saved) as { theme?: string; fontSize?: string };
      return {
        theme: isTheme(value.theme) ? value.theme : 'day',
        fontSize:
          value.fontSize === 'large' || value.fontSize === 'larger'
            ? value.fontSize
            : 'normal',
      };
    }
  } catch {
    // Invalid or unavailable local preferences fall back to the accessible defaults.
  }
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  return { theme: prefersDark ? 'night' : 'day', fontSize: 'normal' };
}

export function AppearanceProvider({ children }: { children: ReactNode }) {
  const [appearance, setAppearance] = useState(readAppearance);

  useEffect(() => {
    document.documentElement.dataset.theme = appearance.theme;
    document.documentElement.dataset.fontSize = appearance.fontSize;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appearance));
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', THEME_META_COLOR[appearance.theme]);
  }, [appearance]);

  const value: Appearance = {
    ...appearance,
    setTheme: (theme) => setAppearance((current) => ({ ...current, theme })),
    setFontSize: (fontSize) =>
      setAppearance((current) => ({ ...current, fontSize })),
  };

  return (
    <AppearanceContext.Provider value={value}>
      {children}
    </AppearanceContext.Provider>
  );
}

export function useAppearance(): Appearance {
  const value = useContext(AppearanceContext);
  if (!value) {
    throw new Error('useAppearance must be used inside <AppearanceProvider>');
  }
  return value;
}

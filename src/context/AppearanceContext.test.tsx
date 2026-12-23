import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  AppearanceProvider,
  THEMES,
  useAppearance,
} from './AppearanceContext';

function ThemeProbe() {
  const { theme, setTheme } = useAppearance();
  return (
    <div>
      <span data-testid="theme">{theme}</span>
      {THEMES.map((option) => (
        <button key={option} type="button" onClick={() => setTheme(option)}>
          {option}
        </button>
      ))}
    </div>
  );
}

describe('AppearanceContext themes', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });

  it('offers day/night/read plus the five new calm themes', () => {
    expect(THEMES).toEqual([
      'day',
      'ocean',
      'sage',
      'lavender',
      'rose',
      'read',
      'night',
      'midnight',
    ]);
  });

  it('persists a new theme choice and applies it to the document', () => {
    render(
      <AppearanceProvider>
        <ThemeProbe />
      </AppearanceProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'ocean' }));
    expect(screen.getByTestId('theme')).toHaveTextContent('ocean');
    expect(document.documentElement.dataset.theme).toBe('ocean');
    expect(JSON.parse(localStorage.getItem('psw_appearance') ?? '{}')).toMatchObject({
      theme: 'ocean',
    });
  });

  it('restores a saved new theme on load', () => {
    localStorage.setItem(
      'psw_appearance',
      JSON.stringify({ theme: 'midnight', fontSize: 'large' }),
    );
    render(
      <AppearanceProvider>
        <ThemeProbe />
      </AppearanceProvider>,
    );
    expect(screen.getByTestId('theme')).toHaveTextContent('midnight');
    expect(document.documentElement.dataset.theme).toBe('midnight');
  });

  it('falls back to day for an unknown saved theme', () => {
    localStorage.setItem(
      'psw_appearance',
      JSON.stringify({ theme: 'neon', fontSize: 'normal' }),
    );
    render(
      <AppearanceProvider>
        <ThemeProbe />
      </AppearanceProvider>,
    );
    expect(screen.getByTestId('theme')).toHaveTextContent('day');
  });
});

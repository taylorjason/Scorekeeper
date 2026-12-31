import { storage } from './storage';

export type Theme = 'dark' | 'light';

export function getTheme(): Theme {
  return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
}

/** Switch and remember the theme. Keeps every control that shows it in step. */
export function setTheme(theme: Theme): void {
  document.documentElement.setAttribute('data-theme', theme);
  storage.setItem('scorekeeper_theme', theme);
  const settingsSwitch = document.getElementById('dark-mode-switch') as HTMLInputElement | null;
  if (settingsSwitch) {
    settingsSwitch.checked = theme === 'dark';
    settingsSwitch.setAttribute('aria-checked', String(theme === 'dark'));
  }
}

export function loadTheme(): void {
  document.documentElement.setAttribute('data-theme', storage.getItem('scorekeeper_theme') === 'light' ? 'light' : 'dark');
}

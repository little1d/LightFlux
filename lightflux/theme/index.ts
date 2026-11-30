import { isTauri } from '@tauri-apps/api/core';
import { Platform } from 'react-native';
import { useSyncExternalStore } from 'react';

import { colorTokens, shadowTokens, themeCss } from './tokens';
import type { ColorToken, ShadowToken } from './tokens';

type CamelCase<S extends string> = S extends `${infer Head}-${infer Tail}`
  ? `${Head}${Capitalize<CamelCase<Tail>>}`
  : S;

const camel = (name: string) =>
  name.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());

/** `color.textPrimary` → `'var(--lf-text-primary)'`. */
export const color = Object.fromEntries(
  Object.keys(colorTokens).map((name) => [camel(name), `var(--lf-${name})`]),
) as { readonly [K in ColorToken as CamelCase<K>]: string };

/**
 * Full `boxShadow` values; the color is part of the token. Typed as `object`
 * because React Native's style types predate `boxShadow`; React Native Web
 * forwards it unchanged.
 */
export const shadow = Object.fromEntries(
  Object.keys(shadowTokens).map((name) => [
    name,
    { boxShadow: `var(--lf-shadow-${name})` },
  ]),
) as { readonly [K in ShadowToken]: object };

/**
 * Frosted materials. Blur only works on what is behind the element inside the
 * window, so these sit on the gradient canvas rather than on a flat color.
 * The cast is needed because React Native's style types predate these CSS
 * properties; React Native Web forwards them unchanged.
 */
const blur = (px: number) =>
  ({
    backdropFilter: `blur(${px}px) saturate(170%)`,
    WebkitBackdropFilter: `blur(${px}px) saturate(170%)`,
  }) as object;

export const glass = {
  // Window chrome: translucent with a strong blur, like a macOS sidebar.
  sidebar: { backgroundColor: color.bgSidebar, ...blur(28) },
  // A pane that sits beside the content, such as task details.
  pane: {
    backgroundColor: color.surfaceRaised,
    borderLeftColor: color.borderSubtle,
    borderLeftWidth: 1,
    ...blur(24),
  },
  // Resting cards. Translucent only: blurring every card costs frames and
  // adds nothing over a calm gradient.
  card: {
    backgroundColor: color.surfaceCard,
    borderColor: color.borderGlass,
    borderWidth: 1,
    ...shadow.card,
  },
  // Menus, popovers and dialogs float over content, so they blur it.
  float: {
    backgroundColor: color.surfaceRaised,
    borderColor: color.borderGlass,
    borderWidth: 1,
    ...shadow.float,
    ...blur(30),
  },
} as const;

// Appearance is a device preference, like Dock settings, so it lives in
// localStorage rather than in task data and backups.
export type Appearance = 'system' | 'light' | 'dark';
const APPEARANCE_KEY = 'lightflux.appearance';
const listeners = new Set<() => void>();
const isWeb = Platform.OS === 'web' && typeof document !== 'undefined';

const readAppearance = (): Appearance => {
  if (!isWeb) return 'system';
  try {
    const stored = window.localStorage.getItem(APPEARANCE_KEY);
    return stored === 'light' || stored === 'dark' ? stored : 'system';
  } catch {
    return 'system';
  }
};

/**
 * True in the macOS desktop app, whose window is transparent with the native
 * sidebar material behind the web view (see `src-tauri/tauri.macos.conf.json`).
 */
export const nativeGlass =
  isWeb && isTauri() && /Macintosh|Mac OS X/.test(navigator.userAgent);

/** Height kept clear for the traffic lights over the hidden title bar. */
export const TITLEBAR_INSET = nativeGlass ? 28 : 0;

const applyAppearance = (value: Appearance) => {
  if (!isWeb) return;
  if (value === 'system') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = value;
  if (nativeGlass) {
    // AppKit draws the glass from the window's own appearance, so keep it in
    // step with the in-app choice; null hands it back to the system.
    void import('@tauri-apps/api/window')
      .then(({ getCurrentWindow }) =>
        getCurrentWindow().setTheme(value === 'system' ? null : value),
      )
      .catch(() => undefined);
  }
};

let appearance: Appearance = readAppearance();

export const setAppearance = (value: Appearance) => {
  appearance = value;
  if (isWeb) {
    try {
      if (value === 'system') window.localStorage.removeItem(APPEARANCE_KEY);
      else window.localStorage.setItem(APPEARANCE_KEY, value);
    } catch {
      // Private storage failures only cost persistence of this preference.
    }
  }
  applyAppearance(value);
  listeners.forEach((listener) => listener());
};

const darkQuery = isWeb
  ? window.matchMedia?.('(prefers-color-scheme: dark)')
  : undefined;
darkQuery?.addEventListener?.('change', () =>
  listeners.forEach((listener) => listener()),
);

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useAppearance = (): Appearance =>
  useSyncExternalStore(
    subscribe,
    () => appearance,
    () => 'system',
  );

/** The scheme actually on screen, for the few places that need it in JS. */
export const useColorScheme = (): 'light' | 'dark' =>
  useSyncExternalStore(
    subscribe,
    () =>
      appearance === 'system'
        ? darkQuery?.matches
          ? 'dark'
          : 'light'
        : appearance,
    () => 'light',
  );

/** Injects the token variables once, before first paint. */
export const installTheme = () => {
  if (!isWeb || document.querySelector('style[data-lightflux-theme]')) return;
  const style = document.createElement('style');
  style.setAttribute('data-lightflux-theme', '');
  style.textContent = themeCss();
  document.head.prepend(style);
  if (nativeGlass) document.documentElement.dataset.vibrancy = '';
  applyAppearance(appearance);
};

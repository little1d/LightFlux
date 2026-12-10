/**
 * The shortcut reference shown in Settings → Shortcuts.
 *
 * This list is the single place the app documents its keys: adding a handler
 * means adding an entry here, so the page cannot drift from what the app does.
 * `Mod` renders as ⌘ on macOS and Ctrl elsewhere.
 */

export type ShortcutGroupId = 'navigation' | 'actions' | 'lists' | 'chat';

export type ShortcutId =
  | 'new-task'
  | 'search'
  | 'settings'
  | 'view-today'
  | 'view-projects'
  | 'view-calendar'
  | 'view-milestones'
  | 'view-chat'
  | 'view-statistics'
  | 'close-overlay'
  | 'move-task-up'
  | 'move-task-down'
  | 'new-subtask'
  | 'resize-sidebar'
  | 'chat-send'
  | 'chat-newline'
  | 'chat-menu';

export interface ShortcutDefinition {
  group: ShortcutGroupId;
  id: ShortcutId;
  /** Modifier keys first, then the key itself. */
  keys: string[];
}

export const SHORTCUT_GROUPS: ShortcutGroupId[] = [
  'navigation',
  'actions',
  'lists',
  'chat',
];

export const SHORTCUTS: ShortcutDefinition[] = [
  { id: 'new-task', group: 'actions', keys: ['Mod', 'N'] },
  { id: 'search', group: 'actions', keys: ['Mod', 'F'] },
  { id: 'settings', group: 'actions', keys: ['Mod', ','] },
  { id: 'close-overlay', group: 'actions', keys: ['Esc'] },
  { id: 'view-today', group: 'navigation', keys: ['Mod', '1'] },
  { id: 'view-projects', group: 'navigation', keys: ['Mod', '2'] },
  { id: 'view-calendar', group: 'navigation', keys: ['Mod', '3'] },
  { id: 'view-milestones', group: 'navigation', keys: ['Mod', '4'] },
  { id: 'view-chat', group: 'navigation', keys: ['Mod', '5'] },
  { id: 'view-statistics', group: 'navigation', keys: ['Mod', '6'] },
  { id: 'move-task-up', group: 'lists', keys: ['↑'] },
  { id: 'move-task-down', group: 'lists', keys: ['↓'] },
  { id: 'new-subtask', group: 'lists', keys: ['Enter'] },
  { id: 'resize-sidebar', group: 'lists', keys: ['←', '→'] },
  { id: 'chat-send', group: 'chat', keys: ['Enter'] },
  { id: 'chat-newline', group: 'chat', keys: ['Shift', 'Enter'] },
  { id: 'chat-menu', group: 'chat', keys: ['Shift', 'F10'] },
];

/** macOS shows ⌘; every other platform (including the web preview) shows Ctrl. */
export const isMacPlatform = (userAgent: string): boolean =>
  /Macintosh|Mac OS X/i.test(userAgent);

/** Renders `Mod` for the current platform, leaving every other key as written. */
export const formatShortcutKeys = (
  keys: string[],
  isMac: boolean,
): string[] => keys.map((key) => (key === 'Mod' ? (isMac ? '⌘' : 'Ctrl') : key));

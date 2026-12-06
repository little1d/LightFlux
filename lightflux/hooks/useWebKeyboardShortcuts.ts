import { useEffect } from 'react';
import { Platform } from 'react-native';

import type { AppView } from '../components/appShellContext';

interface WebKeyboardShortcuts {
  onComposeTask: () => void;
  onOpenSearch: () => void;
  onOpenSettings: () => void;
  /** Escape: close search, then any open task menu or editor. */
  onReset: () => void;
  onSwitchView: (view: AppView) => void;
}

// Cmd/Ctrl + a digit jumps to a primary view, in the order people scan them.
const VIEW_KEYS: Record<string, AppView> = {
  '1': 'today',
  '2': 'projects',
  '3': 'calendar',
  '4': 'milestones',
  '5': 'chat',
  '6': 'statistics',
};

/**
 * Global keyboard shortcuts on web: Cmd/Ctrl+N composes a task, Cmd/Ctrl+, opens
 * settings, Cmd/Ctrl+F opens search, Cmd/Ctrl+1–6 switch views, and Escape
 * unwinds the topmost overlay.
 */
const useWebKeyboardShortcuts = ({
  onComposeTask,
  onOpenSearch,
  onOpenSettings,
  onReset,
  onSwitchView,
}: WebKeyboardShortcuts) => {
  useEffect(() => {
    if (Platform.OS !== 'web') {
      return undefined;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      const command = event.metaKey || event.ctrlKey;
      if (command && event.key.toLowerCase() === 'n') {
        event.preventDefault();
        onComposeTask();
        return;
      }
      if (command && event.key === ',') {
        event.preventDefault();
        onOpenSettings();
        return;
      }
      if (command && event.key.toLowerCase() === 'f') {
        event.preventDefault();
        onOpenSearch();
        return;
      }
      const view = command ? VIEW_KEYS[event.key] : undefined;
      if (view) {
        event.preventDefault();
        onSwitchView(view);
        return;
      }

      if (event.key === 'Escape') {
        onReset();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onComposeTask, onOpenSearch, onOpenSettings, onReset, onSwitchView]);
};

export default useWebKeyboardShortcuts;

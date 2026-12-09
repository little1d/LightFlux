import type { StoreApi } from 'zustand';

import type { TodoStore } from '../todoStore';
import {
  Language,
  NavigationItemId,
  OptionalNavigationItemId,
  TrashRetentionDays,
  isAvatarImage,
} from '../../types/todo';
import { reorderList } from '../todoDomain';

/** Language, navigation order, trash retention and avatar preferences. */


export type PreferenceActions = Pick<
  TodoStore,
  'setLanguage' | 'reorderNavigationItem' | 'setNavigationItemVisible' | 'setTrashRetentionDays' | 'shuffleAvatar' | 'setAvatarImage'
>;

export const createPreferenceActions = (
  set: StoreApi<TodoStore>['setState'],
): PreferenceActions => ({
  setLanguage: (value) =>
    set((state) => ({
      language:
        typeof value === 'function' ? value(state.language) : value,
    })),

  reorderNavigationItem: (id, targetIndex) =>
    set((state) => {
      const navigationOrder = reorderList(
        state.navigationOrder,
        id,
        targetIndex,
      );
      if (navigationOrder === state.navigationOrder) {
        return state;
      }
      return { navigationOrder };
    }),

  setNavigationItemVisible: (id, visible) =>
    set((state) => {
      const isHidden = state.hiddenNavigationItems.includes(id);
      if (visible === !isHidden) {
        return state;
      }

      return {
        hiddenNavigationItems: visible
          ? state.hiddenNavigationItems.filter((item) => item !== id)
          : [...state.hiddenNavigationItems, id],
      };
    }),

  setTrashRetentionDays: (days) => set({ trashRetentionDays: days }),

  shuffleAvatar: () =>
    set((state) => ({
      profile: { ...state.profile, avatarSeed: Math.random().toString(36).slice(2, 12) },
    })),

  setAvatarImage: (image) => {
    if (image !== null && !isAvatarImage(image)) return;
    set((state) => ({ profile: { ...state.profile, avatarImage: image } }));
  },
});

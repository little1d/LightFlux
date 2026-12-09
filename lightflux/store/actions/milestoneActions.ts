import type { StoreApi } from 'zustand';

import type { TodoStore } from '../todoStore';
import {
  Milestone,
  MilestoneUpdate,
  NewMilestone,
} from '../../types/todo';
import {
  isValidMilestoneDateRule,
  isValidMilestoneStartYear,
  normalizeReminderOffsets,
} from '../../utils/milestoneDate';
import { MILESTONE_TYPE_THEME, milestoneState } from '../milestoneDomain';
import { todoState } from '../todoDomain';
import { makeId } from '../todoStorePersistence';

/** Milestone mutations, including archive and trash transitions. */


export type MilestoneActions = Pick<
  TodoStore,
  'addMilestone' | 'updateMilestone' | 'archiveMilestone' | 'unarchiveMilestone' | 'trashMilestone' | 'restoreMilestone' | 'deleteMilestonePermanently'
>;

export const createMilestoneActions = (
  set: StoreApi<TodoStore>['setState'],
): MilestoneActions => ({
  addMilestone: (milestone) => {
    const title = milestone.title.trim();
    const startYear = milestone.startYear ?? null;
    if (
      !title ||
      !isValidMilestoneDateRule(milestone.dateRule) ||
      !isValidMilestoneStartYear(startYear)
    ) {
      return null;
    }
    const id = makeId();
    const timestamp = Date.now();
    const theme = MILESTONE_TYPE_THEME[milestone.type];
    const nextMilestone: Milestone = {
      id,
      title,
      type: milestone.type,
      dateRule: milestone.dateRule,
      startYear,
      reminderOffsets: normalizeReminderOffsets(
        milestone.reminderOffsets ?? [],
      ),
      notes: milestone.notes?.trim() ?? '',
      icon: milestone.icon ?? theme.icon,
      color: milestone.color ?? theme.color,
      pinned: milestone.pinned ?? false,
      archivedAt: null,
      trashedAt: null,
      createdAt: timestamp,
      updatedAt: timestamp,
      revision: 1,
    };
    set((state) =>
      milestoneState([...state.allMilestones, nextMilestone]),
    );
    return id;
  },

  updateMilestone: (id, changes) =>
    set((state) =>
      milestoneState(
        state.allMilestones.map((milestone) => {
          if (milestone.id !== id || milestone.trashedAt !== null) {
            return milestone;
          }
          if (
            changes.dateRule &&
            !isValidMilestoneDateRule(changes.dateRule)
          ) {
            return milestone;
          }
          if (
            changes.startYear !== undefined &&
            !isValidMilestoneStartYear(changes.startYear)
          ) {
            return milestone;
          }
          const title =
            changes.title === undefined
              ? milestone.title
              : changes.title.trim();
          if (!title) {
            return milestone;
          }
          return {
            ...milestone,
            ...changes,
            title,
            notes:
              changes.notes === undefined
                ? milestone.notes
                : changes.notes.trim(),
            reminderOffsets:
              changes.reminderOffsets === undefined
                ? milestone.reminderOffsets
                : normalizeReminderOffsets(changes.reminderOffsets),
            updatedAt: Date.now(),
            revision: milestone.revision + 1,
          };
        }),
      ),
    ),

  archiveMilestone: (id) =>
    set((state) =>
      milestoneState(
        state.allMilestones.map((milestone) =>
          milestone.id === id && milestone.trashedAt === null
            ? {
                ...milestone,
                archivedAt: Date.now(),
                updatedAt: Date.now(),
                revision: milestone.revision + 1,
              }
            : milestone,
        ),
      ),
    ),

  unarchiveMilestone: (id) =>
    set((state) =>
      milestoneState(
        state.allMilestones.map((milestone) =>
          milestone.id === id && milestone.trashedAt === null
            ? {
                ...milestone,
                archivedAt: null,
                updatedAt: Date.now(),
                revision: milestone.revision + 1,
              }
            : milestone,
        ),
      ),
    ),

  trashMilestone: (id) =>
    set((state) =>
      milestoneState(
        state.allMilestones.map((milestone) =>
          milestone.id === id && milestone.trashedAt === null
            ? {
                ...milestone,
                trashedAt: Date.now(),
                updatedAt: Date.now(),
                revision: milestone.revision + 1,
              }
            : milestone,
        ),
      ),
    ),

  restoreMilestone: (id) =>
    set((state) =>
      milestoneState(
        state.allMilestones.map((milestone) =>
          milestone.id === id && milestone.trashedAt !== null
            ? {
                ...milestone,
                trashedAt: null,
                updatedAt: Date.now(),
                revision: milestone.revision + 1,
              }
            : milestone,
        ),
      ),
    ),

  deleteMilestonePermanently: (id) =>
    set((state) => ({
      ...milestoneState(
        state.allMilestones.filter(
          (milestone) =>
            milestone.id !== id || milestone.trashedAt === null,
        ),
      ),
      ...todoState(
        state.allTodos.map((todo) =>
          todo.milestoneId === id
            ? { ...todo, milestoneId: null, updatedAt: Date.now() }
            : todo,
        ),
      ),
    })),
});

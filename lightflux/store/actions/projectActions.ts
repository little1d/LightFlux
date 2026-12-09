import type { StoreApi } from 'zustand';

import type { TodoStore } from '../todoStore';
import { INBOX_PROJECT_ID, Project, ProjectPlacement } from '../../types/todo';
import { nextProjectColor } from '../../theme/palette';
import { reorderList, todoState } from '../todoDomain';
import { makeId } from '../todoStorePersistence';

/** Project mutations; deleting a Project moves its tasks to Inbox. */


export type ProjectActions = Pick<
  TodoStore,
  'addProject' | 'renameProject' | 'deleteProject' | 'reorderProject'
>;

export const createProjectActions = (
  set: StoreApi<TodoStore>['setState'],
): ProjectActions => ({
  addProject: (name, placement) => {
    const id = makeId();
    set((state) => {
      const newProject: Project = {
        id,
        name: name.trim(),
        color: nextProjectColor(state.projects.length),
        createdAt: Date.now(),
        kind: 'standard',
        sortOrder:
          Math.max(
            0,
            ...state.projects.map((project) => project.sortOrder),
          ) + 1,
      };

      if (!placement) {
        return { projects: [...state.projects, newProject] };
      }

      const ordered = [...state.projects].sort(
        (a, b) =>
          a.sortOrder - b.sortOrder || a.createdAt - b.createdAt,
      );
      const anchorIndex = ordered.findIndex(
        (project) => project.id === placement.anchorProjectId,
      );
      const insertIndex =
        anchorIndex < 0
          ? ordered.length
          : anchorIndex + (placement.position === 'after' ? 1 : 0);
      ordered.splice(insertIndex, 0, newProject);

      return {
        projects: ordered.map((project, index) => ({
          ...project,
          sortOrder: index,
        })),
      };
    });
    return id;
  },

  renameProject: (id, name) => {
    const normalizedName = name.trim();
    if (!normalizedName) {
      return;
    }

    set((state) => ({
      projects: state.projects.map((project) =>
        project.id === id ? { ...project, name: normalizedName } : project,
      ),
    }));
  },

  deleteProject: (id) =>
    set((state) => {
      const project = state.projects.find((item) => item.id === id);
      if (!project || project.kind === 'inbox') {
        return state;
      }
      const inboxProjectId =
        state.projects.find((item) => item.kind === 'inbox')?.id ??
        INBOX_PROJECT_ID;
      return {
        projects: state.projects.filter((item) => item.id !== id),
        ...todoState(
          state.allTodos.map((todo) =>
            todo.projectId === id
              ? {
                  ...todo,
                  projectId: inboxProjectId,
                  updatedAt: Date.now(),
                }
              : todo,
          ),
        ),
      };
    }),

  // 拖拽项目卡片后重排分组顺序，并把新顺序写回 sortOrder。
  reorderProject: (id, targetIndex) =>
    set((state) => {
      const ordered = [...state.projects].sort(
        (a, b) => a.sortOrder - b.sortOrder || a.createdAt - b.createdAt,
      );
      const source = ordered.find((project) => project.id === id);
      if (!source) {
        return state;
      }
      const reordered = reorderList(ordered, source, targetIndex);
      if (reordered === ordered) {
        return state;
      }
      return {
        projects: reordered.map((project, index) => ({
          ...project,
          sortOrder: index,
        })),
      };
    }),
});

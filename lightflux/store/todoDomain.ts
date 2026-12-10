import { Todo } from '../types/todo';

const DAY_MS = 24 * 60 * 60 * 1000;
export const trashRetentionMs = (days: number) => days * DAY_MS;

// 垃圾桶中的任务/里程碑默认保留 30 天（可在设置中调整），超期后由应用启动与
// 定时任务永久删除。
export const TRASH_RETENTION_MS = trashRetentionMs(30);

// 距离自动删除还剩几天，向上取整；不足一天返回 0。保留期为 null 时返回 null。
export const trashDaysRemaining = (
  trashedAt: number,
  days: number | null,
  now: number,
): number | null => {
  if (days === null) return null;
  const remaining = trashedAt + trashRetentionMs(days) - now;
  return remaining <= DAY_MS ? 0 : Math.ceil(remaining / DAY_MS);
};

// 选出在 now 时刻已在垃圾桶停留超过 maxAge 的实体 id。任务与里程碑共用。
export const selectExpiredTrashIds = <
  T extends { id: string; trashedAt: number | null },
>(
  items: T[],
  now: number,
  maxAge: number = TRASH_RETENTION_MS,
): Set<string> =>
  new Set(
    items
      .filter(
        (item) =>
          item.trashedAt !== null && now - item.trashedAt >= maxAge,
      )
      .map((item) => item.id),
  );

export const searchResultView = (
  todo: Pick<Todo, 'completed'>,
): 'completed' | 'projects' => (todo.completed ? 'completed' : 'projects');

// Move `id` to `targetIndex` within `order`, clamping the target into range.
// Returns the same array reference when the move is a no-op so callers can
// skip redundant state updates.
export const reorderList = <T>(
  order: T[],
  id: T,
  targetIndex: number,
): T[] => {
  const sourceIndex = order.indexOf(id);
  if (sourceIndex < 0 || order.length === 0) {
    return order;
  }
  const boundedTarget = Math.max(
    0,
    Math.min(targetIndex, order.length - 1),
  );
  if (sourceIndex === boundedTarget) {
    return order;
  }
  const next = [...order];
  const [moved] = next.splice(sourceIndex, 1);
  next.splice(boundedTarget, 0, moved);
  return next;
};

export const byTodoOrder = (a: Todo, b: Todo) =>
  a.sortOrder - b.sortOrder || b.createdAt - a.createdAt;

/**
 * Puts `id` at `targetIndex` among its siblings (same parent and project),
 * renumbering their sort order. Returns the same array when nothing moves, so
 * callers can skip a redundant state update.
 */
export const reorderTodoWithinSiblings = (
  todos: Todo[],
  id: string,
  targetIndex: number,
  timestamp: number,
): Todo[] => {
  const dragged = todos.find((todo) => todo.id === id);
  if (!dragged || dragged.trashedAt !== null) {
    return todos;
  }
  const siblings = todos
    .filter(
      (todo) =>
        todo.parentId === dragged.parentId &&
        todo.projectId === dragged.projectId &&
        todo.trashedAt === null,
    )
    .sort(byTodoOrder);
  const sourceIndex = siblings.findIndex((todo) => todo.id === id);
  const boundedTarget = Math.max(
    0,
    Math.min(targetIndex, siblings.length - 1),
  );
  if (sourceIndex < 0 || sourceIndex === boundedTarget) {
    return todos;
  }

  const reordered = [...siblings];
  const [moved] = reordered.splice(sourceIndex, 1);
  reordered.splice(boundedTarget, 0, moved);
  const orderById = new Map(
    reordered.map((todo, index) => [todo.id, index]),
  );
  return todos.map((todo) =>
    orderById.has(todo.id)
      ? {
          ...todo,
          sortOrder: orderById.get(todo.id) ?? todo.sortOrder,
          updatedAt: timestamp,
        }
      : todo,
  );
};

export const collectTodoFamily = (
  todos: Todo[],
  rootIds: string[],
): Set<string> => {
  const result = new Set(rootIds);
  let changed = true;

  while (changed) {
    changed = false;
    todos.forEach((todo) => {
      if (todo.parentId && result.has(todo.parentId) && !result.has(todo.id)) {
        result.add(todo.id);
        changed = true;
      }
    });
  }

  return result;
};

export const orderWithSubtasks = (
  todos: Todo[],
  compare: (a: Todo, b: Todo) => number = byTodoOrder,
): Todo[] => {
  const ids = new Set(todos.map((todo) => todo.id));
  const children = new Map<string, Todo[]>();

  todos.forEach((todo) => {
    if (todo.parentId && ids.has(todo.parentId)) {
      const current = children.get(todo.parentId) ?? [];
      current.push(todo);
      children.set(todo.parentId, current);
    }
  });

  const result: Todo[] = [];
  const visited = new Set<string>();
  const append = (todo: Todo) => {
    if (visited.has(todo.id)) {
      return;
    }
    visited.add(todo.id);
    result.push(todo);
    children.get(todo.id)?.sort(compare).forEach(append);
  };

  todos
    .filter((todo) => !todo.parentId || !ids.has(todo.parentId))
    .sort(compare)
    .forEach(append);
  todos
    .filter((todo) => !visited.has(todo.id))
    .sort(compare)
    .forEach(append);

  return result;
};

export const buildChildCountByParent = (
  todos: Todo[],
): Map<string, number> => {
  const counts = new Map<string, number>();
  todos.forEach((todo) => {
    if (todo.parentId) {
      counts.set(todo.parentId, (counts.get(todo.parentId) ?? 0) + 1);
    }
  });
  return counts;
};

export const buildSiblingIndexById = (
  todos: Todo[],
): Map<string, number> => {
  const siblingsByScope = new Map<string, Todo[]>();
  todos.forEach((todo) => {
    const scope = JSON.stringify([todo.projectId, todo.parentId]);
    const siblings = siblingsByScope.get(scope) ?? [];
    siblings.push(todo);
    siblingsByScope.set(scope, siblings);
  });

  return new Map(
    Array.from(siblingsByScope.values()).flatMap((siblings) =>
      siblings.map((todo, index) => [todo.id, index] as const),
    ),
  );
};

export const selectActiveTodos = (todos: Todo[]): Todo[] =>
  todos.filter(
    (todo) => !todo.completed && todo.trashedAt === null,
  );

export const moveTodoBranchToProject = (
  todos: Todo[],
  id: string,
  projectId: string,
  timestamp: number,
): Todo[] => {
  const nonTrashedTodos = todos.filter((todo) => todo.trashedAt === null);
  const root = nonTrashedTodos.find((todo) => todo.id === id);
  if (!root) {
    return todos;
  }

  const branchIds = collectTodoFamily(nonTrashedTodos, [id]);
  const todoById = new Map(nonTrashedTodos.map((todo) => [todo.id, todo]));
  const projectChanged = Array.from(branchIds).some(
    (branchId) =>
      todoById.get(branchId)?.projectId !== projectId,
  );
  if (!projectChanged) {
    return todos;
  }

  const shouldDetachRoot =
    root.parentId !== null && root.projectId !== projectId;
  const nextRootOrder =
    Math.max(
      -1,
      ...nonTrashedTodos
        .filter(
          (todo) =>
            todo.projectId === projectId &&
            todo.parentId === null &&
            !branchIds.has(todo.id),
        )
        .map((todo) => todo.sortOrder),
    ) + 1;

  return todos.map((todo) => {
    if (!branchIds.has(todo.id)) {
      return todo;
    }

    return {
      ...todo,
      projectId,
      parentId:
        todo.id === id && shouldDetachRoot ? null : todo.parentId,
      sortOrder:
        todo.id === id && (root.parentId === null || shouldDetachRoot)
          ? nextRootOrder
          : todo.sortOrder,
      updatedAt: timestamp,
    };
  });
};

export const todoState = (allTodos: Todo[]) => ({
  allTodos,
  todos: orderWithSubtasks(
    allTodos.filter((todo) => todo.trashedAt === null),
  ),
  trashedTodos: orderWithSubtasks(
    allTodos.filter((todo) => todo.trashedAt !== null),
    (a, b) =>
      (b.trashedAt ?? 0) - (a.trashedAt ?? 0) || byTodoOrder(a, b),
  ),
});

export const restoreTodoBranch = (
  todos: Todo[],
  id: string,
  timestamp: number,
): Todo[] => {
  const trashedTodos = todos.filter((todo) => todo.trashedAt !== null);
  const root = trashedTodos.find((todo) => todo.id === id);
  if (!root) {
    return todos;
  }

  const idsToRestore = collectTodoFamily(trashedTodos, [id]);
  const parent = root.parentId
    ? todos.find((todo) => todo.id === root.parentId)
    : undefined;
  const parentWillBeActive =
    !parent ||
    parent.trashedAt === null ||
    idsToRestore.has(parent.id);
  // A task moved to another Project leaves its trashed descendants behind, so
  // restoring one of them must not create a cross-Project parent link.
  const projectWillMatch =
    !parent ||
    parent.projectId === root.projectId ||
    idsToRestore.has(parent.id);

  return todos.map((todo) => {
    if (!idsToRestore.has(todo.id)) {
      return todo;
    }

    return {
      ...todo,
      parentId:
        todo.id === id && (!parentWillBeActive || !projectWillMatch)
          ? null
          : todo.parentId,
      trashedAt: null,
      updatedAt: timestamp,
    };
  });
};

const removeTodosAndDetachChildren = (
  todos: Todo[],
  idsToDelete: Set<string>,
  timestamp: number,
): Todo[] =>
  todos
    .filter((todo) => !idsToDelete.has(todo.id))
    .map((todo) =>
      todo.parentId && idsToDelete.has(todo.parentId)
        ? { ...todo, parentId: null, updatedAt: timestamp }
        : todo,
    );

export const deleteTrashedTodoBranch = (
  todos: Todo[],
  id: string,
  timestamp: number,
): Todo[] => {
  const trashedTodos = todos.filter((todo) => todo.trashedAt !== null);
  if (!trashedTodos.some((todo) => todo.id === id)) {
    return todos;
  }

  return removeTodosAndDetachChildren(
    todos,
    collectTodoFamily(trashedTodos, [id]),
    timestamp,
  );
};

export const emptyTrashTodos = (
  todos: Todo[],
  timestamp: number,
): Todo[] =>
  removeTodosAndDetachChildren(
    todos,
    new Set(
      todos
        .filter((todo) => todo.trashedAt !== null)
        .map((todo) => todo.id),
    ),
    timestamp,
  );

import { useCallback, useEffect, useRef } from 'react';

// 与项目卡片拖拽相同：Tauri 的 WKWebView 里 HTML5 原生拖拽不稳定，改用
// window 级指针事件。按在卡片标题上移动超过阈值后进入拖拽，落点用
// elementFromPoint 找到带 data-lf-board-column 的列，松手时把任务移过去。

const DRAG_THRESHOLD = 5;
const COLUMN_SELECTOR = '[data-lf-board-column]';
const OVER_ATTRIBUTE = 'data-lf-board-over';

let suppressClickUntil = 0;

/**
 * After a drag the browser still fires a click on the card; the card's press
 * handler calls this to stay closed.
 */
export const boardDragSuppressedClick = (): boolean =>
  Date.now() < suppressClickUntil;

interface BoardCardDragArgs {
  projectId: string;
  title: string;
  todoId: string;
  onMove: (todoId: string, projectId: string) => void;
}

export interface BoardCardDragBind {
  onPointerDown: (event: unknown) => void;
}

const clearOver = () => {
  document
    .querySelectorAll<HTMLElement>(`[${OVER_ATTRIBUTE}]`)
    .forEach((element) => element.removeAttribute(OVER_ATTRIBUTE));
};

const createChip = (label: string): HTMLDivElement => {
  const chip = document.createElement('div');
  chip.setAttribute('aria-hidden', 'true');
  chip.textContent = label;
  chip.style.cssText =
    'position:fixed;z-index:9999;pointer-events:none;max-width:240px;' +
    'overflow:hidden;white-space:nowrap;text-overflow:ellipsis;' +
    'padding:8px 12px;border-radius:9px;font-size:13px;font-weight:500;' +
    'color:var(--lf-text-primary);background:var(--lf-surface-solid);' +
    'border:1px solid var(--lf-accent-border);' +
    'box-shadow:var(--lf-shadow-float);opacity:0.96;';
  document.body.appendChild(chip);
  return chip;
};

export const useBoardCardDrag = ({
  projectId,
  title,
  todoId,
  onMove,
}: BoardCardDragArgs) => {
  const live = useRef({ projectId, title, todoId, onMove });
  live.current = { projectId, title, todoId, onMove };
  const cleanup = useRef<null | (() => void)>(null);

  useEffect(
    () => () => {
      cleanup.current?.();
      clearOver();
    },
    [],
  );

  const onPointerDown = useCallback((event: unknown) => {
    const nativeEvent =
      (event as { nativeEvent?: PointerEvent; button?: number })
        .nativeEvent ?? (event as PointerEvent);
    if (nativeEvent.button !== 0 || cleanup.current) {
      return;
    }
    const startX = nativeEvent.clientX;
    const startY = nativeEvent.clientY;
    let activated = false;
    let chip: HTMLDivElement | null = null;
    let targetProject: string | null = null;
    const previousUserSelect = document.body.style.userSelect;

    const handleMove = (moveEvent: PointerEvent) => {
      const deltaX = moveEvent.clientX - startX;
      const deltaY = moveEvent.clientY - startY;
      if (!activated) {
        if (Math.hypot(deltaX, deltaY) < DRAG_THRESHOLD) {
          return;
        }
        activated = true;
        document.body.style.userSelect = 'none';
        chip = createChip(live.current.title);
      }
      if (chip) {
        chip.style.left = `${moveEvent.clientX + 12}px`;
        chip.style.top = `${moveEvent.clientY + 12}px`;
      }

      clearOver();
      const element = document
        .elementFromPoint(moveEvent.clientX, moveEvent.clientY)
        ?.closest<HTMLElement>(COLUMN_SELECTOR);
      targetProject = element?.getAttribute('data-lf-board-column') ?? null;
      if (element && targetProject !== live.current.projectId) {
        element.setAttribute(OVER_ATTRIBUTE, '');
      }
    };

    const finish = () => {
      cleanup.current?.();
      cleanup.current = null;
      document.body.style.userSelect = previousUserSelect;
      clearOver();
      chip?.remove();
      if (activated) {
        // The click that follows pointerup must not open the task.
        suppressClickUntil = Date.now() + 350;
        if (targetProject && targetProject !== live.current.projectId) {
          live.current.onMove(live.current.todoId, targetProject);
        }
      }
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', finish);
    cleanup.current = () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', finish);
    };
  }, []);

  return {
    bind: { onPointerDown } as BoardCardDragBind,
  };
};

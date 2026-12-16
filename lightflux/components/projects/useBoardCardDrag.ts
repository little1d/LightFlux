import { useCallback, useEffect, useRef } from 'react';

import { columnUnderPointer } from './boardLayout';

// 与项目卡片拖拽相同：Tauri 的 WKWebView 里 HTML5 原生拖拽不稳定，改用
// window 级指针事件。按在卡片上移动超过阈值后进入拖拽，落点用
// elementFromPoint 找到带 data-lf-board-column 的列；松手时把任务放到
// 指针所指的插入位置（同列重排或换列）。列高随内容收缩，所以指针落在短列
// 下方的空白处时，按列的水平范围归到那一列。

const DRAG_THRESHOLD = 5;
const COLUMN_SELECTOR = '[data-lf-board-column]';
const CARD_SELECTOR = '[data-lf-board-card]';
const OVER_ATTRIBUTE = 'data-lf-board-over';
const INDICATOR_ATTRIBUTE = 'data-lf-board-drop-line';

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
  onMove: (todoId: string, projectId: string, targetIndex: number) => void;
}

export interface BoardCardDragBind {
  onPointerDown: (event: unknown) => void;
}

interface DropTarget {
  index: number;
  projectId: string;
}

const cardElements = (column: HTMLElement, draggedId: string): HTMLElement[] =>
  [
    ...column.querySelectorAll<HTMLElement>(CARD_SELECTOR),
  ].filter((card) => card.getAttribute('data-lf-board-card') !== draggedId);

const findColumn = (x: number, y: number): HTMLElement | null => {
  const hit = document
    .elementFromPoint(x, y)
    ?.closest<HTMLElement>(COLUMN_SELECTOR);
  if (hit) {
    return hit;
  }
  const columns = [...document.querySelectorAll<HTMLElement>(COLUMN_SELECTOR)];
  const index = columnUnderPointer(
    columns.map((column) => column.getBoundingClientRect()),
    x,
    y,
  );
  return index >= 0 ? columns[index] : null;
};

/** Counts the cards whose midpoint sits above the pointer. */
const insertionIndex = (cards: HTMLElement[], y: number): number => {
  let index = 0;
  for (const card of cards) {
    const rect = card.getBoundingClientRect();
    if (y <= rect.top + rect.height / 2) {
      break;
    }
    index += 1;
  }
  return index;
};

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

const createDropLine = (): HTMLDivElement => {
  const line = document.createElement('div');
  line.setAttribute('aria-hidden', 'true');
  line.setAttribute(INDICATOR_ATTRIBUTE, '');
  line.style.cssText =
    'position:fixed;z-index:9998;pointer-events:none;height:2px;' +
    'border-radius:1px;background:var(--lf-accent);display:none;';
  document.body.appendChild(line);
  return line;
};

const placeDropLine = (
  line: HTMLDivElement,
  column: HTMLElement,
  cards: HTMLElement[],
  index: number,
) => {
  const columnRect = column.getBoundingClientRect();
  const next = cards[index]?.getBoundingClientRect();
  const previous = cards[index - 1]?.getBoundingClientRect();
  const y = next
    ? next.top - 5
    : previous
      ? previous.bottom + 4
      : columnRect.top + 44;
  line.style.left = `${columnRect.left + 8}px`;
  line.style.top = `${y}px`;
  line.style.width = `${columnRect.width - 16}px`;
  line.style.display = 'block';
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
    let dropLine: HTMLDivElement | null = null;
    let target: DropTarget | null = null;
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
        dropLine = createDropLine();
      }
      if (chip) {
        chip.style.left = `${moveEvent.clientX + 12}px`;
        chip.style.top = `${moveEvent.clientY + 12}px`;
      }

      clearOver();
      const column = findColumn(moveEvent.clientX, moveEvent.clientY);
      target = null;
      if (column && dropLine) {
        const cards = cardElements(column, live.current.todoId);
        const index = insertionIndex(cards, moveEvent.clientY);
        target = {
          index,
          projectId: column.getAttribute('data-lf-board-column') ?? '',
        };
        column.setAttribute(OVER_ATTRIBUTE, '');
        placeDropLine(dropLine, column, cards, index);
      } else if (dropLine) {
        dropLine.style.display = 'none';
      }
    };

    const finish = () => {
      cleanup.current?.();
      cleanup.current = null;
      document.body.style.userSelect = previousUserSelect;
      clearOver();
      chip?.remove();
      dropLine?.remove();
      if (activated) {
        // The click that follows pointerup must not open the task.
        suppressClickUntil = Date.now() + 350;
        const dropped = target as DropTarget | null;
        if (dropped && dropped.projectId) {
          // Same-column drops land too; the store no-ops when the slot is
          // where the card already is.
          live.current.onMove(
            live.current.todoId,
            dropped.projectId,
            dropped.index,
          );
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

import type { BoardCardDragBind } from './useBoardCardDrag.web';

/**
 * Native builds do not run the board yet (iOS is frozen); the board still
 * renders, but dragging between columns is a web/desktop interaction.
 */
export const useBoardCardDrag = (_args: {
  projectId: string;
  title: string;
  todoId: string;
  onMove: (todoId: string, projectId: string) => void;
}): { bind: BoardCardDragBind } => ({
  bind: { onPointerDown: () => undefined },
});

export const boardDragSuppressedClick = (): boolean => false;

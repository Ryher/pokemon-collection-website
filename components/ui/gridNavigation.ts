/**
 * D-pad style movement in a grid (Spec 2.1). Pure function, unit tested.
 * Up/down stay in the column, left/right wrap within the row like the DS menus.
 */
export function moveIndex(index: number, key: string, count: number, columns: number): number {
  if (count <= 0) return 0;
  const rows = Math.ceil(count / columns);
  const row = Math.floor(index / columns);
  const col = index % columns;
  const clamp = (i: number) => Math.min(count - 1, Math.max(0, i));

  switch (key) {
    case "ArrowRight": {
      const rowStart = row * columns;
      const rowLen = Math.min(columns, count - rowStart);
      return rowStart + ((col + 1) % rowLen);
    }
    case "ArrowLeft": {
      const rowStart = row * columns;
      const rowLen = Math.min(columns, count - rowStart);
      return rowStart + ((col - 1 + rowLen) % rowLen);
    }
    case "ArrowDown":
      return clamp(((row + 1) % rows) * columns + col);
    case "ArrowUp":
      return clamp(((row - 1 + rows) % rows) * columns + col);
    case "Home":
      return 0;
    case "End":
      return count - 1;
    default:
      return index;
  }
}

export const GRID_KEYS = new Set([
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "Home",
  "End",
]);

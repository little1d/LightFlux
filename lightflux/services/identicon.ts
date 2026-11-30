/**
 * GitHub-style pixel avatars: a seed becomes a left-right symmetric 5x5 grid
 * of filled cells plus one color. Pure and deterministic, so the same seed
 * draws the same avatar on every device and after a restore.
 */

export const IDENTICON_GRID = 5;

export interface Identicon {
  /** Row-major, IDENTICON_GRID x IDENTICON_GRID. */
  cells: boolean[];
  /** The fill color, as a CSS hsl() string. */
  color: string;
}

// FNV-1a, then a small xorshift generator: enough spread for a picture.
const hashSeed = (seed: string): number => {
  let hash = 0x811c9dc5;
  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0 || 1;
};

const generator = (seed: string) => {
  let state = hashSeed(seed);
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 0x100000000;
  };
};

export const identicon = (seed: string): Identicon => {
  const next = generator(seed);
  const hue = Math.floor(next() * 360);
  const saturation = 52 + Math.floor(next() * 18);
  const lightness = 54 + Math.floor(next() * 10);
  const half = Math.ceil(IDENTICON_GRID / 2);

  const cells: boolean[] = [];
  for (let row = 0; row < IDENTICON_GRID; row += 1) {
    const left = Array.from({ length: half }, () => next() < 0.5);
    const mirrored = left.slice(0, IDENTICON_GRID - half).reverse();
    cells.push(...left, ...mirrored);
  }

  // An empty or nearly empty grid reads as a broken image; seed a center
  // spine so every avatar has a shape.
  if (cells.filter(Boolean).length < 6) {
    for (let row = 1; row < IDENTICON_GRID - 1; row += 1) {
      cells[row * IDENTICON_GRID + Math.floor(IDENTICON_GRID / 2)] = true;
    }
  }

  return { cells, color: `hsl(${hue}, ${saturation}%, ${lightness}%)` };
};

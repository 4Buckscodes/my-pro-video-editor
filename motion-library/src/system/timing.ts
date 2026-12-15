// Pure timing helpers with no imports, so Node scripts (auto-place, gallery) can import
// this file directly alongside the catalog.

export const FPS = 30;
export const ENTER = 20; // frames for a piece to settle in
export const EXIT = 14; // frames for a piece to leave

/**
 * Beat frames for N elements. Explicit `beats` (frames from piece start, e.g. anchored to
 * spoken words by the auto-placer) win; otherwise spread across the first ~55% of the piece.
 */
export const beatsFor = (n: number, total: number, beats?: number[], first = 14): number[] => {
  if (beats && beats.length >= n) return beats.slice(0, n);
  const span = Math.max(total * 0.55 - first, n * 6);
  const step = n > 1 ? span / (n - 1) : 0;
  return Array.from({ length: n }, (_, i) => Math.round(first + i * step));
};

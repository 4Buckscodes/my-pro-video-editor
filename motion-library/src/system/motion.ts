import { Easing, interpolate } from "remotion";
import { ENTER, EXIT } from "./timing.ts";

export { FPS, ENTER, EXIT, beatsFor } from "./timing.ts";

/**
 * "Smooth & weighty": long expo-style ease-outs, nothing bouncy.
 * Entrances settle over ~20 frames, exits accelerate away over ~14.
 */
export const EASE_OUT = Easing.bezier(0.16, 1, 0.3, 1); // weighty settle
export const EASE_IN = Easing.bezier(0.7, 0, 0.84, 0); // accelerate away
export const EASE_IN_OUT = Easing.bezier(0.65, 0, 0.35, 1);

/** 0→1 over [start, start+dur] with clamping. */
export const prog = (frame: number, start: number, dur: number, easing = EASE_OUT) =>
  interpolate(frame, [start, start + dur], [0, 1], {
    easing,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

/** Lerp helper. */
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Whole-piece life cycle: `in` rises at the start, `out` falls at the end, `vis` = min of both. */
export const life = (frame: number, total: number, enter = ENTER, exit = EXIT) => {
  const inP = prog(frame, 0, enter);
  const outP = 1 - prog(frame, total - exit, exit, EASE_IN);
  return { inP, outP, vis: Math.min(inP, outP) };
};

/** Cinematic blur-in: returns CSS filter + opacity + rise for an element revealed at `at`. */
export const reveal = (frame: number, at: number, dur = 22, rise = 40) => {
  const p = prog(frame, at, dur);
  return {
    p,
    style: {
      opacity: p,
      filter: `blur(${(1 - p) * 14}px)`,
      transform: `translateY(${(1 - p) * rise}px)`,
    } as React.CSSProperties,
  };
};

/** Number formatting for counters: 45000000 → "45,000,000" (or compact "45M"). */
export const fmt = (v: number, decimals = 0, compact = false) => {
  if (compact) {
    const abs = Math.abs(v);
    const [d, s] = abs >= 1e9 ? [1e9, "B"] : abs >= 1e6 ? [1e6, "M"] : abs >= 1e3 ? [1e3, "K"] : [1, ""];
    return `${(v / d).toFixed(decimals)}${s}`;
  }
  return v.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
};

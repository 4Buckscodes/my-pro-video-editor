import React from "react";
import { Composition, Folder } from "remotion";
import type { DurationPreset } from "./catalog.ts";
import { LIBRARY } from "./library";
import { H, W } from "./system/safezone";
import { FPS } from "./system/timing.ts";

/**
 * One composition per piece, grouped by category. Length comes from the `duration` prop
 * (short / medium / long) via calculateMetadata, so a render picks a preset with
 * --props='{"duration":"long"}'.
 */
export const RemotionRoot: React.FC = () => {
  const categories = [...new Set(LIBRARY.map((p) => p.meta.category))];
  return (
    <>
      {categories.map((cat) => (
        <Folder key={cat} name={cat.replace(/[^A-Za-z0-9-]/g, "-")}>
          {LIBRARY.filter((p) => p.meta.category === cat).map(({ meta, component }) => (
            <Composition
              key={meta.id}
              id={meta.id}
              component={component}
              width={W}
              height={H}
              fps={FPS}
              durationInFrames={meta.durations.medium}
              defaultProps={meta.defaultProps as Record<string, unknown>}
              calculateMetadata={({ props }) => {
                const p = props as { duration?: DurationPreset; frames?: number };
                return {
                  durationInFrames: p.frames && p.frames > 0 ? Math.round(p.frames) : meta.durations[p.duration ?? "medium"] ?? meta.durations.medium,
                };
              }}
            />
          ))}
        </Folder>
      ))}
    </>
  );
};

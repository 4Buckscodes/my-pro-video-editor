import React from "react";
import { useVideoConfig } from "remotion";
import type { BaseProps, PieceMeta } from "../catalog.ts";
import { Stage } from "./Stage";

/**
 * Turns a catalog entry + an inner scene into a Remotion component.
 * The inner scene renders inside the Stage, so it can use useTheme().
 */
export function definePiece<P>(meta: PieceMeta<P>, Inner: React.FC<P & BaseProps>) {
  const Piece: React.FC<P & BaseProps> = (props) => {
    const { durationInFrames } = useVideoConfig();
    return (
      <Stage
        props={props}
        cues={meta.cues(props, durationInFrames)}
        layout={meta.layout}
        defaultBackground={meta.defaultBackground}
      >
        <Inner {...props} />
      </Stage>
    );
  };
  Piece.displayName = meta.title.replace(/\s/g, "");
  return Piece;
}

/** Font size that fits `chars` characters of display type into `width` px. */
export const fitSize = (chars: number, width: number, max: number, em = 0.72) =>
  Math.min(max, Math.floor(width / Math.max(1, chars * em)));

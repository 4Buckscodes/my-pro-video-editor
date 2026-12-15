import React from "react";
import { AbsoluteFill, random, useCurrentFrame, useVideoConfig } from "remotion";
import { gridBackdrop, shapeReveal, textureBackdrop, zoomBurst, type ShapeRevealProps, type ZoomBurstProps } from "../catalog.ts";
import { definePiece } from "../system/definePiece";
import { EASE_IN, EASE_IN_OUT, EASE_OUT, mix, prog } from "../system/motion";
import { H, W } from "../system/safezone";
import { alpha, useTheme } from "../system/theme";
import { BackdropScene } from "./transitions";

// Transitions: the edit cuts on the middle frame, where the effect covers the frame most.

// ---------------------------------------------------------------- Zoom Burst

const ZoomBurstScene: React.FC<ZoomBurstProps> = ({ streaks = 28 }) => {
  const t = useTheme();
  const frame = useCurrentFrame();
  const { durationInFrames: total } = useVideoConfig();
  const mid = (total - 1) / 2;
  const p = prog(frame, 0, total - 1, EASE_IN_OUT);
  const flash = Math.max(0, 1 - Math.abs(frame - mid) / (total * 0.26));
  const ring = prog(frame, mid - 4, total * 0.55, EASE_OUT);
  const cx = W / 2;
  const cy = H / 2;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        {Array.from({ length: streaks }).map((_, i) => {
          const a = (i / streaks) * Math.PI * 2 + random(`a${i}`) * 0.2;
          const speed = 0.7 + random(`s${i}`) * 0.6;
          const r0 = mix(80, 1500, Math.min(1, p * speed));
          const len = 260 + random(`l${i}`) * 420;
          const x1 = cx + Math.cos(a) * r0;
          const y1 = cy + Math.sin(a) * r0;
          const x2 = cx + Math.cos(a) * (r0 + len);
          const y2 = cy + Math.sin(a) * (r0 + len);
          const o = Math.sin(Math.PI * Math.min(1, p * speed)) * (0.5 + random(`o${i}`) * 0.5);
          return (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={i % 3 === 0 ? t.colors.accent : "#FFF8EE"}
              strokeWidth={2 + random(`w${i}`) * 5}
              strokeLinecap="round"
              opacity={o}
            />
          );
        })}
        {ring > 0 && ring < 1 ? (
          <circle cx={cx} cy={cy} r={mix(60, 1300, ring)} fill="none" stroke={t.colors.accent} strokeWidth={mix(40, 2, ring)} opacity={1 - ring} />
        ) : null}
      </svg>
      <AbsoluteFill
        style={{
          // on the cut frame the whole frame is covered (white core, accent to the corners), so the cut never shows
          background: `radial-gradient(75% 55% at 50% 50%, rgba(255,250,240,${flash}) 0%, ${alpha(t.colors.accent, 0.92 * flash)} 55%, ${alpha(t.colors.accent, 0.85 * flash)} 100%)`,
        }}
      />
    </AbsoluteFill>
  );
};

export const ZoomBurst = definePiece(zoomBurst, ZoomBurstScene);

// ---------------------------------------------------------------- Shape Reveal

const ShapeRevealScene: React.FC<ShapeRevealProps> = ({ shape = "circle" }) => {
  const t = useTheme();
  const frame = useCurrentFrame();
  const { durationInFrames: total } = useVideoConfig();
  const mid = (total - 1) / 2;
  const R = Math.hypot(W, H) / 2 + 40; // covers the whole frame
  const grow = prog(frame, 0, mid, EASE_IN); // the shape swells to cover the cut
  const open = prog(frame, mid, total - 1 - mid, EASE_OUT); // then a hole opens from the centre
  const outer = mix(0, R, grow);
  const hole = mix(0, R, open);
  const cx = W / 2;
  const cy = H / 2;
  const shapePath = (r: number) =>
    shape === "diamond"
      ? `M ${cx} ${cy - r * 1.42} L ${cx + r * 1.42} ${cy} L ${cx} ${cy + r * 1.42} L ${cx - r * 1.42} ${cy} Z`
      : `M ${cx - r} ${cy} a ${r} ${r} 0 1 0 ${2 * r} 0 a ${r} ${r} 0 1 0 ${-2 * r} 0 Z`;
  const d = hole > 0.5 ? `${shapePath(outer)} ${shapePath(hole)}` : shapePath(outer);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <radialGradient id="srfill" cx="50%" cy="50%" r="60%">
            <stop offset="0%" stopColor={t.colors.accent} />
            <stop offset="100%" stopColor={alpha(t.colors.accent, 0.85)} />
          </radialGradient>
        </defs>
        {outer > 0.5 ? <path d={d} fill="url(#srfill)" fillRule="evenodd" /> : null}
        {/* a thin bright rim on the opening hole */}
        {hole > 0.5 && open < 1 ? (
          <path d={shapePath(hole)} fill="none" stroke="#FFF8EE" strokeWidth={mix(14, 2, open)} opacity={1 - open} />
        ) : null}
      </svg>
    </AbsoluteFill>
  );
};

export const ShapeReveal = definePiece(shapeReveal, ShapeRevealScene);

// ---------------------------------------------------------------- plate showcases (the plate itself comes from the Stage)

export const GridBackdrop = definePiece(gridBackdrop, BackdropScene);
export const TextureBackdrop = definePiece(textureBackdrop, BackdropScene);

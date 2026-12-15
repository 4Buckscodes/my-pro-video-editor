import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { backdrop, lightSweep, type BackdropProps, type LightSweepProps } from "../catalog.ts";
import { definePiece } from "../system/definePiece";
import { EASE_IN_OUT, mix, prog } from "../system/motion";
import { SafeArea } from "../system/safezone";
import { alpha, useTheme } from "../system/theme";

// ---------------------------------------------------------------- Light Sweep (transition)

/** The edit should cut on the middle frame, where the bloom covers the frame. */
const LightSweepScene: React.FC<LightSweepProps> = ({ direction = "right" }) => {
  const t = useTheme();
  const frame = useCurrentFrame();
  const { durationInFrames: total } = useVideoConfig();
  const p = prog(frame, 0, total - 1, EASE_IN_OUT);
  const dir = direction === "right" ? 1 : -1;
  const x = mix(-1500, 1500, p) * dir;
  const mid = (total - 1) / 2;
  const bloom = Math.max(0, 1 - Math.abs(frame - mid) / (total * 0.32)); // peaks on the cut frame
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <AbsoluteFill style={{ transform: `translateX(${x}px) rotate(${-14 * dir}deg) scale(1.6)` }}>
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: 0,
            bottom: 0,
            width: 900,
            marginLeft: -450,
            background: `linear-gradient(90deg, transparent 0%, ${alpha(t.colors.accent, 0.35)} 30%, rgba(255,250,240,0.95) 50%, ${alpha(t.colors.accent, 0.35)} 70%, transparent 100%)`,
            filter: "blur(30px)",
          }}
        />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: `radial-gradient(70% 50% at 50% 50%, rgba(255,250,240,${0.95 * bloom}) 0%, ${alpha(t.colors.accent, 0.6 * bloom)} 55%, ${alpha(t.colors.accent, 0.25 * bloom)} 100%)` }} />
    </AbsoluteFill>
  );
};

export const LightSweep = definePiece(lightSweep, LightSweepScene);

// ---------------------------------------------------------------- Backdrop

export const BackdropScene: React.FC<BackdropProps> = ({ headline }) => {
  const t = useTheme();
  const frame = useCurrentFrame();
  if (!headline) return null;
  const p = prog(frame, 6, 26);
  return (
    <SafeArea>
      <div style={{ fontSize: 110, letterSpacing: -3, textAlign: "center", color: t.colors.text, opacity: p, filter: `blur(${(1 - p) * 12}px)` }}>{headline}</div>
    </SafeArea>
  );
};

export const Backdrop = definePiece(backdrop, BackdropScene);

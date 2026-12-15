import React from "react";
import { AbsoluteFill } from "remotion";

/**
 * 9:16 (1080x1920) safe zones for TikTok / Reels / Shorts.
 * - top 220: status bar + "Following / For You" tabs
 * - bottom 480: username, caption text, and this studio's word-by-word captions
 * - right 150: like / comment / share column
 * Everything important stays inside; backgrounds may bleed to the edges.
 */
export const W = 1080;
export const H = 1920;
export const SAFE = { top: 220, bottom: 480, left: 90, right: 150 } as const;
export const SAFE_W = W - SAFE.left - SAFE.right; // 840
export const SAFE_H = H - SAFE.top - SAFE.bottom; // 1220

/** Box covering the safe area; children are laid out inside it. */
export const SafeArea: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({
  children,
  style,
}) => (
  <div
    style={{
      position: "absolute",
      left: SAFE.left,
      top: SAFE.top,
      width: SAFE_W,
      height: SAFE_H,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      ...style,
    }}
  >
    {children}
  </div>
);

/** Debug overlay: shades the unsafe regions. Turn on with the `showSafeZone` prop. */
export const SafeZoneGuide: React.FC = () => {
  const shade = "rgba(255,40,80,0.22)";
  const line = "2px dashed rgba(255,80,120,0.9)";
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: SAFE.top, background: shade, borderBottom: line }} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: SAFE.bottom, background: shade, borderTop: line }} />
      <div style={{ position: "absolute", top: SAFE.top, bottom: SAFE.bottom, left: 0, width: SAFE.left, background: shade, borderRight: line }} />
      <div style={{ position: "absolute", top: SAFE.top, bottom: SAFE.bottom, right: 0, width: SAFE.right, background: shade, borderLeft: line }} />
    </AbsoluteFill>
  );
};

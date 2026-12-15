import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { comparison, stepsList, type ComparisonProps, type StepsListProps } from "../catalog.ts";
import { definePiece } from "../system/definePiece";
import { beatsFor, EASE_IN_OUT, EASE_OUT, mix, prog, reveal } from "../system/motion";
import { SAFE_W, SafeArea } from "../system/safezone";
import { Glass, Kicker } from "../system/Stage";
import { alpha, useTheme } from "../system/theme";

// ---------------------------------------------------------------- Steps List

const StepsListScene: React.FC<StepsListProps & { beats?: number[] }> = ({ title, items, beats }) => {
  const t = useTheme();
  const frame = useCurrentFrame();
  const { durationInFrames: total } = useVideoConfig();
  const list = items.slice(0, 5);
  const b = beatsFor(list.length, total, beats, 18);
  const rowH = list.length > 4 ? 190 : 220;
  const textSize = list.length > 4 ? 46 : 52;
  // the light line grows to reach the latest revealed item
  const reached = b.reduce((acc, at, i) => acc + prog(frame, at - 6, 16, EASE_IN_OUT) * (i === 0 ? 0 : 1), 0);
  const lineH = reached * rowH;
  const head = reveal(frame, 0, 22, 24);

  return (
    <SafeArea style={{ alignItems: "flex-start", justifyContent: "center" }}>
      <Kicker style={{ ...head.style, marginBottom: 60, fontSize: 34 }}>{title}</Kicker>
      <div style={{ position: "relative", width: SAFE_W }}>
        <div
          style={{
            position: "absolute",
            left: 48,
            top: 48,
            width: 3,
            height: lineH,
            background: `linear-gradient(180deg, ${t.colors.accent}, ${alpha(t.colors.accent, 0.3)})`,
            boxShadow: `0 0 ${16 * t.glow}px ${alpha(t.colors.accent, 0.8)}`,
          }}
        />
        {list.map((item, i) => {
          const p = prog(frame, b[i], 24, EASE_OUT);
          const latest = i === b.filter((at) => frame >= at).length - 1;
          // earlier items dim their text only, so the solid number circles still hide the guide line
          const dim = latest ? 1 : mix(1, 0.55, prog(frame, (b[i + 1] ?? 1e9) - 4, 14));
          return (
            <div
              key={i}
              style={{
                position: "relative",
                height: rowH,
                display: "flex",
                alignItems: "flex-start",
                gap: 40,
                opacity: p,
                filter: `blur(${(1 - p) * 12}px)`,
                transform: `translateX(${(1 - p) * 60}px)`,
              }}
            >
              <div
                style={{
                  flex: "none",
                  width: 98,
                  height: 98,
                  borderRadius: 999,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 38,
                  color: latest ? t.colors.bg : t.colors.accent,
                  background: latest ? t.colors.accent : t.colors.bg,
                  border: `2px solid ${t.colors.accent}`,
                  boxShadow: latest ? `0 0 ${40 * t.glow}px ${alpha(t.colors.accent, 0.6)}` : "none",
                }}
              >
                {String(i + 1).padStart(2, "0")}
              </div>
              <div style={{ paddingTop: 16, fontFamily: t.fonts.body, fontSize: textSize, lineHeight: 1.15, color: t.colors.text, opacity: dim, maxWidth: SAFE_W - 140 }}>
                {item}
              </div>
            </div>
          );
        })}
      </div>
    </SafeArea>
  );
};

export const StepsList = definePiece(stepsList, StepsListScene);

// ---------------------------------------------------------------- Comparison

const Panel: React.FC<{
  side: { label: string; points: string[] };
  enterAt: number;
  from: "left" | "right";
  state: "win" | "lose" | "none";
  winP: number;
  labelSize: number;
}> = ({ side, enterAt, from, state, winP, labelSize }) => {
  const t = useTheme();
  const frame = useCurrentFrame();
  const p = prog(frame, enterAt, 26, EASE_OUT);
  const dir = from === "left" ? -1 : 1;
  const win = state === "win" ? winP : 0;
  const lose = state === "lose" ? winP : 0;
  return (
    <div
      style={{
        width: (SAFE_W - 36) / 2,
        opacity: p * mix(1, 0.5, lose),
        filter: `blur(${(1 - p) * 14}px)`,
        transform: `translateX(${(1 - p) * 220 * dir}px) translateY(${-24 * win}px) scale(${mix(1, 1.04, win) * mix(1, 0.97, lose)})`,
      }}
    >
      <Glass glow={win} style={{ height: 820, padding: "56px 48px", display: "flex", flexDirection: "column", gap: 34 }}>
        <div style={{ fontSize: labelSize, letterSpacing: -1, color: win > 0.5 ? t.colors.accent : t.colors.text, textAlign: "center" }}>{side.label}</div>
        <div style={{ height: 2, background: `linear-gradient(90deg, transparent, ${t.colors.edge}, transparent)` }} />
        {side.points.slice(0, 4).map((pt, i) => {
          const q = prog(frame, enterAt + 10 + i * 5, 18);
          return (
            <div key={i} style={{ display: "flex", gap: 16, alignItems: "flex-start", opacity: q, transform: `translateY(${(1 - q) * 16}px)` }}>
              <div style={{ flex: "none", marginTop: 16, width: 10, height: 10, borderRadius: 99, background: state === "win" ? t.colors.accent : t.colors.muted }} />
              <div style={{ fontFamily: t.fonts.body, fontSize: 36, lineHeight: 1.2, color: t.colors.text }}>{pt}</div>
            </div>
          );
        })}
      </Glass>
    </div>
  );
};

const ComparisonScene: React.FC<ComparisonProps & { beats?: number[] }> = ({ title, left, right, winner = "none", beats }) => {
  const t = useTheme();
  const frame = useCurrentFrame();
  const { durationInFrames: total } = useVideoConfig();
  const b = beatsFor(3, total, beats, 10);
  const vs = prog(frame, b[1] + 10, 18, EASE_OUT);
  const winP = winner === "none" ? 0 : prog(frame, b[2], 24, EASE_OUT);
  const head = reveal(frame, 0, 20, 20);
  // One label size for both panels, fitted to the longest single word so nothing runs under the VS badge or off the card.
  const longest = Math.max(1, ...[left, right].flatMap((s) => s.label.split(/\s+/).map((w) => w.length)));
  const labelSize = Math.max(30, Math.min(58, Math.floor(((SAFE_W - 36) / 2 - 96) / (longest * 0.8))));
  return (
    <SafeArea style={{ gap: 56 }}>
      {title ? <Kicker style={head.style}>{title}</Kicker> : null}
      <div style={{ position: "relative", display: "flex", gap: 36 }}>
        <Panel side={left} enterAt={b[0]} from="left" state={winner === "left" ? "win" : winner === "right" ? "lose" : "none"} winP={winP} labelSize={labelSize} />
        <Panel side={right} enterAt={b[1]} from="right" state={winner === "right" ? "win" : winner === "left" ? "lose" : "none"} winP={winP} labelSize={labelSize} />
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: 92, // level with the panel labels, clear of the bullet text
            width: 128,
            height: 128,
            marginLeft: -64,
            marginTop: -64,
            borderRadius: 999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 44,
            letterSpacing: -1,
            color: t.colors.bg,
            background: `linear-gradient(140deg, ${t.colors.accent}, ${alpha(t.colors.accent, 0.75)})`,
            boxShadow: `0 0 ${50 * t.glow}px ${alpha(t.colors.accent, 0.6)}, 0 20px 40px rgba(0,0,0,0.5)`,
            opacity: vs,
            filter: `blur(${(1 - vs) * 10}px)`,
            transform: `scale(${mix(1.6, 1, vs)})`,
          }}
        >
          VS
        </div>
      </div>
    </SafeArea>
  );
};

export const Comparison = definePiece(comparison, ComparisonScene);

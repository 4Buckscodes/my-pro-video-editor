import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { checklist, floorPlan, mythFact, type ChecklistProps, type FloorPlanProps, type MythFactProps } from "../catalog.ts";
import { definePiece } from "../system/definePiece";
import { beatsFor, EASE_IN_OUT, life, mix, prog, reveal } from "../system/motion";
import { SAFE, SAFE_W, SafeArea } from "../system/safezone";
import { Glass, Kicker } from "../system/Stage";
import { alpha, useTheme } from "../system/theme";
import { overlayPanel, topFor } from "./engage";

// Batch 4 (2026-12-22): explainer pieces for due-diligence talk (myths, document checks, real layouts).

const Tick: React.FC<{ size: number; color: string; p: number; ring?: boolean }> = ({ size, color, p, ring }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" style={{ flex: "none" }}>
    {ring ? <circle cx={20} cy={20} r={17} fill="none" stroke={color} strokeWidth={3} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} /> : null}
    <path d="M11 21l6 6 12-14" fill="none" stroke={color} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - prog(p, 0.3, 0.7, (x) => x)} />
  </svg>
);

// ---------------------------------------------------------------- Myth vs Fact

const MythFactScene: React.FC<MythFactProps & { beats?: number[] }> = ({ myth, fact, mythLabel = "MYTH", factLabel = "FACT", beats }) => {
  const t = useTheme();
  const frame = useCurrentFrame();
  const { durationInFrames: total } = useVideoConfig();
  const b = beatsFor(2, total, beats, 10);
  const a = reveal(frame, b[0], 22, 40);
  const strike = prog(frame, b[0] + 14, 10, EASE_IN_OUT);
  const stamp = prog(frame, b[0] + 16, 10);
  const f = reveal(frame, b[1], 24, 50);
  const lit = prog(frame, b[1] + 10, 20);
  const sizeOf = (s: string) => (s.length <= 36 ? 60 : s.length <= 64 ? 50 : 42);

  return (
    <SafeArea style={{ gap: 40 }}>
      <Glass style={{ width: SAFE_W - 20, boxSizing: "border-box", padding: "46px 52px", display: "flex", flexDirection: "column", gap: 22, ...a.style }}>
        <Kicker color={t.colors.muted} style={{ fontSize: 24, letterSpacing: 7 }}>PEOPLE THINK</Kicker>
        <div style={{ fontFamily: t.fonts.display, fontSize: sizeOf(myth), lineHeight: 1.16, letterSpacing: -1, color: alpha(t.colors.text, mix(1, 0.5, strike)), paddingRight: 120 }}>
          <span
            style={{
              backgroundImage: `linear-gradient(${t.colors.negative}, ${t.colors.negative})`,
              backgroundSize: `${strike * 100}% 8px`,
              backgroundPosition: "0 56%",
              backgroundRepeat: "no-repeat",
              boxDecorationBreak: "clone",
              WebkitBoxDecorationBreak: "clone",
            }}
          >
            {myth}
          </span>
        </div>
        <div
          style={{
            position: "absolute",
            top: 34,
            right: 34,
            padding: "6px 18px",
            border: `5px solid ${t.colors.negative}`,
            borderRadius: 12,
            color: t.colors.negative,
            fontFamily: t.fonts.display,
            fontSize: 34,
            letterSpacing: 4,
            opacity: stamp,
            transform: `rotate(-10deg) scale(${mix(1.7, 1, stamp)})`,
          }}
        >
          {mythLabel}
        </div>
      </Glass>
      <Glass glow={lit} style={{ width: SAFE_W - 20, boxSizing: "border-box", padding: "46px 52px", display: "flex", flexDirection: "column", gap: 22, ...f.style }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <Tick size={56} color={t.colors.positive} p={prog(frame, b[1] + 8, 18)} ring />
          <Kicker color={t.colors.positive} style={{ fontSize: 28, letterSpacing: 8 }}>{factLabel}</Kicker>
        </div>
        <div style={{ fontFamily: t.fonts.display, fontSize: sizeOf(fact), lineHeight: 1.16, letterSpacing: -1, color: t.colors.text }}>{fact}</div>
      </Glass>
    </SafeArea>
  );
};

export const MythFact = definePiece(mythFact, MythFactScene);

// ---------------------------------------------------------------- Checklist (transparent overlay)

const ChecklistScene: React.FC<ChecklistProps & { beats?: number[] }> = ({ title, items, position = "top", beats }) => {
  const t = useTheme();
  const frame = useCurrentFrame();
  const { durationInFrames: total } = useVideoConfig();
  const list = items.slice(0, 5);
  const b = beatsFor(list.length, total, beats, 12);
  const { inP, outP } = life(frame, total, 18, 12);
  const rowH = 84;
  const top = topFor(position, (title ? 70 : 0) + list.length * rowH + 60);

  return (
    <div
      style={{
        position: "absolute",
        left: SAFE.left,
        top,
        width: SAFE_W,
        opacity: Math.min(inP, outP),
        filter: `blur(${(1 - inP) * 10}px)`,
        transform: `translateY(${(1 - inP) * -40 + (1 - outP) * -24}px)`,
      }}
    >
      <div style={{ padding: "30px 40px", borderRadius: t.radius, boxSizing: "border-box", ...overlayPanel(t) }}>
        {title ? <Kicker style={{ fontSize: 24, letterSpacing: 7, marginBottom: 14 }}>{title}</Kicker> : null}
        {list.map((it, i) => {
          const p = prog(frame, b[i], 14);
          const bad = it.ok === false;
          const col = bad ? t.colors.negative : t.colors.positive;
          return (
            <div key={i} style={{ height: rowH, display: "flex", alignItems: "center", gap: 26 }}>
              <div
                style={{
                  flex: "none",
                  width: 54,
                  height: 54,
                  borderRadius: 14,
                  boxSizing: "border-box",
                  border: `3px solid ${p > 0 ? col : alpha(t.colors.text, 0.3)}`,
                  background: alpha(col, 0.18 * p),
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  transform: `scale(${1 + 0.12 * Math.sin(Math.PI * p)})`,
                }}
              >
                {bad ? (
                  <svg width={34} height={34} viewBox="0 0 40 40">
                    <path d="M11 11l18 18M29 11L11 29" stroke={col} strokeWidth={5} strokeLinecap="round" opacity={p} />
                  </svg>
                ) : (
                  <Tick size={44} color={col} p={p} />
                )}
              </div>
              <div
                style={{
                  fontFamily: t.fonts.body,
                  fontSize: 36,
                  color: bad && p > 0.5 ? t.colors.muted : t.colors.text,
                  opacity: mix(0.55, 1, p),
                  textDecoration: bad && p > 0.5 ? "line-through" : "none",
                  textDecorationColor: t.colors.negative,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {it.text}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const Checklist = definePiece(checklist, ChecklistScene);

// ---------------------------------------------------------------- Floor Plan

const FloorPlanScene: React.FC<FloorPlanProps & { beats?: number[] }> = ({ title, area, cols = 10, rows = 9, rooms, beats }) => {
  const t = useTheme();
  const frame = useCurrentFrame();
  const { durationInFrames: total } = useVideoConfig();
  const b = beatsFor(Math.max(1, rooms.length), total, beats, 22);
  const card = reveal(frame, 0, 22, 50);
  const inner = SAFE_W - 20 - 88;
  const u = Math.min(inner / cols, 760 / rows);
  const sw = cols * u;
  const sh = rows * u;
  const outer = prog(frame, 6, 26, EASE_IN_OUT);
  const ar = reveal(frame, Math.round(total * 0.7), 20, 20);
  const ink = t.colors.text;
  const bx = rooms.length ? Math.min(...rooms.map((r) => r.x)) : 0;
  const by = rooms.length ? Math.min(...rooms.map((r) => r.y)) : 0;
  const bw = rooms.length ? Math.max(...rooms.map((r) => r.x + r.w)) - bx : 0;
  const bh = rooms.length ? Math.max(...rooms.map((r) => r.y + r.h)) - by : 0;

  return (
    <SafeArea>
      <Glass style={{ width: SAFE_W - 20, boxSizing: "border-box", padding: "40px 44px", display: "flex", flexDirection: "column", alignItems: "center", gap: 28, ...card.style }}>
        {title ? <Kicker style={{ alignSelf: "flex-start" }}>{title}</Kicker> : null}
        <svg width={sw} height={sh} viewBox={`-6 -6 ${sw + 12} ${sh + 12}`} style={{ overflow: "visible" }}>
          {Array.from({ length: cols + 1 }).map((_, i) => (
            <line key={`c${i}`} x1={i * u} y1={0} x2={i * u} y2={sh} stroke={alpha(ink, 0.05)} strokeWidth={1} />
          ))}
          {Array.from({ length: rows + 1 }).map((_, i) => (
            <line key={`r${i}`} x1={0} y1={i * u} x2={sw} y2={i * u} stroke={alpha(ink, 0.05)} strokeWidth={1} />
          ))}
          {rooms.map((r, i) => {
            const p = prog(frame, b[i], 18, EASE_IN_OUT);
            const lp = prog(frame, b[i] + 6, 14);
            const w = r.w * u;
            const h = r.h * u;
            const nSize = Math.min(30, (w - 16) / Math.max(3, r.name.length * 0.68));
            return (
              <g key={i}>
                <rect x={r.x * u} y={r.y * u} width={w} height={h} fill={r.highlight ? alpha(t.colors.accent, 0.24 * p) : alpha(ink, 0.03 * p)} />
                <rect x={r.x * u} y={r.y * u} width={w} height={h} fill="none" stroke={alpha(ink, 0.6)} strokeWidth={3} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} />
                <text x={r.x * u + w / 2} y={r.y * u + h / 2 - (r.size ? 6 : -8)} textAnchor="middle" fontFamily={t.fonts.body} fontSize={nSize} letterSpacing={2} fill={ink} opacity={lp} style={{ textTransform: "uppercase" }}>
                  {r.name.toUpperCase()}
                </text>
                {r.size ? (
                  <text x={r.x * u + w / 2} y={r.y * u + h / 2 + 28} textAnchor="middle" fontFamily={t.fonts.body} fontSize={Math.min(24, nSize * 0.85)} fill={t.colors.muted} opacity={lp}>
                    {r.size}
                  </text>
                ) : null}
              </g>
            );
          })}
          {rooms.length ? (
            <rect x={bx * u} y={by * u} width={bw * u} height={bh * u} fill="none" stroke={ink} strokeWidth={8} strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - outer} />
          ) : null}
        </svg>
        {area ? <div style={{ fontSize: 52, letterSpacing: -1, color: t.colors.accent, ...ar.style }}>{area}</div> : null}
      </Glass>
    </SafeArea>
  );
};

export const FloorPlan = definePiece(floorPlan, FloorPlanScene);

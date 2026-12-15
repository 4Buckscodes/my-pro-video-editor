import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import {
  beforeAfter,
  percentRing,
  quoteCard,
  timeline,
  type BeforeAfterProps,
  type PercentRingProps,
  type QuoteCardProps,
  type TimelineProps,
} from "../catalog.ts";
import { definePiece, fitSize } from "../system/definePiece";
import { beatsFor, EASE_IN_OUT, EASE_OUT, fmt, mix, prog, reveal } from "../system/motion";
import { SAFE_W, SafeArea } from "../system/safezone";
import { Glass, Kicker } from "../system/Stage";
import { alpha, useTheme } from "../system/theme";

const bare = (w: string) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

// ---------------------------------------------------------------- Quote Card

const QuoteCardScene: React.FC<QuoteCardProps & { beats?: number[] }> = ({ quote, author, role, highlight = [], beats }) => {
  const t = useTheme();
  const frame = useCurrentFrame();
  const { durationInFrames: total } = useVideoConfig();
  const b = beatsFor(2, total, beats, 6);
  const words = quote.split(/\s+/).filter(Boolean);
  const size = quote.length <= 36 ? 92 : quote.length <= 70 ? 78 : quote.length <= 110 ? 64 : 54;
  // words reveal between the quote beat and the author beat (or ~5 frames apart if that window is short)
  const span = Math.max(8, Math.min(Math.max(b[1] - b[0] - 6, 8), words.length * 5));
  const hl = new Set(highlight.map(bare));
  const mark = reveal(frame, 0, 24, 30);
  const rule = prog(frame, b[1], 22, EASE_IN_OUT);
  const by = reveal(frame, b[1] + 4, 22, 20);

  return (
    <SafeArea style={{ alignItems: "flex-start", padding: "0 30px", boxSizing: "border-box" }}>
      <div
        style={{
          fontFamily: t.fonts.serif ?? t.fonts.display,
          fontSize: 300,
          lineHeight: 0.62,
          height: 150,
          color: t.colors.accent,
          textShadow: `0 0 ${50 * t.glow}px ${alpha(t.colors.accent, 0.45)}`,
          ...mark.style,
        }}
      >
        “
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", columnGap: size * 0.26, rowGap: 4, maxWidth: SAFE_W - 60, marginTop: 24 }}>
        {words.map((w, i) => {
          const at = b[0] + (words.length > 1 ? (i * span) / (words.length - 1) : 0);
          const p = prog(frame, at, 16);
          const lit = hl.has(bare(w));
          return (
            <span
              key={i}
              style={{
                fontFamily: t.fonts.serif ?? t.fonts.display,
                fontSize: size * (t.fonts.serif ? 1.08 : 1),
                lineHeight: 1.14,
                letterSpacing: t.fonts.serif ? -0.5 : -1.5,
                color: lit ? t.colors.accent : t.colors.text,
                textShadow: lit ? `0 0 ${34 * t.glow * p}px ${alpha(t.colors.accent, 0.5)}` : "none",
                opacity: p,
                filter: `blur(${(1 - p) * 12}px)`,
                transform: `translateY(${(1 - p) * 26}px)`,
                display: "inline-block",
              }}
            >
              {w}
            </span>
          );
        })}
      </div>
      <div style={{ marginTop: 60, display: "flex", alignItems: "center", gap: 28 }}>
        <div style={{ width: 96 * rule, height: 3, background: t.colors.accent, boxShadow: `0 0 ${16 * t.glow}px ${alpha(t.colors.accent, 0.6)}` }} />
        <div style={{ display: "flex", flexDirection: "column", gap: 8, ...by.style }}>
          <div style={{ fontSize: 46, letterSpacing: -0.5, color: t.colors.text }}>{author}</div>
          {role ? (
            <Kicker color={t.colors.muted} style={{ fontSize: 26, letterSpacing: 6 }}>
              {role}
            </Kicker>
          ) : null}
        </div>
      </div>
    </SafeArea>
  );
};

export const QuoteCard = definePiece(quoteCard, QuoteCardScene);

// ---------------------------------------------------------------- Timeline

const TimelineScene: React.FC<TimelineProps & { beats?: number[] }> = ({ title, points, beats }) => {
  const t = useTheme();
  const frame = useCurrentFrame();
  const { durationInFrames: total } = useVideoConfig();
  const n = Math.max(1, points.length);
  const b = beatsFor(n, total, beats, 14);
  const rowH = Math.min(230, Math.floor(860 / n));
  const lineX = 60;
  const lineP = prog(frame, b[0] - 6, Math.max(12, b[n - 1] - b[0] + 14), EASE_IN_OUT);
  const head = reveal(frame, 0, 20, 20);
  const labelSize = fitSize(Math.max(...points.map((p) => p.label.length), 2), 280, 124, 0.8);

  return (
    <SafeArea>
      {title ? <Kicker style={{ ...head.style, marginBottom: 56 }}>{title}</Kicker> : null}
      <div style={{ position: "relative", width: SAFE_W - 20, height: rowH * n }}>
        {/* track + drawn line */}
        <div style={{ position: "absolute", left: lineX - 1.5, top: rowH / 2, width: 3, height: rowH * (n - 1), background: t.colors.edge }} />
        <div
          style={{
            position: "absolute",
            left: lineX - 2.5,
            top: rowH / 2,
            width: 5,
            height: rowH * (n - 1) * lineP,
            borderRadius: 3,
            background: `linear-gradient(180deg, ${t.colors.accent2}, ${t.colors.accent})`,
            boxShadow: `0 0 ${20 * t.glow}px ${alpha(t.colors.accent, 0.55)}`,
          }}
        />
        {points.map((pt, i) => {
          const p = prog(frame, b[i], 18);
          const hl = !!pt.highlight;
          const r = hl ? 30 : 20;
          return (
            <div key={i} style={{ position: "absolute", left: 0, top: i * rowH, height: rowH, width: "100%", display: "flex", alignItems: "center" }}>
              <div
                style={{
                  position: "absolute",
                  left: lineX - r,
                  top: rowH / 2 - r,
                  width: 2 * r,
                  height: 2 * r,
                  borderRadius: 999,
                  boxSizing: "border-box",
                  background: p > 0.4 ? (hl ? t.colors.accent : t.colors.text) : t.colors.bg,
                  border: `3px solid ${p > 0 ? t.colors.accent : t.colors.edge}`,
                  boxShadow: hl ? `0 0 ${50 * t.glow * p}px ${alpha(t.colors.accent, 0.8)}` : "none",
                  transform: `scale(${mix(0.5, 1, p)})`,
                }}
              />
              <div
                style={{
                  marginLeft: lineX + 64,
                  display: "flex",
                  alignItems: "center",
                  gap: 30,
                  opacity: p,
                  filter: `blur(${(1 - p) * 12}px)`,
                  transform: `translateX(${(1 - p) * 40}px)`,
                }}
              >
                <div
                  style={{
                    fontSize: labelSize * (hl ? 1.12 : 1),
                    lineHeight: 1,
                    letterSpacing: -3,
                    color: hl ? t.colors.accent : t.colors.text,
                    textShadow: hl ? `0 0 ${40 * t.glow * p}px ${alpha(t.colors.accent, 0.5)}` : "none",
                  }}
                >
                  {pt.label}
                </div>
                {pt.caption ? (
                  <div style={{ fontFamily: t.fonts.body, fontSize: 36, lineHeight: 1.15, color: hl ? t.colors.text : t.colors.muted, maxWidth: 400 }}>
                    {pt.caption}
                  </div>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </SafeArea>
  );
};

export const Timeline = definePiece(timeline, TimelineScene);

// ---------------------------------------------------------------- Before / After

const BeforeAfterScene: React.FC<BeforeAfterProps & { beats?: number[] }> = ({ title, before, after, beats }) => {
  const t = useTheme();
  const frame = useCurrentFrame();
  const { durationInFrames: total } = useVideoConfig();
  const b = beatsFor(2, total, beats, 10);
  const p0 = prog(frame, b[0], 22);
  const a = prog(frame, b[1], 26, EASE_OUT);
  const arrow = prog(frame, b[1] - 12, 14, EASE_IN_OUT);
  const head = reveal(frame, 0, 20, 20);
  const valueSize = fitSize(Math.max(before.value.length, after.value.length, 3), SAFE_W - 160, 150, 0.8);
  const panel: React.CSSProperties = { width: SAFE_W - 40, padding: "38px 52px", display: "flex", flexDirection: "column", gap: 10, boxSizing: "border-box" };

  return (
    <SafeArea style={{ gap: 22 }}>
      {title ? <Kicker style={{ ...head.style, marginBottom: 24 }}>{title}</Kicker> : null}
      <Glass
        style={{
          ...panel,
          opacity: p0 * mix(1, 0.55, a),
          filter: `blur(${(1 - p0) * 12}px)`,
          transform: `translateY(${(1 - p0) * 40}px) scale(${mix(1, 0.96, a)})`,
        }}
      >
        <Kicker color={t.colors.muted} style={{ fontSize: 28 }}>{before.label ?? "BEFORE"}</Kicker>
        <div style={{ fontSize: valueSize, lineHeight: 1.05, letterSpacing: -3, color: t.colors.text }}>{before.value}</div>
        {before.caption ? <div style={{ fontFamily: t.fonts.body, fontSize: 32, color: t.colors.muted }}>{before.caption}</div> : null}
      </Glass>
      <svg width={80} height={90} viewBox="0 0 80 90" style={{ overflow: "visible" }}>
        <path
          d="M40 4 L40 74 M14 50 L40 78 L66 50"
          fill="none"
          stroke={t.colors.accent}
          strokeWidth={7}
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={1}
          strokeDasharray="1 1"
          strokeDashoffset={1 - arrow}
          style={{ filter: `drop-shadow(0 0 ${12 * t.glow}px ${alpha(t.colors.accent, 0.7)})` }}
        />
      </svg>
      <div style={{ clipPath: `inset(0 ${(1 - a) * 100}% 0 0 round ${t.radius}px)`, opacity: a > 0 ? 1 : 0 }}>
        <Glass glow={a} style={{ ...panel, transform: `scale(${mix(0.97, 1, a)})` }}>
          <Kicker style={{ fontSize: 28 }}>{after.label ?? "AFTER"}</Kicker>
          <div
            style={{
              fontSize: valueSize,
              lineHeight: 1.05,
              letterSpacing: -3,
              color: t.colors.accent,
              textShadow: `0 0 ${46 * t.glow * a}px ${alpha(t.colors.accent, 0.5)}`,
            }}
          >
            {after.value}
          </div>
          {after.caption ? <div style={{ fontFamily: t.fonts.body, fontSize: 32, color: t.colors.text }}>{after.caption}</div> : null}
        </Glass>
      </div>
    </SafeArea>
  );
};

export const BeforeAfter = definePiece(beforeAfter, BeforeAfterScene);

// ---------------------------------------------------------------- Percent Ring

const PercentRingScene: React.FC<PercentRingProps & { beats?: number[] }> = ({ value, decimals = 0, label, sublabel, beats }) => {
  const t = useTheme();
  const frame = useCurrentFrame();
  const { durationInFrames: total } = useVideoConfig();
  // same window the catalog's tick/hit cues use
  const start = beats?.[0] ?? 8;
  const end = start + Math.round(Math.min(total * 0.45, 48));
  const c = prog(frame, start, end - start, EASE_OUT);
  const pct = Math.max(0, Math.min(100, value)) / 100;
  const R = 300;
  const SW = 40;
  const box = 2 * R + SW + 40;
  const circ = 2 * Math.PI * R;
  const land = prog(frame, end, 26);
  const pulse = frame >= end ? prog(frame, end, 30) : 0;
  const lab = reveal(frame, end - 6, 22, 24);
  const angle = -Math.PI / 2 + 2 * Math.PI * pct * c;
  const head = { x: box / 2 + R * Math.cos(angle), y: box / 2 + R * Math.sin(angle) };
  const gid = React.useId().replace(/:/g, "");

  return (
    <SafeArea>
      <div style={{ position: "relative", width: box, height: box, opacity: prog(frame, 0, 14) }}>
        <svg width={box} height={box} style={{ position: "absolute", inset: 0 }}>
          <defs>
            <linearGradient id={`pr${gid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={t.colors.accent2} />
              <stop offset="100%" stopColor={t.colors.accent} />
            </linearGradient>
          </defs>
          <circle cx={box / 2} cy={box / 2} r={R} fill="none" stroke={alpha(t.colors.text, 0.08)} strokeWidth={SW} />
          <circle
            cx={box / 2}
            cy={box / 2}
            r={R}
            fill="none"
            stroke={`url(#pr${gid})`}
            strokeWidth={SW}
            strokeLinecap="round"
            strokeDasharray={`${circ * pct * c} ${circ}`}
            transform={`rotate(-90 ${box / 2} ${box / 2})`}
            style={{ filter: `drop-shadow(0 0 ${22 * t.glow}px ${alpha(t.colors.accent, 0.6)})` }}
          />
          {c > 0.02 ? <circle cx={head.x} cy={head.y} r={SW * 0.42} fill="#FFFFFF" style={{ filter: `drop-shadow(0 0 ${20 * t.glow}px ${t.colors.accent})` }} /> : null}
          {pulse > 0 && pulse < 1 ? (
            <circle cx={box / 2} cy={box / 2} r={R * mix(1, 1.14, pulse)} fill="none" stroke={t.colors.accent} strokeWidth={3} opacity={1 - pulse} />
          ) : null}
        </svg>
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 190,
            letterSpacing: -6,
            color: t.colors.text,
            fontVariantNumeric: "tabular-nums",
            transform: `scale(${mix(1, 1.06, Math.sin(Math.PI * land) * 0.6)})`,
            textShadow: `0 0 ${50 * land * t.glow}px ${alpha(t.colors.accent, 0.5)}`,
          }}
        >
          {fmt(value * c, decimals)}
          <span style={{ fontSize: 96, marginLeft: 6, color: t.colors.accent }}>%</span>
        </div>
      </div>
      <div style={{ marginTop: 44, display: "flex", flexDirection: "column", alignItems: "center", gap: 16, ...lab.style }}>
        <Kicker color={t.colors.text} style={{ fontSize: 38, letterSpacing: 7, textAlign: "center" }}>
          {label}
        </Kicker>
        {sublabel ? <div style={{ fontFamily: t.fonts.body, fontSize: 34, color: t.colors.muted, textAlign: "center" }}>{sublabel}</div> : null}
      </div>
    </SafeArea>
  );
};

export const PercentRing = definePiece(percentRing, PercentRingScene);

import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { barChart, statCounter, type BarChartProps, type StatCounterProps } from "../catalog.ts";
import { definePiece, fitSize } from "../system/definePiece";
import { beatsFor, EASE_OUT, fmt, mix, prog, reveal } from "../system/motion";
import { SAFE_W, SafeArea } from "../system/safezone";
import { Kicker } from "../system/Stage";
import { alpha, useTheme } from "../system/theme";

// ---------------------------------------------------------------- Stat Counter

const StatCounterScene: React.FC<StatCounterProps & { beats?: number[] }> = ({
  value,
  from = 0,
  prefix = "",
  suffix = "",
  decimals = 0,
  label,
  sublabel,
  trend = "none",
  beats,
}) => {
  const t = useTheme();
  const frame = useCurrentFrame();
  const { durationInFrames: total } = useVideoConfig();
  // same window the catalog's tick/hit cues use
  const start = beats?.[0] ?? 8;
  const end = start + Math.round(Math.min(total * 0.4, 42));
  const c = prog(frame, start, end - start, EASE_OUT);
  const shown = `${prefix}${fmt(mix(from, value, c), decimals)}${suffix}`;
  const finalText = `${prefix}${fmt(value, decimals)}${suffix}`;
  const size = fitSize(finalText.length, 500, 190, 0.86); // Montserrat Black caps/digits ≈ 0.86 em wide

  const R = 330;
  const circ = 2 * Math.PI * R;
  const ring = prog(frame, 2, end - 2, EASE_OUT);
  const land = prog(frame, end, 26);
  const pulse = frame >= end ? prog(frame, end, 30) : 0;
  const lab = reveal(frame, end - 4, 22, 24);
  const trendUp = trend === "up";
  const trendColor = trendUp ? t.colors.positive : t.colors.negative;

  return (
    <SafeArea>
      <div style={{ position: "relative", width: 2 * R + 60, height: 2 * R + 60, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <svg width={2 * R + 60} height={2 * R + 60} style={{ position: "absolute", inset: 0, transform: "rotate(-90deg)" }}>
          <circle cx={R + 30} cy={R + 30} r={R} fill="none" stroke={t.colors.edge} strokeWidth={3} />
          <circle
            cx={R + 30}
            cy={R + 30}
            r={R}
            fill="none"
            stroke={t.colors.accent}
            strokeWidth={6}
            strokeLinecap="round"
            strokeDasharray={`${circ * 0.78 * ring} ${circ}`}
            style={{ filter: `drop-shadow(0 0 ${18 * t.glow}px ${alpha(t.colors.accent, 0.7)})` }}
          />
          {pulse > 0 && pulse < 1 ? (
            <circle cx={R + 30} cy={R + 30} r={R * mix(1, 1.12, pulse)} fill="none" stroke={t.colors.accent} strokeWidth={2} opacity={1 - pulse} />
          ) : null}
        </svg>
        <div
          style={{
            fontSize: size,
            letterSpacing: -4,
            color: t.colors.text,
            fontVariantNumeric: "tabular-nums",
            opacity: prog(frame, start - 4, 10),
            transform: `scale(${mix(1, 1.06, Math.sin(Math.PI * land) * 0.6)})`,
            textShadow: `0 0 ${50 * land * t.glow}px ${alpha(t.colors.accent, 0.5)}`,
          }}
        >
          {shown}
        </div>
      </div>
      <div style={{ marginTop: 40, display: "flex", flexDirection: "column", alignItems: "center", gap: 18, ...lab.style }}>
        <Kicker color={t.colors.text} style={{ fontSize: 38, letterSpacing: 7, textAlign: "center" }}>
          {label}
        </Kicker>
        {sublabel ? <div style={{ fontFamily: t.fonts.body, fontSize: 32, color: t.colors.muted }}>{sublabel}</div> : null}
        {trend !== "none" ? (
          <div
            style={{
              marginTop: 8,
              fontFamily: t.fonts.body,
              fontSize: 30,
              color: trendColor,
              border: `1.5px solid ${alpha(trendColor, 0.5)}`,
              background: alpha(trendColor, 0.1),
              padding: "10px 26px",
              borderRadius: 999,
              letterSpacing: 3,
            }}
          >
            {trendUp ? "▲ RISING" : "▼ FALLING"}
          </div>
        ) : null}
      </div>
    </SafeArea>
  );
};

export const StatCounter = definePiece(statCounter, StatCounterScene);

// ---------------------------------------------------------------- Bar Chart

const BarChartScene: React.FC<BarChartProps & { beats?: number[] }> = ({ title, unit = "", suffix = "", bars, beats }) => {
  const t = useTheme();
  const frame = useCurrentFrame();
  const { durationInFrames: total } = useVideoConfig();
  const list = bars.slice(0, 6);
  const b = beatsFor(list.length, total, beats, 16);
  const max = Math.max(...list.map((x) => x.value), 1);
  const chartH = 700;
  const maxBarH = 560;
  const gap = list.length > 4 ? 26 : 40;
  const barW = (SAFE_W - gap * (list.length - 1)) / list.length;
  const valueSize = fitSize(`${unit}${fmt(max)}${suffix}`.length, barW + gap - 6, 46, 0.66);
  const head = reveal(frame, 0, 20, 20);

  return (
    <SafeArea style={{ justifyContent: "center", gap: 60 }}>
      <Kicker style={head.style}>{title}</Kicker>
      <div style={{ position: "relative", width: SAFE_W, height: chartH }}>
        {[0.25, 0.5, 0.75, 1].map((g) => (
          <div
            key={g}
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 70 + maxBarH * g,
              height: 1,
              background: alpha("#FFFFFF", 0.06),
              opacity: prog(frame, 4, 20),
            }}
          />
        ))}
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 70, height: 2, background: t.colors.edge, transform: `scaleX(${prog(frame, 0, 24)})` }} />
        {list.map((bar, i) => {
          const p = prog(frame, b[i], 28, EASE_OUT);
          const h = (bar.value / max) * maxBarH * p;
          const hl = !!bar.highlight;
          const glow = hl ? prog(frame, b[i] + 10, 20) : 0;
          return (
            <div key={i} style={{ position: "absolute", bottom: 0, left: i * (barW + gap), width: barW, height: chartH }}>
              <div
                style={{
                  position: "absolute",
                  bottom: 70 + h + 14,
                  width: "100%",
                  textAlign: "center",
                  fontSize: valueSize,
                  color: hl ? t.colors.accent : t.colors.text,
                  opacity: prog(frame, b[i] + 4, 12),
                  fontVariantNumeric: "tabular-nums",
                  letterSpacing: -1,
                  whiteSpace: "nowrap",
                }}
              >
                {unit}
                {fmt(bar.value * p)}
                {suffix}
              </div>
              <div
                style={{
                  position: "absolute",
                  bottom: 70,
                  width: "100%",
                  height: h,
                  borderRadius: `${Math.min(18, t.radius)}px ${Math.min(18, t.radius)}px 4px 4px`,
                  background: hl
                    ? `linear-gradient(180deg, ${t.colors.accent} 0%, ${alpha(t.colors.accent, 0.35)} 100%)`
                    : `linear-gradient(180deg, rgba(255,255,255,0.24) 0%, rgba(255,255,255,0.05) 100%)`,
                  border: hl ? "none" : `1.5px solid ${t.colors.edge}`,
                  boxShadow: hl ? `0 0 ${70 * glow * t.glow}px ${alpha(t.colors.accent, 0.55)}` : "none",
                }}
              />
              <div
                style={{
                  position: "absolute",
                  bottom: 16,
                  width: "100%",
                  textAlign: "center",
                  fontFamily: t.fonts.body,
                  fontSize: 30,
                  color: hl ? t.colors.text : t.colors.muted,
                  opacity: prog(frame, b[i], 14),
                  letterSpacing: 2,
                }}
              >
                {bar.label}
              </div>
            </div>
          );
        })}
      </div>
    </SafeArea>
  );
};

export const BarChart = definePiece(barChart, BarChartScene);

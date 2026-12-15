import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { flywheel, kpiRow, lineChart, type FlywheelProps, type KpiRowProps, type LineChartProps } from "../catalog.ts";
import { definePiece, fitSize } from "../system/definePiece";
import { beatsFor, EASE_IN_OUT, EASE_OUT, fmt, mix, prog, reveal } from "../system/motion";
import { SAFE_W, SafeArea } from "../system/safezone";
import { Glass, Kicker } from "../system/Stage";
import { alpha, useTheme } from "../system/theme";

// ---------------------------------------------------------------- Line Chart

const LineChartScene: React.FC<LineChartProps & { beats?: number[] }> = ({ title, unit = "", suffix = "", points, beats }) => {
  const t = useTheme();
  const frame = useCurrentFrame();
  const { durationInFrames: total } = useVideoConfig();
  const n = Math.max(2, points.length);
  const b = beatsFor(n, total, beats, 14);
  const CW = SAFE_W - 20;
  const CH = 640;
  const padX = 70;
  const padTop = 110;
  const padBot = 90;
  const vals = points.map((p) => p.value);
  const vmax = Math.max(...vals);
  const vmin = Math.min(...vals);
  const span = vmax - vmin || Math.max(1, vmax);
  const lo = Math.max(0, vmin - span * 0.35);
  const hi = vmax + span * 0.12;
  const xs = points.map((_, i) => padX + (i * (CW - 2 * padX)) / (n - 1));
  const ys = points.map((p) => padTop + (1 - (p.value - lo) / (hi - lo)) * (CH - padTop - padBot));
  const line = xs.map((x, i) => `${i ? "L" : "M"}${x.toFixed(1)} ${ys[i].toFixed(1)}`).join(" ");
  const area = `${line} L${xs[n - 1]} ${CH - padBot} L${xs[0]} ${CH - padBot} Z`;
  // reveal is a clip that reaches each point's x exactly on its beat
  const clipX = interpolate(frame, [b[0] - 10, ...b], [xs[0] - 10, ...xs], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE_IN_OUT });
  const head = reveal(frame, 0, 20, 20);
  const last = prog(frame, b[n - 1], 24);
  const f = (v: number) => `${unit}${fmt(v, v % 1 ? 1 : 0)}${suffix}`;
  const gid = React.useId().replace(/:/g, "");

  return (
    <SafeArea>
      {title ? <Kicker style={{ ...head.style, marginBottom: 30 }}>{title}</Kicker> : null}
      <svg width={CW} height={CH} style={{ overflow: "visible", opacity: prog(frame, 0, 14) }}>
        <defs>
          <linearGradient id={`la${gid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={t.colors.accent} stopOpacity={0.38} />
            <stop offset="100%" stopColor={t.colors.accent} stopOpacity={0} />
          </linearGradient>
          <clipPath id={`lc${gid}`}>
            <rect x={0} y={0} width={Math.max(0, clipX)} height={CH} />
          </clipPath>
        </defs>
        {[0, 1, 2, 3].map((k) => {
          const y = padTop + (k * (CH - padTop - padBot)) / 3;
          return <line key={k} x1={padX - 30} x2={CW - padX + 30} y1={y} y2={y} stroke={t.colors.edge} strokeWidth={1} strokeDasharray="4 10" />;
        })}
        <g clipPath={`url(#lc${gid})`}>
          <path d={area} fill={`url(#la${gid})`} />
          <path
            d={line}
            fill="none"
            stroke={t.colors.accent}
            strokeWidth={7}
            strokeLinejoin="round"
            strokeLinecap="round"
            style={{ filter: `drop-shadow(0 0 ${16 * t.glow}px ${alpha(t.colors.accent, 0.7)})` }}
          />
        </g>
        {points.map((p, i) => {
          const d = prog(frame, b[i], 14);
          const isLast = i === n - 1;
          return (
            <g key={i} opacity={d}>
              <circle cx={xs[i]} cy={ys[i]} r={isLast ? 16 : 11} fill={isLast ? t.colors.accent : t.colors.text} stroke={t.colors.bg} strokeWidth={4} />
              {!isLast ? (
                <text x={xs[i]} y={ys[i] - 30} textAnchor="middle" fontFamily={t.fonts.body} fontSize={28} fill={t.colors.muted}>
                  {f(p.value)}
                </text>
              ) : null}
              <text x={xs[i]} y={CH - padBot + 52} textAnchor="middle" fontFamily={t.fonts.body} fontSize={28} fill={isLast ? t.colors.text : t.colors.muted}>
                {p.label}
              </text>
            </g>
          );
        })}
        {/* call-out on the last value */}
        <g opacity={last} transform={`translate(${xs[n - 1]} ${ys[n - 1] - 64}) scale(${mix(0.7, 1, last)})`}>
          <rect x={-120} y={-58} width={240} height={84} rx={20} fill={t.colors.accent} style={{ filter: `drop-shadow(0 0 ${24 * t.glow}px ${alpha(t.colors.accent, 0.6)})` }} />
          <text x={0} y={2} textAnchor="middle" fontFamily={t.fonts.display} fontSize={fitSize(f(points[n - 1].value).length, 210, 52, 0.8)} fill={t.colors.bg}>
            {f(points[n - 1].value)}
          </text>
        </g>
      </svg>
    </SafeArea>
  );
};

export const LineChart = definePiece(lineChart, LineChartScene);

// ---------------------------------------------------------------- KPI Row

const KpiRowScene: React.FC<KpiRowProps & { beats?: number[] }> = ({ title, items, beats }) => {
  const t = useTheme();
  const frame = useCurrentFrame();
  const { durationInFrames: total } = useVideoConfig();
  const n = items.length;
  const b = beatsFor(n, total, beats, 12);
  const grid = n === 4;
  const gap = 24;
  const tileW = grid ? (SAFE_W - 20 - gap) / 2 : SAFE_W - 20;
  const longest = Math.max(...items.map((i) => i.value.length), 3);
  const valueSize = fitSize(longest, tileW - 90, grid ? 110 : 130, 0.8);
  const head = reveal(frame, 0, 20, 20);

  return (
    <SafeArea>
      {title ? <Kicker style={{ ...head.style, marginBottom: 44, textAlign: "center" }}>{title}</Kicker> : null}
      <div style={{ display: "flex", flexWrap: "wrap", gap, width: SAFE_W - 20 }}>
        {items.map((it, i) => {
          const p = prog(frame, b[i], 20, EASE_OUT);
          const hl = !!it.highlight;
          return (
            <Glass
              key={i}
              glow={hl ? p : 0}
              style={{
                width: tileW,
                boxSizing: "border-box",
                padding: grid ? "34px 36px" : "30px 44px",
                display: "flex",
                flexDirection: "column",
                gap: 8,
                opacity: p,
                filter: `blur(${(1 - p) * 12}px)`,
                transform: `translateY(${(1 - p) * 40}px) scale(${mix(0.94, 1, p)})`,
              }}
            >
              <Kicker color={hl ? t.colors.accent : t.colors.muted} style={{ fontSize: 24, letterSpacing: 6 }}>
                {it.label}
              </Kicker>
              <div
                style={{
                  fontSize: valueSize,
                  lineHeight: 1.05,
                  letterSpacing: -3,
                  color: hl ? t.colors.accent : t.colors.text,
                  textShadow: hl ? `0 0 ${40 * t.glow * p}px ${alpha(t.colors.accent, 0.5)}` : "none",
                }}
              >
                {it.value}
              </div>
              {it.sub ? <div style={{ fontFamily: t.fonts.body, fontSize: 28, color: t.colors.muted }}>{it.sub}</div> : null}
            </Glass>
          );
        })}
      </div>
    </SafeArea>
  );
};

export const KpiRow = definePiece(kpiRow, KpiRowScene);

// ---------------------------------------------------------------- Flywheel

const FlywheelScene: React.FC<FlywheelProps & { beats?: number[] }> = ({ title, center, steps, beats }) => {
  const t = useTheme();
  const frame = useCurrentFrame();
  const { durationInFrames: total } = useVideoConfig();
  const n = steps.length;
  const b = beatsFor(Math.max(1, n), total, beats, 14);
  const R = 255;
  const box = 2 * R + 300;
  const c = box / 2;
  const rot = frame * 0.22; // degrees: slow, weighty turn
  const ring = prog(frame, 0, 30, EASE_IN_OUT);
  const core = prog(frame, 6, 26, EASE_OUT);
  const head = reveal(frame, 0, 20, 20);
  // size by the longest word and let the phrase wrap ("RIPPLE / EFFECT"); bigger when no stage pills surround it
  const coreSize = fitSize(Math.max(...center.split(/\s+/).map((w) => w.length), 3), 320, n ? 74 : 96, 0.8);
  const circ = 2 * Math.PI * R;
  const pos = (i: number) => {
    const a = ((-90 + (i * 360) / Math.max(1, n) + rot) * Math.PI) / 180;
    return { x: c + R * Math.cos(a), y: c + R * Math.sin(a), a };
  };

  return (
    <SafeArea>
      {title ? <Kicker style={{ ...head.style, marginBottom: 10 }}>{title}</Kicker> : null}
      <div style={{ position: "relative", width: box, height: box }}>
        <svg width={box} height={box} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          <circle cx={c} cy={c} r={R} fill="none" stroke={t.colors.edge} strokeWidth={2} />
          <circle
            cx={c}
            cy={c}
            r={R}
            fill="none"
            stroke={t.colors.accent}
            strokeWidth={5}
            strokeLinecap="round"
            strokeDasharray={`${circ * 0.18} ${circ * 0.07}`}
            strokeDashoffset={-((frame * 2.2) % circ)}
            opacity={0.85 * ring}
            transform={`rotate(-90 ${c} ${c})`}
            style={{ filter: `drop-shadow(0 0 ${14 * t.glow}px ${alpha(t.colors.accent, 0.6)})` }}
          />
          {/* chevrons between stages (or orbiting sparks when there are no stages) */}
          {Array.from({ length: Math.max(3, n) }).map((_, i) => {
            const a = -90 + ((i + 0.5) * 360) / Math.max(3, n) + rot;
            const r = (a * Math.PI) / 180;
            const x = c + R * Math.cos(r);
            const y = c + R * Math.sin(r);
            return (
              <g key={i} transform={`translate(${x} ${y}) rotate(${a + 90})`} opacity={ring}>
                <path d="M-12 -10 L4 0 L-12 10" fill="none" stroke={t.colors.accent} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
              </g>
            );
          })}
        </svg>
        {/* core */}
        <div
          style={{
            position: "absolute",
            left: c - 190,
            top: c - 190,
            width: 380,
            height: 380,
            borderRadius: 999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            background: `radial-gradient(circle, ${alpha(t.colors.accent, 0.22)} 0%, ${alpha(t.colors.accent, 0.04)} 60%, transparent 72%)`,
            fontSize: coreSize,
            letterSpacing: -2,
            color: t.colors.text,
            opacity: core,
            transform: `scale(${mix(0.8, 1, core) * (1 + 0.025 * Math.sin(frame / 9))})`,
            textShadow: `0 0 ${36 * t.glow}px ${alpha(t.colors.accent, 0.55)}`,
          }}
        >
          {center}
        </div>
        {steps.map((s, i) => {
          const p = prog(frame, b[i], 18);
          const { x, y } = pos(i);
          const size = fitSize(s.length, 210, 40, 0.7);
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: x,
                top: y,
                transform: `translate(-50%, -50%) scale(${mix(0.6, 1, p)})`,
                opacity: mix(0.25, 1, p),
                padding: "16px 26px",
                maxWidth: 250,
                borderRadius: 999,
                whiteSpace: "nowrap",
                fontSize: size,
                letterSpacing: -0.5,
                color: p > 0.5 ? t.colors.bg : t.colors.text,
                background: p > 0.5 ? t.colors.accent : alpha(t.colors.bg2, 0.95),
                border: `1.5px solid ${p > 0.5 ? t.colors.accent : t.colors.edge}`,
                boxShadow: p > 0.5 ? `0 0 ${30 * t.glow}px ${alpha(t.colors.accent, 0.55)}` : "0 10px 30px rgba(0,0,0,0.5)",
              }}
            >
              {s}
            </div>
          );
        })}
      </div>
    </SafeArea>
  );
};

export const Flywheel = definePiece(flywheel, FlywheelScene);

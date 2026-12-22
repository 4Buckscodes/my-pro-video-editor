import React from "react";
import { Img, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { callout, endCard, type CalloutProps, type EndCardProps } from "../catalog.ts";
import { definePiece, fitSize } from "../system/definePiece";
import { beatsFor, EASE_IN_OUT, life, mix, prog, reveal } from "../system/motion";
import { H, SAFE, SAFE_W, SafeArea } from "../system/safezone";
import { Kicker } from "../system/Stage";
import { alpha, panelStyle, useTheme } from "../system/theme";

// ---------------------------------------------------------------- Callout (transparent overlay)

const CalloutScene: React.FC<CalloutProps> = ({ text, note, position = "top", mark = "underline" }) => {
  const t = useTheme();
  const frame = useCurrentFrame();
  const { durationInFrames: total } = useVideoConfig();
  const { inP, outP } = life(frame, total, 16, 10);
  const draw = prog(frame, 8, 18, EASE_IN_OUT);
  const size = fitSize(text.length, SAFE_W - 120, 104, 0.8);
  const top =
    typeof position === "number"
      ? Math.min(Math.max(position, SAFE.top), H - SAFE.bottom - 260)
      : position === "top"
        ? SAFE.top + 50
        : 760;
  // estimated text width for the hand-drawn mark (Montserrat Black caps ≈ 0.78 em)
  const tw = Math.min(SAFE_W - 120, text.length * size * 0.78);

  return (
    <div
      style={{
        position: "absolute",
        left: SAFE.left,
        top,
        width: SAFE_W,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        opacity: Math.min(inP, outP),
        filter: `blur(${(1 - inP) * 10}px)`,
        transform: `translateY(${(1 - inP) * -30 + (1 - outP) * -20}px) scale(${mix(1.08, 1, inP)})`,
      }}
    >
      <div
        style={{
          position: "relative",
          padding: "26px 48px 38px",
          borderRadius: t.radius + 8,
          ...panelStyle(t, {
            background: `linear-gradient(160deg, ${alpha(t.colors.bg2, 0.9)}, ${alpha(t.colors.bg, 0.86)})`,
            border: `1.5px solid ${t.colors.edge}`,
            boxShadow: "0 24px 60px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.14)",
          }),
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 6,
        }}
      >
        {note ? (
          <Kicker color={t.colors.muted} style={{ fontSize: 24, letterSpacing: 6, opacity: prog(frame, 6, 14) }}>
            {note}
          </Kicker>
        ) : null}
        <div style={{ position: "relative", fontSize: size, lineHeight: 1.05, letterSpacing: -2, color: t.colors.text, whiteSpace: "nowrap" }}>
          {text}
          <svg
            width={tw + 40}
            height={mark === "circle" ? size * 1.5 : 40}
            viewBox={mark === "circle" ? `0 0 ${tw + 40} ${size * 1.5}` : `0 0 ${tw + 40} 40`}
            style={{
              position: "absolute",
              left: -20,
              top: mark === "circle" ? -size * 0.22 : size * 0.98,
              overflow: "visible",
              filter: `drop-shadow(0 0 ${10 * t.glow}px ${alpha(t.colors.accent, 0.7)})`,
            }}
          >
            {mark === "circle" ? (
              <ellipse
                cx={(tw + 40) / 2}
                cy={size * 0.75}
                rx={(tw + 40) / 2}
                ry={size * 0.72}
                fill="none"
                stroke={t.colors.accent}
                strokeWidth={6}
                pathLength={1}
                strokeDasharray="1 1"
                strokeDashoffset={1 - draw}
                transform={`rotate(-3 ${(tw + 40) / 2} ${size * 0.75})`}
              />
            ) : (
              <path
                d={`M 6 22 C ${tw * 0.3} 6, ${tw * 0.6} 34, ${tw + 34} 14`}
                fill="none"
                stroke={t.colors.accent}
                strokeWidth={9}
                strokeLinecap="round"
                pathLength={1}
                strokeDasharray="1 1"
                strokeDashoffset={1 - draw}
              />
            )}
          </svg>
        </div>
      </div>
    </div>
  );
};

export const Callout = definePiece(callout, CalloutScene);

// ---------------------------------------------------------------- End Card

const EndCardScene: React.FC<EndCardProps & { beats?: number[] }> = ({ name, role, cta, sub, avatar, actions = [], handle, beats }) => {
  const t = useTheme();
  const frame = useCurrentFrame();
  const { durationInFrames: total } = useVideoConfig();
  const b = beatsFor(2, total, beats, 8);
  const av = reveal(frame, 0, 24, 30);
  const nm = reveal(frame, b[0], 22, 24);
  const btn = prog(frame, b[1], 22);
  const sweep = prog(frame, b[1] + 14, 26, EASE_IN_OUT);
  const pulse = frame > b[1] + 20 ? 0.5 + 0.5 * Math.sin(((frame - b[1] - 20) / 30) * Math.PI * 2 * 0.8) : 0;
  const ring = prog(frame, 4, 36, EASE_IN_OUT);
  const initials = name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  const ctaSize = fitSize(cta.length, SAFE_W - 200, 64, 0.8);
  const D = 300;
  const hd = prog(frame, b[1] + 12, 16);

  return (
    <SafeArea style={{ gap: 0 }}>
      <div style={{ position: "relative", width: D + 40, height: D + 40, display: "flex", alignItems: "center", justifyContent: "center", ...av.style }}>
        <svg width={D + 40} height={D + 40} style={{ position: "absolute", inset: 0, transform: "rotate(-90deg)" }}>
          <circle
            cx={(D + 40) / 2}
            cy={(D + 40) / 2}
            r={D / 2 + 12}
            fill="none"
            stroke={t.colors.accent}
            strokeWidth={5}
            strokeLinecap="round"
            strokeDasharray={`${2 * Math.PI * (D / 2 + 12) * ring} 9999`}
            style={{ filter: `drop-shadow(0 0 ${18 * t.glow}px ${alpha(t.colors.accent, 0.7)})` }}
          />
        </svg>
        <div
          style={{
            width: D,
            height: D,
            borderRadius: 999,
            overflow: "hidden",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: `linear-gradient(140deg, ${t.colors.accent} 0%, ${t.colors.accent2} 100%)`,
            fontSize: 120,
            letterSpacing: -4,
            color: t.colors.bg,
          }}
        >
          {avatar ? <Img src={staticFile(avatar)} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : initials}
        </div>
      </div>
      <div style={{ marginTop: 44, display: "flex", flexDirection: "column", alignItems: "center", gap: 12, ...nm.style }}>
        <div style={{ fontSize: fitSize(name.length, SAFE_W - 40, 92, 0.78), letterSpacing: -2, color: t.colors.text, textAlign: "center" }}>{name}</div>
        {role ? <Kicker style={{ fontSize: 30, letterSpacing: 8 }}>{role}</Kicker> : null}
      </div>
      <div
        style={{
          position: "relative",
          marginTop: 64,
          padding: "30px 64px",
          borderRadius: 999,
          overflow: "hidden",
          background: `linear-gradient(140deg, ${t.colors.accent}, ${alpha(t.colors.accent, 0.82)})`,
          color: t.colors.bg,
          fontSize: ctaSize,
          letterSpacing: -1,
          whiteSpace: "nowrap",
          opacity: btn,
          transform: `translateY(${(1 - btn) * 40}px) scale(${mix(0.9, 1, btn) * mix(1, 1.035, pulse)})`,
          boxShadow: `0 20px 50px rgba(0,0,0,0.5), 0 0 ${mix(30, 70, pulse) * t.glow * btn}px ${alpha(t.colors.accent, 0.55)}`,
        }}
      >
        {cta}
        <div
          style={{
            position: "absolute",
            top: -30,
            bottom: -30,
            width: 140,
            left: `${mix(-30, 130, sweep)}%`,
            background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.55), transparent)",
            transform: "skewX(-18deg)",
          }}
        />
      </div>
      {handle ? (
        <div
          style={{
            marginTop: 28,
            display: "flex",
            alignItems: "center",
            gap: 14,
            fontFamily: t.fonts.body,
            fontSize: 42,
            letterSpacing: 1,
            color: t.colors.text,
            opacity: hd,
            transform: `translateY(${(1 - hd) * 14}px)`,
          }}
        >
          <span style={{ width: 10, height: 10, borderRadius: 999, background: t.colors.accent, boxShadow: `0 0 16px ${alpha(t.colors.accent, 0.8)}` }} />
          {handle}
        </div>
      ) : null}
      {sub ? (
        <div style={{ marginTop: 30, fontFamily: t.fonts.body, fontSize: 32, color: t.colors.muted, textAlign: "center", opacity: prog(frame, b[1] + 10, 18) }}>
          {sub}
        </div>
      ) : null}
      {actions.length ? (
        <div style={{ marginTop: 40, display: "flex", gap: 18 }}>
          {actions.slice(0, 3).map((a, i) => {
            const p = prog(frame, b[1] + 16 + i * 5, 16);
            return (
              <div
                key={i}
                style={{
                  fontFamily: t.fonts.body,
                  fontSize: 24,
                  letterSpacing: 4,
                  color: t.colors.text,
                  padding: "12px 26px",
                  borderRadius: 999,
                  border: `1.5px solid ${t.colors.edge}`,
                  background: t.colors.surface,
                  opacity: p,
                  transform: `translateY(${(1 - p) * 16}px)`,
                }}
              >
                {a}
              </div>
            );
          })}
        </div>
      ) : null}
    </SafeArea>
  );
};

export const EndCard = definePiece(endCard, EndCardScene);

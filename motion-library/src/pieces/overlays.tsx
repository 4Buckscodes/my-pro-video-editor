import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { lowerThird, pipCard, pipGeometry, toolCard, type LowerThirdProps, type PipCardProps, type ToolCardProps } from "../catalog.ts";
import { definePiece, fitSize } from "../system/definePiece";
import { EASE_IN_OUT, EASE_OUT, life, mix, prog } from "../system/motion";
import { H, SAFE, SAFE_W } from "../system/safezone";
import { alpha, panelStyle, useTheme } from "../system/theme";

// Overlays export as alpha, so CSS cannot blur the footage. By default they use a dark tinted fill; with `glass` they turn
// see-through (panelStyle) and the compositor blurs the footage behind them.

// ---------------------------------------------------------------- Tool Card

const ToolCardScene: React.FC<ToolCardProps> = ({ name, tagline, glyph, position = "top" }) => {
  const t = useTheme();
  const frame = useCurrentFrame();
  const { durationInFrames: total } = useVideoConfig();
  const { inP, outP } = life(frame, total, 22, 12);
  const sweep = prog(frame, 14, 22, EASE_IN_OUT);
  const nameSize = fitSize(name.length, 520, 70, 0.64);
  const top =
    typeof position === "number"
      ? Math.min(Math.max(position, SAFE.top), H - SAFE.bottom - 220)
      : position === "top"
        ? SAFE.top + 40
        : 760;
  const mono = (glyph ?? name.slice(0, 2)).slice(0, 3);

  return (
    <div
      style={{
        position: "absolute",
        left: SAFE.left,
        top,
        width: SAFE_W,
        display: "flex",
        justifyContent: "center",
        opacity: Math.min(inP, outP),
        filter: `blur(${(1 - inP) * 12}px)`,
        transform: `translateY(${(1 - inP) * -50 + (1 - outP) * -30}px) scale(${mix(0.94, 1, inP)})`,
      }}
    >
      <div
        style={{
          position: "relative",
          display: "flex",
          alignItems: "center",
          gap: 34,
          padding: "30px 46px 30px 30px",
          borderRadius: t.radius + 6,
          ...panelStyle(t, {
            background: `linear-gradient(160deg, ${alpha(t.colors.bg2, 0.92)}, ${alpha(t.colors.bg, 0.88)})`,
            border: `1.5px solid ${t.colors.edge}`,
            boxShadow: `0 30px 70px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.15), 0 0 ${40 * t.glow * sweep * (1 - sweep) * 4}px ${alpha(t.colors.accent, 0.35)}`,
          }),
          overflow: "hidden",
          maxWidth: SAFE_W,
        }}
      >
        <div
          style={{
            flex: "none",
            width: 140,
            height: 140,
            borderRadius: t.radius,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: mono.length > 2 ? 48 : 62,
            letterSpacing: -2,
            color: t.colors.bg,
            background: `linear-gradient(140deg, ${t.colors.accent} 0%, ${t.colors.accent2} 100%)`,
            boxShadow: `0 0 ${30 * t.glow}px ${alpha(t.colors.accent, 0.45)}`,
          }}
        >
          {mono}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10, minWidth: 0 }}>
          <div style={{ fontSize: nameSize, letterSpacing: -1.5, color: t.colors.text, whiteSpace: "nowrap" }}>{name}</div>
          {tagline ? (
            <div style={{ fontFamily: t.fonts.body, fontSize: 30, color: t.colors.muted, opacity: prog(frame, 10, 18), maxWidth: 520 }}>
              {tagline}
            </div>
          ) : null}
        </div>
        {/* light glint across the card */}
        <div
          style={{
            position: "absolute",
            top: -40,
            bottom: -40,
            width: 160,
            left: mix(-220, 900, sweep),
            background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.16), transparent)",
            transform: "skewX(-18deg)",
          }}
        />
      </div>
    </div>
  );
};

export const ToolCard = definePiece(toolCard, ToolCardScene);

// ---------------------------------------------------------------- Lower Third

const LowerThirdScene: React.FC<LowerThirdProps> = ({ name, role }) => {
  const t = useTheme();
  const frame = useCurrentFrame();
  const { durationInFrames: total } = useVideoConfig();
  const out = 1 - prog(frame, total - 14, 14, EASE_IN_OUT);
  const bar = prog(frame, 0, 18, EASE_OUT);
  const wipe = prog(frame, 8, 24, EASE_OUT);
  const roleP = prog(frame, 18, 20);
  const plate = prog(frame, 4, 26, EASE_OUT);
  const nameSize = fitSize(name.length, 720, 76, 0.66);
  const height = 190;

  return (
    <div
      style={{
        position: "absolute",
        left: SAFE.left - 20,
        bottom: SAFE.bottom + 30,
        height,
        width: SAFE_W + 20,
        opacity: out,
        transform: `translateX(${(1 - out) * -40}px)`,
      }}
    >
      {/* dark plate fades out to the right so it never boxes the face */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          // a glass panel has a visible edge, so it hugs the text instead of running the full width
          ...(t.glass ? { right: "auto", width: Math.min(SAFE_W + 20, Math.max(name.length * nameSize * 0.56, role.length * 27) + 110) } : {}),
          borderRadius: t.radius,
          boxSizing: "border-box",
          ...panelStyle(t, {
            background: `linear-gradient(90deg, ${alpha(t.colors.bg, 0.85)} 0%, ${alpha(t.colors.bg, 0.6)} 55%, transparent 100%)`,
          }),
          clipPath: `inset(0 ${(1 - plate) * 100}% 0 0)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 26,
          top: (height - 130) / 2 + 65 * (1 - bar),
          width: 6,
          height: 130 * bar,
          borderRadius: 3,
          background: t.colors.accent,
          boxShadow: `0 0 ${20 * t.glow}px ${alpha(t.colors.accent, 0.8)}`,
        }}
      />
      <div style={{ position: "absolute", left: 60, top: 0, bottom: 0, display: "flex", flexDirection: "column", justifyContent: "center", gap: 10 }}>
        <div style={{ fontSize: nameSize, letterSpacing: -1.5, color: t.colors.text, whiteSpace: "nowrap", clipPath: `inset(-10% ${(1 - wipe) * 100}% -10% 0)` }}>
          {name}
        </div>
        <div
          style={{
            fontFamily: t.fonts.body,
            fontSize: 30,
            letterSpacing: 6,
            textTransform: "uppercase",
            color: t.colors.accent,
            opacity: roleP,
            transform: `translateY(${(1 - roleP) * 12}px)`,
          }}
        >
          {role}
        </div>
      </div>
    </div>
  );
};

export const LowerThird = definePiece(lowerThird, LowerThirdScene);

// ---------------------------------------------------------------- PiP talking-head frame

const PipCardScene: React.FC<PipCardProps> = (props) => {
  const t = useTheme();
  const frame = useCurrentFrame();
  const { durationInFrames: total } = useVideoConfig();
  const { x, y, w, h, shape } = pipGeometry(props);
  const pop = prog(frame, 0, 20, EASE_OUT);
  const draw = prog(frame, 4, 28, EASE_OUT);
  const out = 1 - prog(frame, total - 12, 12, EASE_IN_OUT);
  const chip = prog(frame, 16, 18);
  const stroke = 8;
  const radius = shape === "circle" ? w / 2 : 44;
  // Rect perimeter for the dash sweep (circle uses its circumference).
  const perim = shape === "circle" ? Math.PI * (w - stroke) : 2 * (w - stroke + h - stroke) - (8 - 2 * Math.PI) * (radius - stroke / 2);

  return (
    <div
      style={{
        position: "absolute", left: x, top: y, width: w, height: h,
        opacity: out * pop,
        transform: `scale(${mix(0.86, 1, pop)})`,
        transformOrigin: "center",
        filter: `drop-shadow(0 0 ${28 * t.glow}px ${alpha(t.colors.accent, 0.45)})`,
      }}
    >
      {props.placeholder && (
        <div
          style={{
            position: "absolute", inset: stroke, borderRadius: Math.max(0, radius - stroke),
            background: `linear-gradient(135deg, ${t.colors.bg2}, ${alpha(t.colors.accent, 0.5)})`, overflow: "hidden",
          }}
        >
          <div style={{ position: "absolute", left: "50%", top: "24%", width: "38%", aspectRatio: "1", transform: "translateX(-50%)", borderRadius: "50%", background: alpha(t.colors.text, 0.35) }} />
          <div style={{ position: "absolute", left: "50%", top: "62%", width: "78%", height: "70%", transform: "translateX(-50%)", borderRadius: "50% 50% 0 0", background: alpha(t.colors.text, 0.28) }} />
        </div>
      )}
      <svg width={w} height={h} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <rect
          x={stroke / 2} y={stroke / 2} width={w - stroke} height={h - stroke} rx={radius - stroke / 2}
          fill="none" stroke={t.colors.accent} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={perim} strokeDashoffset={perim * (1 - draw)}
        />
      </svg>
      {props.label && (
        <div
          style={{
            position: "absolute", left: "50%", top: h + 16, transform: `translate(-50%, ${(1 - chip) * 10}px)`, opacity: chip,
            padding: "8px 22px", borderRadius: 999, whiteSpace: "nowrap",
            background: alpha(t.colors.bg, 0.85), border: `1px solid ${alpha(t.colors.accent, 0.6)}`,
            fontFamily: t.fonts.body, fontSize: 28, letterSpacing: 4, textTransform: "uppercase", color: t.colors.accent,
          }}
        >
          {props.label}
        </div>
      )}
    </div>
  );
};

export const PipCard = definePiece(pipCard, PipCardScene);

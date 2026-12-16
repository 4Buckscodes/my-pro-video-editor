import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { bigStatement, hookTitle, type BigStatementProps, type HookTitleProps } from "../catalog.ts";
import { definePiece, fitSize } from "../system/definePiece";
import { beatsFor, EASE_IN_OUT, mix, prog, reveal } from "../system/motion";
import { SAFE_W, SafeArea } from "../system/safezone";
import { Kicker } from "../system/Stage";
import { alpha, useTheme } from "../system/theme";

// ---------------------------------------------------------------- Hook Title

const HookTitleScene: React.FC<HookTitleProps> = ({ kicker, lines, accentLine = 0 }) => {
  const t = useTheme();
  const frame = useCurrentFrame();
  const { durationInFrames: total } = useVideoConfig();
  const b = beatsFor(lines.length, total, undefined, 6);
  const longest = Math.max(...lines.map((l) => l.length));
  const size = fitSize(longest, SAFE_W, 170);
  const rule = prog(frame, 2, 30, EASE_IN_OUT);
  const sweep = prog(frame, Math.round(total * 0.45), 26, EASE_IN_OUT); // light band across the accent line

  return (
    <SafeArea style={{ gap: 18 }}>
      {kicker ? (
        <div style={{ display: "flex", alignItems: "center", gap: 24, marginBottom: 26, ...reveal(frame, 0, 20, 16).style }}>
          <div style={{ width: 110 * rule, height: 2, background: t.colors.accent }} />
          <Kicker>{kicker}</Kicker>
          <div style={{ width: 110 * rule, height: 2, background: t.colors.accent }} />
        </div>
      ) : null}
      {lines.map((line, i) => {
        const r = reveal(frame, b[i], 24, 60);
        const isAccent = i === accentLine;
        return (
          <div
            key={i}
            style={{
              fontSize: size,
              lineHeight: 1.0,
              letterSpacing: -3,
              textTransform: "uppercase",
              textAlign: "center",
              ...r.style,
              transform: `${r.style.transform} scale(${mix(1.08, 1, r.p)})`,
              ...(isAccent
                ? {
                    backgroundImage: `linear-gradient(100deg, ${t.colors.accent} 0%, ${t.colors.accent} 38%, ${t.mode === "light" ? "#F2C766" : "#FFFFFF"} 50%, ${t.colors.accent} 62%, ${t.colors.accent} 100%)`,
                    backgroundSize: "300% 100%",
                    backgroundPosition: `${mix(100, 0, sweep)}% 0`,
                    WebkitBackgroundClip: "text",
                    backgroundClip: "text",
                    color: "transparent",
                    filter: `${r.style.filter} drop-shadow(0 0 ${30 * t.glow}px ${alpha(t.colors.accent, 0.45)})`,
                  }
                : { color: t.colors.text }),
            }}
          >
            {line}
          </div>
        );
      })}
      <div style={{ marginTop: 34, width: 520 * rule, height: 2, background: `linear-gradient(90deg, transparent, ${t.colors.edge}, transparent)` }} />
    </SafeArea>
  );
};

export const HookTitle = definePiece(hookTitle, HookTitleScene);

// ---------------------------------------------------------------- Big Statement

const BigStatementScene: React.FC<BigStatementProps & { beats?: number[] }> = ({ pre, words, accent = [], beats }) => {
  const t = useTheme();
  const frame = useCurrentFrame();
  const { durationInFrames: total } = useVideoConfig();
  const b = beatsFor(words.length, total, beats, pre ? 12 : 6);
  const longest = Math.max(...words.map((w) => w.length), 4);
  const size = fitSize(longest, SAFE_W, 160);

  return (
    <SafeArea style={{ gap: 30 }}>
      {pre ? (
        <div style={{ fontFamily: t.fonts.body, fontSize: 60, color: t.colors.muted, letterSpacing: 1, ...reveal(frame, 0, 20, 20).style }}>
          {pre}
        </div>
      ) : null}
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", columnGap: size * 0.28, rowGap: 4, maxWidth: SAFE_W }}>
        {words.map((w, i) => {
          const p = prog(frame, b[i], 18);
          const isAccent = accent.includes(i);
          return (
            <span
              key={i}
              style={{
                fontSize: size,
                lineHeight: 1.04,
                letterSpacing: -3,
                textTransform: "uppercase",
                color: isAccent ? t.colors.accent : t.colors.text,
                opacity: p,
                filter: `blur(${(1 - p) * 18}px)`,
                transform: `scale(${mix(1.3, 1, p)}) translateY(${(1 - p) * -20}px)`,
                textShadow: isAccent ? `0 0 ${40 * t.glow * p}px ${alpha(t.colors.accent, 0.55)}` : "none",
                display: "inline-block",
              }}
            >
              {w}
            </span>
          );
        })}
      </div>
    </SafeArea>
  );
};

export const BigStatement = definePiece(bigStatement, BigStatementScene);

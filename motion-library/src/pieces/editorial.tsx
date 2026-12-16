import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { bigWords, type BigWordsProps } from "../catalog.ts";
import { definePiece } from "../system/definePiece";
import { beatsFor } from "../system/motion";
import { H, W } from "../system/safezone";
import { useTheme } from "../system/theme";

// ---------------------------------------------------------------- Big Words (editorial)
// One effect on its own: words simply appear on their beat. No bounce, blur, glow or colour per word.

// average capital width (em per character) of each theme display font, so words really fill the width
const EM_BY_FONT: Record<string, number> = { MBlack: 0.78, SGBold: 0.64 };
const CAP_H = 0.74; // cap height as a share of the font size

const BigWordsScene: React.FC<BigWordsProps & { beats?: number[] }> = ({ words, color, dim = 0.35, layout = "fill", beats }) => {
  const t = useTheme();
  const frame = useCurrentFrame();
  const { durationInFrames: total } = useVideoConfig();
  const EM_W = EM_BY_FONT[t.fonts.display] ?? 0.74;
  const ws = words.slice(0, 3).map((w) => w.toUpperCase());
  const n = Math.max(1, ws.length);
  const b = beatsFor(n, total, beats, 2);
  const m = Math.round(W * 0.04); // outside margin = gap between lines
  const usable = W - 2 * m;
  const shown = ws.map((_, i) => frame >= b[i]);
  const anyShown = shown.some(Boolean) && frame < total - 1;

  if (layout === "top") {
    // one size for every word, one line near the top, face stays clear
    const line = ws.filter((_, i) => shown[i]).join(" ");
    const size = Math.min(150, Math.floor(usable / (Math.max(8, ws.join(" ").length) * EM_W)));
    return (
      <AbsoluteFill>
        <div style={{ position: "absolute", left: m, width: usable, top: H * 0.07, textAlign: "center", fontSize: size, lineHeight: 1, letterSpacing: -2, color: color ?? "#FFFFFF" /* always over footage: white in every theme */, whiteSpace: "nowrap" }}>
          {line}
        </div>
      </AbsoluteFill>
    );
  }

  // fill: one word per line, every word the same height, each stretched a little to fill the width
  const size = Math.min(
    ...ws.map((w) => usable / (Math.max(2, w.length) * EM_W)),
    (H * 0.62 - (n - 1) * m) / (n * CAP_H),
  );
  const blockH = n * size * CAP_H + (n - 1) * m;
  const top0 = (H - blockH) / 2;

  return (
    <AbsoluteFill>
      {anyShown && dim > 0 ? <AbsoluteFill style={{ background: `rgba(0,0,0,${dim})` }} /> : null}
      {ws.map((w, i) => {
        if (!shown[i] || frame >= total - 1) return null;
        const natural = Math.max(2, w.length) * EM_W * size;
        const sx = Math.max(0.85, Math.min(1.3, usable / natural));
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 0,
              width: W,
              top: top0 + i * (size * CAP_H + m) - size * (1 - CAP_H) * 0.5,
              height: size,
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              fontSize: size,
              lineHeight: 1,
              letterSpacing: -size * 0.02,
              color: color ?? "#FFFFFF" /* always over footage: white in every theme */,
              whiteSpace: "nowrap",
            }}
          >
            <span style={{ display: "inline-block", transform: `scaleX(${sx})` }}>{w}</span>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

export const BigWords = definePiece(bigWords, BigWordsScene);

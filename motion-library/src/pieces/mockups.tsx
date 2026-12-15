import React from "react";
import { Img, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { browserMockup, phoneMockup, type BrowserMockupProps, type PhoneMockupProps } from "../catalog.ts";
import { definePiece } from "../system/definePiece";
import { beatsFor, EASE_IN_OUT, EASE_OUT, mix, prog, reveal } from "../system/motion";
import { SAFE_W, SafeArea } from "../system/safezone";
import { Kicker } from "../system/Stage";
import { alpha, useTheme } from "../system/theme";

/** Neutral app/page skeleton when no screenshot is given (so the gallery and drafts still read). */
const Skeleton: React.FC<{ wide?: boolean }> = ({ wide }) => {
  const t = useTheme();
  const frame = useCurrentFrame();
  const sh = ((frame * 8) % 900) - 300;
  const block = (h: number, w = "100%", c = alpha(t.colors.text, 0.08)): React.CSSProperties => ({ height: h, width: w, borderRadius: 16, background: c });
  return (
    <div style={{ position: "absolute", inset: 0, padding: wide ? 40 : 26, display: "flex", flexDirection: "column", gap: wide ? 22 : 18, background: t.colors.bg2, overflow: "hidden" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={block(28, "38%", alpha(t.colors.accent, 0.7))} />
        <div style={block(28, "18%")} />
      </div>
      <div style={{ ...block(wide ? 260 : 300, "100%"), background: `linear-gradient(140deg, ${alpha(t.colors.accent, 0.35)}, ${alpha(t.colors.accent2, 0.25)})` }} />
      <div style={block(30, "70%", alpha(t.colors.text, 0.16))} />
      <div style={block(22, "90%")} />
      <div style={{ display: "flex", gap: 16 }}>
        <div style={block(150, "50%")} />
        <div style={block(150, "50%")} />
      </div>
      <div style={{ ...block(70, "100%", t.colors.accent), marginTop: "auto" }} />
      <div style={{ position: "absolute", top: 0, bottom: 0, left: sh, width: 200, background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.06), transparent)", transform: "skewX(-18deg)" }} />
    </div>
  );
};

// ---------------------------------------------------------------- Phone Mockup

const PhoneMockupScene: React.FC<PhoneMockupProps & { beats?: number[] }> = ({ screen, title, caption, tap, beats }) => {
  const t = useTheme();
  const frame = useCurrentFrame();
  const { durationInFrames: total } = useVideoConfig();
  const b = beatsFor(2, total, beats, 18);
  const settle = prog(frame, 0, 34, EASE_OUT);
  const scroll = prog(frame, 20, Math.max(30, total - 40), EASE_IN_OUT);
  const head = reveal(frame, 4, 20, 20);
  const cap = reveal(frame, 18, 22, 20);
  const PW = 430;
  const PH = 880;
  const tapP = tap ? prog(frame, b[1], 22) : 0;
  const float = Math.sin(frame / 28) * 6;

  return (
    <SafeArea style={{ gap: 30 }}>
      {title ? <Kicker style={head.style}>{title}</Kicker> : null}
      <div style={{ perspective: 1600 }}>
        <div
          style={{
            position: "relative",
            width: PW,
            height: PH,
            borderRadius: 70,
            padding: 16,
            boxSizing: "border-box",
            background: `linear-gradient(150deg, #2A2E38, #0B0D12 60%, #1C2029)`,
            boxShadow: `0 60px 120px rgba(0,0,0,0.7), 0 0 0 2px ${alpha(t.colors.text, 0.12)}, 0 0 ${60 * t.glow}px ${alpha(t.colors.accent, 0.18)}`,
            opacity: settle,
            transform: `translateY(${(1 - settle) * 160 + float}px) rotateY(${mix(32, -8, settle)}deg) rotateX(${mix(10, 4, settle)}deg) rotateZ(${mix(-6, 0, settle)}deg)`,
          }}
        >
          <div style={{ position: "relative", width: "100%", height: "100%", borderRadius: 56, overflow: "hidden", background: t.colors.bg2 }}>
            {screen ? (
              <Img src={staticFile(screen)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: `50% ${mix(0, 100, scroll)}%` }} />
            ) : (
              <Skeleton />
            )}
            {/* glass reflection */}
            <div style={{ position: "absolute", inset: 0, background: "linear-gradient(120deg, rgba(255,255,255,0.10) 0%, transparent 30%, transparent 70%, rgba(255,255,255,0.04) 100%)" }} />
            {tap && tapP > 0 && tapP < 1 ? (
              <div
                style={{
                  position: "absolute",
                  left: `${tap.x * 100}%`,
                  top: `${tap.y * 100}%`,
                  width: 150,
                  height: 150,
                  marginLeft: -75,
                  marginTop: -75,
                  borderRadius: 999,
                  border: `4px solid ${t.colors.accent}`,
                  background: alpha(t.colors.accent, 0.25 * (1 - tapP)),
                  transform: `scale(${mix(0.3, 1.2, tapP)})`,
                  opacity: 1 - tapP,
                }}
              />
            ) : null}
          </div>
          {/* dynamic island */}
          <div style={{ position: "absolute", top: 30, left: "50%", width: 120, height: 34, marginLeft: -60, borderRadius: 20, background: "#05060A" }} />
        </div>
      </div>
      {caption ? <div style={{ fontFamily: t.fonts.body, fontSize: 36, color: t.colors.text, textAlign: "center", ...cap.style }}>{caption}</div> : null}
    </SafeArea>
  );
};

export const PhoneMockup = definePiece(phoneMockup, PhoneMockupScene);

// ---------------------------------------------------------------- Browser Mockup

const BrowserMockupScene: React.FC<BrowserMockupProps & { beats?: number[] }> = ({ url, screen, title, beats }) => {
  const t = useTheme();
  const frame = useCurrentFrame();
  const { durationInFrames: total } = useVideoConfig();
  const b = beatsFor(1, total, beats, 10);
  const win = prog(frame, 0, 26, EASE_OUT);
  const typedN = Math.max(0, Math.min(url.length, Math.floor((frame - b[0]) / 2)));
  const doneAt = b[0] + url.length * 2;
  const load = prog(frame, doneAt, 18, EASE_IN_OUT);
  const page = prog(frame, doneAt + 10, 20);
  const scroll = prog(frame, doneAt + 24, Math.max(20, total - doneAt - 30), EASE_IN_OUT);
  const caret = Math.floor(frame / 8) % 2 === 0 && typedN < url.length + 1;
  const head = reveal(frame, 0, 20, 20);
  const BW = SAFE_W - 10;
  const BH = 940;

  return (
    <SafeArea style={{ gap: 30 }}>
      {title ? <Kicker style={head.style}>{title}</Kicker> : null}
      <div
        style={{
          width: BW,
          height: BH,
          borderRadius: t.radius,
          overflow: "hidden",
          background: t.colors.bg2,
          border: `1.5px solid ${t.colors.edge}`,
          boxShadow: `0 50px 110px rgba(0,0,0,0.65), 0 0 ${50 * t.glow}px ${alpha(t.colors.accent, 0.15)}`,
          opacity: win,
          transform: `translateY(${(1 - win) * 120}px) scale(${mix(0.92, 1, win)})`,
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div style={{ height: 86, flex: "none", display: "flex", alignItems: "center", gap: 22, padding: "0 26px", background: alpha(t.colors.bg, 0.85), borderBottom: `1.5px solid ${t.colors.edge}` }}>
          <div style={{ display: "flex", gap: 10 }}>
            {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => (
              <div key={c} style={{ width: 18, height: 18, borderRadius: 99, background: c }} />
            ))}
          </div>
          <div
            style={{
              flex: 1,
              height: 50,
              borderRadius: 999,
              background: alpha(t.colors.text, 0.07),
              display: "flex",
              alignItems: "center",
              padding: "0 24px",
              gap: 12,
              fontFamily: t.fonts.body,
              fontSize: 28,
              color: t.colors.text,
              position: "relative",
              overflow: "hidden",
            }}
          >
            <svg width={18} height={22} viewBox="0 0 18 22">
              <rect x={1} y={9} width={16} height={12} rx={3} fill={t.colors.positive} />
              <path d="M4 9V6a5 5 0 0110 0v3" fill="none" stroke={t.colors.positive} strokeWidth={2.4} />
            </svg>
            <span>
              {url.slice(0, typedN)}
              <span style={{ opacity: caret ? 1 : 0, color: t.colors.accent }}>|</span>
            </span>
            <div style={{ position: "absolute", left: 0, bottom: 0, height: 4, width: `${load * 100}%`, background: t.colors.accent, opacity: load < 1 ? 1 : 0 }} />
          </div>
        </div>
        <div style={{ position: "relative", flex: 1, opacity: page }}>
          {screen ? (
            <Img src={staticFile(screen)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: `50% ${mix(0, 100, scroll)}%` }} />
          ) : (
            <Skeleton wide />
          )}
        </div>
      </div>
    </SafeArea>
  );
};

export const BrowserMockup = definePiece(browserMockup, BrowserMockupScene);

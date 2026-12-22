import React from "react";
import {
  AbsoluteFill,
  Audio,
  continueRender,
  delayRender,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { BaseProps, Cue } from "../catalog.ts";
import { life, mix } from "./motion";
import { SafeZoneGuide } from "./safezone";
import { alpha, panelStyle, resolveTheme, ThemeProvider, useTheme, type Theme, type ThemeProp } from "./theme";

// ---------------------------------------------------------------- fonts

let fontsReady = false;
const useFonts = () => {
  const [handle] = React.useState(() => (fontsReady ? null : delayRender("fonts")));
  React.useEffect(() => {
    if (!handle) return;
    const faces = [
      new FontFace("MBlack", `url(${staticFile("fonts/Montserrat-Black.ttf")})`),
      new FontFace("MXBold", `url(${staticFile("fonts/Montserrat-ExtraBold.ttf")})`),
      // Jafar's font system: Space Grotesk (hooks, titles), Manrope (captions, body), Playfair Display (quotes)
      new FontFace("SGBold", `url(${staticFile("fonts/SpaceGrotesk-Bold.ttf")})`),
      new FontFace("SGMedium", `url(${staticFile("fonts/SpaceGrotesk-Medium.ttf")})`),
      new FontFace("ManropeXB", `url(${staticFile("fonts/Manrope-ExtraBold.ttf")})`),
      new FontFace("ManropeB", `url(${staticFile("fonts/Manrope-Bold.ttf")})`),
      new FontFace("PFItalic", `url(${staticFile("fonts/PlayfairDisplay-Italic.ttf")})`),
      new FontFace("PFBold", `url(${staticFile("fonts/PlayfairDisplay-Bold.ttf")})`),
    ];
    Promise.all(faces.map((f) => f.load()))
      .then((loaded) => {
        loaded.forEach((f) => document.fonts.add(f));
        fontsReady = true;
        continueRender(handle);
      })
      .catch(() => continueRender(handle));
  }, [handle]);
};

// ---------------------------------------------------------------- backdrop

/** Animated film grain (SVG turbulence, new seed every 2 frames). */
const Grain: React.FC<{ strength: number }> = ({ strength }) => {
  const frame = useCurrentFrame();
  const id = React.useId().replace(/:/g, "");
  if (strength <= 0) return null;
  return (
    <AbsoluteFill style={{ opacity: 0.16 * strength, mixBlendMode: "overlay", pointerEvents: "none" }}>
      <svg width="100%" height="100%">
        <filter id={`g${id}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={Math.floor(frame / 2) % 50} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter={`url(#g${id})`} />
      </svg>
    </AbsoluteFill>
  );
};

/** Perspective grid floor drifting toward the camera (tech plate). */
const GridFloor: React.FC = () => {
  const t = useTheme();
  const frame = useCurrentFrame();
  const drift = (frame * 1.6) % 120;
  const hz = 1120; // horizon y
  const rows = Array.from({ length: 14 }, (_, i) => {
    const z = (i * 120 + drift) / (14 * 120); // 0 far .. 1 near
    return hz + Math.pow(z, 2.2) * 900;
  });
  const cols = Array.from({ length: 23 }, (_, i) => (i - 11) * 170);
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <linearGradient id="gridfade" x1="0" y1={hz} x2="0" y2={1920} gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={t.colors.accent2} stopOpacity={0} />
          <stop offset="30%" stopColor={t.colors.accent2} stopOpacity={0.6} />
          <stop offset="100%" stopColor={t.colors.accent2} stopOpacity={0.22} />
        </linearGradient>
      </defs>
      <g stroke="url(#gridfade)" strokeWidth={2}>
        {rows.map((y, i) => <line key={`r${i}`} x1={0} x2={1080} y1={y} y2={y} />)}
        {cols.map((x, i) => <line key={`c${i}`} x1={540 + x * 0.05} y1={hz} x2={540 + x * 3.2} y2={1920} />)}
      </g>
      {/* faint ceiling grid for depth */}
      <g stroke={alpha(t.colors.accent2, 0.06)} strokeWidth={1}>
        {cols.map((x, i) => <line key={`t${i}`} x1={540 + x * 0.05} y1={hz - 520} x2={540 + x * 3.2} y2={-200} />)}
      </g>
    </svg>
  );
};

/** Brushed diagonal bands + soft top light (texture plate). */
const TextureBands: React.FC = () => {
  const t = useTheme();
  const frame = useCurrentFrame();
  return (
    <>
      <AbsoluteFill
        style={{
          background: `repeating-linear-gradient(${118 + Math.sin(frame / 90) * 2}deg, ${alpha(t.colors.text, 0.06)} 0px, ${alpha(t.colors.text, 0.06)} 2px, transparent 2px, transparent 9px)`,
          mixBlendMode: "overlay",
        }}
      />
      <AbsoluteFill style={{ background: `radial-gradient(80% 36% at 50% 0%, ${alpha(t.colors.accent, 0.3)} 0%, transparent 100%)` }} />
      <AbsoluteFill style={{ background: `linear-gradient(180deg, transparent 55%, ${alpha(t.colors.bg2, 0.6)} 100%)` }} />
    </>
  );
};

/** Deep gradient + two slow drifting glows + grain + vignette, with an optional grid or texture plate. */
export const Backdrop: React.FC<{ plate?: "glow" | "grid" | "texture" }> = ({ plate = "glow" }) => {
  const t = useTheme();
  const frame = useCurrentFrame();
  const s = frame / 30;
  const g1 = { x: 30 + Math.sin(s * 0.35) * 12, y: 28 + Math.cos(s * 0.28) * 8 };
  const g2 = { x: 72 + Math.cos(s * 0.3) * 10, y: 70 + Math.sin(s * 0.33) * 8 };
  if (t.glass === "morph") {
    // glassmorphism plate: a light tint over the blurred footage with two big soft colour orbs drifting under the cards
    const light = t.mode === "light";
    const orb = (c: string, a: number, x: number, y: number, w: number) => (
      <div style={{ position: "absolute", left: `${x}%`, top: `${y}%`, width: w, height: w, marginLeft: -w / 2, marginTop: -w / 2,
        borderRadius: 999, background: `radial-gradient(circle, ${alpha(c, a)} 0%, ${alpha(c, a * 0.55)} 45%, transparent 70%)` }} />
    );
    return (
      <AbsoluteFill style={{ background: light
        ? `linear-gradient(170deg, ${alpha(t.colors.bg2, 0.5)} 0%, ${alpha(t.colors.bg, 0.62)} 100%)`
        : `linear-gradient(170deg, ${alpha(t.colors.bg2, 0.3)} 0%, ${alpha(t.colors.bg, 0.46)} 100%)` }}>
        {orb(t.colors.accent, light ? 0.34 : 0.5, g1.x, g1.y, 760)}
        {orb(t.colors.accent2, light ? 0.3 : 0.46, g2.x, g2.y, 680)}
        {plate === "grid" ? <GridFloor /> : null}
      </AbsoluteFill>
    );
  }
  if (t.glass) {
    // glass plate: a see-through tint; the footage behind it is blurred by the compositor. No grain (it would flicker the mask).
    const light = t.mode === "light";
    return (
      <AbsoluteFill
        style={{
          background: light
            ? `linear-gradient(170deg, ${alpha(t.colors.bg2, 0.72)} 0%, ${alpha(t.colors.bg, 0.8)} 100%)`
            : `linear-gradient(170deg, ${alpha(t.colors.bg2, 0.46)} 0%, ${alpha(t.colors.bg, 0.6)} 100%)`,
        }}
      >
        <AbsoluteFill style={{ background: `radial-gradient(42% 26% at ${g1.x}% ${g1.y}%, ${alpha(t.colors.accent, light ? 0.08 : 0.16 * t.glow)} 0%, transparent 100%)` }} />
        {plate === "grid" ? <GridFloor /> : null}
      </AbsoluteFill>
    );
  }
  if (t.mode === "light") {
    // paper plate: warm off-white with a soft top light, faint drifting tint, fine grain and a gentle warm vignette
    return (
      <AbsoluteFill style={{ background: `radial-gradient(120% 85% at 50% 28%, ${t.colors.bg2} 0%, ${t.colors.bg} 78%)` }}>
        <AbsoluteFill style={{ background: `radial-gradient(40% 24% at ${g1.x}% ${g1.y}%, ${alpha(t.colors.accent, 0.07)} 0%, transparent 100%)`, filter: "blur(40px)" }} />
        <AbsoluteFill style={{ background: `radial-gradient(38% 22% at ${g2.x}% ${g2.y}%, ${alpha(t.colors.accent2, 0.06)} 0%, transparent 100%)`, filter: "blur(50px)" }} />
        {plate === "grid" ? <GridFloor /> : null}
        {plate === "texture" ? <TextureBands /> : null}
        <Grain strength={plate === "texture" ? Math.min(1, t.grain * 1.6) : t.grain} />
        <AbsoluteFill style={{ background: `radial-gradient(95% 75% at 50% 45%, transparent 55%, rgba(80,60,30,${t.vignette}) 100%)` }} />
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ background: `radial-gradient(120% 80% at 50% 30%, ${t.colors.bg2} 0%, ${t.colors.bg} 70%)` }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(42% 26% at ${g1.x}% ${g1.y}%, ${alpha(t.colors.accent, 0.22 * t.glow)} 0%, transparent 100%)`,
          filter: "blur(40px)",
        }}
      />
      <AbsoluteFill
        style={{
          background: `radial-gradient(40% 24% at ${g2.x}% ${g2.y}%, ${alpha(t.colors.accent2, 0.16 * t.glow)} 0%, transparent 100%)`,
          filter: "blur(50px)",
        }}
      />
      {/* faint horizon line for depth */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: "58%",
          height: 1,
          background: `linear-gradient(90deg, transparent, ${alpha(t.colors.accent, 0.18)}, transparent)`,
        }}
      />
      {plate === "grid" ? <GridFloor /> : null}
      {plate === "texture" ? <TextureBands /> : null}
      <Grain strength={plate === "texture" ? Math.min(1, t.grain * 1.8) : t.grain} />
      <AbsoluteFill style={{ background: `radial-gradient(90% 70% at 50% 45%, transparent 40%, rgba(0,0,0,${t.vignette}) 100%)` }} />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- building blocks

/** Frosted glass card with a top-edge highlight. */
export const Glass: React.FC<{ children: React.ReactNode; style?: React.CSSProperties; glow?: number }> = ({
  children,
  style,
  glow = 0,
}) => {
  const t = useTheme();
  const light = t.mode === "light";
  return (
    <div
      style={{
        position: "relative",
        borderRadius: t.radius,
        // light: a solid paper card with a soft, short shadow (glass and heavy black shadows look dirty on white)
        background: light
          ? `linear-gradient(170deg, #FFFFFF 0%, ${t.colors.surface} 100%)`
          : `linear-gradient(160deg, rgba(255,255,255,0.10) 0%, ${t.colors.surface} 40%, rgba(255,255,255,0.03) 100%)`,
        border: `1.5px solid ${glow > 0 ? alpha(t.colors.accent, mix(light ? 0.35 : 0.2, 0.8, glow)) : t.colors.edge}`,
        boxShadow: light
          ? `0 18px 40px rgba(30,24,12,0.10), 0 2px 6px rgba(30,24,12,0.06)${glow > 0 ? `, 0 0 0 ${3 * glow}px ${alpha(t.colors.accent, 0.18 * glow)}` : ""}`
          : `0 40px 90px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.18)${
              glow > 0 ? `, 0 0 ${60 * glow}px ${alpha(t.colors.accent, 0.35 * glow)}` : ""
            }`,
        backdropFilter: "blur(24px)",
        overflow: "hidden",
        ...style,
        ...(t.glass
          ? {
              ...panelStyle(t, {}),
              // the winning / lit card keeps its accent rim
              ...(glow > 0 ? { border: `2px solid ${alpha(t.colors.accent, mix(0.45, 0.95, glow))}` } : {}),
              // morph: frost the colour orbs drawn behind the card in this same render (footage is blurred by the compositor)
              backdropFilter: t.glass === "morph" ? "blur(34px) saturate(1.5)" : "none",
            }
          : {}),
      }}
    >
      {children}
    </div>
  );
};

/** Small uppercase tracking label. */
export const Kicker: React.FC<{ children: React.ReactNode; color?: string; style?: React.CSSProperties }> = ({
  children,
  color,
  style,
}) => {
  const t = useTheme();
  return (
    <div
      style={{
        fontFamily: t.fonts.body,
        fontSize: 30,
        letterSpacing: 9,
        textTransform: "uppercase",
        color: color ?? t.colors.accent,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

// ---------------------------------------------------------------- sfx

const dbToGain = (db = 0) => Math.pow(10, db / 20);

export const SfxTrack: React.FC<{ cues: Cue[] }> = ({ cues }) => {
  const { durationInFrames } = useVideoConfig();
  return (
    <>
      {cues
        .filter((c) => c.at >= 0 && c.at < durationInFrames)
        .map((c, i) => (
          <Sequence key={i} from={c.at} layout="none">
            <Audio src={staticFile(`sfx/${c.sound}.wav`)} volume={dbToGain(c.gain)} />
          </Sequence>
        ))}
    </>
  );
};

// ---------------------------------------------------------------- stage

/**
 * Wraps every piece: theme, fonts, backdrop (solid mode), whole-piece fade in/out for full-screen
 * pieces, SFX, and the optional safe-zone guide.
 */
export const Stage: React.FC<{
  props: BaseProps;
  cues: Cue[];
  layout: "full" | "overlay" | "transition";
  defaultBackground: "solid" | "transparent";
  children: React.ReactNode;
}> = ({ props, cues, layout, defaultBackground, children }) => {
  useFonts();
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const base = resolveTheme(props.theme as ThemeProp);
  const glass: Theme["glass"] = props.glass === "smoky" ? "smoky" : props.glass ? "morph" : false;
  const theme = glass ? { ...base, glass } : base;
  const bg = props.background ?? defaultBackground;
  const { inP, outP } = life(frame, durationInFrames, 16, 12);
  // full-screen cutaways open from the footage: fade + settle from a slight zoom; exit pushes forward
  const wrap: React.CSSProperties =
    layout === "full"
      ? { opacity: Math.min(inP, outP), transform: `scale(${mix(1.06, 1, inP) * mix(1.04, 1, outP)})` }
      : {};
  return (
    <ThemeProvider theme={theme}>
      <AbsoluteFill style={{ overflow: "hidden", fontFamily: theme.fonts.display, color: theme.colors.text }}>
        <AbsoluteFill style={wrap}>
          {bg === "solid" && layout !== "transition" ? <Backdrop plate={props.plate} /> : null}
          {children}
        </AbsoluteFill>
        {props.sfx === false ? null : <SfxTrack cues={cues} />}
        {props.showSafeZone ? <SafeZoneGuide /> : null}
      </AbsoluteFill>
    </ThemeProvider>
  );
};

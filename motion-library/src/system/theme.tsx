import React from "react";

/**
 * Every colour, font and texture a piece uses comes from here.
 * Pieces never hard-code a colour: switch a client's brand by passing
 * `theme="jafar"` or a partial override object as a prop.
 */
export type Theme = {
  name: string;
  /** "dark" (default): glowing accents on a deep plate. "light": ink on paper, soft shadows, little glow. */
  mode?: "dark" | "light";
  colors: {
    bg: string; // deepest background
    bg2: string; // lifted background (gradients)
    surface: string; // glass cards (use with alpha)
    edge: string; // hairline borders
    text: string;
    muted: string;
    accent: string; // primary highlight
    accent2: string; // secondary highlight
    positive: string;
    negative: string;
  };
  fonts: {
    display: string; // headlines, numbers
    body: string; // labels, items
    mono: string; // code, data labels
    serif?: string; // premium accent: quotes, storytelling (falls back to display)
  };
  radius: number;
  grain: number; // 0..1 film grain strength
  vignette: number; // 0..1
  glow: number; // 0..1 accent glow strength
  /** Set by Stage from the `glass` prop: panels are see-through and the compositor blurs the footage behind them. */
  glass?: false | "smoky" | "morph";
};

export const THEMES = {
  /** Default: near-black with warm champagne gold. */
  noir: {
    name: "Noir Gold",
    colors: {
      bg: "#06070B",
      bg2: "#12141C",
      surface: "rgba(255,255,255,0.06)",
      edge: "rgba(255,255,255,0.14)",
      text: "#F5F1E8",
      muted: "rgba(245,241,232,0.58)",
      accent: "#E3B865",
      accent2: "#8FA8FF",
      positive: "#5EE0A0",
      negative: "#FF6B6B",
    },
    fonts: { display: "MBlack", body: "MXBold", mono: "Consolas, 'Cascadia Mono', monospace" },
    radius: 28,
    grain: 0.5,
    vignette: 0.7,
    glow: 0.8,
  },
  /** The existing studio brand: navy, gold, green. */
  jafar: {
    name: "Jafar Navy",
    colors: {
      bg: "#070D1A",
      bg2: "#14233F",
      surface: "rgba(120,160,255,0.08)",
      edge: "rgba(255,180,0,0.35)",
      text: "#FFFFFF",
      muted: "rgba(255,255,255,0.62)",
      accent: "#FFB400",
      accent2: "#22D47B",
      positive: "#22D47B",
      negative: "#FF4D4D",
    },
    // Jafar's font system (2026-12-12): Space Grotesk = signature (headlines, hooks, titles), Manrope = supporting
    // (captions, labels), Playfair Display = luxury accent (quotes, storytelling)
    fonts: { display: "SGBold", body: "ManropeB", mono: "Consolas, 'Cascadia Mono', monospace", serif: "PFItalic" },
    radius: 32,
    grain: 0.35,
    vignette: 0.6,
    glow: 0.7,
  },
  /**
   * Jafar's brand, light: navy ink on warm off-white. Bright #FFB400 can't be read as text on white, so the accent is
   * a deeper gold (fills and highlights still read gold); green stays for positive figures. Same font system.
   */
  "jafar-light": {
    name: "Jafar Light",
    mode: "light",
    colors: {
      bg: "#EFE9DD",
      bg2: "#FBF8F2",
      surface: "rgba(255,255,255,0.92)",
      edge: "rgba(14,27,51,0.12)",
      text: "#0E1B33",
      muted: "rgba(14,27,51,0.58)",
      accent: "#B87A00",
      accent2: "#138A50",
      positive: "#138A50",
      negative: "#C8352E",
    },
    fonts: { display: "SGBold", body: "ManropeB", mono: "Consolas, 'Cascadia Mono', monospace", serif: "PFItalic" },
    radius: 32,
    grain: 0.3,
    vignette: 0.18,
    glow: 0.25,
  },
  /** Editorial paper: near-black ink on cream, one deep red accent (the calm documentary-reel look). */
  paper: {
    name: "Paper",
    mode: "light",
    colors: {
      bg: "#EEE6D6",
      bg2: "#F7F1E5",
      surface: "rgba(255,253,248,0.94)",
      edge: "rgba(20,18,15,0.14)",
      text: "#16130F",
      muted: "rgba(22,19,15,0.56)",
      accent: "#9B1B1E",
      accent2: "#2F5D8A",
      positive: "#2E7D4F",
      negative: "#9B1B1E",
    },
    fonts: { display: "SGBold", body: "ManropeB", mono: "Consolas, 'Cascadia Mono', monospace", serif: "PFItalic" },
    radius: 18,
    grain: 0.45,
    vignette: 0.12,
    glow: 0.0,
  },
  /** Tech / AI / data: graphite with electric cyan and violet. */
  electric: {
    name: "Electric",
    colors: {
      bg: "#05060A",
      bg2: "#0E1422",
      surface: "rgba(120,220,255,0.06)",
      edge: "rgba(120,220,255,0.22)",
      text: "#EAF6FF",
      muted: "rgba(234,246,255,0.55)",
      accent: "#4FD8FF",
      accent2: "#A47BFF",
      positive: "#4FF0B0",
      negative: "#FF5C7A",
    },
    fonts: { display: "MBlack", body: "MXBold", mono: "Consolas, 'Cascadia Mono', monospace" },
    radius: 22,
    grain: 0.45,
    vignette: 0.75,
    glow: 1,
  },
} satisfies Record<string, Theme>;

export type ThemeName = keyof typeof THEMES;
export type ThemeOverride = {
  name?: string;
  colors?: Partial<Theme["colors"]>;
  fonts?: Partial<Theme["fonts"]>;
  radius?: number;
  grain?: number;
  vignette?: number;
  glow?: number;
};
export type ThemeProp = ThemeName | (ThemeOverride & { base?: ThemeName }) | undefined;

/** A theme prop is a preset name, or an override object (optionally with `base` preset). */
export const resolveTheme = (t: ThemeProp): Theme => {
  if (!t) return THEMES.noir;
  if (typeof t === "string") return (THEMES as Record<string, Theme>)[t] ?? THEMES.noir;
  const base: Theme = THEMES[t.base ?? "noir"];
  return {
    ...base,
    ...t,
    name: t.name ?? `${base.name} (custom)`,
    colors: { ...base.colors, ...t.colors },
    fonts: { ...base.fonts, ...t.fonts },
  } as Theme;
};

const Ctx = React.createContext<Theme>(THEMES.noir);
export const ThemeProvider: React.FC<{ theme: Theme; children: React.ReactNode }> = ({ theme, children }) => (
  <Ctx.Provider value={theme}>{children}</Ctx.Provider>
);
export const useTheme = () => React.useContext(Ctx);

/**
 * Panel look for a card. `solid` is its normal background/shadow; in glass mode it becomes a see-through tint with a bright
 * top rim. Shadows stay under 0.14 alpha so the compositor's blur mask (panels >= 0.36) never picks them up.
 */
export const panelStyle = (t: Theme, solid: React.CSSProperties): React.CSSProperties => {
  if (!t.glass) return solid;
  const light = t.mode === "light";
  if (t.glass === "morph") {
    // glassmorphism: clear white panel, bright rim + top sheen, almost no shadow (the mask keys from alpha 0.03)
    return {
      background: light
        ? "linear-gradient(135deg, rgba(255,255,255,0.62) 0%, rgba(255,255,255,0.34) 55%, rgba(255,255,255,0.46) 100%)"
        : "linear-gradient(135deg, rgba(255,255,255,0.26) 0%, rgba(255,255,255,0.09) 55%, rgba(255,255,255,0.15) 100%)",
      border: `1.5px solid rgba(255,255,255,${light ? 0.95 : 0.6})`,
      boxShadow: `inset 0 1.5px 0 rgba(255,255,255,${light ? 1 : 0.85}), inset 1.5px 0 0 rgba(255,255,255,0.3), inset 0 -30px 60px rgba(255,255,255,${light ? 0.12 : 0.05}), 0 10px 30px rgba(0,0,0,0.02)`,
    };
  }
  return {
    background: light
      ? "linear-gradient(155deg, rgba(255,255,255,0.74) 0%, rgba(255,255,255,0.56) 45%, rgba(255,255,255,0.66) 100%)"
      : `linear-gradient(155deg, rgba(150,170,205,0.44) 0%, ${alpha(t.colors.bg2, 0.46)} 38%, ${alpha(t.colors.bg, 0.52)} 100%)`,
    border: `2px solid ${light ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.42)"}`,
    boxShadow: `0 24px 60px rgba(0,0,0,0.13), inset 0 2px 0 rgba(255,255,255,${light ? 0.95 : 0.5}), inset 0 -24px 48px rgba(255,255,255,${light ? 0.18 : 0.05})`,
  };
};

/** Hex/rgb colour with a new alpha. Accepts #RRGGBB only (theme colours meant for alpha use are hex). */
export const alpha = (hex: string, a: number) => {
  if (!hex.startsWith("#") || hex.length !== 7) return hex;
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

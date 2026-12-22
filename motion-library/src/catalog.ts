/**
 * THE CATALOG — single source of truth for every piece in the library.
 *
 * Plain data + pure functions, importing only ./system/timing.ts, so that:
 *  - Remotion components read their SFX cues and durations from here,
 *  - scripts/auto-place.mjs reads triggers from here to place pieces from a transcript,
 *  - scripts/build-gallery.mjs reads descriptions from here for the gallery page.
 *
 * Adding a piece = add an entry here + a component in src/pieces + one line in src/library.ts.
 */
import { beatsFor, FPS } from "./system/timing.ts";

// ---------------------------------------------------------------- shared types

export type Sound = "whoosh_air" | "whoosh_deep" | "sub_hit" | "shimmer" | "glint" | "tick" | "riser" | "swell";
/** `at` = frames from the piece's first frame (negative = starts before the piece, e.g. a riser). `gain` in dB. */
export type Cue = { at: number; sound: Sound; gain?: number };
export type DurationPreset = "short" | "medium" | "long";
export type Layout = "full" | "overlay" | "transition";
export type Category =
  | "Kinetic text"
  | "Data & charts"
  | "Cutaways"
  | "Overlays"
  | "Real estate"
  | "Transitions"
  | "Backgrounds"
  | "Social proof & CTA"
  | "Mockups"
  | "Tech";

export type TriggerType =
  | "hook" // first seconds of the edit
  | "number" // a single spoken figure: ₦45 million, 30%, 3x
  | "numbers" // 2+ figures close together → a chart
  | "list" // "three things", "first … second …", "step one"
  | "comparison" // "vs", "instead of", "compared to"
  | "tool" // a known tool / product / brand name
  | "intro" // "my name is …", "I'm …"
  | "emphasis" // strong statement words ("never", "biggest mistake")
  | "realestate" // property + price vocabulary
  | "block-change" // a cut between restructured blocks
  | "quote" // "he said …", "as X says …" with a named person
  | "timeline" // 2+ ages or years close together
  | "before-after" // "from X to Y", "used to … now"
  | "percent" // a spoken percentage
  | "keyterm" // the talk's most repeated content word
  | "cta" // "send me a DM", "follow", or the sign-off near the end
  | "trend" // 3+ figures tied to years: a change over time
  | "kpis" // 3+ figures of different kinds close together
  | "area-stats" // an area name with 2+ figures
  | "proximity" // a place plus "close to / walk to / minutes from" landmarks
  | "concept" // ripple effect, snowball, cycle, loop, flywheel
  | "testimonial" // "a client told me / said …"
  | "clients" // "worked with / featured on / as seen on" + names
  | "app" // "download / open / on the app"
  | "website" // "website", "dot com", "link"
  | "code" // "script / code / query / terminal" near a coding tool
  | "process" // "… then … then …" chains
  | "matrix" // "high risk … low return" pairs
  | "search" // "google / search for / look up …"
  | "message" // "I got a message / an email / a notification"
  | "chat" // "he texted / messaged / DM'd me …"
  | "myth" // "people think … but actually …"
  | "checklist" // "make sure you have / ask for …" + items
  | "chapter" // numbered tips: "tip one … tip two …"
  | "pointer" // hand-placed: point at something in the shot
  | "layout"; // "floor plan / layout" + bedrooms or sqm

export type Trigger = { type: TriggerType; priority: number; note: string };

/** Props every piece accepts. */
export type BaseProps = {
  /** Preset name ("noir" | "jafar" | "electric") or an override object { base?, colors?, fonts?, ... }. */
  theme?: string | Record<string, unknown>;
  duration?: DurationPreset;
  /** Exact length in frames; overrides `duration` (the auto-placer sets this to fit the speech). */
  frames?: number;
  /** "solid" draws the cinematic backdrop; "transparent" renders alpha for compositing. */
  background?: "solid" | "transparent";
  /** Frames (from piece start) where each element lands — set by the auto-placer to hit spoken words. */
  beats?: number[];
  /** Play the SFX inside the render (default true). Turn off when the pipeline mixes cues itself. */
  sfx?: boolean;
  showSafeZone?: boolean;
  /** Background plate under full-screen pieces: "glow" (default), "grid" (tech floor) or "texture" (brushed, warmer). */
  plate?: "glow" | "grid" | "texture";
  /**
   * Real frosted glass over footage: cards and full-screen plates become see-through tints. The compositor must blur the
   * footage behind them (it keys on this render's alpha). "smoky": tinted navy (or white) glass, panels >= 0.36, shadows
   * <= 0.14. `true`/"morph" (default): glassmorphism, bright see-through white panels, white rims, colour orbs, panels >= 0.08, shadows <= 0.03.
   * Default false = solid fills.
   */
  glass?: boolean | "smoky" | "morph";
};

export type PieceMeta<P = Record<string, unknown>> = {
  id: string;
  title: string;
  category: Category;
  layout: Layout;
  description: string;
  durations: Record<DurationPreset, number>; // frames @ 30 fps
  defaultBackground: "solid" | "transparent";
  triggers: Trigger[];
  defaultProps: P & BaseProps;
  /** Number of beat-anchored elements (for the auto-placer). */
  beatCount: (p: P) => number;
  cues: (p: P & BaseProps, total: number) => Cue[];
};

const d = (s: number, m: number, l: number) => ({ short: Math.round(s * FPS), medium: Math.round(m * FPS), long: Math.round(l * FPS) });

// ---------------------------------------------------------------- piece props

export type HookTitleProps = { kicker?: string; lines: string[]; accentLine?: number };
export type BigStatementProps = { pre?: string; words: string[]; accent?: number[] };
export type StatCounterProps = {
  value: number;
  from?: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  label: string;
  sublabel?: string;
  trend?: "up" | "down" | "none";
};
export type BarChartProps = {
  title: string;
  unit?: string; // prefix for values, e.g. "₦"
  suffix?: string; // e.g. "M"
  bars: { label: string; value: number; highlight?: boolean }[];
};
export type StepsListProps = { title: string; items: string[] };
export type ComparisonProps = {
  title?: string;
  left: { label: string; points: string[] };
  right: { label: string; points: string[] };
  winner?: "left" | "right" | "none";
};
/** position: "top" (upper safe area), "middle", or an exact top y in px (set from the face map). */
export type ToolCardProps = { name: string; tagline?: string; glyph?: string; position?: "top" | "middle" | number };
export type LowerThirdProps = { name: string; role: string };
export type PipPosition = "top-right" | "top-left" | "bottom-right" | "bottom-left";
export type PipCardProps = {
  /** "rounded" (default, 4:5 portrait card) or "circle". */
  shape?: "circle" | "rounded";
  position?: PipPosition;
  /** Width in px of the card (circle: diameter). */
  size?: number;
  /** Optional name chip under the card. */
  label?: string;
  /** Draw a silhouette placeholder in the hole (previews). The real render keeps the hole transparent. */
  placeholder?: boolean;
};
export type ListingCardProps = {
  image?: string; // path under public/, e.g. "broll/16791339.jpg"
  price: string;
  title: string;
  location: string;
  specs: string[]; // e.g. ["4 Bed", "5 Bath", "450 sqm"]
  tag?: string; // e.g. "FOR SALE"
};
export type LightSweepProps = { direction?: "left" | "right" };
export type BackdropProps = { headline?: string };
export type QuoteCardProps = { quote: string; author: string; role?: string; highlight?: string[] };
export type TimelineProps = { title?: string; points: { label: string; caption?: string; highlight?: boolean }[] };
export type BeforeAfterProps = {
  title?: string;
  before: { label?: string; value: string; caption?: string };
  after: { label?: string; value: string; caption?: string };
};
export type PercentRingProps = { value: number; decimals?: number; label: string; sublabel?: string };
/** position like the tool card: "top", "middle" or an exact top y in px (from the face map). */
export type CalloutProps = { text: string; note?: string; position?: "top" | "middle" | number; mark?: "underline" | "circle" };
export type LineChartProps = { title?: string; unit?: string; suffix?: string; points: { label: string; value: number }[] };
export type KpiRowProps = { title?: string; items: { label: string; value: string; sub?: string; highlight?: boolean }[] };
export type MarketStatsProps = { location: string; subtitle?: string; image?: string; stats: { label: string; value: string }[]; tag?: string };
export type MapCalloutProps = { place: string; area?: string; landmarks: { name: string; time?: string }[] };
export type FlywheelProps = { title?: string; center: string; steps: string[] };
export type ZoomBurstProps = { streaks?: number };
/** Up to 3 words, one per line, each landing on its beat. "fill" = huge, filling the width; "top" = one size along the top. */
export type BigWordsProps = { words: string[]; color?: string; dim?: number; layout?: "fill" | "top" };
export type ShapeRevealProps = { shape?: "circle" | "diamond" };
export type TestimonialProps = { quote: string; name: string; role?: string; rating?: number; source?: string; avatar?: string };
export type ClientsStripProps = { title?: string; names: string[]; position?: "top" | "middle" | number };
export type PhoneMockupProps = { screen?: string; title?: string; caption?: string; tap?: { x: number; y: number } };
export type BrowserMockupProps = { url: string; screen?: string; title?: string };
export type CodeBlockProps = { file?: string; lines: string[]; output?: string };
export type PipelineProps = { title?: string; steps: { label: string; sub?: string }[] };
export type MatrixProps = { title?: string; xAxis: [string, string]; yAxis: [string, string]; quadrants: [string, string, string, string]; highlight?: number };
export type EndCardProps = { name: string; role?: string; cta: string; sub?: string; avatar?: string; actions?: string[]; handle?: string };

// ---------------------------------------------------------------- the pieces

export const hookTitle: PieceMeta<HookTitleProps> = {
  id: "hook-title",
  title: "Hook Title",
  category: "Kinetic text",
  layout: "full",
  description:
    "Opening title for the first seconds. Lines rise out of a blur, a light band sweeps across the accent line, thin rules frame it.",
  durations: d(2, 3, 4),
  defaultBackground: "solid",
  triggers: [{ type: "hook", priority: 5, note: "Placed over the first 2–4 s, using the edit's strongest line." }],
  defaultProps: { kicker: "LAGOS REAL ESTATE", lines: ["I made ₦45M", "from one", "off-plan deal"], accentLine: 0 },
  beatCount: (p) => p.lines.length,
  cues: (p, total) => {
    const b = beatsFor(p.lines.length, total, undefined, 6);
    return [
      { at: 0, sound: "whoosh_deep", gain: -4 },
      { at: b[p.accentLine ?? 0] ?? 6, sound: "sub_hit", gain: -2 },
      { at: Math.round(total * 0.45), sound: "shimmer", gain: -8 },
    ];
  },
};

export const bigStatement: PieceMeta<BigStatementProps> = {
  id: "big-statement",
  title: "Big Statement",
  category: "Kinetic text",
  layout: "full",
  description:
    "Weighty word-by-word statement. Each word drops in from a soft blur on its beat; accent words land in the accent colour with a sub hit.",
  durations: d(2, 3, 4.5),
  defaultBackground: "solid",
  triggers: [{ type: "emphasis", priority: 3, note: "Strong claims: never, always, biggest, mistake, secret, nobody, truth." }],
  defaultProps: { pre: "Most people", words: ["never", "check", "the", "C of O"], accent: [3] },
  beatCount: (p) => p.words.length,
  cues: (p, total) => {
    const b = beatsFor(p.words.length, total, p.beats, p.pre ? 12 : 6);
    return [
      { at: 0, sound: "whoosh_air", gain: -6 },
      ...b.map((at, i) => (p.accent ?? []).includes(i) ? { at, sound: "sub_hit" as Sound, gain: -3 } : { at, sound: "tick" as Sound, gain: -6 }),
    ];
  },
};

export const statCounter: PieceMeta<StatCounterProps> = {
  id: "stat-counter",
  title: "Stat Counter",
  category: "Data & charts",
  layout: "full",
  description:
    "One big figure counting up inside a drawing arc, with a label and an optional trend chip. Ticks while counting, sub hit when it lands.",
  durations: d(2.5, 3.5, 5),
  defaultBackground: "solid",
  triggers: [{ type: "number", priority: 4, note: "Any spoken money figure, percentage or multiple (₦45 million, 30%, 3x)." }],
  defaultProps: { value: 45, prefix: "₦", suffix: "M", label: "PROFIT ON ONE UNIT", sublabel: "Bought off-plan in 2023", trend: "up" },
  beatCount: () => 1,
  cues: (p, total) => {
    const start = p.beats?.[0] ?? 8;
    const end = start + Math.round(Math.min(total * 0.4, 42));
    const ticks: Cue[] = [];
    for (let f = start; f < end - 2; f += 3) ticks.push({ at: f, sound: "tick", gain: -14 + ((f - start) / (end - start)) * 6 });
    return [{ at: 0, sound: "whoosh_air", gain: -5 }, ...ticks, { at: end, sound: "sub_hit", gain: -2 }, { at: end + 6, sound: "shimmer", gain: -12 }];
  },
};

export const barChart: PieceMeta<BarChartProps> = {
  id: "bar-chart",
  title: "Bar Chart",
  category: "Data & charts",
  layout: "full",
  description:
    "Vertical bars rise in sequence with counting values; the highlighted bar glows in the accent colour. Up to 6 bars.",
  durations: d(3.5, 5, 6.5),
  defaultBackground: "solid",
  triggers: [{ type: "numbers", priority: 4, note: "2–6 figures spoken within ~8 s (prices by year, area vs area)." }],
  defaultProps: {
    title: "PRICE PER SQM",
    unit: "₦",
    suffix: "K",
    bars: [
      { label: "2021", value: 180 },
      { label: "2022", value: 240 },
      { label: "2023", value: 310 },
      { label: "2024", value: 455, highlight: true },
    ],
  },
  beatCount: (p) => p.bars.length,
  cues: (p, total) => {
    const b = beatsFor(p.bars.length, total, p.beats, 16);
    return [
      { at: 0, sound: "whoosh_deep", gain: -6 },
      ...b.map((at, i) => p.bars[i]?.highlight ? { at, sound: "sub_hit" as Sound, gain: -4 } : { at, sound: "whoosh_air" as Sound, gain: -12 }),
      ...b.filter((_, i) => p.bars[i]?.highlight).map((at) => ({ at: at + 10, sound: "shimmer" as Sound, gain: -12 })),
    ];
  },
};

export const stepsList: PieceMeta<StepsListProps> = {
  id: "steps-list",
  title: "Steps List",
  category: "Cutaways",
  layout: "full",
  description:
    "Numbered steps revealed one per beat along a vertical light line that draws downward. 2–5 items.",
  durations: d(3.5, 5, 7),
  defaultBackground: "solid",
  triggers: [{ type: "list", priority: 4, note: "\"three things\", \"step one\", \"first … second …\" — each item on its spoken word." }],
  defaultProps: { title: "BEFORE YOU BUY OFF-PLAN", items: ["Verify the C of O", "Check the developer's track record", "Get the payment plan in writing"] },
  beatCount: (p) => p.items.length,
  cues: (p, total) => {
    const b = beatsFor(p.items.length, total, p.beats, 18);
    return [{ at: 0, sound: "whoosh_deep", gain: -6 }, ...b.flatMap((at) => [{ at, sound: "whoosh_air" as Sound, gain: -10 }, { at: at + 4, sound: "tick" as Sound, gain: -6 }])];
  },
};

export const comparison: PieceMeta<ComparisonProps> = {
  id: "comparison",
  title: "Comparison",
  category: "Cutaways",
  layout: "full",
  description:
    "Two glass panels slide in from opposite sides, a VS seal lands between them, then the winning side lifts and glows.",
  durations: d(4, 5.5, 7.5),
  defaultBackground: "solid",
  triggers: [{ type: "comparison", priority: 4, note: "\"vs\", \"versus\", \"instead of\", \"compared to\", \"rather than\"." }],
  defaultProps: {
    title: "WHERE YOUR ₦50M GOES",
    left: { label: "Rent", points: ["₦0 equity", "Rises yearly", "Landlord's rules"] },
    right: { label: "Off-plan", points: ["You own it", "+40% on handover", "Pay in instalments"] },
    winner: "right",
  },
  beatCount: () => 3,
  cues: (p, total) => {
    const b = beatsFor(3, total, p.beats, 10);
    return [
      { at: 0, sound: "whoosh_deep", gain: -6 },
      { at: b[0], sound: "whoosh_air", gain: -8 },
      { at: b[1], sound: "whoosh_air", gain: -8 },
      { at: b[1] + 10, sound: "sub_hit", gain: -4 },
      ...(p.winner && p.winner !== "none" ? [{ at: b[2], sound: "shimmer" as Sound, gain: -8 }] : []),
    ];
  },
};

export const toolCard: PieceMeta<ToolCardProps> = {
  id: "tool-card",
  title: "Tool Card",
  category: "Overlays",
  layout: "overlay",
  description:
    "Glass card with a monogram tile that glides in when a tool or product is named. Transparent, sits in the upper safe area above the face.",
  durations: d(2, 3, 4),
  defaultBackground: "transparent",
  triggers: [{ type: "tool", priority: 3, note: "A known tool/product name (ChatGPT, Claude, Python, Excel, Notion, Canva…)." }],
  defaultProps: { name: "Python", tagline: "Cleans 10,000 listings in seconds", glyph: "Py", position: "top" },
  beatCount: () => 1,
  cues: () => [{ at: 0, sound: "whoosh_air", gain: -6 }, { at: 14, sound: "glint", gain: -6 }],
};

export const lowerThird: PieceMeta<LowerThirdProps> = {
  id: "lower-third",
  title: "Lower Third",
  category: "Overlays",
  layout: "overlay",
  description:
    "Name and role reveal behind a drawing accent line, sitting just above the caption zone. Transparent.",
  durations: d(2.5, 3.5, 5),
  defaultBackground: "transparent",
  triggers: [{ type: "intro", priority: 3, note: "\"my name is …\", \"I'm … and I …\" in the first ~15 s." }],
  defaultProps: { name: "Jafar Olawale", role: "Real estate · Lagos" },
  beatCount: () => 1,
  cues: () => [{ at: 0, sound: "whoosh_air", gain: -8 }, { at: 12, sound: "glint", gain: -8 }],
};

/** Where the talking head goes (1080x1920 canvas). The pipeline crops/places the face video into this rect. */
export function pipGeometry(p: PipCardProps = {}) {
  const size = p.size ?? 360;
  const shape = p.shape ?? "rounded";
  const w = size;
  const h = shape === "circle" ? size : Math.round(size * 1.25);
  const pos = p.position ?? "top-right";
  const x = pos.endsWith("left") ? 90 : 1080 - 150 - w;
  const y = pos.startsWith("top") ? 240 : 1920 - 480 - h - 60;
  return { x, y, w, h, shape };
}

export const pipCard: PieceMeta<PipCardProps> = {
  id: "pip-card",
  title: "PiP Talking Head",
  category: "Overlays",
  layout: "overlay",
  description:
    "Themed picture-in-picture frame for the talking head: an accent ring draws itself, the card pops in with a soft glow, optional name chip. Set placeholder:false for real renders: the interior stays transparent so the pipeline can place the face video in it (geometry from pipGeometry). Transparent.",
  durations: d(3, 5, 8),
  defaultBackground: "transparent",
  triggers: [],
  defaultProps: { shape: "rounded", position: "top-right", size: 360, label: "Jafar", placeholder: true },
  beatCount: () => 0,
  cues: () => [{ at: 0, sound: "whoosh_air", gain: -10 }],
};

export const listingCard: PieceMeta<ListingCardProps> = {
  id: "listing-card",
  title: "Listing Card",
  category: "Real estate",
  layout: "full",
  description:
    "Property photo with a slow push-in, then a glass info panel: price lands with a hit, spec chips reveal one by one, status tag glints.",
  durations: d(3.5, 5, 7),
  defaultBackground: "solid",
  triggers: [{ type: "realestate", priority: 4, note: "Property words (bedroom, duplex, sqm, terrace, land, apartment) near a price." }],
  defaultProps: {
    image: "broll/16791339.jpg",
    price: "₦285,000,000",
    title: "4-Bed Contemporary Villa",
    location: "Lekki Phase 1, Lagos",
    specs: ["4 Bed", "5 Bath", "450 sqm", "Pool"],
    tag: "FOR SALE",
  },
  beatCount: (p) => 1 + p.specs.length,
  cues: (p, total) => {
    const b = beatsFor(1 + p.specs.length, total, p.beats, 22);
    return [
      { at: 0, sound: "whoosh_deep", gain: -6 },
      { at: b[0], sound: "sub_hit", gain: -3 },
      ...b.slice(1).map((at) => ({ at, sound: "tick" as Sound, gain: -7 })),
      ...(p.tag ? [{ at: b[b.length - 1] + 8, sound: "glint" as Sound, gain: -6 }] : []),
    ];
  },
};

export const lightSweep: PieceMeta<LightSweepProps> = {
  id: "light-sweep",
  title: "Light Sweep",
  category: "Transitions",
  layout: "transition",
  description:
    "A soft band of warm light sweeps across the frame with a bloom flash at its centre. Put the cut on the middle frame. Transparent.",
  durations: d(0.5, 0.7, 1),
  defaultBackground: "transparent",
  triggers: [{ type: "block-change", priority: 2, note: "Every cut between restructured blocks; cut lands on the middle frame." }],
  defaultProps: { direction: "right" },
  beatCount: () => 0,
  cues: (_p, total) => [{ at: Math.round(total / 2) - 12, sound: "whoosh_deep", gain: -6 }, { at: Math.round(total / 2), sound: "glint", gain: -12 }],
};

export const backdrop: PieceMeta<BackdropProps> = {
  id: "backdrop",
  title: "Cinematic Backdrop",
  category: "Backgrounds",
  layout: "full",
  description:
    "The shared background plate: deep gradient, two slow drifting accent glows, animated film grain and vignette. Every full-screen piece sits on it.",
  durations: d(3, 5, 10),
  defaultBackground: "solid",
  triggers: [],
  defaultProps: { headline: "" },
  beatCount: () => 0,
  cues: () => [],
};

// ---------------------------------------------------------------- batch 1: story & talk pieces

export const quoteCard: PieceMeta<QuoteCardProps> = {
  id: "quote-card",
  title: "Quote Card",
  category: "Kinetic text",
  layout: "full",
  description:
    "A big accent quote mark, then the quote revealing word by word with key words lit in the accent colour; the author and role arrive behind a drawn rule.",
  durations: d(3, 4.5, 6),
  defaultBackground: "solid",
  triggers: [{ type: "quote", priority: 4, note: "\"X said …\", \"as X says …\", \"according to X\": a named person and their words." }],
  defaultProps: { quote: "Be fearful when others are greedy.", author: "Warren Buffett", role: "Investor", highlight: ["fearful", "greedy"] },
  beatCount: () => 2,
  cues: (p, total) => {
    const b = beatsFor(2, total, p.beats, 6);
    return [{ at: 0, sound: "whoosh_air", gain: -6 }, { at: b[0], sound: "shimmer", gain: -12 }, { at: b[1], sound: "glint", gain: -7 }];
  },
};

export const timeline: PieceMeta<TimelineProps> = {
  id: "timeline",
  title: "Timeline",
  category: "Data & charts",
  layout: "full",
  description:
    "A vertical line draws down through 2–5 ages or years; each node lights on its spoken word and the highlighted one glows with a hit.",
  durations: d(3.5, 5, 7),
  defaultBackground: "solid",
  triggers: [{ type: "timeline", priority: 4, note: "2+ ages or years close together: \"at 25, 30, 35\", \"in 2019 … by 2024\", \"age of 11\"." }],
  defaultProps: {
    title: "THE LONG GAME",
    points: [
      { label: "11", caption: "First investment" },
      { label: "30", caption: "Still compounding" },
      { label: "50+", caption: "99% of the wealth", highlight: true },
    ],
  },
  beatCount: (p) => p.points.length,
  cues: (p, total) => {
    const b = beatsFor(p.points.length, total, p.beats, 14);
    return [
      { at: 0, sound: "whoosh_deep", gain: -6 },
      ...b.flatMap((at, i): Cue[] =>
        p.points[i]?.highlight ? [{ at, sound: "sub_hit", gain: -3 }, { at: at + 8, sound: "shimmer", gain: -12 }] : [{ at, sound: "tick", gain: -6 }]),
    ];
  },
};

export const beforeAfter: PieceMeta<BeforeAfterProps> = {
  id: "before-after",
  title: "Before / After",
  category: "Cutaways",
  layout: "full",
  description:
    "Two stacked panels: BEFORE settles in muted, an arrow draws down, then AFTER wipes in glowing while BEFORE dims. Values auto-fit.",
  durations: d(3.5, 5, 6.5),
  defaultBackground: "solid",
  triggers: [{ type: "before-after", priority: 4, note: "\"from X to Y\", \"used to … now\", \"before … after\"." }],
  defaultProps: {
    title: "WHAT CHANGED",
    before: { label: "BEFORE", value: "₦10M", caption: "Off-plan price" },
    after: { label: "AFTER", value: "₦17M", caption: "Fully furnished" },
  },
  beatCount: () => 2,
  cues: (p, total) => {
    const b = beatsFor(2, total, p.beats, 10);
    return [
      { at: 0, sound: "whoosh_air", gain: -7 },
      { at: b[1] - 10, sound: "whoosh_deep", gain: -7 },
      { at: b[1] + 4, sound: "sub_hit", gain: -3 },
      { at: b[1] + 12, sound: "shimmer", gain: -12 },
    ];
  },
};

export const percentRing: PieceMeta<PercentRingProps> = {
  id: "percent-ring",
  title: "Percent Ring",
  category: "Data & charts",
  layout: "full",
  description:
    "A thick ring fills to the percentage while the number counts up, with a glowing head on the arc and a label underneath. Used instead of the stat counter for percentages.",
  durations: d(2.5, 3.5, 5),
  defaultBackground: "solid",
  triggers: [{ type: "percent", priority: 4, note: "Any spoken percentage up to 100% (\"99%\", \"thirty percent\")." }],
  defaultProps: { value: 99, label: "OF HIS WEALTH", sublabel: "came after he turned 50" },
  beatCount: () => 1,
  cues: (p, total) => {
    const start = p.beats?.[0] ?? 8;
    const end = start + Math.round(Math.min(total * 0.45, 48));
    const ticks: Cue[] = [];
    for (let f = start; f < end - 2; f += 4) ticks.push({ at: f, sound: "tick", gain: -15 + ((f - start) / (end - start)) * 6 });
    return [{ at: 0, sound: "whoosh_air", gain: -6 }, ...ticks, { at: end, sound: "sub_hit", gain: -3 }, { at: end + 6, sound: "shimmer", gain: -11 }];
  },
};

export const callout: PieceMeta<CalloutProps> = {
  id: "callout",
  title: "Callout",
  category: "Overlays",
  layout: "overlay",
  description:
    "A key term in a dark pill with a hand-drawn accent underline (or circle) that draws itself, plus a small note. Transparent, sits in the free band away from the face.",
  durations: d(1.5, 2.2, 3),
  defaultBackground: "transparent",
  triggers: [{ type: "keyterm", priority: 2, note: "First strong mention of the talk's key term (a content word said 4+ times)." }],
  defaultProps: { text: "COMPOUNDING", note: "the whole idea", position: "top", mark: "underline" },
  beatCount: () => 1,
  cues: () => [{ at: 0, sound: "whoosh_air", gain: -11 }, { at: 10, sound: "glint", gain: -9 }],
};

export const endCard: PieceMeta<EndCardProps> = {
  id: "end-card",
  title: "End Card",
  category: "Social proof & CTA",
  layout: "full",
  description:
    "Closing card: avatar (photo or monogram) with a glowing ring, name and role, then a pulsing call-to-action button with a light sweep and small action chips.",
  durations: d(2.5, 3.5, 5),
  defaultBackground: "solid",
  triggers: [{ type: "cta", priority: 5, note: "\"send me a DM\", \"follow\", \"link in bio\", or the sign-off in the last quarter of the talk." }],
  defaultProps: { name: "Jafar Olawale", role: "Your Property Padi", cta: "DM ME \"PADI\"", sub: "Lagos property, explained simply", avatar: "", actions: ["FOLLOW", "SAVE", "SHARE"] },
  beatCount: () => 2,
  cues: (p, total) => {
    const b = beatsFor(2, total, p.beats, 8);
    return [{ at: 0, sound: "whoosh_deep", gain: -6 }, { at: b[0], sound: "glint", gain: -8 }, { at: b[1], sound: "sub_hit", gain: -3 }, { at: b[1] + 8, sound: "shimmer", gain: -10 }];
  },
};

// ---------------------------------------------------------------- batch 2: data & real estate

export const lineChart: PieceMeta<LineChartProps> = {
  id: "line-chart",
  title: "Line Chart",
  category: "Data & charts",
  layout: "full",
  description:
    "A glowing line draws through 3–8 points over a soft gradient area; each dot lands on its spoken word and the last value is called out.",
  durations: d(3.5, 5, 7),
  defaultBackground: "solid",
  triggers: [{ type: "trend", priority: 5, note: "3+ figures tied to years within ~10 s (prices by year, growth over time)." }],
  defaultProps: {
    title: "PRICE PER SQM",
    unit: "₦",
    suffix: "K",
    points: [
      { label: "2020", value: 150 },
      { label: "2021", value: 180 },
      { label: "2022", value: 240 },
      { label: "2023", value: 310 },
      { label: "2024", value: 455 },
    ],
  },
  beatCount: (p) => p.points.length,
  cues: (p, total) => {
    const b = beatsFor(p.points.length, total, p.beats, 14);
    const last = b[b.length - 1];
    return [
      { at: 0, sound: "whoosh_deep", gain: -6 },
      ...b.slice(0, -1).map((at) => ({ at, sound: "tick" as Sound, gain: -8 })),
      { at: last, sound: "sub_hit", gain: -3 },
      { at: last + 8, sound: "shimmer", gain: -11 },
    ];
  },
};

export const kpiRow: PieceMeta<KpiRowProps> = {
  id: "kpi-row",
  title: "KPI Row",
  category: "Data & charts",
  layout: "full",
  description:
    "2–4 glass tiles, each a big figure with a label, landing one by one on the spoken numbers; the highlighted tile glows.",
  durations: d(3.5, 5, 6.5),
  defaultBackground: "solid",
  triggers: [{ type: "kpis", priority: 4, note: "3+ figures of different kinds within ~10 s (price, rent, ROI, years)." }],
  defaultProps: {
    title: "ONE STUDIO, THE NUMBERS",
    items: [
      { label: "PRICE", value: "₦15M", sub: "fully furnished" },
      { label: "PER NIGHT", value: "₦70K" },
      { label: "PER YEAR", value: "₦24M", highlight: true },
      { label: "LEASE", value: "15 YRS" },
    ],
  },
  beatCount: (p) => p.items.length,
  cues: (p, total) => {
    const b = beatsFor(p.items.length, total, p.beats, 12);
    return [
      { at: 0, sound: "whoosh_air", gain: -6 },
      ...b.flatMap((at, i): Cue[] =>
        p.items[i]?.highlight ? [{ at, sound: "sub_hit", gain: -3 }, { at: at + 8, sound: "shimmer", gain: -12 }] : [{ at, sound: "tick", gain: -6 }]),
    ];
  },
};

export const marketStats: PieceMeta<MarketStatsProps> = {
  id: "market-stats",
  title: "Market Stats",
  category: "Real estate",
  layout: "full",
  description:
    "An area card: photo header with a location pin and tag, then 2–4 stat rows that slide in with hairline dividers as each figure is said.",
  durations: d(3.5, 5, 6.5),
  defaultBackground: "solid",
  triggers: [{ type: "area-stats", priority: 4, note: "A Lagos/Abuja area name with 2+ figures within ~15 s." }],
  defaultProps: {
    location: "Abule-Ijesha, Yaba",
    subtitle: "Lagos Mainland",
    image: "broll/38040969.jpg",
    tag: "HIGH DEMAND",
    stats: [
      { label: "Studio, off-plan", value: "₦10M" },
      { label: "Shortlet per night", value: "₦70K" },
      { label: "Yearly potential", value: "₦24M" },
    ],
  },
  beatCount: (p) => p.stats.length,
  cues: (p, total) => {
    const b = beatsFor(p.stats.length, total, p.beats, 18);
    return [
      { at: 0, sound: "whoosh_deep", gain: -6 },
      { at: 10, sound: "glint", gain: -9 },
      ...b.map((at, i) => ({ at, sound: (i === b.length - 1 ? "sub_hit" : "tick") as Sound, gain: i === b.length - 1 ? -4 : -7 })),
    ];
  },
};

export const mapCallout: PieceMeta<MapCalloutProps> = {
  id: "map-callout",
  title: "Map Callout",
  category: "Real estate",
  layout: "full",
  description:
    "A stylised street grid (not to scale): the main pin drops with a pulse, then dashed routes draw out to 1–3 landmarks with travel-time chips.",
  durations: d(3.5, 5, 6.5),
  defaultBackground: "solid",
  triggers: [{ type: "proximity", priority: 4, note: "A place plus \"close to / walk to / minutes from / access to\" a landmark." }],
  defaultProps: {
    place: "Abule-Ijesha",
    area: "Yaba, Lagos",
    landmarks: [
      { name: "UNILAG", time: "5 MIN" },
      { name: "Yabatech", time: "WALK" },
      { name: "The Island", time: "VIA 3RD MAINLAND" },
    ],
  },
  beatCount: (p) => 1 + p.landmarks.length,
  cues: (p, total) => {
    const b = beatsFor(1 + p.landmarks.length, total, p.beats, 10);
    return [
      { at: 0, sound: "whoosh_air", gain: -7 },
      { at: b[0], sound: "sub_hit", gain: -4 },
      ...b.slice(1).map((at) => ({ at, sound: "whoosh_air" as Sound, gain: -12 })),
      ...b.slice(1).map((at) => ({ at: at + 14, sound: "tick" as Sound, gain: -7 })),
    ];
  },
};

export const flywheel: PieceMeta<FlywheelProps> = {
  id: "flywheel",
  title: "Flywheel",
  category: "Cutaways",
  layout: "full",
  description:
    "3–5 stages on a slowly turning ring with arrows between them and the core idea in the centre; each stage lights on its beat. With no stages it becomes a pulsing concept ring.",
  durations: d(3.5, 5, 7),
  defaultBackground: "solid",
  triggers: [{ type: "concept", priority: 2, note: "\"ripple effect\", \"snowball\", \"cycle\", \"loop\", \"flywheel\", \"compound effect\"." }],
  defaultProps: { title: "HOW IT COMPOUNDS", center: "COMPOUNDING", steps: ["Invest", "Earn", "Reinvest", "Grow"] },
  beatCount: (p) => Math.max(1, p.steps.length),
  cues: (p, total) => {
    const b = beatsFor(Math.max(1, p.steps.length), total, p.beats, 14);
    return [
      { at: 0, sound: "whoosh_deep", gain: -6 },
      { at: 8, sound: "shimmer", gain: -14 },
      ...b.map((at) => ({ at, sound: "tick" as Sound, gain: -7 })),
      { at: b[b.length - 1] + 12, sound: "sub_hit", gain: -5 },
    ];
  },
};

// ---------------------------------------------------------------- batch 3: transitions, plates, social proof, mockups, tech

export const zoomBurst: PieceMeta<ZoomBurstProps> = {
  id: "zoom-burst",
  title: "Zoom Burst",
  category: "Transitions",
  layout: "transition",
  description: "Light streaks rush outward from the centre with an expanding ring and a white flash on the middle frame, like punching through the cut. Transparent.",
  durations: d(0.5, 0.7, 1),
  defaultBackground: "transparent",
  triggers: [{ type: "block-change", priority: 2, note: "Rotates with the light sweep and shape reveal at block changes (--transitions mix)." }],
  defaultProps: { streaks: 28 },
  beatCount: () => 0,
  cues: (_p, total) => [{ at: Math.round(total / 2) - 10, sound: "whoosh_air", gain: -6 }, { at: Math.round(total / 2), sound: "sub_hit", gain: -10 }],
};

export const shapeReveal: PieceMeta<ShapeRevealProps> = {
  id: "shape-reveal",
  title: "Shape Reveal",
  category: "Transitions",
  layout: "transition",
  description: "An accent circle (or diamond) swells to cover the frame on the middle frame, then a hole opens from the centre to reveal the next shot. Transparent.",
  durations: d(0.5, 0.75, 1),
  defaultBackground: "transparent",
  triggers: [{ type: "block-change", priority: 2, note: "Rotates with the light sweep and zoom burst at block changes (--transitions mix)." }],
  defaultProps: { shape: "circle" },
  beatCount: () => 0,
  cues: (_p, total) => [{ at: 0, sound: "whoosh_deep", gain: -8 }, { at: Math.round(total / 2), sound: "glint", gain: -12 }],
};

export const gridBackdrop: PieceMeta<BackdropProps> = {
  id: "grid-backdrop",
  title: "Grid Backdrop",
  category: "Backgrounds",
  layout: "full",
  description: "Tech plate: a perspective grid floor drifting toward the camera under the accent glows. Use on any full-screen piece with plate=\"grid\".",
  durations: d(3, 5, 10),
  defaultBackground: "solid",
  triggers: [],
  defaultProps: { headline: "", plate: "grid" },
  beatCount: () => 0,
  cues: () => [],
};

export const textureBackdrop: PieceMeta<BackdropProps> = {
  id: "texture-backdrop",
  title: "Texture Backdrop",
  category: "Backgrounds",
  layout: "full",
  description: "Warmer plate: brushed diagonal bands, heavier grain and a soft top light. Use on any full-screen piece with plate=\"texture\".",
  durations: d(3, 5, 10),
  defaultBackground: "solid",
  triggers: [],
  defaultProps: { headline: "", plate: "texture" },
  beatCount: () => 0,
  cues: () => [],
};

export const testimonial: PieceMeta<TestimonialProps> = {
  id: "testimonial",
  title: "Testimonial",
  category: "Social proof & CTA",
  layout: "full",
  description: "A glass review card: stars fill one by one, the quote reveals, then the reviewer (photo or monogram) with role and source.",
  durations: d(3.5, 5, 6.5),
  defaultBackground: "solid",
  triggers: [{ type: "testimonial", priority: 4, note: "\"a client told me / said …\", \"one of my tenants said …\"." }],
  defaultProps: { quote: "I made my money back in under three years. Best decision I've made.", name: "Adaeze O.", role: "Shortlet investor, Yaba", rating: 5, source: "Client review", avatar: "" },
  beatCount: () => 2,
  cues: (p, total) => {
    const b = beatsFor(2, total, p.beats, 6);
    const stars = Math.max(0, Math.min(5, Math.round(p.rating ?? 5)));
    return [
      { at: 0, sound: "whoosh_air", gain: -7 },
      ...Array.from({ length: stars }, (_, i): Cue => ({ at: b[0] + i * 4, sound: "tick", gain: -9 })),
      { at: b[1], sound: "glint", gain: -8 },
    ];
  },
};

export const clientsStrip: PieceMeta<ClientsStripProps> = {
  id: "clients-strip",
  title: "Clients Strip",
  category: "Social proof & CTA",
  layout: "overlay",
  description: "\"Worked with\" band: a small title and a slow drifting row of name chips in the free band above the face. Transparent; names are text, never fake logos.",
  durations: d(2.5, 3.5, 5),
  defaultBackground: "transparent",
  triggers: [{ type: "clients", priority: 3, note: "\"worked with / partnered with / featured on / as seen on\" followed by names." }],
  defaultProps: { title: "WORKED WITH", names: ["Hamlet", "Lagos Shortlets", "Yaba Estates", "Mainland Homes", "PadiSpace"], position: "top" },
  beatCount: () => 1,
  cues: () => [{ at: 0, sound: "whoosh_air", gain: -10 }, { at: 12, sound: "shimmer", gain: -14 }],
};

export const phoneMockup: PieceMeta<PhoneMockupProps> = {
  id: "phone-mockup",
  title: "Phone Mockup",
  category: "Mockups",
  layout: "full",
  description: "A phone swings in from a 3D tilt and settles; its screen (any image under public/) scrolls slowly, with an optional tap ripple and caption.",
  durations: d(3.5, 5, 7),
  defaultBackground: "solid",
  triggers: [{ type: "app", priority: 3, note: "\"download / open / on the app\", an app or product name with \"app\"." }],
  defaultProps: { screen: "", title: "HAMLET APP", caption: "List your shortlet in minutes", tap: { x: 0.5, y: 0.72 } },
  beatCount: () => 2,
  cues: (p, total) => {
    const b = beatsFor(2, total, p.beats, 18);
    return [{ at: 0, sound: "whoosh_deep", gain: -6 }, { at: 16, sound: "glint", gain: -10 }, ...(p.tap ? [{ at: b[1], sound: "tick" as Sound, gain: -5 }] : [])];
  },
};

export const browserMockup: PieceMeta<BrowserMockupProps> = {
  id: "browser-mockup",
  title: "Browser Mockup",
  category: "Mockups",
  layout: "full",
  description: "A browser window rises in, the URL types into the address bar, then the page (any image under public/) loads and scrolls.",
  durations: d(3.5, 5, 7),
  defaultBackground: "solid",
  triggers: [{ type: "website", priority: 3, note: "\"website\", \"dot com\", \"link in bio\" with a brand or domain." }],
  defaultProps: { url: "hamlet.ng", screen: "", title: "" },
  beatCount: () => 1,
  cues: (p, total) => {
    const b = beatsFor(1, total, p.beats, 10);
    const typed = Math.min(30, p.url.length * 2);
    return [
      { at: 0, sound: "whoosh_air", gain: -7 },
      ...Array.from({ length: Math.ceil(typed / 4) }, (_, i): Cue => ({ at: b[0] + i * 4, sound: "tick", gain: -14 })),
      { at: b[0] + typed + 4, sound: "glint", gain: -9 },
    ];
  },
};

export const codeBlock: PieceMeta<CodeBlockProps> = {
  id: "code-block",
  title: "Code Block",
  category: "Tech",
  layout: "full",
  description: "An editor/terminal window: lines type in with light syntax colouring and a blinking cursor, then an optional output line lands with a tick.",
  durations: d(3.5, 5, 7),
  defaultBackground: "solid",
  triggers: [{ type: "code", priority: 2, note: "\"script / code / query / terminal / function\" near a coding tool (Python, SQL, pandas…)." }],
  defaultProps: {
    file: "clean_listings.py",
    lines: ["import pandas as pd", "df = pd.read_csv(\"listings.csv\")", "df = df.dropna(subset=[\"price\"])", "print(len(df), \"clean rows\")"],
    output: "10,000 clean rows",
  },
  beatCount: (p) => p.lines.length,
  cues: (p, total) => {
    const b = beatsFor(p.lines.length, total, p.beats, 10);
    const out = b[b.length - 1] + 18;
    return [{ at: 0, sound: "whoosh_air", gain: -8 }, ...b.map((at) => ({ at, sound: "tick" as Sound, gain: -11 })), ...(p.output ? [{ at: out, sound: "glint", gain: -7 } as Cue] : [])];
  },
};

export const pipeline: PieceMeta<PipelineProps> = {
  id: "pipeline",
  title: "Pipeline",
  category: "Tech",
  layout: "full",
  description: "3–5 stage nodes stacked top to bottom, linked by drawing arrows with data dots flowing through; each node lights on its spoken step.",
  durations: d(3.5, 5, 7),
  defaultBackground: "solid",
  triggers: [{ type: "process", priority: 3, note: "\"you X, then you Y, then Z\" chains (2+ \"then\" within ~15 s)." }],
  defaultProps: {
    title: "THE DATA PIPELINE",
    steps: [
      { label: "Collect", sub: "Scrape 10k listings" },
      { label: "Clean", sub: "Python + pandas" },
      { label: "Analyse", sub: "Price per sqm by area" },
      { label: "Decide", sub: "Where to buy" },
    ],
  },
  beatCount: (p) => p.steps.length,
  cues: (p, total) => {
    const b = beatsFor(p.steps.length, total, p.beats, 12);
    return [{ at: 0, sound: "whoosh_deep", gain: -7 }, ...b.map((at, i) => ({ at, sound: (i === b.length - 1 ? "sub_hit" : "tick") as Sound, gain: i === b.length - 1 ? -4 : -8 }))];
  },
};

export const matrix2x2: PieceMeta<MatrixProps> = {
  id: "matrix-2x2",
  title: "2×2 Matrix",
  category: "Tech",
  layout: "full",
  description: "Two axes draw in, four quadrants fade up with labels, then a glowing dot lands in the highlighted quadrant.",
  durations: d(3.5, 5, 6.5),
  defaultBackground: "solid",
  triggers: [{ type: "matrix", priority: 3, note: "Two \"high/low X\" pairs close together (\"high risk … low return\")." }],
  defaultProps: {
    title: "RISK VS RETURN",
    xAxis: ["LOW RISK", "HIGH RISK"],
    yAxis: ["LOW RETURN", "HIGH RETURN"],
    quadrants: ["Shortlets", "Crypto", "Savings", "Land banking"],
    highlight: 0,
  },
  beatCount: () => 2,
  cues: (p, total) => {
    const b = beatsFor(2, total, p.beats, 14);
    return [{ at: 0, sound: "whoosh_air", gain: -7 }, { at: b[0], sound: "tick", gain: -7 }, { at: b[1], sound: "sub_hit", gain: -4 }, { at: b[1] + 8, sound: "shimmer", gain: -12 }];
  },
};

export const bigWords: PieceMeta<BigWordsProps> = {
  id: "big-words",
  title: "Big Words",
  category: "Kinetic text",
  layout: "overlay",
  description:
    "Editorial: up to 3 huge white words fill the frame over the footage, one per line with equal margins, each appearing exactly as it's said. No bounce, no colour per word. Transparent.",
  durations: d(1.5, 2.5, 4),
  defaultBackground: "transparent",
  triggers: [{ type: "emphasis", priority: 3, note: "Editorial style (--style editorial): the strong-statement detector uses big words instead of the big statement." }],
  defaultProps: { words: ["BET", "ON", "YOURSELF"], color: "#FFFFFF", dim: 0.35, layout: "fill" },
  beatCount: (p) => p.words.length,
  cues: () => [],
};

/** Order here = order in the gallery. */
// ---------------------------------------------------------------- batch 4 (2026-12-22): engagement & explainer pieces

/** Typing speed shared by the search bar component and its SFX. */
export const searchTyping = (query: string) => ({ start: 10, span: Math.round(Math.min(query.length * 1.6, 45)) });

export type SearchBarProps = { query: string; suggestions?: string[]; position?: "top" | "middle" | number };
export type NotificationProps = { app: string; title: string; body?: string; time?: string; glyph?: string; position?: "top" | "middle" | number };
export type ChatThreadProps = { title?: string; messages: { from: "them" | "me"; text: string }[] };
export type MythFactProps = { myth: string; fact: string; mythLabel?: string; factLabel?: string };
export type ChecklistProps = { title?: string; items: { text: string; ok?: boolean }[]; position?: "top" | "middle" | number };
export type ChapterBarProps = { index: number; total: number; label: string; kicker?: string };
/** x, y, r in frame pixels (1080x1920) of the thing to point at; the label sits on `side` of it. */
export type AnnotateProps = { x: number; y: number; r?: number; label: string; side?: "left" | "right"; shape?: "circle" | "box" };
/** Rooms on a grid of `cols` x `rows` units (x, y, w, h in units). Only ever a real layout. */
export type FloorPlanProps = {
  title?: string;
  area?: string;
  cols?: number;
  rows?: number;
  rooms: { name: string; x: number; y: number; w: number; h: number; size?: string; highlight?: boolean }[];
};

export const searchBar: PieceMeta<SearchBarProps> = {
  id: "search-bar",
  title: "Search Bar",
  category: "Overlays",
  layout: "overlay",
  description:
    "A search bar in the free band: the query types itself with a blinking caret, then up to 3 suggestions drop in under it. Transparent; turns to glass with `glass`.",
  durations: d(2.5, 3.5, 5),
  defaultBackground: "transparent",
  triggers: [{ type: "search", priority: 3, note: "\"google / search for / look up …\": the words he says he searched." }],
  defaultProps: { query: "how to verify C of O in Lagos", suggestions: ["Lagos land registry search", "C of O vs governor's consent"], position: "top" },
  beatCount: () => 1,
  cues: (p) => {
    const { start, span } = searchTyping(p.query);
    const ticks: Cue[] = [];
    for (let f = start; f < start + span; f += 3) ticks.push({ at: f, sound: "tick", gain: -16 });
    return [{ at: 0, sound: "whoosh_air", gain: -11 }, ...ticks, ...(p.suggestions?.length ? [{ at: start + span + 6, sound: "glint" as Sound, gain: -10 }] : [])];
  },
};

export const notification: PieceMeta<NotificationProps> = {
  id: "notification",
  title: "Notification",
  category: "Social proof & CTA",
  layout: "overlay",
  description:
    "A phone-style banner drops in from the top: app icon, app name and time, a bold title and one line of body. Only for a message that really came in.",
  durations: d(2, 3, 4),
  defaultBackground: "transparent",
  triggers: [{ type: "message", priority: 3, note: "\"I got a message / an email / a notification / an alert …\"." }],
  defaultProps: { app: "Hamlet", title: "New booking: 3 nights", body: "Yaba 2-bed apartment, check-in Friday", time: "now", glyph: "H", position: "top" },
  beatCount: () => 1,
  cues: () => [{ at: 0, sound: "whoosh_air", gain: -12 }, { at: 9, sound: "glint", gain: -6 }],
};

export const chatThread: PieceMeta<ChatThreadProps> = {
  id: "chat-thread",
  title: "Chat Thread",
  category: "Social proof & CTA",
  layout: "full",
  description:
    "A short text conversation: their bubbles (glass, left) arrive after typing dots, his replies (accent, right) pop in on their beats. 2–5 messages, real words only.",
  durations: d(3.5, 5, 7),
  defaultBackground: "solid",
  triggers: [{ type: "chat", priority: 3, note: "\"he texted me / messaged me / sent me a DM / asked me …\" followed by what was said." }],
  defaultProps: {
    title: "A CLIENT, LAST WEEK",
    messages: [
      { from: "them", text: "Is the land in Ibeju-Lekki safe to buy?" },
      { from: "me", text: "Ask for the survey plan first." },
      { from: "them", text: "They said it's under excision" },
      { from: "me", text: "Then check it at the registry before you pay anything." },
    ],
  },
  beatCount: (p) => p.messages.length,
  cues: (p, total) => {
    const b = beatsFor(p.messages.length, total, p.beats, 14);
    return [{ at: 0, sound: "whoosh_air", gain: -8 }, ...b.map((at, i): Cue => ({ at, sound: p.messages[i].from === "me" ? "glint" : "tick", gain: p.messages[i].from === "me" ? -9 : -6 }))];
  },
};

export const mythFact: PieceMeta<MythFactProps> = {
  id: "myth-fact",
  title: "Myth vs Fact",
  category: "Cutaways",
  layout: "full",
  description:
    "The belief appears on a card, gets struck through and stamped MYTH, then the truth rises on a lit card with a drawing tick and a FACT label.",
  durations: d(3.5, 5, 6.5),
  defaultBackground: "solid",
  triggers: [{ type: "myth", priority: 4, note: "\"people think / most people believe … but / actually / the truth is …\", or the word myth." }],
  defaultProps: { myth: "You need ₦50M to start in real estate", fact: "You can start with land in a growing area", mythLabel: "MYTH", factLabel: "FACT" },
  beatCount: () => 2,
  cues: (p, total) => {
    const b = beatsFor(2, total, p.beats, 10);
    return [{ at: 0, sound: "whoosh_air", gain: -7 }, { at: b[0] + 16, sound: "sub_hit", gain: -4 }, { at: b[1], sound: "whoosh_deep", gain: -9 }, { at: b[1] + 14, sound: "shimmer", gain: -10 }];
  },
};

export const checklist: PieceMeta<ChecklistProps> = {
  id: "checklist",
  title: "Checklist",
  category: "Overlays",
  layout: "overlay",
  description:
    "A floating card of 2–5 items in the free band: each box ticks green (or crosses red for `ok: false`) on its spoken beat. Made for documents and due-diligence checks.",
  durations: d(3, 4.5, 6),
  defaultBackground: "transparent",
  triggers: [{ type: "checklist", priority: 3, note: "\"make sure you have / ask for / check …\" followed by 2+ items." }],
  defaultProps: {
    title: "BEFORE YOU PAY",
    items: [{ text: "Survey plan" }, { text: "C of O or Governor's consent" }, { text: "Registry search" }, { text: "\"Trust me\" receipt", ok: false }],
    position: "top",
  },
  beatCount: (p) => p.items.length,
  cues: (p, total) => {
    const b = beatsFor(p.items.length, total, p.beats, 12);
    return [{ at: 0, sound: "whoosh_air", gain: -11 }, ...b.map((at, i): Cue => (p.items[i].ok === false ? { at, sound: "sub_hit", gain: -12 } : { at, sound: "tick", gain: -7 }))];
  },
};

export const chapterBar: PieceMeta<ChapterBarProps> = {
  id: "chapter-bar",
  title: "Chapter Bar",
  category: "Overlays",
  layout: "overlay",
  description:
    "A slim progress pill along the top: \"02 / 05\" and the point's name, over a segmented bar whose current segment fills. Keeps viewers through numbered tips.",
  durations: d(2, 2.8, 3.5),
  defaultBackground: "transparent",
  triggers: [{ type: "chapter", priority: 2, note: "3+ numbered points: \"tip one / number two / step three / mistake four\"." }],
  defaultProps: { index: 2, total: 5, label: "Check the title", kicker: "TIP" },
  beatCount: () => 1,
  cues: () => [{ at: 0, sound: "tick", gain: -9 }, { at: 12, sound: "glint", gain: -13 }],
};

export const annotate: PieceMeta<AnnotateProps> = {
  id: "annotate",
  title: "Annotate",
  category: "Overlays",
  layout: "overlay",
  description:
    "Points at something in the shot: a hand-drawn circle (or box) draws around it, a curved arrow draws from a small label. Coordinates come from looking at the frame.",
  durations: d(1.8, 2.5, 3.5),
  defaultBackground: "transparent",
  triggers: [{ type: "pointer", priority: 1, note: "Hand-placed with --add: \"look at this / right there / this building\", x/y read off the frame." }],
  defaultProps: { x: 640, y: 760, r: 130, label: "The new road", side: "left", shape: "circle" },
  beatCount: () => 1,
  cues: () => [{ at: 2, sound: "whoosh_air", gain: -13 }, { at: 16, sound: "glint", gain: -9 }],
};

export const floorPlan: PieceMeta<FloorPlanProps> = {
  id: "floor-plan",
  title: "Floor Plan",
  category: "Real estate",
  layout: "full",
  description:
    "A blueprint-style plan on a glass card: outer walls draw, rooms draw in one by one with name and size, then the total area lands. Real layouts only.",
  durations: d(4, 5.5, 7),
  defaultBackground: "solid",
  triggers: [{ type: "layout", priority: 3, note: "\"floor plan / layout\" near bedrooms or square metres. Rooms must come from the real plan." }],
  defaultProps: {
    title: "THE LAYOUT",
    area: "3 BED · 145 SQM",
    cols: 10,
    rows: 9,
    rooms: [
      { name: "Living", x: 0, y: 0, w: 6, h: 5, size: "38 sqm", highlight: true },
      { name: "Kitchen", x: 6, y: 0, w: 4, h: 3, size: "14 sqm" },
      { name: "Bath", x: 6, y: 3, w: 4, h: 2, size: "7 sqm" },
      { name: "Master", x: 0, y: 5, w: 4, h: 4, size: "20 sqm" },
      { name: "Bed 2", x: 4, y: 5, w: 3, h: 4, size: "14 sqm" },
      { name: "Bed 3", x: 7, y: 5, w: 3, h: 4, size: "13 sqm" },
    ],
  },
  beatCount: (p) => p.rooms.length,
  cues: (p, total) => {
    const b = beatsFor(p.rooms.length, total, p.beats, 22);
    return [{ at: 0, sound: "whoosh_deep", gain: -7 }, ...b.map((at): Cue => ({ at, sound: "tick", gain: -10 })), { at: Math.round(total * 0.7), sound: "shimmer", gain: -10 }];
  },
};

export const CATALOG = [
  hookTitle,
  bigStatement,
  bigWords,
  quoteCard,
  statCounter,
  percentRing,
  barChart,
  lineChart,
  kpiRow,
  timeline,
  stepsList,
  comparison,
  beforeAfter,
  flywheel,
  toolCard,
  lowerThird,
  pipCard,
  callout,
  listingCard,
  marketStats,
  mapCallout,
  endCard,
  testimonial,
  clientsStrip,
  phoneMockup,
  browserMockup,
  codeBlock,
  pipeline,
  matrix2x2,
  lightSweep,
  zoomBurst,
  shapeReveal,
  backdrop,
  gridBackdrop,
  textureBackdrop,
  searchBar,
  notification,
  chatThread,
  mythFact,
  checklist,
  chapterBar,
  annotate,
  floorPlan,
] as unknown as PieceMeta[];

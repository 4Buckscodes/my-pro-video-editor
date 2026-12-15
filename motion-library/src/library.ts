import type React from "react";
import { CATALOG, type PieceMeta } from "./catalog.ts";
import { BarChart, StatCounter } from "./pieces/data";
import { Comparison, StepsList } from "./pieces/cutaways";
import { LowerThird, ToolCard } from "./pieces/overlays";
import { ListingCard } from "./pieces/realestate";
import { BigStatement, HookTitle } from "./pieces/text";
import { Backdrop, LightSweep } from "./pieces/transitions";
import { BeforeAfter, PercentRing, QuoteCard, Timeline } from "./pieces/story";
import { Callout, EndCard } from "./pieces/cta";
import { Flywheel, KpiRow, LineChart } from "./pieces/data2";
import { MapCallout, MarketStats } from "./pieces/realestate2";
import { GridBackdrop, ShapeReveal, TextureBackdrop, ZoomBurst } from "./pieces/transitions2";
import { ClientsStrip, Testimonial } from "./pieces/social";
import { BrowserMockup, PhoneMockup } from "./pieces/mockups";
import { CodeBlock, Matrix2x2, Pipeline } from "./pieces/tech";
import { BigWords } from "./pieces/editorial";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyPiece = React.FC<any>;

/** Composition id (= catalog id) → component. */
export const COMPONENTS: Record<string, AnyPiece> = {
  "hook-title": HookTitle,
  "big-statement": BigStatement,
  "stat-counter": StatCounter,
  "bar-chart": BarChart,
  "steps-list": StepsList,
  comparison: Comparison,
  "tool-card": ToolCard,
  "lower-third": LowerThird,
  "listing-card": ListingCard,
  "light-sweep": LightSweep,
  backdrop: Backdrop,
  "quote-card": QuoteCard,
  timeline: Timeline,
  "before-after": BeforeAfter,
  "percent-ring": PercentRing,
  callout: Callout,
  "end-card": EndCard,
  "line-chart": LineChart,
  "kpi-row": KpiRow,
  "market-stats": MarketStats,
  "map-callout": MapCallout,
  flywheel: Flywheel,
  "zoom-burst": ZoomBurst,
  "shape-reveal": ShapeReveal,
  "grid-backdrop": GridBackdrop,
  "texture-backdrop": TextureBackdrop,
  testimonial: Testimonial,
  "clients-strip": ClientsStrip,
  "phone-mockup": PhoneMockup,
  "browser-mockup": BrowserMockup,
  "code-block": CodeBlock,
  pipeline: Pipeline,
  "matrix-2x2": Matrix2x2,
  "big-words": BigWords,
};

export const LIBRARY: { meta: PieceMeta; component: AnyPiece }[] = CATALOG.map((meta) => {
  const component = COMPONENTS[meta.id];
  if (!component) throw new Error(`No component registered for catalog id "${meta.id}"`);
  return { meta, component };
});

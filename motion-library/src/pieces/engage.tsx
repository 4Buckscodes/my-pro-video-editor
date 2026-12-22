import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import {
  annotate,
  chapterBar,
  chatThread,
  notification,
  searchBar,
  searchTyping,
  type AnnotateProps,
  type ChapterBarProps,
  type ChatThreadProps,
  type NotificationProps,
  type SearchBarProps,
} from "../catalog.ts";
import { definePiece, fitSize } from "../system/definePiece";
import { beatsFor, EASE_IN, EASE_IN_OUT, EASE_OUT, life, mix, prog, reveal } from "../system/motion";
import { H, SAFE, SAFE_W, SafeArea, W } from "../system/safezone";
import { Glass, Kicker } from "../system/Stage";
import { alpha, panelStyle, useTheme, type Theme } from "../system/theme";

// Batch 4 (2026-12-22): engagement pieces. Overlays are transparent and sit in the free band away from the face; like the
// tool card they use a tinted fill by default and turn to real glass with `glass` (panelStyle).

/** Top y for an overlay of height h: "top" band, "middle", or an exact y from the face map. */
export const topFor = (position: "top" | "middle" | number | undefined, h: number) =>
  typeof position === "number" ? Math.min(Math.max(position, SAFE.top), H - SAFE.bottom - h) : position === "middle" ? 760 : SAFE.top + 40;

/** The overlay card fill shared by the batch 4 overlays. */
export const overlayPanel = (t: Theme): React.CSSProperties =>
  panelStyle(t, {
    background: `linear-gradient(160deg, ${alpha(t.colors.bg2, 0.94)}, ${alpha(t.colors.bg, 0.9)})`,
    border: `1.5px solid ${t.colors.edge}`,
    boxShadow: t.mode === "light" ? "0 18px 40px rgba(30,24,12,0.14), 0 2px 6px rgba(30,24,12,0.06)" : "0 30px 70px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.15)",
  });

const Mag: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ flex: "none" }}>
    <circle cx={10} cy={10} r={6.5} fill="none" stroke={color} strokeWidth={2.6} />
    <path d="M15 15l6 6" stroke={color} strokeWidth={2.8} strokeLinecap="round" />
  </svg>
);

// ---------------------------------------------------------------- Search Bar

const SearchBarScene: React.FC<SearchBarProps> = ({ query, suggestions = [], position = "top" }) => {
  const t = useTheme();
  const frame = useCurrentFrame();
  const { durationInFrames: total } = useVideoConfig();
  const { inP, outP } = life(frame, total, 18, 12);
  const { start, span } = searchTyping(query);
  const typed = Math.round(query.length * prog(frame, start, span, (x) => x));
  const done = frame >= start + span;
  const caret = !done || Math.floor((frame - start - span) / 8) % 2 === 0 ? 1 : 0;
  const sugs = suggestions.slice(0, 3);
  const barH = 124;
  const top = topFor(position, barH + (sugs.length ? 30 + sugs.length * 86 : 0));
  const size = fitSize(query.length, 640, 44, 0.52);
  const listP = prog(frame, start + span + 2, 14);

  return (
    <div
      style={{
        position: "absolute",
        left: SAFE.left,
        top,
        width: SAFE_W,
        opacity: Math.min(inP, outP),
        filter: `blur(${(1 - inP) * 10}px)`,
        transform: `translateY(${(1 - inP) * -40 + (1 - outP) * -24}px)`,
      }}
    >
      <div
        style={{
          height: barH,
          borderRadius: barH / 2,
          display: "flex",
          alignItems: "center",
          gap: 26,
          padding: "0 44px",
          boxSizing: "border-box",
          ...overlayPanel(t),
          ...(done ? { border: `2px solid ${alpha(t.colors.accent, 0.7)}` } : {}),
        }}
      >
        <Mag size={46} color={t.colors.accent} />
        <div style={{ fontFamily: t.fonts.body, fontSize: size, color: t.colors.text, whiteSpace: "nowrap", overflow: "hidden" }}>
          {query.slice(0, typed)}
          <span style={{ display: "inline-block", width: 4, height: size * 1.05, marginLeft: 5, verticalAlign: "-0.18em", background: t.colors.accent, opacity: caret }} />
        </div>
      </div>
      {sugs.length ? (
        <div style={{ marginTop: 18, borderRadius: t.radius, padding: "14px 0", overflow: "hidden", ...overlayPanel(t), opacity: listP, transform: `translateY(${(1 - listP) * -16}px)` }}>
          {sugs.map((s, i) => {
            const p = prog(frame, start + span + 6 + i * 5, 16);
            return (
              <div
                key={i}
                style={{ display: "flex", alignItems: "center", gap: 22, padding: "0 44px", height: 86, fontFamily: t.fonts.body, fontSize: 34, color: t.colors.text, whiteSpace: "nowrap", opacity: p, transform: `translateY(${(1 - p) * -14}px)` }}
              >
                <Mag size={30} color={t.colors.muted} />
                {s}
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
};

export const SearchBar = definePiece(searchBar, SearchBarScene);

// ---------------------------------------------------------------- Notification

const NotificationScene: React.FC<NotificationProps> = ({ app, title, body, time = "now", glyph, position = "top" }) => {
  const t = useTheme();
  const frame = useCurrentFrame();
  const { durationInFrames: total } = useVideoConfig();
  const drop = prog(frame, 0, 22, EASE_OUT);
  const out = 1 - prog(frame, total - 12, 12, EASE_IN);
  const top = topFor(position, 200);
  const mono = (glyph ?? app.slice(0, 1)).slice(0, 2);
  const tSize = fitSize(title.length, 600, 40, 0.58);

  return (
    <div
      style={{
        position: "absolute",
        left: SAFE.left,
        top,
        width: SAFE_W,
        opacity: Math.min(1, drop * 1.6) * out,
        transform: `translateY(${(1 - drop) * -260 + (1 - out) * -200}px) scale(${mix(0.96, 1, drop)})`,
      }}
    >
      <div style={{ display: "flex", gap: 28, alignItems: "center", padding: "28px 34px", borderRadius: 44, ...overlayPanel(t) }}>
        <div
          style={{
            flex: "none",
            width: 96,
            height: 96,
            borderRadius: 24,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 50,
            color: t.colors.bg,
            background: `linear-gradient(140deg, ${t.colors.accent}, ${t.colors.accent2})`,
          }}
        >
          {mono}
        </div>
        <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ display: "flex", fontFamily: t.fonts.body, fontSize: 24, letterSpacing: 3, textTransform: "uppercase", color: t.colors.muted }}>
            <span>{app}</span>
            <span style={{ marginLeft: "auto", letterSpacing: 1, textTransform: "none" }}>{time}</span>
          </div>
          <div style={{ fontSize: tSize, letterSpacing: -0.5, color: t.colors.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{title}</div>
          {body ? (
            <div style={{ fontFamily: t.fonts.body, fontSize: 30, color: t.colors.muted, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{body}</div>
          ) : null}
        </div>
      </div>
    </div>
  );
};

export const Notification = definePiece(notification, NotificationScene);

// ---------------------------------------------------------------- Chat Thread

const Dots: React.FC<{ frame: number; color: string }> = ({ frame, color }) => (
  <div style={{ display: "flex", gap: 10, padding: "8px 4px" }}>
    {[0, 1, 2].map((i) => (
      <div key={i} style={{ width: 16, height: 16, borderRadius: 8, background: color, opacity: 0.35 + 0.65 * Math.max(0, Math.sin((frame - i * 4) / 3.2)) }} />
    ))}
  </div>
);

const ChatThreadScene: React.FC<ChatThreadProps & { beats?: number[] }> = ({ title, messages, beats }) => {
  const t = useTheme();
  const frame = useCurrentFrame();
  const { durationInFrames: total } = useVideoConfig();
  const msgs = messages.slice(0, 5);
  const b = beatsFor(msgs.length, total, beats, 14);
  const head = reveal(frame, 0, 20, 20);
  const light = t.mode === "light";

  return (
    <SafeArea style={{ justifyContent: "center", alignItems: "stretch", gap: 34 }}>
      {title ? <Kicker style={{ textAlign: "center", ...head.style }}>{title}</Kicker> : null}
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "flex-end", minHeight: 620 }}>
        {msgs.map((m, i) => {
          const them = m.from === "them";
          const opens = them && i > 0 ? Math.max(b[i] - 12, b[i - 1] + 4) : them ? b[i] - 12 : b[i];
          const slot = prog(frame, opens, 12, EASE_OUT);
          const txt = prog(frame, b[i], 10);
          if (slot <= 0) return null;
          const bubble: React.CSSProperties = {
            maxWidth: 640,
            padding: "26px 34px",
            borderRadius: 40,
            fontFamily: t.fonts.body,
            fontSize: 38,
            lineHeight: 1.3,
            transformOrigin: them ? "bottom left" : "bottom right",
            transform: `scale(${mix(0.8, 1, slot)})`,
            opacity: slot,
          };
          return (
            <div key={i} style={{ display: "flex", justifyContent: them ? "flex-start" : "flex-end", maxHeight: slot * 320, marginTop: slot * 22 }}>
              {them ? (
                <Glass style={{ ...bubble, borderBottomLeftRadius: 12, color: t.colors.text }}>
                  {frame < b[i] ? <Dots frame={frame} color={t.colors.muted} /> : <span style={{ opacity: txt }}>{m.text}</span>}
                </Glass>
              ) : (
                <div
                  style={{
                    ...bubble,
                    borderBottomRightRadius: 12,
                    color: light ? "#FFFFFF" : t.colors.bg,
                    background: `linear-gradient(150deg, ${t.colors.accent}, ${alpha(t.colors.accent, 0.82)})`,
                    boxShadow: light ? "0 12px 30px rgba(30,24,12,0.14)" : `0 18px 40px rgba(0,0,0,0.4), 0 0 ${30 * t.glow}px ${alpha(t.colors.accent, 0.3)}`,
                  }}
                >
                  {m.text}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </SafeArea>
  );
};

export const ChatThread = definePiece(chatThread, ChatThreadScene);

// ---------------------------------------------------------------- Chapter Bar

const ChapterBarScene: React.FC<ChapterBarProps> = ({ index, total: count, label, kicker }) => {
  const t = useTheme();
  const frame = useCurrentFrame();
  const { durationInFrames: total } = useVideoConfig();
  const { inP, outP } = life(frame, total, 16, 12);
  const n = Math.max(1, Math.min(12, Math.round(count)));
  const cur = Math.max(1, Math.min(n, Math.round(index)));
  const fill = prog(frame, 8, 22, EASE_IN_OUT);
  const pad = (v: number) => String(v).padStart(2, "0");
  const lSize = fitSize(label.length, 480, 40, 0.6);

  return (
    <div
      style={{
        position: "absolute",
        left: SAFE.left,
        top: SAFE.top + 20,
        width: SAFE_W,
        opacity: Math.min(inP, outP),
        transform: `translateY(${(1 - inP) * -30 + (1 - outP) * -20}px)`,
      }}
    >
      <div style={{ padding: "22px 36px 26px", borderRadius: t.radius, boxSizing: "border-box", display: "flex", flexDirection: "column", gap: 18, ...overlayPanel(t) }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 20, whiteSpace: "nowrap" }}>
          <span style={{ fontSize: 54, letterSpacing: -1, color: t.colors.accent }}>{pad(cur)}</span>
          <span style={{ fontFamily: t.fonts.body, fontSize: 28, color: t.colors.muted }}>/ {pad(n)}</span>
          {kicker ? <span style={{ fontFamily: t.fonts.body, fontSize: 22, letterSpacing: 6, color: t.colors.muted, marginLeft: 8 }}>{kicker}</span> : null}
          <span style={{ fontSize: lSize, letterSpacing: -0.5, color: t.colors.text, marginLeft: "auto", opacity: prog(frame, 6, 16) }}>{label}</span>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {Array.from({ length: n }).map((_, i) => {
            const f = i < cur - 1 ? 1 : i === cur - 1 ? fill : 0;
            return (
              <div key={i} style={{ flex: 1, height: 8, borderRadius: 4, background: alpha(t.colors.text, 0.14), overflow: "hidden" }}>
                <div style={{ width: `${f * 100}%`, height: "100%", borderRadius: 4, background: t.colors.accent, boxShadow: `0 0 ${12 * t.glow}px ${alpha(t.colors.accent, 0.7)}` }} />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const ChapterBar = definePiece(chapterBar, ChapterBarScene);

// ---------------------------------------------------------------- Annotate

const AnnotateScene: React.FC<AnnotateProps> = ({ x, y, r = 120, label, side = "left", shape = "circle" }) => {
  const t = useTheme();
  const frame = useCurrentFrame();
  const { durationInFrames: total } = useVideoConfig();
  const out = 1 - prog(frame, total - 12, 12, EASE_IN);
  const draw = prog(frame, 4, 18, EASE_IN_OUT);
  const arrow = prog(frame, 14, 14, EASE_OUT);
  const lab = reveal(frame, 10, 16, 14);

  // label box beside the target, kept inside the safe area
  const lw = Math.min(SAFE_W, label.length * 21 + 80);
  const lh = 84;
  const lx = Math.min(Math.max(side === "left" ? x - r - 40 - lw : x + r + 40, SAFE.left), W - SAFE.right - lw);
  let ly = y - r - 180;
  if (ly < SAFE.top) ly = y + r + 110;
  ly = Math.min(ly, H - SAFE.bottom - lh);
  const above = ly < y;
  const ax = lx + lw / 2;
  const ay = above ? ly + lh + 8 : ly - 8;
  // arrow from the label to just outside the mark
  const dx = ax - x;
  const dy = ay - y;
  const len = Math.max(1, Math.hypot(dx, dy));
  const reach = r * 1.12 + 16;
  const tx = x + (dx / len) * reach;
  const ty = y + (dy / len) * reach;
  const bend = side === "left" ? 1 : -1;
  const cx = (ax + tx) / 2 + (-dy / len) * 70 * bend;
  const cy = (ay + ty) / 2 + (dx / len) * 70 * bend;
  const hx = tx - cx;
  const hy = ty - cy;
  const hl = Math.max(1, Math.hypot(hx, hy));
  const ux = hx / hl;
  const uy = hy / hl;
  const head = (a: number) => `${tx - 34 * (ux * Math.cos(a) - uy * Math.sin(a))},${ty - 34 * (ux * Math.sin(a) + uy * Math.cos(a))}`;
  const stroke = { fill: "none", stroke: t.colors.accent, strokeWidth: 8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

  return (
    <div style={{ position: "absolute", inset: 0, opacity: out }}>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0, overflow: "visible", filter: "drop-shadow(0 2px 6px rgba(0,0,0,0.55))" }}>
        {shape === "box" ? (
          <rect x={x - r} y={y - r} width={r * 2} height={r * 2} rx={22} {...stroke} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - draw} />
        ) : (
          <ellipse cx={x} cy={y} rx={r * 1.08} ry={r * 0.98} transform={`rotate(-8 ${x} ${y})`} {...stroke} pathLength={1} strokeDasharray="1.06 1" strokeDashoffset={1.06 - draw * 1.06} />
        )}
        <path d={`M ${ax} ${ay} Q ${cx} ${cy} ${tx} ${ty}`} {...stroke} strokeWidth={6} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - arrow} />
        <path d={`M ${head(0.5)} L ${tx} ${ty} L ${head(-0.5)}`} {...stroke} strokeWidth={6} opacity={arrow > 0.92 ? 1 : 0} />
      </svg>
      <div
        style={{
          position: "absolute",
          left: lx,
          top: ly,
          width: lw,
          height: lh,
          boxSizing: "border-box",
          borderRadius: 22,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: t.fonts.body,
          fontSize: 36,
          color: t.colors.text,
          whiteSpace: "nowrap",
          ...overlayPanel(t),
          ...lab.style,
        }}
      >
        {label}
      </div>
    </div>
  );
};

export const Annotate = definePiece(annotate, AnnotateScene);

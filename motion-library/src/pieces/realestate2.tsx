import React from "react";
import { Img, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { mapCallout, marketStats, type MapCalloutProps, type MarketStatsProps } from "../catalog.ts";
import { definePiece, fitSize } from "../system/definePiece";
import { beatsFor, EASE_IN_OUT, EASE_OUT, mix, prog, reveal } from "../system/motion";
import { H, SAFE, SAFE_W, SafeArea, W } from "../system/safezone";
import { Glass, Kicker } from "../system/Stage";
import { alpha, useTheme } from "../system/theme";

const Pin: React.FC<{ size?: number; color: string }> = ({ size = 30, color }) => (
  <svg width={size * 0.8} height={size} viewBox="0 0 24 30">
    <path d="M12 0C5.4 0 0 5.2 0 11.7 0 20.4 12 30 12 30s12-9.6 12-18.3C24 5.2 18.6 0 12 0zm0 16a4.5 4.5 0 110-9 4.5 4.5 0 010 9z" fill={color} />
  </svg>
);

// ---------------------------------------------------------------- Market Stats

const PHOTO_H = 900;

const MarketStatsScene: React.FC<MarketStatsProps & { beats?: number[] }> = ({ location, subtitle, image, stats, tag, beats }) => {
  const t = useTheme();
  const frame = useCurrentFrame();
  const { durationInFrames: total } = useVideoConfig();
  const b = beatsFor(stats.length, total, beats, 18);
  const push = mix(1.12, 1.0, prog(frame, 0, total, EASE_OUT));
  const photo = prog(frame, 0, 24);
  const loc = reveal(frame, 6, 24, 30);
  const tagP = tag ? prog(frame, 12, 18) : 0;
  const locSize = fitSize(location.length, SAFE_W - 40, 96, 0.78);
  const valSize = fitSize(Math.max(...stats.map((s) => s.value.length), 3), 330, 84, 0.8);
  const panelTop = 760;

  return (
    <>
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: PHOTO_H, overflow: "hidden", opacity: photo }}>
        {image ? (
          <Img src={staticFile(image)} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${push})`, filter: "saturate(0.9)" }} />
        ) : (
          <div style={{ width: "100%", height: "100%", background: `linear-gradient(160deg, ${t.colors.bg2}, ${t.colors.bg})` }} />
        )}
        <div style={{ position: "absolute", inset: 0, background: `linear-gradient(180deg, ${alpha(t.colors.bg, 0.55)} 0%, transparent 25%, ${alpha(t.colors.bg, 0.4)} 60%, ${t.colors.bg} 100%)` }} />
      </div>

      <div style={{ position: "absolute", left: SAFE.left, top: SAFE.top + 40, width: SAFE_W, display: "flex", flexDirection: "column", gap: 14 }}>
        {tag ? (
          <div
            style={{
              alignSelf: "flex-start",
              fontFamily: t.fonts.body,
              fontSize: 24,
              letterSpacing: 5,
              color: t.colors.bg,
              background: t.colors.accent,
              padding: "10px 20px",
              borderRadius: 10,
              opacity: tagP,
              transform: `scale(${mix(1.3, 1, tagP)})`,
              transformOrigin: "left center",
            }}
          >
            {tag}
          </div>
        ) : null}
      </div>

      <div style={{ position: "absolute", left: SAFE.left, top: panelTop - 210, width: SAFE_W, display: "flex", flexDirection: "column", gap: 8, ...loc.style }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <Pin size={44} color={t.colors.accent} />
          <div style={{ fontSize: locSize, letterSpacing: -2, color: t.colors.text, textShadow: "0 6px 30px rgba(0,0,0,0.6)" }}>{location}</div>
        </div>
        {subtitle ? <Kicker color={t.colors.muted} style={{ fontSize: 28, marginLeft: 52 }}>{subtitle}</Kicker> : null}
      </div>

      <div style={{ position: "absolute", left: SAFE.left, top: panelTop, width: SAFE_W, height: H - SAFE.bottom - panelTop, opacity: prog(frame, 10, 20) }}>
        <Glass style={{ height: "100%", boxSizing: "border-box", padding: "16px 46px", display: "flex", flexDirection: "column", justifyContent: "center", background: alpha(t.colors.bg2, 0.82) }}>
          {stats.map((s, i) => {
            const p = prog(frame, b[i], 20, EASE_OUT);
            const last = i === stats.length - 1;
            return (
              <div key={i}>
                {i > 0 ? <div style={{ height: 1.5, background: t.colors.edge, transform: `scaleX(${prog(frame, b[i] - 6, 16, EASE_IN_OUT)})`, transformOrigin: "left" }} /> : null}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "26px 0",
                    opacity: p,
                    filter: `blur(${(1 - p) * 10}px)`,
                    transform: `translateX(${(1 - p) * 60}px)`,
                  }}
                >
                  <div style={{ fontFamily: t.fonts.body, fontSize: 34, color: t.colors.muted, maxWidth: 400 }}>{s.label}</div>
                  <div
                    style={{
                      fontSize: valSize,
                      letterSpacing: -2,
                      color: last ? t.colors.accent : t.colors.text,
                      textShadow: last ? `0 0 ${36 * t.glow * p}px ${alpha(t.colors.accent, 0.5)}` : "none",
                    }}
                  >
                    {s.value}
                  </div>
                </div>
              </div>
            );
          })}
        </Glass>
      </div>
    </>
  );
};

export const MarketStats = definePiece(marketStats, MarketStatsScene);

// ---------------------------------------------------------------- Map Callout

/** Fixed, pleasant offsets (map px from the main pin) for up to 3 landmarks. */
const SPOTS = [
  { x: -250, y: -290 },
  { x: 245, y: -170 },
  { x: 175, y: 280 },
];

const MapCalloutScene: React.FC<MapCalloutProps & { beats?: number[] }> = ({ place, area, landmarks, beats }) => {
  const t = useTheme();
  const frame = useCurrentFrame();
  const { durationInFrames: total } = useVideoConfig();
  const lm = landmarks.slice(0, 3);
  const b = beatsFor(1 + lm.length, total, beats, 10);
  const MW = SAFE_W;
  const MH = 960;
  const cx = MW / 2;
  const cy = MH / 2 + 30;
  const streets = prog(frame, 0, 34, EASE_IN_OUT);
  const drop = prog(frame, b[0], 18, EASE_OUT);
  const pulse = frame > b[0] ? ((frame - b[0]) % 40) / 40 : 0;
  const head = reveal(frame, 0, 22, 24);
  const placeSize = fitSize(place.length, SAFE_W - 40, 84, 0.78);
  // procedural street grid (tilted), two arterial roads and a lagoon edge
  const roads: string[] = [];
  for (let k = -6; k <= 6; k++) roads.push(`M${cx + k * 110 - 600} ${-80} L${cx + k * 110 + 600} ${MH + 80}`);
  for (let k = -6; k <= 7; k++) roads.push(`M${-80} ${cy + k * 120 + 300} L${MW + 80} ${cy + k * 120 - 300}`);

  return (
    <SafeArea style={{ justifyContent: "flex-start" }}>
      <div style={{ width: MW, display: "flex", flexDirection: "column", alignItems: "center", gap: 6, marginTop: 20, ...head.style }}>
        <div style={{ fontSize: placeSize, letterSpacing: -2, color: t.colors.text }}>{place}</div>
        {area ? <Kicker style={{ fontSize: 28 }}>{area}</Kicker> : null}
      </div>
      <div style={{ position: "relative", width: MW, height: MH, marginTop: 10 }}>
        <svg width={MW} height={MH} style={{ position: "absolute", inset: 0, borderRadius: t.radius + 10, overflow: "hidden" }}>
          <defs>
            <radialGradient id="mapfade" cx="50%" cy="52%" r="60%">
              <stop offset="55%" stopColor="#fff" stopOpacity={1} />
              <stop offset="100%" stopColor="#fff" stopOpacity={0} />
            </radialGradient>
            <mask id="mapmask">
              <rect width={MW} height={MH} fill="url(#mapfade)" />
            </mask>
          </defs>
          <g mask="url(#mapmask)">
            <path d={`M${MW * 0.55} ${MH} Q ${MW * 0.8} ${MH * 0.72} ${MW + 40} ${MH * 0.6} L ${MW + 40} ${MH} Z`} fill={alpha(t.colors.accent2, 0.12 * streets)} />
            {roads.map((d, i) => (
              <path key={i} d={d} stroke={t.colors.edge} strokeWidth={2} fill="none" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - streets} opacity={0.55} />
            ))}
            <path
              d={`M -40 ${cy + 120} C ${MW * 0.3} ${cy + 40}, ${MW * 0.6} ${cy - 140}, ${MW + 40} ${cy - 220}`}
              stroke={alpha(t.colors.text, 0.22)}
              strokeWidth={14}
              fill="none"
              pathLength={1}
              strokeDasharray="1 1"
              strokeDashoffset={1 - streets}
            />
            <path
              d={`M ${MW * 0.3} -40 C ${MW * 0.38} ${MH * 0.35}, ${MW * 0.46} ${MH * 0.65}, ${MW * 0.42} ${MH + 40}`}
              stroke={alpha(t.colors.text, 0.16)}
              strokeWidth={10}
              fill="none"
              pathLength={1}
              strokeDasharray="1 1"
              strokeDashoffset={1 - streets}
            />
          </g>
          {/* routes to landmarks */}
          {lm.map((_, i) => {
            const s = SPOTS[i];
            const r = prog(frame, b[i + 1], 18, EASE_IN_OUT);
            const mx = cx + s.x * 0.5 + (i % 2 ? 60 : -60);
            const my = cy + s.y * 0.5 - 40;
            return (
              <path
                key={i}
                d={`M ${cx} ${cy} Q ${mx} ${my} ${cx + s.x} ${cy + s.y}`}
                stroke={t.colors.accent}
                strokeWidth={6}
                strokeLinecap="round"
                fill="none"
                pathLength={1}
                strokeDasharray={`${r} 1`}
                style={{ filter: `drop-shadow(0 0 ${10 * t.glow}px ${alpha(t.colors.accent, 0.7)})` }}
              />
            );
          })}
          {/* main pin pulse */}
          {drop > 0.9 ? <circle cx={cx} cy={cy} r={20 + 90 * pulse} fill="none" stroke={t.colors.accent} strokeWidth={3} opacity={1 - pulse} /> : null}
        </svg>
        {/* main pin */}
        <div style={{ position: "absolute", left: cx - 30, top: cy - 75 - (1 - drop) * 120, opacity: drop, filter: `drop-shadow(0 0 ${22 * t.glow}px ${alpha(t.colors.accent, 0.8)})` }}>
          <Pin size={76} color={t.colors.accent} />
        </div>
        {/* landmarks */}
        {lm.map((l, i) => {
          const s = SPOTS[i];
          const p = prog(frame, b[i + 1] + 12, 18, EASE_OUT);
          const right = s.x > 0;
          return (
            <div key={i} style={{ position: "absolute", left: cx + s.x, top: cy + s.y, opacity: p }}>
              <div style={{ position: "absolute", left: -12, top: -12, width: 24, height: 24, borderRadius: 999, background: t.colors.text, border: `4px solid ${t.colors.accent}`, boxSizing: "border-box" }} />
              <div
                style={{
                  position: "absolute",
                  top: -36,
                  ...(right ? { right: 24 } : { left: 24 }),
                  display: "flex",
                  flexDirection: "column",
                  alignItems: right ? "flex-end" : "flex-start",
                  gap: 6,
                  transform: `translateY(${(1 - p) * 20}px)`,
                }}
              >
                <div
                  style={{
                    fontSize: fitSize(l.name.length, 300, 46, 0.75),
                    whiteSpace: "nowrap",
                    color: t.colors.text,
                    padding: "8px 18px",
                    borderRadius: 14,
                    background: alpha(t.colors.bg2, 0.92),
                    border: `1.5px solid ${t.colors.edge}`,
                  }}
                >
                  {l.name}
                </div>
                {l.time ? (
                  <div style={{ fontFamily: t.fonts.body, fontSize: 24, letterSpacing: 4, color: t.colors.bg, background: t.colors.accent, padding: "6px 14px", borderRadius: 999, whiteSpace: "nowrap" }}>
                    {l.time}
                  </div>
                ) : null}
              </div>
            </div>
          );
        })}
        <div style={{ position: "absolute", bottom: 18, right: 26, fontFamily: t.fonts.body, fontSize: 20, letterSpacing: 4, color: t.colors.muted, opacity: streets }}>
          NOT TO SCALE
        </div>
      </div>
    </SafeArea>
  );
};

export const MapCallout = definePiece(mapCallout, MapCalloutScene);

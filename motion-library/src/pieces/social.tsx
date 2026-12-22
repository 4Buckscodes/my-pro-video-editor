import React from "react";
import { Img, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { clientsStrip, testimonial, type ClientsStripProps, type TestimonialProps } from "../catalog.ts";
import { definePiece, fitSize } from "../system/definePiece";
import { beatsFor, EASE_OUT, life, mix, prog, reveal } from "../system/motion";
import { H, SAFE, SAFE_W, SafeArea } from "../system/safezone";
import { Glass, Kicker } from "../system/Stage";
import { alpha, panelStyle, useTheme } from "../system/theme";

const Star: React.FC<{ fill: number; color: string; empty: string }> = ({ fill, color, empty }) => (
  <svg width={64} height={62} viewBox="0 0 24 23">
    <path d="M12 0l3.1 7.6 8.2.6-6.3 5.3 2 8-7-4.4-7 4.4 2-8L.7 8.2l8.2-.6z" fill={empty} />
    <path
      d="M12 0l3.1 7.6 8.2.6-6.3 5.3 2 8-7-4.4-7 4.4 2-8L.7 8.2l8.2-.6z"
      fill={color}
      style={{ transform: `scale(${mix(0.4, 1, fill)})`, transformOrigin: "12px 12px", opacity: fill }}
    />
  </svg>
);

// ---------------------------------------------------------------- Testimonial

const TestimonialScene: React.FC<TestimonialProps & { beats?: number[] }> = ({ quote, name, role, rating = 5, source, avatar, beats }) => {
  const t = useTheme();
  const frame = useCurrentFrame();
  const { durationInFrames: total } = useVideoConfig();
  const b = beatsFor(2, total, beats, 6);
  const card = prog(frame, 0, 24, EASE_OUT);
  const stars = Math.max(0, Math.min(5, Math.round(rating)));
  const q = reveal(frame, b[0] + stars * 4 + 2, 24, 24);
  const who = reveal(frame, b[1], 22, 20);
  const size = quote.length <= 50 ? 62 : quote.length <= 90 ? 52 : 44;
  const initials = name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

  return (
    <SafeArea>
      <Glass
        style={{
          width: SAFE_W - 20,
          boxSizing: "border-box",
          padding: "54px 56px",
          display: "flex",
          flexDirection: "column",
          gap: 34,
          opacity: card,
          filter: `blur(${(1 - card) * 12}px)`,
          transform: `translateY(${(1 - card) * 60}px) rotate(${mix(-2, 0, card)}deg)`,
        }}
      >
        <div style={{ display: "flex", gap: 10 }}>
          {Array.from({ length: 5 }).map((_, i) => (
            <Star key={i} fill={i < stars ? prog(frame, b[0] + i * 4, 12) : 0} color={t.colors.accent} empty={alpha(t.colors.text, 0.12)} />
          ))}
        </div>
        <div style={{ fontFamily: t.fonts.display, fontSize: size, lineHeight: 1.18, letterSpacing: -1, color: t.colors.text, ...q.style }}>“{quote}”</div>
        <div style={{ display: "flex", alignItems: "center", gap: 24, paddingTop: 26, borderTop: `1.5px solid ${t.colors.edge}`, ...who.style }}>
          <div
            style={{
              width: 96,
              height: 96,
              borderRadius: 999,
              overflow: "hidden",
              flex: "none",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: `linear-gradient(140deg, ${t.colors.accent}, ${t.colors.accent2})`,
              color: t.colors.bg,
              fontSize: 40,
            }}
          >
            {avatar ? <Img src={staticFile(avatar)} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : initials}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, minWidth: 0 }}>
            <div style={{ fontSize: 40, letterSpacing: -0.5, color: t.colors.text }}>{name}</div>
            {role ? <div style={{ fontFamily: t.fonts.body, fontSize: 28, color: t.colors.muted }}>{role}</div> : null}
          </div>
          {source ? (
            <Kicker color={t.colors.accent} style={{ marginLeft: "auto", fontSize: 20, letterSpacing: 4, textAlign: "right" }}>
              {source}
            </Kicker>
          ) : null}
        </div>
      </Glass>
    </SafeArea>
  );
};

export const Testimonial = definePiece(testimonial, TestimonialScene);

// ---------------------------------------------------------------- Clients Strip (transparent overlay)

const ClientsStripScene: React.FC<ClientsStripProps> = ({ title = "WORKED WITH", names, position = "top" }) => {
  const t = useTheme();
  const frame = useCurrentFrame();
  const { durationInFrames: total } = useVideoConfig();
  const { inP, outP } = life(frame, total, 18, 12);
  const top =
    typeof position === "number" ? Math.min(Math.max(position, SAFE.top), H - SAFE.bottom - 200) : position === "top" ? SAFE.top + 40 : 820;
  const drift = mix(14, -14, frame / Math.max(1, total)); // a gentle drift; every name stays on screen
  const chipSize = fitSize(Math.max(...names.map((n) => n.length), 4), 300, 36, 0.66);

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        width: "100%",
        top,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 18,
        opacity: Math.min(inP, outP),
        filter: `blur(${(1 - inP) * 10}px)`,
        transform: `translateY(${(1 - inP) * -30}px)`,
      }}
    >
      <Kicker style={{ fontSize: 24, letterSpacing: 8, textShadow: "0 2px 12px rgba(0,0,0,0.8)" }}>{title}</Kicker>
      <div
        style={{ width: SAFE_W }}
      >
        <div style={{ display: "flex", gap: 16, rowGap: 14, justifyContent: "center", transform: `translateX(${drift}px)`, flexWrap: "wrap" }}>
          {names.map((n, i) => {
            const p = prog(frame, 6 + i * 4, 16);
            return (
              <div
                key={i}
                style={{
                  flex: "none",
                  whiteSpace: "nowrap",
                  fontSize: chipSize,
                  letterSpacing: -0.5,
                  color: t.colors.text,
                  padding: "16px 28px",
                  borderRadius: t.radius,
                  ...panelStyle(t, {
                    background: `linear-gradient(160deg, ${alpha(t.colors.bg2, 0.92)}, ${alpha(t.colors.bg, 0.88)})`,
                    border: `1.5px solid ${t.colors.edge}`,
                    boxShadow: "0 16px 40px rgba(0,0,0,0.5)",
                  }),
                  opacity: p,
                  transform: `translateY(${(1 - p) * 20}px)`,
                }}
              >
                {n}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const ClientsStrip = definePiece(clientsStrip, ClientsStripScene);

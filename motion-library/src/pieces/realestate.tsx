import React from "react";
import { Img, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { listingCard, type ListingCardProps } from "../catalog.ts";
import { definePiece, fitSize } from "../system/definePiece";
import { beatsFor, EASE_OUT, mix, prog, reveal } from "../system/motion";
import { H, SAFE, SAFE_W, W } from "../system/safezone";
import { Glass } from "../system/Stage";
import { alpha, useTheme } from "../system/theme";

// ---------------------------------------------------------------- Listing Card

const PHOTO_H = 1120;

const ListingCardScene: React.FC<ListingCardProps & { beats?: number[] }> = ({ image, price, title, location, specs, tag, beats }) => {
  const t = useTheme();
  const frame = useCurrentFrame();
  const { durationInFrames: total } = useVideoConfig();
  const b = beatsFor(1 + specs.length, total, beats, 22);
  const push = mix(1.14, 1.0, prog(frame, 0, total, EASE_OUT)); // slow push-in settling
  const photo = prog(frame, 0, 24);
  const panel = prog(frame, 8, 26, EASE_OUT);
  const priceP = prog(frame, b[0], 22, EASE_OUT);
  const tagP = tag ? prog(frame, b[b.length - 1] + 8, 18, EASE_OUT) : 0;
  const priceSize = fitSize(price.length, SAFE_W - 100, 104, 0.8); // digits + commas in Montserrat Black
  const panelTop = 860;
  const panelH = H - SAFE.bottom - panelTop;

  return (
    <>
      {/* photo, faded into the backdrop at its bottom edge */}
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: PHOTO_H, overflow: "hidden", opacity: photo }}>
        {image ? (
          <Img
            src={staticFile(image)}
            style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${push})`, filter: "saturate(0.9) contrast(1.05)" }}
          />
        ) : (
          <div style={{ width: "100%", height: "100%", background: `linear-gradient(160deg, ${t.colors.bg2}, ${t.colors.bg})` }} />
        )}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: `linear-gradient(180deg, ${alpha(t.colors.bg, 0.5)} 0%, transparent 22%, transparent 50%, ${t.colors.bg} 100%)`,
          }}
        />
      </div>

      <div
        style={{
          position: "absolute",
          left: SAFE.left,
          top: panelTop,
          width: SAFE_W,
          height: panelH,
          opacity: panel,
          filter: `blur(${(1 - panel) * 12}px)`,
          transform: `translateY(${(1 - panel) * 80}px)`,
        }}
      >
        <Glass style={{ height: "100%", padding: "44px 50px", display: "flex", flexDirection: "column", gap: 14, background: alpha(t.colors.bg2, 0.82) }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ fontFamily: t.fonts.body, fontSize: 30, color: t.colors.muted, display: "flex", alignItems: "center", gap: 12 }}>
              <svg width="26" height="32" viewBox="0 0 24 30">
                <path d="M12 0C5.4 0 0 5.2 0 11.7 0 20.4 12 30 12 30s12-9.6 12-18.3C24 5.2 18.6 0 12 0zm0 16a4.5 4.5 0 110-9 4.5 4.5 0 010 9z" fill={t.colors.accent} />
              </svg>
              {location}
            </div>
            {tag ? (
              <div
                style={{
                  fontFamily: t.fonts.body,
                  fontSize: 24,
                  letterSpacing: 5,
                  color: t.colors.bg,
                  background: t.colors.accent,
                  padding: "10px 20px",
                  borderRadius: 10,
                  opacity: tagP,
                  transform: `scale(${mix(1.3, 1, tagP)})`,
                  boxShadow: `0 0 ${30 * tagP * t.glow}px ${alpha(t.colors.accent, 0.6)}`,
                }}
              >
                {tag}
              </div>
            ) : null}
          </div>
          <div style={{ fontSize: 54, letterSpacing: -1, color: t.colors.text, lineHeight: 1.08, ...reveal(frame, 14, 22, 20).style }}>{title}</div>
          <div
            style={{
              marginTop: 8,
              fontSize: priceSize,
              letterSpacing: -3,
              color: t.colors.accent,
              opacity: priceP,
              filter: `blur(${(1 - priceP) * 14}px)`,
              transform: `scale(${mix(1.12, 1, priceP)})`,
              transformOrigin: "left center",
              textShadow: `0 0 ${36 * priceP * t.glow}px ${alpha(t.colors.accent, 0.45)}`,
              whiteSpace: "nowrap",
            }}
          >
            {price}
          </div>
          <div style={{ marginTop: "auto", display: "flex", flexWrap: "wrap", gap: 16 }}>
            {specs.slice(0, 5).map((s, i) => {
              const q = prog(frame, b[i + 1] ?? b[0], 18, EASE_OUT);
              return (
                <div
                  key={i}
                  style={{
                    fontFamily: t.fonts.body,
                    fontSize: 30,
                    color: t.colors.text,
                    padding: "14px 26px",
                    borderRadius: 999,
                    border: `1.5px solid ${t.colors.edge}`,
                    background: "rgba(255,255,255,0.05)",
                    opacity: q,
                    transform: `translateY(${(1 - q) * 20}px)`,
                  }}
                >
                  {s}
                </div>
              );
            })}
          </div>
        </Glass>
      </div>
    </>
  );
};

export const ListingCard = definePiece(listingCard, ListingCardScene);

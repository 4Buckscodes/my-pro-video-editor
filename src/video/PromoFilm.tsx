import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';

const colors = { ink: '#101217', accent: '#a5ff6b', muted: '#aeb3c2' };

export const PromoFilm: React.FC = () => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [0, 24], [0, 1], { extrapolateRight: 'clamp' });
  const drift = interpolate(frame, [0, 300], [30, -30]);

  return (
    <AbsoluteFill style={{ backgroundColor: colors.ink, color: 'white', fontFamily: 'Arial, sans-serif', overflow: 'hidden' }}>
      <AbsoluteFill style={{ background: 'radial-gradient(circle at 75% 45%, #273d35 0, transparent 42%)' }} />
      <div style={{ position: 'absolute', inset: 70, border: '1px solid #ffffff20', borderRadius: 28 }} />
      <div style={{ position: 'absolute', top: 120, left: 140, color: colors.accent, fontSize: 22, letterSpacing: 7, fontWeight: 700 }}>STUDIO / 01</div>
      <div style={{ position: 'absolute', left: 140, top: 310, opacity: enter, transform: `translateY(${(1 - enter) * 34}px)` }}>
        <div style={{ fontSize: 112, lineHeight: 0.98, fontWeight: 800, letterSpacing: -7 }}>Make every<br />frame matter.</div>
        <div style={{ marginTop: 34, color: colors.muted, fontSize: 27, letterSpacing: 1 }}>A cinematic starting point for your next story.</div>
      </div>
      <div style={{ position: 'absolute', right: 155, top: 340, width: 360, height: 360, borderRadius: '50%', border: `1px solid ${colors.accent}70`, transform: `translateY(${drift}px) rotate(${frame * 0.12}deg)`, boxShadow: '0 0 120px #a5ff6b20' }}>
        <div style={{ position: 'absolute', inset: 34, borderRadius: '50%', border: '1px solid #ffffff40' }} />
        <div style={{ position: 'absolute', width: 12, height: 12, borderRadius: '50%', background: colors.accent, top: 24, left: '50%', boxShadow: `0 0 28px ${colors.accent}` }} />
      </div>
      <div style={{ position: 'absolute', bottom: 130, left: 140, color: colors.muted, fontSize: 18, letterSpacing: 3 }}>REMOTION · 30 FPS · 4K-READY</div>
      <div style={{ position: 'absolute', bottom: 130, right: 145, color: colors.accent, fontSize: 18 }}>01 — 10</div>
    </AbsoluteFill>
  );
};

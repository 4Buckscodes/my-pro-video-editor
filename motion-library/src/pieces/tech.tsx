import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { codeBlock, matrix2x2, pipeline, type CodeBlockProps, type MatrixProps, type PipelineProps } from "../catalog.ts";
import { definePiece, fitSize } from "../system/definePiece";
import { beatsFor, EASE_IN_OUT, EASE_OUT, mix, prog, reveal } from "../system/motion";
import { SAFE_W, SafeArea } from "../system/safezone";
import { Glass, Kicker } from "../system/Stage";
import { alpha, useTheme } from "../system/theme";

// ---------------------------------------------------------------- Code Block

const KEYWORDS = /\b(import|from|as|def|return|for|in|if|else|elif|while|print|select|from|where|group|by|order|join|const|let|function|await|async|class|with|lambda|true|false|none|null)\b/gi;

/** Very light syntax colouring: strings, numbers, comments, keywords. */
const colourise = (line: string, t: ReturnType<typeof useTheme>): React.ReactNode[] => {
  if (/^\s*(#|\/\/|--)/.test(line)) return [<span key="c" style={{ color: t.colors.muted }}>{line}</span>];
  const out: React.ReactNode[] = [];
  const re = /("[^"]*"|'[^']*'|\b\d[\d_.,]*\b|\b[A-Za-z_]+\b|[^\w"']+)/g;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(line))) {
    const tok = m[0];
    let color = t.colors.text;
    if (/^["']/.test(tok)) color = t.colors.positive;
    else if (/^\d/.test(tok)) color = t.colors.accent2;
    else if (KEYWORDS.test(tok)) color = t.colors.accent;
    KEYWORDS.lastIndex = 0;
    out.push(<span key={k++} style={{ color }}>{tok}</span>);
  }
  return out;
};

const CodeBlockScene: React.FC<CodeBlockProps & { beats?: number[] }> = ({ file = "main.py", lines, output, beats }) => {
  const t = useTheme();
  const frame = useCurrentFrame();
  const { durationInFrames: total } = useVideoConfig();
  const b = beatsFor(lines.length, total, beats, 10);
  const win = prog(frame, 0, 24, EASE_OUT);
  const outAt = b[b.length - 1] + 18;
  const outP = output ? prog(frame, outAt, 16) : 0;
  const longest = Math.max(...lines.map((l) => l.length), 12);
  const size = Math.min(34, Math.floor((SAFE_W - 150) / (longest * 0.6)));
  const caretOn = Math.floor(frame / 9) % 2 === 0;

  return (
    <SafeArea>
      <div
        style={{
          width: SAFE_W - 10,
          borderRadius: t.radius,
          overflow: "hidden",
          background: alpha("#05070C", 0.94),
          border: `1.5px solid ${t.colors.edge}`,
          boxShadow: `0 50px 110px rgba(0,0,0,0.65), 0 0 ${50 * t.glow}px ${alpha(t.colors.accent, 0.12)}`,
          opacity: win,
          transform: `translateY(${(1 - win) * 100}px) scale(${mix(0.94, 1, win)})`,
        }}
      >
        <div style={{ height: 70, display: "flex", alignItems: "center", gap: 18, padding: "0 26px", borderBottom: `1.5px solid ${t.colors.edge}`, background: alpha(t.colors.text, 0.04) }}>
          {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => (
            <div key={c} style={{ width: 16, height: 16, borderRadius: 99, background: c }} />
          ))}
          <div style={{ marginLeft: 12, fontFamily: t.fonts.mono, fontSize: 24, color: t.colors.muted }}>{file}</div>
        </div>
        <div style={{ padding: "34px 30px 40px", fontFamily: t.fonts.mono, fontSize: size, lineHeight: 1.6 }}>
          {lines.map((line, i) => {
            const start = b[i];
            const end = i + 1 < lines.length ? Math.max(start + 6, b[i + 1] - 2) : start + Math.max(10, Math.min(24, line.length));
            const n = Math.round(line.length * prog(frame, start, end - start, EASE_IN_OUT));
            const typing = frame >= start && n < line.length;
            const visible = frame >= start - 1;
            return (
              <div key={i} style={{ display: "flex", gap: 22, opacity: visible ? 1 : 0, whiteSpace: "pre" }}>
                <span style={{ color: alpha(t.colors.text, 0.25), width: 30, textAlign: "right", flex: "none" }}>{i + 1}</span>
                <span>
                  {colourise(line.slice(0, n), t)}
                  {typing && caretOn ? <span style={{ color: t.colors.accent }}>▍</span> : null}
                </span>
              </div>
            );
          })}
          {output ? (
            <div
              style={{
                marginTop: 26,
                paddingTop: 22,
                borderTop: `1.5px dashed ${t.colors.edge}`,
                display: "flex",
                alignItems: "center",
                gap: 16,
                color: t.colors.positive,
                opacity: outP,
                transform: `translateY(${(1 - outP) * 16}px)`,
                whiteSpace: "pre",
              }}
            >
              <span>✓</span>
              <span>{output}</span>
            </div>
          ) : null}
        </div>
      </div>
    </SafeArea>
  );
};

export const CodeBlock = definePiece(codeBlock, CodeBlockScene);

// ---------------------------------------------------------------- Pipeline

const PipelineScene: React.FC<PipelineProps & { beats?: number[] }> = ({ title, steps, beats }) => {
  const t = useTheme();
  const frame = useCurrentFrame();
  const { durationInFrames: total } = useVideoConfig();
  const n = Math.max(1, steps.length);
  const b = beatsFor(n, total, beats, 12);
  const head = reveal(frame, 0, 20, 20);
  const nodeH = 140;
  const gap = Math.min(110, Math.floor((1000 - n * nodeH) / Math.max(1, n - 1)));
  const NW = SAFE_W - 60;
  const labelSize = fitSize(Math.max(...steps.map((s) => s.label.length), 4), NW - 200, 56, 0.72);

  return (
    <SafeArea>
      {title ? <Kicker style={{ ...head.style, marginBottom: 40 }}>{title}</Kicker> : null}
      <div style={{ position: "relative", width: NW, height: n * nodeH + (n - 1) * gap }}>
        {/* connectors with flowing data dots */}
        {steps.slice(0, -1).map((_, i) => {
          const y0 = i * (nodeH + gap) + nodeH;
          const draw = prog(frame, b[i] + 6, Math.max(8, b[i + 1] - b[i] - 4), EASE_IN_OUT);
          return (
            <svg key={i} width={NW} height={gap} style={{ position: "absolute", left: 0, top: y0, overflow: "visible" }}>
              <line x1={NW / 2} y1={4} x2={NW / 2} y2={4 + (gap - 22) * draw} stroke={t.colors.accent} strokeWidth={5} strokeLinecap="round" />
              {draw > 0.95 ? <path d={`M ${NW / 2 - 14} ${gap - 24} L ${NW / 2} ${gap - 8} L ${NW / 2 + 14} ${gap - 24}`} fill="none" stroke={t.colors.accent} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" /> : null}
              {draw >= 1
                ? [0, 1, 2].map((k) => {
                    const ph = ((frame / 22 + k / 3) % 1);
                    return <circle key={k} cx={NW / 2} cy={4 + ph * (gap - 28)} r={6} fill="#FFF8EE" opacity={Math.sin(Math.PI * ph)} style={{ filter: `drop-shadow(0 0 8px ${t.colors.accent})` }} />;
                  })
                : null}
            </svg>
          );
        })}
        {steps.map((s, i) => {
          const p = prog(frame, b[i], 20, EASE_OUT);
          const lit = p > 0.5;
          return (
            <Glass
              key={i}
              glow={lit ? p : 0}
              style={{
                position: "absolute",
                left: 0,
                top: i * (nodeH + gap),
                width: NW,
                height: nodeH,
                boxSizing: "border-box",
                padding: "0 36px",
                display: "flex",
                alignItems: "center",
                gap: 28,
                opacity: mix(0.3, 1, p),
                transform: `scale(${mix(0.95, 1, p)})`,
              }}
            >
              <div
                style={{
                  width: 64,
                  height: 64,
                  flex: "none",
                  borderRadius: 18,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 32,
                  color: lit ? t.colors.bg : t.colors.muted,
                  background: lit ? t.colors.accent : alpha(t.colors.text, 0.08),
                }}
              >
                {i + 1}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
                <div style={{ fontSize: labelSize, letterSpacing: -1, color: t.colors.text, whiteSpace: "nowrap" }}>{s.label}</div>
                {s.sub ? <div style={{ fontFamily: t.fonts.body, fontSize: 28, color: t.colors.muted, whiteSpace: "nowrap" }}>{s.sub}</div> : null}
              </div>
            </Glass>
          );
        })}
      </div>
    </SafeArea>
  );
};

export const Pipeline = definePiece(pipeline, PipelineScene);

// ---------------------------------------------------------------- 2x2 Matrix

const MatrixScene: React.FC<MatrixProps & { beats?: number[] }> = ({ title, xAxis, yAxis, quadrants, highlight = 0, beats }) => {
  const t = useTheme();
  const frame = useCurrentFrame();
  const { durationInFrames: total } = useVideoConfig();
  const b = beatsFor(2, total, beats, 14);
  const head = reveal(frame, 0, 20, 20);
  const S = SAFE_W - 120; // square size
  const axes = prog(frame, 4, 24, EASE_IN_OUT);
  const dot = prog(frame, b[1], 22, EASE_OUT);
  // quadrant order: [top-left, top-right, bottom-left, bottom-right]
  const qpos = [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 0, y: 1 },
    { x: 1, y: 1 },
  ];
  const h = Math.max(0, Math.min(3, highlight));
  const qSize = fitSize(Math.max(...quadrants.map((q) => q.length), 4), S / 2 - 50, 46, 0.72);

  return (
    <SafeArea>
      {title ? <Kicker style={{ ...head.style, marginBottom: 40 }}>{title}</Kicker> : null}
      <div style={{ position: "relative", width: S + 80, height: S + 90 }}>
        {/* y-axis label (high at top) */}
        <div style={{ position: "absolute", left: 0, top: 0, height: S, width: 60, display: "flex", flexDirection: "column", justifyContent: "space-between", alignItems: "center", opacity: axes }}>
          <Kicker color={t.colors.muted} style={{ fontSize: 18, letterSpacing: 4, writingMode: "vertical-rl", transform: "rotate(180deg)" }}>{yAxis[1]}</Kicker>
          <Kicker color={t.colors.muted} style={{ fontSize: 18, letterSpacing: 4, writingMode: "vertical-rl", transform: "rotate(180deg)" }}>{yAxis[0]}</Kicker>
        </div>
        <div style={{ position: "absolute", left: 80, top: 0, width: S, height: S }}>
          {quadrants.map((q, i) => {
            const p = prog(frame, b[0] + i * 4, 18);
            const hl = i === h;
            const lit = hl ? dot : 0;
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: qpos[i].x * (S / 2) + 6,
                  top: qpos[i].y * (S / 2) + 6,
                  width: S / 2 - 12,
                  height: S / 2 - 12,
                  borderRadius: t.radius - 6,
                  boxSizing: "border-box",
                  padding: 24,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  textAlign: "center",
                  background: hl ? alpha(t.colors.accent, mix(0.06, 0.22, lit)) : alpha(t.colors.text, 0.04),
                  border: `1.5px solid ${hl && lit > 0.3 ? t.colors.accent : t.colors.edge}`,
                  boxShadow: hl ? `0 0 ${60 * t.glow * lit}px ${alpha(t.colors.accent, 0.35)}` : "none",
                  fontSize: qSize,
                  lineHeight: 1.1,
                  letterSpacing: -0.5,
                  color: hl && lit > 0.3 ? t.colors.accent : t.colors.text,
                  opacity: p,
                  transform: `scale(${mix(0.9, 1, p)})`,
                }}
              >
                {q}
              </div>
            );
          })}
          {/* axes through the centre */}
          <div style={{ position: "absolute", left: S / 2 - 1.5, top: 0, width: 3, height: S * axes, background: alpha(t.colors.text, 0.35) }} />
          <div style={{ position: "absolute", top: S / 2 - 1.5, left: 0, height: 3, width: S * axes, background: alpha(t.colors.text, 0.35) }} />
          {/* the landing dot */}
          {dot > 0 ? (
            <div
              style={{
                position: "absolute",
                left: qpos[h].x * (S / 2) + S / 4 - 22,
                top: qpos[h].y * (S / 2) + S / 4 + 60 - 22 - (1 - dot) * 160,
                width: 44,
                height: 44,
                borderRadius: 999,
                background: "#FFF8EE",
                boxShadow: `0 0 ${40 * t.glow}px ${t.colors.accent}, 0 0 0 8px ${alpha(t.colors.accent, 0.35)}`,
                opacity: dot,
              }}
            />
          ) : null}
        </div>
        {/* x-axis label (high at right) */}
        <div style={{ position: "absolute", left: 80, top: S + 24, width: S, display: "flex", justifyContent: "space-between", opacity: axes }}>
          <Kicker color={t.colors.muted} style={{ fontSize: 18, letterSpacing: 4 }}>{xAxis[0]}</Kicker>
          <Kicker color={t.colors.muted} style={{ fontSize: 18, letterSpacing: 4 }}>{xAxis[1]}</Kicker>
        </div>
      </div>
    </SafeArea>
  );
};

export const Matrix2x2 = definePiece(matrix2x2, MatrixScene);

#!/usr/bin/env node
/**
 * Build gallery/index.html from the catalog. Previews come from:
 *   node scripts/render.mjs previews      (writes gallery/media/<id>.mp4 + .jpg)
 * Open gallery/index.html in a browser; no server needed.
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CATALOG } from "../src/catalog.ts";
import { FPS } from "../src/system/timing.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "gallery");
mkdirSync(path.join(OUT, "media"), { recursive: true });

const THEMES = [
  { id: "noir", name: "Noir Gold", sw: ["#06070B", "#12141C", "#E3B865", "#8FA8FF"] },
  { id: "jafar", name: "Jafar Navy", sw: ["#070D1A", "#14233F", "#FFB400", "#22D47B"] },
  { id: "electric", name: "Electric", sw: ["#05060A", "#0E1422", "#4FD8FF", "#A47BFF"] },
  { id: "jafar-light", name: "Jafar Light", sw: ["#EFE9DD", "#FBF8F2", "#B87A00", "#138A50"] },
  { id: "paper", name: "Paper", sw: ["#EEE6D6", "#F7F1E5", "#9B1B1E", "#16130F"] },
];
// light looks that have their own preview files (<id>--<look>.mp4), switchable in the gallery
const LOOKS = [{ id: "", name: "Dark" }, { id: "jafar-light", name: "Jafar Light" }, { id: "paper", name: "Paper" }];

const pieces = CATALOG.map((m) => {
  const total = m.durations.medium;
  const sounds = [...new Set(m.cues(m.defaultProps, total).map((c) => c.sound))];
  const { theme, duration, background, beats, sfx, showSafeZone, ...content } = m.defaultProps;
  return {
    id: m.id,
    title: m.title,
    category: m.category,
    layout: m.layout,
    description: m.description,
    background: m.defaultBackground,
    durations: Object.fromEntries(Object.entries(m.durations).map(([k, v]) => [k, +(v / FPS).toFixed(1)])),
    triggers: m.triggers,
    sounds,
    props: content,
    hasVideo: existsSync(path.join(OUT, "media", `${m.id}.mp4`)),
    hasPoster: existsSync(path.join(OUT, "media", `${m.id}.jpg`)),
    looks: LOOKS.filter((l) => l.id && existsSync(path.join(OUT, "media", `${m.id}--${l.id}.mp4`))).map((l) => l.id),
  };
});

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const categories = [...new Set(pieces.map((p) => p.category))];

const card = (p) => `
<article class="card" data-cat="${esc(p.category)}" data-id="${esc(p.id)}" data-looks="${esc(p.looks.join(" "))}">
  <div class="phone">
    ${p.hasVideo
      ? `<video src="media/${p.id}.mp4" ${p.hasPoster ? `poster="media/${p.id}.jpg"` : ""} muted loop playsinline preload="metadata"></video>
         <button class="sound" title="Play with sound" aria-label="Play ${esc(p.title)} with sound">♪</button>`
      : `<div class="missing">Preview not rendered yet<br><code>node scripts/render.mjs previews ${p.id}</code></div>`}
    <span class="layout">${esc(p.layout)}${p.background === "transparent" ? " · alpha" : ""}</span>
  </div>
  <div class="meta">
    <div class="cat">${esc(p.category)}</div>
    <h2>${esc(p.title)} <code class="id">${esc(p.id)}</code></h2>
    <p>${esc(p.description)}</p>
    <dl>
      <dt>Triggers</dt>
      <dd>${p.triggers.length ? p.triggers.map((t) => `<span class="chip trig" title="${esc(t.note)}">${esc(t.type)}</span> <span class="note">${esc(t.note)}</span>`).join("<br>") : '<span class="note">Manual / used inside other pieces</span>'}</dd>
      <dt>Durations</dt>
      <dd>${Object.entries(p.durations).map(([k, v]) => `<span class="chip">${k} ${v}s</span>`).join(" ")}</dd>
      <dt>Sound</dt>
      <dd>${p.sounds.length ? p.sounds.map((s) => `<span class="chip snd">${esc(s)}</span>`).join(" ") : '<span class="note">silent</span>'}</dd>
    </dl>
    <details><summary>Default props</summary><pre>${esc(JSON.stringify(p.props, null, 2))}</pre></details>
  </div>
</article>`;

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Motion Library</title>
<style>
  @font-face { font-family: MBlack; src: url(../public/fonts/Montserrat-Black.ttf); }
  @font-face { font-family: MXBold; src: url(../public/fonts/Montserrat-ExtraBold.ttf); }
  :root { --bg:#07080C; --panel:#0F1118; --edge:rgba(255,255,255,.09); --text:#F2EEE6; --muted:rgba(242,238,230,.58); --gold:#E3B865; }
  * { box-sizing: border-box; }
  body { margin:0; background:radial-gradient(1200px 600px at 20% -10%, #1a1712 0%, transparent 60%), var(--bg); color:var(--text);
         font: 15px/1.55 system-ui, -apple-system, "Segoe UI", sans-serif; }
  header { max-width:1320px; margin:0 auto; padding:56px 32px 24px; }
  .eyebrow { font: 13px MXBold, sans-serif; letter-spacing:.32em; text-transform:uppercase; color:var(--gold); }
  h1 { font: 56px/1.02 MBlack, sans-serif; letter-spacing:-.02em; margin:14px 0 14px; }
  .lede { color:var(--muted); max-width:760px; font-size:17px; margin:0; }
  .facts { display:flex; flex-wrap:wrap; gap:28px; margin:28px 0 0; padding:0; list-style:none; }
  .facts li { color:var(--muted); font-size:13px; } .facts b { display:block; color:var(--text); font: 22px MBlack, sans-serif; }
  .themes { display:flex; gap:18px; flex-wrap:wrap; margin-top:26px; }
  .theme { display:flex; align-items:center; gap:10px; padding:8px 14px 8px 8px; border:1px solid var(--edge); border-radius:999px; font-size:13px; }
  .theme i { display:flex; } .theme i span { width:16px; height:16px; border-radius:50%; margin-right:-5px; border:1px solid rgba(255,255,255,.15); }
  nav { position:sticky; top:0; z-index:5; backdrop-filter:blur(14px); background:rgba(7,8,12,.78); border-bottom:1px solid var(--edge); }
  nav div { max-width:1320px; margin:0 auto; padding:14px 32px; display:flex; gap:8px; flex-wrap:wrap; }
  nav button { font: 13px MXBold, sans-serif; letter-spacing:.04em; color:var(--muted); background:transparent; border:1px solid var(--edge);
               border-radius:999px; padding:8px 16px; cursor:pointer; }
  nav button[aria-pressed=true] { color:#0b0b0b; background:var(--gold); border-color:var(--gold); }
  nav .looks { display:flex; gap:8px; margin-top:10px; }
  nav .look-btn[aria-pressed=true] { background:#F3EEE3; border-color:#F3EEE3; }
  main { max-width:1320px; margin:0 auto; padding:32px; display:grid; grid-template-columns:repeat(auto-fill, minmax(600px, 1fr)); gap:28px; }
  .card { display:grid; grid-template-columns:220px 1fr; gap:24px; background:linear-gradient(160deg, rgba(255,255,255,.04), rgba(255,255,255,.01));
          border:1px solid var(--edge); border-radius:22px; padding:18px; }
  .card[hidden] { display:none; }
  .phone { position:relative; aspect-ratio:9/16; border-radius:16px; overflow:hidden; background:#000; border:1px solid var(--edge); }
  .phone video { width:100%; height:100%; object-fit:cover; display:block; }
  .layout { position:absolute; left:10px; top:10px; font: 11px MXBold, sans-serif; letter-spacing:.12em; text-transform:uppercase;
            background:rgba(0,0,0,.6); padding:4px 9px; border-radius:999px; color:var(--muted); }
  .sound { position:absolute; right:10px; bottom:10px; width:38px; height:38px; border-radius:50%; border:1px solid rgba(255,255,255,.25);
           background:rgba(0,0,0,.55); color:var(--text); font-size:16px; cursor:pointer; }
  .sound:hover, .sound.on { background:var(--gold); color:#000; }
  .missing { height:100%; display:flex; flex-direction:column; justify-content:center; padding:16px; text-align:center; color:var(--muted); font-size:12px; gap:8px; }
  .cat { font: 11px MXBold, sans-serif; letter-spacing:.22em; text-transform:uppercase; color:var(--gold); }
  h2 { font: 26px/1.1 MBlack, sans-serif; margin:6px 0 8px; letter-spacing:-.01em; }
  .id { font: 12px Consolas, monospace; color:var(--muted); font-weight:400; margin-left:6px; }
  .meta p { color:var(--muted); margin:0 0 14px; }
  dl { display:grid; grid-template-columns:86px 1fr; gap:8px 12px; margin:0 0 12px; font-size:13px; }
  dt { color:var(--muted); font-size:12px; text-transform:uppercase; letter-spacing:.1em; padding-top:3px; }
  dd { margin:0; }
  .chip { display:inline-block; font: 12px Consolas, monospace; padding:2px 9px; border-radius:999px; border:1px solid var(--edge); margin:0 2px 4px 0; }
  .chip.trig { color:var(--gold); border-color:rgba(227,184,101,.4); }
  .chip.snd { color:#a9bbff; border-color:rgba(143,168,255,.35); }
  .note { color:var(--muted); font-size:12.5px; }
  details summary { cursor:pointer; color:var(--muted); font-size:13px; }
  pre { font: 12px/1.45 Consolas, monospace; background:#0b0c11; border:1px solid var(--edge); border-radius:12px; padding:12px; overflow:auto; max-height:260px; }
  footer { max-width:1320px; margin:0 auto; padding:8px 32px 60px; color:var(--muted); font-size:13px; }
  footer code { font: 12.5px Consolas, monospace; color:var(--text); }
  @media (max-width: 680px) { main { grid-template-columns:1fr; padding:16px; } .card { grid-template-columns:1fr; } .phone { max-width:280px; } h1 { font-size:40px; } }
</style>
</head>
<body>
<header>
  <div class="eyebrow">Motion Library · ${CATALOG.length} pieces</div>
  <h1>Cinematic 9:16 graphics,<br>placed from the transcript.</h1>
  <p class="lede">Every piece is themeable, stays inside the TikTok / Reels safe zone, ships with its own synced sound cues, renders with alpha for compositing, and comes in short, medium and long lengths. Hover a preview to play it; press ♪ to hear it.</p>
  <ul class="facts">
    <li><b>${pieces.length}</b>pieces</li>
    <li><b>${categories.length}</b>categories</li>
    <li><b>8</b>synthesized sounds</li>
    <li><b>1080×1920</b>30 fps</li>
  </ul>
  <div class="themes">${THEMES.map((t) => `<div class="theme"><i>${t.sw.map((c) => `<span style="background:${c}"></span>`).join("")}</i>&nbsp;&nbsp;${t.name} <code class="id">theme="${t.id}"</code></div>`).join("")}</div>
</header>
<nav aria-label="Filter by category"><div>
  <button class="cat-btn" aria-pressed="true" data-f="*">All</button>
  ${categories.map((c) => `<button class="cat-btn" aria-pressed="false" data-f="${esc(c)}">${esc(c)}</button>`).join("")}
</div><div class="looks" aria-label="Look">
  ${LOOKS.map((l, i) => `<button class="look-btn" aria-pressed="${i === 0}" data-look="${l.id}">${l.name}</button>`).join("")}
</div></nav>
<main>${pieces.map(card).join("")}</main>
<footer>
  Dark previews use the default <b>Noir Gold</b> theme; the Jafar Light / Paper switch shows the light themes
  (<code>theme="jafar-light"</code> / <code>theme="paper"</code>). Overlays and transitions export transparent.
  Rebuild: <code>node scripts/render.mjs previews [--theme jafar-light|paper]</code> then <code>node scripts/build-gallery.mjs</code>.
</footer>
<script>
  const vids = [...document.querySelectorAll(".card video")];
  document.querySelectorAll(".card").forEach((card) => {
    const v = card.querySelector("video"); if (!v) return;
    card.addEventListener("mouseenter", () => v.play().catch(() => {}));
    card.addEventListener("mouseleave", () => { if (v.muted) { v.pause(); v.currentTime = 0; } });
    const b = card.querySelector(".sound");
    b.addEventListener("click", () => {
      const on = v.muted;
      vids.forEach((o) => { if (o !== v) { o.muted = true; o.closest(".card").querySelector(".sound").classList.remove("on"); } });
      v.muted = !on; b.classList.toggle("on", on); v.currentTime = 0; v.play().catch(() => {});
    });
  });
  document.querySelectorAll(".cat-btn").forEach((btn) => btn.addEventListener("click", () => {
    document.querySelectorAll(".cat-btn").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
    const f = btn.dataset.f;
    document.querySelectorAll(".card").forEach((c) => { c.hidden = f !== "*" && c.dataset.cat !== f; });
  }));
  // look switch: swap each preview to <id>--<look>.mp4 when that look was rendered, else keep the dark one
  document.querySelectorAll(".look-btn").forEach((btn) => btn.addEventListener("click", () => {
    document.querySelectorAll(".look-btn").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
    const look = btn.dataset.look;
    document.body.dataset.look = look || "dark";
    document.querySelectorAll(".card").forEach((c) => {
      const v = c.querySelector("video"); if (!v) return;
      const has = look && c.dataset.looks.split(" ").includes(look);
      const base = "media/" + c.dataset.id + (has ? "--" + look : "");
      v.src = base + ".mp4"; v.poster = base + ".jpg"; v.load();
    });
  }));
</script>
</body>
</html>
`;

writeFileSync(path.join(OUT, "index.html"), html, "utf8");
console.log(`gallery/index.html — ${pieces.length} pieces, ${pieces.filter((p) => p.hasVideo).length} with previews`);

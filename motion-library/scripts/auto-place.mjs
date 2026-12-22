#!/usr/bin/env node
/**
 * Auto-place motion graphics from a transcript.
 *
 *   node scripts/auto-place.mjs <transcript.json> [--out cues.json] [--currency ₦] [--cuts 12.4,31.0]
 *                               [--theme noir] [--max-full 0.38] [--faces faces.json]
 *
 * --faces: output of the video-editor skill's face_track.py on the same timeline. Tool cards then
 * go where the face isn't, and lower thirds are skipped while the face is in the lower half.
 *
 * transcript.json = the video-editor skill's format: { segments: [{ words: [{ w, s, e }] }] }.
 * Times in the output are in the same timeline as the transcript (run it on the final edit's
 * transcript for output times, or on the source transcript for plan.json anchors; each cue also
 * carries a word anchor { w, lo, hi } in the skill's plan format).
 *
 * Triggers (from the catalog): spoken numbers → stat-counter, 2+ numbers → bar-chart,
 * "three things / first / second" → steps-list, "vs / instead of" → comparison, tool names →
 * tool-card, "my name is" → lower-third, property + price → listing-card, strong words →
 * big-statement, first line → hook-title, --cuts → light-sweep.
 *
 * Text the script can't know (list item wording, comparison points, photos) is drafted from the
 * transcript and flagged in `review` so Claude or you can polish it before rendering.
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { CATALOG } from "../src/catalog.ts";

const FPS = 30;
const args = process.argv.slice(2);
const flag = (n, d) => {
  const i = args.indexOf(`--${n}`);
  return i === -1 ? d : args[i + 1];
};
const src = args[0];
if (!src) {
  console.error("usage: node scripts/auto-place.mjs <transcript.json> [--out cues.json]");
  process.exit(1);
}
const CURRENCY = flag("currency", "₦");
const THEME = flag("theme", undefined);
const MAX_FULL = Number(flag("max-full", 0.38)); // max share of runtime covered by full-screen pieces
const OUT = flag("out", path.join(path.dirname(path.resolve(src)), "cues.json"));
const CUTS = (flag("cuts", "") || "").split(",").filter(Boolean).map(Number);
// Windows tools often write a UTF-8 BOM; JSON.parse rejects it.
const readJson = (f) => JSON.parse(readFileSync(f, "utf8").replace(/^﻿/, ""));
// Face map from the video-editor skill's face_track.py (same timeline as the transcript).
const FACES = flag("faces", null) ? readJson(flag("faces")) : null;
const faceAt = (t) => {
  if (!FACES) return null;
  return (FACES.segments ?? []).find((s) => t >= s.start && t < s.end) ?? { sticker_y: FACES.sticker_y, overlay_position: FACES.overlay_position };
};

const meta = Object.fromEntries(CATALOG.map((m) => [m.id, m]));
const ADD = flag("add", null) ? readJson(flag("add")) : [];

// ---------------------------------------------------------------- words

const T = readJson(src);
const W = T.segments.flatMap((s) => s.words).map((x, i) => ({
  i,
  raw: x.w.trim(),
  w: x.w.trim().toLowerCase().replace(/[^\p{L}\p{N}₦$%.'-]/gu, "").replace(/\.$/, ""),
  s: x.s,
  e: x.e,
  end: /[.!?]["']?$/.test(x.w.trim()), // sentence end
}));
const DURATION = W.length ? W[W.length - 1].e : 0;
const textOf = (a, b) => W.slice(a, b + 1).map((x) => x.raw).join(" ").replace(/\s+([,.!?])/g, "$1");
const clean = (s) => s.replace(/^[,.;:!?\s]+|[,.;:!?\s]+$/g, "");
const sentenceEnd = (i, max = 14) => {
  for (let j = i; j < Math.min(W.length, i + max); j++) if (W[j].end || /[,;:]$/.test(W[j].raw)) return j;
  return Math.min(W.length - 1, i + max - 1);
};
const STOP = new Set("a an the of to in on at for and or but is was are were be been it this that these those my your our their his her its i you we they he she with from by as so just very really".split(" "));

// ---------------------------------------------------------------- number parsing

const SMALL = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
const SCALE = { hundred: [100, ""], thousand: [1, "K"], k: [1, "K"], million: [1, "M"], millions: [1, "M"], m: [1, "M"], billion: [1, "B"], billions: [1, "B"], bn: [1, "B"], b: [1, "B"] };
const CURR_WORDS = /^(naira|dollars?|bucks|usd|ngn)$/;

/** Find spoken figures. Returns [{ a, b (word span), value, prefix, suffix, kind, t }]. */
function findNumbers() {
  const found = [];
  for (let i = 0; i < W.length; i++) {
    const w = W[i].w;
    let m = w.match(/^([₦$]|n(?=\d))?(\d[\d,]*(?:\.\d+)?)(k|m|bn|b|%|x)?$/);
    let value, j = i, prefix = "", suffix = "", kind = "plain";
    if (m) {
      value = parseFloat(m[2].replace(/,/g, ""));
      if (m[1]) { prefix = CURRENCY; kind = "money"; }
      if (m[3] === "%") { suffix = "%"; kind = "percent"; }
      else if (m[3] === "x") { suffix = "x"; kind = "multiple"; }
      else if (m[3]) { suffix = SCALE[m[3]][1]; }
    } else if (SMALL[w] !== undefined && SMALL[w] >= 2) {
      value = SMALL[w];
      if (SMALL[W[i + 1]?.w] !== undefined && SMALL[W[i + 1].w] < 10 && value >= 20) { value += SMALL[W[i + 1].w]; j++; }
    } else continue;
    // scale words / units after the number
    for (let k = j + 1; k <= j + 3 && k < W.length; k++) {
      const nx = W[k].w;
      if (SCALE[nx] && !suffix) { if (nx === "hundred") value *= 100; else suffix = SCALE[nx][1]; j = k; continue; }
      if (/^(percent|per-cent|%)$/.test(nx)) { suffix = "%"; kind = "percent"; j = k; break; }
      if (/^(times|x)$/.test(nx)) { suffix = "x"; kind = "multiple"; j = k; break; }
      if (CURR_WORDS.test(nx)) { prefix = CURRENCY; kind = "money"; j = k; break; }
      break;
    }
    if (/^(naira|₦)$/.test(W[i - 1]?.w ?? "")) { prefix = CURRENCY; kind = "money"; }
    const isYear = !prefix && !suffix && Number.isInteger(value) && value >= 1990 && value <= 2040;
    if (isYear) kind = "year";
    // bare counts ("two people", "15") are not stats unless money/percent/multiple or scaled
    if (kind === "plain" && !suffix && value < 100) continue;
    found.push({ a: i, b: j, value, prefix, suffix, kind, t: W[i].s });
    i = j;
  }
  return found;
}

// ---------------------------------------------------------------- detectors → candidates

const cands = [];
const add = (c) => cands.push(c);
const anchorFor = (i) => ({ w: W[i].w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), lo: +(W[i].s - 1).toFixed(2), hi: +(W[i].e + 1).toFixed(2) });
const beatFrames = (start, idxs) => idxs.map((i) => Math.max(0, Math.round((W[i].s - start) * FPS)));

function framesFor(id, start, minEnd) {
  const d = meta[id].durations;
  const need = Math.round((minEnd - start) * FPS);
  if (need <= d.short) return d.short;
  if (need <= d.medium) return d.medium;
  return Math.min(Math.max(need, d.long), Math.round(9 * FPS)); // full-screen holds cap at 9 s
}

// Whisper's spellings of area names ("Abulayjeshah") -> the canonical lower-case name, applied before matching AREAS
const AREA_ALIAS = [
  [/abula?y?e?[ -]?i?jes+h?ah?/g, "abule-ijesha"],
  [/\bjaba\b/g, "yaba"],
  [/\blecky\b|\blekky\b/g, "lekki"],
  [/\bikoyee\b/g, "ikoyi"],
  [/\bsurulare\b/g, "surulere"],
];
const normAreas = (txt) => AREA_ALIAS.reduce((t, [re, to]) => t.replace(re, to), txt.toLowerCase().replace(/university of lagos/g, "unilag"));
const AREAS = ["Lekki Phase 1", "Lekki", "Ikoyi", "Victoria Island", "Banana Island", "Eko Atlantic", "Ajah", "Yaba", "Abule-Ijesha", "Ikeja", "Gbagada", "Surulere", "Magodo", "Ibeju-Lekki", "Sangotedo", "Chevron", "Oniru", "Maitama", "Asokoro", "Wuse", "Gwarinpa", "Abuja", "Lagos", "Ibadan", "Port Harcourt"];

const nums = findNumbers();
const AREA_WORDS = new Set(AREAS.flatMap((a) => a.toLowerCase().split(/[\s-]+/)));
const VERBS = /^(is|are|was|were|be|costs?|sits?|goes|go|brings?|makes?|hit|hits|at|for|of|to|about|around|over|up|from)$/;
/** Up to n content words naming the figure at word a, taken from the same clause just before it. */
const labelBefore = (a, n) => {
  const out = [];
  for (let k = a - 1; k >= Math.max(0, a - 7) && out.length < n; k--) {
    if (W[k].end || /[,;:]$/.test(W[k].raw)) break;
    if (STOP.has(W[k].w) || VERBS.test(W[k].w) || !/\p{L}/u.test(W[k].w) || /^(naira|dollars?|percent|million|thousand|out|here|there)$/.test(W[k].w)) continue;
    if (AREA_WORDS.has(W[k].w)) continue; // the area is the card's heading, not part of a stat's label
    out.unshift(clean(W[k].raw));
  }
  return out.join(" ");
};

// numbers → bar-chart when 2–6 comparable figures fall within 8 s, else stat-counter
const usedNums = new Set();
for (let n = 0; n < nums.length; n++) {
  if (usedNums.has(n) || nums[n].kind === "year") continue;
  const group = [n];
  for (let k = n + 1; k < nums.length && nums[k].t - nums[n].t <= 8 && group.length < 6; k++) {
    if (nums[k].kind === "year") continue;
    if (nums[k].kind !== nums[n].kind || nums[k].suffix !== nums[n].suffix) continue;
    if (group.some((g) => nums[g].value === nums[k].value)) { usedNums.add(k); continue; } // repeated figure
    group.push(k);
  }
  if (group.length < 2) {
    const kp = [n];
    for (let k = n + 1; k < nums.length && nums[k].t - nums[n].t <= 10 && kp.length < 4; k++)
      if (nums[k].kind !== "year" && !usedNums.has(k) && !kp.some((g) => nums[g].value === nums[k].value)) kp.push(k);
    if (kp.length >= 3) {
      kp.forEach((g) => usedNums.add(g));
      const items = kp.map((g) => {
        const x = nums[g];
        const name = labelBefore(x.a, 2) || W.slice(x.b + 1, x.b + 5).filter((q) => !STOP.has(q.w) && /\p{L}/u.test(q.w)).slice(0, 2).map((q) => clean(q.raw)).join(" ");
        return { label: (name || "FIGURE").toUpperCase().slice(0, 16), value: `${x.prefix}${x.value.toLocaleString("en-US")}${x.suffix}`.toUpperCase() };
      });
      items[items.length - 1].highlight = true;
      const first = nums[kp[0]], last = nums[kp[kp.length - 1]];
      const start = Math.max(0, first.t - 0.5);
      add({
        piece: "kpi-row", priority: 4, start, at: first.a,
        frames: framesFor("kpi-row", start, W[last.b].e + 2),
        beats: beatFrames(start, kp.map((g) => nums[g].a)),
        props: { title: "", items },
        review: ["title", "items[].label (≤2 words each)"],
        trigger: textOf(first.a, last.b),
      });
      continue;
    }
  }
  if (group.length >= 2) {
    group.forEach((g) => usedNums.add(g));
    const bars = group.map((g) => {
      const x = nums[g];
      const yr = nums.find((y) => y.kind === "year" && Math.abs(y.t - x.t) < 2.5);
      let label = yr ? String(yr.value) : "";
      if (!label) {
        const before = W.slice(Math.max(0, x.a - 4), x.a).filter((q) => !STOP.has(q.w) && /\p{L}/u.test(q.w));
        label = before.slice(-2).map((q) => q.raw).join(" ") || `#${group.indexOf(g) + 1}`;
      }
      return { label: clean(label).slice(0, 14), value: x.value };
    });
    const maxV = Math.max(...bars.map((b) => b.value));
    bars.forEach((b) => { if (b.value === maxV) b.highlight = true; });
    const first = nums[group[0]];
    const last = nums[group[group.length - 1]];
    const start = Math.max(0, first.t - 0.6);
    const frames = framesFor("bar-chart", start, W[last.b].e + 1.8);
    // 3+ figures tied to years read as a trend over time -> line chart; otherwise a bar chart
    const trend = bars.length >= 3 && bars.every((q) => /^(19|20)\d\d$/.test(q.label));
    // title: a unit phrase right after the last figure ("per square metre"), else the clause before the first one
    const unitPhrase = clean(textOf(last.b + 1, Math.min(sentenceEnd(last.b + 1, 4), last.b + 4)));
    const title = (trend && /^(per|a|every|each)\b/i.test(unitPhrase) ? unitPhrase : labelBefore(first.a, 4)).toUpperCase().slice(0, 28);
    add({
      piece: trend ? "line-chart" : "bar-chart", priority: trend ? 5 : 4, start, frames, at: first.a,
      beats: beatFrames(start, group.map((g) => nums[g].a)),
      props: trend
        ? { title: title || "OVER TIME", unit: first.prefix, suffix: first.suffix, points: bars.map(({ label, value }) => ({ label, value })) }
        : { title: title || "THE NUMBERS", unit: first.prefix, suffix: first.suffix, bars },
      review: trend ? ["title"] : ["title", "bars[].label"],
      trigger: textOf(first.a, last.b),
    });
  } else {
    const x = nums[n];
    const start = Math.max(0, x.t - 0.35);
    const ctxA = Math.max(0, x.a - 6);
    const label = clean(textOf(x.b + 1, Math.min(sentenceEnd(x.b + 1, 7), x.b + 6))) || clean(textOf(ctxA, x.a - 1));
    const up = /(profit|gain|grow|grew|rise|rose|increase|up|more|double|return|roi|made|earn)/i.test(textOf(ctxA, x.b + 6));
    const down = /(loss|lost|drop|fell|fall|decrease|down|less|cheaper|cut)/i.test(textOf(ctxA, x.b + 6));
    if (x.kind === "percent" && x.value <= 100) {
      // a single percentage reads better as a filling ring than as a counter
      add({
        piece: "percent-ring", priority: 4, start, frames: framesFor("percent-ring", start, x.t + 2.8), at: x.a,
        beats: [Math.round((x.t - start) * FPS)],
        props: { value: x.value, decimals: x.value % 1 ? 1 : 0, label: label.toUpperCase().slice(0, 30), sublabel: "" },
        review: ["label", "sublabel (optional)"],
        trigger: textOf(x.a, x.b),
      });
      continue;
    }
    add({
      piece: "stat-counter", priority: x.kind === "plain" ? 2 : 4, start, frames: framesFor("stat-counter", start, x.t + 2.6), at: x.a,
      beats: [Math.round((x.t - start) * FPS)],
      props: {
        value: x.value, prefix: x.prefix, suffix: x.suffix, decimals: x.value % 1 ? 1 : 0,
        label: label.toUpperCase().slice(0, 30), trend: up && !down ? "up" : down && !up ? "down" : "none",
      },
      review: ["label"],
      trigger: textOf(x.a, x.b),
    });
  }
}

// lists: "three things/steps/ways…" then ordinal markers
const COUNT = { two: 2, three: 3, four: 4, five: 5, 2: 2, 3: 3, 4: 4, 5: 5 };
const ORD = /^(first|firstly|second|secondly|third|thirdly|fourth|fifth|next|finally|lastly)$/;
for (let i = 0; i < W.length - 1; i++) {
  const n = COUNT[W[i].w];
  if (!n || !/^(things|steps|ways|reasons|tips|mistakes|rules|questions|signs|lessons|keys|factors|types|areas|options)$/.test(W[i + 1].w)) continue;
  const markers = [];
  for (let k = i + 2; k < W.length && W[k].s - W[i].s < 45 && markers.length < n; k++) {
    const w = W[k].w;
    const isNum = /^(number|step)$/.test(w) && COUNT[W[k + 1]?.w] !== undefined;
    if (ORD.test(w) || isNum || (w === "one" && /^(number|step)$/.test(W[k - 1]?.w ?? ""))) {
      if (!isNum && /^(number|step)$/.test(W[k - 1]?.w ?? "")) continue;
      markers.push(isNum ? k + 1 : k);
    }
  }
  if (markers.length < 2) continue;
  const items = markers.map((k) => {
    const end = sentenceEnd(k + 1, 9);
    const words = W.slice(k + 1, end + 1).filter((q, qi) => !(qi === 0 && /^(is|one|,|you|thing)$/.test(q.w)));
    const txt = clean(words.slice(0, 7).map((q) => q.raw).join(" "));
    return txt.charAt(0).toUpperCase() + txt.slice(1);
  });
  const start = Math.max(0, W[i].s - 0.3);
  add({
    piece: "steps-list", priority: 4, start, at: i,
    frames: framesFor("steps-list", start, W[sentenceEnd(markers[markers.length - 1] + 1, 10)].e + 1.2),
    beats: beatFrames(start, markers),
    props: { title: clean(textOf(Math.max(0, i - 1), i + 1)).toUpperCase(), items },
    review: ["items (shorten to ≤6 words each)"],
    trigger: textOf(i, i + 1),
  });
}

// comparisons
for (let i = 1; i < W.length - 1; i++) {
  let span = 0;
  if (/^(vs|versus)$/.test(W[i].w)) span = 1;
  else if (/^(instead|compared|rather)$/.test(W[i].w) && /^(of|to|than)$/.test(W[i + 1]?.w)) span = 2;
  if (!span) continue;
  const left = W.slice(Math.max(0, i - 3), i).filter((q) => !STOP.has(q.w)).map((q) => q.raw).join(" ");
  const right = W.slice(i + span, i + span + 4).filter((q) => !STOP.has(q.w)).slice(0, 2).map((q) => q.raw).join(" ");
  if (!left || !right) continue;
  const start = Math.max(0, W[Math.max(0, i - 3)].s - 0.3);
  add({
    piece: "comparison", priority: 4, start, at: i,
    frames: meta.comparison.durations.medium,
    beats: [Math.round((W[Math.max(0, i - 2)].s - start) * FPS), Math.round((W[i + span].s - start) * FPS), Math.round((W[i + span].s - start + 2.2) * FPS)],
    props: { left: { label: clean(left), points: [] }, right: { label: clean(right), points: [] }, winner: "right" },
    review: ["left.points / right.points (2–3 short points each)", "winner", "title"],
    trigger: textOf(Math.max(0, i - 3), i + span + 2),
  });
}

// tools
const TOOLS = {
  chatgpt: ["ChatGPT", "GPT"], claude: ["Claude", "Cl"], gemini: ["Gemini", "Ge"], python: ["Python", "Py"], excel: ["Excel", "Xl"],
  sql: ["SQL", "SQL"], tableau: ["Tableau", "Tb"], "power-bi": ["Power BI", "BI"], powerbi: ["Power BI", "BI"], notion: ["Notion", "N"],
  canva: ["Canva", "Ca"], figma: ["Figma", "Fi"], capcut: ["CapCut", "Cc"], zapier: ["Zapier", "Za"], midjourney: ["Midjourney", "Mj"],
  pandas: ["Pandas", "Pd"], jupyter: ["Jupyter", "Ju"], tensorflow: ["TensorFlow", "TF"], pytorch: ["PyTorch", "PT"], airtable: ["Airtable", "At"],
  hubspot: ["HubSpot", "Hs"], remotion: ["Remotion", "Re"], cursor: ["Cursor", "Cu"], github: ["GitHub", "Gh"], sheets: ["Google Sheets", "Gs"],
};
const seenTool = new Set();
for (let i = 0; i < W.length; i++) {
  const key = W[i].w.replace(/[^a-z-]/g, "") + (W[i].w === "power" && W[i + 1]?.w === "bi" ? "bi" : "");
  const tool = TOOLS[key];
  if (!tool || seenTool.has(tool[0])) continue; // first mention only
  if (key === "claude" && /^(van|monet)$/.test(W[i + 1]?.w ?? "")) continue;
  if (key === "cursor" && !/(ai|editor|app|tool|using|use)/.test(textOf(Math.max(0, i - 3), i + 3).toLowerCase())) continue;
  seenTool.add(tool[0]);
  const start = Math.max(0, W[i].s - 0.2);
  add({
    piece: "tool-card", priority: 3, start, at: i, overlay: true,
    frames: meta["tool-card"].durations.medium, beats: [0],
    // with a face map: top band if free, else centred (card ≈ 200 px tall) on the free band's sticker_y
    props: { name: tool[0], glyph: tool[1], tagline: "", position: ((fz) => !fz || fz.overlay_position === "top" ? "top" : fz.sticker_y - 100)(faceAt(W[i].s)) },
    review: ["tagline (optional, ≤6 words)"],
    trigger: W[i].raw,
  });
}

// intro → lower third (first 20 s)
for (let i = 0; i < W.length - 2 && W[i].s < 20; i++) {
  const isName = (W[i].w === "name" && W[i + 1]?.w === "is") || /^(i'm|im)$/.test(W[i].w);
  if (!isName) continue;
  const k = W[i].w === "name" ? i + 2 : i + 1;
  const parts = [];
  for (let j = k; j < k + 3 && j < W.length; j++) {
    if (!/^\p{Lu}/u.test(W[j].raw)) break;
    parts.push(clean(W[j].raw));
    if (/[,.!?]$/.test(W[j].raw)) break;
  }
  if (!parts.length) continue;
  const start = Math.max(0, W[k].s - 0.2);
  const fz = faceAt(start);
  if (fz && fz.sticker_y < 900) break; // the face sits in the lower half here: a lower third would cover it
  add({
    piece: "lower-third", priority: 3, start, at: k, overlay: true,
    frames: meta["lower-third"].durations.medium, beats: [0],
    props: { name: parts.join(" "), role: "" },
    review: ["role"],
    trigger: textOf(i, k + parts.length - 1),
  });
  break;
}

// real estate: property word near a money figure
const PROP = /^(bedroom|bedrooms|bed|duplex|terrace|terraced|bungalow|apartment|flat|flats|penthouse|villa|mansion|plot|plots|land|acre|acres|sqm|hectare|shortlet|maisonette)$/;
for (const x of nums.filter((n) => n.kind === "money")) {
  const lo = W.findIndex((q) => q.s > x.t - 10);
  const hi = W.findIndex((q) => q.s > x.t + 6);
  const win = W.slice(lo, hi === -1 ? W.length : hi);
  const prop = win.find((q) => PROP.test(q.w));
  if (!prop) continue;
  const winText = win.map((q) => q.raw).join(" ");
  const beds = winText.match(/(\d+|two|three|four|five|six)[\s-]+bed(room)?s?/i);
  const area = AREAS.find((a) => normAreas(winText).includes(a.toLowerCase()));
  const sqm = winText.match(/([\d,]+)\s*(sqm|square met(er|re)s?)/i);
  const kindWord = (win.find((q) => /^(duplex|terrace|bungalow|apartment|flat|penthouse|villa|mansion|plot|land|maisonette|shortlet)$/.test(q.w))?.raw ?? "Property").replace(/[^\p{L}-]/gu, "");
  const bedN = beds ? (COUNT[beds[1].toLowerCase()] ?? beds[1]) : null;
  const specs = [bedN ? `${bedN} Bed` : null, sqm ? `${sqm[1]} sqm` : null].filter(Boolean);
  const price = `${CURRENCY}${(x.value).toLocaleString("en-US")}${x.suffix}`;
  const start = Math.max(0, Math.min(prop.s, x.t) - 0.4);
  add({
    piece: "listing-card", priority: 5, start, at: x.a,
    frames: framesFor("listing-card", start, x.t + 3),
    beats: [Math.round((x.t - start) * FPS)],
    props: {
      price, title: `${bedN ? `${bedN}-Bed ` : ""}${kindWord.charAt(0).toUpperCase()}${kindWord.slice(1).toLowerCase()}`,
      location: area ?? "", specs, tag: /rent|lease|shortlet/i.test(winText) ? "FOR RENT" : "FOR SALE", image: "",
    },
    review: ["image (pick from public/broll)", "location", "specs"],
    trigger: textOf(Math.max(0, x.a - 6), x.b),
  });
}

// emphasis
// Only whole short clauses qualify: the phrase must start at a clause start and end at
// punctuation within 6 words, so it reads as a statement, not a fragment.
const STRONG = /^(never|biggest|mistake|mistakes|secret|nobody|truth|worst|guaranteed|scam|stop)$/;
let lastEmph = -99;
for (let i = 0; i < W.length; i++) {
  if (!STRONG.test(W[i].w) || W[i].s - lastEmph < 25) continue;
  let a = i;
  while (a > 0 && !W[a - 1].end && !/[,;:]$/.test(W[a - 1].raw) && i - a < 3) a--;
  if (a > 0 && !W[a - 1].end && !/[,;:]$/.test(W[a - 1].raw)) continue; // not a clause start
  let b = -1;
  for (let j = i; j < Math.min(W.length, a + 6); j++) if (W[j].end || /[,;:]$/.test(W[j].raw)) { b = j; break; }
  if (b === -1) continue; // clause runs on: a fragment would look wrong
  const words = W.slice(a, b + 1).map((q) => clean(q.raw)).filter(Boolean);
  if (words.length < 2) continue;
  lastEmph = W[i].s;
  const start = Math.max(0, W[a].s - 0.25);
  const wq = W.slice(a, b + 1).filter((q) => clean(q.raw));
  if (flag("style", "energetic") === "editorial") {
    // big words: at most 3 on screen, starting at the strong word ("NEVER CHECK THE")
    const k0 = Math.max(0, Math.min(wq.findIndex((q) => q.i === i), wq.length - 3));
    const pick = wq.slice(k0, k0 + 3);
    const s2 = Math.max(0, pick[0].s - 0.15);
    add({
      piece: "big-words", priority: 2, start: s2, at: i, overlay: true,
      frames: framesFor("big-words", s2, pick[pick.length - 1].e + 0.6),
      beats: beatFrames(s2, pick.map((q) => q.i)),
      props: { words: pick.map((q) => clean(q.raw).toUpperCase()), layout: "fill" },
      review: ["words (≤3, the ones that matter)"],
      trigger: textOf(a, b),
    });
    continue;
  }
  add({
    piece: "big-statement", priority: 2, start, at: i,
    frames: framesFor("big-statement", start, W[b].e + 0.8),
    beats: beatFrames(start, wq.map((q) => q.i)),
    props: { words, accent: [i - a] },
    review: [],
    trigger: textOf(a, b),
  });
}

// ---------------------------------------------------------------- story detectors (talks with few numbers)

const PRONOUN = /^(i|he|she|they|we|you|it|this|that|so|and|but|my|his|her|the|a|then|because|if|when)$/;
const numOf = (w) => (/^\d{1,4}$/.test(w) ? Number(w) : SMALL[w]);

// quotes: a named person (capitalised words) shortly before "said / says / once said", or "according to X"
for (let i = 1; i < W.length; i++) {
  const isSaid = /^(said|says)$/.test(W[i].w);
  const isAcc = W[i].w === "according" && W[i + 1]?.w === "to";
  if (!isSaid && !isAcc) continue;
  let author = [];
  if (isAcc) {
    for (let j = i + 2; j < i + 5 && j < W.length && /^\p{Lu}/u.test(W[j].raw); j++) author.push(clean(W[j].raw));
  } else {
    for (let j = i - 1; j >= Math.max(0, i - 6); j--) {
      if (/^\p{Lu}/u.test(W[j].raw) && !PRONOUN.test(W[j].w)) {
        const run = [];
        for (let k = j; k >= 0 && /^\p{Lu}/u.test(W[k].raw) && !PRONOUN.test(W[k].w) && run.length < 3; k--) run.unshift(clean(W[k].raw));
        author = run; break;
      }
    }
  }
  // a person: first + last name ("Warren Buffett"), not a brand or a sentence-start word ("Hamlet")
  if (author.length < 2) continue;
  let q0 = isAcc ? i + 2 + author.length : i + 1;
  while (q0 < W.length && /^(that|,|it's|its)$/.test(W[q0].w)) q0++;
  const q1 = Math.min(sentenceEnd(q0, 16), q0 + 13);
  if (q1 - q0 < 2) continue;
  const quote = clean(textOf(q0, q1));
  const start = Math.max(0, W[q0].s - 0.3);
  add({
    piece: "quote-card", priority: 4, start, at: q0,
    frames: framesFor("quote-card", start, W[q1].e + 1.4),
    beats: [Math.round((W[q0].s - start) * FPS), Math.round((W[q1].e - start) * FPS)],
    props: { quote: quote.charAt(0).toUpperCase() + quote.slice(1) + ".", author: author.join(" "), role: "", highlight: [] },
    review: ["quote (tidy the wording, keep it his)", "role", "highlight (1–2 key words)"],
    trigger: textOf(Math.max(0, i - 4), q1),
  });
}

// timeline: 2+ ages or years within 12 s ("when he was 25, 30, 35", "from the age of 11", "in 2019 … by 2024")
{
  const marks = [];
  let last = -9;
  for (let i = 0; i < W.length; i++) {
    const v = numOf(W[i].w);
    if (v === undefined) continue;
    const prev = textOf(Math.max(0, i - 3), i - 1).toLowerCase();
    const next = textOf(i + 1, i + 2).toLowerCase();
    const isYear = /^(19|20)\d\d$/.test(W[i].w);
    const isAge = (v >= 5 && v <= 100) && (/(age of|aged|at|when (he|she|i|you|we|they) (was|were|am|is))\s*$/.test(prev) || /^years? old|^year-old/.test(next));
    const cont = i - last <= 2 && v >= 5 && v <= 100 && marks.length && marks[marks.length - 1].kind === "age"; // "25, 30, 35"
    if (!(isYear || isAge || cont)) continue;
    marks.push({ i, v, t: W[i].s, kind: isYear ? "year" : "age" });
    last = i;
  }
  for (let a = 0; a < marks.length; ) {
    const grp = [marks[a]];
    for (let k = a + 1; k < marks.length && marks[k].t - marks[a].t <= 12 && grp.length < 5; k++)
      if (marks[k].kind === marks[a].kind && !grp.some((g) => g.v === marks[k].v)) {
        if (marks[k].v < grp[grp.length - 1].v) break; // a timeline only moves forward: "25, 30, 35 … age of 11" stops at 35
        grp.push(marks[k]);
      }
    a += Math.max(1, grp.length);
    if (grp.length < 2) continue;
    grp.sort((x, y) => x.t - y.t);
    // years that carry figures ("in 2021 it was ₦180K…") are a trend: the line chart owns them, not the timeline
    if (grp[0].kind === "year" && nums.some((x) => x.kind !== "year" && x.t >= grp[0].t && x.t <= grp[grp.length - 1].t + 3)) continue;
    const start = Math.max(0, grp[0].t - 0.5);
    add({
      piece: "timeline", priority: 4, start, at: grp[0].i,
      frames: framesFor("timeline", start, grp[grp.length - 1].t + 2.4),
      beats: beatFrames(start, grp.map((g) => g.i)),
      props: { title: "", points: grp.map((g, k) => ({ label: String(g.v), caption: "", highlight: k === grp.length - 1 })) },
      review: ["title", "points[].caption (≤3 words each)"],
      trigger: textOf(grp[0].i, grp[grp.length - 1].i),
    });
  }
}

// before / after: "from X to Y" with two figures, or "used to … now …"
for (let n = 0; n + 1 < nums.length; n++) {
  const x = nums[n], y = nums[n + 1];
  if (y.a - x.b > 3 || y.t - x.t > 6) continue;
  if (!/^(from)$/.test(W[x.a - 1]?.w ?? W[x.a - 2]?.w ?? "") && W[x.a - 2]?.w !== "from") continue;
  if (!W.slice(x.b + 1, y.a).some((q) => q.w === "to")) continue;
  const f = (z) => `${z.prefix}${z.value.toLocaleString("en-US")}${z.suffix}`;
  const start = Math.max(0, x.t - 0.6);
  add({
    piece: "before-after", priority: 5, start, at: x.a,
    frames: framesFor("before-after", start, y.t + 2.6),
    beats: [Math.round((x.t - start) * FPS), Math.round((y.t - start) * FPS)],
    props: { title: "", before: { label: "BEFORE", value: f(x), caption: "" }, after: { label: "AFTER", value: f(y), caption: "" } },
    review: ["title", "before/after captions"],
    trigger: textOf(x.a - 1, y.b),
  });
}
for (let i = 0; i < W.length - 1; i++) {
  if (!(W[i].w === "used" && W[i + 1].w === "to")) continue;
  const k = W.findIndex((q, j) => j > i + 2 && j < i + 18 && q.w === "now");
  if (k === -1) continue;
  const was = clean(textOf(i + 2, Math.min(sentenceEnd(i + 2, 5), i + 5)));
  const now = clean(textOf(k + 1, Math.min(sentenceEnd(k + 1, 5), k + 4)));
  if (!was || !now) continue;
  const start = Math.max(0, W[i].s - 0.4);
  add({
    piece: "before-after", priority: 3, start, at: i,
    frames: framesFor("before-after", start, W[k].e + 2.4),
    beats: [Math.round((W[i + 2].s - start) * FPS), Math.round((W[k].s - start) * FPS)],
    props: { title: "", before: { label: "BEFORE", value: was.toUpperCase().slice(0, 16), caption: "" }, after: { label: "NOW", value: now.toUpperCase().slice(0, 16), caption: "" } },
    review: ["before.value / after.value (1–2 words each)"],
    trigger: textOf(i, Math.min(k + 4, W.length - 1)),
  });
}

// key term → callout: the most repeated content word (4+ times), at its first mention after the opening
{
  const freq = {};
  for (const q of W) if (q.w.length >= 5 && /^\p{L}+$/u.test(q.w) && !STOP.has(q.w)) freq[q.w] = (freq[q.w] ?? 0) + 1;
  const COMMON = /^(people|really|thing|things|about|there|which|would|could|should|going|because|where|those|these|their|actually|right|again|every|other|still|something|million|millions|billion|thousand|hundred|naira|dollars|percent|years|three|seven|eight|never|always|everything|nothing|anything|think|properly|everyone|today|money|honestly|basically|literally)$/;
  const top = Object.entries(freq).filter(([w, c]) => c >= 4 && !COMMON.test(w)).sort((x, y) => y[1] - x[1])[0];
  if (top) {
    const i = W.findIndex((q) => q.w === top[0] && q.s > 4);
    if (i !== -1) {
      const fz = faceAt(W[i].s);
      add({
        piece: "callout", priority: 2, start: Math.max(0, W[i].s - 0.15), at: i, overlay: true,
        frames: meta.callout.durations.medium, beats: [0],
        props: { text: top[0].toUpperCase(), note: "", position: !fz || fz.overlay_position === "top" ? "top" : fz.sticker_y - 90, mark: "underline" },
        review: ["note (optional, ≤3 words)"],
        trigger: `${W[i].raw} (said ${top[1]}×)`,
      });
    }
  }
}

// CTA → end card: "send me a DM / DM me / follow / subscribe / link in bio", or the sign-off in the last quarter
{
  let at = -1, cta = "FOLLOW FOR MORE";
  for (let i = 0; i < W.length; i++) {
    const t3 = textOf(i, i + 3).toLowerCase();
    if (/^(send me a dm|dm me|send me a message)/.test(t3)) { at = i; cta = "DM ME"; break; }
    if (/^(follow me|follow for|subscribe|link in (my )?bio)/.test(t3)) { at = i; cta = /link/.test(t3) ? "LINK IN BIO" : "FOLLOW FOR MORE"; break; }
  }
  let name = "", sign = -1;
  for (let i = Math.floor(W.length * 0.5); i < W.length - 2; i++) {
    if (W[i].w === "name" && W[i + 1]?.w === "is") {
      const parts = [];
      for (let j = i + 2; j < i + 5 && j < W.length && /^\p{Lu}/u.test(W[j].raw); j++) { parts.push(clean(W[j].raw)); if (/[,.!?]$/.test(W[j].raw)) break; }
      name = parts.join(" ") || name;
      if (W[i].s > DURATION * 0.75) sign = i - 1; // keep scanning: the real sign-off is the LAST "my name is"
    }
  }
  if (at === -1) at = sign;
  if (at >= 0) {
    const start = Math.max(0, W[at].s - 0.2);
    add({
      piece: "end-card", priority: 5, start, at,
      frames: meta["end-card"].durations.medium, beats: [9, 30],
      props: { name: name || "Your Name", role: "", cta, sub: "", avatar: "", actions: ["FOLLOW", "SAVE", "SHARE"] },
      review: ["name", "role", "cta", "sub", "avatar (optional photo under public/)"],
      trigger: textOf(at, Math.min(at + 6, W.length - 1)),
    });
  }
}

// ---------------------------------------------------------------- batch 2 detectors (real estate & concepts)

const lowText = (a, b) => textOf(Math.max(0, a), Math.min(W.length - 1, b)).toLowerCase();
// most specific area wins; "University of Lagos" is a landmark, not the area
const GENERIC = new Set(["Lagos", "Abuja", "Ibadan", "Port Harcourt"]);
const areaAt = (i, span = 40) => {
  const txt = normAreas(lowText(i - span, i + span));
  return AREAS.find((a) => !GENERIC.has(a) && txt.includes(a.toLowerCase())) ?? AREAS.find((a) => txt.includes(a.toLowerCase()));
};

// area stats: an area name with 2+ money figures within 15 s -> market-stats
{
  const used = new Set();
  for (let n = 0; n < nums.length; n++) {
    if (used.has(n) || nums[n].kind !== "money") continue;
    const grp = [n];
    for (let k = n + 1; k < nums.length && nums[k].t - nums[n].t <= 15 && grp.length < 3; k++)
      if (nums[k].kind === "money" && !grp.some((g) => nums[g].value === nums[k].value)) grp.push(k);
    const area = areaAt(nums[n].a, 60);
    if (grp.length < 2 || !area) continue;
    grp.forEach((g) => used.add(g));
    const stats = grp.map((g) => {
      const x = nums[g];
      const name = labelBefore(x.a, 3) || W.slice(x.b + 1, x.b + 5).filter((q) => !STOP.has(q.w) && /\p{L}/u.test(q.w)).slice(0, 3).map((q) => clean(q.raw)).join(" ");
      return { label: name ? name.charAt(0).toUpperCase() + name.slice(1) : "Figure", value: `${x.prefix}${x.value.toLocaleString("en-US")}${x.suffix}`.toUpperCase() };
    });
    const first = nums[grp[0]], last = nums[grp[grp.length - 1]];
    const start = Math.max(0, first.t - 0.6);
    add({
      piece: "market-stats", priority: 5, start, at: first.a,
      frames: framesFor("market-stats", start, last.t + 2.2),
      beats: beatFrames(start, grp.map((g) => nums[g].a)),
      props: { location: area, subtitle: "", image: "", tag: "", stats },
      review: ["image (pick from public/broll)", "stats[].label", "subtitle", "tag (optional)"],
      trigger: textOf(first.a, last.b),
    });
  }
}

// proximity: a place + "walk to / close to / minutes from / access to" a landmark -> map-callout
{
  // [match key in the lower-cased text, display name, first word to find in the transcript]
  const LANDMARKS = [
    ["university of lagos", "UNILAG", "university"], ["unilag", "UNILAG", "unilag"], ["unilak", "UNILAG", "unilak"],
    ["yabatech", "Yabatech", "yabatech"], ["jabatek", "Yabatech", "jabatek"], ["yabatek", "Yabatech", "yabatek"], ["jabatech", "Yabatech", "jabatech"],
    ["lasu", "LASU", "lasu"], ["the island", "The Island", "island"], ["airport", "Airport", "airport"],
    ["third mainland", "3rd Mainland Bridge", "third"], ["expressway", "Expressway", "expressway"], ["lekki-epe", "Lekki-Epe Exp.", "lekki-epe"],
    ["ikeja", "Ikeja", "ikeja"], ["mall", "Mall", "mall"], ["market", "Market", "market"], ["beach", "Beach", "beach"],
    ["university", "University", "university"], ["hospital", "Hospital", "hospital"],
  ];
  const NEAR = /(walk|walking distance|close to|near|minutes? (from|to|away)|access|link|connect|get to|easily|trek)/;
  const MAXF = Math.round(9 * FPS) - 45; // a landmark must land early enough to be read before the 9 s cap
  const hits = [];
  for (let i = 0; i < W.length; i++) {
    if (!NEAR.test(lowText(i, i + 3))) continue;
    for (let j = i; j <= Math.min(i + 12, W.length - 1); j++) {
      const txt = lowText(j, j + 3);
      const L = LANDMARKS.find(([k]) => txt.startsWith(k));
      if (!L) continue;
      if (!hits.some((h) => h.j === j)) {
        const near = lowText(j - 6, j + 8);
        const mins = near.match(/(\d+|five|ten|fifteen|twenty|thirty)\s*min/);
        hits.push({ i, j, name: L[1], time: mins ? `${SMALL[mins[1]] ?? mins[1]} MIN` : /walk|trek/.test(near) ? "WALK" : "" });
      }
      break;
    }
  }
  hits.sort((x, y) => x.j - y.j);
  // the area the whole talk is about, for maps where no area is named nearby
  const all = normAreas(W.map((q) => q.w).join(" "));
  const talkArea = AREAS.filter((a) => !GENERIC.has(a))
    .map((a) => [a, all.split(a.toLowerCase()).length - 1])
    .filter(([, c]) => c > 0)
    .sort((x, y) => y[1] - x[1])[0]?.[0];
  let lastMapEnd = -99;
  // one map per neighbourhood mention: landmarks within ~8 s of the first join it (max 3, distinct)
  for (let h = 0; h < hits.length; ) {
    const i = hits[h].i;
    const start = Math.max(0, W[i].s - 0.4);
    const lm = [];
    let k = h;
    for (; k < hits.length && W[hits[k].j].s - start <= MAXF / FPS; k++)
      if (!lm.some((x) => x.name === hits[k].name) && lm.length < 3) lm.push(hits[k]);
    h = Math.max(k, h + 1);
    if (lm.length < 2 && start - lastMapEnd < 15) continue; // a lone landmark right after a map adds nothing
    const place = areaAt(i, 80) ?? talkArea ?? "Here";
    const lastJ = lm[lm.length - 1].j;
    lastMapEnd = W[lastJ].e + 2;
    add({
      piece: "map-callout", priority: 4, start, at: i,
      frames: framesFor("map-callout", start, W[lastJ].e + 2),
      beats: [8, ...lm.map((l) => Math.max(10, Math.round((W[l.j].s - start) * FPS) - 10))],
      props: { place, area: place === "Here" || GENERIC.has(place) ? "" : "Lagos", landmarks: lm.map(({ name, time }) => ({ name, time })) },
      review: ["place / area", "landmarks[].time (check the real travel times)"],
      trigger: textOf(i, Math.min(lastJ, W.length - 1)),
    });
  }
}

// concept: ripple effect / snowball / flywheel / cycle / loop -> flywheel (a concept ring when no stages are drafted)
{
  const CONCEPT = [/^ripple effect/, /^snowball/, /^flywheel/, /^compound(ing)? effect/, /^(vicious|virtuous) (cycle|circle)/, /^feedback loop/];
  const seen = new Set();
  for (let i = 0; i < W.length; i++) {
    const t2 = lowText(i, i + 2);
    const hit = CONCEPT.find((re) => re.test(t2));
    if (!hit) continue;
    const phrase = t2.match(hit)[0].replace(/[^a-z ]/g, "").trim();
    if (seen.has(phrase)) continue;
    seen.add(phrase);
    const start = Math.max(0, W[i].s - 0.3);
    add({
      piece: "flywheel", priority: 2, start, at: i,
      frames: meta.flywheel.durations.short, beats: [12],
      props: { title: "", center: phrase.toUpperCase(), steps: [] },
      review: ["steps (3–5 short stages, or leave empty for a concept ring)", "title"],
      trigger: textOf(i, Math.min(i + 3, W.length - 1)),
    });
  }
}

// ---------------------------------------------------------------- batch 3 detectors (social proof, mockups, tech)

const caps = (i, dir, max = 3) => {
  // consecutive Capitalised words (not pronouns / sentence starters) from i in direction dir
  const out = [];
  for (let k = i; k >= 0 && k < W.length && out.length < max; k += dir) {
    if (!/^\p{Lu}/u.test(W[k].raw) || PRONOUN.test(W[k].w)) break;
    dir > 0 ? out.push(clean(W[k].raw)) : out.unshift(clean(W[k].raw));
    if (dir > 0 && /[,.!?]$/.test(W[k].raw)) break;
  }
  return out;
};

// testimonial: "a client / one of my tenants … said / told me …"
for (let i = 1; i < W.length - 2; i++) {
  const said = /^(said|says)$/.test(W[i].w) || (W[i].w === "told" && W[i + 1]?.w === "me");
  if (!said) continue;
  const back = lowText(i - 6, i - 1);
  const role = back.match(/\b(client|customer|tenant|buyer|investor|landlord|guest)s?\b/);
  if (!role) continue;
  let q0 = W[i].w === "told" ? i + 2 : i + 1;
  while (q0 < W.length && /^(that|,)$/.test(W[q0].w)) q0++;
  const q1 = Math.min(sentenceEnd(q0, 18), q0 + 16);
  if (q1 - q0 < 3) continue;
  const quote = clean(textOf(q0, q1));
  const start = Math.max(0, W[q0].s - 0.3);
  add({
    piece: "testimonial", priority: 4, start, at: q0,
    frames: framesFor("testimonial", start, W[q1].e + 1.6),
    beats: [6, Math.round((W[q1].e - start) * FPS)],
    props: { quote: quote.charAt(0).toUpperCase() + quote.slice(1) + ".", name: `A ${role[1]}`, role: "", rating: 5, source: "", avatar: "" },
    review: ["quote (keep it what they said)", "name (with their permission)", "rating (only if they actually rated)", "source"],
    trigger: textOf(Math.max(0, i - 5), q1),
  });
}

// clients: "worked with / partnered with / featured on / as seen on / trusted by" + names
for (let i = 0; i < W.length - 2; i++) {
  const t2 = lowText(i, i + 2);
  if (!/^(worked with|partnered with|featured on|featured in|as seen on|trusted by)\b/.test(t2)) continue;
  const names = [];
  let k = i + (/^as seen/.test(t2) ? 3 : 2);
  while (k < W.length && k < i + 22 && names.length < 6) {
    const c = caps(k, 1);
    if (c.length) { names.push(c.join(" ")); k += c.length; continue; }
    if (!/^(and|,|&|the|also)$/.test(W[k].w) && names.length) break;
    k++;
  }
  if (names.length < 2) continue;
  const start = Math.max(0, W[i].s - 0.2);
  const fz = faceAt(W[i].s);
  add({
    piece: "clients-strip", priority: 3, start, at: i, overlay: true,
    frames: meta["clients-strip"].durations.medium, beats: [0],
    props: { title: /seen|featured/.test(t2) ? "AS SEEN ON" : "WORKED WITH", names, position: !fz || fz.overlay_position === "top" ? "top" : fz.sticker_y - 80 },
    review: ["names (spell them exactly; text only, no logos)"],
    trigger: textOf(i, k - 1),
  });
}

// app: "download / open / use / on the app" -> phone mockup
for (let i = 1; i < W.length; i++) {
  if (!/^(app|apps|application)$/.test(W[i].w)) continue;
  if (!/(download|open|use|using|on|our|my|the|in)\s*(the|our|my)?\s*$/.test(lowText(i - 3, i - 1)) && !caps(i - 1, -1).length) continue;
  const brand = caps(i - 1, -1).join(" ") || caps(Math.max(0, i - 4), 1).join(" ");
  const c0 = i + 1, c1 = Math.min(sentenceEnd(i + 1, 8), i + 7);
  const start = Math.max(0, W[i].s - 0.6);
  add({
    piece: "phone-mockup", priority: 3, start, at: i,
    frames: framesFor("phone-mockup", start, W[i].e + 3.5),
    beats: [18, Math.round(((W[c1]?.e ?? W[i].e + 2) - start) * FPS)],
    props: { screen: "", title: brand ? `${brand.toUpperCase()} APP` : "THE APP", caption: c1 > c0 ? clean(textOf(c0, c1)) : "", tap: { x: 0.5, y: 0.72 } },
    review: ["screen (a real screenshot under public/)", "title", "caption"],
    trigger: textOf(Math.max(0, i - 3), c1),
  });
  break; // one app mockup per video
}

// website: a spoken domain ("hamlet dot ng", "hamlet.ng") -> browser mockup (never invent a domain)
for (let i = 0; i < W.length - 2; i++) {
  let url = "";
  const m = W[i].w.match(/^([a-z0-9-]+\.(com|ng|io|co|org|net|app))$/);
  if (m) url = m[1];
  else if (W[i + 1]?.w === "dot" && /^(com|ng|io|co|org|net|app)$/.test(W[i + 2]?.w ?? "")) url = `${W[i].w}.${W[i + 2].w}`;
  if (!url) continue;
  const start = Math.max(0, W[i].s - 0.5);
  add({
    piece: "browser-mockup", priority: 3, start, at: i,
    frames: framesFor("browser-mockup", start, W[i].e + 3.5),
    beats: [Math.round((W[i].s - start) * FPS)],
    props: { url, screen: "", title: "" },
    review: ["screen (a real screenshot of the page under public/)", "url"],
    trigger: textOf(Math.max(0, i - 3), Math.min(i + 3, W.length - 1)),
  });
  break;
}

// code: "script / code / query / function / terminal / command" near a coding tool -> code block (lines to fill in)
{
  const CODE_TOOLS = /^(python|sql|pandas|javascript|js|excel|vba|r|bash|powershell|numpy|jupyter)$/;
  for (let i = 0; i < W.length; i++) {
    if (!/^(script|scripts|code|query|queries|function|terminal|command|notebook)$/.test(W[i].w)) continue;
    const win = W.slice(Math.max(0, i - 8), i + 8);
    const tool = win.find((q) => CODE_TOOLS.test(q.w));
    if (!tool) continue;
    const ext = { python: "py", pandas: "py", numpy: "py", jupyter: "ipynb", sql: "sql", javascript: "js", js: "js", bash: "sh", powershell: "ps1", r: "R", excel: "xlsx", vba: "bas" }[tool.w] ?? "txt";
    const c1 = Math.min(sentenceEnd(i, 12), i + 10);
    const start = Math.max(0, W[i].s - 0.4);
    add({
      piece: "code-block", priority: 4, start, at: i, // beats the plain tool card when they talk about the code itself
      frames: framesFor("code-block", start, W[c1].e + 2.5),
      beats: [10, 28, 46],
      props: { file: `script.${ext}`, lines: [`# ${clean(textOf(Math.max(0, i - 4), c1)).slice(0, 48)}`, "# paste 3–6 lines of the real code here", "# (the detector never invents code)"], output: "" },
      review: ["lines (paste the real code, 3–6 lines)", "file", "output (the real result)"],
      trigger: textOf(Math.max(0, i - 4), c1),
    });
    break;
  }
}

// process: "… , then …, then …" chains -> pipeline (steps drafted from the words after each marker)
{
  const marks = [];
  for (let i = 0; i < W.length; i++) if (/^(then|next|after that|afterwards)$/.test(W[i].w)) marks.push(i);
  for (let a = 0; a + 1 < marks.length; ) {
    const grp = [marks[a]];
    let k = a + 1;
    while (k < marks.length && W[marks[k]].s - W[grp[grp.length - 1]].s <= 8 && grp.length < 4) grp.push(marks[k++]);
    a = Math.max(k, a + 1);
    if (grp.length < 2) continue;
    // the first step is the clause just before the first "then"
    let s0 = grp[0] - 1;
    while (s0 > 0 && grp[0] - s0 < 6 && !W[s0 - 1].end && !/[,;:]$/.test(W[s0 - 1].raw)) s0--;
    const stepAt = [s0, ...grp.map((g) => g + 1)];
    const steps = stepAt.map((j) => {
      const span = [];
      for (let q = j; q < Math.min(W.length, j + 6); q++) { span.push(W[q]); if (W[q].end || /[,;:]$/.test(W[q].raw)) break; } // stay inside the clause
      const ws = span.filter((q) => !/^(you|we|i|they|then|the|a|an|just|will|can|go|and)$/.test(q.w)).slice(0, 2).map((q) => clean(q.raw)).filter(Boolean);
      const label = ws.join(" ");
      return { label: label.charAt(0).toUpperCase() + label.slice(1), sub: "" };
    }).filter((s) => s.label);
    if (steps.length < 3) continue;
    const start = Math.max(0, W[s0].s - 0.3);
    add({
      piece: "pipeline", priority: 3, start, at: s0,
      frames: framesFor("pipeline", start, W[grp[grp.length - 1]].e + 2.5),
      beats: beatFrames(start, stepAt.slice(0, steps.length)),
      props: { title: "", steps },
      review: ["steps[].label (1–2 words each)", "steps[].sub (optional)", "title"],
      trigger: textOf(s0, Math.min(grp[grp.length - 1] + 3, W.length - 1)),
    });
  }
}

// matrix: two "high/low X" pairs with different X close together -> 2x2 ("high risk … low return")
{
  const AX = /^(risk|return|returns|reward|cost|costs|demand|supply|price|prices|effort|impact|value|income|growth|liquidity)$/;
  const hits = [];
  for (let i = 0; i < W.length - 1; i++)
    if (/^(high|low|higher|lower)$/.test(W[i].w) && AX.test(W[i + 1].w)) hits.push({ i, x: W[i + 1].w.replace(/s$/, "") });
  for (let h = 0; h + 1 < hits.length; h++) {
    const a = hits[h], b2 = hits.slice(h + 1).find((q) => q.x !== a.x && W[q.i].s - W[a.i].s <= 12);
    if (!b2) continue;
    const X = a.x.toUpperCase(), Y = b2.x.toUpperCase();
    const start = Math.max(0, W[a.i].s - 0.4);
    add({
      piece: "matrix-2x2", priority: 4, start, at: a.i,
      frames: framesFor("matrix-2x2", start, W[b2.i].e + 2.5),
      beats: [14, Math.round((W[b2.i].s - start) * FPS)],
      props: {
        title: `${X} VS ${Y}`,
        xAxis: [`LOW ${X}`, `HIGH ${X}`], yAxis: [`LOW ${Y}`, `HIGH ${Y}`],
        quadrants: [`Low ${a.x}, high ${b2.x}`, `High ${a.x}, high ${b2.x}`, `Low ${a.x}, low ${b2.x}`, `High ${a.x}, low ${b2.x}`],
        highlight: /^(high|higher)$/.test(W[b2.i].w) ? (/^(high|higher)$/.test(W[a.i].w) ? 1 : 0) : (/^(high|higher)$/.test(W[a.i].w) ? 3 : 2),
      },
      review: ["quadrants (name a real example in each)", "highlight"],
      trigger: textOf(a.i, b2.i + 1),
    });
    break;
  }
}

// ---------------------------------------------------------------- batch 4 detectors (engagement & explainers)

const overlayPos = (t) => {
  const fz = faceAt(t);
  return !fz || fz.overlay_position === "top" ? "top" : fz.sticker_y - 80;
};
const clause = (a, max = 10) => (a < W.length ? clean(textOf(a, Math.min(sentenceEnd(a, max), a + max - 1))) : "");

// search: "google / googled / search for / look up / looked up …" -> search bar typing what he searched
for (let i = 0; i < W.length - 2; i++) {
  const one = /^(google|googled|googling)$/.test(W[i].w);
  const two = /^(search|searched|searching) for$|^(look|looked|looking) up$/.test(lowText(i, i + 1));
  if (!one && !two) continue;
  const q0 = i + (one ? 1 : 2);
  const query = clause(q0, 8).replace(/^(it|that|this)\b\s*/i, "");
  if (query.split(/\s+/).length < 2) continue;
  const start = Math.max(0, W[i].s - 0.3);
  add({
    piece: "search-bar", priority: 3, start, at: i, overlay: true,
    frames: framesFor("search-bar", start, W[Math.min(W.length - 1, q0 + 6)].e + 1.2), beats: [0],
    props: { query: query.charAt(0).toLowerCase() + query.slice(1), suggestions: [], position: overlayPos(W[i].s) },
    review: ["query (what he actually typed)", "suggestions (optional, real ones only)"],
    trigger: textOf(i, Math.min(W.length - 1, q0 + 6)),
  });
  break; // one search bar per video
}

// message: "I got / received a message / an email / a notification / an alert / a DM" -> notification banner
for (let i = 2; i < W.length; i++) {
  if (!/^(message|messages|email|mail|notification|alert|dm|text|whatsapp)$/.test(W[i].w)) continue;
  if (!/\b(got|get|received|receive|sent me|send me)\s+(a|an|this|the)?\s*$/.test(lowText(i - 3, i - 1))) continue;
  const app = W[i].w === "email" || W[i].w === "mail" ? "Mail" : "Messages";
  const start = Math.max(0, W[i].s - 0.4);
  add({
    piece: "notification", priority: 3, start, at: i, overlay: true,
    frames: meta.notification.durations.medium, beats: [0],
    props: { app, title: "", body: clause(i + 1, 9), time: "now", glyph: app[0], position: overlayPos(W[i].s) },
    review: ["app (the real app, no brand logos)", "title (who it was from / what it said)", "body (the real message)"],
    trigger: textOf(Math.max(0, i - 3), Math.min(W.length - 1, i + 8)),
  });
}

// chat: "he texted me / messaged me / DM'd me / sent me a message / asked me" -> chat thread drafted from what follows
for (let i = 0; i < W.length - 3; i++) {
  const t2 = lowText(i, i + 3);
  const m = t2.match(/^(texted|messaged|dmed|dm'd|whatsapped) me|^sent me a (message|text|dm)|^asked me/);
  if (!m) continue;
  if (!/\b(client|customer|tenant|buyer|investor|landlord|guest|friend|someone|somebody|he|she|they|lady|guy|man|woman)\b/.test(lowText(i - 5, i - 1))) continue;
  const q0 = i + m[0].split(/\s+/).length;
  const said = clause(q0, 14);
  if (said.split(/\s+/).length < 3) continue;
  const start = Math.max(0, W[i].s - 0.3);
  add({
    piece: "chat-thread", priority: 3, start, at: i,
    frames: framesFor("chat-thread", start, W[Math.min(W.length - 1, q0 + 12)].e + 2),
    beats: [14],
    props: { title: "", messages: [{ from: "them", text: said.charAt(0).toUpperCase() + said.slice(1) }] },
    review: ["messages (their real words, and his reply if he gives it)", "title (e.g. A CLIENT, LAST WEEK)"],
    trigger: textOf(Math.max(0, i - 4), Math.min(W.length - 1, q0 + 12)),
  });
}

// myth: "(most) people think / believe / say … but / actually / the truth is …", or "myth" -> myth vs fact
for (let i = 1; i < W.length - 4; i++) {
  const lead = /^(think|thinks|believe|believes|assume|assumes)$/.test(W[i].w) && /\b(people|everyone|everybody|most|many|they)\s*$/.test(lowText(i - 2, i - 1));
  const word = /^(myth|misconception)$/.test(W[i].w);
  if (!lead && !word) continue;
  const m0 = i + 1 + (W[i + 1]?.w === "that" ? 1 : 0) + (word && /^(is|that)$/.test(W[i + 1]?.w ?? "") ? 1 : 0);
  const myth = clause(m0, 12);
  let f = -1;
  for (let k = m0 + 2; k < Math.min(W.length - 2, m0 + 40) && W[k].s - W[i].s < 12; k++) {
    const t3 = lowText(k, k + 2);
    if (/^(but|actually|truth is|the truth|in reality|reality is|fact is|the fact)/.test(t3) && k > m0) { f = k; break; }
  }
  if (f < 0 || myth.split(/\s+/).length < 3) continue;
  const skip = /^(the truth is|the fact is|in reality|reality is|truth is|fact is)/.test(lowText(f, f + 3)) ? lowText(f, f + 3).match(/^(the truth is|the fact is|in reality|reality is|truth is|fact is)/)[0].split(" ").length : 1;
  const fact = clause(f + skip, 12).replace(/^(actually|,)\s*/i, "");
  const fEnd = Math.min(sentenceEnd(f + skip, 12), f + skip + 11);
  if (fact.split(/\s+/).length < 3) continue;
  const start = Math.max(0, W[m0].s - 0.4);
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  add({
    piece: "myth-fact", priority: 4, start, at: m0,
    frames: framesFor("myth-fact", start, W[fEnd].e + 1.2),
    beats: beatFrames(start, [m0, f]),
    props: { myth: cap(myth), fact: cap(fact), mythLabel: "MYTH", factLabel: "FACT" },
    review: ["myth (short, his words)", "fact (short, true, his words)"],
    trigger: textOf(Math.max(0, i - 2), fEnd),
  });
}

// checklist: "make sure you have / ask for / check for …" followed by 2+ items -> floating checklist
for (let i = 0; i < W.length - 4; i++) {
  const m = lowText(i, i + 3).match(/^(make sure you have|make sure you get|ask for|ask them for|check for|you need)\b/);
  if (!m) continue;
  const i0 = i + m[1].split(" ").length;
  let end = i0;
  while (end < Math.min(W.length - 1, i0 + 24) && !W[end].end) end++; // the whole sentence: items are comma-separated
  const items = textOf(i0, end).split(/,|\band\b|\bplus\b/i).map((s) => clean(s).replace(/^(the|a|an|your)\s+/i, "")).filter((s) => s && s.split(/\s+/).length <= 5);
  if (items.length < 2) continue;
  const start = Math.max(0, W[i].s - 0.3);
  // land each tick on the first word of its item
  const at = [];
  let k = i0;
  for (const it of items.slice(0, 5)) {
    const w0 = it.split(/\s+/)[0].toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
    while (k <= end && W[k].w.replace(/[^\p{L}\p{N}]/gu, "") !== w0) k++;
    at.push(Math.min(k, end));
  }
  add({
    piece: "checklist", priority: 3, start, at: i, overlay: true,
    frames: framesFor("checklist", start, W[end].e + 1.2), beats: beatFrames(start, at),
    props: { title: m[1].startsWith("ask") ? "ASK FOR" : "CHECK", items: items.slice(0, 5).map((text) => ({ text: text.charAt(0).toUpperCase() + text.slice(1) })), position: overlayPos(W[i].s) },
    review: ["items (short names, mark any to avoid with ok: false)", "title"],
    trigger: textOf(i, end),
  });
  i = end;
}

// chapter: 3+ numbered points ("tip one / number two / step three / mistake four") -> a chapter bar at each
{
  const NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, "1": 1, "2": 2, "3": 3, "4": 4, "5": 5, "6": 6, "7": 7, first: 1, second: 2, third: 3, fourth: 4, fifth: 5 };
  const marks = [];
  for (let i = 0; i < W.length - 1; i++) {
    const m = /^(tip|number|step|reason|rule|mistake|lesson|sign)$/.test(W[i].w) ? NUM[W[i + 1].w] : undefined;
    if (m && (!marks.length || m === marks[marks.length - 1].n + 1)) marks.push({ i, n: m, kind: W[i].w });
  }
  if (marks.length >= 3 && marks[0].n === 1) {
    for (const mk of marks) {
      const start = Math.max(0, W[mk.i].s - 0.2);
      add({
        piece: "chapter-bar", priority: 2, start, at: mk.i, overlay: true,
        frames: meta["chapter-bar"].durations.medium, beats: [0],
        props: { index: mk.n, total: marks.length, label: clause(mk.i + 2, 5), kicker: mk.kind === "number" ? "" : mk.kind.toUpperCase() },
        review: ["label (2–4 words naming the point)"],
        trigger: textOf(mk.i, Math.min(W.length - 1, mk.i + 6)),
      });
    }
  }
}

// layout: "floor plan / layout" near bedrooms or square metres -> floor plan (rooms must be drawn from the real plan)
for (let i = 0; i < W.length - 1; i++) {
  if (!(lowText(i, i + 1) === "floor plan" || W[i].w === "layout")) continue;
  const near = lowText(i - 12, i + 14);
  if (!/\b(bed|bedroom|bedrooms|sqm|square met(er|re)s?|rooms?|kitchen|living)\b/.test(near)) continue;
  const beds = near.match(/\b(\d|one|two|three|four|five)[- ]bed(room)?s?\b/);
  const sqm = near.match(/\b(\d{2,4})\s*(sqm|square met)/);
  const start = Math.max(0, W[i].s - 0.4);
  add({
    piece: "floor-plan", priority: 3, start, at: i,
    frames: meta["floor-plan"].durations.medium,
    beats: undefined,
    props: { title: "THE LAYOUT", area: [beds ? `${beds[1].toUpperCase()} BED` : "", sqm ? `${sqm[1]} SQM` : ""].filter(Boolean).join(" · "), cols: 10, rows: 9, rooms: [] },
    review: ["rooms (draw them from the real floor plan or photo; never invent a layout)", "area"],
    trigger: textOf(Math.max(0, i - 6), Math.min(W.length - 1, i + 8)),
  });
  break;
}

// hook: the first real sentence (≥3 words, starting in the first 3 s), broken into ≤3 lines
let h0 = 0;
while (h0 < W.length && W[h0].s < 3 && (W[h0].end ? 1 : sentenceEnd(h0, 10) - h0 + 1) < 3) h0 = sentenceEnd(h0, 10) + 1;
if (h0 < W.length && W[h0].s < 3) {
  const end = Math.min(sentenceEnd(h0, 10), h0 + 8);
  const words = W.slice(h0, end + 1).map((q) => clean(q.raw)).filter(Boolean);
  const lines = [];
  let cur = "";
  for (const w of words) {
    if ((cur + " " + w).trim().length > 13 && cur) { lines.push(cur); cur = w; } else cur = (cur + " " + w).trim();
  }
  if (cur) lines.push(cur);
  const accent = lines.findIndex((l) => /[₦$\d]/.test(l));
  add({
    piece: "hook-title", priority: 6, start: Math.max(0, W[h0].s - 0.2), at: h0,
    frames: framesFor("hook-title", Math.max(0, W[h0].s - 0.2), Math.min(W[end].e + 0.4, W[h0].s + 4)),
    beats: undefined,
    props: { kicker: "", lines: lines.slice(0, 3), accentLine: accent === -1 ? 0 : accent },
    review: ["kicker (optional)", "lines"],
    trigger: textOf(h0, end),
  });
}

// ---------------------------------------------------------------- schedule

const full = [];
const overlays = [];
const accepted = [];
let fullSecs = 0;
const lastOf = {};
const overlaps = (list, s, e, pad) => list.some((c) => s < c.end + pad && e > c.start - pad);

cands.sort((x, y) => y.priority - x.priority || x.start - y.start);
for (const c of cands) {
  c.end = c.start + c.frames / FPS;
  if (c.overlay) {
    if (overlaps(overlays, c.start, c.end, 0.5) || overlaps(full, c.start, c.end, 0.2)) continue;
    overlays.push(c);
  } else {
    if (overlaps(full, c.start, c.end, 1.2) || overlaps(overlays, c.start, c.end, 0)) continue;
    if (fullSecs + (c.end - c.start) > Math.max(4, DURATION * MAX_FULL)) continue;
    if (lastOf[c.piece] !== undefined && Math.abs(c.start - lastOf[c.piece]) < 7 && c.priority < 5) continue; // variety
    full.push(c);
    fullSecs += c.end - c.start;
    lastOf[c.piece] = c.start;
  }
  accepted.push(c);
}
// block-change transitions: --transitions mix (default) rotates sweep / zoom burst / shape reveal so cuts don't all look
// alike; --transitions sweep keeps the light sweep everywhere
const TMODE = flag("transitions", "mix");
const STYLE = flag("style", "energetic");
const TSEQ = TMODE === "none" || (STYLE === "editorial" && flag("transitions", null) === null) ? [] // editorial: hard cuts
  : TMODE === "sweep" ? ["light-sweep"] : ["light-sweep", "zoom-burst", "light-sweep", "shape-reveal"];
if (TSEQ.length) CUTS.forEach((t, k) => {
  const piece = TSEQ[k % TSEQ.length];
  const frames = meta[piece].durations.medium;
  const props = piece === "light-sweep" ? { direction: Math.floor(k / 2) % 2 ? "left" : "right" } : piece === "shape-reveal" ? { shape: Math.floor(k / TSEQ.length) % 2 ? "diamond" : "circle" } : {};
  accepted.push({ piece, priority: 2, start: Math.max(0, t - frames / 2 / FPS), frames, at: null, props, review: [], trigger: `cut @ ${t}s`, overlay: true });
});
// Hand-authored cues (--add file.json): story beats the detectors can't know about. Each entry:
//   { piece, start (s), frames? | duration?, beatsAt?: [absolute seconds] | beats?: [frames], props, replaces?: start of an
//     auto cue of the same piece to drop, review?, trigger? }
// SFX come from the catalog exactly like auto-placed cues.
for (const m of ADD) {
  if (!meta[m.piece]) throw new Error(`--add: unknown piece "${m.piece}"`);
  if (m.replaces != null) for (let k = accepted.length - 1; k >= 0; k--) if (accepted[k].piece === m.piece && Math.abs(accepted[k].start - m.replaces) < 0.6) accepted.splice(k, 1);
  const frames = m.frames ?? meta[m.piece].durations[m.duration ?? "medium"];
  const beats = m.beats ?? (m.beatsAt ?? []).map((t) => Math.max(0, Math.round((t - m.start) * FPS)));
  accepted.push({ piece: m.piece, priority: 9, start: m.start, frames, beats, at: null, props: m.props ?? {}, review: m.review ?? [], trigger: m.trigger ?? "manual", overlay: meta[m.piece].layout !== "full" });
}
accepted.sort((x, y) => x.start - y.start);

const cues = accepted.map((c) => {
  const props = { ...c.props, ...(THEME ? { theme: THEME } : {}) };
  const sfx = meta[c.piece].cues({ ...meta[c.piece].defaultProps, ...props, beats: c.beats }, c.frames).map((q) => ({
    t: +(c.start + q.at / FPS).toFixed(3),
    sound: q.sound,
    gain: q.gain ?? 0,
  }));
  return {
    piece: c.piece,
    start: +c.start.toFixed(3),
    end: +(c.start + c.frames / FPS).toFixed(3),
    frames: c.frames,
    beats: c.beats,
    layout: meta[c.piece].layout,
    anchor: c.at != null ? anchorFor(c.at) : null,
    trigger: c.trigger,
    props,
    review: c.review,
    sfx,
  };
});

const result = {
  source: path.resolve(src),
  duration: DURATION,
  fullScreenShare: +(fullSecs / Math.max(1, DURATION)).toFixed(2),
  candidates: cands.length,
  cues,
};
writeFileSync(OUT, JSON.stringify(result, null, 2), "utf8");

if (flag("debug", null) !== null || args.includes("--debug")) {
  for (const c of cands.filter((x) => !accepted.includes(x)))
    console.log(`  (dropped) ${c.start.toFixed(2).padStart(7)} ${c.piece.padEnd(13)} p${c.priority} "${c.trigger}"`);
}
console.log(`${cues.length} cues from ${cands.length} candidates · full-screen ${(result.fullScreenShare * 100).toFixed(0)}% of ${DURATION.toFixed(1)}s → ${OUT}`);
for (const c of cues) console.log(`  ${c.start.toFixed(2).padStart(7)}–${c.end.toFixed(2).padEnd(7)} ${c.piece.padEnd(13)} "${c.trigger}"${c.review.length ? `  [review: ${c.review.join(", ")}]` : ""}`);

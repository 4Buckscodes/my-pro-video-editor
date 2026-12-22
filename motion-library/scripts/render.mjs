#!/usr/bin/env node
/**
 * Bundle once, render many.
 *
 *   node scripts/render.mjs stills   [ids...] [--out dir] [--at 0.2,0.5,0.8] [--safe] [--theme jafar-light]
 *   node scripts/render.mjs previews [ids...] [--out dir] [--scale 0.5] [--theme paper]   MP4 (H.264 + SFX) per piece
 *   node scripts/render.mjs alpha    <id> --props file.json --out file.mov  ProRes 4444 with alpha
 *   node scripts/render.mjs cues     <cues.json> --out dir [--resume]       render every cue from auto-place (alpha .mov);
 *                                                                           --resume skips cues whose .mov already exists
 *
 * ids default to every piece in the catalog. Props for stills/previews = the catalog defaults.
 */
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CATALOG } from "../src/catalog.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const STUDIO_CHROME =
  "C:/Users/PC/Documents/Video Studio/motion/node_modules/.remotion/chrome-headless-shell/158.0.8127.2-remotion-v3/win64/chrome-headless-shell-win64/chrome-headless-shell.exe";
const browserExecutable = process.env.BROWSER_EXECUTABLE || (existsSync(STUDIO_CHROME) ? STUDIO_CHROME : null);
// Remotion's file server defaults to port 3000, which a local dev server (e.g. Next.js on [::]:3000) can already hold:
// ask the OS for a free port once and use it for every call (REMOTION_PORT overrides).
const port = Number(process.env.REMOTION_PORT) || (await new Promise((res, rej) => {
  const srv = net.createServer().once("error", rej).listen(0, "127.0.0.1", () => { const p = srv.address().port; srv.close(() => res(p)); });
}));

const args = process.argv.slice(2);
const mode = args[0];
const flag = (name, def) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? def : args[i + 1] ?? true;
};
const positional = args.slice(1).filter((a, i, all) => !a.startsWith("--") && !(all[i - 1] ?? "").startsWith("--"));

const log = (...m) => console.log(`[${new Date().toLocaleTimeString()}]`, ...m);

async function main() {
  log("bundling…");
  const serveUrl = await bundle({ entryPoint: path.join(ROOT, "src/index.ts"), publicDir: path.join(ROOT, "public") });
  const comp = (id, inputProps) => selectComposition({ serveUrl, id, inputProps, browserExecutable, port });

  if (mode === "stills") {
    const out = path.resolve(flag("out", path.join(ROOT, "out/stills")));
    mkdirSync(out, { recursive: true });
    const at = String(flag("at", "0.25,0.6")).split(",").map(Number);
    const ids = positional.length ? positional : CATALOG.map((m) => m.id);
    for (const id of ids) {
      const meta = CATALOG.find((m) => m.id === id);
      const theme = flag("theme", null);
      const inputProps = { ...meta.defaultProps, showSafeZone: !!flag("safe", false), sfx: false, ...(theme ? { theme } : {}) };
      const c = await comp(id, inputProps);
      for (const f of at) {
        const frame = Math.min(c.durationInFrames - 1, Math.round(c.durationInFrames * f));
        const file = path.join(out, `${id}${theme ? `--${theme}` : ""}_${String(frame).padStart(3, "0")}.png`);
        await renderStill({ serveUrl, composition: c, inputProps, frame, output: file, browserExecutable, port, scale: Number(flag("scale", 0.5)) });
        log(file);
      }
    }
  } else if (mode === "previews") {
    const out = path.resolve(flag("out", path.join(ROOT, "gallery/media")));
    mkdirSync(out, { recursive: true });
    const ids = positional.length ? positional : CATALOG.map((m) => m.id);
    for (const id of ids) {
      const meta = CATALOG.find((m) => m.id === id);
      // overlays/transitions get the backdrop in previews so they are visible on their own
      const theme = flag("theme", null); // e.g. jafar-light / paper -> <id>--<theme>.mp4 for the gallery's theme switch
      const inputProps = { ...meta.defaultProps, background: "solid", ...(theme ? { theme } : {}) };
      const c = await comp(id, inputProps);
      const file = path.join(out, `${id}${theme ? `--${theme}` : ""}.mp4`);
      await renderMedia({
        serveUrl, composition: c, inputProps, codec: "h264", crf: 20, outputLocation: file,
        scale: Number(flag("scale", 0.5)), browserExecutable, port, concurrency: 2, imageFormat: "jpeg", jpegQuality: 90,
      });
      const poster = path.join(out, `${id}${theme ? `--${theme}` : ""}.jpg`);
      await renderStill({ serveUrl, composition: c, inputProps: { ...inputProps, sfx: false }, frame: Math.round(c.durationInFrames * 0.6), output: poster, imageFormat: "jpeg", jpegQuality: 85, browserExecutable, port, scale: 0.4 });
      log(file);
    }
  } else if (mode === "alpha") {
    const id = positional[0];
    const inputProps = { background: "transparent", sfx: false, ...JSON.parse(readFileSync(flag("props"), "utf8")) };
    const c = await comp(id, inputProps);
    await renderAlpha(serveUrl, c, inputProps, path.resolve(flag("out", `${id}.mov`)));
  } else if (mode === "cuestills") {
    // One PNG per cue using that cue's own props/beats/frames, to check clipping and wrapping before the long render.
    const plan = JSON.parse(readFileSync(positional[0], "utf8"));
    const out = path.resolve(flag("out", path.join(path.dirname(positional[0]), "cue-stills")));
    mkdirSync(out, { recursive: true });
    for (const [i, cue] of plan.cues.entries()) {
      if (cue.piece === "light-sweep") continue;
      const inputProps = { sfx: false, showSafeZone: !!flag("safe", false), ...cue.props, beats: cue.beats, frames: cue.frames };
      const c = await comp(cue.piece, inputProps);
      for (const at of String(flag("at", "0.85")).split(",")) {
        const frame = Math.min(c.durationInFrames - 1, Math.round(c.durationInFrames * Number(at)));
        const file = path.join(out, `${String(i).padStart(2, "0")}_${cue.piece}_${String(frame).padStart(3, "0")}.png`);
        await renderStill({ serveUrl, composition: c, inputProps, frame, output: file, browserExecutable, port, scale: Number(flag("scale", 0.5)) });
        log(file);
      }
    }
  } else if (mode === "cues") {
    const plan = JSON.parse(readFileSync(positional[0], "utf8"));
    const out = path.resolve(flag("out", path.join(path.dirname(positional[0]), "motion")));
    mkdirSync(out, { recursive: true });
    for (const [i, cue] of plan.cues.entries()) {
      // full-screen pieces keep their backdrop plate (they replace the shot); only overlays/transitions are keyed out
      const inputProps = { background: cue.layout === "full" ? "solid" : "transparent", sfx: false, ...cue.props, beats: cue.beats, frames: cue.frames };
      const file = path.join(out,`${String(i).padStart(2, "0")}_${cue.piece}.mov`);
      if (flag("resume", false) && existsSync(file) && statSync(file).size > 0) { cue.file = file; continue; }
      const c = await comp(cue.piece, inputProps);
      await renderAlpha(serveUrl, c, inputProps, file);
      cue.file = file;
    }
    writeFileSync(positional[0], JSON.stringify(plan, null, 2));
  } else {
    console.error("mode must be stills | previews | alpha | cues");
    process.exit(1);
  }
  log("done");
}

/** ProRes 4444 + alpha: overlay in ffmpeg with format=yuva420p. */
async function renderAlpha(serveUrl, composition, inputProps, outputLocation) {
  await renderMedia({
    serveUrl, composition, inputProps, outputLocation, browserExecutable, port,
    codec: "prores", proResProfile: "4444", pixelFormat: "yuva444p10le", imageFormat: "png", muted: true, concurrency: 2,
  });
  log(outputLocation);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

#!/usr/bin/env node
/**
 * Export the piece catalog as JSON (registry.json) so other tools (video-editor skill, gallery,
 * docs) can read piece ids, layouts, durations, triggers and default props without importing TS.
 *
 *   node scripts/export-registry.mjs [--out registry.json]
 */
import { writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CATALOG } from "../src/catalog.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const i = process.argv.indexOf("--out");
const out = path.resolve(ROOT, i === -1 ? "registry.json" : process.argv[i + 1]);

const registry = CATALOG.map((m) => ({
  id: m.id,
  title: m.title,
  category: m.category,
  layout: m.layout,
  description: m.description,
  durations: m.durations,
  defaultBackground: m.defaultBackground,
  triggers: m.triggers,
  defaultProps: m.defaultProps,
}));
writeFileSync(out, JSON.stringify({ fps: 30, count: registry.length, pieces: registry }, null, 2));
console.log(`${path.relative(ROOT, out)} — ${registry.length} pieces`);

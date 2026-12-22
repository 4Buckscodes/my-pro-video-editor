# Motion Library

Cinematic, themeable 9:16 motion graphics in Remotion 4.0.548 (the same version as `Video Studio\motion`).
Pieces are placed automatically from a transcript: spoken numbers, lists and tool names, comparisons,
intros, property listings and strong statements, and (batch 1) quotes, ages/years, before/after,
percentages, the talk's key term and the closing call to action, and (batch 2) trends over time, clusters of
mixed figures, area stats, nearby landmarks and concepts like a ripple effect, and (batch 3) testimonials, client
names, apps, spoken domains, code talk, "then … then" processes and high/low pairs, and (batch 4) searches,
messages, texted questions, myths, document checklists, numbered tips and floor plans.

## The 43 pieces

| id | category | layout | triggered by |
|---|---|---|---|
| `hook-title` | Kinetic text | full | the first real sentence |
| `big-statement` | Kinetic text | full | short clauses with never / biggest / mistake / secret / truth… |
| `big-words` | Kinetic text | overlay, alpha | editorial style: the strong-statement detector uses it with `--style editorial` (≤3 words, one per line, same height, appear on the beat) |
| `quote-card` | Kinetic text | full | a first+last name shortly before "said / says", or "according to X" |
| `stat-counter` | Data & charts | full | a spoken figure (₦45 million, 3x) |
| `percent-ring` | Data & charts | full | a spoken percentage ≤ 100 (replaces the stat counter for %) |
| `bar-chart` | Data & charts | full | 2–6 distinct figures of one kind within 8 s |
| `line-chart` | Data & charts | full | 3+ figures tied to years (a trend); title from "per square metre"-style phrases |
| `kpi-row` | Data & charts | full | 3–4 figures within 10 s that are not one comparable set (price, occupancy %, 3x) |
| `timeline` | Data & charts | full | 2+ rising ages or years within 12 s ("at 25, 30, 35", "in 2019 … 2024") |
| `steps-list` | Cutaways | full | "three things / steps / ways…" then first, second… |
| `comparison` | Cutaways | full | vs, versus, instead of, compared to, rather than |
| `before-after` | Cutaways | full | "from ₦X to ₦Y", "used to … now …" |
| `flywheel` | Cutaways | full | "ripple effect", "snowball", "flywheel", "compound effect", "vicious cycle" (concept ring if no stages) |
| `tool-card` | Overlays | overlay, alpha | the first mention of a known tool (ChatGPT, Python, Excel…) |
| `lower-third` | Overlays | overlay, alpha | "my name is…" / "I'm…" in the first 20 s |
| `pip-card` | Overlays | overlay, alpha | placed by hand (`--add`): themed picture-in-picture frame for the talking head. `placeholder: false` for real renders; geometry via `pipGeometry()` in `src/catalog.ts` |
| `callout` | Overlays | overlay, alpha | the most repeated content word (4+ times), first mention after 4 s |
| `listing-card` | Real estate | full | property words (bedroom, duplex, sqm…) near a price |
| `market-stats` | Real estate | full | an area name (Whisper spellings like "Abulayjeshah" included) with 2+ prices within 15 s |
| `map-callout` | Real estate | full | "walk / trek / close to / access / minutes from" + a landmark (UNILAG, Yabatech, the Island…) |
| `testimonial` | Social proof & CTA | full | "a client / one of my tenants told me / said …" (name, rating and source to confirm) |
| `clients-strip` | Social proof & CTA | overlay, alpha | "worked with / partnered with / featured on / as seen on" + 2+ names (text chips, never logos) |
| `phone-mockup` | Mockups | full | "download / open / on the … app" (add a real screenshot under public/) |
| `browser-mockup` | Mockups | full | a spoken domain: "hamlet dot ng", "hamlet.ng" (never invents one) |
| `code-block` | Tech | full | "script / code / query / terminal" near Python, SQL, pandas… (paste the real code; it never invents any) |
| `pipeline` | Tech | full | "you X, then Y, then Z" chains |
| `matrix-2x2` | Tech | full | two "high/low X" pairs ("high return … high risk") |
| `search-bar` | Overlays | overlay, alpha | "I googled / searched for / looked up …" (the query types itself; suggestions optional, real ones only) |
| `notification` | Social proof & CTA | overlay, alpha | "I got a message / an email / a notification / an alert" (a real message only, no brand logos) |
| `chat-thread` | Social proof & CTA | full | "a client texted / messaged / asked me …" (their real words; add the reply) |
| `myth-fact` | Cutaways | full | "most people think / believe … but / actually / the truth is …", or "myth" |
| `checklist` | Overlays | overlay, alpha | "make sure you have / ask for / check for X, Y and Z" (`ok: false` crosses an item out) |
| `chapter-bar` | Overlays | overlay, alpha | 3+ numbered points: "tip one … tip two … tip three" (one bar at each) |
| `annotate` | Overlays | overlay, alpha | hand-placed with `--add`: a drawn circle/box + arrow + label at x, y read off the frame |
| `floor-plan` | Real estate | full | "floor plan / layout" near bedrooms or sqm (rooms only from the real plan) |
| `end-card` | Social proof & CTA | full | "send me a DM / follow / link in bio", else the last "my name is" in the final quarter |
| `light-sweep` | Transitions | transition, alpha | `--cuts` times (block changes) |
| `zoom-burst` | Transitions | transition, alpha | `--cuts`, rotated in by `--transitions mix` (default) |
| `shape-reveal` | Transitions | transition, alpha | `--cuts`, rotated in by `--transitions mix` (circle, then diamond) |
| `backdrop` | Backgrounds | full | the plate under every full-screen piece |
| `grid-backdrop` | Backgrounds | full | showcase of `plate: "grid"` (any full piece can use it) |
| `texture-backdrop` | Backgrounds | full | showcase of `plate: "texture"` (any full piece can use it) |

Detected text from Whisper is drafted, not trusted: every story cue lists its `review` fields (quote wording,
names, captions, CTA). Polish them before rendering. Still to build: see "Roadmap" below.

## Roadmap

- ~~Batch 2~~ done 2026-12-10: line chart, KPI row, market stats, map callout, flywheel.
- ~~Batch 3~~ done 2026-12-10: zoom burst + shape reveal transitions (mixed in at cuts), grid/texture plates,
  testimonial, clients strip, phone + browser mockups, code block, pipeline, 2x2 matrix.
- ~~Batch 4~~ done 2026-12-22: search bar, notification, chat thread, myth vs fact, checklist, chapter bar,
  annotate, floor plan (researched from current short-form editing trends: kinetic UI moments, numbered retention
  markers, on-screen annotation).
- ~~PiP talking-head card~~ done: `pip-card` (frame only; the face video is placed in the `pipGeometry()` rect by the pipeline).

## Shared system (`src/system`)

- **Themes** (`theme.tsx`): `noir` (default), `jafar` (studio navy/gold/green, in Jafar's font system: Space Grotesk
  display, Manrope body, Playfair Display italic `serif` for the quote card), `electric` (tech/AI), and two **light** looks
  (`mode: "light"`): `jafar-light` (brand on warm off-white, navy ink, deep gold, green) and `paper` (editorial cream,
  near-black ink, deep red). In light mode the shared Glass card becomes a solid paper card with a soft short shadow, the
  backdrop becomes a warm paper plate (faint tint, fine grain, warm vignette) and glows drop out. Big words stay white
  (they sit over footage); the code block stays dark. Gallery: switch Dark / Jafar Light / Paper at the top.
  Previews per look: `node scripts/render.mjs previews --theme jafar-light` (writes `<id>--jafar-light.mp4`).
  Pass `theme="electric"` or an override object, e.g. `{ "base": "noir", "colors": { "accent": "#C9A7FF" } }`.
  Pieces never hard-code colours, so a client brand is one prop.
- **Motion** (`motion.ts`): smooth and weighty. Expo ease-outs, blur-in reveals, ~20-frame settles, ~14-frame exits.
- **Safe zones** (`safezone.tsx`): top 220, bottom 480 (captions plus platform UI), right 150 (action buttons).
  Render with `showSafeZone: true` to see them.
- **Durations**: every piece has `short`, `medium` and `long` presets (`duration` prop). `frames` sets an exact length.
- **Beats**: `beats` (frames from piece start) put each element on its spoken word. The auto-placer fills them in.
- **Sound**: `scripts/make_sfx.py` synthesizes 8 sounds into `public/sfx`. Each piece's cues live in `src/catalog.ts`,
  so the preview audio and the exported cue list always match. `sfx: false` mutes the render when the
  pipeline mixes cues itself.
- **Alpha**: `background: "transparent"` plus `scripts/render.mjs alpha|cues` gives ProRes 4444 (`yuva444p10le`).
  Overlay it in ffmpeg with `format=yuva420p`.

## Commands

```powershell
npx remotion studio                                   # browse and tweak every piece live
node scripts/render.mjs stills                        # PNG stills of every piece (out/stills)
node scripts/render.mjs previews                      # MP4 previews with sound → gallery/media
node scripts/build-gallery.mjs                        # gallery/index.html
node scripts/auto-place.mjs <transcript.json> --out cues.json [--cuts 12.4,31] [--theme jafar] [--faces faces.json] [--add manual.json]
node scripts/render.mjs cues cues.json --out <dir> [--resume]   # render every placed cue as alpha .mov (--resume skips done ones)
node scripts/render.mjs cuestills cues.json --out <dir> [--at 0.85] [--safe true]   # one PNG per cue with its real props
node scripts/render.mjs alpha stat-counter --props p.json --out stat.mov
```

Editorial style: `--style editorial` makes strong statements into `big-words` and turns transitions off (hard cuts);
`--transitions none` does only the latter. Adapted from Naomi Metzger's editing cookbook (rebuilt here, not copied).

Plates: any full-screen piece accepts `plate: "glow" | "grid" | "texture"` (add it to the cue's props).
Transitions: `--transitions mix` (default) rotates light sweep / zoom burst / light sweep / shape reveal at the `--cuts`;
`--transitions sweep` keeps the light sweep everywhere.

`--debug` also prints the candidates the scheduler dropped (overlap, the full-screen budget, or variety rules).

`auto-place` writes, for each cue: piece, start/end (seconds), frames, beats, a word anchor in the
video-editor plan format (`{ w, lo, hi }`), props, the absolute-time SFX cues, and a `review` list of
text it drafted from the transcript (list wording, comparison points, photo choice). Polish those
before rendering.

`--faces` takes the video-editor skill's `face_track.py` output (MediaPipe) on the same timeline:
tool cards then sit where the face isn't at that moment (an exact `position` y), and lower thirds are
skipped while the face is in the lower half (e.g. a SplitRig selfie inset at the bottom).

### Hand-authored cues (`--add`)

Detectors only see numbers, lists, tools, comparisons, intros and listings. For story beats (a talk about
patience, a quote, a before/after) pass `--add manual.json`, a list of
`{ piece, start, frames | duration, beatsAt: [absolute seconds], props, replaces?, review?, trigger? }`.
`beatsAt` are the spoken words' times on the transcript timeline; `replaces` drops an auto cue of the same piece
that starts within 0.6 s. SFX come from the catalog like any other cue.

### Using it from the video-editor skill

Cue times are **source** seconds. With a plan that trims pauses and reorders blocks, set
`"motion": {"cues": "<work>\\cues.json"}` in plan.json: the skill's `build_edit.py` maps start, beats and SFX onto the
edited timeline (cues inside cut material are dropped), `final.py` renders and overlays them. See the skill's SKILL.md.

## Adding a piece

1. Add its props type and a `PieceMeta` entry (durations, triggers, cues, defaults) in `src/catalog.ts`, and list it in `CATALOG`.
2. Write the scene in `src/pieces/*.tsx` with `definePiece(meta, Scene)`. Use `useTheme()`, `SafeArea`, `prog`/`reveal`.
3. Register it in `src/library.ts`. To make it auto-placeable, add a detector in `scripts/auto-place.mjs`.

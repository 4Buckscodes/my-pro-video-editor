# My Pro Video Editor

A professional, code-first video production workspace combining **Remotion** (React/frame-driven compositions) and **HyperFrames** (HTML/CSS video compositions and production CLI). Use either workflow per project; they complement rather than replace one another. A starter 1920×1080, 30 fps Remotion composition is in `src/video/PromoFilm.tsx`.

## Requirements

- Node.js 22+
- FFmpeg on PATH for HyperFrames local rendering (Remotion's rendering pipeline manages its own encoding dependencies).

Install FFmpeg with your OS package manager, for example Ubuntu/Debian: `sudo apt install ffmpeg`; macOS with Homebrew: `brew install ffmpeg`; Windows with Winget: `winget install Gyan.FFmpeg`. Verify with `ffmpeg -version` and `npx hyperframes doctor`.

## Quick start

```sh
npm install
npm run dev                 # Remotion Studio
npm run render              # out/video.mp4
npm run render:still        # out/frame.png
npm run check               # TypeScript validation
npx hyperframes --help      # HTML video tools, preview, render, audio, captions, etc.
```

HyperFrames commands operate on a HyperFrames HTML composition in the current working directory. Create a separate project with `npx hyperframes init my-hyperframes-video`, or use `npx hyperframes docs` for composition/render contract help. Keep its HTML/media in that project; this repository's `src/` is the Remotion composition.

## Editing notes

- Remotion composition entry: `src/index.ts`; root and composition metadata: `src/root.tsx`.
- Write animation as a deterministic function of `useCurrentFrame()` and `useVideoConfig()`. Avoid wall-clock time and unseeded randomness so seeking and rendering remain reproducible.
- Add licensed media under a project-owned asset directory and use Remotion's `staticFile()` for files in `public/`.
- Use `npx hyperframes` for HTML/CSS motion graphics, timeline/media diagnostics, audio loudness and beat analysis, transcription, and HyperFrames render/publish workflows.
- `hyperframes` and Remotion are installed locally and recorded in the lockfile. The CLI is available as `npx hyperframes`.

## Agent skills

HyperFrames publishes agent skills through `npx hyperframes skills update` (core set) and `npx hyperframes skills` (full published set). The update command was attempted during setup, but the upstream GitHub skills manifest could not be reached from this environment; it refused to report success. Retry `npm run skills:update` when GitHub is reachable. No skill files are claimed as installed until that succeeds.

## Dependency note

Packages are installed and locked in `package-lock.json`. The install reported one high-severity advisory in the dependency tree; review with `npm audit` and upgrade deliberately before production use. Avoid `npm audit fix --force` without checking for breaking changes.

## motion-library/

A separate Remotion 4.0.548 project: 35 themeable 9:16 motion-graphics pieces (dark, plus the light `jafar-light`
and `paper` looks) with an auto-placer that
drops them onto a transcript. See `motion-library/README.md` for the full piece list and commands.

```bash
cd motion-library && npm ci
# Where Remotion's own Chrome can't be downloaded, point at any Chromium:
BROWSER_EXECUTABLE=/path/to/chromium node scripts/render.mjs stills bar-chart
node scripts/auto-place.mjs transcript.json --out cues.json
node scripts/export-registry.mjs        # writes registry.json
```

## cover-generator/

Branded 9:16 covers (Reels / TikTok / Shorts) and 16:9 YouTube thumbnails from one video frame: person cut-out
(MediaPipe), dark or light looks chosen per video, and a check that everything stays inside the profile-grid crop. See
`cover-generator/README.md`.

```bash
cd cover-generator && pip install -r requirements.txt
python cover.py --video talk.mp4 --at 31.5 --text "99% AFTER 50" --look auto
```

import { Config } from "@remotion/cli/config";

// Defaults suit opaque MP4 previews. For alpha exports use scripts/render-alpha.ps1,
// which switches to PNG frames + ProRes 4444.
Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
Config.setConcurrency(2);

// Reuse the headless Chrome the Video Studio already downloaded, if it is there.
import { existsSync } from "node:fs";
const STUDIO_CHROME =
  "C:/Users/PC/Documents/Video Studio/motion/node_modules/.remotion/chrome-headless-shell/158.0.8127.2-remotion-v3/win64/chrome-headless-shell-win64/chrome-headless-shell.exe";
if (existsSync(STUDIO_CHROME)) Config.setBrowserExecutable(STUDIO_CHROME);

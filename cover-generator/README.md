# cover-generator

Branded **9:16 covers** (Reels / TikTok / Shorts) and **16:9 YouTube thumbnails** from one frame of a talking-head
video. It cuts the person out, then builds each style in the motion library's looks: dark (navy and gold) or light
(Jafar Light and Paper).

## Setup

```bash
pip install -r requirements.txt
# MediaPipe's selfie segmenter (about 250 KB, Apache-2.0), kept out of git:
curl -L -o models/selfie_segmenter.tflite \
  https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite
```

It also needs `ffmpeg` and `ffprobe` on PATH, or the `FFMPEG` / `FFPROBE` environment variables set. To keep the
model somewhere else, set `SELFIE_MODEL`. Fonts come from `../motion-library/public/fonts`, or `COVER_FONTS`.

## Use

```bash
# 1. pick a frame: 8 stills from the part you choose
python cover.py --video talk.mp4 --candidates --from 20 --to 40

# 2. make the covers + thumbnails
python cover.py --video talk.mp4 --at 31.5 --text "99% AFTER 50" --sub "Warren Buffett" --bg broll/38040969.jpg
```

Results go to `covers/` beside the video, or to `--out-dir`. Existing files are never overwritten: new ones get
`_v2`, `_v3` and so on.

| Option | Values |
|---|---|
| `--look` | `auto` (default; picks dark or light from how bright the footage is), `dark`, `light`, `both` |
| `--format` | `both` (default), `9x16`, `16x9` |
| `--styles` | explicit list, overrides `--look`: `bold`, `pop`, `pop-light`, `light`, `editorial` |
| `--accent` | word index(es) in the accent colour; default is the first word with a number, ₦, $ or % |
| `--bg` | photo for the pop styles (a path, or a file under `motion-library/public`) |

| Style | Look |
|---|---|
| `bold` | dark navy, huge white words, key word in gold (inspired by Hormozi) |
| `pop` | saturated photo, white "sticker" outline round the person, thick-outlined tilted words (inspired by MrBeast) |
| `pop-light` | brightened photo, white wash behind navy words, navy sticker outline |
| `light` | Jafar Light: warm off-white, navy, deep gold |
| `editorial` | Paper: cream, ink, deep red, Playfair italic line |

`covers_sheet.jpg` shows each cover three ways: in full, as the 3:4 crop your profile grid shows, and at grid-tile
size. The words and the face always stay inside that crop. `thumbs_sheet.jpg` adds a phone-size row for the
thumbnails.

**Rules it follows:**
- put your face in every cover
- use 3 or 4 huge words that **add** to the title instead of repeating it
- one idea, high contrast, readable on a phone
- make several and pick one
- stay honest: use only real numbers from the video

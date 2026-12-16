"""Cover + thumbnail generator: 9:16 Reels/TikTok/Shorts covers and 1280x720 YouTube thumbnails from one video frame,
in the motion library's brand looks (dark: navy/gold; light: Jafar Light and Paper).

  python cover.py --video talk.mp4 --candidates [--from 20 --to 40]         # 8 frames: pick a face
  python cover.py --video talk.mp4 --at 31.5 --text "99% AFTER 50" [--sub "Warren Buffett"]
                  [--look auto|dark|light|both] [--format 9x16|16x9|both] [--bg broll/38040969.jpg]
                  [--accent 0] [--styles bold,pop] [--out-dir DIR]

Short-form first: --format both (default) makes the 9:16 covers and the 16:9 thumbnails.

What the biggest channels have in common (MrBeast's team via YouTube's blog / Social Media Today; Hormozi-style
breakdowns): the creator's face in nearly every thumbnail; 3-4 HUGE words that ADD to the title instead of repeating it;
high contrast; one idea; readable on a phone; draft several and pick; and stay honest, because a click only counts if
people keep watching (use real numbers from the video, never invented claims).

Looks (--look, default auto = by how bright the footage is):
  dark   bold (navy, white words, key word in gold; Hormozi-inspired), pop (saturated photo from --bg, white sticker
         outline round the person, thick-outlined tilted words; MrBeast-inspired)
  light  light (Jafar Light: off-white, navy, deep gold), editorial (Paper: cream, ink, deep red, Playfair italic line),
         pop-light (brightened photo, white wash behind navy words, navy sticker outline)
9:16 covers keep the words and face inside the 3:4 crop that Instagram/TikTok profile grids show (y 240-1680),
words start below the app's top bar. covers_sheet.jpg shows cover | grid crop | grid tile; thumbs_sheet.jpg adds a
phone-size row. Nothing is ever overwritten (_v2, _v3 ...).

Needs: Python 3.9+, `pip install -r requirements.txt`, ffmpeg/ffprobe on PATH (or FFMPEG / FFPROBE env vars), and
MediaPipe's selfie segmenter model (see README.md). Fonts come from ../motion-library/public/fonts.
"""
import argparse, os, re, shutil, subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.path.join(HERE, "..", "motion-library")
FF = os.environ.get("FFMPEG") or shutil.which("ffmpeg") or "ffmpeg"
FP = os.environ.get("FFPROBE") or shutil.which("ffprobe") or "ffprobe"
FONTS = os.environ.get("COVER_FONTS") or os.path.join(LIB, "public", "fonts")
MODEL = os.environ.get("SELFIE_MODEL") or os.path.join(HERE, "models", "selfie_segmenter.tflite")
TW, TH = 1280, 720

BRAND = {
    "bold": dict(bg="#070D1A", bg2="#14233F", text="#FFFFFF", accent="#FFB400", sub="#C9D3E6"),
    "pop": dict(bg="#0B1730", bg2="#14233F", text="#FFFFFF", accent="#FFB400", sub="#FFFFFF"),
    "pop-light": dict(bg="#EFE9DD", bg2="#FBF8F2", text="#0E1B33", accent="#B87A00", sub="#0E1B33"),
    "light": dict(bg="#EFE9DD", bg2="#FBF8F2", text="#0E1B33", accent="#B87A00", sub="#46526A"),
    "editorial": dict(bg="#EEE6D6", bg2="#F7F1E5", text="#16130F", accent="#9B1B1E", sub="#4A4237"),
}


INK = {"pop-light": "#FFFFFF"}                       # outline round the words (default near-black)
STICKER = {"pop-light": (14, 27, 51, 255)}          # outline round the person (default white)
LOOKS = {"dark": ["bold", "pop"], "light": ["light", "editorial", "pop-light"]}


def pick_look(frame_png):
    """auto: bright, airy footage -> light covers; dim or moody footage -> dark covers."""
    from PIL import ImageStat
    lum = ImageStat.Stat(Image.open(frame_png).convert("L").resize((180, 320))).mean[0]
    return ("light" if lum >= 125 else "dark"), lum


def font(name, size):
    return ImageFont.truetype(os.path.join(FONTS, name), size)


def next_free(path):
    while os.path.exists(path):
        m = re.search(r"_v(\d+)\.png$", path)
        path = re.sub(r"_v\d+\.png$", f"_v{int(m.group(1)) + 1}.png", path) if m else path.replace(".png", "_v2.png")
    return path


# ---------------------------------------------------------------- the cut-out

def person_mask(rgb):
    """Person confidence 0-255 for one RGB frame (MediaPipe selfie segmenter, runs offline)."""
    if not os.path.exists(MODEL):
        raise SystemExit(f"selfie segmenter model not found at {MODEL}: see cover-generator/README.md")
    import mediapipe as mp
    from mediapipe.tasks.python import BaseOptions, vision
    seg = vision.ImageSegmenter.create_from_options(vision.ImageSegmenterOptions(
        base_options=BaseOptions(model_asset_path=MODEL), running_mode=vision.RunningMode.IMAGE,
        output_confidence_masks=True, output_category_mask=False))
    small = np.ascontiguousarray(np.asarray(Image.fromarray(rgb).resize((720, int(720 * rgb.shape[0] / rgb.shape[1])))))
    m = seg.segment(mp.Image(image_format=mp.ImageFormat.SRGB, data=small)).confidence_masks[-1].numpy_view()
    m = np.clip((m.astype(np.float32).squeeze() - 0.35) / 0.3, 0, 1)
    mask = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))
    return mask.resize((rgb.shape[1], rgb.shape[0]), Image.BICUBIC)


def cutout(video, t, work):
    """Full-res frame at t with the person as alpha, cropped to head and shoulders."""
    os.makedirs(work, exist_ok=True)
    frame = os.path.join(work, f"thumb_frame_{t:.2f}.png")
    subprocess.run([FF, "-v", "error", "-y", "-ss", f"{t:.3f}", "-i", video, "-frames:v", "1", frame], check=True)
    img = Image.open(frame).convert("RGBA")
    alpha = person_mask(np.asarray(img.convert("RGB"))).point(lambda v: 0 if v < 40 else (255 if v > 215 else v))
    img.putalpha(alpha)
    box = alpha.point(lambda v: 255 if v > 128 else 0).getbbox()
    if not box:
        raise SystemExit("no person found in that frame: pick another time")
    x0, y0, x1, y1 = box
    w = x1 - x0
    hh = min(y1 - y0, int(w * 1.15))                     # head + shoulders, not the whole torso
    pad = int(w * 0.06)
    return img.crop((max(0, x0 - pad), max(0, y0 - pad), min(img.width, x1 + pad), min(img.height, y0 + hh)))


def sticker(person, outline=12, colour=(255, 255, 255, 255)):
    """MrBeast-style sticker edge: a solid outline around the cut-out."""
    a = person.getchannel("A").point(lambda v: 255 if v > 100 else 0)
    grown = a.filter(ImageFilter.MaxFilter(outline * 2 + 1))
    edge = Image.new("RGBA", person.size, colour); edge.putalpha(grown)
    edge.alpha_composite(person)
    return edge


def shadow(layer, blur=22, opacity=110, offset=(0, 14)):
    a = layer.getchannel("A").point(lambda v: opacity if v > 60 else 0).filter(ImageFilter.GaussianBlur(blur))
    sh = Image.new("RGBA", layer.size, (10, 8, 6, 255)); sh.putalpha(a)
    return sh, offset


# ---------------------------------------------------------------- text

def words_layout(words, accent_idx, max_w, max_h, fnt_name, max_size=170):
    """Split 1-4 words into 1-2 balanced lines (the accent word alone on its line when that's as good), then find the
    biggest size that fits the box."""
    f0 = font(fnt_name, 100)
    if len(words) <= 1:
        lines = [words]
    else:
        opts = []
        for k in range(1, len(words)):
            a, b = words[:k], words[k:]
            width = max(f0.getlength(" ".join(a)), f0.getlength(" ".join(b)))
            alone = (len(a) == 1 and 0 in accent_idx) or (len(b) == 1 and len(words) - 1 in accent_idx)
            opts.append((width * (0.9 if alone else 1.0), [a, b]))
        if len(words) == 2 and f0.getlength(" ".join(words)) <= min(o[0] for o in opts) * 1.6:
            opts.append((f0.getlength(" ".join(words)) * 0.75, [words]))
        lines = min(opts, key=lambda o: o[0])[1]
    size = max_size
    while size > 40:
        f = font(fnt_name, size)
        widths = [f.getlength(" ".join(l)) for l in lines]
        if max(widths) <= max_w and len(lines) * size * 0.98 <= max_h:
            break
        size -= 4
    return lines, font(fnt_name, size), size


def draw_words(canvas, lines, f, size, x, y, colours, accent_idx, align="left", stroke=0, stroke_fill=None, line_gap=0.96):
    d = ImageDraw.Draw(canvas)
    k = 0
    for li, line in enumerate(lines):
        total = f.getlength(" ".join(line))
        cx = x if align == "left" else x - total / 2
        for w in line:
            col = colours["accent"] if k in accent_idx else colours["text"]
            d.text((cx, y + li * size * line_gap), w, font=f, fill=col, stroke_width=stroke, stroke_fill=stroke_fill)
            cx += f.getlength(w + " ")
            k += 1


def plate(c, w=TW, h=TH):
    """Brand plate: radial-ish gradient bg2 -> bg (cheap: two blurred ellipses)."""
    im = Image.new("RGBA", (w, h), c["bg"])
    glow = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    ImageDraw.Draw(glow).ellipse((-w * 0.2, -h * 0.5, w * 0.9, h * 1.1), fill=c["bg2"])
    im.alpha_composite(glow.filter(ImageFilter.GaussianBlur(120)))
    return im


# ---------------------------------------------------------------- the four styles

def compose(style, person, words, accent_idx, sub, bg_img):
    c = BRAND[style]
    if style.startswith("pop") and bg_img:
        canvas = photo_fill(bg_img, TW, TH, light=style == "pop-light", wash="left")
    else:
        canvas = plate(c)
        if style in ("light", "editorial"):   # fine paper grain
            noise = Image.effect_noise((TW, TH), 18).convert("L").point(lambda v: int(v * 0.08))
            grain = Image.new("RGBA", (TW, TH), (60, 45, 25, 255)); grain.putalpha(noise)
            canvas.alpha_composite(grain)

    # the person on the right, big, bleeding off the bottom
    ph = int(TH * 1.08)
    p = person.resize((int(person.width * ph / person.height), ph), Image.LANCZOS)
    if style.startswith("pop"):
        p = sticker(p, outline=12, colour=STICKER.get(style, (255, 255, 255, 255)))
    px, py = TW - p.width + int(p.width * 0.06), TH - p.height + int(TH * 0.10)
    # on paper a big soft shadow reads as a grey slab: keep it faint and tight there
    sh, off = (shadow(p, blur=30, opacity=150) if style in ("bold", "pop", "pop-light") else shadow(p, blur=10, opacity=38, offset=(0, 6)))
    canvas.alpha_composite(sh, (px + off[0], py + off[1]))
    canvas.alpha_composite(p, (max(-200, px), py))

    # words on the left, stopping short of where the face actually starts (measured on the cut-out's upper half)
    a_ = p.getchannel("A")
    upper = a_.crop((0, 0, p.width, int(p.height * 0.55)))
    cols = [x for x in range(upper.width) if upper.crop((x, 0, x + 1, upper.height)).getextrema()[1] > 128]
    face_left = max(-200, px) + (cols[0] if cols else 0)
    text_w = max(360, min(int(TW * 0.60), face_left - 64 - 40))
    fnt = "SpaceGrotesk-Bold.ttf"
    top = 70 if not sub else 120
    lines, f, size = words_layout(words, accent_idx, text_w, TH - top - 90, fnt)
    if style.startswith("pop"):
        # MrBeast-ish: thick dark outline, slight tilt
        layer = Image.new("RGBA", (TW, TH), (0, 0, 0, 0))
        draw_words(layer, lines, f, size, 60, top, c, accent_idx, stroke=max(8, size // 14), stroke_fill=INK.get(style, "#0A0A0A"))
        layer = layer.rotate(4, resample=Image.BICUBIC, center=(60, top))
        canvas.alpha_composite(layer)
    else:
        draw_words(canvas, lines, f, size, 64, top, c, accent_idx)
        if style == "bold":     # a short gold rule under the words
            y = top + len(lines) * size * 0.96 + size * 0.14
            ImageDraw.Draw(canvas).rectangle((66, y, 66 + 150, y + 10), fill=c["accent"])
    if sub:
        sf = font("PlayfairDisplay-Italic.ttf", 50) if style == "editorial" else font("Manrope-ExtraBold.ttf", 40)
        txt = sub if style == "editorial" else sub.upper()
        ImageDraw.Draw(canvas).text((66, 56), txt, font=sf, fill=c["sub"],
                                    stroke_width=4 if style.startswith("pop") else 0, stroke_fill=INK.get(style, "#0A0A0A"))
    return canvas.convert("RGB")


# ---------------------------------------------------------------- 9:16 covers (Reels / TikTok / Shorts)

VW, VH = 1080, 1920
GRID = (0, 240, 1080, 1680)   # the 3:4 middle crop Instagram's and TikTok's profile grids show
TOP_SAFE = 300                # below the app's top bar, inside the grid crop


def photo_fill(path, w, h, light=False, wash=None):
    bg = Image.open(path).convert("RGB")
    s = max(w / bg.width, h / bg.height)
    bg = bg.resize((int(bg.width * s) + 1, int(bg.height * s) + 1), Image.LANCZOS)
    bg = bg.crop(((bg.width - w) // 2, (bg.height - h) // 2, (bg.width - w) // 2 + w, (bg.height - h) // 2 + h))
    bg = ImageEnhance.Color(bg).enhance(1.25 if light else 1.35)
    bg = ImageEnhance.Brightness(bg).enhance(1.12 if light else 0.78).filter(ImageFilter.GaussianBlur(2)).convert("RGBA")
    if light and wash:   # a soft paper-white wash behind the words so navy text reads on a busy photo
        g = Image.linear_gradient("L").rotate(90 if wash == "left" else 0).resize((w, h))
        g = g.point(lambda v: int(max(0, 255 - v * 2.1) * 0.82))   # strong at the words' side, gone by mid-frame
        if wash == "left": g = g.transpose(Image.FLIP_LEFT_RIGHT)
        cream = Image.new("RGBA", (w, h), (251, 248, 242, 255)); cream.putalpha(g)
        bg.alpha_composite(cream)
    return bg


def compose_v(style, person, words, accent_idx, sub, bg_img):
    """9:16 cover: words across the top inside the grid crop, the person filling the lower part, face inside the grid crop."""
    c = BRAND[style]
    if style.startswith("pop") and bg_img:
        canvas = photo_fill(bg_img, VW, VH, light=style == "pop-light", wash="top")
    else:
        canvas = plate(c, VW, VH)
        if style in ("light", "editorial"):
            noise = Image.effect_noise((VW, VH), 18).convert("L").point(lambda v: int(v * 0.08))
            grain = Image.new("RGBA", (VW, VH), (60, 45, 25, 255)); grain.putalpha(noise)
            canvas.alpha_composite(grain)
    pw = int(VW * 1.06)
    p = person.resize((pw, int(person.height * pw / person.width)), Image.LANCZOS)
    if style.startswith("pop"):
        p = sticker(p, outline=14, colour=STICKER.get(style, (255, 255, 255, 255)))
    a_ = p.getchannel("A")
    rows = [y for y in range(0, p.height, 4) if a_.crop((0, y, p.width, y + 1)).getextrema()[1] > 128]
    head_off = rows[0] if rows else 0
    px = (VW - p.width) // 2
    py = VH - p.height + 40                                   # bleed off the bottom
    # leave at least ~430 px for the words above the head, but keep the face inside the grid crop
    words_h_min = 430 + (70 if sub else 0)
    py = max(py, TOP_SAFE + words_h_min - head_off)
    py = min(py, GRID[3] - int(p.height * 0.55) - head_off // 2)
    sh, off = (shadow(p, blur=34, opacity=150) if style in ("bold", "pop", "pop-light") else shadow(p, blur=12, opacity=38, offset=(0, 8)))
    canvas.alpha_composite(sh, (px + off[0], py + off[1]))
    canvas.alpha_composite(p, (px, py))
    head_top = py + head_off
    top = TOP_SAFE + (80 if sub else 0)
    fnt = "SpaceGrotesk-Bold.ttf"
    lines, f, size = words_layout(words, accent_idx, VW - 2 * 80, max(200, head_top - 40 - top), fnt, max_size=210)
    if style.startswith("pop"):
        layer = Image.new("RGBA", (VW, VH), (0, 0, 0, 0))
        draw_words(layer, lines, f, size, VW // 2, top, c, accent_idx, align="center", stroke=max(9, size // 13), stroke_fill=INK.get(style, "#0A0A0A"))
        canvas.alpha_composite(layer.rotate(3, resample=Image.BICUBIC, center=(VW // 2, top + size)))
    else:
        draw_words(canvas, lines, f, size, VW // 2, top, c, accent_idx, align="center")
        if style == "bold":
            y = top + len(lines) * size * 0.96 + size * 0.14
            ImageDraw.Draw(canvas).rectangle((VW // 2 - 80, y, VW // 2 + 80, y + 12), fill=c["accent"])
    if sub:
        sf = font("PlayfairDisplay-Italic.ttf", 64) if style == "editorial" else font("Manrope-ExtraBold.ttf", 48)
        txt = sub if style == "editorial" else sub.upper()
        d = ImageDraw.Draw(canvas)
        d.text((VW // 2 - sf.getlength(txt) / 2, TOP_SAFE), txt, font=sf, fill=c["sub"],
               stroke_width=5 if style.startswith("pop") else 0, stroke_fill=INK.get(style, "#0A0A0A"))
    return canvas.convert("RGB")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--video", required=True); ap.add_argument("--at", type=float)
    ap.add_argument("--candidates", action="store_true"); ap.add_argument("--from", dest="t0", type=float, default=None)
    ap.add_argument("--to", dest="t1", type=float, default=None)
    ap.add_argument("--text", default=""); ap.add_argument("--accent", default=None, help="word indexes in the accent colour, e.g. 0 or 0,2")
    ap.add_argument("--sub", default=""); ap.add_argument("--bg", default=None)
    ap.add_argument("--styles", default=None, help="explicit list; overrides --look")
    ap.add_argument("--look", default="auto", choices=["auto", "dark", "light", "both"],
                    help="dark = bold+pop, light = light+editorial+pop-light, auto = by how bright the footage is"); ap.add_argument("--out-dir", default=None)
    ap.add_argument("--format", default="both", choices=["9x16", "16x9", "both"],
                    help="9x16 = Reels/TikTok/Shorts cover (short-form), 16x9 = YouTube thumbnail, both (default)")
    a = ap.parse_args()
    out_dir = a.out_dir or os.path.join(os.path.dirname(os.path.abspath(a.video)), "covers")
    os.makedirs(out_dir, exist_ok=True)
    work = os.path.join(out_dir, "_work")

    if a.candidates:
        dur = float(subprocess.run([FP, "-v", "error", "-show_entries", "format=duration",
                                    "-of", "default=nw=1:nk=1", a.video], capture_output=True, text=True).stdout)
        t0, t1 = a.t0 or 1.0, a.t1 or dur - 1.0
        times = [t0 + (t1 - t0) * i / 7 for i in range(8)]
        sheet = Image.new("RGB", (8 * 244, 432), "black")
        for i, t in enumerate(times):
            f = os.path.join(work, f"cand_{t:.2f}.png"); os.makedirs(work, exist_ok=True)
            subprocess.run([FF, "-v", "error", "-y", "-ss", f"{t:.2f}", "-i", a.video, "-frames:v", "1", "-vf", "scale=240:427", f], check=True)
            im = Image.open(f).convert("RGB"); d = ImageDraw.Draw(im)
            d.rectangle((0, 0, 92, 26), fill=(0, 0, 0)); d.text((6, 6), f"{t:.1f}s", fill=(255, 220, 0))
            sheet.paste(im, (i * 244, 0))
        out = os.path.join(out_dir, "thumb_candidates.jpg"); sheet.save(out, quality=88); print(out)
        print("pick a frame: strong, clear expression that fits the video's promise; eyes open, not mid-word")
        return

    words = [w for w in a.text.upper().split() if w]
    if not words: raise SystemExit("--text is required (3-4 words that ADD to the title)")
    if len(words) > 4: print(f"!! {len(words)} words: the best thumbnails use 3-4. Shorten it.")
    acc = {int(x) for x in a.accent.split(",")} if a.accent else {next((i for i, w in enumerate(words) if re.search(r"[\d₦$%]", w)), len(words) - 1)}
    bg = a.bg
    if bg and not os.path.isabs(bg):
        for base in (os.path.join(LIB, "public"), os.getcwd()):
            if os.path.exists(os.path.join(base, bg)): bg = os.path.join(base, bg); break
    if bg and not os.path.exists(bg):
        raise SystemExit(f"--bg image not found: {a.bg} (give a path, or a file under motion-library/public)")
    person = cutout(a.video, a.at, work)
    if a.styles:
        styles = [s.strip() for s in a.styles.split(",") if s.strip()]
    else:
        look = a.look
        if look == "auto":
            look, lum = pick_look(os.path.join(work, f"thumb_frame_{a.at:.2f}.png"))
            print(f"look: auto -> {look} (footage brightness {lum:.0f}/255; --look dark|light|both to override)")
        styles = LOOKS["dark"] + LOOKS["light"] if look == "both" else LOOKS[look]
    if a.format in ("9x16", "both"):
        covers = []
        for st in styles:
            im = compose_v(st, person, words, acc, a.sub, bg)
            p = next_free(os.path.join(out_dir, f"cover_{st}_v1.png")); im.save(p); covers.append((st, im)); print(p)
        # sheet per style: full 9:16 | the 3:4 grid crop the profile shows | grid-tile size
        sheet = Image.new("RGB", (len(covers) * 560, 690), "#1b1b1b"); d = ImageDraw.Draw(sheet)
        for i, (st, im) in enumerate(covers):
            x = i * 560
            sheet.paste(im.resize((360, 640), Image.LANCZOS), (x + 4, 40))
            grid = im.crop(GRID)
            sheet.paste(grid.resize((180, 240), Image.LANCZOS), (x + 372, 40))
            sheet.paste(grid.resize((90, 120), Image.LANCZOS), (x + 372, 300))
            d.text((x + 6, 12), f"{st}: cover | grid crop | grid tile", fill=(255, 220, 0))
        sp = os.path.join(out_dir, "covers_sheet.jpg"); sheet.save(sp, quality=88); print(sp)
    if a.format == "9x16":
        return
    made = []
    for st in styles:
        im = compose(st, person, words, acc, a.sub, bg)
        p = next_free(os.path.join(out_dir, f"thumb_{st}_v1.png")); im.save(p); made.append((st, p, im))
        print(p)
    # sheet: full size row + the phone-size row (what most people actually see)
    cw, ch = 640, 360
    sheet = Image.new("RGB", (len(made) * (cw + 10), ch + 40 + 180), "#1b1b1b")
    d = ImageDraw.Draw(sheet)
    for i, (st, p, im) in enumerate(made):
        sheet.paste(im.resize((cw, ch), Image.LANCZOS), (i * (cw + 10), 30))
        sheet.paste(im.resize((320, 180), Image.LANCZOS), (i * (cw + 10), ch + 40))
        d.text((i * (cw + 10) + 4, 8), f"{st}  (row 2 = phone size)", fill=(255, 220, 0))
    sp = os.path.join(out_dir, "thumbs_sheet.jpg"); sheet.save(sp, quality=88); print(sp)


if __name__ == "__main__":
    main()

import base64
import io
import os
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from PIL import Image, ImageDraw, ImageFont

from backend.config import logger

FONTS_DIR = Path(__file__).resolve().parent.parent / "fonts"

FRAME_THEMES: Dict[str, Dict[str, str]] = {
    "emerald_gold": {
        "primary": "#0e5240",
        "primaryDark": "#073529",
        "accent": "#f0b429",
        "accentDark": "#a97422",
        "text": "#ffffff",
        "scriptColor": "#ffffff",
    },
    "royal_navy": {
        "primary": "#102a56",
        "primaryDark": "#081834",
        "accent": "#e6be63",
        "accentDark": "#9e7a2b",
        "text": "#ffffff",
        "scriptColor": "#f8e6b5",
    },
    "obsidian_cyan": {
        "primary": "#0c1622",
        "primaryDark": "#050a10",
        "accent": "#00f0ff",
        "accentDark": "#0088cc",
        "text": "#ffffff",
        "scriptColor": "#00f0ff",
    },
    "warm_cream": {
        "primary": "#f6efe2",
        "primaryDark": "#e2d3b7",
        "accent": "#c26d3a",
        "accentDark": "#8c4520",
        "text": "#1f2937",
        "scriptColor": "#ffffff",
    },
    "crimson_luxe": {
        "primary": "#5c1424",
        "primaryDark": "#360913",
        "accent": "#e8b94c",
        "accentDark": "#9a7122",
        "text": "#ffffff",
        "scriptColor": "#ffe8a8",
    },
}


def _hex_to_rgba(hex_color: str, alpha: float = 1.0) -> Tuple[int, int, int, int]:
    h = hex_color.strip().lstrip("#")
    if len(h) != 6:
        return (255, 255, 255, int(alpha * 255))
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), int(max(0.0, min(1.0, alpha)) * 255))


def _quad_curve_points(
    p0: Tuple[float, float],
    p1: Tuple[float, float],
    p2: Tuple[float, float],
    steps: int = 48,
) -> List[Tuple[float, float]]:
    pts = []
    for i in range(steps + 1):
        t = i / steps
        inv = 1.0 - t
        x = inv * inv * p0[0] + 2.0 * inv * t * p1[0] + t * t * p2[0]
        y = inv * inv * p0[1] + 2.0 * inv * t * p1[1] + t * t * p2[1]
        pts.append((x, y))
    return pts


def _load_font(preferred: List[str], size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates: List[Path] = []
    for name in preferred:
        candidates.append(FONTS_DIR / name)
        candidates.append(Path("C:/Windows/Fonts") / name)
    for p in candidates:
        if p.exists():
            try:
                return ImageFont.truetype(str(p), size)
            except Exception:
                pass
    return ImageFont.load_default()


def _decode_data_url_image(data_url: str) -> Optional[Image.Image]:
    if not data_url:
        return None
    try:
        if data_url.startswith("data:image") and "," in data_url:
            _, b64 = data_url.split(",", 1)
            raw = base64.b64decode(b64)
            return Image.open(io.BytesIO(raw)).convert("RGBA")
        if os.path.exists(data_url):
            return Image.open(data_url).convert("RGBA")
    except Exception as exc:
        logger.warning(f"[Frame Overlay] Failed to decode logo image: {exc}")
    return None


def render_frame_overlay_png(
    frame_config: Optional[Dict[str, Any]],
    output_png_path: str,
    canvas_w: int = 1080,
    canvas_h: int = 1920,
) -> Optional[str]:
    """
    Renders a transparent PNG overlay containing the Creator / Quote Frame Template:
    - Top & lowered slim bottom curved ribbons
    - Optional middle 'PROPERTY OF | ...' pill
    - Bottom-left speaker name pill with accent border
    - Bottom-left script label
    - Bottom-center uploaded logo image
    """
    if not frame_config or not isinstance(frame_config, dict):
        return None

    template_id = str(frame_config.get("templateId") or "none").strip().lower()
    if template_id == "none" or template_id not in FRAME_THEMES:
        return None

    theme = FRAME_THEMES[template_id]
    sx = canvas_w / 1080.0
    sy = canvas_h / 1920.0
    u = canvas_w / 270.0

    def pt(x: float, y: float) -> Tuple[float, float]:
        return (x * sx, y * sy)

    img = Image.new("RGBA", (canvas_w, canvas_h), (0, 0, 0, 0))
    layer = Image.new("RGBA", (canvas_w, canvas_h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)

    def draw_poly(pts: List[Tuple[float, float]], color_hex: str, alpha: float = 1.0):
        nonlocal img, layer, draw
        draw.polygon(pts, fill=_hex_to_rgba(color_hex, alpha))
        img = Image.alpha_composite(img, layer)
        layer = Image.new("RGBA", (canvas_w, canvas_h), (0, 0, 0, 0))
        draw = ImageDraw.Draw(layer)

    # Top curved accent sweeps (exact match to FrameTemplateOverlay.tsx)
    top_accent_1 = [pt(0, 0), pt(1080, 0), pt(1080, 105)] + _quad_curve_points(pt(1080, 105), pt(680, 12), pt(0, 50))
    draw_poly(top_accent_1, theme["accent"], 0.92)

    top_accent_2 = [pt(0, 0), pt(1080, 0), pt(1080, 82)] + _quad_curve_points(pt(1080, 82), pt(640, -10), pt(0, 24))
    draw_poly(top_accent_2, theme["accentDark"], 0.55)

    top_primary = [pt(460, 0), pt(1080, 0), pt(1080, 175)] + _quad_curve_points(pt(1080, 175), pt(860, 85), pt(460, 0))
    draw_poly(top_primary, theme["primary"], 1.0)

    # Lowered & slimmer bottom curved ribbons
    bot_accent_dark = _quad_curve_points(pt(0, 1688), pt(520, 1800), pt(1080, 1706)) + [pt(1080, 1920), pt(0, 1920)]
    draw_poly(bot_accent_dark, theme["accentDark"], 0.95)

    bot_accent = _quad_curve_points(pt(0, 1712), pt(520, 1828), pt(1080, 1732)) + [pt(1080, 1920), pt(0, 1920)]
    draw_poly(bot_accent, theme["accent"], 1.0)

    bot_primary = _quad_curve_points(pt(0, 1752), pt(540, 1858), pt(1080, 1770)) + [pt(1080, 1920), pt(0, 1920)]
    draw_poly(bot_primary, theme["primary"], 1.0)

    bot_primary_dark = _quad_curve_points(pt(0, 1805), pt(540, 1892), pt(1080, 1818)) + [pt(1080, 1920), pt(0, 1920)]
    draw_poly(bot_primary_dark, theme["primaryDark"], 0.6)

    draw_main = ImageDraw.Draw(img)

    # Optional middle watermark pill ("PROPERTY OF | ...")
    show_wm = bool(frame_config.get("showWatermarkPill"))
    wm_label = str(frame_config.get("watermarkLabel") or "").strip().upper()
    if show_wm and wm_label:
        wm_font_px = max(14, int(round(8.5 * u)))
        wm_font = _load_font(["Outfit.ttf", "Inter.ttf", "arialbd.ttf"], wm_font_px)
        left_txt = "PROPERTY OF"
        pad_x = int(round(6 * u))
        h = int(round(wm_font_px + 6 * u))
        lb = draw_main.textbbox((0, 0), left_txt, font=wm_font)
        rb = draw_main.textbbox((0, 0), wm_label, font=wm_font)
        lw = (lb[2] - lb[0]) + pad_x * 2
        rw = (rb[2] - rb[0]) + pad_x * 2
        total_w = lw + rw
        start_x = int((canvas_w - total_w) / 2)
        start_y = int(canvas_h * 0.49 - h / 2)

        wm_layer = Image.new("RGBA", (canvas_w, canvas_h), (0, 0, 0, 0))
        wm_draw = ImageDraw.Draw(wm_layer)
        wm_draw.rounded_rectangle([start_x, start_y, start_x + lw, start_y + h], radius=int(round(4 * u)), fill=(255, 255, 255, 235))
        wm_draw.rounded_rectangle([start_x + lw - int(round(3 * u)), start_y, start_x + total_w, start_y + h], radius=int(round(4 * u)), fill=(255, 255, 255, 78))
        wm_draw.text((start_x + pad_x, start_y + (h - (lb[3] - lb[1])) // 2 - lb[1]), left_txt, font=wm_font, fill=(17, 24, 39, 255))
        wm_draw.text((start_x + lw + pad_x, start_y + (h - (rb[3] - rb[1])) // 2 - rb[1]), wm_label, font=wm_font, fill=(255, 255, 255, 255))
        img = Image.alpha_composite(img, wm_layer)
        draw_main = ImageDraw.Draw(img)

    # Bottom-left Speaker Name Pill
    speaker_text = str(frame_config.get("speakerText") or "").strip().upper()
    if speaker_text:
        pill_font_px = max(14, int(round(8.5 * u)))
        pill_font = _load_font(["Outfit.ttf", "Poppins.ttf", "arialbd.ttf"], pill_font_px)
        pad_x = int(round(9 * u))
        pad_y = int(round(3.5 * u))
        bbox = draw_main.textbbox((0, 0), speaker_text, font=pill_font)
        text_w = min(bbox[2] - bbox[0], int(canvas_w * 0.72) - pad_x * 2)
        text_h = bbox[3] - bbox[1]
        pill_w = text_w + pad_x * 2
        pill_h = text_h + pad_y * 2 + int(round(2 * u))
        pill_x = int(canvas_w * 0.045)
        pill_y = int(canvas_h - canvas_h * 0.069 - pill_h)

        border_w = max(2, int(round(1.4 * u)))
        draw_main.rounded_rectangle(
            [pill_x, pill_y, pill_x + pill_w, pill_y + pill_h],
            radius=pill_h // 2,
            fill=_hex_to_rgba(theme["primary"], 1.0),
            outline=_hex_to_rgba(theme["accent"], 1.0),
            width=border_w,
        )
        draw_main.text(
            (pill_x + pad_x, pill_y + (pill_h - text_h) // 2 - bbox[1]),
            speaker_text,
            font=pill_font,
            fill=_hex_to_rgba(theme["text"], 1.0),
        )

    # Bottom-left Script Label (italic/script fallback)
    script_label = str(frame_config.get("scriptLabel") or "").strip()
    if script_label:
        script_font_px = max(26, int(round(21 * u)))
        script_font = _load_font(
            ["Yellowtail.ttf", "Pacifico.ttf", "segoesc.ttf", "BRUSHSCI.TTF", "SCRIPTBL.TTF", "Outfit.ttf"],
            script_font_px,
        )
        txt_box = draw_main.textbbox((0, 0), script_label, font=script_font)
        tw = (txt_box[2] - txt_box[0]) + 40
        th = (txt_box[3] - txt_box[1]) + 40
        s_img = Image.new("RGBA", (tw, th), (0, 0, 0, 0))
        s_draw = ImageDraw.Draw(s_img)
        # Subtle dark drop shadow
        s_draw.text((22 - txt_box[0], 22 - txt_box[1]), script_label, font=script_font, fill=(0, 0, 0, 150))
        s_draw.text((20 - txt_box[0], 20 - txt_box[1]), script_label, font=script_font, fill=_hex_to_rgba(theme["scriptColor"], 1.0))
        s_rot = s_img.rotate(4, expand=True, resample=Image.BICUBIC)
        paste_x = int(canvas_w * 0.042)
        paste_y = int(canvas_h - canvas_h * 0.103 - s_rot.height + 24)
        img.alpha_composite(s_rot, (max(0, paste_x), max(0, paste_y)))

    # Bottom-center uploaded logo image
    logo_data = str(frame_config.get("bottomCenterImageUrl") or "").strip()
    if logo_data:
        logo_img = _decode_data_url_image(logo_data)
        if logo_img is not None:
            size_val = float(frame_config.get("bottomCenterImageSize") or 28.0)
            target_h = max(16, int(round(size_val * u)))
            aspect = logo_img.width / max(1.0, float(logo_img.height))
            target_w = int(round(target_h * aspect))
            max_w = int(canvas_w * 0.65)
            if target_w > max_w:
                target_w = max_w
                target_h = max(1, int(round(target_w / aspect)))
            resized = logo_img.resize((target_w, target_h), Image.LANCZOS)
            lx = (canvas_w - target_w) // 2
            ly = int(canvas_h - canvas_h * 0.013 - target_h)
            img.alpha_composite(resized, (max(0, lx), max(0, ly)))

    os.makedirs(os.path.dirname(output_png_path) or ".", exist_ok=True)
    img.save(output_png_path, format="PNG")
    return output_png_path

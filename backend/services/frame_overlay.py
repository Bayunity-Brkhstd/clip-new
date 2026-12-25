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
    "bottom_fade": {
        "primary": "#000000",
        "primaryDark": "#000000",
        "accent": "#475569",
        "accentDark": "#1e293b",
        "text": "#ffffff",
        "scriptColor": "#ffffff",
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
    aspect_ratio: str = "9:16",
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

    ar_norm = (aspect_ratio or "9:16").strip().lower()
    lb_map = {
        "1:1": (420, 1500),
        "4:3": (555, 1365),
        "16:9": (656, 1264),
    }

    if ar_norm in lb_map:
        # Rounded Card Studio Frame with subtle Islamic 8-point star geometric pattern
        t_raw, b_raw = lb_map[ar_norm]
        t_y = int(round(t_raw * sy))
        b_y = int(round(b_raw * sy))
        inset_x = int(round(32 * sx))
        rad = int(round(46 * sx))

        bg_hex = "#070a10" if template_id == "bottom_fade" else theme["primary"]
        bg_dark_hex = "#020408" if template_id == "bottom_fade" else theme["primaryDark"]
        c_top = _hex_to_rgba(bg_hex, 1.0)
        c_mid = _hex_to_rgba(bg_dark_hex, 1.0)

        # Vertical themed gradient background
        col = Image.new("RGBA", (1, canvas_h), c_top)
        px = col.load()
        for y in range(canvas_h):
            t_frac = y / max(1.0, float(canvas_h - 1))
            d_amt = 1.0 - abs(2.0 * t_frac - 1.0)
            px[0, y] = (
                int(c_top[0] + (c_mid[0] - c_top[0]) * d_amt),
                int(c_top[1] + (c_mid[1] - c_top[1]) * d_amt),
                int(c_top[2] + (c_mid[2] - c_top[2]) * d_amt),
                255,
            )
        img = col.resize((canvas_w, canvas_h), Image.NEAREST)

        # Subtle geometric 8-point star pattern layer
        pat_layer = Image.new("RGBA", (canvas_w, canvas_h), (0, 0, 0, 0))
        pd = ImageDraw.Draw(pat_layer)
        pat_rgba = (140, 69, 32, 28) if template_id == "warm_cream" else (255, 255, 255, 16)
        tile = max(48, int(round(120 * sx)))
        half_sq = int(round(32 * sx))
        ring_r = int(round(46 * sx))
        for py in range(0, canvas_h + tile, tile):
            for px_i in range(0, canvas_w + tile, tile):
                cx = px_i + tile // 2
                cy = py + tile // 2
                pd.rectangle([cx - half_sq, cy - half_sq, cx + half_sq, cy + half_sq], outline=pat_rgba, width=1)
                diag = int(round(half_sq * 1.414))
                pd.polygon([(cx, cy - diag), (cx + diag, cy), (cx, cy + diag), (cx - diag, cy)], outline=pat_rgba)
                pd.ellipse([cx - ring_r, cy - ring_r, cx + ring_r, cy + ring_r], outline=pat_rgba, width=1)
        img = Image.alpha_composite(img, pat_layer)

        # Punch out rounded transparent video cutout window
        mask_draw = ImageDraw.Draw(img)
        mask_draw.rounded_rectangle(
            [inset_x, t_y, canvas_w - inset_x, b_y],
            radius=rad,
            fill=(0, 0, 0, 0),
        )

        # Crisp rounded accent border hugging the video card
        bar_hex = "#ffffff" if template_id == "bottom_fade" else theme["accent"]
        border_rgba = _hex_to_rgba(bar_hex, 0.65 if template_id == "bottom_fade" else 1.0)
        border_layer = Image.new("RGBA", (canvas_w, canvas_h), (0, 0, 0, 0))
        bd = ImageDraw.Draw(border_layer)
        bd.rounded_rectangle(
            [inset_x, t_y, canvas_w - inset_x, b_y],
            radius=rad,
            outline=border_rgba,
            width=max(3, int(round(5.5 * sx))),
        )
        img = Image.alpha_composite(img, border_layer)
        draw_main = ImageDraw.Draw(img)
    elif template_id == "bottom_fade":
        # Smooth vertical black gradient fade rising from bottom (1.0) to 50% height (0.5)
        stops = [
            (0.00, 0.96),
            (0.14, 0.88),
            (0.28, 0.55),
            (0.40, 0.18),
            (0.50, 0.00),
            (1.00, 0.00),
        ]

        def _alpha_at_bottom_frac(frac: float) -> int:
            for idx in range(len(stops) - 1):
                f0, a0 = stops[idx]
                f1, a1 = stops[idx + 1]
                if f0 <= frac <= f1:
                    t = (frac - f0) / max(1e-9, f1 - f0)
                    return int(round((a0 + (a1 - a0) * t) * 255))
            return 0

        col = Image.new("RGBA", (1, canvas_h), (0, 0, 0, 0))
        px = col.load()
        for y in range(canvas_h):
            from_bottom = (canvas_h - 1 - y) / max(1.0, float(canvas_h - 1))
            a = _alpha_at_bottom_frac(from_bottom)
            if a > 0:
                px[0, y] = (0, 0, 0, a)
        img = col.resize((canvas_w, canvas_h), Image.NEAREST)
        draw_main = ImageDraw.Draw(img)
    else:
        # Top curved accent sweeps (lowered slightly for top-right animated logo)
        top_accent_1 = [pt(0, 0), pt(1080, 0), pt(1080, 165)] + _quad_curve_points(pt(1080, 165), pt(680, 45), pt(0, 92))
        draw_poly(top_accent_1, theme["accent"], 0.92)

        top_accent_2 = [pt(0, 0), pt(1080, 0), pt(1080, 132)] + _quad_curve_points(pt(1080, 132), pt(640, 22), pt(0, 58))
        draw_poly(top_accent_2, theme["accentDark"], 0.55)

        top_primary = [pt(420, 0), pt(1080, 0), pt(1080, 255)] + _quad_curve_points(pt(1080, 255), pt(820, 125), pt(420, 0))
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

    if ar_norm == "16:9_landscape":
        bar_hex = "#ffffff" if template_id == "bottom_fade" else theme["accent"]
        bezel = Image.new("RGBA", (canvas_w, canvas_h), (0, 0, 0, 0))
        bd = ImageDraw.Draw(bezel)
        c_box = _hex_to_rgba(bar_hex, 0.48 if template_id != "bottom_fade" else 0.30)
        c_main = _hex_to_rgba(bar_hex, 0.92 if template_id != "bottom_fade" else 0.45)
        mx = int(round(34 * (canvas_w / 1920.0)))
        my = int(round(34 * (canvas_h / 1080.0)))
        clen = int(round(76 * (canvas_w / 1920.0)))
        lw = max(3, int(round(5 * (canvas_w / 1920.0))))
        bd.rounded_rectangle(
            [int(20 * (canvas_w / 1920.0)), int(20 * (canvas_h / 1080.0)), canvas_w - int(20 * (canvas_w / 1920.0)), canvas_h - int(20 * (canvas_h / 1080.0))],
            radius=10, outline=c_box, width=max(2, int(round(2.5 * (canvas_w / 1920.0)))),
        )
        bd.line([(mx, my + clen), (mx, my), (mx + clen, my)], fill=c_main, width=lw)
        bd.line([(canvas_w - mx - clen, my), (canvas_w - mx, my), (canvas_w - mx, my + clen)], fill=c_main, width=lw)
        bd.line([(mx, canvas_h - my - clen), (mx, canvas_h - my), (mx + clen, canvas_h - my)], fill=c_main, width=lw)
        bd.line([(canvas_w - mx - clen, canvas_h - my), (canvas_w - mx, canvas_h - my), (canvas_w - mx, canvas_h - my - clen)], fill=c_main, width=lw)
        img = Image.alpha_composite(img, bezel)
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

    # Speaker Name Pill (centered gold badge straddling bottom border for 1:1, 4:3, 16:9; bottom-left pill+script for 9:16/landscape)
    speaker_text = "" if template_id == "bottom_fade" else str(frame_config.get("speakerText") or "").strip().upper()
    if ar_norm in lb_map:
        _, b_raw = lb_map[ar_norm]
        if speaker_text:
            pill_label = f"- {speaker_text} -"
            pill_font_px = max(16, int(round(9.5 * u)))
            pill_font = _load_font(["Outfit.ttf", "Poppins.ttf", "arialbd.ttf"], pill_font_px)
            pad_x = int(round(14 * u))
            pad_y = int(round(4.5 * u))
            bbox = draw_main.textbbox((0, 0), pill_label, font=pill_font)
            text_w = min(bbox[2] - bbox[0], int(canvas_w * 0.8) - pad_x * 2)
            text_h = bbox[3] - bbox[1]
            pill_w = text_w + pad_x * 2
            pill_h = text_h + pad_y * 2 + int(round(2 * u))
            pill_x = (canvas_w - pill_w) // 2
            pill_y = int(round(b_raw * sy)) - pill_h // 2
            border_w = max(2, int(round(1.4 * u)))
            draw_main.rounded_rectangle(
                [pill_x, pill_y, pill_x + pill_w, pill_y + pill_h],
                radius=pill_h // 2,
                fill=_hex_to_rgba(theme["accent"], 1.0),
                outline=_hex_to_rgba(theme["primaryDark"], 1.0),
                width=border_w,
            )
            draw_main.text(
                (pill_x + pad_x, pill_y + (pill_h - text_h) // 2 - bbox[1]),
                pill_label,
                font=pill_font,
                fill=(15, 23, 42, 255),
            )
        script_label = "" if template_id == "bottom_fade" else str(frame_config.get("scriptLabel") or "").strip()
        if script_label:
            script_font_px = max(22, int(round(16.5 * u)))
            script_font = _load_font(
                ["Yellowtail.ttf", "Pacifico.ttf", "segoesc.ttf", "BRUSHSCI.TTF", "SCRIPTBL.TTF", "Outfit.ttf"],
                script_font_px,
            )
            txt_box = draw_main.textbbox((0, 0), script_label, font=script_font)
            tw = (txt_box[2] - txt_box[0]) + 40
            th = (txt_box[3] - txt_box[1]) + 40
            s_img = Image.new("RGBA", (tw, th), (0, 0, 0, 0))
            s_draw = ImageDraw.Draw(s_img)
            s_draw.text((22 - txt_box[0], 22 - txt_box[1]), script_label, font=script_font, fill=(0, 0, 0, 185))
            s_draw.text((20 - txt_box[0], 20 - txt_box[1]), script_label, font=script_font, fill=_hex_to_rgba(theme["scriptColor"], 1.0))
            s_rot = s_img.rotate(3, expand=True, resample=Image.BICUBIC)
            paste_x = (canvas_w - s_rot.width) // 2
            paste_y = int(round(b_raw * sy - 20 * u - s_rot.height / 2))
            img.alpha_composite(s_rot, (max(0, paste_x), max(0, paste_y)))
    else:
        if speaker_text:
            pill_font_px = max(14, int(round(8.5 * u)))
            pill_font = _load_font(["Outfit.ttf", "Poppins.ttf", "arialbd.ttf"], pill_font_px)
            pad_x = int(round(10 * u))
            pad_y = int(round(3.5 * u))
            bbox = draw_main.textbbox((0, 0), speaker_text, font=pill_font)
            text_w = min(bbox[2] - bbox[0], int(canvas_w * 0.72) - pad_x * 2)
            text_h = bbox[3] - bbox[1]
            pill_w = text_w + pad_x * 2
            pill_h = text_h + pad_y * 2 + int(round(2 * u))
            pill_x = int(canvas_w * 0.05)
            pill_y = int(canvas_h - canvas_h * 0.066 - pill_h)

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

        # Bottom-left Script Label (hidden on bottom_fade gradient template)
        script_label = "" if template_id == "bottom_fade" else str(frame_config.get("scriptLabel") or "").strip()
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
            s_rot = s_img.rotate(3, expand=True, resample=Image.BICUBIC)
            paste_x = int(canvas_w * 0.058)
            paste_y = int(canvas_h - canvas_h * 0.119 - s_rot.height + 24)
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


def render_title_box_overlay_png(
    title_text: str,
    output_png_path: str,
    box_style: str = "neon_bar",
    accent_color: str = "#00F0FF",
    font_name: str = "Outfit",
    font_size_px: Optional[int] = None,
    font_size_preset: str = "medium",
    text_case: str = "uppercase",
    title_y_percent: Optional[float] = None,
    title_x_percent: Optional[float] = 50.0,
    title_box_scale: float = 1.0,
    title_letter_spacing: float = 0.02,
    title_line_height: float = 1.12,
    title_padding_scale: float = 1.0,
    title_max_width_pct: float = 88.0,
    canvas_w: int = 1080,
    canvas_h: int = 1920,
    wrap_title_fn=None,
) -> Optional[str]:
    """
    Renders a pixel-crisp transparent PNG containing the styled Title Box
    (highlight_box, pill, neon_bar, quote_card) + text so FFmpeg renders the
    EXACT rectangular/capsule/card box seen in the Live Preview.
    """
    style = (box_style or "none").strip().lower()
    if style == "none" or not title_text or not title_text.strip():
        return None

    # Apply letter case
    raw = title_text.strip()
    if text_case == "uppercase":
        cased = raw.upper()
    elif text_case == "lowercase":
        cased = raw.lower()
    elif text_case == "capitalize":
        cased = raw.title()
    else:
        cased = raw

    if wrap_title_fn is not None:
        formatted, _ = wrap_title_fn(cased, max_single_len=20)
        lines = [l.strip() for l in str(formatted).replace("\\N", "\n").split("\n") if l.strip()]
    else:
        # Simple balanced 2-line wrap
        words = cased.split()
        if len(cased) > 22 and len(words) > 1:
            mid = len(words) // 2
            lines = [" ".join(words[:mid]), " ".join(words[mid:])]
        else:
            lines = [cased]
    if not lines:
        return None

    is_landscape = canvas_w > canvas_h
    eff_scale = max(0.5, min(2.0, float(title_box_scale or 1.0)))
    if font_size_px and int(font_size_px) > 0:
        fsize = int(font_size_px)
        if is_landscape:
            fsize = max(24, int(round(fsize * (1080.0 / 1920.0))))
    else:
        preset = (font_size_preset or "medium").lower()
        fsize = 50 if preset == "small" else (92 if preset == "big" else 70)
        if is_landscape:
            fsize = int(round(fsize * 0.65))
    fsize = max(18, int(round(fsize * eff_scale)))

    clean_font = (font_name or "Outfit").replace(".ttf", "").replace(".otf", "").strip()
    if style == "quote_card":
        font_candidates = ["Archivo Black.ttf", "Montserrat.ttf", "Impact.ttf", "Outfit.ttf", "arialbd.ttf"]
    else:
        font_candidates = [f"{clean_font}.ttf", f"{clean_font}.otf", "Outfit.ttf", "Montserrat.ttf", "arialbd.ttf"]

    img = Image.new("RGBA", (canvas_w, canvas_h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    mw_pct = max(45.0, min(96.0, float(title_max_width_pct or 88.0))) / 100.0
    max_allowed_w = int(canvas_w * mw_pct)
    font = _load_font(font_candidates, fsize)

    def measure_lines(f):
        widths = []
        heights = []
        bboxes = []
        for l in lines:
            bb = draw.textbbox((0, 0), l, font=f)
            widths.append(bb[2] - bb[0])
            heights.append(bb[3] - bb[1])
            bboxes.append(bb)
        return widths, heights, bboxes

    widths, heights, bboxes = measure_lines(font)
    max_lw = max(widths) if widths else 100
    if max_lw > max_allowed_w and max_lw > 0:
        fsize = max(22, int(fsize * (max_allowed_w / max_lw)))
        font = _load_font(font_candidates, fsize)
        widths, heights, bboxes = measure_lines(font)
        max_lw = max(widths) if widths else 100

    lh_mult = max(0.85, min(1.8, float(title_line_height or 1.12)))
    p_scale = max(0.25, min(2.0, float(title_padding_scale or 1.0)))
    line_h = int(round(fsize * lh_mult))
    text_block_h = line_h * len(lines)

    is_highlight = style == "highlight_box"
    is_pill = style == "pill"
    is_neon_bar = style == "neon_bar"
    is_quote_card = style == "quote_card"

    pad_x = int(round(fsize * (0.72 if is_quote_card else 0.48) * p_scale))
    pad_top = int(round(fsize * (0.44 if is_quote_card else 0.24) * p_scale))
    pad_bot = int(round(fsize * (0.56 if is_quote_card else 0.24) * p_scale))

    box_w = max_lw + pad_x * 2
    box_h = text_block_h + pad_top + pad_bot

    y_pct = float(title_y_percent) if title_y_percent is not None else (8.0 if is_landscape else 14.5)
    x_pct = float(title_x_percent) if title_x_percent is not None else 50.0
    cx = int(round(canvas_w * (x_pct / 100.0)))
    by = max(8, min(canvas_h - box_h - 8, int(round(canvas_h * (y_pct / 100.0)))))
    bx = max(8, min(canvas_w - box_w - 8, cx - box_w // 2))

    accent_rgba = _hex_to_rgba(accent_color or "#00F0FF", 1.0)
    layer = Image.new("RGBA", (canvas_w, canvas_h), (0, 0, 0, 0))
    ldraw = ImageDraw.Draw(layer)

    if is_highlight:
        r = max(6, int(round(fsize * 0.22)))
        ldraw.rounded_rectangle([bx, by, bx + box_w, by + box_h], radius=r, fill=accent_rgba)
        txt_color = (11, 15, 25, 255)
    elif is_pill:
        r = box_h // 2
        border_w = max(2, int(round(fsize * 0.05)))
        ldraw.rounded_rectangle(
            [bx, by, bx + box_w, by + box_h],
            radius=r,
            fill=(8, 10, 18, 224),
            outline=(255, 255, 255, 58),
            width=border_w,
        )
        txt_color = (255, 255, 255, 255)
    elif is_neon_bar:
        bar_w = max(6, int(round(fsize * 0.16)))
        # Translucent dark background box (matches Live Preview)
        ldraw.rectangle([bx, by, bx + box_w, by + box_h], fill=(0, 0, 0, 165))
        # Left & right accent neon bars
        ldraw.rectangle([bx, by, bx + bar_w, by + box_h], fill=accent_rgba)
        ldraw.rectangle([bx + box_w - bar_w, by, bx + box_w, by + box_h], fill=accent_rgba)
        txt_color = (255, 255, 255, 255)
    elif is_quote_card:
        r = max(10, int(round(fsize * 0.55)))
        offset_y = max(6, int(round(fsize * 0.24)))
        border_w = max(3, int(round(fsize * 0.1)))
        # Offset top accent outline
        ldraw.rounded_rectangle([bx, by - offset_y, bx + box_w, by + box_h - offset_y], radius=r, fill=accent_rgba)
        # Main dark card
        ldraw.rounded_rectangle([bx, by, bx + box_w, by + box_h], radius=r, fill=(11, 20, 32, 255), outline=accent_rgba, width=border_w)
        # Bottom-left small accent bar
        bar_h = max(10, int(round(fsize * 0.36)))
        bar_w = int(round(box_w * 0.28))
        bar_x = bx + int(round(box_w * 0.06))
        bar_y = by + box_h - int(round(bar_h * 0.55))
        ldraw.rounded_rectangle([bar_x, bar_y, bar_x + bar_w, bar_y + bar_h], radius=6, fill=accent_rgba)
        txt_color = (255, 255, 255, 255)
    else:
        txt_color = (255, 255, 255, 255)

    for i, line in enumerate(lines):
        lw = widths[i]
        lh = heights[i]
        bb = bboxes[i]
        lx = bx + (box_w - lw) // 2 - bb[0]
        ly = by + pad_top + i * line_h + (line_h - lh) // 2 - bb[1]
        ldraw.text((lx, ly), line, font=font, fill=txt_color)

    img = Image.alpha_composite(img, layer)
    os.makedirs(os.path.dirname(output_png_path) or ".", exist_ok=True)
    img.save(output_png_path, format="PNG")
    return output_png_path

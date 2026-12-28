"""Safe FFmpeg Video Effects builder using the pixel/audio filter allowlist from filters.rs.

Every filter name emitted (built-in preset, slider, or user custom chain) is
validated against ``ALLOWED_FILTERS`` so no filter that accesses the filesystem,
loads plugins/models, or executes commands can ever enter the filtergraph.
"""

from bisect import bisect_left
import re
from typing import Any, Dict, List, Tuple

# Sorted allowlist ported verbatim from filters.rs (AGPL-3.0-or-later, 2026 Jareer Abdullah)
ALLOWED_FILTERS: Tuple[str, ...] = (
    "acompressor",
    "acontrast",
    "acrusher",
    "adeclick",
    "adeclip",
    "adelay",
    "adenorm",
    "aecho",
    "aemphasis",
    "aexciter",
    "afade",
    "afftdn",
    "aformat",
    "afreqshift",
    "agate",
    "alimiter",
    "allpass",
    "anlmdn",
    "apad",
    "aphaser",
    "aphaseshift",
    "apulsator",
    "aresample",
    "asetrate",
    "asoftclip",
    "asubboost",
    "asubcut",
    "asupercut",
    "atempo",
    "atilt",
    "avgblur",
    "bandpass",
    "bandreject",
    "bass",
    "bilateral",
    "biquad",
    "blend",
    "boxblur",
    "bs2b",
    "bwdif",
    "cas",
    "chorus",
    "chromahold",
    "chromakey",
    "chromanr",
    "chromashift",
    "colorbalance",
    "colorchannelmixer",
    "colorcontrast",
    "colorcorrect",
    "colorhold",
    "colorize",
    "colorkey",
    "colorlevels",
    "colorspace",
    "colortemperature",
    "compand",
    "compensationdelay",
    "convolution",
    "crop",
    "crossfeed",
    "crystalizer",
    "curves",
    "dcshift",
    "dctdnoiz",
    "deband",
    "deblock",
    "deesser",
    "deflicker",
    "dilation",
    "drawbox",
    "drawgrid",
    "dynaudnorm",
    "earwax",
    "edgedetect",
    "eq",
    "equalizer",
    "erosion",
    "exposure",
    "extrastereo",
    "fade",
    "fftdnoiz",
    "fillborders",
    "firequalizer",
    "flanger",
    "format",
    "gblur",
    "geq",
    "gradfun",
    "haas",
    "hflip",
    "highpass",
    "highshelf",
    "histeq",
    "hqdn3d",
    "hqx",
    "hstack",
    "hsvhold",
    "hsvkey",
    "hue",
    "huesaturation",
    "lagfun",
    "lenscorrection",
    "limiter",
    "loudnorm",
    "lowpass",
    "lowshelf",
    "lumakey",
    "lut",
    "lut1d",
    "lut3d",
    "lutrgb",
    "lutyuv",
    "median",
    "monochrome",
    "negate",
    "nlmeans",
    "noise",
    "normalize",
    "overlay",
    "pad",
    "pan",
    "perspective",
    "photosensitivity",
    "pixelize",
    "prewitt",
    "pseudocolor",
    "rgbashift",
    "roberts",
    "rotate",
    "rubberband",
    "sab",
    "scale",
    "selectivecolor",
    "shear",
    "shuffleplanes",
    "smartblur",
    "sobel",
    "speechnorm",
    "split",
    "stereotools",
    "stereowiden",
    "superequalizer",
    "surround",
    "swapuv",
    "tblend",
    "tile",
    "tmix",
    "tonemap",
    "transpose",
    "treble",
    "tremolo",
    "unsharp",
    "vaguedenoiser",
    "vflip",
    "vibrance",
    "vibrato",
    "vignette",
    "virtualbass",
    "volume",
    "vstack",
    "xbr",
    "zoompan",
)

# Video-safe preset FFmpeg filter chains (all names strictly in ALLOWED_FILTERS)
PRESET_CHAINS: Dict[str, List[str]] = {
    "none": [],
    "cinematic": [
        "eq=contrast=1.10:saturation=0.94:brightness=0.0",
        "colorbalance=rs=-0.03:gs=0.01:bs=0.05:rh=0.04:gh=0.01:bh=-0.03",
        "vignette=PI/6.5",
    ],
    "vintage": [
        "colorchannelmixer=.393:.769:.189:0:.349:.686:.168:0:.272:.534:.131",
        "eq=contrast=0.96:brightness=0.02:saturation=0.88",
        "vignette=PI/6.2",
    ],
    "bw_noir": [
        "hue=s=0",
        "eq=contrast=1.24:brightness=0.0",
        "vignette=PI/6.0",
    ],
    "warm_sunset": [
        "eq=contrast=1.06:saturation=1.18:brightness=0.03",
        "colorbalance=rs=0.08:gs=0.02:bs=-0.07:rh=0.08:gh=0.03:bh=-0.08",
    ],
    "cool_teal": [
        "eq=contrast=1.08:saturation=1.05",
        "colorbalance=rs=-0.07:gs=0.02:bs=0.09:rh=-0.04:gh=0.02:bh=0.07",
    ],
    "cyberpunk": [
        "eq=contrast=1.18:saturation=1.40:brightness=0.0",
        "colorbalance=rs=0.09:gs=-0.03:bs=0.11:rh=0.07:gh=-0.02:bh=0.12",
        "vignette=PI/6.5",
    ],
    "golden_hour": [
        "eq=contrast=1.05:saturation=1.22:brightness=0.04",
        "colortemperature=temperature=5200",
    ],
    "vivid_pop": [
        "eq=contrast=1.14:saturation=1.35:brightness=0.02",
        "cas=strength=0.35",
    ],
    "dreamy_soft": [
        "eq=contrast=0.96:brightness=0.05:saturation=1.08",
        "gblur=sigma=1.2",
    ],
    "retro_vhs": [
        "eq=contrast=1.08:saturation=1.15",
        "rgbashift=rh=3:bh=-3",
        "noise=alls=14:allf=t+u",
        "vignette=PI/6.2",
    ],
    "high_contrast": [
        "eq=contrast=1.28:saturation=1.12:brightness=0.0",
        "unsharp=5:5:0.7:5:5:0.0",
    ],
}

# Filters explicitly disallowed for single-video inline custom chain safety
_CHAIN_FORBIDDEN_TOKENS = (";", "[", "]", "|", "\n", "\r")
_FILTER_NAME_RE = re.compile(r"^\s*([a-z0-9_]+)\s*(?:=.*)?$")


def is_filter_allowed(name: str) -> bool:
    """Binary search check matching filters.rs::allowed()."""
    if not name:
        return False
    idx = bisect_left(ALLOWED_FILTERS, name)
    return idx < len(ALLOWED_FILTERS) and ALLOWED_FILTERS[idx] == name


def validate_custom_filter_chain(chain: str) -> Tuple[List[str], List[str]]:
    """Parse and validate a comma-separated FFmpeg filter chain against ALLOWED_FILTERS.

    Returns ``(accepted_filters, rejected_entries)``.
    """
    if not chain or not chain.strip():
        return [], []

    # Reject graph separators or label injection attempts
    raw = chain.strip()
    if any(tok in raw for tok in _CHAIN_FORBIDDEN_TOKENS):
        return [], [raw]

    accepted: List[str] = []
    rejected: List[str] = []
    for part in raw.split(","):
        item = part.strip()
        if not item:
            continue
        m = _FILTER_NAME_RE.match(item)
        if not m:
            rejected.append(item)
            continue
        fname = m.group(1)
        if is_filter_allowed(fname):
            accepted.append(item)
        else:
            rejected.append(fname)
    return accepted, rejected


def _clamp(val: Any, lo: float, hi: float, default: float) -> float:
    try:
        v = float(val)
    except (TypeError, ValueError):
        return default
    return max(lo, min(hi, v))


def build_ffmpeg_effect_chain(video_effects: Any) -> str:
    """Return a safe comma-separated FFmpeg filter string for video effects, or ''."""
    if not video_effects or not isinstance(video_effects, dict):
        return ""

    if not video_effects.get("enabled", True):
        return ""

    parts: List[str] = []

    # Apply manual brightness/contrast/saturation FIRST (before preset vignette) so brightness
    # lifts the actual video naturally without washing out dark vignette corners or getting crushed.
    brightness = _clamp(video_effects.get("brightness", 0.0), -0.4, 0.4, 0.0)
    contrast = _clamp(video_effects.get("contrast", 1.0), 0.5, 2.0, 1.0)
    saturation = _clamp(video_effects.get("saturation", 1.0), 0.0, 2.5, 1.0)
    if abs(brightness) > 0.005 or abs(contrast - 1.0) > 0.005 or abs(saturation - 1.0) > 0.005:
        # Combine mild additive brightness with natural gamma curve (matches CSS brightness() feel)
        gamma = max(0.5, min(2.0, 1.0 + brightness * 1.15))
        ff_bright = brightness * 0.45
        parts.append(
            f"eq=brightness={ff_bright:.3f}:contrast={contrast:.3f}:saturation={saturation:.3f}:gamma={gamma:.3f}"
        )

    preset = str(video_effects.get("preset") or "none").strip().lower()
    if preset in PRESET_CHAINS:
        parts.extend(PRESET_CHAINS[preset])

    # Hue rotation (-180..180 deg)
    hue = _clamp(video_effects.get("hue", 0.0), -180.0, 180.0, 0.0)
    if abs(hue) > 0.5:
        parts.append(f"hue=h={hue:.1f}")

    # Sepia (0..100%)
    sepia = _clamp(video_effects.get("sepia", 0.0), 0.0, 100.0, 0.0)
    if sepia > 1.0:
        s = sepia / 100.0
        inv = 1.0 - s
        rr = inv + s * 0.393
        rg = s * 0.769
        rb = s * 0.189
        gr = s * 0.349
        gg = inv + s * 0.686
        gb = s * 0.168
        br = s * 0.272
        bg = s * 0.534
        bb = inv + s * 0.131
        parts.append(
            f"colorchannelmixer={rr:.3f}:{rg:.3f}:{rb:.3f}:0:"
            f"{gr:.3f}:{gg:.3f}:{gb:.3f}:0:"
            f"{br:.3f}:{bg:.3f}:{bb:.3f}"
        )

    # Blur (0..12)
    blur = _clamp(video_effects.get("blur", 0.0), 0.0, 12.0, 0.0)
    if blur > 0.1:
        parts.append(f"gblur=sigma={blur:.2f}")

    # Sharpen (0..2.0)
    sharpen = _clamp(video_effects.get("sharpen", 0.0), 0.0, 2.0, 0.0)
    if sharpen > 0.05:
        parts.append(f"unsharp=5:5:{sharpen:.2f}:5:5:0.0")

    # Film Grain / Noise (0..100%)
    grain = _clamp(video_effects.get("grain", 0.0), 0.0, 100.0, 0.0)
    if grain > 1.0:
        strength = max(1, min(40, int(round(grain * 0.35))))
        parts.append(f"noise=alls={strength}:allf=t+u")

    # Vignette (0..100%)
    vignette = _clamp(video_effects.get("vignette", 0.0), 0.0, 100.0, 0.0)
    if vignette > 1.0:
        # Higher angle => stronger darkening (PI/8 mild .. PI/2.4 heavy)
        angle = 0.22 + (vignette / 100.0) * 1.05
        parts.append(f"vignette=angle={angle:.3f}")

    # Invert & Mirror
    if video_effects.get("invert"):
        parts.append("negate")
    if video_effects.get("mirror"):
        parts.append("hflip")

    # Optional user custom FFmpeg filter chain (validated against filters.rs allowlist)
    custom_chain = str(video_effects.get("customFilter") or "").strip()
    if custom_chain:
        accepted, _rejected = validate_custom_filter_chain(custom_chain)
        parts.extend(accepted)

    return ",".join(parts)

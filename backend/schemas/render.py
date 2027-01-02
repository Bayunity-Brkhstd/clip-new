from typing import List, Optional, Dict, Any
from pydantic import BaseModel

class RenderSettingsModel(BaseModel):
    aspect_ratio: str = "9:16"
    background_style: str = "black"
    enable_face_tracking: bool = True
    streamer_preset: str = "none"
    facecam_position: Optional[str] = "auto"
    title_text: Optional[str] = None
    title_prefix: Optional[str] = ""
    title_suffix: Optional[str] = ""
    file_name_prefix: Optional[str] = ""
    file_name_suffix: Optional[str] = ""
    title_position: str = "auto"
    title_duration: Optional[str] = "entire"
    subtitles_enabled: Optional[bool] = True
    caption_style: str = "viral_pop"
    caption_font: str = "Outfit"
    arabic_font: Optional[str] = "Noto Naskh Arabic"
    title_font: Optional[str] = "Outfit"
    font_size: str = "medium"
    title_font_size: Optional[str] = "medium"
    font_size_px: Optional[int] = None
    title_font_size_px: Optional[int] = None
    text_case: str = "uppercase"
    title_text_case: Optional[str] = "uppercase"
    title_y_percent: Optional[float] = None
    title_x_percent: Optional[float] = 50.0
    crop_x_percent: Optional[float] = None
    subtitle_y_percent: Optional[float] = None
    subtitle_offset_seconds: Optional[float] = 0.0
    subtitle_position_mode: Optional[str] = "bottom"
    # "whisper": transcribe each clip for word timings (most accurate, slower).
    # "captions": reuse word timings from the video's captions when available (fast),
    # falling back to Whisper when the captions have none.
    subtitle_source: Optional[str] = "whisper"
    subtitle_center_y_percent: Optional[float] = 50.0
    # Background Music
    bgm_enabled: Optional[bool] = False
    bgm_file_path: Optional[str] = None
    bgm_volume: Optional[float] = 25.0
    bgm_start_offset: Optional[float] = 0.0
    # Hook SFX
    hook_sfx_enabled: Optional[bool] = False
    hook_sfx_file_path: Optional[str] = None
    hook_sfx_volume: Optional[float] = 100.0
    # Raw Audio / Voice Boost
    original_audio_volume: Optional[float] = 100.0
    # Watermark
    watermark_enabled: Optional[bool] = False
    watermark_type: Optional[str] = "image"
    watermark_file_path: Optional[str] = None
    watermark_text: Optional[str] = None
    watermark_size: Optional[float] = 20.0
    watermark_opacity: Optional[float] = 80.0
    watermark_x: Optional[float] = 90.0
    watermark_y: Optional[float] = 8.0
    hardware_accel: Optional[str] = "auto"
    # Multi-Segment Merged Highlight Video
    render_mode: Optional[str] = "separate"  # "separate" | "merged"
    compilation_title: Optional[str] = None
    custom_cues: Optional[List[Dict[str, Any]]] = None
    # CapCut-style Title Animation Mode (disables subtitles & SEO when active)
    title_animation: Optional[str] = "none"  # "none" | "pop_bounce" | "slide_up" | "zoom_impact" | "neon_pulse" | "type_reveal" | "fade_clean"
    title_accent_color: Optional[str] = "#00F0FF"
    title_box_style: Optional[str] = "none"  # "none" | "pill" | "highlight_box" | "neon_bar" | "quote_card"
    title_box_scale: Optional[float] = 1.0
    title_letter_spacing: Optional[float] = 0.02
    title_line_height: Optional[float] = 1.12
    title_padding_scale: Optional[float] = 1.0
    title_max_width_pct: Optional[float] = 88.0
    title_anim_duration_sec: Optional[float] = 0.55
    disable_seo: Optional[bool] = False
    # Low-RAM / No-GPU Optimization Mode (720p, ultrafast CPU, reduced memory)
    low_ram_mode: Optional[bool] = False
    # Creator / Quote Frame Template Overlay
    frame_config: Optional[Dict[str, Any]] = None
    # Video Effects (safe allowlist from filters.rs, above video / below overlays)
    video_effects: Optional[Dict[str, Any]] = None

class RenderBatchRequest(BaseModel):
    video_url: str
    video_id: str
    clips: List[Dict[str, Any]]
    settings: RenderSettingsModel
    transcript: Optional[List[Dict[str, Any]]] = None
    cookies: Optional[str] = None

class RetryBatchRequest(BaseModel):
    clip_indices: Optional[List[int]] = None
    cookies: Optional[str] = None

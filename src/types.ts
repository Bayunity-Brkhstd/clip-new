export interface HistoryEntry {
  video_id: string;
  title: string;
  duration_pref: string;
  clip_count: number;
  analyzed_at: string;
  thumbnail: string;
  url: string;
  source_type?: 'youtube' | 'upload' | 'gdrive' | 'twitch';
  video_url?: string;
  range_suffix?: string;
  summary?: string;
  clip_titles?: string[];
  key_quotes?: string[];
}

export interface HeatmapPoint {
  start_time: number;
  end_time: number;
  value: number;
}

export interface TranscriptLine {
  start: number;
  end: number;
  text: string;
  engagement?: number;
  duration?: number;
}

export interface SubtitleCue {
  id: string;
  start: number;       // Relative seconds from clip start_time
  end: number;         // Relative seconds from clip start_time
  text: string;        // Edited subtitle text (supports linebreaks)
  originalStart?: number;
  originalEnd?: number;
  isEdited?: boolean;
  isRtl?: boolean;     // Manual override for Arabic / RTL font & right-to-left animation
}

export interface ViralClip {
  title: string;
  start_time: number;
  end_time: number;
  hook_time?: number;
  virality_score: number;
  key_quotes: string[];
  transcript: string;
  title_suggestion?: string;
  caption_suggestion?: string;
  hashtag_suggestion?: string;
  custom_cues?: SubtitleCue[];
}

export interface AnalyzeResponse {
  video_id: string;
  title: string;
  duration: number;
  heatmap: HeatmapPoint[];
  summary: string;
  clips: ViralClip[];
  transcript?: TranscriptLine[];
  model?: string;
  video_url?: string;
  source_type?: 'youtube' | 'upload' | 'gdrive' | 'twitch';
  compile_mode?: boolean;
}

export type AspectRatioOption = '9:16' | '1:1' | '4:3' | '16:9' | '16:9_landscape';
export type BackgroundStyle = 'black' | 'blurred';
export type CaptionStyle = 
  | 'viral_pop' 
  | 'beast_punch' 
  | 'cyber_violet' 
  | 'fire_red' 
  | 'electric_cyan' 
  | 'golden_aura' 
  | 'clean_minimal' 
  | 'none';
export type CaptionFont =
  | 'Outfit'
  | 'Montserrat'
  | 'Inter'
  | 'Impact'
  | 'Bebas Neue'
  | 'Anton'
  | 'Poppins'
  | 'Arial Black'
  | 'Space Grotesk'
  | 'Hanken Grotesk'
  | 'DM Serif Display'
  | 'Abril Fatface'
  | 'Bangers'
  | 'Permanent Marker'
  | 'Pacifico'
  | 'Lobster'
  | 'Caveat Brush'
  | 'Staatliches'
  | 'Black Ops One'
  | 'Londrina Solid'
  | 'Hammersmith One'
  | 'Secular One'
  | (string & {});
export type TitlePosition = 'auto' | 'safe_zone' | 'middle' | 'none';
export type TitleDurationOption = 'entire' | '3s' | '5s' | '10s';
export type TitleAnimationOption =
  | 'none'
  | 'pop_bounce'
  | 'slide_up'
  | 'zoom_impact'
  | 'neon_pulse'
  | 'type_reveal'
  | 'fade_clean'
  | 'concat_pop'
  | 'concat_bounce'
  | 'concat_rise'
  | 'concat_fade'
  | 'concat_slam'
  | 'concat_plate';
export type TitleBoxStyleOption = 'none' | 'pill' | 'highlight_box' | 'neon_bar' | 'quote_card';
export type SubtitlePositionMode = 'bottom' | 'center';
export type StreamerPreset = 'none' | 'split_top_cam' | 'pip_corner' | 'dual_face';
export type FacecamPosition = 'auto' | 'bottom_right' | 'top_right' | 'bottom_left' | 'top_left' | 'center' | 'left' | 'right';
export type FontSizeOption = 'small' | 'medium' | 'big' | 'custom';
export type TextCaseOption = 'uppercase' | 'capitalize' | 'lowercase';
export type HardwareAccelOption = 'auto' | 'nvenc' | 'amf' | 'qsv' | 'cpu' | 'browser_wasm' | 'client_gpu';

export interface FontItem {
  name: string;
  is_custom: boolean;
  filename?: string | null;
  url?: string | null;
}

export interface HardwareAccelInfo {
  status: string;
  active_default: string;
  recommended: string;
  gpu_name?: string | null;
  support: {
    nvenc: boolean;
    amf: boolean;
    qsv: boolean;
    cpu: boolean;
    recommended: string;
    gpu_name?: string | null;
  };
  options: Array<{
    id: HardwareAccelOption;
    label: string;
    sub: string;
    available: boolean;
  }>;
}

export type VideoEffectPresetId =
  | 'none'
  | 'cinematic'
  | 'vintage'
  | 'bw_noir'
  | 'warm_sunset'
  | 'cool_teal'
  | 'cyberpunk'
  | 'golden_hour'
  | 'vivid_pop'
  | 'dreamy_soft'
  | 'retro_vhs'
  | 'high_contrast';

export interface VideoEffectsConfig {
  enabled: boolean;
  preset: VideoEffectPresetId;
  brightness: number; // -0.4 to 0.4
  contrast: number;   // 0.5 to 2.0
  saturation: number; // 0 to 2.5
  hue: number;        // -180 to 180
  blur: number;       // 0 to 12
  sharpen: number;    // 0 to 2.0
  vignette: number;   // 0 to 100
  grain: number;      // 0 to 100
  sepia: number;      // 0 to 100
  invert: boolean;
  mirror: boolean;
  customFilter: string; // validated against filters.rs allowlist
}

export interface RenderSettings {
  renderEngine?: 'server' | 'client';
  aspectRatio: AspectRatioOption;
  backgroundStyle: BackgroundStyle;
  enableFaceTracking: boolean;
  streamerPreset: StreamerPreset;
  facecamPosition?: FacecamPosition;
  faceBox?: { found?: boolean; cx: number; cy: number; w?: number; h?: number; type?: string };
  titleText?: string;
  titlePrefix?: string;
  titleSuffix?: string;
  fileNamePrefix?: string;
  fileNameSuffix?: string;
  titlePosition: TitlePosition;
  titleDuration?: TitleDurationOption;
  titleFont?: CaptionFont;
  titleFontSize?: FontSizeOption;
  titleFontSizePx?: number;
  titleTextCase?: TextCaseOption;
  subtitlesEnabled?: boolean;
  captionStyle: CaptionStyle;
  captionFont: CaptionFont;
  arabicFont?: string;
  fontSize: FontSizeOption;
  fontSizePx?: number;
  textCase: TextCaseOption;
  titleYPercent?: number;
  titleXPercent?: number;
  cropXPercent?: number;
  subtitleYPercent?: number;
  subtitleOffsetSeconds?: number;
  subtitleSource?: 'whisper' | 'captions';
  subtitlePositionMode?: SubtitlePositionMode;
  subtitleCenterYPercent?: number;
  selectedClips: ViralClip[];
  // Background Music
  bgmEnabled?: boolean;
  bgmFilePath?: string;
  bgmFileName?: string;
  bgmVolume?: number; // 0 to 100%
  bgmStartOffset?: number; // seconds from start of audio track
  // Hook SFX
  hookSfxEnabled?: boolean;
  hookSfxFilePath?: string;
  hookSfxFileName?: string;
  hookSfxVolume?: number; // 0 to 150%
  // Raw Audio / Voice Boost
  originalAudioVolume?: number; // 0 to 200%
  // Watermark
  watermarkEnabled?: boolean;
  watermarkType?: 'image' | 'text';
  watermarkFilePath?: string;
  watermarkUrl?: string;
  watermarkText?: string;
  watermarkSize?: number; // 5 to 50%
  watermarkOpacity?: number; // 10 to 100%
  watermarkX?: number; // 0 to 100%
  watermarkY?: number; // 0 to 100%
  // Hardware Acceleration / Video Encoder
  hardwareAccel?: HardwareAccelOption;
  // Multi-Segment Merged Highlight Video
  renderMode?: 'separate' | 'merged';
  compilationTitle?: string;
  // User-edited custom subtitle cues
  customCues?: SubtitleCue[];
  // CapCut-style Title Animation Mode
  titleAnimation?: TitleAnimationOption;
  titleAccentColor?: string;
  titleBoxStyle?: TitleBoxStyleOption;
  titleBoxScale?: number;
  titleAnimDurationSec?: number;
  titleLetterSpacing?: number;
  titleLineHeight?: number;
  titlePaddingScale?: number;
  titleMaxWidthPct?: number;
  disableSeo?: boolean;
  // Low-RAM / No-GPU Optimization Mode (720p, 24fps, 3.8 Mbps, ultrafast CPU)
  lowRamMode?: boolean;
  // Video Effects (strictly above video, below frame/subtitle/title/watermark)
  videoEffects?: VideoEffectsConfig;
  // Creator / Quote Frame Template Overlay
  frameConfig?: {
    templateId: 'none' | 'emerald_gold' | 'royal_navy' | 'obsidian_cyan' | 'warm_cream' | 'crimson_luxe' | 'bottom_fade' | 'desk_monitor';
    scriptLabel: string;
    speakerText: string;
    bottomCenterImageUrl: string;
    bottomCenterImageSize: number;
    watermarkLabel: string;
    showWatermarkPill: boolean;
    topLogoEnabled?: boolean;
    topLogoSizePct?: number;
    topLogoXPercent?: number;
    topLogoYPercent?: number;
    customStickerUrl?: string;
    customStickerPath?: string;
    customStickerName?: string;
  };
}

export type RenderStepKey = 'fetch_source' | 'slice_clip' | 'prep_assets' | 'rendering_gpu' | 'finalizing';

export interface SourcePrepProgress {
  status: 'idle' | 'checking' | 'downloading' | 'ready' | 'error';
  video_id?: string;
  progress_percent: number;
  downloaded?: string;
  total?: string;
  speed?: string;
  eta?: string;
  detail?: string;
  error_message?: string;
}

export interface RenderClipStatus {
  clip_index: number;
  title: string;
  base_title?: string;
  status: 'pending' | 'downloading' | 'transcribing' | 'tracking' | 'rendering' | 'completed' | 'error' | 'cancelled';
  progress_percent: number;
  // Step-by-step pipeline tracking
  current_step?: number;         // 1, 2, 3, or 4
  total_steps?: number;          // Default: 4
  step_key?: RenderStepKey;
  step_name?: string;
  step_progress?: number;        // Sub-progress 0 - 100%
  step_detail?: string;          // Informative live ticker message
  elapsed_sec?: number;
  eta_sec?: number;
  download_url?: string;
  error_message?: string;
  error?: string;
}

export interface BatchRenderProgress {
  batch_id: string;
  total_clips: number;
  current_clip_index: number;
  overall_status: 'running' | 'completed' | 'error' | 'cancelled' | 'cancelling';
  zip_url?: string;
  error_message?: string;
  warning_message?: string;
  source_prep?: SourcePrepProgress;
  clips: RenderClipStatus[];
}

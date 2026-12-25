import React from 'react';
import type { VideoEffectPresetId, VideoEffectsConfig } from '../types';

export interface VideoEffectPresetMeta {
  id: VideoEffectPresetId;
  name: string;
  swatch: string;
  css: string;
  vignetteOpacity?: number;
  grainOpacity?: number;
  tint?: string;
}

// Sorted safe filter allowlist ported from filters.rs (for instant client-side validation)
export const ALLOWED_FFMPEG_FILTERS: readonly string[] = [
  'acompressor', 'acontrast', 'acrusher', 'adeclick', 'adeclip', 'adelay', 'adenorm', 'aecho',
  'aemphasis', 'aexciter', 'afade', 'afftdn', 'aformat', 'afreqshift', 'agate', 'alimiter',
  'allpass', 'anlmdn', 'apad', 'aphaser', 'aphaseshift', 'apulsator', 'aresample', 'asetrate',
  'asoftclip', 'asubboost', 'asubcut', 'asupercut', 'atempo', 'atilt', 'avgblur', 'bandpass',
  'bandreject', 'bass', 'bilateral', 'biquad', 'blend', 'boxblur', 'bs2b', 'bwdif', 'cas',
  'chorus', 'chromahold', 'chromakey', 'chromanr', 'chromashift', 'colorbalance',
  'colorchannelmixer', 'colorcontrast', 'colorcorrect', 'colorhold', 'colorize', 'colorkey',
  'colorlevels', 'colorspace', 'colortemperature', 'compand', 'compensationdelay', 'convolution',
  'crop', 'crossfeed', 'crystalizer', 'curves', 'dcshift', 'dctdnoiz', 'deband', 'deblock',
  'deesser', 'deflicker', 'dilation', 'drawbox', 'drawgrid', 'dynaudnorm', 'earwax', 'edgedetect',
  'eq', 'equalizer', 'erosion', 'exposure', 'extrastereo', 'fade', 'fftdnoiz', 'fillborders',
  'firequalizer', 'flanger', 'format', 'gblur', 'geq', 'gradfun', 'haas', 'hflip', 'highpass',
  'highshelf', 'histeq', 'hqdn3d', 'hqx', 'hstack', 'hsvhold', 'hsvkey', 'hue', 'huesaturation',
  'lagfun', 'lenscorrection', 'limiter', 'loudnorm', 'lowpass', 'lowshelf', 'lumakey', 'lut',
  'lut1d', 'lut3d', 'lutrgb', 'lutyuv', 'median', 'monochrome', 'negate', 'nlmeans', 'noise',
  'normalize', 'overlay', 'pad', 'pan', 'perspective', 'photosensitivity', 'pixelize', 'prewitt',
  'pseudocolor', 'rgbashift', 'roberts', 'rotate', 'rubberband', 'sab', 'scale', 'selectivecolor',
  'shear', 'shuffleplanes', 'smartblur', 'sobel', 'speechnorm', 'split', 'stereotools',
  'stereowiden', 'superequalizer', 'surround', 'swapuv', 'tblend', 'tile', 'tmix', 'tonemap',
  'transpose', 'treble', 'tremolo', 'unsharp', 'vaguedenoiser', 'vflip', 'vibrance', 'vibrato',
  'vignette', 'virtualbass', 'volume', 'vstack', 'xbr', 'zoompan',
];

const ALLOWED_SET = new Set(ALLOWED_FFMPEG_FILTERS);

export function validateCustomFilterClient(chain: string): { accepted: string[]; rejected: string[] } {
  const raw = (chain || '').trim();
  if (!raw) return { accepted: [], rejected: [] };
  if (/[;[\]|\n\r]/.test(raw)) return { accepted: [], rejected: [raw] };
  const accepted: string[] = [];
  const rejected: string[] = [];
  for (const part of raw.split(',')) {
    const item = part.trim();
    if (!item) continue;
    const m = item.match(/^([a-z0-9_]+)(?:=.*)?$/);
    if (!m) {
      rejected.push(item);
      continue;
    }
    if (ALLOWED_SET.has(m[1])) {
      accepted.push(item);
    } else {
      rejected.push(m[1]);
    }
  }
  return { accepted, rejected };
}

export const VIDEO_EFFECT_PRESETS: VideoEffectPresetMeta[] = [
  { id: 'none', name: 'Normal', swatch: 'linear-gradient(135deg,#334155,#0f172a)', css: '' },
  {
    id: 'cinematic',
    name: 'Cinematic',
    swatch: 'linear-gradient(135deg,#1e3a5f,#d97706)',
    css: 'contrast(1.12) saturate(0.92) brightness(0.98)',
    vignetteOpacity: 0.42,
    tint: 'rgba(14, 52, 82, 0.08)',
  },
  {
    id: 'vintage',
    name: 'Vintage',
    swatch: 'linear-gradient(135deg,#92400e,#fef3c7)',
    css: 'sepia(0.65) contrast(0.96) brightness(1.02) saturate(0.88)',
    vignetteOpacity: 0.48,
  },
  {
    id: 'bw_noir',
    name: 'B&W Noir',
    swatch: 'linear-gradient(135deg,#000000,#e2e8f0)',
    css: 'grayscale(1) contrast(1.28) brightness(0.96)',
    vignetteOpacity: 0.52,
  },
  {
    id: 'warm_sunset',
    name: 'Warm Sunset',
    swatch: 'linear-gradient(135deg,#ea580c,#fde047)',
    css: 'contrast(1.06) saturate(1.18) brightness(1.03) sepia(0.18)',
    tint: 'rgba(251, 146, 60, 0.09)',
  },
  {
    id: 'cool_teal',
    name: 'Cool Teal',
    swatch: 'linear-gradient(135deg,#0d9488,#1e3a8a)',
    css: 'contrast(1.08) saturate(1.05) hue-rotate(8deg)',
    tint: 'rgba(13, 148, 136, 0.11)',
  },
  {
    id: 'cyberpunk',
    name: 'Cyberpunk',
    swatch: 'linear-gradient(135deg,#ec4899,#06b6d4)',
    css: 'contrast(1.22) saturate(1.45) brightness(0.98)',
    vignetteOpacity: 0.35,
    tint: 'rgba(168, 85, 247, 0.12)',
  },
  {
    id: 'golden_hour',
    name: 'Golden Hour',
    swatch: 'linear-gradient(135deg,#ca8a04,#fed7aa)',
    css: 'contrast(1.05) saturate(1.22) brightness(1.04) sepia(0.24)',
  },
  {
    id: 'vivid_pop',
    name: 'Vivid Pop',
    swatch: 'linear-gradient(135deg,#ef4444,#22c55e)',
    css: 'contrast(1.14) saturate(1.35) brightness(1.02)',
  },
  {
    id: 'dreamy_soft',
    name: 'Dreamy Soft',
    swatch: 'linear-gradient(135deg,#c4b5fd,#fbcfe8)',
    css: 'contrast(0.96) brightness(1.05) saturate(1.08) blur(1px)',
  },
  {
    id: 'retro_vhs',
    name: 'Retro VHS',
    swatch: 'linear-gradient(135deg,#7c3aed,#f43f5e)',
    css: 'contrast(1.08) saturate(1.15)',
    vignetteOpacity: 0.38,
    grainOpacity: 0.22,
    tint: 'rgba(124, 58, 237, 0.08)',
  },
  {
    id: 'high_contrast',
    name: 'High Contrast',
    swatch: 'linear-gradient(135deg,#09090b,#38bdf8)',
    css: 'contrast(1.32) saturate(1.12) brightness(0.97)',
  },
];

export const DEFAULT_VIDEO_EFFECTS_CONFIG: VideoEffectsConfig = {
  enabled: true,
  preset: 'none',
  brightness: 0,
  contrast: 1,
  saturation: 1,
  hue: 0,
  blur: 0,
  sharpen: 0,
  vignette: 0,
  grain: 0,
  sepia: 0,
  invert: false,
  mirror: false,
  customFilter: '',
};

export function hasActiveVideoEffects(cfg?: VideoEffectsConfig): boolean {
  if (!cfg || cfg.enabled === false) return false;
  return (
    cfg.preset !== 'none' ||
    Math.abs(cfg.brightness) > 0.005 ||
    Math.abs(cfg.contrast - 1) > 0.005 ||
    Math.abs(cfg.saturation - 1) > 0.005 ||
    Math.abs(cfg.hue) > 0.5 ||
    cfg.blur > 0.1 ||
    cfg.sharpen > 0.05 ||
    cfg.vignette > 1 ||
    cfg.grain > 1 ||
    cfg.sepia > 1 ||
    Boolean(cfg.invert) ||
    Boolean(cfg.mirror) ||
    Boolean(cfg.customFilter?.trim())
  );
}

export function getVideoEffectCssFilter(cfg?: VideoEffectsConfig): string {
  if (!cfg || cfg.enabled === false) return 'none';
  const presetMeta = VIDEO_EFFECT_PRESETS.find((p) => p.id === cfg.preset);
  const parts: string[] = [];
  if (presetMeta?.css) parts.push(presetMeta.css);

  if (Math.abs(cfg.brightness) > 0.005) {
    parts.push(`brightness(${Math.max(0.2, 1 + cfg.brightness).toFixed(3)})`);
  }
  if (Math.abs(cfg.contrast - 1) > 0.005) {
    parts.push(`contrast(${cfg.contrast.toFixed(3)})`);
  }
  if (Math.abs(cfg.saturation - 1) > 0.005) {
    parts.push(`saturate(${cfg.saturation.toFixed(3)})`);
  }
  if (Math.abs(cfg.hue) > 0.5) {
    parts.push(`hue-rotate(${cfg.hue.toFixed(1)}deg)`);
  }
  if (cfg.sepia > 1) {
    parts.push(`sepia(${(cfg.sepia / 100).toFixed(3)})`);
  }
  if (cfg.blur > 0.1) {
    parts.push(`blur(${(cfg.blur * 0.65).toFixed(2)}px)`);
  }
  if (cfg.invert) {
    parts.push('invert(1)');
  }
  return parts.length > 0 ? parts.join(' ') : 'none';
}

export function getVideoEffectOverlayMeta(cfg?: VideoEffectsConfig): {
  vignetteAlpha: number;
  grainAlpha: number;
  tint: string | null;
} {
  if (!cfg || cfg.enabled === false) {
    return { vignetteAlpha: 0, grainAlpha: 0, tint: null };
  }
  const presetMeta = VIDEO_EFFECT_PRESETS.find((p) => p.id === cfg.preset);
  const vignetteAlpha = Math.max(presetMeta?.vignetteOpacity || 0, Math.min(0.88, (cfg.vignette || 0) / 100));
  const grainAlpha = Math.max(presetMeta?.grainOpacity || 0, Math.min(0.45, ((cfg.grain || 0) / 100) * 0.36));
  return { vignetteAlpha, grainAlpha, tint: presetMeta?.tint || null };
}

/**
 * Layer placed strictly ABOVE the video layer (zIndex: 8),
 * and strictly BELOW FrameTemplateOverlay (zIndex: 30+), subtitles, title & watermark.
 */
export const VideoEffectsOverlay: React.FC<{ config: VideoEffectsConfig }> = ({ config }) => {
  const { vignetteAlpha, grainAlpha, tint } = getVideoEffectOverlayMeta(config);
  if (vignetteAlpha <= 0 && grainAlpha <= 0 && !tint) return null;

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 8,
        overflow: 'hidden',
      }}
    >
      {tint && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: tint,
            mixBlendMode: 'screen',
          }}
        />
      )}
      {grainAlpha > 0 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            opacity: grainAlpha,
            backgroundImage:
              'repeating-radial-gradient(circle at 17% 32%, rgba(255,255,255,0.22) 0, rgba(0,0,0,0.22) 1px, transparent 2px)',
            backgroundSize: '3px 3px',
            mixBlendMode: 'overlay',
          }}
        />
      )}
      {vignetteAlpha > 0 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: `radial-gradient(ellipse at center, rgba(0,0,0,0) 44%, rgba(0,0,0,${vignetteAlpha.toFixed(2)}) 100%)`,
          }}
        />
      )}
    </div>
  );
};

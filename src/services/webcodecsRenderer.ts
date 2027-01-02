import { Muxer, ArrayBufferTarget } from 'mp4-muxer';
import { CAPTION_STYLE_CONFIG, applyLetterCase, getFontWeightForFamily, getFontFamilyWithFallback, wrapTitleSmart, hasArabicText } from './captionUtils';
import type { CaptionChunk } from './captionUtils';
import type { CaptionStyle, SubtitlePositionMode, TitleAnimationOption, TitleBoxStyleOption, VideoEffectsConfig } from '../types';
import { FRAME_TEMPLATE_THEMES, type FrameTemplateConfig } from '../components/FrameTemplateOverlay';
import { getVideoEffectCssFilter, getVideoEffectOverlayMeta, hasActiveVideoEffects } from '../components/VideoEffectsOverlay';
import { detectFaceClientSide } from '../utils/clientFaceDetector';
import { mixClientAudioTracks, resolveMediaAssetUrl } from './clientAudioMixer';

export interface WebCodecsRenderOptions {
  videoSourceUrl: string;
  startTime?: number;
  endTime?: number;
  clipTimeOffset?: number; // Time offset when source is pre-trimmed
  aspectRatio: '9:16' | '1:1' | '16:9' | '4:5' | '4:3' | '16:9_landscape';
  backgroundStyle: 'blur' | 'black' | 'fit' | 'crop' | 'blurred';
  // Title
  titleText?: string;
  titleYPercent?: number;
  titleXPercent?: number;
  titleFont?: string;
  titleDuration?: 'entire' | '3s' | '5s' | '10s';
  titleFontSizePx?: number;
  titleAnimation?: TitleAnimationOption;
  titleAccentColor?: string;
  titleBoxStyle?: TitleBoxStyleOption;
  titleBoxScale?: number;
  titleAnimDurationSec?: number;
  titleLetterSpacing?: number;
  titleLineHeight?: number;
  titlePaddingScale?: number;
  titleMaxWidthPct?: number;
  // Frame Template Overlay
  frameConfig?: FrameTemplateConfig;
  // Video Effects (strictly above video, below frame/subtitle/title/watermark)
  videoEffects?: VideoEffectsConfig;
  // Subtitles
  subtitlesEnabled?: boolean;
  captionChunks?: CaptionChunk[];
  captionStyle?: CaptionStyle | string;
  captionFont?: string;
  arabicFont?: string;
  fontSizePx?: number;
  textCase?: string;
  subtitleYPercent?: number;
  subtitleOffsetSeconds?: number;
  subtitlePositionMode?: SubtitlePositionMode;
  subtitleCenterYPercent?: number;
  // Streamer & Facecam
  streamerPreset?: 'none' | 'split_top_cam' | 'pip_corner' | 'dual_face';
  facecamPosition?: string;
  faceBox?: { found?: boolean; cx: number; cy: number; w?: number; h?: number };
  cropXPercent?: number;
  // Watermark
  watermarkEnabled?: boolean;
  watermarkType?: 'image' | 'text';
  watermarkUrl?: string;
  watermarkText?: string;
  watermarkSize?: number;
  watermarkOpacity?: number;
  watermarkX?: number;
  watermarkY?: number;
  // Audio Mixing (Original Volume, BGM, Hook SFX)
  originalAudioVolume?: number;
  bgmEnabled?: boolean;
  bgmUrl?: string;
  bgmVolume?: number;
  bgmStartOffset?: number;
  hookSfxEnabled?: boolean;
  hookSfxUrl?: string;
  hookSfxVolume?: number;
  // General
  fileName?: string;
  lowRamMode?: boolean;
  onProgress?: (percent: number, stage: string, meta?: { frameIndex?: number; totalFrames?: number; fps?: number; etaSec?: number }) => void;
}

/**
 * Checks if the user's browser environment supports native WebCodecs hardware encoding.
 */
export function isWebCodecsGpuSupported(): boolean {
  return typeof window !== 'undefined' &&
    typeof (window as any).VideoEncoder === 'function' &&
    typeof (window as any).VideoFrame === 'function';
}

/**
 * Detects the client's GPU renderer information via WebGL (synchronous fallback).
 * Uses high-performance power preference to ensure discrete GPUs are selected.
 */
export function getClientGpuName(): string {
  try {
    const canvas = document.createElement('canvas');
    const glOptions = { powerPreference: 'high-performance' as const, failIfMajorPerformanceCaveat: false };
    const gl = canvas.getContext('webgl2', glOptions) ||
      canvas.getContext('webgl', glOptions) ||
      canvas.getContext('experimental-webgl2', glOptions) ||
      canvas.getContext('webgl2') ||
      canvas.getContext('webgl');
    if (!gl) return 'Browser GPU';
    const debugInfo = (gl as any).getExtension('WEBGL_debug_renderer_info');
    if (debugInfo) {
      const renderer = (gl as any).getParameter(debugInfo.UNMASKED_RENDERER_WEBGL);
      if (renderer) return cleanGpuName(renderer);
    }
    const stdRenderer = (gl as any).getParameter((gl as any).RENDERER);
    if (stdRenderer) return cleanGpuName(stdRenderer);
    return 'Client Hardware GPU';
  } catch {
    return 'Client Hardware GPU';
  }
}

/**
 * Asynchronously detects the precise client GPU using WebGPU (Chrome 113+, Edge)
 * or high-performance WebGL. Accurately identifies discrete GPUs like NVIDIA RTX.
 */
export async function detectClientGpuAccurate(): Promise<string> {
  if (typeof navigator !== 'undefined' && 'gpu' in navigator && (navigator as any).gpu) {
    try {
      const gpu = (navigator as any).gpu;
      const adapter = await gpu.requestAdapter({ powerPreference: 'high-performance' });
      if (adapter) {
        if (typeof (adapter as any).requestAdapterInfo === 'function') {
          const info = await (adapter as any).requestAdapterInfo();
          if (info?.description) return cleanGpuName(info.description);
          if (info?.device) return cleanGpuName(info.device);
        }
        const info = (adapter as any).info;
        if (info?.description) return cleanGpuName(info.description);
        if (info?.device) return cleanGpuName(info.device);
        if (info?.architecture) return cleanGpuName(info.architecture);
      }
    } catch {
      // Fallback to WebGL
    }
  }
  return getClientGpuName();
}

export function cleanGpuName(raw: string): string {
  if (!raw) return 'Hardware GPU';

  // 1. Check for NVIDIA pattern
  const nvidiaMatch = raw.match(/(?:NVIDIA\s+)?(GeForce\s+(?:RTX|GTX|GT|MX)\s+[A-Za-z0-9\s]+?)(?=\s+(?:\(0x|Direct3D|vs_|ps_|OpenGL|Vulkan|\)|$|,))/i);
  if (nvidiaMatch) {
    const model = nvidiaMatch[1].replace(/\s*\([0-9a-fxX]+\)/gi, '').trim();
    return `NVIDIA ${model.replace(/^GeForce/i, 'GeForce')}`;
  }

  // 2. Check for AMD / Radeon pattern
  const amdMatch = raw.match(/(?:AMD\s+)?(Radeon\s+(?:RX|PRO|Vega|\(TM\))?\s*[A-Za-z0-9\s]+?)(?=\s+(?:\(0x|Direct3D|vs_|ps_|OpenGL|Vulkan|\)|$|,))/i);
  if (amdMatch) {
    const model = amdMatch[1].replace(/\s*\([0-9a-fxX]+\)/gi, '').trim();
    return `AMD ${model.replace(/^Radeon/i, 'Radeon')}`;
  }

  // 3. Check for Intel Arc / Iris / UHD
  const intelMatch = raw.match(/(Intel(?:\(R\))?\s+(?:Arc\s+[A-Za-z0-9]+|Iris(?:\(R\))?\s+[A-Za-z0-9\s]+|UHD\s+Graphics(?:\s+[A-Za-z0-9]+)?))/i);
  if (intelMatch) {
    return intelMatch[1].replace(/\(R\)/gi, '').replace(/\s*\([0-9a-fxX]+\)/gi, '').replace(/\s+/g, ' ').trim();
  }

  // 4. Check for Apple Silicon (M1/M2/M3/M4)
  const appleMatch = raw.match(/(Apple\s+M\d+(?:\s+(?:Pro|Max|Ultra))?)/i);
  if (appleMatch) {
    return appleMatch[1].trim();
  }

  // 5. General fallback cleaning
  let clean = raw.replace(/^ANGLE\s*\(/i, '').replace(/\)$/, '');
  const parts = clean.split(',');
  if (parts.length > 1) {
    clean = parts[1].trim();
  }
  clean = clean.replace(/\s*\([0-9a-fxX]+\)/gi, '');
  clean = clean.split(' Direct3D')[0].split(' vs_')[0].split(' OpenGL')[0].split(' Vulkan')[0].split(' D3D')[0].trim();
  return clean || 'Hardware GPU';
}

/**
 * Draws the title overlay onto the canvas frame.
 */
function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

/**
 * Draws the Creator / Quote Frame Template Overlay onto the canvas frame
 * with exact parity to FrameTemplateOverlay.tsx.
 */
function drawFrameTemplateOnCanvas(
  ctx: CanvasRenderingContext2D,
  frameConfig: FrameTemplateConfig | undefined,
  loadedLogoImg: HTMLImageElement | null,
  canvasWidth: number,
  canvasHeight: number,
  aspectRatio: string = '9:16'
) {
  if (!frameConfig || !frameConfig.templateId || frameConfig.templateId === 'none') return;

  const theme =
    FRAME_TEMPLATE_THEMES.find(t => t.id === frameConfig.templateId) ||
    FRAME_TEMPLATE_THEMES[1];

  const sx = canvasWidth / 1080;
  const sy = canvasHeight / 1920;
  const u = canvasWidth / 270; // matches FrameTemplateOverlay base scale

  const arNorm = (aspectRatio || '9:16').toLowerCase();
  const lbBounds =
    arNorm === '1:1'
      ? { top: 420, bottom: 1500 }
      : arNorm === '4:3'
        ? { top: 555, bottom: 1365 }
        : arNorm === '16:9'
          ? { top: 656, bottom: 1264 }
          : null;
  const barStroke = theme.id === 'bottom_fade' ? 'rgba(255,255,255,0.65)' : theme.accent;

  ctx.save();
  if (lbBounds) {
    // Rounded Card Studio Frame with Geometric 8-Point Star Pattern for 1:1, 4:3, 16:9 letterbox
    const { top: t, bottom: b } = lbBounds;
    const insetX = 32;
    const winW = 1080 - insetX * 2;
    const winH = b - t;
    const rad = 46;
    const bgTop = theme.id === 'bottom_fade' ? '#070a10' : theme.primary;
    const bgBot = theme.id === 'bottom_fade' ? '#020408' : theme.primaryDark;
    const patColor = theme.id === 'warm_cream' ? 'rgba(140, 69, 32, 0.11)' : 'rgba(255, 255, 255, 0.06)';

    // Draw outer frame onto offscreen canvas and punch out rounded video window
    const off = document.createElement('canvas');
    off.width = canvasWidth;
    off.height = canvasHeight;
    const octx = off.getContext('2d');
    if (octx) {
      octx.scale(sx, sy);
      const grad = octx.createLinearGradient(0, 0, 0, 1920);
      grad.addColorStop(0, bgTop);
      grad.addColorStop(0.5, bgBot);
      grad.addColorStop(1, bgTop);
      octx.fillStyle = grad;
      octx.fillRect(0, 0, 1080, 1920);

      // Subtle Islamic 8-point star geometric pattern
      octx.strokeStyle = patColor;
      octx.lineWidth = 1.4;
      for (let py = 0; py < 1920; py += 120) {
        for (let px = 0; px < 1080; px += 120) {
          octx.strokeRect(px + 28, py + 28, 64, 64);
          octx.save();
          octx.translate(px + 60, py + 60);
          octx.rotate(Math.PI / 4);
          octx.strokeRect(-32, -32, 64, 64);
          octx.restore();
          octx.beginPath();
          octx.arc(px + 60, py + 60, 46, 0, Math.PI * 2);
          octx.stroke();
        }
      }

      // Punch out transparent rounded video window
      octx.globalCompositeOperation = 'destination-out';
      drawRoundedRectPath(octx, insetX, t, winW, winH, rad);
      octx.fillStyle = '#000';
      octx.fill();

      // Draw masked studio background onto main canvas
      ctx.drawImage(off, 0, 0);
    }

    // Crisp rounded accent border hugging the video card
    ctx.save();
    ctx.scale(sx, sy);
    drawRoundedRectPath(ctx, insetX, t, winW, winH, rad);
    ctx.strokeStyle = barStroke;
    ctx.lineWidth = 5.5;
    ctx.stroke();
    ctx.restore();
  } else if (frameConfig.templateId === 'bottom_fade') {
    // Smooth vertical black gradient fade rising from the bottom to 50% height
    const grad = ctx.createLinearGradient(0, canvasHeight, 0, canvasHeight * 0.5);
    grad.addColorStop(0.0, 'rgba(0,0,0,0.96)');
    grad.addColorStop(0.28, 'rgba(0,0,0,0.88)');
    grad.addColorStop(0.56, 'rgba(0,0,0,0.55)');
    grad.addColorStop(0.80, 'rgba(0,0,0,0.18)');
    grad.addColorStop(1.0, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, canvasHeight * 0.5, canvasWidth, canvasHeight * 0.5);
  } else {
    // Curved top & lowered slim bottom ribbons (exact paths from FrameTemplateOverlay.tsx)
    ctx.save();
    ctx.scale(sx, sy);

    const drawPath = (d: string, fill: string, alpha: number = 1) => {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = fill;
      ctx.fill(new Path2D(d));
    };

    // Top ribbons (lowered slightly for top-right animated logo)
    drawPath('M 0,0 L 1080,0 L 1080,165 Q 680,45 0,92 Z', theme.accent, 0.92);
    drawPath('M 0,0 L 1080,0 L 1080,132 Q 640,22 0,58 Z', theme.accentDark, 0.55);
    drawPath('M 420,0 L 1080,0 L 1080,255 Q 820,125 420,0 Z', theme.primary, 1);

    // Lowered & slimmer bottom ribbons
    drawPath('M 0,1688 Q 520,1800 1080,1706 L 1080,1920 L 0,1920 Z', theme.accentDark, 0.95);
    drawPath('M 0,1712 Q 520,1828 1080,1732 L 1080,1920 L 0,1920 Z', theme.accent, 1);
    drawPath('M 0,1752 Q 540,1858 1080,1770 L 1080,1920 L 0,1920 Z', theme.primary, 1);
    drawPath('M 0,1805 Q 540,1892 1080,1818 L 1080,1920 L 0,1920 Z', theme.primaryDark, 0.6);

    ctx.restore();
  }

  if (arNorm === '16:9_landscape') {
    ctx.save();
    ctx.scale(canvasWidth / 1920, canvasHeight / 1080);
    const m = 34;
    const len = 76;
    ctx.strokeStyle = barStroke;
    ctx.globalAlpha = 0.48;
    ctx.lineWidth = 2.5;
    drawRoundedRectPath(ctx, 20, 20, 1880, 1040, 10);
    ctx.stroke();
    ctx.globalAlpha = 0.92;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(m, m + len); ctx.lineTo(m, m); ctx.lineTo(m + len, m);
    ctx.moveTo(1920 - m - len, m); ctx.lineTo(1920 - m, m); ctx.lineTo(1920 - m, m + len);
    ctx.moveTo(m, 1080 - m - len); ctx.lineTo(m, 1080 - m); ctx.lineTo(m + len, 1080 - m);
    ctx.moveTo(1920 - m - len, 1080 - m); ctx.lineTo(1920 - m, 1080 - m); ctx.lineTo(1920 - m, 1080 - m - len);
    ctx.stroke();
    ctx.restore();
  }

  // Optional middle watermark pill ("PROPERTY OF | ...")
  if (frameConfig.showWatermarkPill && frameConfig.watermarkLabel.trim()) {
    const wmFontPx = Math.round(8.5 * u);
    ctx.save();
    ctx.font = `800 ${wmFontPx}px Outfit, Inter, sans-serif`;
    const leftTxt = 'PROPERTY OF';
    const rightTxt = frameConfig.watermarkLabel.trim().toUpperCase();
    const padX = 6 * u;
    const h = wmFontPx + 6 * u;
    const lw = ctx.measureText(leftTxt).width + padX * 2;
    const rw = ctx.measureText(rightTxt).width + padX * 2;
    const totalW = lw + rw;
    const startX = (canvasWidth - totalW) / 2;
    const startY = canvasHeight * 0.49 - h / 2;

    drawRoundedRectPath(ctx, startX, startY, totalW, h, 5 * u);
    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fillRect(startX, startY, lw, h);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(startX + lw, startY, rw, h);
    ctx.restore();

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#111827';
    ctx.fillText(leftTxt, startX + lw / 2, startY + h / 2 + 1);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(rightTxt, startX + lw + rw / 2, startY + h / 2 + 1);
    ctx.restore();
  }

  // Speaker Name Pill (centered gold badge straddling bottom border for 1:1, 4:3, 16:9; bottom-left pill+script for 9:16/landscape)
  if (lbBounds) {
    if (frameConfig.templateId !== 'bottom_fade' && frameConfig.speakerText.trim()) {
      const pillFontPx = Math.round(9.5 * u);
      const pillText = `- ${frameConfig.speakerText.trim().toUpperCase()} -`;
      ctx.save();
      ctx.font = `800 ${pillFontPx}px Outfit, Poppins, sans-serif`;
      const padX = 14 * u;
      const padY = 4.5 * u;
      const maxPillW = canvasWidth * 0.8;
      const textW = Math.min(ctx.measureText(pillText).width, maxPillW - padX * 2);
      const pillW = textW + padX * 2;
      const pillH = pillFontPx + padY * 2;
      const pillX = (canvasWidth - pillW) / 2;
      const pillY = lbBounds.bottom * sy - pillH / 2;

      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = 14 * u * 0.5;
      ctx.shadowOffsetY = 4 * u * 0.4;
      drawRoundedRectPath(ctx, pillX, pillY, pillW, pillH, pillH / 2);
      ctx.fillStyle = theme.accent;
      ctx.fill();

      ctx.shadowColor = 'transparent';
      ctx.lineWidth = Math.max(2, 1.4 * u);
      ctx.strokeStyle = theme.primaryDark;
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pillText, canvasWidth / 2, pillY + pillH / 2 + 1, maxPillW - padX * 2);
      ctx.restore();
    }
  } else {
    const speakerBottomPx = canvasHeight * 0.066;
    if (frameConfig.templateId !== 'bottom_fade' && frameConfig.speakerText.trim()) {
      const pillFontPx = Math.round(8.5 * u);
      const pillText = frameConfig.speakerText.trim().toUpperCase();
      ctx.save();
      ctx.font = `700 ${pillFontPx}px Outfit, Poppins, sans-serif`;
      const maxPillW = canvasWidth * 0.72;
      const padX = 10 * u;
      const padY = 3.5 * u;
      const textW = Math.min(ctx.measureText(pillText).width, maxPillW - padX * 2);
      const pillW = textW + padX * 2;
      const pillH = pillFontPx + padY * 2;
      const pillX = canvasWidth * 0.05;
      const pillY = canvasHeight - speakerBottomPx - pillH;

      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = 10 * u * 0.5;
      ctx.shadowOffsetY = 3 * u * 0.4;
      drawRoundedRectPath(ctx, pillX, pillY, pillW, pillH, pillH / 2);
      ctx.fillStyle = theme.primary;
      ctx.fill();

      ctx.shadowColor = 'transparent';
      ctx.lineWidth = Math.max(2, 1.4 * u);
      ctx.strokeStyle = theme.accent;
      ctx.stroke();

      ctx.fillStyle = theme.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(pillText, pillX + padX, pillY + pillH / 2 + 1, maxPillW - padX * 2);
      ctx.restore();
    }

    // Bottom-left Brush Script Accent Label (hidden on bottom_fade gradient template)
    if (frameConfig.templateId !== 'bottom_fade' && frameConfig.scriptLabel.trim()) {
      const scriptFontPx = Math.round(21 * u);
      ctx.save();
      const x = canvasWidth * 0.06;
      const y = canvasHeight - canvasHeight * 0.119;
      ctx.translate(x, y);
      ctx.rotate((-3 * Math.PI) / 180);
      ctx.font = `400 ${scriptFontPx}px Yellowtail, Pacifico, cursive`;
      ctx.fillStyle = theme.scriptColor;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.shadowColor = 'rgba(0,0,0,0.55)';
      ctx.shadowBlur = 8 * u * 0.5;
      ctx.shadowOffsetY = 2 * u * 0.4;
      ctx.fillText(frameConfig.scriptLabel.trim(), 0, 0);
      ctx.restore();
    }
  }

  // Bottom-center uploaded logo image
  if (loadedLogoImg) {
    const logoH = Math.max(12, Math.round((frameConfig.bottomCenterImageSize || 28) * u));
    const aspect = loadedLogoImg.width / Math.max(1, loadedLogoImg.height);
    let logoW = logoH * aspect;
    const maxW = canvasWidth * 0.65;
    let finalH = logoH;
    if (logoW > maxW) {
      logoW = maxW;
      finalH = logoW / aspect;
    }
    const lx = (canvasWidth - logoW) / 2;
    const ly = canvasHeight - canvasHeight * 0.013 - finalH;
    ctx.drawImage(loadedLogoImg, lx, ly, logoW, finalH);
  }

  ctx.restore();
}

function drawTitleOnCanvas(
  ctx: CanvasRenderingContext2D,
  titleText: string | undefined,
  canvasWidth: number,
  canvasHeight: number,
  yPercent: number = 15,
  titleFont: string = 'Outfit',
  baseFontSizePx: number = 75,
  titleDuration: string = 'entire',
  elapsedSec: number = 0,
  opts?: {
    xPercent?: number;
    animation?: TitleAnimationOption;
    accentColor?: string;
    boxStyle?: TitleBoxStyleOption;
    boxScale?: number;
    animDurationSec?: number;
    letterSpacingEm?: number;
    lineHeightMult?: number;
    paddingScale?: number;
    maxWidthPct?: number;
  }
) {
  if (!titleText || !titleText.trim()) return;
  if (titleDuration === '3s' && elapsedSec > 3.0) return;
  if (titleDuration === '5s' && elapsedSec > 5.0) return;
  if (titleDuration === '10s' && elapsedSec > 10.0) return;

  const anim = opts?.animation || 'none';
  const boxStyle = opts?.boxStyle || 'none';
  const accent = opts?.accentColor || '#00F0FF';
  const boxScale = opts?.boxScale ?? 1.0;
  const xPercent = opts?.xPercent ?? 50.0;
  const animDur = Math.max(0.2, opts?.animDurationSec ?? 0.55);
  const letterSpacingEm = opts?.letterSpacingEm ?? 0.02;
  const lineHeightMult = opts?.lineHeightMult ?? 1.12;
  const paddingScale = opts?.paddingScale ?? 1.0;
  const maxWidthPct = opts?.maxWidthPct ?? 88;

  const scaleFactor = canvasWidth / 1080;
  let fontSize = Math.max(20, Math.round(baseFontSizePx * scaleFactor));

  const { formatted } = wrapTitleSmart(titleText);
  const lines = formatted.split('\n').map(l => l.trim()).filter(Boolean);
  if (!lines.length) return;

  const effectiveFontFamily = boxStyle === 'quote_card'
    ? "'Archivo Black', Montserrat, sans-serif"
    : getFontFamilyWithFallback(titleFont);
  const fontWeight = boxStyle === 'quote_card' ? '400' : getFontWeightForFamily(titleFont);

  const hasBox = boxStyle !== 'none';
  const maxAllowedW = canvasWidth * (maxWidthPct / 100) * (hasBox ? 0.88 : 0.96);

  ctx.save();
  ctx.font = `${fontWeight} ${fontSize}px ${effectiveFontFamily}`;
  if ('letterSpacing' in ctx) {
    (ctx as any).letterSpacing = `${letterSpacingEm}em`;
  }

  let maxLineW = 0;
  for (const line of lines) {
    const w = ctx.measureText(line).width;
    if (w > maxLineW) maxLineW = w;
  }
  if (maxLineW > maxAllowedW && maxLineW > 0) {
    fontSize = Math.max(18, Math.round(fontSize * (maxAllowedW / maxLineW)));
    ctx.font = `${fontWeight} ${fontSize}px ${effectiveFontFamily}`;
    maxLineW = 0;
    for (const line of lines) {
      const w = ctx.measureText(line).width;
      if (w > maxLineW) maxLineW = w;
    }
  }

  const lineH = fontSize * lineHeightMult;
  const textBlockH = lines.length * lineH;

  // Box padding scaled proportionally to fontSize & user's paddingScale
  const isHighlight = boxStyle === 'highlight_box';
  const isPill = boxStyle === 'pill';
  const isNeonBar = boxStyle === 'neon_bar';
  const isQuoteCard = boxStyle === 'quote_card';

  const padX = isQuoteCard
    ? fontSize * 0.75 * paddingScale
    : hasBox
      ? fontSize * 0.48 * paddingScale
      : 4 * scaleFactor;
  const padTop = isQuoteCard
    ? fontSize * 0.45 * paddingScale
    : hasBox
      ? fontSize * 0.24 * paddingScale
      : 0;
  const padBot = isQuoteCard
    ? fontSize * 0.58 * paddingScale
    : hasBox
      ? fontSize * 0.24 * paddingScale
      : 0;

  const boxW = maxLineW + padX * 2;
  const boxH = textBlockH + padTop + padBot;

  // Animation progress (0 -> 1 over animDur)
  const p = Math.max(0, Math.min(1, elapsedSec / animDur));
  let animAlpha = 1;
  let animScale = 1;
  let animOffsetY = 0;
  let wipeFraction = 1;

  if (anim === 'pop_bounce') {
    animAlpha = Math.min(1, p * 2.5);
    if (p < 0.48) {
      animScale = 0.25 + (1.16 - 0.25) * (p / 0.48);
    } else if (p < 0.76) {
      animScale = 1.16 + (0.95 - 1.16) * ((p - 0.48) / 0.28);
    } else {
      animScale = 0.95 + (1.0 - 0.95) * ((p - 0.76) / 0.24);
    }
  } else if (anim === 'slide_up') {
    const ease = 1 - Math.pow(1 - p, 3);
    animAlpha = ease;
    animOffsetY = (1 - ease) * 90 * scaleFactor;
  } else if (anim === 'zoom_impact') {
    animAlpha = Math.min(1, p * 2.8);
    if (p < 0.55) {
      animScale = 2.1 + (0.94 - 2.1) * (p / 0.55);
    } else {
      animScale = 0.94 + (1.0 - 0.94) * ((p - 0.55) / 0.45);
    }
  } else if (anim === 'type_reveal') {
    wipeFraction = p;
    animAlpha = 0.4 + 0.6 * Math.min(1, p * 2);
  } else if (anim === 'fade_clean') {
    animAlpha = p;
    animOffsetY = (1 - p) * 10 * scaleFactor;
  }

  // Anchor at (centerX, anchorTopY) matching preview's left:0 width:100% translateX(x-50%) transformOrigin:center top
  const centerX = canvasWidth * (xPercent / 100);
  const anchorTopY = canvasHeight * (yPercent / 100) + animOffsetY;

  ctx.globalAlpha = animAlpha;
  ctx.translate(centerX, anchorTopY);
  ctx.scale(boxScale * animScale, boxScale * animScale);

  const bx = -boxW / 2;
  const by = 0;

  if (anim === 'type_reveal' && wipeFraction < 1) {
    ctx.beginPath();
    ctx.rect(bx - 20, by - 40, (boxW + 40) * wipeFraction, boxH + 80);
    ctx.clip();
  }

  // Draw Box Background & Borders
  if (isHighlight) {
    drawRoundedRectPath(ctx, bx, by, boxW, boxH, Math.max(4, fontSize * 0.22));
    ctx.fillStyle = accent;
    ctx.fill();
  } else if (isPill) {
    drawRoundedRectPath(ctx, bx, by, boxW, boxH, boxH / 2);
    ctx.fillStyle = 'rgba(8, 10, 18, 0.88)';
    ctx.fill();
    ctx.lineWidth = Math.max(2, fontSize * 0.05);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.stroke();
  } else if (isNeonBar) {
    ctx.save();
    ctx.shadowColor = accent;
    ctx.shadowBlur = Math.max(10, fontSize * 0.55);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillRect(bx, by, boxW, boxH);
    const barW = Math.max(4, fontSize * 0.16);
    ctx.fillStyle = accent;
    ctx.fillRect(bx, by, barW, boxH);
    ctx.fillRect(bx + boxW - barW, by, barW, boxH);
    ctx.restore();
  } else if (isQuoteCard) {
    const r = Math.max(8, fontSize * 0.55);
    // Offset top accent outline
    ctx.save();
    drawRoundedRectPath(ctx, bx, by - Math.max(4, fontSize * 0.22), boxW, boxH, r);
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.restore();

    drawRoundedRectPath(ctx, bx, by, boxW, boxH, r);
    ctx.fillStyle = '#0b1420';
    ctx.fill();
    ctx.lineWidth = Math.max(3, fontSize * 0.1);
    ctx.strokeStyle = accent;
    ctx.stroke();

    // Small bottom-left accent bar
    const barH = Math.max(8, fontSize * 0.36);
    drawRoundedRectPath(ctx, bx + boxW * 0.06, by + boxH - barH * 0.55, boxW * 0.28, barH, 4 * scaleFactor);
    ctx.fillStyle = accent;
    ctx.fill();
  }

  // Draw Text Lines
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const pulseGlow = anim === 'neon_pulse'
    ? (0.5 + 0.5 * Math.sin(elapsedSec * Math.PI * 1.8))
    : 0;

  lines.forEach((line, idx) => {
    const ly = by + padTop + lineH * idx + lineH / 2;
    if (isHighlight) {
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = '#0b0f19';
      ctx.fillText(line, 0, ly);
    } else if (isQuoteCard) {
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(line, 0, ly);
    } else if (anim === 'neon_pulse') {
      ctx.shadowColor = accent;
      ctx.shadowBlur = (10 + pulseGlow * 22) * scaleFactor;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(line, 0, ly);
    } else {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
      ctx.shadowBlur = 8 * scaleFactor;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 2 * scaleFactor;
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = Math.max(3, 5.0 * scaleFactor);
      ctx.lineJoin = 'round';
      ctx.strokeText(line, 0, ly);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(line, 0, ly);
    }
  });

  ctx.restore();
}

/**
 * Draws bouncing pop subtitles onto the canvas frame for the active timestamp.
 */
function drawCaptionsOnCanvas(
  ctx: CanvasRenderingContext2D,
  chunks: CaptionChunk[] | undefined,
  currentTime: number,
  canvasWidth: number,
  canvasHeight: number,
  style: CaptionStyle | string = 'viral_pop',
  fontFamily: string = 'Outfit',
  baseFontSizePx: number = 75,
  yPercent: number = 21,
  textCase: string = 'uppercase',
  positionMode: SubtitlePositionMode = 'bottom',
  centerYPercent: number = 50,
  arabicFont: string = 'Noto Naskh Arabic'
) {
  if (!chunks || !chunks.length || !style || style === 'none') return;

  // 1. Locate active chunk (with inter-chunk pause bridging and frame 0 intro)
  let activeChunk: CaptionChunk | null = null;
  for (let i = 0; i < chunks.length; i++) {
    const c = chunks[i];
    const nxt = chunks[i + 1];
    const bridgeEnd = nxt ? nxt.start : (c.end + 2.0);
    if (currentTime >= (c.start - 0.05) && currentTime < bridgeEnd) {
      activeChunk = c;
      break;
    }
  }

  // Frame 0 intro caption visibility
  if (!activeChunk && currentTime < chunks[0].start && (chunks[0].start - currentTime) <= 5.0) {
    activeChunk = chunks[0];
  }

  if (!activeChunk || !activeChunk.words.length) return;

  const currentStyle = (CAPTION_STYLE_CONFIG as any)[style] || CAPTION_STYLE_CONFIG.viral_pop;
  const highlightColor = currentStyle.highlight;

  // 2. Locate active word index and progress
  let activeWordIdx = -1;
  let wordProgress = 0;
  for (let idx = 0; idx < activeChunk.words.length; idx++) {
    const w = activeChunk.words[idx];
    if (currentTime >= w.start && currentTime <= w.end) {
      activeWordIdx = idx;
      wordProgress = (currentTime - w.start) / Math.max(0.06, w.end - w.start);
      break;
    }
  }
  if (activeWordIdx === -1 && currentTime >= activeChunk.end) {
    activeWordIdx = activeChunk.words.length - 1;
    wordProgress = 1.0;
  }

  // 3. Compute position and font sizing (Arabic words use user-selected arabicFont, Latin words keep fontFamily)
  const chunkRawText = activeChunk.words.map(w => w.text).join(' ');
  const isArabicLine = activeChunk.isRtl ?? hasArabicText(chunkRawText);
  const scaleFactor = canvasWidth / 1080;
  const fontSize = Math.max(26, Math.round(baseFontSizePx * scaleFactor));
  const latinFontStr = `${getFontWeightForFamily(fontFamily)} ${fontSize}px ${getFontFamilyWithFallback(fontFamily)}`;
  const isDroidKufi = /droid|kufi/i.test(arabicFont || '');
  const isArabicBold = !isDroidKufi || /bold/i.test(arabicFont || '');
  const arabicFamily = isDroidKufi
    ? (isArabicBold ? '"Droid Arabic Kufi Bold", "Droid Arabic Kufi", sans-serif' : '"Droid Arabic Kufi", sans-serif')
    : '"Noto Naskh Arabic", sans-serif';
  const arabicFontSize = Math.max(26, Math.round(fontSize * (isDroidKufi ? 1.18 : 1.52)));
  const arabicFontStr = `${isArabicBold ? 700 : 400} ${arabicFontSize}px ${arabicFamily}`;

  ctx.save();
  ctx.font = latinFontStr;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if ('direction' in ctx) {
    (ctx as any).direction = isArabicLine ? 'rtl' : 'ltr';
  }

  let subY: number;
  if (positionMode === 'center') {
    subY = Math.round(canvasHeight * (centerYPercent / 100.0));
  } else {
    subY = Math.round(canvasHeight * (1.0 - (yPercent / 100.0)));
  }
  const centerX = canvasWidth / 2;

  // 4. Measure each word using its own font (Arabic vs Latin) to horizontally center the line
  const wordIsArabic = activeChunk.words.map(w => hasArabicText(w.text));
  const formattedWords = activeChunk.words.map((w, idx) =>
    wordIsArabic[idx] ? w.text : applyLetterCase(w.text, textCase)
  );
  ctx.font = latinFontStr;
  const spaceWidth = ctx.measureText(' ').width;
  const wordMetrics = formattedWords.map((txt, idx) => {
    ctx.font = wordIsArabic[idx] ? arabicFontStr : latinFontStr;
    return ctx.measureText(txt).width;
  });
  const totalLineWidth = wordMetrics.reduce((a, b) => a + b, 0) + (formattedWords.length - 1) * spaceWidth;

  // RTL: start on the right edge and step leftward so Arabic animates naturally right-to-left
  let currentX = isArabicLine
    ? centerX + (totalLineWidth / 2)
    : centerX - (totalLineWidth / 2);

  // 5. Draw each word with bouncing pop scale on the active word
  for (let i = 0; i < formattedWords.length; i++) {
    const wordText = formattedWords[i];
    const wordWidth = wordMetrics[i];
    const wordCenterX = isArabicLine
      ? currentX - (wordWidth / 2)
      : currentX + (wordWidth / 2);
    const isActive = (i === activeWordIdx);

    // Calculate bouncing pop animation matching the preview
    // Word pops from 1.0 to 1.16 in first 35%, then settles to 1.08
    let popScale = 1.0;
    if (isActive) {
      if (wordProgress < 0.35) {
        popScale = 1.0 + (0.16 * (wordProgress / 0.35));
      } else if (wordProgress < 0.70) {
        const settle = (wordProgress - 0.35) / 0.35;
        popScale = 1.16 - (0.08 * settle);
      } else {
        popScale = 1.08;
      }
    }

    ctx.save();
    ctx.font = wordIsArabic[i] ? arabicFontStr : latinFontStr;
    ctx.translate(wordCenterX, subY);
    if (popScale !== 1.0) {
      ctx.scale(popScale, popScale);
    }

    // Drop shadow / glow
    ctx.shadowColor = isActive ? `${highlightColor}99` : 'rgba(0, 0, 0, 0.95)';
    ctx.shadowBlur = isActive ? 12 * scaleFactor : 6 * scaleFactor;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 2 * scaleFactor;

    // Stroke outline
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = Math.max(3, 5.5 * scaleFactor);
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;
    ctx.strokeText(wordText, 0, 0);

    // Fill color
    ctx.fillStyle = isActive ? highlightColor : '#FFFFFF';
    ctx.fillText(wordText, 0, 0);

    ctx.restore();

    if (isArabicLine) {
      currentX -= wordWidth + spaceWidth;
    } else {
      currentX += wordWidth + spaceWidth;
    }
  }

  ctx.restore();
}

/**
 * Normalizes an AudioBuffer to standard 44.1kHz stereo/mono Float32Array channels.
 * Uses OfflineAudioContext for pristine sample-rate conversion without clicks or distortion.
 */
async function normalizeAudioBuffer(
  audioBuffer: AudioBuffer,
  alreadyTrimmed: boolean,
  startTime: number,
  duration: number
): Promise<{ channelData: Float32Array[]; sampleRate: number; numberOfChannels: number }> {
  const targetSampleRate = 44100;
  const numChannels = Math.min(2, Math.max(1, audioBuffer.numberOfChannels));

  let startSample = 0;
  let endSample = audioBuffer.length;

  if (!alreadyTrimmed) {
    startSample = Math.max(0, Math.floor(startTime * audioBuffer.sampleRate));
    endSample = Math.min(audioBuffer.length, Math.floor((startTime + duration) * audioBuffer.sampleRate));
  }

  // If already at target sample rate and channels <= 2 and pre-trimmed
  if (audioBuffer.sampleRate === targetSampleRate && audioBuffer.numberOfChannels <= 2 && alreadyTrimmed) {
    const channels: Float32Array[] = [];
    for (let c = 0; c < numChannels; c++) {
      channels.push(audioBuffer.getChannelData(c).slice(startSample, endSample));
    }
    return {
      channelData: channels,
      sampleRate: targetSampleRate,
      numberOfChannels: numChannels,
    };
  }

  // Resample/render through OfflineAudioContext
  const sourceDuration = Math.max(0.1, (endSample - startSample) / audioBuffer.sampleRate);
  const targetFrames = Math.max(1, Math.round(sourceDuration * targetSampleRate));
  const offlineCtx = new OfflineAudioContext(numChannels, targetFrames, targetSampleRate);

  let bufferToRender = audioBuffer;
  if (!alreadyTrimmed) {
    const subFrames = Math.max(1, endSample - startSample);
    const subBuffer = offlineCtx.createBuffer(audioBuffer.numberOfChannels, subFrames, audioBuffer.sampleRate);
    for (let c = 0; c < audioBuffer.numberOfChannels; c++) {
      subBuffer.copyToChannel(audioBuffer.getChannelData(c).subarray(startSample, endSample), c);
    }
    bufferToRender = subBuffer;
  }

  const sourceNode = offlineCtx.createBufferSource();
  sourceNode.buffer = bufferToRender;
  sourceNode.connect(offlineCtx.destination);
  sourceNode.start(0);

  const renderedBuffer = await offlineCtx.startRendering();
  const channels: Float32Array[] = [];
  for (let c = 0; c < numChannels; c++) {
    channels.push(renderedBuffer.getChannelData(c));
  }

  return {
    channelData: channels,
    sampleRate: targetSampleRate,
    numberOfChannels: numChannels,
  };
}

/**
 * Extracts and decodes audio data from the source video URL for WebCodecs muxing.
 * Multi-tiered strategy:
 * 1. Fast dedicated backend /api/clip-audio endpoint (returns raw WAV stream from server FFmpeg)
 * 2. Client-side WASM FFmpeg extraction (for local blob: URLs or offline)
 * 3. Direct Web Audio API decodeAudioData fallback
 */
export async function extractAudioData(
  videoSourceUrl: string,
  startTime: number,
  duration: number
): Promise<{ channelData: Float32Array[]; sampleRate: number; numberOfChannels: number } | null> {
  const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
  if (!AudioContextClass) return null;
  const audioCtx = new AudioContextClass();

  try {
    let audioBuffer: AudioBuffer | null = null;
    let isAlreadyTrimmed = false;

    // Strategy 1: Server-side audio extraction endpoint
    // Extracts clean PCM WAV stream in ~30ms; eliminates browser MP4-container WebAudio decoding errors
    if (typeof videoSourceUrl === 'string' && !videoSourceUrl.startsWith('blob:')) {
      try {
        const audioUrl = `/api/clip-audio?source_url=${encodeURIComponent(videoSourceUrl)}&start_time=${startTime}&duration=${duration}`;
        const res = await fetch(audioUrl);
        if (res.ok) {
          const arrayBuffer = await res.arrayBuffer();
          if (arrayBuffer.byteLength > 44) {
            audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
            isAlreadyTrimmed = true;
          }
        }
      } catch (backendErr) {
        console.warn('[WebCodecs] Backend audio extraction attempt failed, trying fallback:', backendErr);
      }
    }

    // Strategy 2: Client-side WASM FFmpeg extraction
    // Essential for local blob: URLs (uploaded files) or when backend is unreachable
    if (!audioBuffer && (videoSourceUrl.startsWith('blob:') || !audioBuffer)) {
      try {
        const { getFFmpeg } = await import('./clientRenderer');
        const { fetchFile } = await import('@ffmpeg/util');
        const ffmpeg = await getFFmpeg();
        const inputData = await fetchFile(videoSourceUrl);
        const tempIn = `audio_in_${Date.now()}.mp4`;
        const tempOut = `audio_out_${Date.now()}.wav`;
        await ffmpeg.writeFile(tempIn, inputData);
        await ffmpeg.exec([
          '-ss', String(startTime),
          '-t', String(duration),
          '-i', tempIn,
          '-vn',
          '-c:a', 'pcm_s16le',
          '-ar', '44100',
          '-ac', '2',
          tempOut
        ]);
        const wavData = await ffmpeg.readFile(tempOut);
        try {
          await ffmpeg.deleteFile(tempIn);
          await ffmpeg.deleteFile(tempOut);
        } catch (_) {}
        const rawWavBytes = wavData as Uint8Array;
        const arrayBufferCopy = new ArrayBuffer(rawWavBytes.byteLength);
        new Uint8Array(arrayBufferCopy).set(new Uint8Array(rawWavBytes.buffer, rawWavBytes.byteOffset, rawWavBytes.byteLength));
        audioBuffer = await audioCtx.decodeAudioData(arrayBufferCopy);
        isAlreadyTrimmed = true;
      } catch (wasmErr) {
        console.warn('[WebCodecs] Client WASM audio extraction attempt failed:', wasmErr);
      }
    }

    // Strategy 3: Direct Web Audio decodeAudioData (e.g. pure audio sources or Safari)
    if (!audioBuffer) {
      try {
        const response = await fetch(videoSourceUrl);
        const arrayBuffer = await response.arrayBuffer();
        audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
        isAlreadyTrimmed = false;
      } catch (directErr) {
        console.warn('[WebCodecs] Direct Web Audio decode failed:', directErr);
      }
    }

    if (!audioBuffer) {
      console.warn('[WebCodecs] No audio track could be extracted; video may have no audio.');
      await audioCtx.close();
      return null;
    }

    const normalized = await normalizeAudioBuffer(audioBuffer, isAlreadyTrimmed, startTime, duration);
    await audioCtx.close();
    return normalized;
  } catch (err) {
    console.warn('[WebCodecs] Audio extraction unexpected failure:', err);
    try { await audioCtx.close(); } catch (_) {}
    return null;
  }
}

/**
 * Renders a video clip client-side using WebCodecs hardware encoder and mp4-muxer.
 * 0% Server CPU, leverages client GPU encoder chip natively.
 * Supports full bouncing subtitles, title animations, and audio muxing!
 */
export async function renderClipWebCodecs(options: WebCodecsRenderOptions): Promise<Blob> {
  const {
    videoSourceUrl,
    startTime = 0,
    endTime,
    clipTimeOffset = 0,
    aspectRatio = '9:16',
    backgroundStyle = 'blur',
    titleText,
    titleYPercent = 15,
    titleXPercent = 50,
    titleFont = 'Outfit',
    titleDuration = 'entire',
    titleFontSizePx = 75,
    titleAnimation = 'none',
    titleAccentColor = '#00F0FF',
    titleBoxStyle = 'none',
    titleBoxScale = 1.0,
    titleAnimDurationSec = 0.55,
    titleLetterSpacing = 0.02,
    titleLineHeight = 1.12,
    titlePaddingScale = 1.0,
    titleMaxWidthPct = 88,
    frameConfig,
    videoEffects,
    lowRamMode = false,
    subtitlesEnabled = true,
    captionChunks,
    captionStyle = 'viral_pop',
    captionFont = 'Outfit',
    arabicFont = 'Noto Naskh Arabic',
    fontSizePx = 75,
    textCase = 'uppercase',
    subtitleYPercent = 21,
    subtitleOffsetSeconds = 0,
    subtitlePositionMode = 'bottom',
    subtitleCenterYPercent = 50,
    streamerPreset = 'none',
    facecamPosition = 'auto',
    faceBox,
    cropXPercent,
    watermarkEnabled = false,
    watermarkType = 'image',
    watermarkUrl,
    watermarkText,
    watermarkSize = 20,
    watermarkOpacity = 80,
    watermarkX = 88,
    watermarkY = 8,
    originalAudioVolume = 100,
    bgmEnabled = false,
    bgmUrl,
    bgmVolume = 25,
    bgmStartOffset = 0,
    hookSfxEnabled = false,
    hookSfxUrl,
    hookSfxVolume = 100,
    onProgress
  } = options;

  if (!isWebCodecsGpuSupported()) {
    throw new Error('WebCodecs Hardware API is not supported in this browser.');
  }

  if (onProgress) onProgress(5, 'Initializing Client GPU Hardware Encoder...');

  // 1. Setup target dimensions based on aspect ratio
  // Only '16:9_landscape' is true 1920x1080 landscape. All other modes (9:16, 16:9 letterbox, 1:1, 4:3)
  // render onto a 1080x1920 vertical canvas, perfectly matching the server NVENC engine.
  const isLandscape = (aspectRatio === '16:9_landscape');
  const targetWidth = isLandscape ? (lowRamMode ? 1280 : 1920) : (lowRamMode ? 720 : 1080);
  const targetHeight = isLandscape ? (lowRamMode ? 720 : 1080) : (lowRamMode ? 1280 : 1920);

  // Pre-buffer remote HTTP video URL to memory Blob URL to eliminate range-request network stalls and seek latency
  let effectiveVideoUrl = videoSourceUrl;
  let localBlobUrl: string | null = null;
  if (typeof videoSourceUrl === 'string' && (videoSourceUrl.startsWith('http://') || videoSourceUrl.startsWith('https://') || videoSourceUrl.startsWith('/api/'))) {
    try {
      if (onProgress) onProgress(6, 'Buffering video ke memory device...');
      const resp = await fetch(videoSourceUrl);
      if (resp.ok) {
        const b = await resp.blob();
        localBlobUrl = URL.createObjectURL(b);
        effectiveVideoUrl = localBlobUrl;
      }
    } catch (err) {
      console.warn('[WebCodecs GPU] Video prebuffering warning, falling back to direct URL:', err);
    }
  }

  try {
  // 2. Load video element to inspect metadata and extract frames
  if (onProgress) onProgress(8, 'Loading media source into GPU canvas pipeline...');
  const video = document.createElement('video');
  if (typeof window !== 'undefined' && effectiveVideoUrl.startsWith('http')) {
    try {
      const u = new URL(effectiveVideoUrl);
      if (u.origin !== window.location.origin) {
        video.crossOrigin = 'anonymous';
      }
    } catch {
      // ignore
    }
  }
  video.src = effectiveVideoUrl;
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';

  await new Promise<void>((resolve, reject) => {
    if (video.readyState >= 1) {
      resolve();
      return;
    }
    let done = false;
    let timer: any = null;
    const finish = () => {
      if (done) return;
      done = true;
      if (timer) clearTimeout(timer);
      resolve();
    };
    video.onloadedmetadata = finish;
    video.oncanplay = finish;
    video.onerror = () => {
      if (done) return;
      done = true;
      if (timer) clearTimeout(timer);
      const errInfo = video.error ? `code ${video.error.code} (${video.error.message || 'playback error'})` : 'media format error';
      reject(new Error(`Failed to load video element for WebCodecs processing: ${errInfo}`));
    };
    timer = setTimeout(() => {
      if (!done) {
        if (video.videoWidth > 0 && video.duration > 0) {
          finish();
        } else {
          done = true;
          reject(new Error('Timeout loading video metadata in browser'));
        }
      }
    }, 10000);
    try {
      video.load();
    } catch {
      // ignore
    }
  });

  // Preload watermark image if enabled
  let loadedWatermarkImg: HTMLImageElement | null = null;
  const resolvedWatermarkUrl = resolveMediaAssetUrl(watermarkUrl, 'watermark');
  if (watermarkEnabled && watermarkType === 'image' && resolvedWatermarkUrl) {
    try {
      loadedWatermarkImg = await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('Failed to load watermark image'));
        img.src = resolvedWatermarkUrl;
      });
    } catch (wmErr) {
      console.warn('Could not load watermark image for WebCodecs render:', wmErr);
    }
  }

  // Ensure Google Fonts used by Frame Template / Quote Card are loaded before drawing frames
  try {
    if (typeof document !== 'undefined' && document.fonts) {
      await Promise.allSettled([
        document.fonts.load('400 32px Yellowtail'),
        document.fonts.load('400 32px "Archivo Black"'),
        document.fonts.load('700 32px Outfit'),
        document.fonts.ready,
      ]);
    }
  } catch {
    // ignore
  }

  // Ensure bundled Arabic fonts are loaded when Arabic subtitles are present
  if (typeof document !== 'undefined' && document.fonts && captionChunks?.some(c => c.words.some(w => hasArabicText(w.text)))) {
    try {
      const arLoadTargets = /droid|kufi/i.test(arabicFont || '')
        ? (/bold/i.test(arabicFont || '')
            ? ['700 48px "Droid Arabic Kufi Bold"', '700 48px "Droid Arabic Kufi"']
            : ['400 48px "Droid Arabic Kufi"'])
        : ['700 48px "Noto Naskh Arabic"'];
      await Promise.all(arLoadTargets.map(spec => document.fonts.load(spec)));
    } catch {
      // ignore font load error
    }
  }

  // Preload Frame Template bottom-center logo image (if uploaded)
  let loadedFrameLogoImg: HTMLImageElement | null = null;
  if (frameConfig && frameConfig.templateId !== 'none' && frameConfig.bottomCenterImageUrl) {
    try {
      loadedFrameLogoImg = await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = (e) => reject(e);
        img.src = frameConfig.bottomCenterImageUrl;
      });
    } catch (flErr) {
      console.warn('Could not load frame logo image for WebCodecs render:', flErr);
    }
  }

  // Preload Active Looping WebM Sticker (custom uploaded .webm or Barakah default)
  let loadedTopLoopLogoVideo: HTMLVideoElement | null = null;
  if (frameConfig && frameConfig.topLogoEnabled !== false) {
    try {
      const stickerSrc = frameConfig.customStickerUrl || '/logo-overlay-loop/barakah-logo-loop-white.webm';
      loadedTopLoopLogoVideo = await new Promise<HTMLVideoElement>((resolve, reject) => {
        const v = document.createElement('video');
        v.crossOrigin = 'anonymous';
        v.muted = true;
        v.playsInline = true;
        v.loop = true;
        v.preload = 'auto';
        const onReady = () => {
          v.removeEventListener('loadeddata', onReady);
          v.removeEventListener('error', onErr);
          resolve(v);
        };
        const onErr = (e: Event) => {
          v.removeEventListener('loadeddata', onReady);
          v.removeEventListener('error', onErr);
          reject(e);
        };
        v.addEventListener('loadeddata', onReady);
        v.addEventListener('error', onErr);
        v.src = stickerSrc;
        v.load();
      });
    } catch (llErr) {
      console.warn('Could not load looping WebM sticker for WebCodecs render:', llErr);
    }
  }

  const rawDuration = (endTime && endTime > startTime) ? (endTime - startTime) : (video.duration - startTime);
  const totalDuration = Math.max(1, Math.min(rawDuration, Math.max(1, video.duration - startTime)));

  // 3. Resolve facecam coordinates (client-side AI detection or preset)
  let effectiveFaceBox = faceBox;
  if (!effectiveFaceBox || !effectiveFaceBox.found || typeof effectiveFaceBox.cx !== 'number') {
    try {
      const sampleTime = startTime + Math.min(2.0, totalDuration * 0.15);
      video.currentTime = sampleTime;
      await new Promise<void>(resolve => {
        const onReady = () => resolve();
        video.addEventListener('seeked', onReady, { once: true });
        setTimeout(onReady, 250);
      });
      effectiveFaceBox = await detectFaceClientSide(video, facecamPosition, streamerPreset);
    } catch {
      // ignore
    }
  }

  let defaultFcX = (streamerPreset !== 'none') ? 0.85 : 0.50;
  let defaultFcY = (streamerPreset !== 'none') ? 0.78 : 0.35;
  const posLower = (facecamPosition || 'auto').toLowerCase().trim();
  if (posLower === 'bottom_right') { defaultFcX = 0.85; defaultFcY = 0.78; }
  else if (posLower === 'top_right') { defaultFcX = 0.85; defaultFcY = 0.22; }
  else if (posLower === 'bottom_left') { defaultFcX = 0.16; defaultFcY = 0.78; }
  else if (posLower === 'top_left') { defaultFcX = 0.16; defaultFcY = 0.22; }
  else if (posLower === 'center') { defaultFcX = 0.50; defaultFcY = 0.50; }
  else if (posLower === 'left') { defaultFcX = 0.28; defaultFcY = 0.35; }
  else if (posLower === 'right') { defaultFcX = 0.72; defaultFcY = 0.35; }

  let fcx = defaultFcX;
  let fcy = defaultFcY;
  if (effectiveFaceBox && typeof effectiveFaceBox.cx === 'number') {
    fcx = effectiveFaceBox.cx;
    if (typeof effectiveFaceBox.cy === 'number') fcy = effectiveFaceBox.cy;
  } else if (cropXPercent !== undefined) {
    fcx = Math.max(0.05, Math.min(0.95, cropXPercent / 100));
  }
  fcx = Math.max(0.08, Math.min(0.92, fcx));
  fcy = Math.max(0.08, Math.min(0.92, fcy));

  // 4. Extract audio data if AudioEncoder is available
  if (onProgress) onProgress(12, 'Preparing audio tracks...');
  const hasAudioEncoder = typeof (window as any).AudioEncoder === 'function';
  let audioData: { channelData: Float32Array[]; sampleRate: number; numberOfChannels: number } | null = null;
  let audioCodec: 'aac' | 'opus' | null = null;
  let audioEncoderCodec = 'mp4a.40.2';
  const audioBitrate = 192000;

  if (hasAudioEncoder) {
    const baseAudio = await extractAudioData(videoSourceUrl, startTime, totalDuration);
    audioData = await mixClientAudioTracks({
      baseAudio,
      duration: totalDuration,
      originalAudioVolume,
      bgmEnabled,
      bgmUrl,
      bgmVolume,
      bgmStartOffset,
      hookSfxEnabled,
      hookSfxUrl,
      hookSfxVolume,
    });
    if (audioData && audioData.channelData.length > 0 && audioData.channelData[0].length > 0) {
      try {
        const aacConfig = {
          codec: 'mp4a.40.2',
          numberOfChannels: audioData.numberOfChannels,
          sampleRate: audioData.sampleRate,
          bitrate: audioBitrate,
        };
        const aacSupport = await (window as any).AudioEncoder.isConfigSupported(aacConfig);
        if (aacSupport && aacSupport.supported) {
          audioCodec = 'aac';
          audioEncoderCodec = 'mp4a.40.2';
        } else {
          const opusConfig = {
            codec: 'opus',
            numberOfChannels: audioData.numberOfChannels,
            sampleRate: 48000,
            bitrate: audioBitrate,
          };
          const opusSupport = await (window as any).AudioEncoder.isConfigSupported(opusConfig);
          if (opusSupport && opusSupport.supported) {
            audioCodec = 'opus';
            audioEncoderCodec = 'opus';
          }
        }
      } catch (chkErr) {
        console.warn('[WebCodecs GPU] AudioEncoder config check warning:', chkErr);
        audioCodec = 'aac';
        audioEncoderCodec = 'mp4a.40.2';
      }
    }
  }

  // 4. Setup offscreen canvas
  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d', { alpha: false, desynchronized: true });
  if (!ctx) throw new Error('Could not acquire 2D Canvas context');

  // 5. Setup MP4 Muxer with Video + optional Audio track
  const muxerTarget = new ArrayBufferTarget();
  const muxer = new Muxer({
    target: muxerTarget,
    video: {
      codec: 'avc',
      width: targetWidth,
      height: targetHeight
    },
    audio: (audioData && audioCodec) ? {
      codec: audioCodec,
      numberOfChannels: audioData.numberOfChannels,
      sampleRate: audioData.sampleRate,
    } : undefined,
    fastStart: 'in-memory',
    firstTimestampBehavior: 'offset'
  });

  // 6. Setup Hardware Accelerated VideoEncoder
  let encodeError: Error | null = null;
  const videoEncoder = new (window as any).VideoEncoder({
    output: (chunk: any, meta: any) => {
      muxer.addVideoChunk(chunk, meta);
    },
    error: (e: any) => {
      encodeError = e instanceof Error ? e : new Error(String(e));
      console.error('[WebCodecs GPU] VideoEncoder error:', e);
    }
  });

  const fps = lowRamMode ? 24 : 30;
  const bitrate = lowRamMode ? 3_800_000 : 8_500_000; // 3.8 Mbps (720p Low-RAM) vs 8.5 Mbps (1080p)

  // Check hardware acceleration support
  const encoderConfig = {
    codec: lowRamMode ? 'avc1.42001f' : 'avc1.64002a', // Baseline L3.1 for 720p Low-RAM, High L4.2 for 1080p
    width: targetWidth,
    height: targetHeight,
    bitrate,
    bitrateMode: 'variable' as const,
    latencyMode: lowRamMode ? 'realtime' as const : 'quality' as const,
    framerate: fps,
    hardwareAcceleration: lowRamMode ? 'prefer-software' as const : 'prefer-hardware' as const,
  };

  try {
    const candidateConfigs = [
      encoderConfig,
      { ...encoderConfig, codec: 'avc1.42001f' },
      { ...encoderConfig, hardwareAcceleration: 'prefer-software' as const },
      { ...encoderConfig, codec: 'avc1.42001f', hardwareAcceleration: 'prefer-software' as const },
    ];
    let configured = false;
    for (const cfg of candidateConfigs) {
      const support = await (window as any).VideoEncoder.isConfigSupported(cfg);
      if (support?.supported) {
        videoEncoder.configure(cfg);
        configured = true;
        break;
      }
    }
    if (!configured) {
      videoEncoder.configure(encoderConfig);
    }
  } catch (err) {
    console.warn('[WebCodecs GPU] Config check warning, proceeding with software fallback config:', err);
    videoEncoder.configure({
      ...encoderConfig,
      codec: 'avc1.42001f',
      hardwareAcceleration: 'prefer-software' as const,
    });
  }

  // 7. Setup AudioEncoder and encode all audio packets if audio is present
  if (audioData && audioCodec && hasAudioEncoder) {
    let audioEncodeError: Error | null = null;
    let audioChunksCount = 0;

    try {
      const audioEncoder = new (window as any).AudioEncoder({
        output: (chunk: any, meta: any) => {
          audioChunksCount++;
          const chunkData = new Uint8Array(chunk.byteLength);
          chunk.copyTo(chunkData);
          const chunkDuration = (typeof chunk.duration === 'number' && Number.isFinite(chunk.duration) && chunk.duration >= 0)
            ? chunk.duration
            : Math.round((1024 / audioData!.sampleRate) * 1_000_000);
          muxer.addAudioChunkRaw(chunkData, chunk.type, chunk.timestamp, chunkDuration, meta);
        },
        error: (e: any) => {
          audioEncodeError = e instanceof Error ? e : new Error(String(e));
          console.warn('[WebCodecs GPU] AudioEncoder error:', e);
        }
      });

      audioEncoder.configure({
        codec: audioEncoderCodec,
        numberOfChannels: audioData.numberOfChannels,
        sampleRate: audioData.sampleRate,
        bitrate: audioBitrate,
      });

      // Encode audio chunks (1024 samples per frame)
      const chunkSize = 1024;
      const totalAudioFrames = audioData.channelData[0].length;
      for (let offset = 0; offset < totalAudioFrames; offset += chunkSize) {
        if (audioEncodeError) throw audioEncodeError;
        const end = Math.min(totalAudioFrames, offset + chunkSize);
        const length = end - offset;
        const timestampUs = Math.round((offset / audioData.sampleRate) * 1_000_000);

        const block = new Float32Array(length * audioData.numberOfChannels);
        for (let ch = 0; ch < audioData.numberOfChannels; ch++) {
          block.set(audioData.channelData[ch].subarray(offset, end), ch * length);
        }

        const audioFrame = new (window as any).AudioData({
          format: 'f32-planar',
          sampleRate: audioData.sampleRate,
          numberOfFrames: length,
          numberOfChannels: audioData.numberOfChannels,
          timestamp: timestampUs,
          data: block
        });
        audioEncoder.encode(audioFrame);
        audioFrame.close();
      }

      await audioEncoder.flush();
      audioEncoder.close();

      if (audioEncodeError) throw audioEncodeError;
      if (audioChunksCount === 0) {
        throw new Error('No audio chunks were output by AudioEncoder.');
      }
      console.info(`[WebCodecs GPU] Successfully muxed ${audioChunksCount} audio frames with ${audioCodec.toUpperCase()}.`);
    } catch (aErr) {
      console.warn('[WebCodecs GPU] Audio encoding failure:', aErr);
      throw new Error(`WebCodecs audio encoding failed: ${aErr instanceof Error ? aErr.message : String(aErr)}`);
    }
  }

  if (onProgress) onProgress(18, 'Preparing fonts for canvas rendering...');
  if (typeof document !== 'undefined' && document.fonts) {
    try {
      const tWeight = getFontWeightForFamily(titleFont);
      const sWeight = getFontWeightForFamily(captionFont);
      await Promise.allSettled([
        document.fonts.load(`${tWeight} 36px "${titleFont}"`),
        document.fonts.load(`${sWeight} 36px "${captionFont}"`),
        document.fonts.ready,
      ]);
    } catch (fontErr) {
      console.warn('[WebCodecs GPU] Font preload warning:', fontErr);
    }
  }

  const frameIntervalSec = 1 / fps;
  let currentSec = startTime;
  let frameIndex = 0;
  const totalFrames = Math.ceil(totalDuration * fps);

  if (onProgress) onProgress(20, 'Memulai render frame dengan GPU hardware acceleration...', { frameIndex: 0, totalFrames });
  const renderStartTime = performance.now();

  // Setup low-res offscreen canvas for high-performance background blur (20x faster, zero CPU bottleneck)
  const bgCanvas = document.createElement('canvas');
  bgCanvas.width = 270;
  bgCanvas.height = isLandscape ? 152 : 480;
  const bgCtx = bgCanvas.getContext('2d');
  if (bgCtx) {
    bgCtx.filter = 'blur(6px)';
  }

  // Frame stepping helper with safety timeout & decode readiness
  const seekTo = (time: number): Promise<void> => {
    return new Promise((resolve) => {
      if (Math.abs(video.currentTime - time) < 0.002 && video.readyState >= 2) {
        resolve();
        return;
      }
      let resolved = false;
      let timer: any = null;

      const finish = () => {
        if (resolved) return;
        resolved = true;
        if (timer) clearTimeout(timer);
        video.removeEventListener('seeked', onSeeked);
        video.removeEventListener('error', finish);
        resolve();
      };

      const onSeeked = () => {
        requestAnimationFrame(() => finish());
      };

      video.addEventListener('seeked', onSeeked, { once: true });
      video.addEventListener('error', finish, { once: true });
      timer = setTimeout(finish, 2500);
      video.currentTime = time;
    });
  };

  // 8. Draw & Encode Loop
  while (currentSec < (startTime + totalDuration)) {
    if (encodeError) throw encodeError;

    await seekTo(currentSec);

    // Clear canvas
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, targetWidth, targetHeight);

    // Composite Background (blurred or black) via ultra-fast GPU offscreen buffer
    if ((backgroundStyle === 'blur' || backgroundStyle === 'blurred') && bgCtx) {
      bgCtx.drawImage(video, 0, 0, bgCanvas.width, bgCanvas.height);
      ctx.drawImage(bgCanvas, 0, 0, targetWidth, targetHeight);
    }

    // Composite Foreground Video according to Streamer Preset & Aspect Ratio (100% parity with server engine)
    if (!isLandscape && streamerPreset === 'dual_face') {
      // 2-Speaker Top/Bottom Split (Left speaker -> Top half, Right speaker -> Bottom half)
      const halfH = Math.round(targetHeight / 2);
      const halfAspect = targetWidth / halfH; // e.g. 1080/960 = 1.125 (covers nicely)
      const drawSpeakerHalf = (cxFrac: number, destY: number, destH: number) => {
        const vw = video.videoWidth;
        const vh = video.videoHeight;
        if (vw <= 0 || vh <= 0) return;
        let cropW = vh * halfAspect;
        let cropH = vh;
        if (cropW > vw * 0.6) {
          // Keep crop focused on one half of a wide two-speaker shot
          cropW = vw * 0.56;
          cropH = Math.min(vh, cropW / halfAspect);
        }
        const sx = Math.max(0, Math.min(vw - cropW, vw * cxFrac - cropW / 2));
        const sy = Math.max(0, Math.min(vh - cropH, (vh - cropH) * 0.35));
        ctx.drawImage(video, sx, sy, cropW, cropH, 0, destY, targetWidth, destH);
      };
      drawSpeakerHalf(0.25, 0, halfH);
      drawSpeakerHalf(0.75, halfH, targetHeight - halfH);
      // Clean subtle divider line between top & bottom speaker
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
      ctx.fillRect(0, halfH - 2, targetWidth, 4);
      ctx.restore();
    } else if (!isLandscape && streamerPreset === 'split_top_cam') {
      if (aspectRatio === '16:9') {
        // 16:9 Split: top cam 1080x608, bottom gameplay 1080x608 (centered at Y=352)
        const camH = Math.min(video.videoHeight, Math.max(240, video.videoHeight * 0.38));
        const camW = Math.min(video.videoWidth, camH * (16 / 9));
        const camX = Math.max(0, Math.min(video.videoWidth - camW, video.videoWidth * fcx - camW / 2));
        const camY = Math.max(0, Math.min(video.videoHeight - camH, video.videoHeight * fcy - camH / 2));
        ctx.drawImage(video, camX, camY, camW, camH, 0, 352, 1080, 608);

        const gameH = Math.min(video.videoHeight, video.videoWidth * (9 / 16));
        const gameW = Math.min(video.videoWidth, video.videoHeight * (16 / 9));
        const gameX = Math.max(0, (video.videoWidth - gameW) / 2);
        const gameY = Math.max(0, (video.videoHeight - gameH) / 2);
        ctx.drawImage(video, gameX, gameY, gameW, gameH, 0, 960, 1080, 608);
      } else if (aspectRatio === '1:1') {
        // 1:1 Split: top cam 960x960, bottom gameplay 960x960 (centered at X=60, Y=0)
        const camH = Math.min(video.videoHeight, Math.max(260, video.videoHeight * 0.38));
        const camW = Math.min(video.videoWidth, camH);
        const camX = Math.max(0, Math.min(video.videoWidth - camW, video.videoWidth * fcx - camW / 2));
        const camY = Math.max(0, Math.min(video.videoHeight - camH, video.videoHeight * fcy - camH / 2));
        ctx.drawImage(video, camX, camY, camW, camH, 60, 0, 960, 960);

        const gameSize = Math.min(video.videoWidth, video.videoHeight);
        const gameX = Math.max(0, (video.videoWidth - gameSize) / 2);
        const gameY = Math.max(0, (video.videoHeight - gameSize) / 2);
        ctx.drawImage(video, gameX, gameY, gameSize, gameSize, 60, 960, 960, 960);
      } else if (aspectRatio === '4:3') {
        // 4:3 Split: top cam 1080x810, bottom gameplay 1080x810 (centered at Y=150)
        const camH = Math.min(video.videoHeight, Math.max(260, video.videoHeight * 0.38));
        const camW = Math.min(video.videoWidth, camH * (4 / 3));
        const camX = Math.max(0, Math.min(video.videoWidth - camW, video.videoWidth * fcx - camW / 2));
        const camY = Math.max(0, Math.min(video.videoHeight - camH, video.videoHeight * fcy - camH / 2));
        ctx.drawImage(video, camX, camY, camW, camH, 0, 150, 1080, 810);

        const gameH = Math.min(video.videoHeight, video.videoWidth * (3 / 4));
        const gameW = Math.min(video.videoWidth, video.videoHeight * (4 / 3));
        const gameX = Math.max(0, (video.videoWidth - gameW) / 2);
        const gameY = Math.max(0, (video.videoHeight - gameH) / 2);
        ctx.drawImage(video, gameX, gameY, gameW, gameH, 0, 960, 1080, 810);
      } else {
        // 9:16 Full Bleed Vertical Split (1080x810 top facecam + 1080x1110 bottom gameplay)
        const camH = Math.min(video.videoHeight, Math.max(260, video.videoHeight * 0.38));
        const camW = Math.min(video.videoWidth, camH * (4 / 3));
        const camX = Math.max(0, Math.min(video.videoWidth - camW, video.videoWidth * fcx - camW / 2));
        const camY = Math.max(0, Math.min(video.videoHeight - camH, video.videoHeight * fcy - camH / 2));
        ctx.drawImage(video, camX, camY, camW, camH, 0, 0, 1080, 810);

        const gameH = video.videoHeight;
        const gameW = Math.min(video.videoWidth, gameH * (1080 / 1110));
        const gameX = Math.max(0, (video.videoWidth - gameW) / 2);
        const gameY = Math.max(0, (video.videoHeight - gameH) / 2);
        ctx.drawImage(video, gameX, gameY, gameW, gameH, 0, 810, 1080, 1110);
      }
    } else {
      // 1. Draw base main video
      if (isLandscape) {
        const scaleFg = Math.min(targetWidth / video.videoWidth, targetHeight / video.videoHeight);
        const fgW = video.videoWidth * scaleFg;
        const fgH = video.videoHeight * scaleFg;
        const fgX = (targetWidth - fgW) / 2;
        const fgY = (targetHeight - fgH) / 2;
        ctx.drawImage(video, fgX, fgY, fgW, fgH);
      } else if (aspectRatio === '9:16') {
        const cropW = Math.min(video.videoWidth, video.videoHeight * (9 / 16));
        const cropH = video.videoHeight;
        const cropX = Math.max(0, Math.min(video.videoWidth - cropW, video.videoWidth * fcx - cropW / 2));
        const cropY = 0;
        ctx.drawImage(video, cropX, cropY, cropW, cropH, 0, 0, 1080, 1920);
      } else if (aspectRatio === '1:1') {
        const squareSize = 1080;
        const scaleSquare = Math.max(squareSize / video.videoWidth, squareSize / video.videoHeight);
        const cropW = video.videoWidth * scaleSquare;
        const cropH = video.videoHeight * scaleSquare;
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 420, squareSize, squareSize);
        ctx.clip();
        ctx.drawImage(video, (squareSize - cropW) / 2, 420 + (squareSize - cropH) / 2, cropW, cropH);
        ctx.restore();
      } else if (aspectRatio === '4:3') {
        const boxW = 1080;
        const boxH = 810;
        const scale43 = Math.max(boxW / video.videoWidth, boxH / video.videoHeight);
        const cropW = video.videoWidth * scale43;
        const cropH = video.videoHeight * scale43;
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 555, boxW, boxH);
        ctx.clip();
        ctx.drawImage(video, (boxW - cropW) / 2, 555 + (boxH - cropH) / 2, cropW, cropH);
        ctx.restore();
      } else {
        const boxW = 1080;
        const boxH = 608;
        const scale169 = Math.min(boxW / video.videoWidth, boxH / video.videoHeight);
        const fgW = video.videoWidth * scale169;
        const fgH = video.videoHeight * scale169;
        const fgX = (targetWidth - fgW) / 2;
        const fgY = 656 + (boxH - fgH) / 2;
        ctx.drawImage(video, fgX, fgY, fgW, fgH);
      }

      // 2. Picture-in-Picture Streamer Facecam
      if (streamerPreset === 'pip_corner') {
        let pipX = 736;
        let pipY = 1400;
        if (isLandscape) {
          pipX = 1550;
          pipY = 780;
        } else if (aspectRatio === '1:1') {
          pipX = 736;
          pipY = 444;
        } else if (aspectRatio === '4:3') {
          pipX = 736;
          pipY = 579;
        } else if (aspectRatio === '16:9') {
          pipX = 736;
          pipY = 676;
        }

        const pipCamH = Math.min(video.videoHeight, Math.max(200, video.videoHeight * 0.35));
        const pipCamW = Math.min(video.videoWidth, pipCamH * (4 / 3));
        const pipCamX = Math.max(0, Math.min(video.videoWidth - pipCamW, video.videoWidth * fcx - pipCamW / 2));
        const pipCamY = Math.max(0, Math.min(video.videoHeight - pipCamH, video.videoHeight * fcy - pipCamH / 2));

        const pipW = 320;
        const pipH = 240;

        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.75)';
        ctx.shadowBlur = 14;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 4;

        if (typeof (ctx as any).roundRect === 'function') {
          ctx.beginPath();
          (ctx as any).roundRect(pipX, pipY, pipW, pipH, 10);
          ctx.clip();
          ctx.drawImage(video, pipCamX, pipCamY, pipCamW, pipCamH, pipX, pipY, pipW, pipH);
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 4;
          ctx.stroke();
        } else {
          ctx.drawImage(video, pipCamX, pipCamY, pipCamW, pipCamH, pipX, pipY, pipW, pipH);
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 4;
          ctx.strokeRect(pipX, pipY, pipW, pipH);
        }
        ctx.restore();
      }
    }

    const elapsedSec = currentSec - startTime;
    const captionTimestamp = (clipTimeOffset > 0 ? (clipTimeOffset + elapsedSec) : currentSec) - subtitleOffsetSeconds;

    // Draw Video Effects layer (strictly ABOVE video, BELOW frame, title, subtitle & watermark)
    if (hasActiveVideoEffects(videoEffects)) {
      const cssFilter = getVideoEffectCssFilter(videoEffects);
      const needsMirror = Boolean(videoEffects?.mirror);
      if ((cssFilter && cssFilter !== 'none') || needsMirror) {
        const snap = document.createElement('canvas');
        snap.width = targetWidth;
        snap.height = targetHeight;
        const sctx = snap.getContext('2d');
        if (sctx) {
          sctx.drawImage(canvas, 0, 0);
          ctx.save();
          ctx.clearRect(0, 0, targetWidth, targetHeight);
          if (cssFilter && cssFilter !== 'none') ctx.filter = cssFilter;
          if (needsMirror) {
            ctx.translate(targetWidth, 0);
            ctx.scale(-1, 1);
          }
          ctx.drawImage(snap, 0, 0);
          ctx.restore();
        }
      }
      const { vignetteAlpha, tint } = getVideoEffectOverlayMeta(videoEffects);
      if (tint) {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = tint;
        ctx.fillRect(0, 0, targetWidth, targetHeight);
        ctx.restore();
      }
      if (vignetteAlpha > 0) {
        ctx.save();
        const cx = targetWidth / 2;
        const cy = targetHeight / 2;
        const rad = Math.max(targetWidth, targetHeight) * 0.78;
        const vgrad = ctx.createRadialGradient(cx, cy, rad * 0.35, cx, cy, rad);
        vgrad.addColorStop(0, 'rgba(0,0,0,0)');
        vgrad.addColorStop(1, `rgba(0,0,0,${vignetteAlpha.toFixed(2)})`);
        ctx.fillStyle = vgrad;
        ctx.fillRect(0, 0, targetWidth, targetHeight);
        ctx.restore();
      }
    }

    // Draw Frame Template Overlay (Ribbons, Script Label, Speaker Pill, Logo)
    drawFrameTemplateOnCanvas(
      ctx,
      frameConfig,
      loadedFrameLogoImg,
      targetWidth,
      targetHeight,
      aspectRatio
    );

    // Draw Active Looping WebM Sticker (custom or Barakah default)
    if (loadedTopLoopLogoVideo && frameConfig && frameConfig.topLogoEnabled !== false) {
      const lDur = loadedTopLoopLogoVideo.duration || 9.5;
      const targetLogoTime = lDur > 0 ? (elapsedSec % lDur) : 0;
      if (Math.abs(loadedTopLoopLogoVideo.currentTime - targetLogoTime) > 0.04) {
        await new Promise<void>((res) => {
          let done = false;
          const finish = () => {
            if (done) return;
            done = true;
            loadedTopLoopLogoVideo!.removeEventListener('seeked', finish);
            res();
          };
          loadedTopLoopLogoVideo!.addEventListener('seeked', finish);
          try {
            loadedTopLoopLogoVideo!.currentTime = targetLogoTime;
          } catch {
            finish();
          }
          setTimeout(finish, 80);
        });
      }
      const vw = loadedTopLoopLogoVideo.videoWidth || 1920;
      const vh = loadedTopLoopLogoVideo.videoHeight || 1080;
      const szPct = Math.max(10, Math.min(60, frameConfig.topLogoSizePct ?? 26)) / 100;
      const rxPct = Math.max(-10, Math.min(95, frameConfig.topLogoXPercent ?? 2)) / 100;
      const tyPct = Math.max(-10, Math.min(95, frameConfig.topLogoYPercent ?? 0.5)) / 100;
      const drawW = Math.round(targetWidth * szPct);
      const drawH = Math.round(drawW * (vh / Math.max(1, vw)));
      const drawX = targetWidth - drawW - Math.round(targetWidth * rxPct);
      const drawY = Math.round(targetHeight * tyPct);
      ctx.save();
      ctx.drawImage(loadedTopLoopLogoVideo, drawX, drawY, drawW, drawH);
      ctx.restore();
    }

    // Draw Title Overlay (with CapCut-style animation, box styles & live spacing/position)
    drawTitleOnCanvas(
      ctx,
      titleText,
      targetWidth,
      targetHeight,
      titleYPercent,
      titleFont,
      titleFontSizePx,
      titleDuration,
      elapsedSec,
      {
        xPercent: titleXPercent,
        animation: titleAnimation,
        accentColor: titleAccentColor,
        boxStyle: titleBoxStyle,
        boxScale: titleBoxScale,
        animDurationSec: titleAnimDurationSec,
        letterSpacingEm: titleLetterSpacing,
        lineHeightMult: titleLineHeight,
        paddingScale: titlePaddingScale,
        maxWidthPct: titleMaxWidthPct,
      }
    );

    // Draw Bouncing Subtitles Overlay (Strict check: only when subtitles are enabled and style is not none)
    // Honor user-chosen subtitle position across ALL aspect ratios (including 1:1, 4:3, 16:9 letterbox)
    const isSubtitleActive = Boolean(subtitlesEnabled) && captionStyle !== 'none' && Boolean(captionChunks?.length);
    if (isSubtitleActive) {
      drawCaptionsOnCanvas(
        ctx,
        captionChunks,
        captionTimestamp,
        targetWidth,
        targetHeight,
        captionStyle,
        captionFont,
        fontSizePx,
        subtitleYPercent,
        textCase,
        subtitlePositionMode,
        subtitleCenterYPercent,
        arabicFont
      );
    }

    // Draw Watermark Overlay (Image or Text badge)
    if (watermarkEnabled && loadedWatermarkImg) {
      const wmOpacity = Math.max(0.05, Math.min(1.0, (watermarkOpacity ?? 80) / 100));
      const wmSizePct = Math.max(5, Math.min(100, watermarkSize ?? 20));
      const wmWidth = Math.max(32, targetWidth * (wmSizePct / 100));
      const wmHeight = wmWidth * (loadedWatermarkImg.height / loadedWatermarkImg.width);
      const wmCenterX = targetWidth * ((watermarkX ?? 88) / 100);
      const wmCenterY = targetHeight * ((watermarkY ?? 8) / 100);

      ctx.save();
      ctx.globalAlpha = wmOpacity;
      ctx.drawImage(loadedWatermarkImg, wmCenterX - wmWidth / 2, wmCenterY - wmHeight / 2, wmWidth, wmHeight);
      ctx.restore();
    } else if (watermarkEnabled && watermarkText?.trim()) {
      const wmOpacity = Math.max(0.05, Math.min(1.0, (watermarkOpacity ?? 80) / 100));
      const wmSizePct = Math.max(5, Math.min(100, watermarkSize ?? 20));
      const wmFontSize = Math.max(14, Math.round(36 * (wmSizePct / 20)));
      const wmCenterX = targetWidth * ((watermarkX ?? 88) / 100);
      const wmCenterY = targetHeight * ((watermarkY ?? 8) / 100);

      ctx.save();
      ctx.globalAlpha = wmOpacity;
      ctx.font = `bold ${wmFontSize}px 'Outfit', sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const textMetrics = ctx.measureText(watermarkText);
      const bgPadX = 14;
      const bgPadY = 8;
      const bgW = textMetrics.width + bgPadX * 2;
      const bgH = wmFontSize + bgPadY * 2;

      ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
      if (typeof (ctx as any).roundRect === 'function') {
        ctx.beginPath();
        (ctx as any).roundRect(wmCenterX - bgW / 2, wmCenterY - bgH / 2, bgW, bgH, 8);
        ctx.fill();
      } else {
        ctx.fillRect(wmCenterX - bgW / 2, wmCenterY - bgH / 2, bgW, bgH);
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillText(watermarkText, wmCenterX, wmCenterY);
      ctx.restore();
    }

    // Create VideoFrame from Canvas and Encode
    const timestampUs = Math.round(frameIndex * (1_000_000 / fps));
    const frame = new (window as any).VideoFrame(canvas, {
      timestamp: timestampUs,
      duration: Math.round(1_000_000 / fps)
    });

    const isKeyFrame = frameIndex % (fps * 2) === 0;
    videoEncoder.encode(frame, { keyFrame: isKeyFrame });
    frame.close();

    // Prevent encoder queue overflow (maintains full hardware GPU throughput without memory crashes)
    while (videoEncoder.encodeQueueSize > 5) {
      await new Promise(r => setTimeout(r, 4));
    }

    frameIndex++;
    currentSec = startTime + frameIndex * frameIntervalSec;

    if (frameIndex % 5 === 0) {
      const pct = Math.min(95, 20 + Math.round((frameIndex / totalFrames) * 75));
      const elapsedSec = (performance.now() - renderStartTime) / 1000;
      const currentFps = elapsedSec > 0.5 ? Math.max(1, Math.round(frameIndex / elapsedSec)) : 30;
      const remainingFrames = Math.max(0, totalFrames - frameIndex);
      const etaSec = currentFps > 0 ? Math.ceil(remainingFrames / currentFps) : 0;

      if (onProgress) {
        onProgress(pct, `Render frame ${frameIndex}/${totalFrames} (${currentFps} fps • sisa ~${etaSec}s)`, {
          frameIndex,
          totalFrames,
          fps: currentFps,
          etaSec,
        });
      }
      await new Promise(r => setTimeout(r, 0));
    }
  }

  if (onProgress) onProgress(96, 'Finalisasi bitstream video pada GPU...');
  await videoEncoder.flush();
  videoEncoder.close();

  if (encodeError) throw encodeError;

  if (onProgress) onProgress(98, 'Muxing container MP4 (Audio + Video)...');
  muxer.finalize();

  const buffer = muxerTarget.buffer;
  const blob = new Blob([buffer], { type: 'video/mp4' });

  if (onProgress) onProgress(100, 'Render Selesai!');
  return blob;
  } finally {
    if (localBlobUrl) {
      try {
        URL.revokeObjectURL(localBlobUrl);
      } catch {
        // ignore
      }
    }
  }
}

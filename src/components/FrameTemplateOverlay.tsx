import React, { useEffect, useRef } from 'react';
import type { AspectRatioOption } from '../types';

export type FrameTemplateId =
  | 'none'
  | 'emerald_gold'
  | 'royal_navy'
  | 'obsidian_cyan'
  | 'warm_cream'
  | 'crimson_luxe'
  | 'bottom_fade'
  | 'desk_monitor';

export interface FrameTemplateTheme {
  id: FrameTemplateId;
  name: string;
  primary: string;
  primaryDark: string;
  accent: string;
  accentDark: string;
  text: string;
  quoteText: string;
  scriptColor: string;
}

export const FRAME_TEMPLATE_THEMES: FrameTemplateTheme[] = [
  {
    id: 'none',
    name: 'Tanpa Frame',
    primary: '#1e293b',
    primaryDark: '#0f172a',
    accent: '#64748b',
    accentDark: '#475569',
    text: '#ffffff',
    quoteText: '#ffffff',
    scriptColor: '#ffffff',
  },
  {
    id: 'emerald_gold',
    name: 'Emerald & Gold',
    primary: '#0e5240',
    primaryDark: '#073529',
    accent: '#f0b429',
    accentDark: '#a97422',
    text: '#ffffff',
    quoteText: '#ffffff',
    scriptColor: '#ffffff',
  },
  {
    id: 'royal_navy',
    name: 'Royal Navy',
    primary: '#102a56',
    primaryDark: '#081834',
    accent: '#e6be63',
    accentDark: '#9e7a2b',
    text: '#ffffff',
    quoteText: '#ffffff',
    scriptColor: '#f8e6b5',
  },
  {
    id: 'obsidian_cyan',
    name: 'Obsidian Neon',
    primary: '#0c1622',
    primaryDark: '#050a10',
    accent: '#00f0ff',
    accentDark: '#0088cc',
    text: '#ffffff',
    quoteText: '#e6fcff',
    scriptColor: '#00f0ff',
  },
  {
    id: 'warm_cream',
    name: 'Cream & Gold',
    primary: '#f6efe2',
    primaryDark: '#e2d3b7',
    accent: '#c26d3a',
    accentDark: '#8c4520',
    text: '#1f2937',
    quoteText: '#1c1917',
    scriptColor: '#ffffff',
  },
  {
    id: 'crimson_luxe',
    name: 'Crimson Luxe',
    primary: '#5c1424',
    primaryDark: '#360913',
    accent: '#e8b94c',
    accentDark: '#9a7122',
    text: '#ffffff',
    quoteText: '#ffffff',
    scriptColor: '#ffe8a8',
  },
  {
    id: 'bottom_fade',
    name: 'Gradasi Hitam',
    primary: '#000000',
    primaryDark: '#000000',
    accent: '#475569',
    accentDark: '#1e293b',
    text: '#ffffff',
    quoteText: '#ffffff',
    scriptColor: '#ffffff',
  },
  {
    id: 'desk_monitor',
    name: 'Desk Monitor',
    primary: '#0b0e14',
    primaryDark: '#05070a',
    accent: '#f59e0b',
    accentDark: '#b45309',
    text: '#ffffff',
    quoteText: '#ffffff',
    scriptColor: '#f59e0b',
  },
];

export interface FrameTemplateConfig {
  templateId: FrameTemplateId;
  scriptLabel: string;
  speakerText: string;
  bottomCenterImageUrl: string;
  bottomCenterImageSize: number; // height multiplier in px at base scale
  watermarkLabel: string;
  showWatermarkPill: boolean;
  // Top-Right / Full-Screen Looping WebM Sticker (Barakah default or custom .webm)
  topLogoEnabled?: boolean;
  topLogoSizePct?: number;   // width % of frame (10 - 60)
  topLogoXPercent?: number;  // offset from right % (-10 - 95)
  topLogoYPercent?: number;  // offset from top % (-10 - 95)
  customStickerUrl?: string;
  customStickerPath?: string;
  customStickerName?: string;
}

export const DEFAULT_FRAME_TEMPLATE_CONFIG: FrameTemplateConfig = {
  templateId: 'none',
  scriptLabel: 'Lorem',
  speakerText: 'LOREM IPSUM SPEAKER',
  bottomCenterImageUrl: '',
  bottomCenterImageSize: 28,
  watermarkLabel: 'LOREM IPSUM',
  showWatermarkPill: false,
  topLogoEnabled: true,
  topLogoSizePct: 26,
  topLogoXPercent: 2,
  topLogoYPercent: 0.5,
};

interface FrameTemplateOverlayProps {
  config: FrameTemplateConfig;
  phoneWidth: number;
  aspectRatio?: AspectRatioOption;
  onChange?: (next: FrameTemplateConfig) => void;
}

function getLetterboxBounds(aspectRatio?: AspectRatioOption): { top: number; bottom: number } | null {
  switch (aspectRatio) {
    case '1:1':
      return { top: 420, bottom: 1500 };
    case '4:3':
      return { top: 555, bottom: 1365 };
    case '16:9':
      return { top: 656, bottom: 1264 };
    default:
      return null;
  }
}

export const FrameTemplateOverlay: React.FC<FrameTemplateOverlayProps> = ({
  config,
  phoneWidth,
  aspectRatio = '9:16',
  onChange,
}) => {
  const topLogoVideoRef = useRef<HTMLVideoElement | null>(null);
  const dragRef = useRef<{
    startX: number;
    startY: number;
    origRightPct: number;
    origTopPct: number;
    rectW: number;
    rectH: number;
  } | null>(null);
  const stickerSrc = config.customStickerUrl || '/logo-overlay-loop/barakah-logo-loop-white.webm';
  const topLogoActive = Boolean(config.topLogoEnabled !== false);
  const hasFrame = Boolean(config.templateId && config.templateId !== 'none');

  useEffect(() => {
    const v = topLogoVideoRef.current;
    if (!topLogoActive || !v) return;
    if (v.readyState >= 1 && !config.customStickerUrl && v.currentTime < 0.6) {
      try {
        v.currentTime = 1.2;
      } catch {
        // ignore seek before ready
      }
    }
    v.play().catch(() => {
      // autoplay blocked by browser policy
    });
  }, [topLogoActive, config.templateId, stickerSrc, config.customStickerUrl]);

  if (!hasFrame && !topLogoActive && !config.bottomCenterImageUrl) return null;

  const theme =
    FRAME_TEMPLATE_THEMES.find((t) => t.id === config.templateId) ||
    FRAME_TEMPLATE_THEMES[1];

  const scale = Math.max(0.45, Math.min(2.2, phoneWidth / 270));
  const logoHeightPx = Math.max(12, Math.round((config.bottomCenterImageSize || 28) * scale));

  return (
    <div
      className="fto-root"
      style={{
        ['--fto-scale' as string]: String(scale),
        ['--fto-primary' as string]: theme.primary,
        ['--fto-accent' as string]: theme.accent,
        ['--fto-text' as string]: theme.text,
        ['--fto-quote-text' as string]: theme.quoteText,
        ['--fto-script-color' as string]: theme.scriptColor,
      }}
    >
      {/* Desk Monitor Full-Frame Background (works for 9:16 Full & 16:9/4:3/1:1 Letterbox!) */}
      {hasFrame && config.templateId === 'desk_monitor' && (
        <img
          src="/frames/desk-monitor-frame.png"
          alt="Desk Monitor Frame"
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'fill',
            pointerEvents: 'none',
          }}
        />
      )}

      {/* Bottom Black Gradient OR Slim Top & Lowered Bottom Curved Ribbon Waves (9:16 & 16:9_landscape only; letterbox uses full rounded-card frame below) */}
      {hasFrame && config.templateId !== 'desk_monitor' && !getLetterboxBounds(aspectRatio) && (
        config.templateId === 'bottom_fade' ? (
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              background:
                'linear-gradient(to top, rgba(0,0,0,0.96) 0%, rgba(0,0,0,0.88) 14%, rgba(0,0,0,0.55) 28%, rgba(0,0,0,0.18) 40%, rgba(0,0,0,0) 50%)',
            }}
          />
        ) : (
          <svg
            className="fto-svg"
            viewBox="0 0 1080 1920"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {/* Top Accent Sweep (lowered slightly for top-right animated logo) */}
            <path
              d="M 0,0 L 1080,0 L 1080,165 Q 680,45 0,92 Z"
              fill={theme.accent}
              opacity="0.92"
            />
            <path
              d="M 0,0 L 1080,0 L 1080,132 Q 640,22 0,58 Z"
              fill={theme.accentDark}
              opacity="0.55"
            />
            {/* Top-Right Deep Ribbon Corner */}
            <path
              d="M 420,0 L 1080,0 L 1080,255 Q 820,125 420,0 Z"
              fill={theme.primary}
            />

            {/* Lowered & Slimmer Bottom Ribbon Sweep */}
            <path
              d="M 0,1688 Q 520,1800 1080,1706 L 1080,1920 L 0,1920 Z"
              fill={theme.accentDark}
              opacity="0.95"
            />
            <path
              d="M 0,1712 Q 520,1828 1080,1732 L 1080,1920 L 0,1920 Z"
              fill={theme.accent}
            />
            {/* Bottom Deep Primary Curve */}
            <path
              d="M 0,1752 Q 540,1858 1080,1770 L 1080,1920 L 0,1920 Z"
              fill={theme.primary}
            />
            <path
              d="M 0,1805 Q 540,1892 1080,1818 L 1080,1920 L 0,1920 Z"
              fill={theme.primaryDark}
              opacity="0.6"
            />
          </svg>
        )
      )}

      {/* Rounded Card Studio Frame with Geometric Pattern for 1:1, 4:3, 16:9 Letterbox & 16:9 Landscape */}
      {hasFrame && config.templateId !== 'desk_monitor' && (() => {
        const bounds = getLetterboxBounds(aspectRatio);
        if (bounds) {
          const t = bounds.top;
          const b = bounds.bottom;
          const insetX = 32;
          const winW = 1080 - insetX * 2;
          const winH = b - t;
          const rad = 46;
          const barStroke = theme.id === 'bottom_fade' ? 'rgba(255,255,255,0.65)' : theme.accent;
          const bgTop = theme.id === 'bottom_fade' ? '#070a10' : theme.primary;
          const bgBot = theme.id === 'bottom_fade' ? '#020408' : theme.primaryDark;
          const patColor =
            theme.id === 'warm_cream'
              ? 'rgba(140, 69, 32, 0.11)'
              : 'rgba(255, 255, 255, 0.06)';
          const gradId = `fto-lb-grad-${theme.id}-${aspectRatio}`;
          const patId = `fto-lb-geo-${theme.id}-${aspectRatio}`;
          const maskId = `fto-lb-mask-${theme.id}-${aspectRatio}`;
          return (
            <svg
              className="fto-svg"
              viewBox="0 0 1080 1920"
              preserveAspectRatio="none"
              aria-hidden="true"
              style={{ zIndex: 29 }}
            >
              <defs>
                <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={bgTop} />
                  <stop offset="50%" stopColor={bgBot} />
                  <stop offset="100%" stopColor={bgTop} />
                </linearGradient>
                {/* Minimalist Islamic 8-point star geometric pattern */}
                <pattern id={patId} width="120" height="120" patternUnits="userSpaceOnUse">
                  <rect x="28" y="28" width="64" height="64" fill="none" stroke={patColor} strokeWidth="1.5" />
                  <rect
                    x="28" y="28" width="64" height="64"
                    fill="none" stroke={patColor} strokeWidth="1.5"
                    transform="rotate(45 60 60)"
                  />
                  <circle cx="60" cy="60" r="46" fill="none" stroke={patColor} strokeWidth="1.2" />
                </pattern>
                {/* Mask cuts out the rounded video window so video shows cleanly inside */}
                <mask id={maskId}>
                  <rect x="0" y="0" width="1080" height="1920" fill="#ffffff" />
                  <rect x={insetX} y={t} width={winW} height={winH} rx={rad} ry={rad} fill="#000000" />
                </mask>
              </defs>
              {/* Full outer themed background + geometric pattern with rounded cutout */}
              <g mask={`url(#${maskId})`}>
                <rect x="0" y="0" width="1080" height="1920" fill={`url(#${gradId})`} />
                <rect x="0" y="0" width="1080" height="1920" fill={`url(#${patId})`} />
              </g>
              {/* Clean rounded accent border hugging the video card */}
              <rect
                x={insetX}
                y={t}
                width={winW}
                height={winH}
                rx={rad}
                ry={rad}
                fill="none"
                stroke={barStroke}
                strokeWidth="5.5"
              />
            </svg>
          );
        }
        if (aspectRatio === '16:9_landscape') {
          const barStroke = theme.id === 'bottom_fade' ? 'rgba(255,255,255,0.45)' : theme.accent;
          const m = 34;
          const len = 76;
          return (
            <svg
              className="fto-svg"
              viewBox="0 0 1920 1080"
              preserveAspectRatio="none"
              aria-hidden="true"
              style={{ zIndex: 29 }}
            >
              <rect x="20" y="20" width="1880" height="1040" rx="10" fill="none" stroke={barStroke} strokeWidth="2.5" opacity="0.48" />
              <path d={`M ${m},${m + len} L ${m},${m} L ${m + len},${m}`} fill="none" stroke={barStroke} strokeWidth="5" opacity="0.92" />
              <path d={`M ${1920 - m - len},${m} L ${1920 - m},${m} L ${1920 - m},${m + len}`} fill="none" stroke={barStroke} strokeWidth="5" opacity="0.92" />
              <path d={`M ${m},${1080 - m - len} L ${m},${1080 - m} L ${m + len},${1080 - m}`} fill="none" stroke={barStroke} strokeWidth="5" opacity="0.92" />
              <path d={`M ${1920 - m - len},${1080 - m} L ${1920 - m},${1080 - m} L ${1920 - m},${1080 - m - len}`} fill="none" stroke={barStroke} strokeWidth="5" opacity="0.92" />
            </svg>
          );
        }
        return null;
      })()}

      {/* Active Looping WebM Sticker (Barakah default or custom .webm) - freely draggable full-screen */}
      {(config.topLogoEnabled !== false) && (
        <video
          key={stickerSrc}
          ref={topLogoVideoRef}
          src={stickerSrc}
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          title={onChange ? 'Drag untuk memindahkan sticker WebM ke seluruh layar' : undefined}
          onLoadedMetadata={(e) => {
            const v = e.currentTarget;
            if (!config.customStickerUrl && v.currentTime < 0.6 && v.duration > 1.5) {
              try {
                v.currentTime = 1.2;
              } catch {
                // ignore
              }
            }
            v.play().catch(() => {});
          }}
          onPointerDown={(e) => {
            if (!onChange) return;
            const parent = e.currentTarget.parentElement;
            if (!parent) return;
            const rect = parent.getBoundingClientRect();
            e.preventDefault();
            e.stopPropagation();
            e.currentTarget.setPointerCapture(e.pointerId);
            e.currentTarget.style.cursor = 'grabbing';
            dragRef.current = {
              startX: e.clientX,
              startY: e.clientY,
              origRightPct: config.topLogoXPercent ?? 2,
              origTopPct: config.topLogoYPercent ?? 0.5,
              rectW: Math.max(1, rect.width),
              rectH: Math.max(1, rect.height),
            };
          }}
          onPointerMove={(e) => {
            const d = dragRef.current;
            if (!d || !onChange) return;
            e.preventDefault();
            const dxPct = ((e.clientX - d.startX) / d.rectW) * 100;
            const dyPct = ((e.clientY - d.startY) / d.rectH) * 100;
            // right increases when dragging left
            const nextRight = Math.round(Math.max(-10, Math.min(95, d.origRightPct - dxPct)) * 2) / 2;
            const nextTop = Math.round(Math.max(-10, Math.min(95, d.origTopPct + dyPct)) * 2) / 2;
            onChange({
              ...config,
              topLogoXPercent: nextRight,
              topLogoYPercent: nextTop,
            });
          }}
          onPointerUp={(e) => {
            if (!dragRef.current) return;
            dragRef.current = null;
            e.currentTarget.style.cursor = onChange ? 'grab' : 'default';
            try {
              e.currentTarget.releasePointerCapture(e.pointerId);
            } catch {
              // ignore
            }
          }}
          onPointerCancel={() => {
            dragRef.current = null;
          }}
          style={{
            position: 'absolute',
            top: `${config.topLogoYPercent ?? 0.5}%`,
            right: `${config.topLogoXPercent ?? 2}%`,
            width: `${config.topLogoSizePct ?? 26}%`,
            height: 'auto',
            display: 'block',
            objectFit: 'contain',
            pointerEvents: onChange ? 'auto' : 'none',
            cursor: onChange ? 'grab' : 'default',
            touchAction: 'none',
            filter: 'drop-shadow(0 2px 6px rgba(0, 0, 0, 0.65))',
            zIndex: 34,
          }}
        />
      )}

      {/* Optional Middle Watermark Pill */}
      {hasFrame && config.showWatermarkPill && config.watermarkLabel.trim() && (
        <div className="fto-watermark-pill">
          <span className="fto-wm-left">PROPERTY OF</span>
          <span className="fto-wm-right">{config.watermarkLabel}</span>
        </div>
      )}

      {/* Speaker Name Pill (centered gold badge under rounded video card for 1:1/4:3/16:9; bottom-left pill+script for 9:16/landscape) */}
      {hasFrame && (() => {
        const bounds = getLetterboxBounds(aspectRatio);
        if (bounds) {
          if (config.templateId === 'bottom_fade' || config.templateId === 'desk_monitor' || !config.speakerText.trim()) return null;
          const topPct = (bounds.bottom / 1920) * 100;
          return (
            <div
              className="fto-speaker-pill"
              style={{
                left: '50%',
                bottom: 'auto',
                top: `${topPct}%`,
                transform: 'translate(-50%, -50%)',
                background: theme.accent,
                color: '#0f172a',
                border: `calc(var(--fto-scale, 1) * 1.4px) solid ${theme.primaryDark}`,
                padding: `calc(var(--fto-scale, 1) * 4.5px) calc(var(--fto-scale, 1) * 14px)`,
                fontSize: `calc(var(--fto-scale, 1) * 9.5px)`,
                fontWeight: 800,
                boxShadow: '0 6px 18px rgba(0, 0, 0, 0.45)',
                zIndex: 33,
              }}
            >
              - {config.speakerText.trim()} -
            </div>
          );
        }
        return (
          <>
            {config.templateId !== 'bottom_fade' && config.templateId !== 'desk_monitor' && config.scriptLabel.trim() && (
              <div className="fto-script-label" style={{ bottom: '11.9%' }}>
                {config.scriptLabel}
              </div>
            )}
            {config.templateId !== 'bottom_fade' && config.templateId !== 'desk_monitor' && config.speakerText.trim() && (
              <div className="fto-speaker-pill" style={{ bottom: '6.6%' }}>
                {config.speakerText}
              </div>
            )}
          </>
        );
      })()}

      {/* Bottom-Center Uploaded Logo / Image */}
      {config.bottomCenterImageUrl && (
        <div className="fto-bottom-center-logo">
          <img
            src={config.bottomCenterImageUrl}
            alt="Frame Logo"
            style={{
              height: `${logoHeightPx}px`,
              maxWidth: `${Math.round(phoneWidth * 0.65)}px`,
              objectFit: 'contain',
              display: 'block',
            }}
          />
        </div>
      )}
    </div>
  );
};

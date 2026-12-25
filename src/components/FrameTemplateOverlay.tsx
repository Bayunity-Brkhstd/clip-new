import React, { useEffect, useRef } from 'react';
import type { AspectRatioOption } from '../types';

export type FrameTemplateId =
  | 'none'
  | 'emerald_gold'
  | 'royal_navy'
  | 'obsidian_cyan'
  | 'warm_cream'
  | 'crimson_luxe'
  | 'bottom_fade';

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
];

export interface FrameTemplateConfig {
  templateId: FrameTemplateId;
  scriptLabel: string;
  speakerText: string;
  bottomCenterImageUrl: string;
  bottomCenterImageSize: number; // height multiplier in px at base scale
  watermarkLabel: string;
  showWatermarkPill: boolean;
  // Top-Right Looping Barakah Logo Watermark
  topLogoEnabled?: boolean;
  topLogoSizePct?: number;   // width % of frame (10 - 60)
  topLogoXPercent?: number;  // offset from right % (-5 - 70)
  topLogoYPercent?: number;  // offset from top % (-5 - 30)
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
  const topLogoActive = Boolean(config.templateId && config.templateId !== 'none' && config.topLogoEnabled !== false);

  useEffect(() => {
    const v = topLogoVideoRef.current;
    if (!topLogoActive || !v) return;
    if (v.readyState >= 1 && v.currentTime < 0.6) {
      try {
        v.currentTime = 1.2;
      } catch {
        // ignore seek before ready
      }
    }
    v.play().catch(() => {
      // autoplay blocked by browser policy
    });
  }, [topLogoActive, config.templateId]);

  if (!config.templateId || config.templateId === 'none') return null;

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
      {/* Bottom Black Gradient OR Slim Top & Lowered Bottom Curved Ribbon Waves */}
      {config.templateId === 'bottom_fade' ? (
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
      )}

      {/* Aspect-Ratio-Aware Pro Bezel Frame for 1:1, 4:3, 16:9 Letterbox & 16:9 Landscape */}
      {(() => {
        const bounds = getLetterboxBounds(aspectRatio);
        if (bounds) {
          const t = bounds.top;
          const b = bounds.bottom;
          const barStroke = theme.id === 'bottom_fade' ? 'rgba(255,255,255,0.45)' : theme.accent;
          const gridBg = theme.id === 'bottom_fade' ? '#070a10' : theme.primaryDark;
          const gridLineColor =
            theme.id === 'warm_cream'
              ? 'rgba(140, 69, 32, 0.14)'
              : theme.id === 'bottom_fade'
                ? 'rgba(255, 255, 255, 0.08)'
                : 'rgba(255, 255, 255, 0.09)';
          const patternId = `fto-grid-${theme.id}-${aspectRatio}`;
          const cornerLen = 78;
          const padX = 28;
          const padY = 18;
          const thick = 5;
          return (
            <svg
              className="fto-svg"
              viewBox="0 0 1080 1920"
              preserveAspectRatio="none"
              aria-hidden="true"
              style={{ zIndex: 29 }}
            >
              <defs>
                <pattern id={patternId} width="60" height="60" patternUnits="userSpaceOnUse">
                  <path
                    d="M 60 0 L 0 0 0 60"
                    fill="none"
                    stroke={gridLineColor}
                    strokeWidth="1.5"
                  />
                </pattern>
              </defs>
              {/* Full Top & Bottom Minimalist Grid Zones (video window stays completely clear) */}
              <rect x="0" y="0" width="1080" height={t} fill={gridBg} opacity="0.96" />
              <rect x="0" y="0" width="1080" height={t} fill={`url(#${patternId})`} />
              <rect x="0" y={b} width="1080" height={1920 - b} fill={gridBg} opacity="0.96" />
              <rect x="0" y={b} width="1080" height={1920 - b} fill={`url(#${patternId})`} />
              {/* Soft inner ambient glow framing the video window */}
              <rect
                x="14"
                y={t}
                width="1052"
                height={b - t}
                fill="none"
                stroke={barStroke}
                strokeWidth="2.5"
                opacity="0.72"
              />
              {/* Precision top & bottom hairline rules */}
              <line x1="0" y1={t} x2="1080" y2={t} stroke={barStroke} strokeWidth="4" opacity="0.92" />
              <line x1="0" y1={b} x2="1080" y2={b} stroke={barStroke} strokeWidth="4" opacity="0.92" />
              <line x1="0" y1={t - 8} x2="1080" y2={t - 8} stroke={barStroke} strokeWidth="1.2" opacity="0.32" />
              <line x1="0" y1={b + 8} x2="1080" y2={b + 8} stroke={barStroke} strokeWidth="1.2" opacity="0.32" />
              {/* Center accent ticks */}
              <rect x="440" y={t - 3} width="200" height="6" rx="3" fill={barStroke} opacity="0.9" />
              <rect x="440" y={b - 3} width="200" height="6" rx="3" fill={barStroke} opacity="0.9" />
              {/* Sleek corner L-brackets around the viewport */}
              <path
                d={`M ${padX},${t + padY + cornerLen} L ${padX},${t + padY} L ${padX + cornerLen},${t + padY}`}
                fill="none" stroke={barStroke} strokeWidth={thick} strokeLinecap="square" opacity="0.95"
              />
              <path
                d={`M ${1080 - padX - cornerLen},${t + padY} L ${1080 - padX},${t + padY} L ${1080 - padX},${t + padY + cornerLen}`}
                fill="none" stroke={barStroke} strokeWidth={thick} strokeLinecap="square" opacity="0.95"
              />
              <path
                d={`M ${padX},${b - padY - cornerLen} L ${padX},${b - padY} L ${padX + cornerLen},${b - padY}`}
                fill="none" stroke={barStroke} strokeWidth={thick} strokeLinecap="square" opacity="0.95"
              />
              <path
                d={`M ${1080 - padX - cornerLen},${b - padY} L ${1080 - padX},${b - padY} L ${1080 - padX},${b - padY - cornerLen}`}
                fill="none" stroke={barStroke} strokeWidth={thick} strokeLinecap="square" opacity="0.95"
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

      {/* Active Looping Logo Watermark (Barakah Logo Loop) - freely draggable full-screen */}
      {(config.topLogoEnabled !== false) && (
        <video
          ref={topLogoVideoRef}
          src="/logo-overlay-loop/barakah-logo-loop-white.webm"
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          title={onChange ? 'Drag untuk memindahkan logo loop ke seluruh layar' : undefined}
          onLoadedMetadata={(e) => {
            const v = e.currentTarget;
            if (v.currentTime < 0.6 && v.duration > 1.5) {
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
      {config.showWatermarkPill && config.watermarkLabel.trim() && (
        <div className="fto-watermark-pill">
          <span className="fto-wm-left">PROPERTY OF</span>
          <span className="fto-wm-right">{config.watermarkLabel}</span>
        </div>
      )}

      {/* Bottom-Left Brush Script Accent Label & Speaker Name Pill (snapped right below video card for 1:1, 4:3, 16:9) */}
      {(() => {
        const speakerBottomPct =
          aspectRatio === '1:1'
            ? 11.4
            : aspectRatio === '4:3'
              ? 18.4
              : aspectRatio === '16:9'
                ? 23.6
                : 6.6;
        const scriptBottomPct =
          aspectRatio === '1:1'
            ? 16.5
            : aspectRatio === '4:3'
              ? 23.5
              : aspectRatio === '16:9'
                ? 28.7
                : 11.9;
        return (
          <>
            {config.templateId !== 'bottom_fade' && config.scriptLabel.trim() && (
              <div className="fto-script-label" style={{ bottom: `${scriptBottomPct}%` }}>
                {config.scriptLabel}
              </div>
            )}
            {config.templateId !== 'bottom_fade' && config.speakerText.trim() && (
              <div className="fto-speaker-pill" style={{ bottom: `${speakerBottomPct}%` }}>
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

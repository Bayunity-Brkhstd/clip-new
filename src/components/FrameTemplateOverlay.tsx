import React, { useEffect, useRef } from 'react';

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
  onChange?: (next: FrameTemplateConfig) => void;
}

export const FrameTemplateOverlay: React.FC<FrameTemplateOverlayProps> = ({
  config,
  phoneWidth,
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

      {/* Bottom-Left Brush Script Accent Label (hidden on bottom_fade gradient template) */}
      {config.templateId !== 'bottom_fade' && config.scriptLabel.trim() && (
        <div className="fto-script-label">{config.scriptLabel}</div>
      )}

      {/* Bottom-Left Speaker Name Pill (hidden on bottom_fade gradient template) */}
      {config.templateId !== 'bottom_fade' && config.speakerText.trim() && (
        <div className="fto-speaker-pill">{config.speakerText}</div>
      )}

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

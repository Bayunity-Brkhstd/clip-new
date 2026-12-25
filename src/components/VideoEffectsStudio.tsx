import React, { useMemo, useState } from 'react';
import { Sparkles, RotateCcw, ShieldCheck, AlertTriangle, FlipHorizontal2, Contrast } from 'lucide-react';
import type { VideoEffectsConfig } from '../types';
import {
  DEFAULT_VIDEO_EFFECTS_CONFIG,
  VIDEO_EFFECT_PRESETS,
  validateCustomFilterClient,
} from './VideoEffectsOverlay';

interface VideoEffectsStudioProps {
  config: VideoEffectsConfig;
  onChange: (next: VideoEffectsConfig) => void;
}

export const VideoEffectsStudio: React.FC<VideoEffectsStudioProps> = ({ config, onChange }) => {
  const [showCustom, setShowCustom] = useState<boolean>(Boolean(config.customFilter?.trim()));

  const update = <K extends keyof VideoEffectsConfig>(key: K, value: VideoEffectsConfig[K]) => {
    onChange({ ...config, [key]: value });
  };

  const validation = useMemo(
    () => validateCustomFilterClient(config.customFilter || ''),
    [config.customFilter]
  );

  const sliders: Array<{
    key: 'brightness' | 'contrast' | 'saturation' | 'hue' | 'blur' | 'sharpen' | 'vignette' | 'grain' | 'sepia';
    label: string;
    min: number;
    max: number;
    step: number;
    format: (v: number) => string;
  }> = [
    { key: 'brightness', label: 'Brightness', min: -0.4, max: 0.4, step: 0.02, format: (v) => `${v >= 0 ? '+' : ''}${Math.round(v * 100)}%` },
    { key: 'contrast', label: 'Contrast', min: 0.5, max: 2.0, step: 0.02, format: (v) => `${Math.round(v * 100)}%` },
    { key: 'saturation', label: 'Saturation', min: 0, max: 2.5, step: 0.05, format: (v) => `${Math.round(v * 100)}%` },
    { key: 'hue', label: 'Hue Shift', min: -180, max: 180, step: 2, format: (v) => `${Math.round(v)}°` },
    { key: 'vignette', label: 'Vignette', min: 0, max: 100, step: 2, format: (v) => `${Math.round(v)}%` },
    { key: 'grain', label: 'Film Grain', min: 0, max: 100, step: 2, format: (v) => `${Math.round(v)}%` },
    { key: 'blur', label: 'Soft Blur', min: 0, max: 12, step: 0.2, format: (v) => `${v.toFixed(1)}` },
    { key: 'sharpen', label: 'Sharpen', min: 0, max: 2.0, step: 0.05, format: (v) => `${v.toFixed(2)}` },
    { key: 'sepia', label: 'Sepia', min: 0, max: 100, step: 2, format: (v) => `${Math.round(v)}%` },
  ];

  return (
    <div
      className="ves-card"
      style={{
        background: 'rgba(10, 14, 24, 0.88)',
        border: '1px solid rgba(0, 240, 255, 0.22)',
        borderRadius: 10,
        padding: '0.9rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.75rem',
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 800, fontSize: '0.88rem', color: '#f8fafc' }}>
            <Sparkles size={15} style={{ color: '#00f0ff' }} />
            Efek Video (Layer di Atas Video)
          </div>
          <div style={{ fontSize: '0.68rem', color: '#94a3b8', marginTop: 2 }}>
            Posisi: tepat di atas video, di bawah Frame, Subtitle, Judul &amp; Watermark.
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.7rem', color: config.enabled ? '#00f0ff' : '#94a3b8', cursor: 'pointer', fontWeight: 700 }}>
            <input
              type="checkbox"
              checked={config.enabled}
              onChange={(e) => update('enabled', e.target.checked)}
              style={{ accentColor: '#00f0ff' }}
            />
            {config.enabled ? 'Aktif' : 'Nonaktif'}
          </label>
          <button
            type="button"
            onClick={() => onChange({ ...DEFAULT_VIDEO_EFFECTS_CONFIG })}
            style={{
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.12)',
              color: '#cbd5e1',
              borderRadius: 6,
              padding: '0.28rem 0.5rem',
              fontSize: '0.68rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.25rem',
              cursor: 'pointer',
            }}
          >
            <RotateCcw size={11} /> Reset
          </button>
        </div>
      </div>

      {/* Presets Grid */}
      <div>
        <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#cbd5e1', marginBottom: '0.4rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
          Preset Warna &amp; Look
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '0.4rem' }}>
          {VIDEO_EFFECT_PRESETS.map((preset) => {
            const active = config.preset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => update('preset', preset.id)}
                style={{
                  background: active ? 'rgba(0, 240, 255, 0.14)' : 'rgba(15, 23, 42, 0.72)',
                  border: active ? '1px solid #00f0ff' : '1px solid rgba(148, 163, 184, 0.2)',
                  borderRadius: 7,
                  padding: '0.42rem 0.35rem',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '0.28rem',
                  cursor: 'pointer',
                }}
              >
                <span
                  style={{
                    width: '100%',
                    height: 14,
                    borderRadius: 4,
                    background: preset.swatch,
                    border: '1px solid rgba(255,255,255,0.2)',
                  }}
                />
                <span style={{ fontSize: '0.65rem', fontWeight: active ? 700 : 600, color: active ? '#e0f2fe' : '#cbd5e1', lineHeight: 1.1, textAlign: 'center' }}>
                  {preset.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Sliders Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '0.55rem' }}>
        {sliders.map((s) => {
          const val = config[s.key];
          return (
            <label
              key={s.key}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.2rem',
                fontSize: '0.66rem',
                color: '#cbd5e1',
                background: 'rgba(15, 23, 42, 0.55)',
                border: '1px solid rgba(148, 163, 184, 0.14)',
                borderRadius: 6,
                padding: '0.4rem 0.5rem',
              }}
            >
              <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>{s.label}</span>
                <strong style={{ color: '#00f0ff', fontFamily: 'var(--font-mono)' }}>{s.format(val)}</strong>
              </span>
              <input
                type="range"
                min={s.min}
                max={s.max}
                step={s.step}
                value={val}
                onChange={(e) => update(s.key, Number(e.target.value))}
                style={{ accentColor: '#00f0ff', width: '100%' }}
              />
            </label>
          );
        })}
      </div>

      {/* Toggles */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
        <button
          type="button"
          onClick={() => update('mirror', !config.mirror)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            padding: '0.38rem 0.65rem',
            borderRadius: 6,
            fontSize: '0.7rem',
            fontWeight: 700,
            cursor: 'pointer',
            background: config.mirror ? 'rgba(0, 240, 255, 0.16)' : 'rgba(15, 23, 42, 0.72)',
            border: config.mirror ? '1px solid #00f0ff' : '1px solid rgba(148, 163, 184, 0.25)',
            color: config.mirror ? '#e0f2fe' : '#cbd5e1',
          }}
        >
          <FlipHorizontal2 size={13} /> Cermin Horizontal (hflip)
        </button>
        <button
          type="button"
          onClick={() => update('invert', !config.invert)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            padding: '0.38rem 0.65rem',
            borderRadius: 6,
            fontSize: '0.7rem',
            fontWeight: 700,
            cursor: 'pointer',
            background: config.invert ? 'rgba(0, 240, 255, 0.16)' : 'rgba(15, 23, 42, 0.72)',
            border: config.invert ? '1px solid #00f0ff' : '1px solid rgba(148, 163, 184, 0.25)',
            color: config.invert ? '#e0f2fe' : '#cbd5e1',
          }}
        >
          <Contrast size={13} /> Invert Warna (negate)
        </button>
        <button
          type="button"
          onClick={() => setShowCustom((v) => !v)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            padding: '0.38rem 0.65rem',
            borderRadius: 6,
            fontSize: '0.7rem',
            fontWeight: 700,
            cursor: 'pointer',
            marginLeft: 'auto',
            background: showCustom ? 'rgba(16, 185, 129, 0.16)' : 'rgba(15, 23, 42, 0.72)',
            border: showCustom ? '1px solid #10b981' : '1px solid rgba(148, 163, 184, 0.25)',
            color: showCustom ? '#a7f3d0' : '#94a3b8',
          }}
        >
          <ShieldCheck size={13} /> Filter FFmpeg Kustom
        </button>
      </div>

      {/* Safe Custom FFmpeg Filter Chain (validated against filters.rs allowlist) */}
      {showCustom && (
        <div
          style={{
            background: 'rgba(2, 6, 23, 0.75)',
            border: '1px solid rgba(16, 185, 129, 0.28)',
            borderRadius: 8,
            padding: '0.6rem 0.7rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.4rem',
          }}
        >
          <div style={{ fontSize: '0.67rem', color: '#a7f3d0', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
            <ShieldCheck size={12} /> Filter Chain Aman (Allowlist filters.rs)
          </div>
          <input
            type="text"
            value={config.customFilter || ''}
            onChange={(e) => update('customFilter', e.target.value)}
            placeholder="cth: eq=contrast=1.15:saturation=1.2,vignette=PI/4.5,cas=0.4"
            style={{
              width: '100%',
              background: '#0f172a',
              border: '1px solid rgba(148, 163, 184, 0.3)',
              borderRadius: 6,
              color: '#f8fafc',
              fontSize: '0.7rem',
              fontFamily: 'var(--font-mono)',
              padding: '0.42rem 0.55rem',
            }}
          />
          {config.customFilter?.trim() && (
            <div style={{ fontSize: '0.64rem', display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
              {validation.accepted.length > 0 && (
                <span style={{ color: '#34d399' }}>
                  ✓ Filter diizinkan: {validation.accepted.join(', ')}
                </span>
              )}
              {validation.rejected.length > 0 && (
                <span style={{ color: '#f87171', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                  <AlertTriangle size={11} /> Ditolak (tidak ada di allowlist): {validation.rejected.join(', ')}
                </span>
              )}
            </div>
          )}
          <div style={{ fontSize: '0.62rem', color: '#64748b' }}>
            Berlaku saat render Server FFmpeg. Contoh filter: <code>eq</code>, <code>hue</code>, <code>cas</code>, <code>colorbalance</code>, <code>colortemperature</code>, <code>rgbashift</code>, <code>pixelize</code>, <code>vignette</code>, <code>noise</code>, <code>deband</code>.
          </div>
        </div>
      )}
    </div>
  );
};

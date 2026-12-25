import React, { useRef } from 'react';
import { Frame, RotateCcw, Upload, Trash2 } from 'lucide-react';
import {
  DEFAULT_FRAME_TEMPLATE_CONFIG,
  FRAME_TEMPLATE_THEMES,
  type FrameTemplateConfig,
} from './FrameTemplateOverlay';

interface FrameTemplateStudioProps {
  config: FrameTemplateConfig;
  onChange: (next: FrameTemplateConfig) => void;
}

export const FrameTemplateStudio: React.FC<FrameTemplateStudioProps> = ({
  config,
  onChange,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const update = <K extends keyof FrameTemplateConfig>(
    key: K,
    value: FrameTemplateConfig[K]
  ) => {
    onChange({ ...config, [key]: value });
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        update('bottomCenterImageUrl', reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const active = config.templateId !== 'none';

  return (
    <div className="fts-card">
      <div className="fts-header">
        <div>
          <span className="fts-heading">
            <Frame size={15} style={{ color: '#f0b429' }} />
            Template Frame Kreator / Quote
          </span>
          <div className="fts-subtitle">
            Pilih gaya frame pita ramping &amp; upload logo di bawah tengah
          </div>
        </div>
        {active && (
          <button
            type="button"
            className="fts-clear-btn"
            style={{ color: '#f0b429', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
            onClick={() =>
              onChange({
                ...DEFAULT_FRAME_TEMPLATE_CONFIG,
                templateId: config.templateId,
                bottomCenterImageUrl: config.bottomCenterImageUrl,
                bottomCenterImageSize: config.bottomCenterImageSize,
              })
            }
          >
            <RotateCcw size={11} /> Reset Lorem
          </button>
        )}
      </div>

      {/* Theme Selector Grid */}
      <div className="fts-theme-grid">
        {FRAME_TEMPLATE_THEMES.map((theme) => (
          <button
            key={theme.id}
            type="button"
            className={`fts-theme-btn ${config.templateId === theme.id ? 'active' : ''}`}
            onClick={() => update('templateId', theme.id)}
          >
            <span className="fts-theme-swatch-row">
              <span className="fts-dot" style={{ background: theme.primary }} />
              <span className="fts-dot" style={{ background: theme.accent }} />
            </span>
            <span className="fts-theme-name">{theme.name}</span>
          </button>
        ))}
      </div>

      {active && (
        <>
          <div className="fts-fields">
            {/* Label Script & Nama Pembicara (hidden for bottom_fade template) */}
            {config.templateId !== 'bottom_fade' && (
              <>
                <div className="fts-field">
                  <div className="fts-label-row">
                    <label className="fts-label">Label Script (Font: Yellowtail)</label>
                    <button
                      type="button"
                      className="fts-clear-btn"
                      onClick={() => update('scriptLabel', '')}
                    >
                      Kosongkan
                    </button>
                  </div>
                  <input
                    type="text"
                    className="fts-input"
                    value={config.scriptLabel}
                    onChange={(e) => update('scriptLabel', e.target.value)}
                    placeholder="Contoh: Lorem"
                  />
                </div>

                <div className="fts-field">
                  <div className="fts-label-row">
                    <label className="fts-label">Nama Pembicara (Font: Outfit)</label>
                    <button
                      type="button"
                      className="fts-clear-btn"
                      onClick={() => update('speakerText', '')}
                    >
                      Kosongkan
                    </button>
                  </div>
                  <input
                    type="text"
                    className="fts-input"
                    value={config.speakerText}
                    onChange={(e) => update('speakerText', e.target.value)}
                    placeholder="LOREM IPSUM SPEAKER"
                  />
                </div>
              </>
            )}

            {/* Upload Image / Logo Bawah Tengah */}
            <div className="fts-field full">
              <div className="fts-label-row">
                <label className="fts-label">Logo / Gambar Bawah Tengah</label>
                {config.bottomCenterImageUrl && (
                  <button
                    type="button"
                    className="fts-clear-btn"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem', color: '#f87171' }}
                    onClick={() => update('bottomCenterImageUrl', '')}
                  >
                    <Trash2 size={11} /> Hapus Gambar
                  </button>
                )}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                style={{ display: 'none' }}
              />
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="fts-upload-btn"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload size={13} />
                  {config.bottomCenterImageUrl ? 'Ganti Gambar' : 'Upload Gambar (PNG/JPG/WebP)'}
                </button>
                {config.bottomCenterImageUrl && (
                  <>
                    <img
                      src={config.bottomCenterImageUrl}
                      alt="Logo preview"
                      className="fts-logo-thumb"
                    />
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.7rem', color: '#cbd5e1' }}>
                      Ukuran:
                      <input
                        type="range"
                        min={16}
                        max={64}
                        value={config.bottomCenterImageSize}
                        onChange={(e) => update('bottomCenterImageSize', Number(e.target.value))}
                        style={{ accentColor: '#f0b429', width: 96 }}
                      />
                      <span>{config.bottomCenterImageSize}px</span>
                    </label>
                  </>
                )}
              </div>
            </div>

            {/* Top-Right Looping Logo Controls (Position & Size) */}
            <div className="fts-field full" style={{ background: 'rgba(6, 14, 18, 0.72)', border: '1px solid rgba(240, 180, 41, 0.25)', borderRadius: 8, padding: '0.6rem 0.7rem' }}>
              <div className="fts-label-row" style={{ marginBottom: '0.45rem' }}>
                <label className="fts-label" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer', color: '#f0b429' }}>
                  <input
                    type="checkbox"
                    checked={config.topLogoEnabled !== false}
                    onChange={(e) => update('topLogoEnabled', e.target.checked)}
                    style={{ accentColor: '#f0b429' }}
                  />
                  Logo Loop Bergerak (Barakah) — Geser Bebas
                </label>
                <button
                  type="button"
                  className="fts-clear-btn"
                  onClick={() =>
                    onChange({
                      ...config,
                      topLogoEnabled: true,
                      topLogoSizePct: 26,
                      topLogoXPercent: 2,
                      topLogoYPercent: 0.5,
                    })
                  }
                >
                  Reset
                </button>
              </div>
              {config.topLogoEnabled !== false && (
                <>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '0.55rem' }}>
                    <label style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', fontSize: '0.67rem', color: '#cbd5e1' }}>
                      <span style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>Ukuran</span>
                        <strong style={{ color: '#f0b429' }}>{config.topLogoSizePct ?? 26}%</strong>
                      </span>
                      <input
                        type="range"
                        min={10}
                        max={60}
                        step={1}
                        value={config.topLogoSizePct ?? 26}
                        onChange={(e) => update('topLogoSizePct', Number(e.target.value))}
                        style={{ accentColor: '#f0b429', width: '100%' }}
                      />
                    </label>
                    <label style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', fontSize: '0.67rem', color: '#cbd5e1' }}>
                      <span style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>Kanan → Kiri</span>
                        <strong style={{ color: '#f0b429' }}>{config.topLogoXPercent ?? 2}%</strong>
                      </span>
                      <input
                        type="range"
                        min={-10}
                        max={95}
                        step={0.5}
                        value={config.topLogoXPercent ?? 2}
                        onChange={(e) => update('topLogoXPercent', Number(e.target.value))}
                        style={{ accentColor: '#f0b429', width: '100%' }}
                      />
                    </label>
                    <label style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', fontSize: '0.67rem', color: '#cbd5e1' }}>
                      <span style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>Atas → Bawah</span>
                        <strong style={{ color: '#f0b429' }}>{config.topLogoYPercent ?? 0.5}%</strong>
                      </span>
                      <input
                        type="range"
                        min={-10}
                        max={95}
                        step={0.5}
                        value={config.topLogoYPercent ?? 0.5}
                        onChange={(e) => update('topLogoYPercent', Number(e.target.value))}
                        style={{ accentColor: '#f0b429', width: '100%' }}
                      />
                    </label>
                  </div>
                  <div style={{ fontSize: '0.63rem', color: '#94a3b8', marginTop: '0.35rem' }}>
                    Tips: Logo bergerak ini juga bisa langsung <strong>di-drag &amp; digeser</strong> bebas ke seluruh layar pada Live Preview.
                  </div>
                </>
              )}
            </div>

            {/* Optional Watermark Pill Tengah */}
            <div className="fts-field full">
              <div className="fts-label-row">
                <label className="fts-label" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={config.showWatermarkPill}
                    onChange={(e) => update('showWatermarkPill', e.target.checked)}
                    style={{ accentColor: '#f0b429' }}
                  />
                  Tampilkan Pill Tengah &ldquo;PROPERTY OF&rdquo;
                </label>
              </div>
              {config.showWatermarkPill && (
                <input
                  type="text"
                  className="fts-input"
                  value={config.watermarkLabel}
                  onChange={(e) => update('watermarkLabel', e.target.value)}
                  placeholder="LOREM IPSUM"
                />
              )}
            </div>
          </div>

          <div className="fts-font-note">
            Font mirip referensi otomatis dimuat:{' '}
            <strong style={{ fontFamily: "'Yellowtail', cursive", fontSize: '0.88rem' }}>Yellowtail</strong> (tulisan script &ldquo;Lorem&rdquo;) &amp;{' '}
            <strong>Outfit</strong> (pill nama pembicara). Untuk kartu quote outline ganda, gunakan opsi <strong>Quote Card</strong> pada menu <strong>Gaya Box Judul</strong>.
          </div>
        </>
      )}
    </div>
  );
};

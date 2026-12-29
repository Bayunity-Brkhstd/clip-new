import React from 'react';
import { Frame, RotateCcw } from 'lucide-react';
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
  const update = <K extends keyof FrameTemplateConfig>(
    key: K,
    value: FrameTemplateConfig[K]
  ) => {
    onChange({ ...config, [key]: value });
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
            Pilih gaya frame pita ramping &amp; label pembicara (Sticker &amp; Logo Loop ada di menu <strong>Sticker &amp; WM</strong>)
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
            {/* Label Script & Nama Pembicara (hidden for bottom_fade & desk_monitor templates) */}
            {config.templateId !== 'bottom_fade' && config.templateId !== 'desk_monitor' && (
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

import React, { useRef, useState } from 'react';
import { Sparkles, Upload, Trash2, RotateCcw, Film } from 'lucide-react';
import type { FrameTemplateConfig } from './FrameTemplateOverlay';

interface StickerLogoStudioProps {
  config: FrameTemplateConfig;
  onChange: (next: FrameTemplateConfig) => void;
}

export const StickerLogoStudio: React.FC<StickerLogoStudioProps> = ({ config, onChange }) => {
  const webmInputRef = useRef<HTMLInputElement | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadingWebm, setUploadingWebm] = useState(false);
  const [uploadMsg, setUploadMsg] = useState<string>('');

  const update = <K extends keyof FrameTemplateConfig>(key: K, value: FrameTemplateConfig[K]) => {
    onChange({ ...config, [key]: value });
  };

  const handleWebmUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.webm')) {
      setUploadMsg('Format harus .webm (video transparan VP9/VP8).');
      return;
    }

    const localBlobUrl = URL.createObjectURL(file);
    setUploadingWebm(true);
    setUploadMsg('Mengunggah sticker WebM...');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/upload-sticker', { method: 'POST', body: fd });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || `HTTP ${res.status}`);
      }
      const data = await res.json();
      onChange({
        ...config,
        topLogoEnabled: true,
        customStickerUrl: data.url || localBlobUrl,
        customStickerPath: data.file_path || '',
        customStickerName: file.name,
      });
      setUploadMsg(`Sticker aktif: ${file.name}`);
    } catch {
      // Fallback to local blob URL for preview/WebCodecs if backend upload fails
      onChange({
        ...config,
        topLogoEnabled: true,
        customStickerUrl: localBlobUrl,
        customStickerPath: '',
        customStickerName: file.name,
      });
      setUploadMsg(`Preview lokal aktif: ${file.name} (gagal upload ke server FFmpeg)`);
    } finally {
      setUploadingWebm(false);
    }
  };

  const handleLogoImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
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

  const stickerEnabled = config.topLogoEnabled !== false;

  return (
    <div
      className="sticker-card studio-card-group"
      style={{
        background: '#13161f',
        border: '1px solid #202534',
        borderRadius: 12,
        padding: '1rem 1.25rem',
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 800, fontSize: '0.92rem', color: '#f1f5f9' }}>
            <Sparkles size={15} style={{ color: '#38bdf8' }} />
            Sticker &amp; Logo Loop (WebM)
          </div>
          <div style={{ fontSize: '0.7rem', color: '#94a3b8', marginTop: 2 }}>
            Gunakan logo loop bawaan atau upload custom sticker video <strong>.webm</strong> (transparan).
          </div>
        </div>
        <button
          type="button"
          onClick={() =>
            onChange({
              ...config,
              topLogoEnabled: true,
              topLogoSizePct: 26,
              topLogoXPercent: 2,
              topLogoYPercent: 0.5,
              customStickerUrl: '',
              customStickerPath: '',
              customStickerName: '',
            })
          }
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.28rem',
            padding: '0.32rem 0.6rem',
            borderRadius: 8,
            background: '#191d28',
            border: '1px solid #202534',
            color: '#cbd5e1',
            fontSize: '0.68rem',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          <RotateCcw size={11} /> Reset Default
        </button>
      </div>

      {/* Custom WebM Video Sticker Controls */}
      <div
        style={{
          background: '#191d28',
          border: '1px solid #202534',
          borderRadius: 10,
          padding: '0.75rem 0.85rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.65rem',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', cursor: 'pointer', fontSize: '0.76rem', fontWeight: 700, color: '#f1f5f9' }}>
            <input
              type="checkbox"
              checked={stickerEnabled}
              onChange={(e) => update('topLogoEnabled', e.target.checked)}
            />
            Aktifkan Sticker Loop Bergerak (WebM)
          </label>
          <span
            style={{
              fontSize: '0.66rem',
              fontWeight: 700,
              padding: '0.16rem 0.55rem',
              borderRadius: 999,
              background: config.customStickerName ? 'rgba(59, 130, 246, 0.16)' : 'rgba(16, 185, 129, 0.16)',
              color: config.customStickerName ? '#60a5fa' : '#34d399',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.3rem',
            }}
          >
            <Film size={11} />
            {config.customStickerName ? config.customStickerName : 'Default: Barakah Loop'}
          </span>
        </div>

        <input
          ref={webmInputRef}
          type="file"
          accept=".webm,video/webm"
          onChange={handleWebmUpload}
          style={{ display: 'none' }}
        />

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            disabled={uploadingWebm}
            onClick={() => webmInputRef.current?.click()}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.48rem 0.85rem',
              borderRadius: 8,
              background: 'rgba(59, 130, 246, 0.14)',
              border: '1px solid rgba(59, 130, 246, 0.45)',
              color: '#60a5fa',
              fontSize: '0.74rem',
              fontWeight: 700,
              cursor: uploadingWebm ? 'wait' : 'pointer',
            }}
          >
            <Upload size={13} />
            {uploadingWebm
              ? 'Mengunggah...'
              : config.customStickerName
                ? 'Ganti Sticker (.webm)'
                : 'Upload Custom Sticker (.webm)'}
          </button>

          {config.customStickerName && (
            <button
              type="button"
              onClick={() => {
                onChange({
                  ...config,
                  customStickerUrl: '',
                  customStickerPath: '',
                  customStickerName: '',
                });
                setUploadMsg('Kembali ke default Barakah Logo Loop.');
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem',
                padding: '0.45rem 0.7rem',
                borderRadius: 8,
                background: 'rgba(244, 63, 94, 0.12)',
                border: '1px solid rgba(244, 63, 94, 0.35)',
                color: '#fb7185',
                fontSize: '0.72rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <Trash2 size={12} /> Pakai Default
            </button>
          )}
        </div>

        {uploadMsg && (
          <div style={{ fontSize: '0.67rem', color: '#94a3b8' }}>{uploadMsg}</div>
        )}

        {stickerEnabled && (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '0.6rem', marginTop: '0.15rem' }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', fontSize: '0.68rem', color: '#cbd5e1' }}>
                <span style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Ukuran</span>
                  <strong style={{ color: '#38bdf8' }}>{config.topLogoSizePct ?? 26}%</strong>
                </span>
                <input
                  type="range"
                  min={10}
                  max={60}
                  step={1}
                  value={config.topLogoSizePct ?? 26}
                  onChange={(e) => update('topLogoSizePct', Number(e.target.value))}
                />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', fontSize: '0.68rem', color: '#cbd5e1' }}>
                <span style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Kanan → Kiri</span>
                  <strong style={{ color: '#38bdf8' }}>{config.topLogoXPercent ?? 2}%</strong>
                </span>
                <input
                  type="range"
                  min={-10}
                  max={95}
                  step={0.5}
                  value={config.topLogoXPercent ?? 2}
                  onChange={(e) => update('topLogoXPercent', Number(e.target.value))}
                />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', fontSize: '0.68rem', color: '#cbd5e1' }}>
                <span style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Atas → Bawah</span>
                  <strong style={{ color: '#38bdf8' }}>{config.topLogoYPercent ?? 0.5}%</strong>
                </span>
                <input
                  type="range"
                  min={-10}
                  max={95}
                  step={0.5}
                  value={config.topLogoYPercent ?? 0.5}
                  onChange={(e) => update('topLogoYPercent', Number(e.target.value))}
                />
              </label>
            </div>
            <div style={{ fontSize: '0.64rem', color: '#94a3b8' }}>
              Tips: Sticker WebM ini bisa langsung <strong>di-drag &amp; digeser</strong> bebas ke seluruh layar pada Live Preview.
            </div>
          </>
        )}
      </div>

      {/* Bottom-Center Static Logo / Image (moved from Frame) */}
      <div
        style={{
          background: '#191d28',
          border: '1px solid #202534',
          borderRadius: 10,
          padding: '0.75rem 0.85rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.55rem',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#e2e8f0' }}>
            Logo / Gambar Bawah Tengah (Opsional)
          </span>
          {config.bottomCenterImageUrl && (
            <button
              type="button"
              onClick={() => update('bottomCenterImageUrl', '')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.2rem',
                background: 'none',
                border: 'none',
                color: '#fb7185',
                fontSize: '0.7rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <Trash2 size={11} /> Hapus
            </button>
          )}
        </div>
        <input
          ref={logoInputRef}
          type="file"
          accept="image/*"
          onChange={handleLogoImageUpload}
          style={{ display: 'none' }}
        />
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => logoInputRef.current?.click()}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              padding: '0.45rem 0.8rem',
              borderRadius: 8,
              background: '#0f1420',
              border: '1px dashed #2d3c5c',
              color: '#cbd5e1',
              fontSize: '0.72rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <Upload size={13} />
            {config.bottomCenterImageUrl ? 'Ganti Gambar' : 'Upload Gambar (PNG/JPG/WebP)'}
          </button>
          {config.bottomCenterImageUrl && (
            <>
              <img
                src={config.bottomCenterImageUrl}
                alt="Logo preview"
                style={{ height: 28, maxWidth: 90, objectFit: 'contain', borderRadius: 4, background: '#0b0d12', padding: 2 }}
              />
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.7rem', color: '#cbd5e1' }}>
                Ukuran:
                <input
                  type="range"
                  min={16}
                  max={64}
                  value={config.bottomCenterImageSize}
                  onChange={(e) => update('bottomCenterImageSize', Number(e.target.value))}
                  style={{ width: 96 }}
                />
                <span>{config.bottomCenterImageSize}px</span>
              </label>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

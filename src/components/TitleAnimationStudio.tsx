import React, { useRef, useState } from 'react';
import { Sparkles, RotateCcw, Scissors, CheckCircle2 } from 'lucide-react';
import type { TitleAnimationOption, TitleBoxStyleOption, TitleDurationOption } from '../types';

export interface TitleAnimationTemplate {
  id: TitleAnimationOption;
  label: string;
  desc: string;
  source?: 'CapCut' | 'Concat';
}

export const TITLE_ANIMATION_TEMPLATES: TitleAnimationTemplate[] = [
  { id: 'pop_bounce', label: 'Pop Bounce', desc: 'CapCut spring bounce', source: 'CapCut' },
  { id: 'slide_up', label: 'Slide Up', desc: 'Smooth naik dari bawah', source: 'CapCut' },
  { id: 'zoom_impact', label: 'Zoom Impact', desc: 'Punch slam zoom', source: 'CapCut' },
  { id: 'neon_pulse', label: 'Neon Glow', desc: 'Kilau neon berdenyut', source: 'CapCut' },
  { id: 'type_reveal', label: 'Typewriter', desc: 'Reveal kiri ke kanan', source: 'CapCut' },
  { id: 'fade_clean', label: 'Clean Fade', desc: 'Sinematik halus', source: 'CapCut' },
  // Ported directly from Concat titles.rs & lib.rs keyframe curves
  { id: 'concat_pop', label: 'Concat Pop', desc: 'Scale 0.7 → 1.08 → 1.0', source: 'Concat' },
  { id: 'concat_bounce', label: 'Concat Bounce', desc: 'Drop -45% & pantul 13.5%', source: 'Concat' },
  { id: 'concat_rise', label: 'Concat Rise', desc: 'Naik +35% + fade halus', source: 'Concat' },
  { id: 'concat_fade', label: 'Concat Fade', desc: 'Ease-out opacity bersih', source: 'Concat' },
  { id: 'concat_slam', label: 'Title Slam', desc: 'Scale 1.55 + blur reveal', source: 'Concat' },
  { id: 'concat_plate', label: 'Plate Wipe', desc: 'Masking clip-path kiri→kanan', source: 'Concat' },
];

const DURATION_OPTIONS: Array<{ id: TitleDurationOption; label: string }> = [
  { id: '3s', label: '3 Detik' },
  { id: '5s', label: '5 Detik' },
  { id: '10s', label: '10 Detik' },
  { id: 'entire', label: 'Sepanjang Klip' },
];

function fmtTime(sec: number): string {
  const s = Math.max(0, isFinite(sec) ? sec : 0);
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(mins).padStart(2, '0')}:${rem < 10 ? '0' : ''}${rem.toFixed(1)}`;
}

interface TitleAnimationStudioProps {
  enabled: boolean;
  onToggleEnabled: (enabled: boolean) => void;
  titleAnimation: TitleAnimationOption;
  onChangeAnimation: (anim: TitleAnimationOption) => void;
  titleText: string;
  onChangeTitleText: (text: string) => void;
  titleAccentColor: string;
  onChangeAccentColor: (color: string) => void;
  titleBoxStyle: TitleBoxStyleOption;
  onChangeBoxStyle: (style: TitleBoxStyleOption) => void;
  titleDuration: TitleDurationOption;
  onChangeDuration: (dur: TitleDurationOption) => void;
  titleAnimDurationSec: number;
  onChangeAnimDurationSec: (sec: number) => void;
  // Live edit spacing & position controls
  titleFontSizePx: number;
  onChangeTitleFontSizePx: (v: number) => void;
  titleBoxScale: number;
  onChangeTitleBoxScale: (v: number) => void;
  titleLetterSpacing: number;
  onChangeLetterSpacing: (v: number) => void;
  titleLineHeight: number;
  onChangeLineHeight: (v: number) => void;
  titlePaddingScale: number;
  onChangePaddingScale: (v: number) => void;
  titleMaxWidthPct: number;
  onChangeMaxWidthPct: (v: number) => void;
  titleYPercent: number;
  onChangeTitleY: (v: number) => void;
  titleXPercent: number;
  onChangeTitleX: (v: number) => void;
  onResetLayout: () => void;
  clipStart: number;
  clipEnd: number;
  videoDuration: number;
  currentTime: number;
  onChangeClipRange: (newStart: number, newEnd: number) => void;
  onSeekToTime: (seconds: number) => void;
  onReplayPreview?: () => void;
  animDockTab?: 'none' | 'anim' | 'templates' | 'style';
  onChangeAnimDockTab?: (tab: 'none' | 'anim' | 'templates' | 'style') => void;
  isLoadingSubtitles?: boolean;
  subtitleLoadingText?: string;
  subtitleLoadedText?: string;
  extendedDeltaSec?: number;
  extendedSide?: 'left' | 'right' | 'both' | null;
}

export const TitleAnimationStudio: React.FC<TitleAnimationStudioProps> = ({
  enabled,
  onToggleEnabled,
  titleAnimation,
  titleText,
  onChangeTitleText,
  titleAccentColor,
  titleBoxStyle,
  titleDuration,
  onChangeDuration,
  titleAnimDurationSec,
  titleFontSizePx,
  onChangeTitleFontSizePx,
  titleBoxScale,
  onChangeTitleBoxScale,
  titleLetterSpacing,
  onChangeLetterSpacing,
  titleLineHeight,
  onChangeLineHeight,
  titlePaddingScale,
  onChangePaddingScale,
  titleMaxWidthPct,
  onChangeMaxWidthPct,
  titleYPercent,
  onChangeTitleY,
  titleXPercent,
  onChangeTitleX,
  onResetLayout,
  clipStart,
  clipEnd,
  videoDuration,
  currentTime,
  onChangeClipRange,
  onSeekToTime,
  onReplayPreview,
  animDockTab = 'none',
  onChangeAnimDockTab,
  isLoadingSubtitles = false,
  subtitleLoadingText = '',
  subtitleLoadedText = '',
  extendedDeltaSec = 0,
  extendedSide = null,
}) => {
  const [replayKey, setReplayKey] = useState(0);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    mode: 'left' | 'right' | 'window';
    startX: number;
    origStart: number;
    origEnd: number;
  } | null>(null);

  const safeTotal = Math.max(clipEnd + 10, videoDuration || 0, 60);
  const safeStart = Math.max(0, Math.min(safeTotal - 1, clipStart));
  const safeEnd = Math.max(safeStart + 1, Math.min(safeTotal, clipEnd));
  const cropDur = Math.max(1, safeEnd - safeStart);

  const leftPct = (safeStart / safeTotal) * 100;
  const widthPct = Math.max(1.5, ((safeEnd - safeStart) / safeTotal) * 100);
  const playheadPct = Math.max(0, Math.min(100, (currentTime / safeTotal) * 100));

  const startDrag = (e: React.PointerEvent, mode: 'left' | 'right' | 'window') => {
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragStateRef.current = {
      mode,
      startX: e.clientX,
      origStart: safeStart,
      origEnd: safeEnd,
    };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const st = dragStateRef.current;
    const track = trackRef.current;
    if (!st || !track) return;
    const rect = track.getBoundingClientRect();
    if (rect.width <= 0) return;
    const deltaSec = ((e.clientX - st.startX) / rect.width) * safeTotal;

    if (st.mode === 'left') {
      const nextStart = Math.max(0, Math.min(st.origEnd - 1, st.origStart + deltaSec));
      onChangeClipRange(Number(nextStart.toFixed(1)), st.origEnd);
      onSeekToTime(nextStart);
    } else if (st.mode === 'right') {
      const nextEnd = Math.min(safeTotal, Math.max(st.origStart + 1, st.origEnd + deltaSec));
      onChangeClipRange(st.origStart, Number(nextEnd.toFixed(1)));
      onSeekToTime(nextEnd);
    } else {
      const winLen = st.origEnd - st.origStart;
      let nextStart = st.origStart + deltaSec;
      nextStart = Math.max(0, Math.min(safeTotal - winLen, nextStart));
      onChangeClipRange(Number(nextStart.toFixed(1)), Number((nextStart + winLen).toFixed(1)));
      onSeekToTime(nextStart);
    }
  };

  const endDrag = () => {
    dragStateRef.current = null;
  };

  const effectiveAnim: TitleAnimationOption = titleAnimation === 'none' ? 'pop_bounce' : titleAnimation;

  return (
    <div className="tas-card">
      <div className="tas-header">
        <div className="tas-title-group">
          <span className="tas-heading">
            <Sparkles size={15} style={{ color: '#00f0ff' }} />
            Template Animasi Judul (CapCut Style)
          </span>
          <span className="tas-subtitle">
            Edit teks judul animasi + geser timeline crop langsung (tampil di preview video)
          </span>
        </div>
        <button
          type="button"
          className={`tas-mode-toggle ${enabled ? 'active' : ''}`}
          onClick={() => onToggleEnabled(!enabled)}
        >
          {enabled ? '● Mode Aktif' : 'Aktifkan Mode Judul'}
        </button>
      </div>

      {enabled && (
        <>
          {/* Live Animated Title Preview */}
          <div className="tas-section">
            <div className="tas-label-row">
              <span className="tas-label">Preview Animasi Judul</span>
              <span className="tas-label" style={{ color: '#00f0ff' }}>
                {TITLE_ANIMATION_TEMPLATES.find(t => t.id === effectiveAnim)?.label}
              </span>
            </div>
            <div
              className="tas-preview-stage"
              style={{ ['--tas-accent' as string]: titleAccentColor }}
            >
              <button
                type="button"
                className="tas-replay-btn"
                onClick={() => {
                  setReplayKey(k => k + 1);
                  onReplayPreview?.();
                }}
                title="Putar ulang animasi di preview"
              >
                <RotateCcw size={11} /> Replay
              </button>
              <span
                key={`${effectiveAnim}_${titleBoxStyle}_${replayKey}`}
                className={`tas-preview-text box-${titleBoxStyle} tas-anim-${effectiveAnim}`}
                style={{
                  letterSpacing: `${titleLetterSpacing}em`,
                  lineHeight: titleLineHeight,
                  maxWidth: `${titleMaxWidthPct}%`,
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                  animationDuration: `${titleAnimDurationSec}s`,
                }}
              >
                {titleText.trim() || 'JUDUL CLIP KEREN KAMU'}
              </span>
            </div>
          </div>

          {/* Editable Title Text */}
          <div className="tas-section">
            <div className="tas-label-row">
              <span className="tas-label">Teks Judul (Bisa Diedit)</span>
              <span className="tas-subtitle">{titleText.length} karakter</span>
            </div>
            <textarea
              className="tas-textarea"
              value={titleText}
              onChange={(e) => onChangeTitleText(e.target.value)}
              placeholder="Ketik judul clip yang tampil dengan animasi..."
            />
          </div>

          {/* Compact 3-Button Panel Switcher (opens left dock per category) */}
          <div className="tas-section">
            <div className="tas-label-row">
              <span className="tas-label">Panel Pengaturan Judul (Buka di Kiri)</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '0.45rem' }}>
              {[
                { id: 'anim' as const, label: 'Animasi', sub: TITLE_ANIMATION_TEMPLATES.find(t => t.id === effectiveAnim)?.label || 'Pop' },
                { id: 'templates' as const, label: 'Template Judul', sub: 'Viral · Box · Concat' },
                { id: 'style' as const, label: 'Font & Gaya', sub: 'Font · Aksen · Spacing' },
              ].map((btn) => {
                const isOpen = animDockTab === btn.id;
                return (
                  <button
                    key={btn.id}
                    type="button"
                    className={`tas-tpl-btn ${isOpen ? 'active' : ''}`}
                    onClick={() => onChangeAnimDockTab?.(isOpen ? 'none' : btn.id)}
                    style={{ textAlign: 'center', alignItems: 'center', padding: '0.52rem 0.35rem' }}
                  >
                    <span className="tas-tpl-name" style={{ fontSize: '0.76rem' }}>{btn.label}</span>
                    <span className="tas-tpl-desc" style={{ fontSize: '0.62rem' }}>{btn.sub}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Display Duration */}
          <div className="tas-section">
            <div className="tas-label-row">
              <span className="tas-label">Durasi Tampil Judul</span>
            </div>
            <div className="tas-pill-row">
              {DURATION_OPTIONS.map(d => (
                <button
                  key={d.id}
                  type="button"
                  className={`tas-pill ${titleDuration === d.id ? 'active' : ''}`}
                  onClick={() => {
                    onChangeDuration(d.id);
                    setReplayKey(k => k + 1);
                    onReplayPreview?.();
                  }}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          {/* Live Edit: Spacing, Padding, Width & Position */}
          <div className="tas-section" style={{ background: 'rgba(6, 12, 22, 0.72)', border: '1px solid rgba(0, 240, 255, 0.2)', borderRadius: 10, padding: '0.7rem' }}>
            <div className="tas-label-row" style={{ marginBottom: '0.55rem' }}>
              <span className="tas-label" style={{ color: '#00f0ff' }}>Live Edit Spacing &amp; Posisi Judul</span>
              <button
                type="button"
                className="tas-pill"
                onClick={onResetLayout}
                style={{ fontSize: '0.66rem', padding: '0.16rem 0.45rem' }}
              >
                <RotateCcw size={10} style={{ marginRight: 3, verticalAlign: 'middle' }} />
                Reset
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '0.55rem 0.85rem' }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', fontSize: '0.68rem', color: '#cbd5e1' }}>
                <span style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Ukuran Font</span>
                  <strong style={{ color: '#00f0ff' }}>{titleFontSizePx}px</strong>
                </span>
                <input
                  type="range"
                  min={24}
                  max={150}
                  step={1}
                  value={titleFontSizePx}
                  onChange={(e) => onChangeTitleFontSizePx(Number(e.target.value))}
                  style={{ accentColor: '#00f0ff', width: '100%' }}
                />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', fontSize: '0.68rem', color: '#cbd5e1' }}>
                <span style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Ukuran Box (Scale)</span>
                  <strong style={{ color: '#00f0ff' }}>{titleBoxScale.toFixed(2)}x</strong>
                </span>
                <input
                  type="range"
                  min={0.6}
                  max={1.6}
                  step={0.05}
                  value={titleBoxScale}
                  onChange={(e) => onChangeTitleBoxScale(Number(e.target.value))}
                  style={{ accentColor: '#00f0ff', width: '100%' }}
                />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', fontSize: '0.68rem', color: '#cbd5e1' }}>
                <span style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Posisi Vertikal (Y)</span>
                  <strong style={{ color: '#00f0ff' }}>{Math.round(titleYPercent)}%</strong>
                </span>
                <input
                  type="range"
                  min={0}
                  max={95}
                  step={0.5}
                  value={titleYPercent}
                  onChange={(e) => onChangeTitleY(Number(e.target.value))}
                  style={{ accentColor: '#00f0ff', width: '100%' }}
                />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', fontSize: '0.68rem', color: '#cbd5e1' }}>
                <span style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Posisi Horizontal (X)</span>
                  <strong style={{ color: '#00f0ff' }}>{Math.round(titleXPercent)}%</strong>
                </span>
                <input
                  type="range"
                  min={15}
                  max={85}
                  step={0.5}
                  value={titleXPercent}
                  onChange={(e) => onChangeTitleX(Number(e.target.value))}
                  style={{ accentColor: '#00f0ff', width: '100%' }}
                />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', fontSize: '0.68rem', color: '#cbd5e1' }}>
                <span style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Spasi Huruf</span>
                  <strong style={{ color: '#00f0ff' }}>{titleLetterSpacing.toFixed(2)}em</strong>
                </span>
                <input
                  type="range"
                  min={-0.04}
                  max={0.22}
                  step={0.01}
                  value={titleLetterSpacing}
                  onChange={(e) => onChangeLetterSpacing(Number(e.target.value))}
                  style={{ accentColor: '#00f0ff', width: '100%' }}
                />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', fontSize: '0.68rem', color: '#cbd5e1' }}>
                <span style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Jarak Baris</span>
                  <strong style={{ color: '#00f0ff' }}>{titleLineHeight.toFixed(2)}</strong>
                </span>
                <input
                  type="range"
                  min={0.9}
                  max={1.65}
                  step={0.05}
                  value={titleLineHeight}
                  onChange={(e) => onChangeLineHeight(Number(e.target.value))}
                  style={{ accentColor: '#00f0ff', width: '100%' }}
                />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', fontSize: '0.68rem', color: '#cbd5e1' }}>
                <span style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Padding Box</span>
                  <strong style={{ color: '#00f0ff' }}>{titlePaddingScale.toFixed(1)}x</strong>
                </span>
                <input
                  type="range"
                  min={0.3}
                  max={1.6}
                  step={0.1}
                  value={titlePaddingScale}
                  onChange={(e) => onChangePaddingScale(Number(e.target.value))}
                  style={{ accentColor: '#00f0ff', width: '100%' }}
                />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', fontSize: '0.68rem', color: '#cbd5e1' }}>
                <span style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Lebar Maks Box</span>
                  <strong style={{ color: '#00f0ff' }}>{Math.round(titleMaxWidthPct)}%</strong>
                </span>
                <input
                  type="range"
                  min={50}
                  max={94}
                  step={1}
                  value={titleMaxWidthPct}
                  onChange={(e) => onChangeMaxWidthPct(Number(e.target.value))}
                  style={{ accentColor: '#00f0ff', width: '100%' }}
                />
              </label>
            </div>
          </div>

          {/* Draggable Timeline Crop */}
          <div className="tas-section">
            <div className="tas-label-row">
              <span className="tas-label" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                <Scissors size={13} style={{ color: '#00f0ff' }} /> Timeline Crop (Geser IN / OUT / Window)
              </span>
            </div>
            <div className="tas-timeline-wrap">
              <div className="tas-time-readout">
                <span>IN: <span className="tas-time-badge">{fmtTime(safeStart)}</span></span>
                <span>OUT: <span className="tas-time-badge">{fmtTime(safeEnd)}</span></span>
                <span>DUR: <span className="tas-time-badge">{cropDur.toFixed(1)}s</span></span>
              </div>

              <div
                ref={trackRef}
                className="tas-track"
                onPointerMove={onPointerMove}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                onClick={(e) => {
                  if (dragStateRef.current) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  if (rect.width <= 0) return;
                  const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                  onSeekToTime(Number((pct * safeTotal).toFixed(1)));
                }}
              >
                <div
                  className={`tas-window ${isLoadingSubtitles ? 'loading' : ''}`}
                  style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                  onPointerDown={(e) => startDrag(e, 'window')}
                  title="Geser seluruh range crop ke kiri/kanan"
                >
                  {isLoadingSubtitles && (extendedSide === 'left' || extendedSide === 'both') && (
                    <div className="tas-extend-shimmer" style={{ left: 0, width: '24%' }} />
                  )}
                  {isLoadingSubtitles && (extendedSide === 'right' || extendedSide === 'both') && (
                    <div className="tas-extend-shimmer" style={{ right: 0, width: '24%' }} />
                  )}
                  <div
                    className="tas-handle left"
                    onPointerDown={(e) => startDrag(e, 'left')}
                    title="Geser titik mulai (IN)"
                  />
                  <span>{cropDur.toFixed(0)}s</span>
                  <div
                    className="tas-handle right"
                    onPointerDown={(e) => startDrag(e, 'right')}
                    title="Geser titik akhir (OUT)"
                  />
                </div>
                <div className="tas-playhead" style={{ left: `${playheadPct}%` }} />
              </div>

              <div className="tas-track-ticks">
                <span>00:00.0</span>
                <span>{fmtTime(safeTotal * 0.25)}</span>
                <span>{fmtTime(safeTotal * 0.5)}</span>
                <span>{fmtTime(safeTotal * 0.75)}</span>
                <span>{fmtTime(safeTotal)}</span>
              </div>

              {isLoadingSubtitles && (
                <div className="tas-whisper-loader" role="status" aria-live="polite">
                  <div className="tas-whisper-loader-left">
                    <span className="tas-whisper-wave" aria-hidden="true">
                      <i /><i /><i /><i />
                    </span>
                    <span>{subtitleLoadingText || 'Whisper memuat subtitle tambahan baru...'}</span>
                  </div>
                  <span className="tas-whisper-badge">
                    {extendedDeltaSec > 0 ? `+${extendedDeltaSec.toFixed(1)}s` : 'Sync...'}
                  </span>
                  <div className="tas-whisper-progress" />
                </div>
              )}

              {!isLoadingSubtitles && subtitleLoadedText && (
                <div className="tas-whisper-loader done" role="status" aria-live="polite">
                  <div className="tas-whisper-loader-left">
                    <CheckCircle2 size={14} style={{ color: '#34d399', flexShrink: 0 }} />
                    <span>{subtitleLoadedText}</span>
                  </div>
                  <span className="tas-whisper-badge">Ready</span>
                </div>
              )}

              <div className="tas-timeline-actions">
                <button
                  type="button"
                  className="tas-pill"
                  onClick={() => onChangeClipRange(Math.max(0, Number((safeStart - 1).toFixed(1))), safeEnd)}
                >
                  IN -1s
                </button>
                <button
                  type="button"
                  className="tas-pill"
                  onClick={() => onChangeClipRange(Math.min(safeEnd - 1, Number((safeStart + 1).toFixed(1))), safeEnd)}
                >
                  IN +1s
                </button>
                <button
                  type="button"
                  className="tas-pill"
                  onClick={() => {
                    const next = Math.max(0, Math.min(safeEnd - 1, Number(currentTime.toFixed(1))));
                    onChangeClipRange(next, safeEnd);
                  }}
                >
                  Set IN = Playhead
                </button>
                <button
                  type="button"
                  className="tas-pill"
                  onClick={() => {
                    const next = Math.min(safeTotal, Math.max(safeStart + 1, Number(currentTime.toFixed(1))));
                    onChangeClipRange(safeStart, next);
                  }}
                >
                  Set OUT = Playhead
                </button>
                <button
                  type="button"
                  className="tas-pill"
                  onClick={() => onChangeClipRange(safeStart, Math.max(safeStart + 1, Number((safeEnd - 1).toFixed(1))))}
                >
                  OUT -1s
                </button>
                <button
                  type="button"
                  className="tas-pill"
                  onClick={() => onChangeClipRange(safeStart, Math.min(safeTotal, Number((safeEnd + 1).toFixed(1))))}
                >
                  OUT +1s
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

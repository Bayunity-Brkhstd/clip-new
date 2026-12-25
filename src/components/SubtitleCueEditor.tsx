import React, { useEffect, useRef, useState } from 'react';
import type { SubtitleCue } from '../types';
import { formatTimecode, parseTimecode, splitCue, deleteCue, addCue, deoverlapCues } from '../utils/subtitleUtils';
import { hasArabicText } from '../services/captionUtils';

export interface SubtitleCueEditorProps {
  cues: SubtitleCue[];
  currentTime: number;       // Absolute global video player currentTime (seconds)
  clipStartTime: number;     // Absolute clip start time (seconds)
  clipEndTime: number;       // Absolute clip end time (seconds)
  onChangeCues: (updatedCues: SubtitleCue[]) => void;
  onSeekToTime: (absoluteSeconds: number) => void;
  onResetToOriginal: () => void;
  disabled?: boolean;
}

export const SubtitleCueEditor: React.FC<SubtitleCueEditorProps> = ({
  cues,
  currentTime,
  clipStartTime,
  clipEndTime,
  onChangeCues,
  onSeekToTime,
  onResetToOriginal,
  disabled = false,
}) => {
  const clipDuration = Math.max(1, clipEndTime - clipStartTime);
  const relTime = Math.max(0, Math.min(clipDuration, currentTime - clipStartTime));

  const [autoScroll, setAutoScroll] = useState<boolean>(true);
  const listContainerRef = useRef<HTMLDivElement | null>(null);
  const activeRowRef = useRef<HTMLDivElement | null>(null);

  // Auto-scroll list when the active cue changes during playback
  useEffect(() => {
    if (!autoScroll || !activeRowRef.current || !listContainerRef.current) return;
    activeRowRef.current.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest'
    });
  }, [relTime, autoScroll]);

  // Update text for a specific cue
  const handleTextChange = (id: string, newText: string) => {
    const updated = cues.map(cue => {
      if (cue.id === id) {
        return { ...cue, text: newText, isEdited: true };
      }
      return cue;
    });
    onChangeCues(updated);
  };

  // Update start time with anti-overlap clamping
  const handleStartTimeChange = (id: string, rawVal: string) => {
    const parsed = parseTimecode(rawVal);
    const updated = cues.map(cue => {
      if (cue.id === id) {
        const safeStart = Math.max(0, Math.min(cue.end - 0.2, parsed));
        return { ...cue, start: Math.round(safeStart * 10) / 10, isEdited: true };
      }
      return cue;
    });
    onChangeCues(deoverlapCues(updated, clipDuration));
  };

  // Update end time with anti-overlap clamping
  const handleEndTimeChange = (id: string, rawVal: string) => {
    const parsed = parseTimecode(rawVal);
    const updated = cues.map(cue => {
      if (cue.id === id) {
        const safeEnd = Math.min(clipDuration, Math.max(cue.start + 0.2, parsed));
        return { ...cue, end: Math.round(safeEnd * 10) / 10, isEdited: true };
      }
      return cue;
    });
    onChangeCues(deoverlapCues(updated, clipDuration));
  };

  const handleSplit = (id: string) => {
    const targetCue = cues.find(c => c.id === id);
    const splitAt = (targetCue && relTime > targetCue.start + 0.2 && relTime < targetCue.end - 0.2)
      ? relTime
      : undefined;
    const updated = splitCue(cues, id, splitAt);
    onChangeCues(deoverlapCues(updated, clipDuration));
  };

  const handleToggleRtl = (id: string) => {
    const nextCues = cues.map(c => {
      if (c.id !== id) return c;
      const current = c.isRtl ?? hasArabicText(c.text);
      return { ...c, isRtl: !current, isEdited: true };
    });
    onChangeCues(nextCues);
  };

  const handleDelete = (id: string) => {
    const updated = deleteCue(cues, id);
    onChangeCues(deoverlapCues(updated, clipDuration));
  };

  const handleAddAfter = (afterId?: string) => {
    const updated = addCue(cues, clipDuration, afterId);
    onChangeCues(deoverlapCues(updated, clipDuration));
  };

  const handleAutoAlign = () => {
    onChangeCues(deoverlapCues(cues, clipDuration));
  };

  return (
    <div className={`subtitle-cue-editor-wrapper ${disabled ? 'subtitles-dimmed' : ''}`}>
      {/* Header bar */}
      <div className="cue-editor-header">
        <div className="cue-editor-title-group">
          <span className="cue-editor-title">Editor Subtitle Kontekstual</span>
          <span className="cue-count-badge">{cues.length} Baris Audio</span>
        </div>

        <div className="cue-header-actions">
          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              fontSize: '0.7rem',
              color: 'var(--text-muted, #94a3b8)',
              cursor: 'pointer',
              userSelect: 'none',
              marginRight: '0.4rem',
            }}
            title="Otomatis geser baris aktif saat video diputar"
          >
            <input
              type="checkbox"
              checked={autoScroll}
              onChange={e => setAutoScroll(e.target.checked)}
              style={{ cursor: 'pointer', accentColor: '#00f0ff' }}
            />
            Auto-Scroll
          </label>

          <button
            type="button"
            className="cue-btn-action"
            onClick={handleAutoAlign}
            title="Rapikan durasi dan sejajarkan semua baris agar tidak numpuk dan tepat dengan jeda audio"
            style={{ color: '#00f0ff', borderColor: 'rgba(0, 240, 255, 0.4)' }}
          >
            ⚡ Rapikan Waktu
          </button>

          <button
            type="button"
            className="cue-btn-action"
            onClick={onResetToOriginal}
            title="Kembalikan teks & timing ke hasil transkripsi asli AI"
          >
            ↺ Reset AI
          </button>

          <button
            type="button"
            className="cue-btn-action primary"
            onClick={() => handleAddAfter()}
            title="Tambah baris subtitle baru di akhir"
          >
            + Tambah Baris
          </button>
        </div>
      </div>

      {/* Tip helper */}
      <div className="cue-editor-tip">
        <span>⚡ Klik tombol <strong>▶</strong> untuk melompat & memutar audio di baris tersebut. Edit teks langsung tersinkron ke preview video.</span>
      </div>

      {/* Cues List */}
      <div className="cue-list-container" ref={listContainerRef}>
        {cues.length === 0 ? (
          <div className="cue-empty-state">
            <span className="cue-empty-text">Belum ada baris subtitle untuk klip ini.</span>
            <button
              type="button"
              className="cue-btn-action primary"
              onClick={() => handleAddAfter()}
            >
              + Tambah Baris Subtitle Pertama
            </button>
          </div>
        ) : (
          cues.map((cue, index) => {
            const isActive = relTime >= cue.start && relTime <= cue.end;
            const duration = Math.max(0, cue.end - cue.start);

            return (
              <div
                key={cue.id}
                ref={isActive ? activeRowRef : null}
                className={`cue-row ${isActive ? 'active' : ''}`}
              >
                {/* Play Button */}
                <button
                  type="button"
                  className="cue-play-btn"
                  onClick={() => onSeekToTime(clipStartTime + cue.start)}
                  title={`Putar baris ${index + 1} (${formatTimecode(cue.start)}s)`}
                >
                  ▶
                </button>

                {/* Timecode Box */}
                <div className="cue-timecode-box" title="Waktu Mulai - Waktu Selesai (MM:SS.s)">
                  <input
                    type="text"
                    className="cue-time-input"
                    defaultValue={formatTimecode(cue.start)}
                    key={`start-${cue.id}-${cue.start}`}
                    onBlur={e => handleStartTimeChange(cue.id, e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        (e.target as HTMLInputElement).blur();
                      }
                    }}
                    title="Edit waktu mulai (MM:SS.s atau detik)"
                  />
                  <span className="cue-time-sep">-</span>
                  <input
                    type="text"
                    className="cue-time-input"
                    defaultValue={formatTimecode(cue.end)}
                    key={`end-${cue.id}-${cue.end}`}
                    onBlur={e => handleEndTimeChange(cue.id, e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        (e.target as HTMLInputElement).blur();
                      }
                    }}
                    title="Edit waktu selesai (MM:SS.s atau detik)"
                  />
                </div>

                {/* Duration Tag */}
                <span className="cue-duration-tag">{duration.toFixed(1)}s</span>

                {/* Subtitle Text Input (Supports 2 Lines via Enter) */}
                {cue.isEdited && <span className="cue-edited-dot" title="Telah diedit manual" />}
                <textarea
                  className="cue-text-input"
                  value={cue.text}
                  dir={(cue.isRtl ?? hasArabicText(cue.text)) ? 'rtl' : 'ltr'}
                  rows={cue.text.includes('\n') ? 2 : 1}
                  style={{
                    height: cue.text.includes('\n') ? '46px' : '32px',
                    lineHeight: '1.35',
                    fontFamily: (cue.isRtl ?? hasArabicText(cue.text)) ? '"Noto Naskh Arabic", sans-serif' : undefined,
                    fontSize: (cue.isRtl ?? hasArabicText(cue.text)) ? '0.96rem' : undefined,
                    letterSpacing: (cue.isRtl ?? hasArabicText(cue.text)) ? '0' : undefined,
                  }}
                  onChange={e => {
                    const val = e.target.value;
                    const lines = val.split('\n');
                    if (lines.length > 2) {
                      handleTextChange(cue.id, lines.slice(0, 2).join('\n'));
                    } else {
                      handleTextChange(cue.id, val);
                    }
                  }}
                  onKeyDown={e => {
                    if (e.key === 'Enter') {
                      const lines = cue.text.split('\n');
                      if (lines.length >= 2) {
                        e.preventDefault();
                      }
                    }
                  }}
                  placeholder="Ketik teks subtitle (Enter untuk 2 baris)..."
                  title="Edit teks subtitle (tekan Enter untuk membuat 2 baris)"
                />

                {/* Tool Buttons */}
                <div className="cue-tools-group">
                  {(() => {
                    const rtlOn = cue.isRtl ?? hasArabicText(cue.text);
                    return (
                      <button
                        type="button"
                        className="cue-tool-btn"
                        onClick={() => handleToggleRtl(cue.id)}
                        title={
                          rtlOn
                            ? 'Mode Arab / RTL: ON (Font Noto Naskh Arabic + Animasi Kanan → Kiri). Klik untuk mematikan.'
                            : 'Mode Arab / RTL: OFF. Klik untuk mengaktifkan font Noto Naskh Arabic + animasi Kanan → Kiri.'
                        }
                        style={{
                          width: 'auto',
                          minWidth: '34px',
                          padding: '0 6px',
                          fontSize: '0.62rem',
                          fontWeight: 800,
                          letterSpacing: '0.02em',
                          borderColor: rtlOn ? '#10b981' : 'rgba(148, 163, 184, 0.25)',
                          background: rtlOn ? 'rgba(16, 185, 129, 0.2)' : undefined,
                          color: rtlOn ? '#34d399' : '#94a3b8',
                        }}
                      >
                        {rtlOn ? 'ع ON' : 'ع OFF'}
                      </button>
                    );
                  })()}
                  <button
                    type="button"
                    className="cue-tool-btn split"
                    onClick={() => handleSplit(cue.id)}
                    title="Bagi baris ini menjadi dua (Split)"
                  >
                    ✂
                  </button>
                  <button
                    type="button"
                    className="cue-tool-btn add"
                    onClick={() => handleAddAfter(cue.id)}
                    title="Sisipkan baris baru setelah ini"
                  >
                    +
                  </button>
                  <button
                    type="button"
                    className="cue-tool-btn delete"
                    onClick={() => handleDelete(cue.id)}
                    title="Hapus baris ini"
                  >
                    🗑
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

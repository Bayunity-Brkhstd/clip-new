import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Cpu, Download, RefreshCw, X, Terminal, KeyRound, Plus, Trash2, Eye, EyeOff, Power } from 'lucide-react';
import styles from './SetupMonitorModal.module.css';

interface SetupItem {
  id: string;
  name: string;
  category: string;
  description: string;
  required: boolean;
  status: 'ready' | 'missing' | 'optional';
  version: string | null;
  install_action: string | null;
}

interface SetupStatusPayload {
  os: string;
  total: number;
  ready_count: number;
  core_total: number;
  core_ready_count: number;
  core_ready: boolean;
  all_ready: boolean;
  items: SetupItem[];
}

interface InstallStatusPayload {
  running: boolean;
  target: string | null;
  status: 'idle' | 'running' | 'success' | 'error';
  logs: string[];
  error: string | null;
}

const GEMINI_KEYS_STORAGE = 'cheat_clip_gemini_api_key';
const MAX_GEMINI_KEYS = 10;

function parseKeys(raw: string): string[] {
  return raw
    .split(/[,\n]+/)
    .map((k) => k.trim())
    .filter(Boolean)
    .slice(0, MAX_GEMINI_KEYS);
}

function maskKey(key: string): string {
  if (key.length <= 12) return `${key.slice(0, 4)}...${key.slice(-2)}`;
  return `${key.slice(0, 6)}...${key.slice(-4)}`;
}

export const SetupMonitorModal: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [hasAutoChecked, setHasAutoChecked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [statusData, setStatusData] = useState<SetupStatusPayload | null>(null);
  const [installState, setInstallState] = useState<InstallStatusPayload>({
    running: false,
    target: null,
    status: 'idle',
    logs: [],
    error: null,
  });
  const [offlineError, setOfflineError] = useState<string | null>(null);

  // Gemini Multi-Key Rotator state (synced with localStorage & useSourceForm)
  const [geminiKeys, setGeminiKeys] = useState<string[]>(() => {
    try {
      return parseKeys(localStorage.getItem(GEMINI_KEYS_STORAGE) || '');
    } catch {
      return [];
    }
  });
  const [addingKey, setAddingKey] = useState(false);
  const [newKeyInput, setNewKeyInput] = useState('');
  const [revealedIdx, setRevealedIdx] = useState<number | null>(null);

  const logBoxRef = useRef<HTMLDivElement | null>(null);
  const pollRef = useRef<number | null>(null);

  const syncGeminiKeys = useCallback((next: string[]) => {
    const clean = next.map((k) => k.trim()).filter(Boolean).slice(0, MAX_GEMINI_KEYS);
    setGeminiKeys(clean);
    const joined = clean.join(',');
    try {
      localStorage.setItem(GEMINI_KEYS_STORAGE, joined);
      window.dispatchEvent(new CustomEvent('cheat-clip-gemini-keys-updated', { detail: joined }));
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    try {
      setGeminiKeys(parseKeys(localStorage.getItem(GEMINI_KEYS_STORAGE) || ''));
    } catch {
      // ignore
    }
  }, [isOpen]);

  const handleAddKeySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const incoming = parseKeys(newKeyInput);
    if (!incoming.length) return;
    const merged = [...geminiKeys];
    for (const k of incoming) {
      if (!merged.includes(k) && merged.length < MAX_GEMINI_KEYS) {
        merged.push(k);
      }
    }
    syncGeminiKeys(merged);
    setNewKeyInput('');
    setAddingKey(false);
  };

  const handleRemoveKey = (idx: number) => {
    syncGeminiKeys(geminiKeys.filter((_, i) => i !== idx));
    if (revealedIdx === idx) setRevealedIdx(null);
  };

  const fetchStatus = useCallback(async (allowAutoOpen: boolean = false) => {
    setLoading(true);
    try {
      const res = await fetch('/api/setup/status');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: SetupStatusPayload = await res.json();
      setStatusData(data);
      setOfflineError(null);
      if (allowAutoOpen && !data.core_ready) {
        setIsOpen(true);
      }
    } catch {
      setOfflineError('Backend API belum aktif. Pastikan start.bat sedang berjalan.');
    } finally {
      setLoading(false);
      setHasAutoChecked(true);
    }
  }, []);

  const stopPolling = useCallback(() => {
    if (pollRef.current !== null) {
      window.clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  const pollInstallStatus = useCallback(() => {
    stopPolling();
    pollRef.current = window.setInterval(async () => {
      try {
        const res = await fetch('/api/setup/install-status');
        if (!res.ok) return;
        const data: InstallStatusPayload = await res.json();
        setInstallState(data);
        if (!data.running) {
          stopPolling();
          fetchStatus(false);
        }
      } catch {
        // Keep polling briefly
      }
    }, 1200);
  }, [fetchStatus, stopPolling]);

  useEffect(() => {
    fetchStatus(true);
    const onOpenRequest = () => {
      setIsOpen(true);
      fetchStatus(false);
    };
    window.addEventListener('cheat-clip-open-setup-modal', onOpenRequest);
    return () => {
      window.removeEventListener('cheat-clip-open-setup-modal', onOpenRequest);
      stopPolling();
    };
  }, [fetchStatus, stopPolling]);

  useEffect(() => {
    if (logBoxRef.current) {
      logBoxRef.current.scrollTop = logBoxRef.current.scrollHeight;
    }
  }, [installState.logs]);

  const handleInstall = async (target: string) => {
    try {
      setInstallState({
        running: true,
        target,
        status: 'running',
        logs: [`[INFO] Meminta instalasi: ${target}...`],
        error: null,
      });
      const res = await fetch('/api/setup/install', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      pollInstallStatus();
    } catch (e: any) {
      setInstallState((prev) => ({
        ...prev,
        running: false,
        status: 'error',
        error: e?.message || 'Gagal memulai instalasi.',
        logs: [...prev.logs, `[ERROR] ${e?.message || 'Gagal memulai instalasi.'}`],
      }));
    }
  };

  const allCoreReady = Boolean(statusData?.core_ready);
  const pct = statusData && statusData.total > 0
    ? Math.round((statusData.ready_count / statusData.total) * 100)
    : 0;

  return (
    <>
      {/* Floating Monitor Pill */}
      <button
        type="button"
        className={`${styles.fab} ${offlineError ? styles.fabWarn : !allCoreReady && hasAutoChecked ? styles.fabWarn : ''}`}
        onClick={() => {
          setIsOpen(true);
          fetchStatus(false);
        }}
        title="Buka Panel Monitor Mesin & Gemini API Key"
      >
        <span className={`${styles.fabDot} ${offlineError ? styles.dotRed : allCoreReady ? styles.dotGreen : styles.dotAmber}`} />
        <Cpu size={14} />
        <span>
          {offlineError
            ? 'Backend Offline'
            : statusData
              ? `Mesin ${statusData.ready_count}/${statusData.total}`
              : 'Monitor Mesin'}
        </span>
      </button>

      {isOpen && (
        <div className={styles.overlay} onClick={() => setIsOpen(false)}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            {/* Header */}
            <div className={styles.header}>
              <div className={styles.headerLeft}>
                <div className={styles.iconBox}>
                  <Cpu size={20} />
                </div>
                <div>
                  <h3 className={styles.title}>Monitor Mesin &amp; Gemini API Key</h3>
                  <p className={styles.subtitle}>
                    // RUNTIME · FFMPEG · YT-DLP · OPENCV · MULTI-KEY ROTATOR
                  </p>
                </div>
              </div>
              <div className={styles.headerActions}>
                <button
                  type="button"
                  className={styles.iconBtn}
                  onClick={() => fetchStatus(false)}
                  disabled={loading || installState.running}
                  title="Periksa ulang semua mesin"
                >
                  <RefreshCw size={13} className={loading ? styles.spin : ''} />
                  Cek Ulang
                </button>
                <button
                  type="button"
                  className={styles.iconBtn}
                  onClick={() => setIsOpen(false)}
                  title="Tutup"
                >
                  <X size={15} />
                </button>
              </div>
            </div>

            {/* Body: 2 Dedicated Cards (API Key Rotator Card + Status Mesin List Card) */}
            <div className={styles.body}>
              {offlineError && (
                <div className={styles.errorBanner}>{offlineError}</div>
              )}

              <div className={styles.twoCol}>
                {/* CARD 1: Gemini Multi-Key Rotator */}
                <section className={styles.panelCard}>
                  <div className={styles.panelHead}>
                    <div>
                      <h4 className={styles.panelTitle}>
                        <KeyRound size={15} style={{ color: '#38bdf8' }} />
                        Gemini Multi-Key Rotator
                      </h4>
                      <p className={styles.panelSub}>
                        Rotasi otomatis saat rate limit RPM/TPM tercapai.
                      </p>
                    </div>
                    <span className={`${styles.pill} ${geminiKeys.length > 0 ? styles.pillGreen : styles.pillAmber}`}>
                      {geminiKeys.length} / {MAX_GEMINI_KEYS} Active
                    </span>
                  </div>

                  <div className={styles.listStack}>
                    {geminiKeys.length === 0 ? (
                      <div className={styles.emptyRow}>
                        Belum ada API Key tersimpan. Tambahkan di bawah untuk mulai menganalisis video.
                      </div>
                    ) : (
                      geminiKeys.map((k, idx) => {
                        const isActive = idx === 0;
                        const isRevealed = revealedIdx === idx;
                        return (
                          <div key={`${k.slice(0, 8)}-${idx}`} className={styles.rowCard}>
                            <div className={styles.rowLeft}>
                              <span className={styles.keyLabel}>Key #{idx + 1}</span>
                              <span className={styles.keyDot}>·</span>
                              <code className={styles.keyValue}>
                                {isRevealed ? k : maskKey(k)}
                              </code>
                            </div>
                            <div className={styles.rowRight}>
                              <span className={`${styles.pill} ${isActive ? styles.pillGreen : styles.pillBlue}`}>
                                {isActive ? '● Active' : 'Standby'}
                              </span>
                              <button
                                type="button"
                                className={styles.miniIconBtn}
                                onClick={() => setRevealedIdx(isRevealed ? null : idx)}
                                title={isRevealed ? 'Sembunyikan' : 'Lihat key'}
                              >
                                {isRevealed ? <EyeOff size={13} /> : <Eye size={13} />}
                              </button>
                              <button
                                type="button"
                                className={`${styles.miniIconBtn} ${styles.miniDanger}`}
                                onClick={() => handleRemoveKey(idx)}
                                title="Hapus key"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {addingKey ? (
                    <form onSubmit={handleAddKeySubmit} className={styles.addKeyForm}>
                      <input
                        type="text"
                        className={styles.addKeyInput}
                        value={newKeyInput}
                        onChange={(e) => setNewKeyInput(e.target.value)}
                        placeholder="Tempel 1 atau beberapa Gemini API Key (pisah koma)..."
                        autoFocus
                      />
                      <div className={styles.addKeyActions}>
                        <button type="submit" className={styles.saveKeyBtn}>Simpan</button>
                        <button
                          type="button"
                          className={styles.cancelKeyBtn}
                          onClick={() => {
                            setAddingKey(false);
                            setNewKeyInput('');
                          }}
                        >
                          Batal
                        </button>
                      </div>
                    </form>
                  ) : (
                    <button
                      type="button"
                      className={styles.addKeyTrigger}
                      disabled={geminiKeys.length >= MAX_GEMINI_KEYS}
                      onClick={() => setAddingKey(true)}
                    >
                      <Plus size={14} />
                      <span>
                        {geminiKeys.length >= MAX_GEMINI_KEYS
                          ? `Batas Maksimal Tercapai (${MAX_GEMINI_KEYS}/${MAX_GEMINI_KEYS})`
                          : `+ Tambah API Key (Maks. ${MAX_GEMINI_KEYS})`}
                      </span>
                    </button>
                  )}
                </section>

                {/* CARD 2: Status Mesin & Sistem (Compact List View) */}
                <section className={styles.panelCard}>
                  <div className={styles.panelHead}>
                    <div>
                      <h4 className={styles.panelTitle}>Status Mesin &amp; Sistem</h4>
                      <p className={styles.panelSub}>
                        {statusData
                          ? `OS: ${statusData.os} · ${statusData.core_ready ? 'Semua mesin inti siap' : 'Perlu instalasi'}`
                          : 'Memeriksa kesiapan runtime...'}
                      </p>
                    </div>
                    <span className={`${styles.pill} ${allCoreReady ? styles.pillGreen : styles.pillAmber}`}>
                      {statusData ? `● ${statusData.ready_count}/${statusData.total} Ready` : 'Checking...'}
                    </span>
                  </div>

                  {statusData && (
                    <>
                      <div className={styles.progressTrack}>
                        <div className={styles.progressFill} style={{ width: `${pct}%` }} />
                      </div>

                      <div className={styles.listStack}>
                        {statusData.items.map((item) => {
                          const isReady = item.status === 'ready';
                          const isMissing = item.status === 'missing';
                          return (
                            <div key={item.id} className={styles.rowCard}>
                              <div className={styles.engineInfo}>
                                <div className={styles.engineName}>{item.name}</div>
                                <div className={styles.engineMeta} title={item.version || item.description}>
                                  {item.version || item.description}
                                </div>
                              </div>
                              <div className={styles.rowRight}>
                                {isReady ? (
                                  <span className={`${styles.pill} ${styles.pillGreen}`}>● Ready</span>
                                ) : isMissing && item.install_action ? (
                                  <button
                                    type="button"
                                    className={styles.installBtn}
                                    disabled={installState.running}
                                    onClick={() => handleInstall(item.install_action!)}
                                  >
                                    <Download size={11} />
                                    Install
                                  </button>
                                ) : (
                                  <span className={`${styles.pill} ${styles.pillAmber}`}>
                                    {isMissing ? 'Missing' : 'Optional'}
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {!statusData.core_ready && (
                        <button
                          type="button"
                          className={styles.installAllBtn}
                          disabled={installState.running}
                          onClick={() => handleInstall('all_core')}
                        >
                          {installState.running ? (
                            <RefreshCw size={13} className={styles.spin} />
                          ) : (
                            <Download size={13} />
                          )}
                          Install Semua Requirements
                        </button>
                      )}
                    </>
                  )}
                </section>
              </div>

              {installState.logs.length > 0 && (
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: '#94a3b8', marginBottom: 6 }}>
                    <Terminal size={13} style={{ color: '#38bdf8' }} />
                    <span>
                      Log Instalasi {installState.target ? `(${installState.target})` : ''} —{' '}
                      <strong style={{ color: installState.status === 'error' ? '#fb7185' : installState.status === 'success' ? '#10b981' : '#38bdf8' }}>
                        {installState.status.toUpperCase()}
                      </strong>
                    </span>
                  </div>
                  <div ref={logBoxRef} className={styles.logBox}>
                    {installState.logs.join('\n')}
                  </div>
                </div>
              )}
            </div>

            <div className={styles.footer}>
              <span>
                Tip: Klik <strong>Mesin</strong> di panel kiri (atau kanan bawah) untuk API Key &amp; status runtime.
              </span>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.55rem' }}>
                <button
                  type="button"
                  onClick={async () => {
                    const ok = window.confirm('Matikan backend Cheat Clip PRO & tutup terminal sekarang?');
                    if (!ok) return;
                    try {
                      await fetch('/api/shutdown', { method: 'POST' });
                    } catch {
                      // backend closes socket immediately during shutdown
                    }
                    setOfflineError('Backend telah dimatikan.');
                    setIsOpen(false);
                  }}
                  title="Matikan backend & tutup terminal yang terbuka"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    padding: '0.52rem 0.9rem',
                    borderRadius: 8,
                    border: '1px solid rgba(239, 68, 68, 0.45)',
                    background: 'rgba(239, 68, 68, 0.14)',
                    color: '#fca5a5',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <Power size={14} /> Shutdown
                </button>
                <button
                  type="button"
                  className={styles.enterBtn}
                  onClick={() => setIsOpen(false)}
                >
                  Masuk ke Aplikasi
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

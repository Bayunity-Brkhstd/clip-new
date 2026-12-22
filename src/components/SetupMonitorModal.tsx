import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Cpu, Download, RefreshCw, X, Terminal, CheckCircle2 } from 'lucide-react';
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
  const logBoxRef = useRef<HTMLDivElement | null>(null);
  const pollRef = useRef<number | null>(null);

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
    return () => stopPolling();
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
    } catch (err: any) {
      setInstallState({
        running: false,
        target,
        status: 'error',
        logs: [`[ERROR] Gagal memulai instalasi: ${err?.message || err}`],
        error: String(err),
      });
    }
  };

  const pct = statusData && statusData.total > 0
    ? Math.round((statusData.ready_count / statusData.total) * 100)
    : 0;

  const fabDotClass = !statusData
    ? styles.dotWarn
    : statusData.core_ready
      ? styles.dotReady
      : styles.dotMissing;

  return (
    <>
      {/* Floating Monitor Pill (Always accessible in bottom-right corner) */}
      <button
        type="button"
        className={`${styles.fabPill} ${statusData && !statusData.core_ready ? styles.fabMissing : ''}`}
        onClick={() => {
          setIsOpen(true);
          fetchStatus(false);
        }}
        title="Buka Setup Installer & Monitor Mesin"
      >
        <span className={`${styles.dot} ${fabDotClass}`} />
        <Cpu size={14} style={{ color: '#00f0ff' }} />
        <span>
          {loading && !hasAutoChecked
            ? 'Cek Mesin...'
            : statusData
              ? `Mesin ${statusData.ready_count}/${statusData.total}`
              : 'Monitor Mesin'}
        </span>
      </button>

      {/* Floating Setup & Engine Monitor Overlay */}
      {isOpen && (
        <div className={styles.overlay} onClick={() => !installState.running && setIsOpen(false)}>
          <div className={styles.card} onClick={(e) => e.stopPropagation()}>
            <div className={styles.header}>
              <div className={styles.headerLeft}>
                <div className={styles.iconBox}>
                  <Cpu size={20} />
                </div>
                <div>
                  <h3 className={styles.title}>Setup Requirements &amp; Monitor Mesin</h3>
                  <p className={styles.subtitle}>
                    // STATUS RUNTIME · FFMPEG · YT-DLP · OPENCV · AI ENGINE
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

            <div className={styles.body}>
              {offlineError && (
                <div className={styles.summaryBar} style={{ borderColor: 'rgba(255,51,102,0.45)', color: '#ff8aa8' }}>
                  {offlineError}
                </div>
              )}

              {statusData && (
                <>
                  <div className={styles.summaryBar}>
                    <div className={styles.summaryTop}>
                      <span>
                        <strong>
                          {statusData.core_ready ? 'Semua Mesin Inti SIAP!' : 'Beberapa Mesin Inti Belum Terpasang'}
                        </strong>{' '}
                        <span style={{ color: '#94a3b8' }}>
                          ({statusData.ready_count}/{statusData.total} komponen ready · OS: {statusData.os})
                        </span>
                      </span>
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
                    </div>
                    <div className={styles.progressTrack}>
                      <div className={styles.progressFill} style={{ width: `${pct}%` }} />
                    </div>
                  </div>

                  <div className={styles.grid}>
                    {statusData.items.map((item) => {
                      const isReady = item.status === 'ready';
                      const isMissing = item.status === 'missing';
                      return (
                        <div
                          key={item.id}
                          className={`${styles.itemCard} ${isReady ? styles.itemReady : ''} ${isMissing ? styles.itemMissing : ''}`}
                        >
                          <div>
                            <div className={styles.itemTop}>
                              <div>
                                <div className={styles.itemName}>{item.name}</div>
                                <div className={styles.itemCat}>{item.category}</div>
                              </div>
                              <span
                                className={`${styles.badge} ${
                                  isReady
                                    ? styles.badgeReady
                                    : isMissing
                                      ? styles.badgeMissing
                                      : styles.badgeOptional
                                }`}
                              >
                                {isReady ? 'READY' : isMissing ? 'MISSING' : 'OPTIONAL'}
                              </span>
                            </div>
                            <p className={styles.itemDesc} style={{ margin: '6px 0 0' }}>
                              {item.description}
                            </p>
                          </div>

                          <div className={styles.itemBottom}>
                            <span className={styles.versionText} title={item.version || ''}>
                              {item.version || 'Belum terdeteksi'}
                            </span>
                            {!isReady && item.install_action && (
                              <button
                                type="button"
                                className={styles.installBtn}
                                disabled={installState.running}
                                onClick={() => handleInstall(item.install_action!)}
                              >
                                <Download size={11} />
                                Install
                              </button>
                            )}
                            {isReady && (
                              <CheckCircle2 size={15} style={{ color: '#00ff66', flexShrink: 0 }} />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}

              {installState.logs.length > 0 && (
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: '#94a3b8', marginBottom: 6 }}>
                    <Terminal size={13} style={{ color: '#00f0ff' }} />
                    <span>
                      Log Instalasi {installState.target ? `(${installState.target})` : ''} —{' '}
                      <strong style={{ color: installState.status === 'error' ? '#ff5c85' : installState.status === 'success' ? '#00ff66' : '#00f0ff' }}>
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
                Tip: Klik tombol <strong>Mesin</strong> di pojok kanan bawah kapan saja untuk memantau status.
              </span>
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
      )}
    </>
  );
};

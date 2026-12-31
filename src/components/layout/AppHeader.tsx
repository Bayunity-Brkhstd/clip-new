import React, { useState } from 'react';
import { Award, Bookmark, Check, Menu, PlayCircle, RefreshCw, Trash2, X } from 'lucide-react';
import { LanguageSwitcher } from '../LanguageSwitcher';
import { useLanguage } from '../../locales';

interface AppHeaderProps {
  toastMessage: string | null;
  onCloseToast: () => void;
  hasCookies: boolean;
  onOpenCookiesModal: () => void;
  allowAppUpdates: boolean;
  isClearingGlobalTemp: boolean;
  onOpenGlobalClearModal: () => void;
  onOpenUpdateModal: () => void;
  onOpenCreditModal: () => void;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  toastMessage,
  onCloseToast,
  hasCookies,
  onOpenCookiesModal,
  allowAppUpdates,
  isClearingGlobalTemp,
  onOpenGlobalClearModal,
  onOpenUpdateModal,
  onOpenCreditModal,
}) => {
  const { t } = useLanguage();
  const [menuOpen, setMenuOpen] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState(false);

  return (
    <>
      {/* Toast Notification */}
      {toastMessage && (
        <div className="toast-msg" role="status" aria-live="polite">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            style={{ flexShrink: 0 }}
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
          <span className="toast-text">{toastMessage}</span>
          <button
            type="button"
            className="toast-close-btn"
            onClick={onCloseToast}
            title="Dismiss notification"
            aria-label="Dismiss notification"
          >
            ✕
          </button>
        </div>
      )}

      {/* Full-Width Cyber Header Bar (johansa.com style - Edge-to-Edge Solid Dark) */}
      <div className="app-header-wrapper">
        <div className="app-header-inner">
          <header className="app-header">
            <div className="header-logo">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <img
                  src="/brkh-logo.svg"
                  alt="BRKH Studio Clip"
                  style={{ width: 38, height: 28, display: 'block', flexShrink: 0 }}
                />
                <div>
                  <div className="logo-title-row">
                    <h1 className="logo-title">BRKH STUDIO CLIP</h1>
                    <span className="status-dot" title="Online" />
                  </div>
                  <p className="header-subtitle">{t.header.subtitle}</p>
                </div>
              </div>
            </div>
            <div className="header-nav">
              <button
                type="button"
                className={`header-menu-trigger ${menuOpen ? 'active' : ''}`}
                onClick={() => setMenuOpen(v => !v)}
                aria-expanded={menuOpen}
                aria-label="Buka menu utilitas"
                title="Menu Utilitas (Cookies, Temp, Pembaruan, Bahasa, Credits)"
              >
                {hasCookies && <span className="header-menu-dot" aria-hidden="true" />}
                {menuOpen ? <X size={16} /> : <Menu size={16} />}
                <span>Menu</span>
              </button>
            </div>
          </header>
        </div>
      </div>

      {/* Right-Edge Slide-Over Utility Menu Panel */}
      {menuOpen && (
        <>
          <div
            className="header-drawer-backdrop"
            onClick={() => setMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="header-right-drawer" aria-label="Menu Pengaturan & Utilitas">
            <div className="header-drawer-head">
              <span className="header-drawer-title">Menu Utilitas</span>
              <button
                type="button"
                className="header-drawer-close"
                onClick={() => setMenuOpen(false)}
                aria-label="Tutup menu"
              >
                <X size={15} />
              </button>
            </div>

            <div className="header-drawer-list">
              <button
                type="button"
                className={`header-drawer-item ${hasCookies ? 'is-active-ok' : ''}`}
                onClick={() => {
                  setMenuOpen(false);
                  onOpenCookiesModal();
                }}
              >
                <span className="header-drawer-item-left">
                  <Bookmark size={15} />
                  <span>{t.header.cookiesBtn}</span>
                </span>
                <span className="header-drawer-status">
                  {hasCookies ? (
                    <>
                      <Check size={12} style={{ color: '#34d399' }} />
                      <span style={{ color: '#34d399' }}>{t.header.cookiesStatusActive}</span>
                    </>
                  ) : (
                    <span>{t.header.cookiesStatusSetup}</span>
                  )}
                </span>
              </button>

              {allowAppUpdates && (
                <button
                  type="button"
                  className="header-drawer-item"
                  disabled={isClearingGlobalTemp}
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenGlobalClearModal();
                  }}
                >
                  <span className="header-drawer-item-left">
                    <Trash2 size={15} />
                    <span>{isClearingGlobalTemp ? t.header.clearingTempBtn : t.header.clearTempBtn}</span>
                  </span>
                </button>
              )}

              {allowAppUpdates && (
                <button
                  type="button"
                  className="header-drawer-item"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenUpdateModal();
                  }}
                >
                  <span className="header-drawer-item-left">
                    <RefreshCw size={15} />
                    <span>{t.header.updateBtn}</span>
                  </span>
                </button>
              )}

              <div className="header-drawer-divider" />

              <div className="header-drawer-lang-row">
                <span className="header-drawer-lang-label">Bahasa</span>
                <LanguageSwitcher />
              </div>

              <div className="header-drawer-divider" />

              <button
                type="button"
                className="header-drawer-item"
                onClick={() => {
                  setMenuOpen(false);
                  setTutorialOpen(true);
                }}
              >
                <span className="header-drawer-item-left">
                  <PlayCircle size={15} style={{ color: '#60a5fa' }} />
                  <span>Tutorial Auto Clipper</span>
                </span>
                <span className="header-drawer-status" style={{ color: '#60a5fa' }}>
                  WebM
                </span>
              </button>

              <button
                type="button"
                className="header-drawer-item is-accent"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenCreditModal();
                }}
              >
                <span className="header-drawer-item-left">
                  <Award size={15} />
                  <span>Credits &amp; Mindmap</span>
                </span>
              </button>
            </div>
          </aside>
        </>
      )}

      {/* Embedded WebM Tutorial Modal */}
      {tutorialOpen && (
        <div
          className="header-drawer-backdrop"
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.25rem', zIndex: 9995 }}
          onClick={() => setTutorialOpen(false)}
        >
          <div
            className="tutorial-video-modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Tutorial Penggunaan Auto Clipper Studio"
          >
            <div className="header-drawer-head" style={{ padding: '0 0 0.75rem', marginBottom: '0.75rem' }}>
              <div>
                <div className="header-drawer-title" style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <PlayCircle size={16} style={{ color: '#60a5fa' }} />
                  Tutorial Auto Clipper Studio (UI Terbaru)
                </div>
                <div style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: 2 }}>
                  Panduan singkat 24 detik · Format WebM VP9 (1280×720)
                </div>
              </div>
              <button
                type="button"
                className="header-drawer-close"
                onClick={() => setTutorialOpen(false)}
                aria-label="Tutup tutorial"
              >
                <X size={15} />
              </button>
            </div>
            <video
              src="/tutorial/auto-clipper-tutorial.webm"
              controls
              autoPlay
              loop
              playsInline
              style={{
                width: '100%',
                aspectRatio: '16 / 9',
                borderRadius: 10,
                background: '#080a0f',
                border: '1px solid #1e2330',
                display: 'block',
              }}
            />
          </div>
        </div>
      )}
    </>
  );
};

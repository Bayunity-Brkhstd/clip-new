# 🚀 Changelog & Dokumentasi Fitur Baru — Cheat Clip PRO (`clip-new`)

Dokumen ini merangkum seluruh perubahan arsitektur, penggabungan source code (*merge*), dan fitur baru yang dikembangkan pada repositori **`https://github.com/Bayunity-Brkhstd/clip-new.git`**.

---

## 1. Penggabungan Dua Basis Kode (*Codebase Merge*)

Proyek ini merupakan hasil penggabungan saling menambal antara:
- **Basis `cheat-clip-pro-new` (arsitektur terbaru):**
  - Refactoring Frontend modular (`src/hooks/`, `src/components/layout/`, `src/components/tabs/`, `src/components/modals/`).
  - Refactoring Backend modular (`backend/video/`, `caption_parser.py`, `clip_boundaries.py`, `clip_passes.py`, `gemini_quota.py`, `llm_json.py`, `local_transcribe.py`, `openai_compatible_service.py`, `render_cache.py`).
  - Dukungan **OpenAI-compatible custom models** (`/api/custom-models`, `/api/test-custom-model`).
  - **Compile Mode** (`compile_mode`) & multi-pass LLM analysis.
  - Pilihan sumber timing subtitle: `whisper` (transkripsi per klip) atau `captions` (timing kata langsung dari caption video).
  - Keamanan CORS jaringan lokal, header `Cross-Origin-Resource-Policy`, dan proteksi *path traversal* (`is_relative_to`).
  - Test suite unit (`tests/test_*.py`, 143 test).
- **Tambalan `cheat-clip-pro-master` (fitur kustom):**
  - **Gemini Rolling API Key (maks. 10 kunci)** melalui [`backend/services/key_rotator.py`](../backend/services/key_rotator.py) — terintegrasi penuh bersama `gemini_quota` di [`backend/routers/analyze.py`](../backend/routers/analyze.py) beserta endpoint `/api/gemini-keys/status`.
  - **Time-Aligned Subtitle Cue Editor** (`SubtitleCueEditor.tsx`, `subtitle-cue-editor.css`, `subtitleUtils.ts`) terhubung ke parameter `custom_cues` di backend (`render.py`, `render_service.py`, `video_engine.py`) untuk single maupun merged render.
  - Font tambahan (`Arial Black.ttf`, `Impact.ttf`) dan konfigurasi `fontconfig`.
  - **Credit Modal** (`CreditModal.tsx`) menggantikan tombol Support, lengkap dengan endpoint `/credit.md` dan `/api/credit`.
  - Tema **Blue Neon** (`#00f0ff` / `#0088ff`) di [`src/styles/tokens.css`](../src/styles/tokens.css).

---

## 2. Runner Native Windows Tanpa Build Electron

Sekarang aplikasi dapat dijalankan langsung di Windows tanpa kompilasi Electron/PyInstaller:
- Cukup double-click atau jalankan **[`start.bat`](../start.bat)**.
- Skrip otomatis:
  - Aman untuk folder dengan spasi (`cd /d "%~dp0"`).
  - Mendeteksi `Node.js` dan mengaktifkan `venv\Scripts` lokal.
  - Menjalankan **[`scripts/dev.js`](../scripts/dev.js)** untuk menghidupkan FastAPI (`http://127.0.0.1:27889`) dan Vite (`http://localhost:27888`) secara paralel dengan output berwarna.
  - Membuka browser otomatis ke `http://localhost:27888`.
  - Menghentikan proses bersih saat terminal ditutup (`taskkill /T /F`).

---

## 3. Template Animasi Judul Clip (CapCut Style)

Komponen: [`src/components/TitleAnimationStudio.tsx`](../src/components/TitleAnimationStudio.tsx) & [`src/styles/title-animation-studio.css`](../src/styles/title-animation-studio.css)  
Integrasi Backend: [`backend/schemas/render.py`](../backend/schemas/render.py) & [`backend/video_engine.py`](../backend/video_engine.py)

### Fitur Utama:
1. **6 Template Animasi Judul** (live preview + tag animasi ASS/FFmpeg saat render):
   | ID Template | Nama | Efek |
   | :--- | :--- | :--- |
   | `pop_bounce` | **Pop Bounce** | Scale spring bounce ala CapCut |
   | `slide_up` | **Slide Up** | Geser halus naik dari bawah |
   | `zoom_impact` | **Zoom Impact** | Punch slam-zoom dari besar ke normal |
   | `neon_pulse` | **Neon Glow** | Kilau neon berdenyut dengan warna aksen |
   | `type_reveal` | **Typewriter** | Reveal progresif kiri ke kanan (`\clip`) |
   | `fade_clean` | **Clean Fade** | Fade sinematik halus |

2. **5 Gaya Box Judul (Skala Proporsional):**
   - `none` — Tanpa Box
   - `highlight_box` — Latar solid warna aksen, teks kontras gelap
   - `pill` — Kapsul gelap transparan dengan border halus
   - `neon_bar` — Garis neon kiri/kanan + efek glow
   - `quote_card` — Kartu quote gelap dengan outline ganda aksen dan bar kecil di bawah kiri (font **`Archivo Black`**)

3. **Kontrol Live Edit Spacing & Posisi Judul:**
   - **Ukuran Font** (`24px` – `150px`)
   - **Ukuran Box (Scale)** (`0.60x` – `1.60x`)
   - **Posisi Vertikal (Y)** (`4%` – `85%`)
   - **Posisi Horizontal (X)** (`15%` – `85%`) — menggunakan `left: 0; width: 100%; transform: translateX(...)` agar box bergeser mulus tanpa tertekan/melebar ke bawah
   - **Spasi Huruf** (`-0.04em` – `0.22em`)
   - **Jarak Baris** (`0.90` – `1.65`)
   - **Padding Box** (`0.3x` – `1.6x`)
   - **Lebar Maks Box** (`50%` – `94%`)
   - **Durasi Tampil Judul** (`3 Detik`, `5 Detik`, `10 Detik`, `Sepanjang Klip`) — aktif langsung di preview saat memutar
   - **Durasi Animasi Masuk** (`0.20s` – `2.50s`)
   - **Teks Judul Editable**, **Warna Aksen**, dan tombol **Replay** + **Reset**

4. **Bebas Digunakan Bersama Subtitle & SEO:**
   - Panel **Template Animasi Judul & Timeline Crop** selalu tampil di luar toggle subtitle (tidak hilang saat subtitle dimatikan).
   - Tidak memaksa mematikan subtitle maupun metadata SEO secara otomatis.

---

## 4. Timeline Crop Geser-Geser (Live Sync Preview)

Di dalam [`TitleAnimationStudio.tsx`](../src/components/TitleAnimationStudio.tsx) & [`ClipStudioSection.tsx`](../src/components/ClipStudioSection.tsx):
- Geser handle kiri (**IN**) untuk mengubah `start_time`.
- Geser handle kanan (**OUT**) untuk mengubah `end_time`.
- Geser area tengah (**Window**) untuk memindahkan seluruh range tanpa mengubah durasi.
- Tombol presisi: `IN -1s`, `IN +1s`, `Set IN = Playhead`, `Set OUT = Playhead`, `OUT -1s`, `OUT +1s`.
- **Sinkronisasi Real-Time:** durasi, scrubber, dan batas loop video preview (`effectiveClipStartRef` / `effectiveClipEndRef`) otomatis mengikuti perubahan IN/OUT (baik diperpendek maupun diperpanjang) dan ikut dipakai saat render.

---

## 5. Template Frame Kreator / Quote (Pita Ramping)

Komponen: [`src/components/FrameTemplateOverlay.tsx`](../src/components/FrameTemplateOverlay.tsx), [`src/components/FrameTemplateStudio.tsx`](../src/components/FrameTemplateStudio.tsx), & [`src/styles/frame-templates.css`](../src/styles/frame-templates.css)

- **6 Tema Gaya Frame:** `Tanpa Frame`, `Emerald & Gold`, `Royal Navy`, `Obsidian Neon`, `Cream & Gold`, `Crimson Luxe`.
- **Desain Pita Ramping:** kurva SVG atas & bawah dirancang proporsional dan rendah agar tidak menutupi area video utama.
- **Slot yang Dapat Diedit / Dikosongkan:**
  - **Label Script** (default: `Lorem`, font **`Yellowtail`**)
  - **Nama Pembicara (Pill)** (default: `LOREM IPSUM SPEAKER`, font **`Outfit`**)
  - **Upload Gambar / Logo Bawah Tengah** (`PNG/JPG/WebP`) lengkap dengan preview thumbnail, slider ukuran (`16px`–`64px`), dan tombol **Hapus Gambar**
  - **Pill Tengah `"PROPERTY OF"`** (opsional dengan checkbox)
- Kartu quote outline ganda telah dipisahkan ke menu **Gaya Box Judul → `Quote Card`** agar fleksibel dipakai dengan atau tanpa frame.

---

## 6. Perubahan UI/UX Lainnya
- Google Fonts baru ditambahkan di [`index.html`](../index.html): **`Archivo Black`**, **`Yellowtail`**, dan **`Pacifico`**.
- Footer bawah (`Made with love by ...`) telah dihapus dari [`src/App.tsx`](../src/App.tsx) agar tampilan lebih bersih.
- Pembungkusan teks judul diperbaiki (`whiteSpace: 'normal'`, `overflowWrap: 'anywhere'`, `wordBreak: 'break-word'`) sehingga teks panjang tidak pernah keluar atau terpotong dari batas box.

---

## 7. Struktur Folder Proyek

```text
cheat-clip-pro/
├── backend/
│   ├── main.py                  # Entry point FastAPI + endpoint /credit.md & /api/credit
│   ├── config.py                # Konfigurasi env & logging
│   ├── routers/                 # analyze, render, media, cookies, downloads, system
│   ├── schemas/                 # Pydantic models (analyze, downloads, render)
│   ├── services/                # key_rotator, gemini_quota, render_service, ai_service, dll.
│   ├── video/                   # audio_snap, face_track, filtergraph
│   ├── video_engine.py          # FFmpeg, ASS generator (CapCut title anims + custom_cues)
│   ├── fonts/                   # Font lokal termasuk Arial Black.ttf & Impact.ttf
│   └── requirements.txt
├── src/
│   ├── App.tsx
│   ├── types.ts
│   ├── components/
│   │   ├── ClipStudioSection.tsx
│   │   ├── TitleAnimationStudio.tsx
│   │   ├── FrameTemplateStudio.tsx
│   │   ├── FrameTemplateOverlay.tsx
│   │   ├── SubtitleCueEditor.tsx
│   │   ├── CreditModal.tsx
│   │   ├── layout/              # AppHeader, WorkflowTabs
│   │   ├── tabs/                # SourceInputTab, RecommendedClipsTab, ClipStudioTab
│   │   └── modals/
│   ├── hooks/                   # Modular state & pipeline hooks
│   ├── services/                # webcodecsRenderer, clientRenderer, captionUtils
│   ├── styles/                  # Modular CSS + tokens.css (Blue Neon) + frame/title CSS
│   └── utils/
├── scripts/
│   ├── dev.js                   # Native Windows/Unix runner tanpa Electron
│   └── start-backend.js         # Auto-detect venv & start Uvicorn
├── tests/                       # 143 backend unit tests
├── dokumentasi/                 # Suite dokumentasi lengkap proyek
├── start.bat                    # Launcher Windows satu klik (tanpa build Electron)
├── update.bat
└── README.md
```

---

## 8. Verifikasi & Pengujian

- **Build Frontend:** `npm run build` (`tsc -b && vite build`) — **lulus tanpa error TypeScript**.
- **Backend OpenAPI:** `backend.main` berhasil diimpor dengan **52 endpoint aktif** (`/api/analyze`, `/api/gemini-keys/status`, `/api/custom-models`, `/api/test-custom-model`, `/api/render-batch`, `/api/credit`, dll.).
- **ASS Title Animation Generator:** ke-6 template animasi (`pop_bounce`, `slide_up`, `zoom_impact`, `neon_pulse`, `type_reveal`, `fade_clean`) terverifikasi menghasilkan event `TitleStyle` valid.
- **Unit Test Suite:** `140/143` lulus di mesin non-GPU (3 kegagalan hanya asersi `h264_nvenc` di `test_hardware_and_render_progress.py` karena mesin uji menggunakan CPU fallback `libx264`).

# 🎨 Dokumen Desain Sistem & Antarmuka (System & UI/UX Design) — Cheat Clip PRO

Dokumen ini mendokumentasikan spesifikasi desain arsitektur teknis sistem (*System Design*), urutan lapisan render (*Compositing Layer Stack*), kontrak antarmuka API (*Interface Contracts*), serta sistem desain visual UI/UX (*Blue Neon Cyberpunk Design System*) yang diimplementasikan pada **Cheat Clip PRO**.

---

## 🏛️ 1. Arsitektur Desain Sistem (System Architecture)

Cheat Clip PRO mengadopsi arsitektur *decoupled* hibrida yang memisahkan lapisan antarmuka pengguna (Frontend SPA), gerbang pemrosesan (FastAPI Backend), engine media (FFmpeg + Pillow + LibASS + OpenCV), serta renderer browser (WebCodecs GPU).

```mermaid
flowchart TD
    subgraph UI["Lapisan Presentasi (Frontend Client)"]
        app_root["App.tsx (State Orchestrator)"]
        setup_modal["SetupMonitorModal.tsx (Installer & Engine Monitor)"]
        credit_modal["CreditModal.tsx (Kredit + Full-Screen Mindmap)"]
        nav_pipeline["Pipeline Navigator (01 SOURCE -> 02 CLIPS -> 03 STUDIO)"]
        comp_multikey["Multi-Key Manager UI (Maks. 10 Keys)"]
        comp_trimmer["Clip Trimmer Modal (Boundary Context ±2m)"]
        comp_studio["Clip Studio (Menu Box Ringkas 12 Tab)"]
        comp_client_render["WebCodecs GPU Renderer (Client-Side Parity)"]
    end

    subgraph API["Lapisan API & Router (FastAPI Gateway)"]
        r_analyze["/api/analyze"]
        r_media["/api/media"]
        r_render["/api/render"]
        r_cookies["/api/cookies"]
        r_downloads["/api/downloads"]
        r_setup["/api/setup (Engine Monitor)"]
        r_system["/api/system"]
    end

    subgraph Engine["Lapisan Engine & Layanan Render"]
        srv_rotator["Key Rotator (Gemini RPM/TPM Balancer)"]
        srv_ai["AI Service (Gemini / OpenRouter)"]
        srv_whisper["Whisper AI Engine (local_transcribe.py)"]
        srv_heatmap["Heatmap Analytics (heatmap.py)"]
        srv_fx["Video Effects (video_effects.py — Allowlist filters.rs)"]
        srv_frame["Frame & Title Box PNG (frame_overlay.py)"]
        srv_ffmpeg["FFmpeg Video Engine (video_engine.py + filtergraph.py)"]
        srv_cache["Render Cache v22 (render_cache.py)"]
    end

    subgraph Ext["Layanan Eksternal & Storage"]
        ext_youtube[("YouTube / Twitch")]
        ext_gdrive[("Google Drive")]
        ext_gemini[("Google Gemini AI API")]
        ext_openrouter[("OpenRouter API")]
        storage_local[("Local Temp, Fonts & Exports")]
    end

    app_root --> setup_modal
    app_root --> credit_modal
    app_root --> nav_pipeline
    app_root --> comp_multikey
    app_root --> comp_trimmer
    app_root --> comp_studio
    comp_studio --> comp_client_render

    app_root -.->|"HTTP REST / SSE"| API
    r_analyze --> srv_rotator
    r_analyze --> srv_ai
    r_analyze --> srv_whisper
    r_analyze --> srv_heatmap
    r_media --> storage_local
    r_render --> srv_fx
    r_render --> srv_frame
    r_render --> srv_ffmpeg
    r_render --> srv_cache
    r_setup --> storage_local
    r_downloads --> storage_local

    srv_rotator --> ext_gemini
    srv_ai --> ext_gemini
    srv_ai --> ext_openrouter
    srv_whisper -.->|"Audio Segment"| storage_local
    srv_ffmpeg -.->|"Burn Subtitle, Effects & Frame"| storage_local
    r_cookies -.->|"Inject Cookies.txt"| ext_youtube
```

---

## 🔄 2. Siklus State & Alur Data Pengguna (Workflow Lifecycle)

```mermaid
stateDiagram-v2
    [*] --> BOOT_SETUP: start.bat (Native Windows Runner)
    BOOT_SETUP --> STEP_01_SOURCE: SetupMonitorModal (7/7 Mesin Ready)

    state STEP_01_SOURCE {
        [*] --> SelectInput: Pilih YouTube / GDrive / Upload
        SelectInput --> ConfigureAI: Gemini Multi-Key & Durasi
        ConfigureAI --> Analyzing: Klik [CARI KLIP]
        Analyzing --> Transcription: Ekstrak Transkrip (API / Whisper)
        Transcription --> GeminiInference: Evaluasi Hook & Virality Score
    }

    STEP_01_SOURCE --> STEP_02_RECOMMENDED: Analisis Berhasil (HTTP 200)

    state STEP_02_RECOMMENDED {
        [*] --> ReviewClips: Review Kartu Klip Viral
        ReviewClips --> OpenTrimmer: Sesuaikan Batas (±2m)
        ReviewClips --> InstantDownload: Unduh Klip Mentah
        ReviewClips --> TransferStudio: Edit di Clip Studio
    }

    STEP_02_RECOMMENDED --> STEP_03_STUDIO: Masuk Mode Studio Editor

    state STEP_03_STUDIO {
        [*] --> MenuBox: Navigasi 12 Tab Ringkas / Tampilkan Semua
        MenuBox --> VisualConfig: Kanvas, Tata Letak (Dual Speaker), Efek Video
        VisualConfig --> FrameAndTitle: Frame Template, Logo Loop, Animasi Judul
        FrameAndTitle --> SubtitleEdit: Cue Editor + Toggle Arab/RTL (ع ON/OFF)
        SubtitleEdit --> SelectEngine: Server FFmpeg (CPU/NVENC/AMF/QSV) vs WebCodecs GPU
        SelectEngine --> RenderExport: Batch Render + SSE Progress -> MP4
    }

    STEP_03_STUDIO --> STEP_01_SOURCE: Analisis Video Baru
```

---

## 🧱 3. Urutan Lapisan Komposisi Video (Layer Stack Parity)

Ketiga mesin render — **Live Preview**, **Browser Client GPU (WebCodecs)**, dan **Server FFmpeg (`video_engine.py` + `filtergraph.py`)** — menjaga urutan komposisi yang identik:

```mermaid
flowchart BT
    L1["1. Video Base & Layout Crop (9:16, 1:1, 4:3, 16:9, Dual Speaker Atas/Bawah, Split, PIP)"]
    L2["2. Efek Video ([v_fx] — Allowlist filters.rs, CSS/Canvas Filter, Vignette, Grain, Mirror)"]
    L3["3. Frame Template Overlay (Rounded Card Geometris / Pita Lengkung / Gradasi Hitam bottom_fade)"]
    L4["4. Logo Loop Bergerak (barakah-logo-loop-white.webm, Drag Full-Screen -10%..95%)"]
    L5["5. Subtitle Animasi (LibASS / Canvas / DOM — Arab RTL Noto Naskh Arabic 1.35×)"]
    L6["6. Box Judul Hook Beranimasi (highlight_box, pill, neon_bar, quote_card)"]
    L7["7. Watermark Kustom (Gambar / Teks)"]

    L1 --> L2 --> L3 --> L4 --> L5 --> L6 --> L7
```

---

## 🧩 4. Spesifikasi Modul Fitur Utama

### A. Menu Box Ringkas (12 Tab Pengaturan Studio)
Panel kiri `ClipStudioSection.tsx` dikelompokkan dalam **Menu Box** ringkas (dengan tombol **Tampilkan Semua** untuk mode daftar penuh):
1. **Kanvas** — Rasio aspek (`9:16`, `1:1`, `4:3`, `16:9` Letterbox, `16:9` Landscape), AI Face Tracking, & Crop Horizontal manual.
2. **Tata Letak** — `Standar`, `Split Top Cam`, `PIP Corner`, dan **`Dua Pembicara Atas/Bawah (dual_face)`**.
3. **Judul Hook** — Prefiks/sufiks, font, ukuran, warna, posisi Y/X.
4. **Subtitle** — 8 preset gaya, font kustom, posisi bawah/tengah, editor cue interaktif.
5. **Animasi & Crop** — `TitleAnimationStudio.tsx` & Timeline Cropper (`IN`/`OUT`/`Window`) tersinkron ke durasi preview.
6. **Frame & Logo** — `FrameTemplateStudio.tsx` dengan 7 tema frame & logo loop bergerak.
7. **Efek Video** — `VideoEffectsStudio.tsx` (hanya tampil saat tab `Efek Video` dipilih).
8. **BGM** — Musik latar dengan offset & volume.
9. **Hook SFX** — Efek suara pembuka.
10. **Audio** — Penguat suara asli (`0–200%`).
11. **Watermark** — Gambar/teks dengan posisi, ukuran, dan opasitas.
12. **Export & HW** — Pilihan engine (Server FFmpeg `auto`/`nvenc`/`amf`/`qsv`/`cpu` vs `client_gpu`), **Mode Low-RAM / No-GPU**, dan batch render.

### B. CapCut-Style Title Animation & Box Studio
- **6 Animasi**: `pop_bounce`, `slide_up`, `zoom_impact`, `neon_pulse`, `type_reveal`, `fade_clean` (dirender di FFmpeg memakai `-loop 1` + `fade=alpha=1` + ekspresi `overlay=x:y`).
- **5 Gaya Box**: `none`, `highlight_box`, `pill`, `neon_bar`, `quote_card` (PNG presisi via `render_title_box_overlay_png`).
- **Kontrol Live Edit**: skala font & box, posisi X/Y, `letter-spacing`, `line-height`, padding box, lebar maksimal %, durasi tampil (`3s`/`5s`/`10s`/`entire`), durasi animasi masuk (`0.20–2.50s`).

### C. Template Frame Kreator & Rasio Non-Full
- **7 Tema Frame**: `none`, `emerald_gold`, `royal_navy`, `obsidian_cyan`, `warm_cream`, `crimson_luxe`, dan **`bottom_fade` (`Gradasi Hitam`)**.
- **Perilaku Adaptif Berdasarkan Aspect Ratio**:
  - **`9:16` Full**: pita lengkung atas & bawah ramping + label script (`Yellowtail`) & pill pembicara kiri bawah. Khusus **`bottom_fade`**: hanya gradasi hitam vertikal halus dari bawah ke tengah **tanpa** `Lorem` / `LOREM IPSUM SPEAKER`.
  - **`1:1`, `4:3`, `16:9` Letterbox**: **Rounded Card Studio Frame** penuh dengan background gradasi bertema + **pola geometris bintang 8 sudut**, cutout video sudut membulat (`rx=46px`), border aksen (`5.5px`), **pill nama pembicara emas di tengah** (`- NAMA PEMBICARA -`), dan **subtitle otomatis turun di bawah kartu** (`10.5%` / `15.0%` / `18.0%`) bahkan saat opsi `Tengah (Di Atas Konten)` sedang dipilih.
  - **`16:9` Landscape (`1920×1080`)**: sudut widescreen + hairline border (`rx=10`).
- **Logo Loop Bergerak (`barakah-logo-loop-white.webm`)**:
  - VP9 dengan `alpha_mode=1`, langsung lompat melewati intro kosong (`t=1.2s`) di preview agar segera terlihat + `drop-shadow`.
  - Bisa **di-drag bebas** langsung di layar Live Preview atau digeser lewat slider **`-10%` hingga `95%` (X/Y)** dan ukuran **`10%–60%`**.

### D. Menu Efek Video (`filters.rs` Safe Allowlist)
- **Keamanan**: Seluruh nama filter (preset, slider, maupun input kustom) divalidasi dengan binary search terhadap `ALLOWED_FILTERS` di `backend/services/video_effects.py` (porting dari `filters.rs`; filter berbahaya seperti `movie`, `drawtext`, `frei0r`, `sendcmd`, `zmq`, `subtitles`, `ass` ditolak otomatis).
- **12 Preset Look**: `Normal`, `Cinematic`, `Vintage`, `B&W Noir`, `Warm Sunset`, `Cool Teal`, `Cyberpunk`, `Golden Hour`, `Vivid Pop`, `Dreamy Soft`, `Retro VHS`, `High Contrast`.
- **Slider & Toggle**: `Brightness`, `Contrast`, `Saturation`, `Hue Shift`, `Vignette`, `Film Grain`, `Soft Blur`, `Sharpen`, `Sepia`, `Cermin Horizontal (hflip)`, `Invert Warna (negate)`, dan input **Filter FFmpeg Kustom** dengan validasi real-time.

### E. Subtitle Arab RTL (`Noto Naskh Arabic`)
- **Bundled Font**: `NotoNaskhArabic-VariableFont_wght.ttf` di `public/fonts/` (`@font-face`) dan `backend/fonts/` (`fontsdir=`).
- **Deteksi Otomatis + Toggle Manual**: `hasArabicText()` menjaga seluruh huruf Arab & harakat/tashkeel di `cleanCaptionText()`. Setiap baris di `SubtitleCueEditor.tsx` memiliki tombol **`ع ON` / `ع OFF`** di samping tombol `✂` `+` `🗑`.
- **Arah Baca & Animasi Kanan → Kiri**:
  - Preview: `direction: 'rtl'`, `unicodeBidi: 'isolate'`, `letterSpacing: 0`.
  - WebCodecs GPU: `ctx.direction = 'rtl'`, digambar dari kanan ke kiri.
  - FFmpeg/libass: urutan token kata dibalik eksplisit agar tag warna inline `{\c...}` tidak membalik urutan FriBidi (terverifikasi bergerak kanan `x=746` → kiri `x=336`).
- **Kompensasi Ukuran Optis `1.35×`**: Diterapkan seragam di Preview, WebCodecs GPU, dan FFmpeg (`\fs{round(sub_font_size * 1.35)}`) agar badan huruf Arab tetap besar & tegas seimbang dengan font Latin.

### F. Operasional, Updater & Dokumentasi Interaktif
- **Native Windows Runner (`start.bat` + `scripts/dev.js`)**: Menjalankan frontend & backend tanpa perlu build Electron.
- **Floating Setup & Engine Monitor (`SetupMonitorModal.tsx`, `backend/routers/setup.py`)**: Menginstal dependensi dan memonitor kesiapan 7 mesin.
- **Auto-Updater Publik (`update.bat` & `update.sh`)**: `git fetch origin main` + `git pull --ff-only origin main` + cek folder `.git` + update `npm` & `pip`.
- **Low-RAM / No-GPU Mode**: `720×1280`, `24fps`, `3.8 Mbps`, FFmpeg `-preset ultrafast -crf 24 -threads 2`.
- **Render Cache `render-v22` (`backend/services/render_cache.py`)**: Fingerprint mencakup `video_engine.py`, `video/*.py`, `services/render_service.py`, `services/frame_overlay.py`, `services/video_effects.py`, `services/caption_parser.py`, dan `services/local_transcribe.py`.
- **Credit Modal + Mindmap Full-Screen (`CreditModal.tsx`)**: Tombol **Mindmap** di sebelah `credit.md` membuka `public/cheat-clip-pro-mindmap.html` secara penuh (`97vw × 94vh`).

---

## 🔌 5. Spesifikasi Kontrak API Utama

### A. Endpoint Analisis Video (`POST /api/analyze`)
```json
{
  "url": "https://www.youtube.com/watch?v=...",
  "source_type": "youtube",
  "target_duration": "30s",
  "prompt": "cari momen lucu dan edukatif",
  "clip_count": 10,
  "api_provider": "gemini",
  "gemini_api_key": "AIzaSyKey1...,AIzaSyKey2...",
  "language": "id"
}
```

### B. Endpoint Render Batch (`POST /api/render/batch`)
Menyertakan field tambahan pada `settings`:
- `frame_config`: `{ templateId, scriptLabel, speakerText, bottomCenterImageUrl, bottomCenterImageSize, watermarkLabel, showWatermarkPill, topLogoEnabled, topLogoSizePct, topLogoXPercent, topLogoYPercent }`
- `video_effects`: `{ enabled, preset, brightness, contrast, saturation, hue, blur, sharpen, vignette, grain, sepia, invert, mirror, customFilter }`
- `custom_cues`: array cue termasuk flag opsional `isRtl`
- `title_animation`, `title_box_style`, `title_box_scale`, `title_letter_spacing`, `title_line_height`, `title_padding_scale`, `title_max_width_pct`, `title_anim_duration_sec`
- `low_ram_mode`: boolean

### C. Endpoint Status Multi-Key (`GET /api/gemini-keys/status`)
Mengembalikan `total_keys`, `active_keys`, `exhausted_keys`, `current_index`, dan `key_details`.

### D. Endpoint Monitor Mesin (`/api/setup/*`)
Memeriksa & menginstal dependensi Python/Node/FFmpeg/font agar siap pakai saat pertama kali menjalankan `start.bat`.

---

## 🎨 6. Sistem Desain Visual (Blue Neon Cyberpunk Design System)

Filosofi desain **Cyberpunk Precision Brutalism**: permukaan gelap pekat (*pitch black*) berpadu dengan aksen **Blue Neon Cyan (`#00f0ff`)**, **Emerald (`#10b981`)**, dan **Warm Gold (`#f0b429`)** untuk elemen frame kreator.

| Nama Token | Nilai Hex / RGBA | Peruntukan Elemen |
| :--- | :--- | :--- |
| `--bg-main` | `#060608` | Background utama halaman. |
| `--bg-surface` | `#0a0a0f` | Kartu container, panel menu box, modal. |
| `--border-color` | `#201e2c` | Border standar antarmuka. |
| `--primary` | `#00f0ff` | Aksen identitas, tab aktif, focus glow, Efek Video. |
| `--primary-hover` | `#38bdf8` | State hover elemen utama. |
| `--neon-green` | `#00ff66` | Status aktif (`ON`), virality tinggi, tombol `ع ON`. |
| `--gold-accent` | `#f0b429` | Frame Template kreator & pill pembicara. |
| `--accent-red` | `#ff1e27` | Hapus temp, error, filter ditolak allowlist. |
| `--text-primary` | `#f8fafc` | Judul, label input, konten utama. |
| `--text-secondary` | `#94a3b8` | Deskripsi pendukung & tooltip. |

### Hirarki Tipografi
1. **Monospace (`JetBrains Mono`, `Fira Code`, Consolas)** — Logo, timestamp, angka slider, kode filter FFmpeg, status badge.
2. **Sans-Serif (`Inter`, `Outfit`, system UI)** — Label UI, deskripsi, modal, pill pembicara.
3. **Display Subtitle Fonts** — `Outfit`, `Montserrat`, `Bebas Neue`, `Anton`, `Poppins`, `Impact`, `Archivo Black`.
4. **Script Accent Font** — `Yellowtail` (label script pada frame kreator).
5. **Arabic Font** — `Noto Naskh Arabic` (otomatis untuk teks Arab / toggle `ع ON`, skala optis `1.35×`).

---

## 🔗 Referensi Dokumen Terkait
- Ringkasan Perubahan & Fitur Baru: [`CHANGELOG_DAN_FITUR_BARU.md`](./CHANGELOG_DAN_FITUR_BARU.md)
- Mindmap Interaktif: [`cheat-clip-pro-mindmap.html`](./cheat-clip-pro-mindmap.html)
- Spesifikasi Kebutuhan Produk: [`PRD_CHEAT_CLIP_PRO.md`](./PRD_CHEAT_CLIP_PRO.md)
- Diagram Arsitektur Komponen: [`diagram.md`](./diagram.md)
- Latar Belakang & Domain: [`context.md`](./context.md)

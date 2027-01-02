# Spec — BRKH Studio Clip (Updated Spec)

> **Status**: Aktif — Diperbarui per **2027-01-02** (`CACHE_SCHEMA = render-v32`)  
> **Mengacu pada**: [constitution.md](./constitution.md)

Dokumen ini mendefinisikan spesifikasi teknis dan fungsional **terkini** untuk seluruh modul **BRKH Studio Clip**.

---

## 1. Identitas & Antarmuka Global
- **Branding**: **BRKH Studio Clip** dengan ikon SVG kustom ([public/brkh-logo.svg](../public/brkh-logo.svg), [public/favicon.svg](../public/favicon.svg)).
- **Layout Workspace (CapCut-Style Full Viewport)**:
  - Penuh kanan-kiri-atas-bawah (`100vw × 100vh`) dengan tema modern dark-clean ([modern-clean-ui.css](../src/styles/modern-clean-ui.css)).
  - **Sidebar Kiri**: Navigasi menu Studio + segmen `SISTEM` (`Spek` & `Mesin`, kartu API key, dan tombol **Shutdown** backend via `POST /api/shutdown`).
  - **Tengah**: Live Preview real-time (`Pratinjau Pembingkaian Langsung`) + kontrol playback + panel kartu `Spek` di kanan atas preview.
  - **Panel Kanan**: Isi menu yang sedang dipilih (Kanvas, Tata Letak, Judul Hook, Subtitle, Animasi & Crop, Frame, Efek Video, Sticker & WM, BGM, Hook SFX, Audio, Export & HW).
  - **Panel Samping Kiri Preview (Contextual)**: Muncul khusus untuk **Cue Subtitle Editor** (dock 2 baris tanpa tombol terpotong) dan **Template Animasi Judul**.
  - **Utility Drawer Kanan**: Akses cepat panel monitor dan video tutorial interaktif (`public/tutorial/auto-clipper-tutorial.webm`).

---

## 2. Spesifikasi Kanvas & Rasio Aspek
- Mendukung rasio: `9:16` (Full Vertical), `1:1`, `4:3`, `16:9` (Letterbox dalam kanvas 1080×1920), dan `16:9_landscape` (True Landscape 1920×1080).
- Background: `black` atau `blurred`.
- Mode crop: Auto Face Tracking / Manual Crop X / Streamer Presets (`none`, `split_top_cam`, `pip_corner`, `dual_face`).

---

## 3. Spesifikasi Subtitle & Dual-Font (Latin + Arab)
### 3.1 Posisi Subtitle Bebas (Semua Rasio)
- Mode posisi:
  - **Bawah (`bottom`)**: Slider vertikal **bebas** (`5%`–`85%`) untuk **semua rasio** termasuk `1:1`, `4:3`, dan `16:9`.
  - **Tengah (`center`)**: Slider vertikal **bebas** (`10%`–`90%`) untuk **semua rasio** termasuk `1:1`, `4:3`, dan `16:9`.
- **Tidak ada lagi hardcode** posisi `10.5% / 15.0% / 18.0%` yang mengunci slider pengguna; nilai tersebut hanya dipakai sebagai fallback default jika `subtitle_y_percent` bernilai `None` di backend.

### 3.2 Segmen Pilihan Font Terpisah
- **Font Latin (`captionFont`)**:
  - Pilihan bawaan (`Outfit`, `Montserrat`, `Inter`, `Impact`, `Bebas Neue`, `Anton`, `Poppins`, `Arial Black`), 14 font **Concat** (`Space Grotesk`, `Hanken Grotesk`, `DM Serif Display`, `Abril Fatface`, `Bangers`, `Permanent Marker`, `Pacifico`, `Lobster`, `Caveat Brush`, `Staatliches`, `Black Ops One`, `Londrina Solid`, `Hammersmith One`, `Secular One`), dan upload font kustom (`.ttf`, `.otf`, `.woff`, `.woff2`).
  - Daftar font Latin otomatis menyaring keluar font Arab agar tidak tercampur.
- **Font Arab (`arabicFont`) — Segmen `// Pilihan Font Arab` Terpisah**:
  - `Noto Naskh Arabic` (bundled `NotoNaskhArabic-VariableFont_wght.ttf`) — penyesuaian optis: `1.55×` (FFmpeg `\bord2.6\b1`), `1.52em` bold (Preview/WebCodecs).
  - `Droid Arabic Kufi` / Regular (bundled `DroidKufi-Regular.ttf`) — penyesuaian optis: `1.18×` (FFmpeg `\bord3.2\b0`), `1.18em` weight 400 (Preview/WebCodecs).
  - `Droid Arabic Kufi Bold` (bundled `DroidKufi-Bold.ttf`) — penyesuaian optis: `1.18×` (FFmpeg `\bord3.2\b1`), `1.18em` weight 700 (Preview/WebCodecs).

### 3.3 Perilaku Render Dual-Font
- Berlaku di **Live Preview**, **FFmpeg (`generate_ass_file` / `_format_ass_word_font`)**, dan **WebCodecs (`drawCaptionsOnCanvas`)**.
- Berlaku untuk **cue kustom** maupun **transkrip kata otomatis (`elif words`)**.
- Setiap token kata diperiksa dengan regex karakter Arab:
  - Kata **Arab** → render dengan `arabicFont` pilihan user (RTL).
  - Kata **Latin** → render dengan `captionFont` pilihan user (LTR).
- `arabicFont` dikirim di payload API render sebagai `arabic_font` (`RenderSettingsModel.arabic_font`, default `"Noto Naskh Arabic"`).

### 3.4 Persistensi & Sinkronisasi
- `customClipCues` tersimpan otomatis di `localStorage` (`cheat_clip_cues_${videoId}`).
- `customClipRanges` tersimpan otomatis di `localStorage` (`cheat_clip_ranges_${videoId}`).
- `arabicFont` tersimpan otomatis di `localStorage` bersama preferensi studio.
- Offset sinkronisasi subtitle (`subtitleOffsetSeconds`) mendukung geser lebih cepat/lambat.
- Animasi loading tampil saat Whisper memuat subtitle tambahan ketika rentang klip diperpanjang.

---

## 4. Spesifikasi Frame, Judul Hook, Efek & Sticker/Watermark
- **Frame Templates** (`FrameTemplateOverlay.tsx` & `backend/services/frame_overlay.py`):
  - `none`, `emerald_gold`, `royal_navy`, `obsidian_cyan`, `warm_cream`, `crimson_luxe`, `bottom_fade`, `desk_monitor`.
  - Perbaikan logika `if` → `elif` mencegah pita melengkung `9:16` tergambar di atas kartu rounded `16:9`/`4:3`/`1:1`.
- **Judul Hook & Animasi**:
  - Posisi vertikal bebas `0%–95%`.
  - Mendukung 6 animasi Concat + 6 template kartu viral CapCut + efek `type_reveal` dengan kursor `|` bergerak (`TypewriterCursorText.tsx`).
  - Pilihan font judul terintegrasi dengan koleksi font Concat dan font kustom.
- **Efek Video**:
  - Filter warna, brightness (bug gelap sudah diperbaiki), contrast, saturation, hue, blur, sharpen, vignette, grain, sepia, invert, mirror.
  - Selalu berada di atas video dan di bawah frame/judul/subtitle/watermark.
- **Sticker & Watermark (`StickerLogoStudio.tsx`)**:
  - Mendukung upload custom sticker animasi `.webm` (`POST /api/upload-sticker`).
  - Watermark gambar (`.png`/`.jpg`/`.webp`) atau teks/handle dengan kontrol ukuran, opasitas, dan posisi X/Y bebas (`0%–100%`).
  - **Z-Order Watermark**: `zIndex: 42` di Live Preview (strictly **di atas** `FrameTemplateOverlay` `zIndex: 29–34` dan subtitle `zIndex: 35`). Di FFmpeg dan WebCodecs, watermark juga dikomposit paling akhir di atas frame.

---

## 5. Spesifikasi Audio & Render Engine
- **BGM Upload**: `POST /api/upload-bgm` mendukung berbagai ekstensi audio + MIME fallback + pesan error server akurat.
- **Hook SFX & Volume Suara Asli**: Dapat diatur secara independen (0–150% / 0–200%).
- **Render Cache**: `CACHE_SCHEMA = "render-v32"` di [render_cache.py](../backend/services/render_cache.py).
- **Mode Render**:
  - Server FFmpeg (auto-detect GPU NVENC/AMF/QSV/CPU).
  - Client GPU (WebCodecs Hardware Encoding — 0% CPU server).
  - Mode Hemat (`lowRamMode`): 720p, 24fps, 3.8 Mbps, CPU ultrafast.
- **Mode Hybrid Opsional (InstaBox)**:
  - `vite.config.ts` mendukung env `BACKEND_URL` (default tetap `http://127.0.0.1:${BACKEND_PORT}`).
  - `start-instabox.bat` mengarahkan frontend lokal ke backend remote.
  - `useDevAccess.ts` membuka Tab 03 Auto Clipper di host remote tanpa layar *maintenance lock*.

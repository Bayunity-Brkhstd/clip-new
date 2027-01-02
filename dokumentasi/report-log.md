# Report Log — BRKH Studio Clip

Catatan kronologis perubahan, perbaikan bug, hasil verifikasi, dan status rilis.

---

## [2027-01-02] — Perbaikan Posisi Subtitle, Z-Order Watermark, Dual-Font Arab & Dokumentasi Proyek (`render-v32`, belum di-commit)

### Permintaan Pengguna
1. Posisi subtitle terkunci dan tidak bisa diubah.
2. Watermark tampil di belakang/tertutup frame (seharusnya di atas frame).
3. Tambahkan font Arab `DroidKufi-Regular.ttf` dan `DroidKufi-Bold.ttf`.
4. Buat segmen pilihan font Arab terpisah di menu Subtitle.
5. Setiap render memisahkan font Arab (sesuai pilihan user) dan font Latin (sesuai pilihan user).
6. Buat dokumentasi terstruktur: `constitution.md`, `spec.md`, `plan.md`, `task.md`, `report-log.md` di folder `dokumentasi/`.

### Ringkasan Perubahan
- **Font Assets**: Menyalin `DroidKufi-Regular.ttf` (81.224 byte) dan `DroidKufi-Bold.ttf` (81.220 byte) ke `public/fonts/` dan `backend/fonts/`.
- **`src/index.css`**: Mendaftarkan `@font-face` untuk `Droid Arabic Kufi` (400 & 700) dan `Droid Arabic Kufi Bold`.
- **`src/types.ts` & `backend/schemas/render.py`**: Menambahkan `arabicFont` / `arabic_font` (default `"Noto Naskh Arabic"`).
- **`src/components/ClipStudioSection.tsx`**:
  - Menambahkan state & persistensi `localStorage` untuk `arabicFont`.
  - Memisahkan daftar font Latin dan menambahkan segmen baru **`// Pilihan Font Arab`** (`Noto Naskh Arabic`, `Droid Kufi Regular`, `Droid Kufi Bold`).
  - Menghapus hardcode posisi `bottom: 10.5% / 15.0% / 18.0%` pada rasio `1:1`, `4:3`, dan `16:9` serta memperluas batas geser (`maxSubY: 85%`, `centerBounds: 10%–90%`).
  - Menerapkan `arabicFont` khusus pada kata Arab di Live Preview (`1.52em` untuk Noto Naskh, `1.18em` untuk Droid Kufi).
  - Menaikkan `zIndex` `wireframe-watermark-overlay` dari `25` ke `42` agar tampil di atas `FrameTemplateOverlay` (`zIndex: 29–34`) dan subtitle (`zIndex: 35`).
- **`src/hooks/useBatchRender.ts`**: Meneruskan `arabic_font` (server) dan `arabicFont` (WebCodecs).
- **`backend/services/render_service.py`**: Meneruskan `arabic_font_name` ke kedua panggilan `generate_ass_file`.
- **`backend/video_engine.py`**:
  - Memperbarui `_format_ass_word_font` untuk memilih `Noto Naskh Arabic` (`1.55×`, `\bord2.6\b1`) atau `Droid Arabic Kufi` (`1.18×`, `\bord3.2`, `\b0`/`\b1`) sesuai pilihan user sambil mempertahankan font Latin (`base_font_name`).
  - Menerapkan `_format_ass_word_font` di cabang transkrip otomatis (`elif words`) selain cabang cue kustom.
  - Membuka kunci `sub_y` untuk rasio letterbox (`1:1`, `4:3`, `16:9`) agar menghormati `subtitle_position_mode` dan slider user.
- **`src/services/webcodecsRenderer.ts`**:
  - Menghapus hardcode `effectiveSubY` & `effectiveSubMode` pada letterbox.
  - Mengukur & menggambar tiap kata dengan font Arab atau Latin secara terpisah sesuai token.
  - Memuat font Arab pilihan via `document.fonts.load`.
- **`backend/services/render_cache.py`**: Menaikkan `CACHE_SCHEMA` dari `"render-v31"` → `"render-v32"`.
- **Dokumentasi**: Membuat `constitution.md`, `spec.md`, `plan.md`, `task.md`, dan `report-log.md` di folder `dokumentasi/`.

### Verifikasi
- `venv\Scripts\python.exe -m py_compile backend\video_engine.py backend\schemas\render.py backend\services\render_service.py backend\services\render_cache.py` → **PASS (`PY_COMPILE_OK`)**
- `npm run build` (`tsc -b && vite build`) → **PASS (exit code 0, 2007 modules, built in 3.49s)**

---

## [Sebelumnya] — Riwayat Commit Utama (`main`)
| Commit | Ringkasan |
| --- | --- |
| `79ed763` | Rebranding ke **BRKH Studio Clip** dengan ikon SVG kustom; perbaikan bug `if` → `elif` di `frame_overlay.py` (`render-v31`); perbaikan overlap `Checklist Render Batch`. |
| `dc398aa` | Perbaikan layout dock 2 baris `SubtitleCueEditor`; paritas optis kata Arab per token; auto-save `localStorage` untuk `customClipCues` dan `customClipRanges`. |
| `b9b45d8` | Membuka kunci posisi vertikal penuh (`0%–95%`) untuk judul hook (`safeTitleY`). |
| `b97b3aa` | Menambahkan frame template `desk_monitor` dengan gradasi hitam bawah & pengerasan `POST /api/upload-bgm`. |
| `2f7a3e4` | Redesign CapCut-style full-viewport, sidebar `SISTEM` (`Spek` & `Mesin`), `StickerLogoStudio` (`.webm`), 14 font Concat, 6 animasi Concat + `TypewriterCursorText`, tombol Shutdown, dan tutorial `.webm`. |

### Catatan Working Tree (Uji Hybrid InstaBox — Belum Di-Commit)
- `vite.config.ts`: Menambahkan dukungan opsional env `BACKEND_URL`.
- `src/hooks/useDevAccess.ts`: Membuka kunci Tab 03 Auto Clipper untuk akses remote.
- `start-instabox.bat`: Launcher opsional frontend lokal menuju backend InstaBox.

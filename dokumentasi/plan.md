# Plan — BRKH Studio Clip

Rencana teknis terstruktur untuk siklus perbaikan terbaru serta rencana tindak lanjut berikutnya.

---

## Fase 1 — Perbaikan Subtitle, Watermark & Font Arab (Selesai)
1. **Asset Font Arab**
   - Salin `DroidKufi-Regular.ttf` dan `DroidKufi-Bold.ttf` ke `public/fonts/` dan `backend/fonts/`.
   - Daftarkan `@font-face` (`Droid Arabic Kufi` weight 400 & 700, `Droid Arabic Kufi Bold`) di `src/index.css`.
2. **Data Model & API Contract**
   - Tambah `arabicFont?: string` di `src/types.ts` (`RenderSettings`).
   - Tambah `arabic_font: Optional[str] = "Noto Naskh Arabic"` di `backend/schemas/render.py`.
   - Teruskan `arabic_font` dari `src/hooks/useBatchRender.ts` → `backend/services/render_service.py` → `backend/video_engine.py` (`generate_ass_file`) & `src/services/webcodecsRenderer.ts`.
3. **UI Segmen Pilihan Font Arab Terpisah**
   - Tambah state `arabicFont` (tersimpan di `localStorage`) di `ClipStudioSection.tsx`.
   - Pisahkan font Arab dari daftar font Latin, lalu tampilkan segmen khusus **`// Pilihan Font Arab`** (`Noto Naskh Arabic`, `Droid Kufi Regular`, `Droid Kufi Bold`).
4. **Buka Kunci Posisi Subtitle**
   - Hapus override hardcoded `bottom: 10.5% / 15.0% / 18.0%` pada rasio `1:1`, `4:3`, `16:9` di `ClipStudioSection.tsx`, `backend/video_engine.py`, dan `src/services/webcodecsRenderer.ts`.
   - Perluas rentang geser `maxSubY` menjadi `85%` dan `centerBounds` menjadi `10%–90%`.
5. **Perbaiki Z-Order Watermark**
   - Naikkan `zIndex` `wireframe-watermark-overlay` dari `25` ke `42` di `ClipStudioSection.tsx` agar selalu tampil di atas `FrameTemplateOverlay` (`29–34`) dan subtitle (`35`).
6. **Cache Bump & Verifikasi**
   - Naikkan `CACHE_SCHEMA` ke `render-v32` di `backend/services/render_cache.py`.
   - Jalankan `python -m py_compile` dan `npm run build` (`tsc -b && vite build`).

---

## Fase 2 — Pengujian Visual & Rilis (Berikutnya)
1. Uji langsung di Live Preview & hasil render FFmpeg:
   - Pastikan slider posisi subtitle (`Bawah` & `Tengah`) bergerak bebas di `16:9`, `4:3`, `1:1`, dan `9:16`.
   - Pastikan `WATERMARK 2.png` tampil jelas **di atas** frame hijau (`emerald_gold`) baik di preview maupun output MP4.
   - Uji render subtitle campuran Arab + Latin dengan kombinasi:
     - `Outfit` + `Noto Naskh Arabic`
     - `Outfit` + `Droid Kufi Regular`
     - `Outfit` + `Droid Kufi Bold`
   - Verifikasi proporsi tinggi & ketebalan stroke huruf Arab vs huruf Latin di output FFmpeg (`libass`).
2. Jika ukuran optis `Droid Arabic Kufi` (`1.18×`) atau ketebalan `\bord3.2` terasa kurang/lebih besar di output MP4 nyata, sesuaikan koefisiennya di `_format_ass_word_font` (`video_engine.py`) dan Preview/WebCodecs secara bersamaan.
3. Setelah pengguna menyetujui, commit & push perubahan (termasuk memutuskan apakah file InstaBox `start-instabox.bat`, `vite.config.ts`, `useDevAccess.ts` ikut di-commit).

---

## Fase 3 — Backlog & Pengembangan Lanjutan
- Penambahan upload custom font Arab langsung ke segmen `// Pilihan Font Arab`.
- Verifikasi visual otomatis (snapshot Playwright + frame FFmpeg) untuk setiap kombinasi rasio × frame template × dual-font.
- Penyempurnaan alur download YouTube di environment cloud/remote (dukungan cookie/proxy yang aman).

# Task List — BRKH Studio Clip

Daftar tugas aktif dan status pengerjaan per **2027-01-02**.

---

## A. Sprint Saat Ini — Subtitle, Watermark & Font Arab
- [x] Salin `DroidKufi-Regular.ttf` dan `DroidKufi-Bold.ttf` ke `public/fonts/` dan `backend/fonts/`
- [x] Daftarkan `@font-face` untuk `Droid Arabic Kufi` (400 & 700) dan `Droid Arabic Kufi Bold` di `src/index.css`
- [x] Tambahkan field `arabicFont` di `src/types.ts` (`RenderSettings`)
- [x] Tambahkan field `arabic_font` di `backend/schemas/render.py` (`RenderSettingsModel`)
- [x] Tambahkan segmen **`// Pilihan Font Arab`** terpisah di menu Subtitle (`ClipStudioSection.tsx`) dan simpan di `localStorage`
- [x] Pisahkan font Arab dari daftar font Latin di menu Subtitle
- [x] Teruskan `arabic_font` melalui `useBatchRender.ts` → `render_service.py` → `video_engine.py` (`generate_ass_file` & `_format_ass_word_font`)
- [x] Pastikan cabang transkrip otomatis (`elif words`) di `video_engine.py` ikut memformat kata Arab per token
- [x] Sinkronkan dual-font Latin/Arab di `src/services/webcodecsRenderer.ts`
- [x] Buka kunci posisi subtitle di rasio `1:1`, `4:3`, `16:9` (Live Preview, FFmpeg, dan WebCodecs)
- [x] Perluas batas slider subtitle (`maxSubY: 85%`, `centerBounds: 10%–90%`)
- [x] Naikkan `zIndex` watermark di Live Preview (`25` → `42`) agar tampil di atas frame
- [x] Naikkan `CACHE_SCHEMA` ke `render-v32` di `backend/services/render_cache.py`
- [x] Verifikasi backend dengan `python -m py_compile` (lulus)
- [x] Verifikasi frontend dengan `npm run build` / `tsc -b && vite build` (lulus, 0 error)

## B. Dokumentasi
- [x] Buat `dokumentasi/constitution.md`
- [x] Buat / perbarui `dokumentasi/spec.md`
- [x] Buat `dokumentasi/plan.md`
- [x] Buat `dokumentasi/task.md`
- [x] Buat `dokumentasi/report-log.md`

## C. Menunggu Konfirmasi / QA Pengguna
- [ ] QA visual oleh pengguna: geser posisi subtitle di rasio `16:9` / `4:3` / `1:1` (mode Bawah & Tengah)
- [ ] QA visual oleh pengguna: pastikan `WATERMARK 2.png` tampil di atas frame di Preview & MP4
- [ ] QA visual oleh pengguna: render campuran teks Arab + Latin dengan `Noto Naskh Arabic`, `Droid Kufi Regular`, dan `Droid Kufi Bold`
- [ ] Keputusan commit & push ke GitHub (`main`)

## D. Perubahan Belum Di-Commit di Working Tree
- `vite.config.ts` (env `BACKEND_URL` opsional untuk hybrid/InstaBox)
- `src/hooks/useDevAccess.ts` (membuka Tab 03 Auto Clipper pada host remote)
- `start-instabox.bat` (launcher opsional frontend lokal → backend InstaBox)
- Seluruh perubahan Sprint A & Dokumentasi B di atas

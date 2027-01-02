# Constitution — BRKH Studio Clip (formerly Cheat Clip Pro)

Dokumen ini adalah prinsip dasar, aturan arsitektur, dan standar kualitas yang wajib dipatuhi dalam setiap pengembangan, perbaikan bug, maupun pembaruan fitur **BRKH Studio Clip**.

---

## 1. Identitas & Misi Produk
- **Nama Produk**: **BRKH Studio Clip** (sebelumnya *Cheat Clip Pro*).
- **Repositori**: `https://github.com/Bayunity-Brkhstd/clip-new.git` (branch `main`).
- **Tujuan**: Aplikasi pemotong video AI (*AI Auto Clipper*) dan studio penyuntingan klip pendek vertikal/landscape yang berjalan **lokal terlebih dahulu (*local-first*)** di Windows tanpa mewajibkan server berbayar atau Docker.

---

## 2. Prinsip Arsitektur (Non-Negotiable)
1. **Local-First & Zero Vendor Lock-in**
   - `start.bat` wajib tetap berjalan mulus secara lokal di Windows menggunakan `venv` Python + Vite + FFmpeg lokal.
   - Integrasi remote/cloud (mis. backend InstaBox lewat `start-instabox.bat` dan env `BACKEND_URL`) bersifat **opsional** dan tidak boleh memaksa pengguna bergantung pada server eksternal.
2. **Paritas Preview vs Render (Single Source of Truth)**
   - Apa yang terlihat di **Live Preview** ([ClipStudioSection.tsx](../src/components/ClipStudioSection.tsx)) wajib sesuai dengan hasil render **FFmpeg Backend** ([video_engine.py](../backend/video_engine.py)) maupun **WebCodecs GPU Frontend** ([webcodecsRenderer.ts](../src/services/webcodecsRenderer.ts)).
   - Setiap perubahan pada logika rendering visual/audio/subtitle/frame di backend **wajib** menaikkan `CACHE_SCHEMA` di [render_cache.py](../backend/services/render_cache.py) agar cache lama tidak pernah menghasilkan output usang.
3. **Urutan Layer Visual Baku (Z-Order)**
   Dari bawah ke atas, wajib konsisten di Preview, FFmpeg, dan WebCodecs:
   1. Canvas / Background (hitam atau blur)
   2. Video sumber yang sudah di-crop / face-tracked
   3. Video Effects (filter warna, kontras, brightness, vignette, grain, dll.)
   4. Frame Template Overlay (kartu rounded, pita gradasi, label pembicara, dll.)
   5. Title / Hook Text (termasuk animasi & box style)
   6. Subtitle (dinamis per kata, posisi bebas user, dual-font Latin/Arab)
   7. **Watermark** (gambar/teks — **selalu paling atas**, di atas frame dan video)
4. **Ketahanan Data Pengguna (*Never Lose User Work*)**
   - Seluruh editan penting pengguna wajib tersimpan otomatis di `localStorage`:
     - Preferensi studio (`STUDIO_PREFS_KEY`)
     - Editan cue subtitle (`cheat_clip_cues_${videoId}`)
     - Rentang klip kustom (`cheat_clip_ranges_${videoId}`)
   - Tidak boleh mereset atau menghapus editan cue/range pengguna secara diam-diam saat reload atau restart.
5. **Privasi & Keamanan**
   - Kredensial/rahasia (`.env`, API key, `cookies.txt`), folder build/dependency (`venv/`, `node_modules/`, `dist/`), dan media hasil render **tidak boleh** di-commit ke Git.
   - Cookie YouTube disimpan di `localStorage` browser pengguna, bukan secara permanen di server publik.

---

## 3. Standar Tipografi & Bahasa (Latin + Arab)
- Font **Latin** dan font **Arab** adalah **dua pilihan terpisah** yang dapat diatur bebas oleh pengguna:
  - Font Latin diatur melalui `captionFont` (daftar font sistem + 14 font Concat + font kustom upload).
  - Font Arab diatur melalui `arabicFont` (`Noto Naskh Arabic`, `Droid Arabic Kufi`, `Droid Arabic Kufi Bold`).
- Saat merender maupun mem-preview subtitle campuran:
  - Kata **berbahasa Arab** wajib menggunakan `arabicFont` pilihan user dengan arah RTL dan penyesuaian ukuran optis agar setara secara visual dengan huruf Latin.
  - Kata **Latin / non-Arab** wajib tetap menggunakan `captionFont` pilihan user dan tidak boleh tertimpa oleh font Arab.

---

## 4. Standar Kualitas & Verifikasi
- Setiap perubahan kode frontend wajib lulus `npm run build` (`tsc -b && vite build`) dengan **0 error**.
- Setiap perubahan kode backend wajib lulus `python -m py_compile` pada seluruh file Python yang dimodifikasi.
- Perubahan visual penting (frame, subtitle, font Arab, watermark) harus diverifikasi silang antara Live Preview dan hasil render FFmpeg.
- Perubahan **tidak di-commit / di-push** sebelum pengguna mengonfirmasi atau meminta secara eksplisit.

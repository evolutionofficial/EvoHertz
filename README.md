# EvoHertz

Analyzer spektrum dan pengukur level suara untuk musisi, dari Evolution Digital Studio. PWA yang mendengarkan lewat mikrofon.

- **Spectrum**: Bars, Curve dan Spectrogram; 31/48/60 band, 20 Hz sampai 20 kHz; tampilan Musical (tilt +4,5 dB/oktaf, diperhalus) atau Measured; kecepatan Slow/Medium/Fast; Freeze, puncak, preset referensi (simpan spektrum rata-rata, muat sebagai garis biru) dan gambar snapshot.
- **Level**: dB SPL (bobot A/C/Z, Fast/Slow, Leq, Max, Min, Peak, riwayat 60 detik, kalibrasi) dan VU meter.
- **Performa**: Auto / Standard / Low-end (analisis lebih ringan di HP lemah, tampilan tetap sama).
- **Akun**: Evo account (Google) atau tamu; Supabase yang sama dengan app Evo lain (`www/config.js`).

Asalnya dari tab Meter di EvoTune; mesin analisisnya sama (`src/core/rta.js`, `spl.js`).

- **Inti (`src/core`)**: FFT, nada, RTA, SPL. ES module murni, dites dengan Vitest (`npm test`).
- **Aplikasi (`src/app`)**: shell (login, Settings, About), mikrofon (`50-tune-audio.js`), layar (`51-hertz-main.js`), Spectrum (`55-tune-rta.js`), Level (`56-tune-spl.js`).

## Jalankan

```bash
npm install
npm run build        # src -> www (index.html, app.js, cache version di sw.js)
npm test
node tools/legal-build.cjs   # setelah mengubah docs/legal/*.md
npx wrangler dev     # http://localhost:8787
```

## Deploy (Cloudflare Workers)

`npm run deploy` (build lalu `wrangler deploy`). Naikkan `APP_VER` di `src/app/01-core.js` setiap rilis.

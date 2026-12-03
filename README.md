# EvoHertz

Analyzer spektrum dan pengukur level suara untuk musisi, dari Evolution Digital Studio. PWA yang mendengarkan lewat mikrofon.

- **Spectrum**: Bars, Curve dan Spectrogram; 31/48/60 band, 20 Hz sampai 20 kHz; tampilan Musical (tilt +4,5 dB/oktaf, diperhalus) atau Measured; kecepatan Slow/Medium/Fast; Freeze, puncak, preset referensi (simpan spektrum rata-rata, muat sebagai garis biru) dan gambar snapshot.
- **Phase**: fase per frekuensi antara input 1 dan 2, coherence, delay, dan meter korelasi dengan nol di tengah (kanan = in phase, kiri = out of phase) dengan feather dan peak-hold cap.
- **Level**: dB SPL (bobot A/C/Z, Fast/Slow, Leq, Max, Min, Peak, riwayat 60 detik, kalibrasi) dan VU meter.
- **Performa**: Auto / Standard / Low-end (analisis lebih ringan di HP lemah, tampilan tetap sama).
- **Tanpa akun**: EvoHertz tidak perlu login. Aplikasi langsung terbuka di analyzer; tidak ada layar masuk, akun, atau koneksi ke Supabase.

Asalnya dari tab Meter di EvoTune; mesin analisisnya sama (`src/core/rta.js`, `spl.js`).

- **Inti (`src/core`)**: FFT, nada, RTA, SPL. ES module murni, dites dengan Vitest (`npm test`).
- **Aplikasi (`src/app`)**: shell (Settings, About), mikrofon (`50-tune-audio.js`), layar (`51-hertz-main.js`), Spectrum (`55-tune-rta.js`), Level (`56-tune-spl.js`).

## Jalankan

```bash
npm install
npm run build        # src -> www (index.html, app.js, cache version di sw.js)
npm test              # Vitest: tests/core, tests/lib, and tests/app (Playwright; set PW_EXE to a Chromium binary if needed)
node tools/legal-build.cjs   # setelah mengubah docs/legal/*.md
npx wrangler dev     # http://localhost:8787
```

## Deploy (Cloudflare Workers)

`npm run deploy` (build lalu `wrangler deploy`). Naikkan `APP_VER` di `src/app/01-core.js` setiap rilis.

## Android

`.github/workflows/android-apk.yml` wraps `www/` with Capacitor and builds `EvoHertz.apk` on every push to `main`.
The newest file is the release `android-latest`. The APK holds a copy of the app, so a new APK has to be installed to get new changes.
Set the repo secrets `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` and `ANDROID_KEY_PASSWORD` once, so that every build uses the same key and installs over the old one.

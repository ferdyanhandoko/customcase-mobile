<p align="center">
  <img src="public/brand/logo-icon.png" width="112" height="112" alt="Custom Case Studio logo" />
</p>

# Custom Case Studio — Desain Casing HP 3D

[![CI](https://github.com/ferdyanhandoko/customcase-mobile/actions/workflows/ci.yml/badge.svg)](https://github.com/ferdyanhandoko/customcase-mobile/actions/workflows/ci.yml)

**Demo langsung:** [custom3dcase.vercel.app](https://custom3dcase.vercel.app/)

[English](README.md) · **Bahasa Indonesia** · [中文（简体）](README.zh.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português](README.pt.md) · [Русский](README.ru.md)

Aplikasi web untuk merancang casing HP custom di atas model 3D: lukis pola di
punggung casing, tambahkan gambar/teks, pilih model HP dan bahan casing, lalu
unduh desain atau render 3D-nya.

Dibangun dengan Next.js 16, React 19, TypeScript, Tailwind CSS 4,
Three.js / @react-three/fiber / @react-three/drei.

## Pratinjau

![Demo animasi: merancang casing HP bertema senja neon di Custom Case Studio](docs/assets/preview.gif)

[Tonton video demo kualitas penuh (MP4, 9,2 dtk)](docs/assets/preview.mp4)

### Tangkapan Layar

**Editor desktop — tema gelap**

![Editor desktop menampilkan desain senja neon kustom pada casing HP 3D](docs/assets/desktop-editor.png)

**Editor desktop — tema terang**

![Editor desktop dengan tema terang dan desain casing HP kustom yang sama](docs/assets/desktop-editor-light.png)

**Editor seluler**

<p align="center">
  <img src="docs/assets/mobile-editor.png" alt="Editor seluler responsif dengan navigasi bawah dan pratinjau casing 3D" width="320" />
</p>

## Antarmuka

- **Tutorial kontekstual**: spotlight sambutan sekali tampil menjelaskan workspace 3D, lalu tips singkat muncul bertahap saat Anda menemukan alat, menambah layer, atau membuka Ekspor. Bahasa tips mengikuti bahasa antarmuka dan statusnya diingat di `localStorage`.

Tata letak editor mengikuti pola Adobe Photoshop:

- **Toolbar atas** (`src/components/PaintToolbar.tsx`): semua alat lukis (pindah,
  kuas, semprot, usap, buram, penghapus, isi area, tetes warna, garis, persegi,
  elips), simetri, mode bentuk, ukuran kuas, opasitas, serta tombol tambah
  layer/gambar/teks.
- **Layer cat** (`src/components/LayerPanel.tsx`, `src/lib/paint-engine.ts`):
  tambahkan layer cat bergaya Photoshop dari toolbar atau panel Layer. Setiap
  layer cat punya kanvas raster sendiri sehingga kuas, penghapus, isi area,
  bentuk, dan simetri hanya memengaruhi layer cat yang dipilih, sementara
  urutan layer menentukan hasil gabungan dengan gambar dan teks. Layer cat bisa
  dipilih, diganti nama, disusun ulang, diduplikasi, disembunyikan, dikunci,
  atau dihapus (minimal satu layer cat tetap ada); melukis diblokir dengan
  pesan bila layer cat terpilih disembunyikan atau dikunci.
- **Gambar & teks langsung di casing 3D** (`src/components/TransformGizmo.tsx`,
  `src/components/PainterOverlay.tsx`, `src/lib/layer-transform.ts`): setelah
  menekan **Gambar** (atau **Teks** / stiker), layer langsung muncul di casing
  dan alat **Pindahkan (V)** aktif otomatis. Di permukaan casing 3D:
  seret gambar untuk memindah, tarik titik sudut untuk mengubah ukuran (rasio
  gambar tetap), dan tarik titik atas untuk memutar. Perubahan langsung
  tersinkron dengan panel Layer & Area Cetak 2D, tersimpan di riwayat
  undo/redo, dan gizmo tidak ikut terekspor pada PNG render 3D.
- **Kursor kanvas** (`src/lib/tool-cursors.ts`): kursor di viewport 3D berubah
  menjadi ikon alat aktif (dengan titik panas di ujung kerja) untuk kuas, semprot,
  usap, buram, penghapus, isi area, tetes warna, dan alat pindah; alat bentuk
  (garis, persegi, elips) memakai kursor **crosshair**. Berlaku baik saat dipilih
  lewat toolbar maupun lewat pintasan keyboard V/B/S/U/K/E/F/I/L/R/O. Saat memutar
  kamera (klik kanan / Shift+seret) kursor menjadi `grabbing` lalu kembali setelah
  dilepas.
- **Semprot, usap & buram** (`spray`, `smudge`, `blur`): semprot menyebarkan titik
  cat lembut (makin rapat saat ukuran kuas makin besar), usap menarik warna yang
  sudah ada mengikuti seretan, dan buram melembutkan piksel di bawah kuas.
  Ketiganya mengikuti simetri, opasitas, ukuran kuas, dan masker lubang kamera,
  melukis di layer cat aktif (diblokir dengan pesan bila disembunyikan atau
  dikunci), serta mendukung undo/redo dan batal dengan Esc.
- **Alat bentuk** (`line`, `rect`, `ellipse`): bentuk tidak pernah diletakkan
  otomatis di tengah. Pengguna menarik (drag) dari titik awal di permukaan
  casing untuk meletakkan dan menentukan ukurannya, dengan pratinjau langsung
  dan label ukuran **mm** yang mengikuti kursor. Tahan **Shift** untuk mengunci
  persegi / lingkaran atau garis kelipatan 45°, tekan **Esc** untuk membatalkan.
  Klik tanpa tarik tidak menghasilkan bentuk dan tidak menambah riwayat.
- **Sidebar kiri**: pemilihan model HP, bahan casing, warna bodi, stiker, dan
  proyek.
- **Sidebar kanan**: panel **Layer**, panel **Warna**, lalu Area Cetak 2D +
  kontrol tampilan.
- **Panel Warna** (`src/components/ColorPanel.tsx`): pemilih warna HSV dengan
  kotak saturasi/kecerahan dan slider hue yang bisa diseret, input HEX & RGB,
  palet cepat, warna terbaru, dan **bank warna kustom** (tersimpan di
  `localStorage`) yang bisa diarahkan ke warna kuas atau warna bodi casing.
- **Tablet (768–1279px)**: panel kiri & kanan dibuka lewat tombol drawer di
  header. **Mobile (<768px)**: toolbar atas tetap tampil (bisa digeser
  horizontal) dan panel diakses lewat navigasi bawah (Casing, Warna, Layer,
  Stiker, Lihat).

## Bahasa

- Pemilih bahasa ada di **header** sebagai dropdown (bukan tombol segmented).
- Bahasa default: **English**. Pilihan pengguna disimpan di `localStorage`
  (`ccs.locale`) dan atribut `<html lang>` mengikuti bahasa aktif.
- Bahasa yang didukung (10): English, Bahasa Indonesia, 中文（简体）, 日本語,
  한국어, Español, Français, Deutsch, Português, Русский.
- Kamus English/Indonesia ada di `src/lib/i18n/dict-common.ts`,
  `dict-tools.ts`, `dict-panels.ts`, `dict-scene.ts`; kamus bahasa lain ada di
  `src/lib/i18n/locales/*.ts` dengan tipe `Record<TranslationKey, string>`
  sehingga kelengkapan semua kunci terjamin saat kompilasi. Daftar bahasa
  diatur di `src/lib/i18n/languages.ts`.

## Menjalankan

```bash
npm install
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000).

## Model 3D casing

Geometri casing dibuat prosedural (`src/lib/outline.ts`,
`src/lib/case-spec.ts`, `src/lib/case-geometry.ts`) dalam satuan milimeter lalu
diskala ke unit scene (`1 unit = 35 mm`). Bentuk casing mengikuti casing
pelindung nyata: dinding samping + lengkungan tepi, pelat punggung dengan
lubang kamera, bibir depan layar, bibir pelindung kamera, tonjolan tombol,
bukaan USB-C dan speaker di sisi bawah, serta panel cetak dengan rasio kanvas
5:12 yang tidak terdistorsi.

Modul kamera, kaca layar, dan bodi HP di dalam casing dipakai sebagai referensi
bentuk dan ukuran (bukan sekadar casing kosong). Ukuran HP mengacu pada
referensi publik berikut:

| Model di aplikasi    | Referensi                         | Dimensi (mm)          | Sumber                                                                                  |
| -------------------- | --------------------------------- | --------------------- | --------------------------------------------------------------------------------------- |
| iPhone 15 Pro        | Apple iPhone 15 Pro               | 70,6 × 146,61 × 8,25  | Apple Accessory Design Guidelines (dimensional drawing, dikutip via Xem Studio)         |
| iPhone 15 Pro Max    | Apple iPhone 15 Pro Max           | 76,73 × 159,86 × 8,25 | idem                                                                                    |
| iPhone 15            | Apple iPhone 15                   | 71,63 × 147,64 × 7,81 | idem                                                                                    |
| Galaxy S24 Ultra     | Samsung Galaxy S24 Ultra          | 79,0 × 162,3 × 8,6    | Samsung official specs; radius sudut ≈ 6 mm; tata letak kamera diukur dari render resmi |
| Pixel 8 Pro          | Google Pixel 8 Pro                | 76,5 × 162,6 × 8,8    | Google Store specs; visor & lensa diukur dari render resmi                              |
| Galaxy Z Fold5       | Samsung Galaxy Z Fold5 (terlipat) | 67,1 × 154,9 × 13,4   | Samsung official specs; tata letak kamera diperkirakan dari render resmi                |
| Xiaomi 14            | Xiaomi 14                         | 71,5 × 152,8 × 8,2    | Spesifikasi resmi Xiaomi; tata letak kamera diperkirakan dari render resmi              |
| Xiaomi 14 Ultra      | Xiaomi 14 Ultra                   | 75,3 × 161,4 × 9,2    | Spesifikasi resmi Xiaomi; tata letak kamera diperkirakan dari render resmi              |
| Redmi Note 13 Pro 5G | Redmi Note 13 Pro 5G              | 74,24 × 161,15 × 7,98 | Spesifikasi resmi Xiaomi; tata letak kamera diperkirakan dari render resmi              |
| Galaxy S24           | Samsung Galaxy S24                | 70,6 × 147,0 × 7,6    | Spesifikasi resmi Samsung; tata letak kamera diperkirakan dari render resmi             |
| Galaxy A55           | Samsung Galaxy A55                | 77,4 × 161,1 × 8,2    | Spesifikasi resmi Samsung; tata letak kamera diperkirakan dari render resmi             |

Catatan: posisi kamera yang tidak dipublikasikan dalam gambar dimensi resmi
(Pixel 8 Pro, Galaxy Z Fold5, Xiaomi 14, Xiaomi 14 Ultra, Redmi Note 13 Pro 5G, Galaxy S24, Galaxy A55, sebagian tata letak S24 Ultra) merupakan estimasi
terukur dari render resmi, bukan angka resmi produsen.

## Skrip

```bash
npm run dev    # server pengembangan
npm run build  # build produksi
npm run start  # jalankan hasil build
npm run lint   # eslint
npm run typecheck # cek tipe (membuat tipe rute Next.js lebih dulu)
```

## Kontribusi

Kontribusi sangat diterima! Lihat [`CONTRIBUTING.md`](CONTRIBUTING.md) untuk
persiapan, konvensi kode, aturan terjemahan, dan daftar periksa pull request.

## Lisensi

Proyek ini dilisensikan di bawah [Apache License 2.0](LICENSE). Lihat berkas
[`LICENSE`](LICENSE) untuk teks lengkapnya.

Hak cipta © 2026 ferdyanhandoko.

### Disclaimer

This project is an independent open-source tool and is not affiliated with, endorsed by, or sponsored by Apple Inc. or any other device manufacturers. Device names (e.g., iPhone 15) are used solely to indicate case compatibility.

# Dashboard Layanan Kanker

Prototipe dashboard layanan kanker untuk SATUSEHAT. Semua angka adalah **data simulasi** yang dibangkitkan di peramban, bukan data pasien.

## Cara membuka

- Buka `index.html` langsung di browser (klik dua kali). Tidak perlu server.
- Halaman perhitungan data dummy: klik **Info Perhitungan Data Dummy** di footer, atau buka `index.html?tab=perhitungan`.
- Diagram alur prototipe: buka `alur-prototipe.html`.

## Isi folder

| Path | Isi |
|---|---|
| `index.html` | Dashboard interaktif: filter, kartu KPI, grafik, peta, tab perhitungan |
| `alur-prototipe.html` | Diagram alur prototipe |
| `js/dc-lite.js` | Runtime kecil yang menjalankan template dashboard sebagai halaman web biasa |
| `assets/wilayah.js` | Daftar provinsi dan kabupaten/kota (38 provinsi, 514 kab/kota) |
| `assets/logo-satusehat.svg`, `assets/logogram.svg`, `assets/logo-kemenkes.png` | Logo SATUSEHAT, ornamen kartu KPI, logo Kemenkes di footer |
| `source/` | File asli dari kanvas Design (`*.dc.html`, `canvas.json`) sebagai referensi |

## Peta sebaran

Bentuk peta (`assets/peta-indonesia.js`) **belum disertakan**. Tanpa file ini, dashboard tetap berjalan, tapi kotak peta menampilkan pesan "Peta belum tersedia". Daftar dan angka per provinsi di samping peta tetap tampil.

Format yang dibutuhkan:

```js
window.KANKER_PETA = {
  pw: 792.546, ph: 316.664,           // ukuran viewBox peta Indonesia
  nb: "M...",                          // path negara tetangga (latar)
  prov: { "Aceh": { d: "M...", x: 12.3, y: 20.1 }, ... },          // x, y = titik label (%)
  reg:  { "Kota_Bandung": { d: "M...", b: [x, y, w, h], c: [...], a: [x, y] }, ... }
};
```

## Publikasi ke GitHub Pages

1. Buat repository baru di GitHub, lalu upload semua isi folder ini.
2. Di repository: **Settings › Pages › Build and deployment**, pilih branch `main` dan folder `/ (root)`.
3. Dashboard bisa dibuka di `https://<username>.github.io/<nama-repo>/`.

# NYELIP! Terobos Macet — 3D WebGL Remake

Game balap & nyelip 3D berbasis Three.js / WebGL dengan 4 rute kota Indonesia, 15 kendaraan, kokpit/kabin First Person WebGL, sistem lalu lintas IDM, jalan alternatif (jalan tikus), dan perlintasan KRL.

## Fitur Utama
- **4 Kota Indonesia**: Jakarta (TB Simatupang), Bandung (Kopo), Surabaya (Tunjungan), Medan (Binjai).
- **15 Kendaraan**: 10 sepeda motor + Dozer, Excavator (ayun bucket pakai Spasi/Klakson), dan 3 Mobil Box (klakson minta jalan).
- **Kamera Ganda**: Dari belakang (Chase Cam) dan First Person WebGL (stang motor dengan spion aktif + kabin 3D alat berat/mobil box dengan setir & indikator hidup).
- **Lalu Lintas & Mekanik Jalan**: IDM 3 lajur + ramp keluar tol/simpang kanan, lampu lalu lintas merah-kuning-hijau + ETLE, jalan tikus, perlintasan KRL, barang langka, dan audio lokal per kota.

## Menjalankan dari Bundle ZIP Siap Distribusi
Unduh `nyelip-simatupang-dist.zip` dari halaman **Releases**, ekstrak, lalu jalankan lewat web server statis apa pun (atau unggah isi foldernya langsung ke hosting / GitHub Pages):

```powershell
# Contoh lokal menggunakan Node.js:
npx serve .

# Atau menggunakan Python:
python -m http.server 8080
```
Lalu buka URL yang tampil (mis. `http://localhost:3000` atau `http://localhost:8080`).

## Pengembangan & Build dari Source
```powershell
npm install
npm run dev
```

Build produksi portabel (`dist/`):
```powershell
npm run build
```

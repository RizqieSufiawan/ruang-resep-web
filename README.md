# Ruang Resep Web

Frontend **Ruang Resep**, website untuk mencari dan berbagi resep masakan rumahan. Dibuat dengan React + Vite + TypeScript dan mengambil data dari backend [ruang-resep-api](https://github.com/RizqieSufiawan/ruang-resep-api) (NestJS + PostgreSQL + Prisma).

Repo ini dipakai untuk **Tugas Bab 12: Testing + Optimisasi Performa**.

## Cara Menjalankan

1. Jalankan backend `ruang-resep-api` (`npm run start:dev`, port 3000).
2. Di folder ini:
   ```bash
   npm install
   npm run dev       # mode pengembangan, http://localhost:5173
   npm test          # unit test (Vitest)
   npm run build     # build production
   npm run preview   # jalankan hasil build, http://localhost:4173
   ```
3. Alamat backend bisa diubah lewat `.env` (lihat `.env.example`): `VITE_API_URL=http://localhost:3000`.

## 1. Fungsi yang Diuji dan Kontraknya

Semua ada di `src/lib/recipeUtils.ts`, test-nya di `src/lib/recipeUtils.test.ts`.

| Fungsi | Seharusnya terjadi | Tidak seharusnya terjadi |
| --- | --- | --- |
| `validateRecipeForm(input)` | Mengembalikan `{}` kalau form valid, atau pesan error per field yang salah (nama < 3 karakter, durasi/porsi bukan bilangan bulat dalam batas, bahan/langkah kosong, URL gambar tanpa `http(s)://`, dst). | Mengubah objek input, atau meloloskan data yang tidak valid ke backend. |
| `filterRecipes(recipes, { search, category })` | Mengembalikan array baru berisi resep yang namanya atau salah satu bahannya mengandung kata kunci (tidak peka huruf besar/kecil), dan sesuai kategori (`Semua` = semua kategori). | Mengubah array asli, atau melempar error saat tidak ada yang cocok (harus array kosong). |
| `formatDuration(minutes)` | `45` → `45 menit`, `60` → `1 jam`, `90` → `1 jam 30 menit`, desimal dibulatkan. | Melempar error untuk input aneh; `0`, negatif, `NaN`, `Infinity` harus menghasilkan `-`. |

Fungsi tambahan yang dibuat untuk optimisasi gambar (poin 5), ikut diuji:

| Fungsi | Seharusnya terjadi | Tidak seharusnya terjadi |
| --- | --- | --- |
| `thumbnailUrl(url, size)` | Gambar TheMealDB/TheCocktailDB diberi akhiran ukuran (`/small`, `/medium`, `/large`); akhiran lama diganti. | Menumpuk akhiran, mengubah URL dari situs lain, atau error untuk input kosong (harus `null`). |

## 2–3. Unit Test

Ditulis dengan Vitest dan pola Arrange-Act-Assert. Ada 23 test: 5 untuk `validateRecipeForm`, 4 untuk `filterRecipes`, 7 untuk `formatDuration` (termasuk 4 input tidak valid), dan 7 untuk `thumbnailUrl`. Setiap fungsi punya happy path dan kasus tepi/tidak valid.

![Hasil unit test](docs/screenshots/01-unit-test.png)

## 4–6. Audit Performa (Lighthouse)

Audit dijalankan pada build production (`npm run build && npm run preview`) di halaman utama, di jendela Incognito, mode Navigation, perangkat Mobile, dengan data 61 resep yang sama sebelum dan sesudah.

| | Sebelum | Sesudah |
| --- | --- | --- |
| | Sebelum | Sesudah |
| --- | --- | --- |
| Skor Performance | 79 | **90** |
| First Contentful Paint | 1,2 s | 0,8 s |
| Largest Contentful Paint | 3,8 s | 3,5 s |
| Total Blocking Time | 30 ms | 10 ms |
| Cumulative Layout Shift | 0 | 0,081 |
| Speed Index | 23,9 s | 0,8 s |

Rekomendasi teratas sebelum optimisasi:

1. **Improve image delivery**: estimasi hemat 1.464 KiB. Gambar yang diunduh jauh lebih besar dari ukuran kartu yang menampilkannya.
2. **Avoid enormous network payloads**: total unduhan 7.364 KiB, karena 61 gambar dimuat sekaligus saat halaman dibuka.
3. **Render-blocking requests**: estimasi hemat 150 ms (file CSS dimuat sebelum halaman bisa digambar).

Hasil audit sebelum optimisasi:

![Skor sebelum](docs/screenshots/02-lighthouse-before-score.png)
![Metrik sebelum](docs/screenshots/02-lighthouse-before-metrics.png)
![Insights sebelum](docs/screenshots/02-lighthouse-before-insights.png)

Optimisasi yang diterapkan:

1. **Optimisasi gambar** (`RecipeCard.tsx`, `thumbnailUrl`): kartu memakai versi gambar `/medium` (350 px) atau `/large` (500 px) lewat `srcset`, bukan gambar ukuran penuh. Gambar di luar baris pertama memakai `loading="lazy"`, sedangkan 3 gambar pertama dimuat segera dengan `fetchpriority="high"`. Atribut `width`/`height` menjaga layout tidak bergeser.
2. **Pagination "Muat lagi"** (`App.tsx`): awalnya hanya 12 resep yang dirender, bukan 61. Tombol *Muat lagi* menambah 12 resep berikutnya.
3. **Debouncing pencarian** (`useDebounce.ts`): filter baru dijalankan 300 ms setelah pengguna berhenti mengetik, dan hasilnya disimpan dengan `useMemo`.

Hasil audit sesudah optimisasi:

![Skor sesudah](docs/screenshots/03-lighthouse-after-score.png)
![Metrik sesudah](docs/screenshots/03-lighthouse-after-metrics.png)
![Insights sesudah](docs/screenshots/03-lighthouse-after-insights.png)

### Kenapa berdampak

- **Speed Index turun dari 23,9 s ke 0,8 s.** Sebelumnya browser harus mengunduh dan menggambar 61 gambar ukuran penuh sekaligus, jadi halaman lama sekali baru terlihat lengkap. Sekarang hanya 12 kartu yang dirender, dan gambar di luar layar baru diunduh saat di-scroll (`loading="lazy"`).
- **Total unduhan turun drastis.** Peringatan *Avoid enormous network payloads* (7.364 KiB) hilang, dan estimasi penghematan *Improve image delivery* turun dari 1.464 KiB ke 200 KiB, karena gambar yang diunduh sudah versi kecil (350–500 px) yang sesuai ukuran kartu.
- **FCP dan TBT sedikit membaik** (1,2 s → 0,8 s dan 30 ms → 10 ms) karena React merender jauh lebih sedikit elemen di awal.
- **LCP hanya turun sedikit (3,8 s → 3,5 s).** Gambar terbesar (kartu pertama) baru diketahui browser setelah JavaScript selesai mengambil data dari API (*LCP request discovery*), jadi masih ada jeda. `fetchpriority="high"` membantu, tapi tidak menghilangkan jeda itu.
- **CLS naik sedikit (0 → 0,081)** tapi masih di kategori baik (di bawah 0,1).
- **Debounce** tidak terlihat di skor Lighthouse karena audit hanya mengukur saat halaman dimuat, tanpa interaksi. Dampaknya terasa saat mengetik di kolom pencarian: filter tidak lagi dijalankan di setiap huruf.

## Screenshot

Semua ada di folder [`docs/screenshots`](docs/screenshots).

| Tahap | Berkas |
| --- | --- |
| Hasil unit test | `01-unit-test.png` |
| Lighthouse sebelum optimisasi | `02-lighthouse-before-score.png`, `02-lighthouse-before-metrics.png`, `02-lighthouse-before-insights.png` |
| Lighthouse sesudah optimisasi | `03-lighthouse-after-score.png`, `03-lighthouse-after-metrics.png`, `03-lighthouse-after-insights.png` |
| Tampilan desktop | `04-desktop.png` |
| Tampilan mobile | `05-mobile.png` |

### Tampilan desktop

![Desktop](docs/screenshots/04-desktop.png)

### Tampilan mobile

<img src="docs/screenshots/05-mobile.png" alt="Mobile" width="360">

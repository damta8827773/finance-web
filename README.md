# Crepes Finance - Aplikasi Pencatatan Keuangan

Aplikasi web pencatatan keuangan harian untuk usaha kuliner (crepes), lengkap
dengan login eksklusif berbasis Google, pengunggahan foto nota ke cloud, serta
ringkasan dan grafik pendapatan/pengeluaran bulanan.

Repositori ini berisi **dua bagian**:

| Bagian       | Teknologi                          | Lokasi             |
| ------------ | ---------------------------------- | ------------------ |
| **Backend**  | Node.js, Express 5, Prisma, SQLite | root (`/src`)      |
| **Frontend** | Next.js, React, TypeScript         | `/frontend-crepes` |

---

## ✨ Fitur Utama

- **Login eksklusif Google** - hanya email yang terdaftar yang dapat mengakses.
- **Dua tingkat akses (role-based)**:
  - **Owner** - akses penuh: mencatat, mengunggah, dan melihat data.
  - **Karyawan** - akses baca saja: melihat ringkasan, riwayat, dan grafik.
- **Pencatatan transaksi harian** - pendapatan & pengeluaran dengan kategori
  (Bahan Baku, Operasional, Tak Terduga) dan keterangan manual.
- **Unggah foto nota** - gambar nota disimpan otomatis ke **Cloudinary**.
- **Ringkasan & grafik bulanan** - rekap pemasukan/pengeluaran per bulan.

---

## 🏗️ Arsitektur

```
finance web/
├── server.js              # Entry point backend; menyajikan frontend dari /public
├── prisma/
│   └── schema.prisma      # Skema database (model TransaksiHarian)
├── src/
│   ├── app.js             # Konfigurasi Express, CORS, routing
│   ├── config/            # Konfigurasi Google OAuth & Cloudinary
│   ├── controllers/       # Logika auth, finance, dan OCR
│   ├── middlewares/       # Autentikasi & penanganan error
│   ├── routes/v1/         # Definisi endpoint API
│   └── lib/               # Verifikasi token & koneksi Prisma
├── public/                # Hasil build frontend yang disajikan backend
└── frontend-crepes/       # Source code frontend (Next.js)
```

---

## 🔌 Endpoint API

Semua endpoint diawali dengan prefix `/api/v1`.

### Auth

| Method | Endpoint            | Akses        | Deskripsi                  |
| ------ | ------------------- | ------------ | -------------------------- |
| `POST` | `/auth/login`       | Publik       | Login dengan token Google  |
| `POST` | `/auth/logout`      | Publik       | Logout & hapus sesi        |
| `GET`  | `/auth/cek-status`  | Owner/Pegawai| Cek status sesi aktif      |

### Finance

| Method | Endpoint            | Akses        | Deskripsi                       |
| ------ | ------------------- | ------------ | ------------------------------- |
| `GET`  | `/finance/grafik`   | Owner/Pegawai| Data grafik bulanan             |
| `GET`  | `/finance/summary`  | Owner/Pegawai| Ringkasan keuangan              |
| `GET`  | `/finance/riwayat`  | Owner/Pegawai| Riwayat transaksi               |
| `POST` | `/finance/catat`    | Owner        | Catat transaksi + unggah nota   |
| `POST` | `/finance/manual`   | Owner        | Catat transaksi manual          |

---

## 🚀 Memulai (Local Development)

### Prasyarat

- Node.js **>= 18**
- Akun **Google Cloud** (untuk OAuth Client ID)
- Akun **Cloudinary** (untuk penyimpanan foto nota)

### 1. Backend

```bash
# Install dependency
npm install

# Salin konfigurasi environment
cp .env.example .env
#   lalu isi .env dengan nilai milik Anda

# Siapkan database
npx prisma generate
npx prisma migrate dev

# Jalankan server
npm start
```

Backend berjalan di `http://localhost:5000`.

### 2. Frontend

```bash
cd frontend-crepes
npm install
npm run dev
```

Frontend berjalan di `http://localhost:3000`.

---

## ⚙️ Konfigurasi Environment

Seluruh konfigurasi sensitif dibaca dari file `.env` (lihat
[`.env.example`](.env.example) untuk daftar lengkap):

| Variabel                | Keterangan                                       |
| ----------------------- | ------------------------------------------------ |
| `PORT`                  | Port server backend                              |
| `DATABASE_URL`          | Lokasi database SQLite                           |
| `FRONTEND_URL`          | Origin frontend yang diizinkan (CORS)            |
| `GOOGLE_CLIENT_ID`      | Client ID Google OAuth                           |
| `ALLOWED_EMAIL`         | Email pemilik (akses penuh)                      |
| `EMPLOYEE_EMAIL`        | Email karyawan (akses baca)                      |
| `CLOUDINARY_CLOUD_NAME` | Nama cloud Cloudinary                            |
| `CLOUDINARY_API_KEY`    | API key Cloudinary                               |
| `CLOUDINARY_API_SECRET` | API secret Cloudinary                            |

> ⚠️ **Keamanan:** File `.env` dan database `prisma/*.db` **tidak** disertakan
> dalam repositori ini karena berisi data dan kredensial pribadi. Selalu
> gunakan nilai Anda sendiri dan jangan pernah meng-commit kredensial asli.

---

## 🛠️ Tech Stack

- **Backend:** Node.js, Express 5, Prisma ORM, SQLite, JWT, Multer
- **Frontend:** Next.js, React, TypeScript
- **Layanan:** Google OAuth, Cloudinary

---

## 📄 Lisensi

ISC.

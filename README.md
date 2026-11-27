# Toko Alat Upacara

[![CI](https://github.com/kidnaa/DevOps-KrisnaAjiManggala-42430013/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/kidnaa/DevOps-KrisnaAjiManggala-42430013/actions/workflows/ci.yml)
[![Coverage](https://codecov.io/gh/kidnaa/DevOps-KrisnaAjiManggala-42430013/branch/main/graph/badge.svg)](https://codecov.io/gh/kidnaa/DevOps-KrisnaAjiManggala-42430013)

Aplikasi toko dengan frontend React/Vite, API Express, dan PostgreSQL.

## CI dan coverage

GitHub Actions menjalankan lint frontend, test coverage, dan production build untuk frontend serta API pada setiap push atau pull request ke `main`. Tes helper API frontend dan modul autentikasi/sesi API masing-masing harus memenuhi minimal 70% untuk lines, statements, functions, dan branches. Kegagalan lint, test, ambang coverage, atau build akan menggagalkan workflow.

Jalankan pemeriksaan frontend dari folder `client`:

```powershell
npm ci
npm run lint
npm run test:coverage
npm run build
```

Jalankan pemeriksaan API dari folder `server`:

```powershell
npm ci
npm run test:coverage
npm run build
```

## Menjalankan dengan Docker Compose

Persyaratan: Docker Desktop dengan Docker Compose v2.

Salin `.env.example` ke `.env`, lalu isi password database yang URL-safe serta `OWNER_PASSWORD` dan `STAFF_PASSWORD` minimal 12 karakter:

```powershell
Copy-Item .env.example .env
```

Bangun dan jalankan seluruh layanan:

```powershell
docker compose config
docker compose build
docker compose up -d
docker compose ps
```

Compose menjalankan PostgreSQL, menunggu database sehat, membuat skema dan akun awal, lalu menyalakan API dan frontend. Login memakai session ID acak non-JWT yang berlaku selama 8 jam dan disimpan di memori API; sesi berakhir saat API dimulai ulang. Aplikasi tersedia di `http://localhost:8080`; Nginx meneruskan permintaan `/api` ke API. Endpoint health API: `http://localhost:8080/api/health`.

Periksa runtime dan log:

```powershell
curl.exe http://localhost:8080/api/health
docker compose logs -f
```

Hentikan layanan dengan `docker compose down`. Untuk menghapus juga data PostgreSQL, gunakan `docker compose down -v` (data akan hilang).

## Membandingkan image Alpine dan Debian

Dockerfile menerima build args untuk memilih base image; nilai default-nya tetap Alpine. Build kedua varian dengan tag berbeda:

```powershell
docker build --target runtime --build-arg NODE_IMAGE=node:22-alpine -t toko-backend:alpine .\server
docker build --target runtime --build-arg NODE_IMAGE=node:22-bookworm-slim -t toko-backend:debian .\server
docker build --build-arg NODE_IMAGE=node:22-alpine --build-arg NGINX_IMAGE=nginx:1.27-alpine --build-arg VITE_API_URL=/api -t toko-frontend:alpine .\client
docker build --build-arg NODE_IMAGE=node:22-bookworm-slim --build-arg NGINX_IMAGE=nginx:1.27 --build-arg VITE_API_URL=/api -t toko-frontend:debian .\client
```

Bandingkan ukuran image dan layer:

```powershell
docker image ls toko-backend
docker image ls toko-frontend
docker history --no-trunc toko-backend:alpine
docker history --no-trunc toko-backend:debian
docker history --no-trunc toko-frontend:alpine
docker history --no-trunc toko-frontend:debian
```

## Menjalankan secara lokal

Persyaratan: Node.js dan PostgreSQL 15 atau lebih baru. Siapkan database `toko_upacara`, lalu salin `server/.env.example` ke `server/.env` dan isi `DATABASE_URL` serta password akun awal.

Dari folder `server`:

```powershell
Copy-Item .env.example .env
npm install
npm run db:init
npm run seed
npm run dev
```

API berjalan di `http://localhost:3000`. Dari folder `client`, jalankan:

```powershell
npm install
npm run dev
```

Frontend lokal menggunakan API di `http://localhost:3000/api` secara default. Untuk pemeriksaan frontend, jalankan `npm run lint` atau `npm run build` dari folder `client`.

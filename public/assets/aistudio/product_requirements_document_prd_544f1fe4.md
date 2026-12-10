# Product Requirements Document (PRD)
**Nama Produk:** Simulasi Cloud Bucket Storage Institusi Pendidikan  
**Versi:** 1.0  
**Target Konteks:** Proyek UAS Cloud Computing — Program Studi Sistem Informasi S-1, Fakultas Ilmu Komputer, Universitas Pamulang  

---

## 1. Latar Belakang & Tujuan Produk
### 1.1 Masalah
Institusi pendidikan memiliki beragam dokumen akademik dan operasional—seperti data mahasiswa, nilai, dokumen dosen, RPS, materi perkuliahan, dan arsip administrasi—yang selama ini disimpan secara terpisah di komputer lokal masing-masing bagian. Kondisi ini menyulitkan sentralisasi data, pencarian dokumen lintas unit, serta pengorganisasian arsip.

### 1.2 Solusi & Tujuan
Membangun aplikasi web **Bucket Storage** berbasis cloud dengan akses publik yang mensimulasikan layanan *Object Storage* (serupa Amazon S3 / Google Cloud Storage). Aplikasi bertujuan agar administrator dapat mengelola wadah penyimpanan (*bucket*), menyusun struktur folder hierarkis, mengunggah serta mempratinjau berbagai format dokumen, dan menemukan file secara cepat.

---

## 2. Target Pengguna (User Persona)
* **Administrator Akademik / Staf Tata Usaha:** Mengelola struktur bucket dan mengarsipkan dokumen administrasi serta transkrip mahasiswa.
* **Dosen / Tenaga Pengajar:** Mengunggah Rencana Pembelajaran Semester (RPS) dan materi perkuliahan ke dalam bucket terkait.
* **Evaluator / Dosen Pengampu:** Menguji alur pembuatan bucket, struktur folder, unggah minimal 3 file per bucket, fungsionalitas pencarian, serta aksesibilitas deployment publik.

---

## 3. Ruang Lingkup Fungsional (Functional Requirements)

### 3.1 Manajemen Bucket (Bobot 15%)
* **Inisialisasi Default:** Sistem menyediakan 5 bucket utama sesuai standar kebutuhan institusi:
  1. `bucket-akademik` — Penyimpanan data mahasiswa
  2. `bucket-dosen` — Penyimpanan data dosen
  3. `bucket-materi` — Penyimpanan materi perkuliahan
  4. `bucket-administrasi` — Dokumen administrasi
  5. `bucket-arsip` — Penyimpanan arsip akademik
* **Buat Bucket:** Pengguna dapat menambahkan bucket baru dengan validasi penamaan standar (*lowercase*, angka, dan tanda hubung `-`).
* **Hapus Bucket:** Pengguna dapat menghapus bucket yang tidak diperlukan beserta seluruh isi di dalamnya melalui dialog konfirmasi.
* **Indikator Kapasitas:** Sidebar menampilkan jumlah item pada setiap bucket serta ringkasan akumulasi ukuran total penyimpanan terpakai di seluruh bucket.

### 3.2 Manajemen Struktur Folder (Bobot 20%)
* **Pembuatan Folder Hierarkis:** Pengguna dapat membuat folder baru di dalam bucket aktif maupun sub-folder bertingkat.
* **Rekomendasi Struktur Cepat:** Menyediakan pintasan penamaan folder sesuai skenario akademik:
  * Pada `bucket-akademik`: `Data_Mahasiswa`, `Data_Nilai`, `Kartu_Rencana_Studi`, `Transkrip_Nilai`
  * Pada `bucket-dosen`: `Data_Dosen`, `RPS`, `Materi_Pengajaran`
* **Navigasi Breadcrumb:** Memudahkan perpindahan antar direktori dari root bucket ke dalam sub-folder dan sebaliknya.

### 3.3 Unggah & Pengelolaan File (Bobot 15%)
* **Metode Unggah Ganda:** Mendukung pemilihan file melalui tombol **Unggah file** maupun mekanisme **Drag & Drop** langsung ke area unggah bucket/folder aktif.
* **Dukungan Format File:** Mendukung unggahan berbagai dokumen akademik dan media, khususnya `.pdf`, `.docx`, `.xlsx`, dan `.jpg`/`.png` (minimal 3 file per bucket untuk pengujian).
* **Aksi Objek File:**
  * **Preview (Lihat):** Menampilkan pratinjau langsung di dalam aplikasi untuk dokumen PDF, gambar (JPG/PNG), dan teks, serta kartu informasi untuk file Office (DOCX/XLSX).
  * **Unduh (Download):** Mengunduh kembali file asli dari penyimpanan ke perangkat lokal pengguna.
  * **Hapus File:** Menghapus objek file tertentu dan memperbarui kalkulasi kapasitas secara otomatis.

### 3.4 Fitur Pencarian Real-Time (Bobot 20%)
* **Pencarian Berdasarkan Kata Kunci:** Input pencarian (`Cari nama...`) menyaring daftar folder dan file secara langsung (*real-time*) saat pengguna mengetik.
* **Cakupan Pencarian Lintas Folder:** Pencarian di dalam bucket aktif mampu menemukan file yang berada di dalam sub-folder dan menampilkan informasi jalur lokasi (*path*) foldernya.

---

## 4. Kebutuhan Non-Fungsional & Arsitektur Teknis
* **Antarmuka Pengguna (UI/UX):** Desain dua panel (*Sidebar* navigasi bucket di sisi kiri, *Workspace* konten di sisi kanan) dengan skema warna hijau zamrud (`#13735b`) dan tata letak responsif untuk desktop maupun perangkat seluler.
* **Persistensi Data (Client-Side Storage):** Menggunakan kombinasi `localStorage` untuk metadata bucket/folder/file dan `IndexedDB` untuk menyimpan data biner (*blob*) file unggahan sehingga file tetap tersedia meskipun halaman dimuat ulang (*refresh*).
* **Deployment & Akses Publik (Bobot 30%):** Aplikasi dikemas sebagai aplikasi web statis/SPA yang ringan (`index.html`) sehingga siap dideploy ke layanan cloud publik seperti Vercel, Cloudflare Pages, Amazon S3 Static Hosting, Azure Web Apps, atau Google Compute Engine.

---

## 5. Kriteria Penerimaan & Pengujian (Acceptance Criteria)

| No | Fitur | Skenario Pengujian | Hasil yang Diharapkan |
| :--- | :--- | :--- | :--- |
| 1 | **Bucket Storage** | Membuka aplikasi dan membuat/menghapus bucket | 5 bucket wajib tersedia; bucket baru dapat dibuat dan bucket lama dapat dihapus dengan indikator ukuran terbarui. |
| 2 | **Struktur Folder** | Membuat folder `Data_Mahasiswa`, `RPS`, dll. di dalam bucket | Folder muncul di daftar direktori dan dapat dibuka menggunakan navigasi *breadcrumb*. |
| 3 | **Unggah File** | Mengunggah ≥ 3 file (PDF, DOCX, XLSX, JPG) via tombol dan *drag & drop* | File tersimpan di folder tujuan, ukuran file terbaca akurat, serta dapat dipratinjau dan diunduh. |
| 4 | **Pencarian** | Mengetikkan sebagian nama file pada kolom `Cari nama...` | Sistem menampilkan daftar file/folder yang cocok beserta lokasi foldernya. |
| 5 | **Deployment** | Mengakses URL publik hasil deployment cloud | Seluruh fitur berjalan normal melalui browser tanpa error pada server cloud publik. |
# 📘 PRODUCT REQUIREMENTS DOCUMENT (PRD)
## PROJECT: WARIS (WEB API QRIS)

| Atribut Dokumen | Keterangan |
| :--- | :--- |
| **Nama Produk** | **WARIS** (Web API QRIS Dynamic Gateway) |
| **Versi Dokumen** | 1.0.0 |
| **Status** | Approved / Ready for Development |
| **Target Rilis** | Q4 2026 / Phase 1 MVP |
| **Target Platform** | Web Application (Laravel 12/13, Tailwind CSS) & RESTful API Gateway |

---

## 1. Executive Summary & Visi Produk

### 1.1 Latar Belakang & Problem Statement
* **Kelemahan QRIS Statis**: Banyak merchant UMKM, pemilik toko online, komunitas, dan developer aplikasi memiliki QRIS Statis dari berbagai bank/e-wallet (BCA, Mandiri, BRI, DANA, GoPay, ShopeePay, Nobu). Namun, QRIS statis mewajibkan pelanggan mengetikkan nominal secara manual, yang sering memicu:
  1. *Human Error*: Pembeli salah memasukkan nominal transfer.
  2. *Bukti Palsu*: Rawan struk palsu karena nominal tidak terkunci secara otomatis.
  3. *Verifikasi Sulit*: Sulit dilakukan otomasi sistem tanpa integrasi nominal yang presisi.
* **Tantangan QRIS Dinamis Konvensional**: Layanan QRIS dinamis resmi dari Payment Gateway resmi / Bank umumnya mewajibkan proses pendaftaran legalitas badan usaha (PT/CV), verifikasi KYC rumit berhari-hari, dan potongan MDR persentase (0.7% s/d 1%) yang membebani margin keuntungan transaksi bernilai besar.

### 1.2 Solusi WARIS
WARIS hadir sebagai jembatan **API Gateway SaaS** yang memungkinkan merchant:
1. Mengubah string **QRIS Statis** mereka menjadi **QRIS Dinamis** secara otomatis dan cepat (< 100 ms) sesuai standar internasional **EMVCo MPM (Merchant Presented Mode)**.
2. Memanfaatkan sistem **Multi-QRIS Routing**: Merchant dapat mendaftarkan beberapa QRIS statis dengan kode unik masing-masing (misal `QRS-BCA-01`, `QRS-MDR-02`), dan API dapat memanggil QRIS tertentu atau melakukan rotasi acak (*random auto-rotation*) untuk membagi beban transfer atau menghindari limit harian.
3. Model pembayaran berbasis **Prepaid Balance (Topup Saldo)** dengan **Biaya Generate Flat (Pay-per-Generate Fee)** yang fleksibel dan dapat diatur oleh Admin (secara global maupun custom per merchant).
4. Menyediakan **Web Company Profile (Compro)** profesional untuk branding dan konversi pengguna baru, lengkap dengan **Interactive API Documentation** dan **Merchant Dashboard**.

---

## 2. Target Pengguna & Personas

```mermaid
graph LR
    subgraph Aktor Sistem WARIS
        A[Admin Platform]
        M[Merchant / Customer]
        B[End-Buyer / Pembeli]
        HP[HP Pendamping Android Kasir]
    end

    A -->|Kelola Sistem, Fee, & Topup| P_ADM[Admin Panel]
    M -->|Kelola Tagihan, QRIS, Saldo, & HP| P_DASH[Merchant Portal]
    M -->|Integrasi API ke Toko Online| P_API[REST API Gateway]
    B -->|Scan & Bayar via QR Dinamis / Link Bayar| P_PAY[Mobile Banking / E-Wallet]
    HP -->|Baca Notifikasi Masuk & Lapor ke WARIS| P_API
```

### 2.1 Persona 1: Merchant / Developer (Customer)
* **Profil**: Pemilik toko online, developer bot Discord/Telegram, admin billing RT/RW Net, web e-commerce, atau UMKM.
* **Kebutuhan**: Ingin QRIS di websitenya otomatis memunculkan nominal tagihan pas tanpa biaya persentase MDR yang mahal, bisa memakai rekening bank mereka sendiri, dan API mudah diintegrasikan.
* **Perilaku**: Mendaftar, mengisi saldo deposit (topup), mendaftarkan QRIS statis, memasang **HP Pendamping** untuk membaca notifikasi mutasi masuk, mengambil API Key/Secret, membuat tagihan & link bayar, atau mengintegrasikan API ke websitenya.

### 2.2 Persona 2: Admin Platform (Owner/Operator)
* **Profil**: Pemilik atau staf operasional platform WARIS.
* **Kebutuhan**: Memantau volume transaksi, mengontrol tarif biaya per generate, memverifikasi topup saldo manual / otomatis QRIS, mengelola akun merchant, dan memastikan sistem berjalan stabil dan aman.

### 2.3 Persona 3: End-Buyer (Pelanggan Merchant)
* **Profil**: Konsumen akhir yang berbelanja di toko merchant atau membuka link pembayaran (`/pay/{ref}`).
* **Kebutuhan**: Melakukan checkout belanja, melihat QRIS dengan nominal yang sudah terkunci otomatis (tidak perlu ketik nominal), scan dan bayar lewat BCA Mobile, Livin, GoPay, OVO, DANA, ShopeePay, dll.

### 2.4 Persona 4: HP Pendamping (Android Companion Device)
* **Definisi**: **HP Android yang membaca notifikasi dana masuk dari aplikasi bank/e-wallet dan melapor ke WARIS**.
* **Kebutuhan**: Berjalan di latar belakang (background service), membaca notifikasi bank/e-wallet (BCA, Mandiri, BRI, BNI, GoPay, DANA, OVO, ShopeePay), mengirimkan data mutasi masuk ke server WARIS secara instan via webhook pairing code / QR scan, dan melaporkan status jaringan ("Pasti Ada Jaringannya").

---

## 3. Arsitektur Menu & Navigasi Terstandar (Brand Titles)

Sistem navigasi pada **Merchant Portal** dan **Admin Panel** distandarisasi ke dalam 4 Brand Title terstruktur:

```mermaid
graph TD
    ROOT[Portal WARIS]
    
    subgraph Brand Title 1: PEMBAYARAN
        M1_1[1. Buat Tagihan - /dashboard/invoices]
        M1_2[2. Link Bayar - /dashboard/payment-links]
        M1_3[3. Transaksi - /dashboard/transactions]
        M1_4[4. Analitik - /dashboard/analytics]
    end
    
    subgraph Brand Title 2: QRIS & HP
        M2_1[1. QRIS SAYA - /dashboard/qris]
        M2_2[2. Hp Pendamping - /dashboard/listeners]
        M2_3[3. Mutasi Masuk - /dashboard/mutations]
    end
    
    subgraph Brand Title 3: SALDO & BIAYA
        M3_1[1. Saldo Aktif - /dashboard/billing]
        M3_2[2. Biaya & Cara Kerja - /dashboard/pricing]
    end
    
    subgraph Brand Title 4: DEVELOPER
        M4_1[1. Integrasi - /dashboard/developer]
        M4_2[2. Dokumentasi API - /docs]
    end

    ROOT --> M1_1
    ROOT --> M2_1
    ROOT --> M3_1
    ROOT --> M4_1
```

### 3.1 Rincian Modul Brand Titles:

#### A. Brand Title: "PEMBAYARAN"
1. **Buat Tagihan (`/dashboard/invoices`)**: Generator QRIS dinamis kasir langsung dari dashboard. Kasir memasukkan nominal, catatan, dan sistem langsung mengunci nominal Tag 54 dengan preview QRIS realtime dan countdown timer.
2. **Link Bayar (`/dashboard/payment-links`)**: Pembuatan link pembayaran publik shareable (`/pay/{reference}`) yang dapat dikirimkan ke pelanggan via WhatsApp/Chat. Halaman publik checkout dilengkapi auto-polling status bayar real-time.
3. **Transaksi (`/dashboard/transactions`)**: Audit log seluruh invoice dan generate QRIS dinamis lengkap dengan filter status (`Semua`, `PAID`, `PENDING`, `EXPIRED`, `CANCELLED`), search ref ID, dan metrik volume omset.
4. **Analitik (`/dashboard/analytics`)**: Dashboard visual performa bisnis mencakup total omset, omset bulan ini, omset hari ini, conversion rate, tren 7 hari terakhir, dan distribusi bank pembayar.

#### B. Brand Title: "QRIS & HP"
1. **QRIS SAYA (`/dashboard/qris`)**: Manajemen master QRIS statis merchant (Multi-QRIS: BCA, Mandiri, BRI, DANA, GoPay) dengan parsing otomatis Tag 59 (Merchant Name), NMID, dan Kota.
2. **Hp Pendamping (`/dashboard/listeners`)**: 
   * **Pusat Unduhan & Pairing Aplikasi HP Android Kasir**.
   * Merchant dapat mengunduh APK Android langsung (`/download/companion.apk`), membuka Web App / PWA (`/companion`), atau melakukan **Pairing Instan via Scan QR Code / 6-digit Mobile Code**.
   * Menampilkan telemetri real-time: Status Online/Offline, Sinyal WiFi/4G (dBm), Persentase Baterai, dan Latensi Ping ("Pasti Ada Jaringannya").
3. **Mutasi Masuk (`/dashboard/mutations`)**: Feed real-time notifikasi mutasi dana yang berhasil ditangkap oleh HP Pendamping dari bank/e-wallet, lengkap dengan nama pengirim, nominal, dan status rekonsiliasi (*Matched to Invoice* vs *Unmatched*).

#### C. Brand Title: "SALDO & BIAYA"
1. **Saldo Aktif (`/dashboard/billing`)**: Pemantauan sisa saldo deposit kuota generate flat-fee, riwayat pemotongan per transaksi, tiket topup aktif QRIS dengan nominal terkunci (Tag 54) & tombol batalkan transaksi jika ada perubahan nominal.
2. **Biaya & Cara Kerja (`/dashboard/pricing`)**: Penjelasan transparansi model bisnis pay-per-generate (Rp 100 flat), kalkulator interaktif simulasi laba (Penghematan WARIS vs MDR Bank 0.7%), dan panduan 4 langkah kerja sistem.

#### D. Brand Title: "DEVELOPER"
1. **Integrasi (`/dashboard/developer`)**: Pengaturan API Key (`wrs_live_...`), API Secret, Webhook Endpoint URL toko merchant, dan simulator webhook test ping.
2. **Dokumentasi API (`/docs`)**: Dokumentasi interaktif REST API untuk generate QRIS, cek saldo, daftar QRIS, dan panduan kode cURL, PHP, JS, Python.

---

## 4. Fitur Utama & Kebutuhan Fungsional (Functional Requirements)

### Modul 1: Web Company Profile (Compro) & Publikasi
* **FR-COM-01 (Landing Page Hero)**: Menjelaskan proposisi nilai WARIS: "Ubah QRIS Statis Anda Menjadi QRIS Dinamis Seketika". Call-to-Action (CTA) jelas untuk *Daftar Sekarang* dan *Dokumentasi API*.
* **FR-COM-02 (Live QRIS Converter Simulator)**: Pengunjung dapat menguji coba menempelkan string QRIS statis dan nominal transaksi untuk melihat hasil konversi dinamis langsung di halaman depan.
* **FR-COM-03 (Fitur & Keunggulan)**: Menampilkan fitur Multi-QRIS, Fast Latency, API Key Authentication, Flat Fee, dan panduan integrasi.
* **FR-COM-04 (Kalkulator Simulasi Biaya)**: Membandingkan biaya flat fee WARIS vs MDR 0.7% bank untuk memperlihatkan penghematan merchant.
* **FR-COM-05 (Dokumentasi API Terbuka)**: Halaman dokumentasi API publik yang interaktif dengan panduan cURL, PHP, JavaScript/Node.js, dan Python.

### Modul 2: Autentikasi & Akun
* **FR-AUTH-01 (Registrasi & Login)**: Registrasi akun Customer dengan nama, email, nomor WhatsApp, dan password yang aman.
* **FR-AUTH-02 (Role-Based Access Control)**: Memisahkan hak akses antara `admin` (super admin) dan `customer` (merchant).
* **FR-AUTH-03 (Manajemen Profil)**: Customer dapat mengubah password, detail kontak, dan pengaturan notifikasi.

### Modul 3: Manajemen Multi-QRIS (Customer)
* **FR-QRIS-01 (Tambah QRIS Statis)**: Merchant dapat memasukkan QRIS statis melalui dua cara:
  1. Upload file gambar QR (sistem melakukan auto-decode string EMVCo).
  2. Paste langsung raw string EMVCo (dimulai dengan `000201...`).
* **FR-QRIS-02 (Parsing & Validasi Otomatis)**: Sistem memvalidasi integritas CRC16 dan mengekstrak metadata QRIS secara otomatis: *Merchant Name* (Tag 59), *NMID* (Tag 26/51), *Merchant City* (Tag 60), dan *Postal Code* (Tag 61).
* **FR-QRIS-03 (Kode QRIS / `qris_code`)**: Setiap QRIS wajib memiliki identitas `qris_code` yang unik untuk merchant tersebut:
  * Default auto-generate: `QRS-XXXXX`
  * Dapat dikustomisasi merchant (contoh: `BCA-UTAMA`, `MANDIRI-CABANG1`).
* **FR-QRIS-04 (Status Aktif / Nonaktif)**: Merchant dapat mengaktifkan atau menonaktifkan QRIS tertentu tanpa harus menghapusnya.

### Modul 4: Sistem Billing, Topup Saldo & Wallet Ledger
* **FR-BILL-01 (Prepaid Wallet)**: Setiap akun Customer memiliki satu dompet (*wallet*) saldo prabayar.
* **FR-BILL-02 (Request Topup Saldo)**: Merchant mengajukan topup dengan memilih nominal (misal: Rp 50.000, Rp 100.000, Rp 500.000) atau nominal custom (minimal Rp 10.000).
* **FR-BILL-03 (Metode Pembayaran Topup)**:
  * *Manual Transfer Bank*: Dilengkapi generator kode unik 3 digit (contoh: Rp 100.412) dan fitur upload bukti transfer.
  * *Automated Gateway (Opsional/Tahap 2)*: Instant payment gateway callback.
* **FR-BILL-04 (Approval Topup oleh Admin)**: Admin menerima daftar pending topup, memverifikasi bukti transfer/mutasi, lalu klik *Approve* (saldo bertambah seketika) atau *Reject* (dengan catatan alasan).
* **FR-BILL-05 (Atomic Balance Ledger)**: Setiap mutasi saldo dicatat secara atomik (*database transaction* dengan *row lock*) pada tabel `wallet_transactions` dengan rincian: `type` (`credit` topup, `debit` generate fee, `refund`), nominal, saldo sebelum, saldo sesudah, dan referensi transaksi.

### Modul 5: Pengaturan Biaya Generate (Configurable Fee)
* **FR-FEE-01 (Global Fee Setting)**: Admin dapat mengatur tarif standar biaya per generate (default contoh: Rp 100 per QR).
* **FR-FEE-02 (Custom Fee per Customer)**: Admin dapat menentukan tarif khusus (*custom fee*) pada customer tertentu (contoh: merchant bervolume tinggi mendapatkan harga promosi Rp 50 per QR).
* **FR-FEE-03 (Perhitungan Pemotongan Dinamis)**: Saat API generate dipanggil, sistem membaca: `Biaya = User.custom_fee ?? Global.default_fee`.

### Modul 6: Manajemen API Credentials & Keamanan
* **FR-SEC-01 (Generate API Key & Secret)**:
  * `api_key`: Format prefiks publik `wrs_live_...` (32-64 karakter acak).
  * `api_secret`: Format rahasia `wrs_sec_...` (ditampilkan lengkap hanya sekali saat dibuat, disimpan dalam format hash aman).
* **FR-SEC-02 (Regenerate & Revoke)**: Merchant dapat menonaktifkan atau membuat ulang kredensial API kapan saja jika terjadi kebocoran kunci.
* **FR-SEC-03 (Autentikasi Header)**: Endpoint API diproteksi melalui header HTTP `X-API-KEY` dan `X-API-SECRET`.

### Modul 7: RESTful API Dynamic QRIS Generator (Core Engine)
* **FR-API-01 (Endpoint Generate Dynamic QRIS)**:
  * URL: `POST /api/v1/qris/generate`
  * Validasi Kredensial -> Pengecekan Saldo -> Pemilihan QRIS -> Injeksi EMVCo -> Pemotongan Saldo -> Return QR.
* **FR-API-02 (Opsi Pemilihan QRIS)**:
  1. *Specific Code*: Jika parameter `qris_code` diisi kode tertentu (misal `"BCA-UTAMA"`), sistem wajib menggunakan QRIS tersebut. Jika tidak ditemukan/tidak aktif, return error `404 QRIS_NOT_FOUND`.
  2. *Random Mode*: Jika parameter `qris_code` diisi `"random"` atau tidak dikirimkan, sistem otomatis memilih salah satu QRIS aktif milik merchant tersebut secara acak (*random auto-rotation*).
* **FR-API-03 (Injeksi EMVCo Standar)**:
  * Mengubah Tag `01` dari `11` (Statis) menjadi `12` (Dinamis).
  * Menambahkan Tag `54` (Transaction Amount) dengan padding dan format yang sesuai spesifikasi ASPI.
  * Menghitung ulang Checksum CRC16 (Tag `63`) menggunakan algoritma standar `CRC-16/CCITT-FALSE`.
* **FR-API-04 (Format Output)**:
  * Mengembalikan string raw payload EMVCo dinamis.
  * Mengembalikan link gambar QR code (PNG / SVG) atau Base64 Data URI.
  * Mengembalikan sisa saldo dan biaya yang dipotong.

### Modul 8: Reporting, Log & Histori Transaksi
* **FR-REP-01 (Riwayat Generate QR)**: Menampilkan daftar semua transaksi yang berhasil di-generate beserta reference ID, nominal, biaya terpotong, QRIS yang dipakai, dan tanggal/waktu.
* **FR-REP-02 (Buku Mutasi Saldo)**: Menampilkan riwayat kredit dan debit saldo merchant secara transparan.
* **FR-REP-03 (Admin System Audit)**: Admin memiliki akses rekapitulasi performa: total merchant, total generate harian/bulanan, total saldo beredar, dan total laba/omzet dari pemotongan fee.

---

## 4. Kebutuhan Non-Fungsional (Non-Functional Requirements)

| Kategori | Parameter | Spesifikasi & Standar |
| :--- | :--- | :--- |
| **Performance** | API Latency | Waktu pemrosesan generate QRIS < 100 milidetik (p95). |
| **Concurrency** | Race Condition Prevention | Menggunakan `SELECT ... FOR UPDATE` (Pessimistic Locking) saat membaca dan memotong saldo di database untuk mencegah saldo minus atau *double-spending*. |
| **Security** | API Authentication | Header-based dengan `X-API-KEY` & `X-API-SECRET`. Perlindungan Rate Limiting (Throttle: 120 req/menit per key). Proteksi HTTPS TLS 1.3. |
| **Reliability** | Availability | Target uptime sistem 99.9%. |
| **Compliance** | Standar QRIS | 100% mematuhi spesifikasi teknis **QRIS MPM Standar Nasional Indonesia (ASPI & Bank Indonesia)** berbasis standar internasional **EMVCo MPM**. |
| **Maintainability** | Clean Code | Berbasis Laravel 12/13, arsitektur Service Repository, mengikuti standar PSR-12, diformat rapi dengan Laravel Pint, dan diuji dengan Pest Test. |

---

## 5. Rangkuman Spesifikasi API (API Contracts)

### 5.1 Endpoint Matrix

| Method | Endpoint | Fungsi | Auth |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/qris/generate` | Generate QRIS dinamis + potong fee | API Key & Secret |
| `GET` | `/api/v1/account/balance` | Cek sisa saldo akun & tarif fee aktif | API Key & Secret |
| `GET` | `/api/v1/qris/list` | Ambil daftar kode QRIS aktif merchant | API Key & Secret |
| `GET` | `/api/v1/qris/transactions` | Riwayat transaksi generate QR | API Key & Secret |
| `POST` | `/api/v1/listener/pair` | Pairing perangkat HP Pendamping via kode / QR | Pairing Code |
| `POST` | `/api/v1/listener/heartbeat` | Telemetri baterai, sinyal & ping HP Kasir | Device Token |
| `POST` | `/api/v1/listener/notify` | Webhook notifikasi mutasi masuk dari HP | Device Token |
| `GET` | `/pay/{reference}` | Halaman publik checkout Link Bayar | Public Web |
| `GET` | `/pay/{reference}/status` | Polling realtime status pembayaran publik | Public Web |
| `GET` | `/download/companion` | Halaman panduan instalasi PWA/APK Companion | Public Web |
| `GET` | `/download/companion.apk` | Unduh file binary APK HP Pendamping | Public Web |

---

## 6. Success Metrics & Key Performance Indicators (KPIs)

1. **Volume Transaksi**: Jumlah dynamic QRIS yang berhasil digenerate per hari/bulan.
2. **Tingkat Kegagalan API**: Error rate akibat sistem internal < 0.05%.
3. **Waktu Respons API**: Rata-rata response time API di bawah 80 ms.
4. **Volume Saldo Topup**: Total dana topup yang masuk dari merchant aktif.
5. **Retensi Merchant**: Lebih dari 75% merchant melakukan topup ulang (*repeat topup*) setelah saldo pertama habis.


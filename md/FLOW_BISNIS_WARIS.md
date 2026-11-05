# 📑 SPESIFIKASI FLOW BISNIS & ARSITEKTUR SISTEM WARIS (WEB API QRIS)

> **WARIS (Web API QRIS)** adalah platform SaaS & API Gateway yang memungkinkan pemilik bisnis/merchant mengubah **QRIS Statis** mereka menjadi **QRIS Dinamis** secara otomatis dan presisi (sesuai standar EMVCo), dilengkapi sistem **Prepaid Balance (Topup)**, **Multi-QRIS Routing (Specific/Random Code)**, **Pengaturan Biaya Generate (Configurable Fee)**, serta **Android Notification Listener (Companion App) dengan Network Health Monitoring & Automated Webhook Callbacks**.

---

## 1. Executive Summary & Model Bisnis

### 1.1 Latar Belakang Masalah
* **QRIS Statis** gratis dan mudah didapat (BCA, BRI, Mandiri, Shopee, Nobu, DANA, dll.), namun pelanggan harus memasukkan nominal transaksi secara manual. Hal ini rawan salah transfer (human error), pemalsuan bukti transfer, dan sulit diverifikasi secara otomatis karena bank tidak memberikan akses webhook/API resmi kepada rekening UMKM/perorangan.
* **QRIS Dinamis resmi dari Bank / Payment Gateway** memiliki biaya MDR (0.7% s/d 1%) dan proses pendaftaran/KYC yang rumit untuk bisnis rintisan atau developer independen.

### 1.2 Solusi WARIS
* **Statis ke Dinamis**: Membaca string EMVCo dari QRIS Statis merchant dan menginjeksi Tag `54` (Nominal Transaksi), Tag `53` (Currency 360), serta mengkalkulasi ulang Tag `63` (CRC-16).
* **Pay-per-Generate / Flat Fee**: Merchant membayar biaya flat per hit API generate (misal Rp 50 atau Rp 100 per QR).
* **Prepaid Balance (Sistem Saldo)**: Merchant melakukan topup saldo terlebih dahulu. Setiap API generate berhasil, saldo otomatis dipotong.
* **Multi-QRIS & Load Balancing**: 1 merchant bisa mendaftarkan banyak QRIS statis (misal cadangan antar bank / limit harian) dengan kode unik, dan API dapat memanggil kode tertentu atau opsi **random rotation**.
* **Android Notification Listener (Real-Time Dana Masuk)**: Aplikasi Android pendamping yang diunduh dari dashboard web, berfungsi membaca notifikasi push dana masuk dari mobile banking/e-wallet (BCA, Mandiri, BRI, DANA, GoPay, dll.) di HP merchant, mencocokkan pembayaran otomatis, dan meneruskan Webhook ke web toko merchant.
* **Network & Device Monitoring ("Pasti Ada Jaringannya")**: Sistem telemetri dan *Heartbeat* berkala untuk memonitor status online/offline HP Android, kualitas sinyal (WiFi/4G), level baterai, dan latensi jaringan, sehingga merchant mendapat peringatan instan jika koneksi HP kasir/listener terputus.

---

## 2. Aktor & Hak Akses (User Roles & Permissions)

```mermaid
graph TD
    subgraph Platform WARIS
        A[Admin] -->|Konfigurasi Global & Approval| ADM[Admin Panel]
        C[Customer / Merchant] -->|Kelola Akun, Topup, QRIS, API Key, Listener| CUST[Merchant Dashboard]
        API[WARIS API Gateway] -->|Validasi Key, Secret, & Saldo| CORE[QRIS Dynamic Engine]
    end
    
    subgraph Eksternal & Merchant Environment
        C -->|Konsumsi API & Terima Webhook| APP_MERCHANT[Aplikasi / Web Toko Merchant]
        APP_MERCHANT -->|1. Generate QR Request| API
        BUYER[End-Buyer / Pelanggan] -->|2. Scan QR Dynamic & Bayar| QRIS_APP[BCA / Livin / GoPay / DANA / etc]
        QRIS_APP -->|3. Uang Masuk & Push Notif| HP_ANDROID[HP Android Merchant: WARIS Listener App]
        HP_ANDROID -->|4. Push Notif Terbaca & Heartbeat| API
        API -->|5. Instant Webhook Settlement| APP_MERCHANT
    end
```

| Brand Title & Modul | Admin | Customer / Merchant |
| :--- | :---: | :---: |
| **Brand Title: PEMBAYARAN** | | |
| • Buat Tagihan (`/dashboard/invoices`) | Monitor All | Buat QRIS Dinamis Instan Kasir (Tag 54) |
| • Link Bayar (`/dashboard/payment-links`) | Monitor All | Generate Shareable URL (`/pay/{ref}`) & Polling |
| • Transaksi (`/dashboard/transactions`) | Audit Transaksi Seluruh Merchant | Filter Status (Paid, Pending, Expired), Export |
| • Analitik (`/dashboard/analytics`) | Metrik Laba Platform & Volume | Omset Harian, Tren 7 Hari, Distribusi Bank |
| **Brand Title: QRIS & HP** | | |
| • QRIS SAYA (`/dashboard/qris`) | Monitor Master QRIS | Upload/Input Multi-QRIS, Assign `qris_code` |
| • Hp Pendamping (`/dashboard/listeners`) | Monitor Telemetri Semua Device | **Download APK**, Scan QR Pairing, Live Sinyal/Baterai |
| • Mutasi Masuk (`/dashboard/mutations`) | Audit Semua Notifikasi Bank | Feed Realtime Mutasi Masuk (Matched vs Unmatched) |
| **Brand Title: SALDO & BIAYA** | | |
| • Saldo Aktif (`/dashboard/billing`) | Konfirmasi / Reject Topup Merchant | Request Topup QRIS Dinamis, **Batalkan Tagihan** |
| • Biaya & Cara Kerja (`/dashboard/pricing`) | Kelola Tarif Global / Custom | Kalkulator Hemat vs MDR 0.7%, Alur 4 Langkah |
| **Brand Title: DEVELOPER** | | |
| • Integrasi (`/dashboard/developer`) | Monitor API Keys & Webhooks | Atur API Key/Secret, Webhook URL & HMAC Secret |
| • Dokumentasi API (`/docs`) | Akses Penuh | Playground API & Contoh Kode Multibahasa |

---

## 3. Alur Bisnis Lengkap (End-to-End Business Flows)

### 3.1 Flow Onboarding & Setup Merchant
1. Merchant mendaftar via Web Compro WARIS (`/register`).
2. Merchant login ke Merchant Portal (`/login`).
3. Merchant meng-generate **API Key** dan **API Secret** di menu **Integrasi**.
4. Merchant mendaftarkan satu atau banyak **QRIS Statis** di menu **QRIS SAYA** (misal `QRS-BCA-01`, `QRS-MDR-02`).
5. Merchant melakukan **Topup Saldo** awal di menu **Saldo Aktif** (tersedia QRIS Dinamis admin dengan fitur batalkan transaksi).
6. Merchant membuka menu **Hp Pendamping** (`/dashboard/listeners` atau `/download/companion`), mengunduh **APK Android Pendamping**, dan melakukan pairing instan via **Scan QR Code / Mobile Code**.
7. Merchant siap membuat transaksi via **Buat Tagihan**, **Link Bayar**, atau otomatis via **REST API**.

---

### 3.2 Flow Multi-QRIS Management (Specific Code vs Random)

Merchant dapat menambahkan lebih dari satu QRIS statis. Setiap QRIS memiliki `qris_code` yang unik untuk akun tersebut.

```mermaid
flowchart TD
    A[Customer Dashboard: Kelola QRIS] --> B[Tambah QRIS Baru]
    B --> C[Input Foto QRIS atau Paste Raw EMVCo String]
    C --> D[Sistem Ekstrak Data Otomatis:\n- Merchant Name\n- NMID\n- Merchant City\n- Postal Code]
    D --> E[Assign Kode QRIS / `qris_code`:\nOtomatis: QRS-XXXXX atau Custom: BCA-CABANG1]
    E --> F[Set Status: Active / Inactive]
    F --> G[Tersimpan di Database `customer_qris`]
```

#### Logika Pemilihan QRIS saat Request API:
1. **Mode Spesifik**: Request menyertakan `"qris_code": "BCA-CABANG1"`. Sistem mencari QRIS dengan kode tersebut yang statusnya aktif milik customer terkait.
2. **Mode Random / Auto-Rotate**: Request menyertakan `"qris_code": "random"` atau parameter dikosongkan. Sistem mengambil secara acak salah satu QRIS aktif milik customer tersebut (sangat cocok untuk membagi beban transaksi atau menghindari limit akumulasi harian rekening pribadi/UMKM).

---

### 3.3 Flow Topup Saldo & Verifikasi

```mermaid
sequenceDiagram
    autonumber
    actor C as Customer (Merchant)
    participant D as Dashboard WARIS
    participant PG as Payment Gateway / Bank Manual
    participant A as Admin WARIS
    participant W as Wallet Ledger

    C->>D: Masuk menu "Topup Saldo" & Pilih / Input Nominal (misal: Rp 100.000)
    C->>D: Pilih Metode Pembayaran (Transfer Bank Manual / QRIS Otomatis)
    D->>D: Generate Invoice ID (INV-TOPUP-XXXX)
    
    alt Pembayaran Otomatis (Payment Gateway / QRIS Dynamic)
        D->>PG: Buat pembayaran
        C->>PG: Bayar sesuai nominal
        PG-->>D: Webhook callback payment success
        D->>W: Saldo bertambah otomatis (+Rp 100.000)
    else Pembayaran Manual (Transfer Bank)
        D-->>C: Tampilkan rekening tujuan + kode unik
        C->>PG: Transfer bank manual
        C->>D: Upload bukti transfer
        D-->>A: Notifikasi pending topup masuk ke Admin Panel
        A->>A: Admin cek mutasi bank
        A->>D: Klik Approve / Verifikasi
        D->>W: Saldo bertambah (+Rp 100.000)
    end

    W->>D: Catat mutasi wallet (type: 'credit', balance_before, balance_after)
    D-->>C: Notifikasi Saldo Berhasil Diisi & Siap Digunakan
```

---

### 3.4 Flow API Generate Dynamic QRIS & Pemotongan Biaya (Core Engine)

```mermaid
sequenceDiagram
    autonumber
    participant Client as Web/App Merchant (Client)
    participant Gateway as WARIS API Gateway
    participant Auth as Auth & Rate Limiter
    participant Engine as EMVCo Dynamic Engine
    participant Wallet as Wallet Ledger
    participant DB as WARIS Database

    Client->>Gateway: POST /api/v1/qris/generate<br/>Headers: X-API-KEY, X-API-SECRET<br/>Body: amount, qris_code, reference_id
    Gateway->>Auth: Validasi API Key & Secret
    
    alt Kredensial Tidak Valid
        Auth-->>Client: 401 Unauthorized (Invalid API Credentials)
    end

    Auth->>Wallet: Cek Saldo Merchant
    alt Saldo < Biaya Generate (misal saldo < Rp 100)
        Wallet-->>Client: 402 Payment Required (Saldo tidak mencukupi, silakan topup)
    end

    Auth->>DB: Cari QRIS Statis Merchant
    alt qris_code spesifik (contoh: 'QRS-BCA-01')
        DB->>DB: Ambil QRIS dengan kode tersebut yang statusnya aktif
    else qris_code == 'random' atau tidak diisi
        DB->>DB: Ambil random satu QRIS aktif milik merchant tersebut
    end

    alt QRIS Tidak Ditemukan / Tidak Ada yang Aktif
        DB-->>Client: 404 Not Found (QRIS code not found or no active QRIS)
    end

    Engine->>Engine: Injeksi Payload EMVCo:<br/>1. Set Tag 01 = '12' (Dynamic QR)<br/>2. Injeksi Tag 54 = Nominal Transaksi (misal: 50000)<br/>3. Hitung ulang Checksum CRC16 (Tag 63)
    Engine->>Engine: Generate QR Image (Base64 / SVG / PNG URL)

    Gateway->>Wallet: Potong Saldo (Debit Saldo = -Rp 100)<br/>Catat ke ledger wallet_transactions
    Gateway->>DB: Simpan Log Generate Transaksi (reference_id, fee, amount, qris_id, status: 'PENDING')

    Gateway-->>Client: 200 OK Response JSON:<br/>{success: true, dynamic_payload, qr_image_url, fee_deducted, remaining_balance}
```

---

### 3.5 Flow HP Pendamping: Download, Pairing & Telemetri Jaringan

> **Fungsi Utama HP Pendamping**:
> **(HP Android yang membaca notifikasi dana masuk dari aplikasi bank/e-wallet dan melapor ke WARIS)**
> 
> Merchant tidak perlu memasang bot pihak ketiga yang rumit (seperti MacroDroid). WARIS menyediakan aplikasi pendamping resmi (APK Native & PWA) yang dapat diunduh langsung dari menu **Hp Pendamping** di portal merchant (`/dashboard/listeners` atau link publik `/download/companion`).

```mermaid
sequenceDiagram
    autonumber
    actor C as Merchant (Kasir)
    participant Web as Dashboard WARIS (Menu "Hp Pendamping")
    participant HP as HP Android Pendamping
    participant Srv as WARIS Backend Server

    Note over C,Web: 1. Tahap Unduh & Pasang Aplikasi
    C->>Web: Buka menu "QRIS & HP" -> "Hp Pendamping"
    Web-->>C: Tampilkan tombol "Download APK" & "Buka Web Companion"
    C->>HP: Unduh & Install APK (/download/companion.apk atau buka /companion)

    Note over C,HP: 2. Tahap Pairing Mobile Code / QR Code
    C->>Web: Klik "Tambah Perangkat" / Lihat Kode Pairing
    Web->>Srv: Request Generate Pairing Code
    Srv-->>Web: Tampilkan QR Pairing & 6-Digit Mobile Code (misal: "WRS-8921")
    C->>HP: Buka Aplikasi HP Pendamping -> Klik "Scan QR Pairing" (atau input 6 digit)
    HP->>Srv: POST /api/v1/listener/pair { pairing_code, device_model, android_version }
    Srv->>Srv: Verifikasi code & terbitkan device_token unik
    Srv-->>HP: 200 OK (Device Token tersimpan aman di Android Encrypted Storage)
    Srv-->>Web: Realtime Webhook / Inertia Reload: Status "ONLINE (Terhubung)"

    Note over HP,Srv: 3. Telemetri Real-Time ("Pasti Ada Jaringannya")
    loop Heartbeat Telemetry (Setiap 30-60 Detik)
        HP->>Srv: POST /api/v1/listener/heartbeat<br/>{ battery: 92%, network: 'WIFI'/'4G', signal_dbm: -58, ping_ms: 38 }
        Srv->>Srv: Simpan last_ping_at, status = ONLINE
        Srv-->>Web: Tampilkan indikator Hijau, Sinyal dBm, dan Persentase Baterai
    end

    alt Jaringan HP Kasir Terputus (> 2 Menit)
        Srv->>Srv: Set status = OFFLINE
        Srv-->>Web: Indikator Merah OFFLINE & Alert: "HP Pendamping Tidak Terhubung"
    end
```

---

### 3.6 Flow Buat Tagihan Kasir, Link Bayar Publik & Auto-Reconciliation

Sistem menyediakan 2 jalur pembuatan transaksi sebelum diproses oleh HP Pendamping:

1. **Buat Tagihan Kasir (`/dashboard/invoices`)**: Digunakan kasir fisik di toko untuk mengunci nominal belanja pelanggan secara dinamis di layar counter/tablet kasir.
2. **Link Bayar Publik (`/dashboard/payment-links` -> `/pay/{reference}`)**: Digunakan untuk transaksi online yang link pembayarannya dibagikan via WhatsApp/chat. Pelanggan membuka halaman checkout mandiri dengan polling status otomatis.

```mermaid
sequenceDiagram
    autonumber
    actor Buyer as Pelanggan (End-Buyer)
    actor Kasir as Kasir / Merchant
    participant Web as Portal WARIS (Tagihan / Link Bayar)
    participant PayPage as Checkout Publik (/pay/{ref})
    participant BankApp as M-Banking / E-Wallet Pelanggan
    participant HP as HP Pendamping (Android)
    participant Srv as WARIS Backend Server

    Kasir->>Web: Buat Tagihan / Link Bayar (Nominal: Rp 50.000)
    Web->>Srv: Injeksi Tag 54 & potong fee flat Rp 100
    Srv-->>Web: Tampilkan QRIS Dinamis & Shareable URL (/pay/WRS-...)
    
    Buyer->>PayPage: Buka Link Bayar di Browser HP
    PayPage->>PayPage: Tampilkan QRIS Dinamis (Tag 54 Terkunci Rp 50.000) & Countdown
    
    Buyer->>BankApp: Scan QRIS & Konfirmasi Pembayaran
    BankApp-->>HP: Push Notifikasi Masuk ke HP Pendamping: "Dana Masuk Rp 50.000..."
    
    HP->>HP: Android NotificationListenerService mengekstrak:<br/>Bank: 'BCA', Nominal: 50000, Pengirim: 'BUDI'
    HP->>Srv: POST /api/v1/listener/notify { bank: 'BCA', amount: 50000, raw_text: "..." }
    
    Srv->>Srv: Auto-Reconciliation Engine:<br/>Cocokkan nominal 50000 pada invoice PENDING
    Srv->>Srv: Update invoice status -> 'PAID', catat ke 'mutasi_masuk' (MATCHED)
    
    par Update ke Pelanggan & Merchant
        Srv-->>PayPage: Polling Response: { status: 'PAID' } -> Tampilan Sukses Hijau
        Srv-->>Web: Notifikasi Suara Kasir: "Pembayaran Rp 50.000 Diterima!"
        Srv->>Web: Kirim Webhook ke Toko Merchant (HMAC SHA-256)
    end
```

---

## 4. Mekanisme & Logika Transformasi EMVCo QRIS

QRIS Indonesia mengikuti format **EMVCo MPM (Merchant Presented Mode)**:

| Tag | Nama Field | Deskripsi di QRIS Statis | Transformasi ke QRIS Dinamis |
| :--- | :--- | :--- | :--- |
| **01** | *Point of Initiation Method* | `11` (Statis) | Berubah menjadi **`12`** (Dinamis) |
| **53** | *Transaction Currency* | `360` (IDR) | Tetap `360` |
| **54** | *Transaction Amount* | Biasanya **tidak ada** pada statis | Ditambahkan: panjang string + nominal (misal `0550000` untuk 50.000) |
| **58** | *Country Code* | `ID` | Tetap `ID` |
| **59** | *Merchant Name* | Nama Merchant | Tetap |
| **60** | *Merchant City* | Kota Merchant | Tetap |
| **63** | *CRC (Cyclic Redundancy Check)* | 4 digit hex checksum | **Wajib dihitung ulang** menggunakan algoritma CRC-16/CCITT-FALSE |

---

## 5. Spesifikasi API Endpoint & Webhook

### 5.1 Endpoint: Generate Dynamic QRIS
* **Method**: `POST`
* **URL**: `/api/v1/qris/generate`
* **Headers**: `X-API-KEY`, `X-API-SECRET`
* **Request Body**:
```json
{
  "amount": 75000,
  "reference_id": "ORDER-20261104-001",
  "qris_code": "random", 
  "format": "image_url",
  "notes": "Pembayaran Paket Hosting A"
}
```

---

### 5.2 Endpoint: Android Listener Pairing & Heartbeat
#### A. Pair Device
* **Method**: `POST`
* **URL**: `/api/v1/listener/pair`
* **Request Body**:
```json
{
  "pairing_code": "WRS-8921",
  "device_model": "Samsung Galaxy A54 5G",
  "device_os": "Android 14 (OneUI 6.0)"
}
```
* **Response**:
```json
{
  "success": true,
  "device_token": "wrs_dev_token_98f12a3c7e...",
  "assigned_qris_codes": ["QRS-BCA-01", "QRS-MDR-02"]
}
```

#### B. Device Heartbeat ("Pasti Ada Jaringannya")
* **Method**: `POST`
* **URL**: `/api/v1/listener/heartbeat`
* **Headers**: `X-DEVICE-TOKEN: wrs_dev_token_...`
* **Request Body**:
```json
{
  "battery_percentage": 92,
  "is_charging": true,
  "network_type": "WIFI",
  "signal_dbm": -58,
  "ping_ms": 38,
  "app_version": "1.2.0"
}
```
* **Response**:
```json
{
  "success": true,
  "status": "ONLINE",
  "server_time": "2026-11-04T14:02:11+07:00"
}
```

---

### 5.3 Endpoint: Push Notifikasi Uang Masuk dari Android Listener
* **Method**: `POST`
* **URL**: `/api/v1/listener/notify`
* **Headers**: `X-DEVICE-TOKEN: wrs_dev_token_...`
* **Request Body**:
```json
{
  "package_name": "com.bca",
  "bank_name": "BCA",
  "amount": 75000,
  "sender_info": "TRANSFER DR BUDI SANTOSO",
  "raw_notification_text": "Transfer Masuk Rp 75.000,00 dari BUDI SANTOSO ke Rek. 1234567890 pada 04/11 14:02 WIB",
  "notification_timestamp": 1730703731000
}
```

---

### 5.4 Outgoing Webhook Callback ke Toko Merchant
Ketika dana berhasil dicocokkan, server WARIS langsung mengirimkan HTTP POST ke URL Webhook yang didaftarkan merchant:
* **Method**: `POST`
* **Target URL**: Diatur di Dashboard Merchant (misal `https://tokomerchant.com/api/payment-callback`)
* **Headers**:
  ```http
  Content-Type: application/json
  X-WARIS-SIGNATURE: a3f88c21b590e8a8e1b32948cd12f... (HMAC-SHA256 signature dari payload menggunakan Webhook Secret)
  ```
* **Payload**:
```json
{
  "event": "qris.payment.received",
  "data": {
    "reference_id": "ORDER-20261104-001",
    "qris_code": "QRS-BCA-01",
    "merchant_name": "WARUNG MAKMUR SEJAHTERA",
    "amount": 75000,
    "fee_charged": 100,
    "bank_source": "BCA",
    "status": "PAID",
    "paid_at": "2026-11-04T14:02:11+07:00"
  }
}
```

---

## 6. Perancangan Struktur Database (Entity Relationship Diagram)

```mermaid
erDiagram
    USERS ||--o{ CUSTOMER_QRIS : owns
    USERS ||--o{ API_KEYS : has
    USERS ||--one WALLET : has
    WALLET ||--o{ WALLET_TRANSACTIONS : logs
    USERS ||--o{ TOPUPS : creates
    USERS ||--o{ QRIS_GENERATIONS : generates
    USERS ||--o{ LISTENER_DEVICES : registers
    LISTENER_DEVICES ||--o{ LISTENER_NOTIFICATIONS : captures
    USERS ||--o{ MERCHANT_WEBHOOKS : configures
    MERCHANT_WEBHOOKS ||--o{ WEBHOOK_DELIVERIES : logs

    USERS {
        bigint id PK
        string name
        string email
        string phone
        enum role "admin, customer"
        decimal custom_fee_per_generate
        boolean is_active
    }

    CUSTOMER_QRIS {
        bigint id PK
        bigint user_id FK
        string qris_code "unique per user"
        string label
        text raw_static_payload
        string merchant_name
        string nmid
        boolean is_active
    }

    LISTENER_DEVICES {
        bigint id PK
        bigint user_id FK
        string device_name "e.g. HP Kasir 1"
        string pairing_code "unique 6 chars"
        string device_token "unique API token"
        boolean is_online
        int battery_level
        string network_type "WIFI, 4G, 5G"
        int signal_dbm
        timestamp last_heartbeat_at
        json assigned_qris_ids "Array ID QRIS yang dipantau"
        boolean is_active
    }

    LISTENER_NOTIFICATIONS {
        bigint id PK
        bigint listener_device_id FK
        string bank_name
        decimal amount
        text raw_text
        bigint matched_generation_id FK "nullable"
        enum match_status "matched, unmatched, duplicate"
        timestamp captured_at
    }

    QRIS_GENERATIONS {
        bigint id PK
        bigint user_id FK
        bigint customer_qris_id FK
        string reference_id
        decimal amount
        decimal fee_charged
        text dynamic_payload
        enum status "pending, paid, expired"
        timestamp paid_at
    }

    MERCHANT_WEBHOOKS {
        bigint id PK
        bigint user_id FK
        string webhook_url
        string secret_key
        boolean is_active
    }

    WEBHOOK_DELIVERIES {
        bigint id PK
        bigint merchant_webhook_id FK
        bigint qris_generation_id FK
        text payload
        int response_status
        int attempt_count
        enum delivery_status "success, failed, retrying"
    }
```

---

## 7. Arsitektur Web Compro & Dashboard

### 7.1 Web Company Profile (Compro)
1. **Hero Section**:
   * Headline: *"Ubah QRIS Statis Menjadi QRIS Dinamis Otomatis dengan Web API WARIS"*.
   * Value Proposition: Hemat biaya, tanpa proses KYC perbankan yang berbelit, nominal otomatis presisi, multi-rekening QRIS, dan notifikasi dana masuk otomatis via Android Companion.
2. **Interactive Simulator**:
   * Pengunjung mencoba menempel string QRIS statis & nominal, lalu melihat QR dinamis dihasilkan secara langsung.
3. **Fitur Android Companion**:
   * Penjelasan fitur auto-detection dana masuk dari notifikasi HP Android merchant tanpa perlu integrasi bank yang rumit.

### 7.2 Dashboard Customer (Merchant Portal)
1. **Ringkasan / Overview**:
   * Widget Saldo Aktif & Status Jaringan Perangkat Listener (Berapa HP yang Online / Offline).
   * Statistik Hari Ini: Transaksi Generate QR, Transaksi Terbayar (Paid), Biaya Terpotong.
2. **Manajemen QRIS**:
   * Form input QRIS, assign `qris_code`, switch toggle active/inactive.
3. **Menu Baru: Android Listeners & Network Telemetry**:
   * Tombol "Download APK Android Listener".
   * Tombol "Pair Perangkat Baru" (Menampilkan QR Code dan 6-Digit PIN).
   * Daftar Perangkat HP Android terhubung:
     * Status: 🟢 `ONLINE` / 🔴 `OFFLINE`.
     * Telemetri Jaringan: Jenis Jaringan (WiFi / 4G), Sinyal Sinyal, Baterai HP (%), Latensi (ms).
     * Mapping QRIS: Memilih QRIS mana saja yang notifikasinya disimak oleh HP tersebut.
4. **Pengaturan Webhook**:
   * Input Webhook URL toko merchant & generate Webhook Secret untuk verifikasi HMAC.
   * Log Pengiriman Webhook (status HTTP 200, response time, riwayat retry).
5. **Billing & Topup**:
   * Topup Saldo, riwayat invoice, dan mutasi saldo buku kas.

---

## 8. Langkah Eksekusi & Roadmap Implementasi

1. **Fase 1: Backend Database & Core API**
   * Migrasi tabel: `users`, `customer_qris`, `wallets`, `wallet_transactions`, `topup_requests`, `qris_generations`, `listener_devices`, `listener_notifications`, `merchant_webhooks`.
2. **Fase 2: Engine EMVCo & Routing Multi-QRIS**
   * Parser QRIS statis, injeksi nominal Tag 54, kalkulasi CRC16.
   * Mode routing spesifik `qris_code` vs mode acak `random`.
3. **Fase 3: Android Listener Service & Heartbeat API**
   * Endpoint pairing perangkat & autentikasi `device_token`.
   * Endpoint Heartbeat dengan telemetri jaringan (baterai, sinyal, latensi).
   * Parser notifikasi push Android (BCA, Mandiri, BRI, BNI, DANA, GoPay, OVO).
4. **Fase 4: Auto-Reconciliation Engine & Outgoing Webhook Dispatcher**
   * Pencocokan transaksi pending otomatis saat ada notifikasi uang masuk.
   * Dispatcher webhook HMAC-SHA256 ke endpoint merchant dengan queue worker & retry backoff.
5. **Fase 5: Frontend Dashboard & Web Compro**
   * Compro modern (Tailwind + React + Framer Motion).
   * Dashboard Merchant: Widget Saldo, QRIS Manager, Live Network Monitor HP Android, dan Log Webhook.

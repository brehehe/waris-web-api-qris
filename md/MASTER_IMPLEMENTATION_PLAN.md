# 🚀 MASTER ARCHITECTURE ANALYSIS & STEP-BY-STEP IMPLEMENTATION ROADMAP
## WARIS (WEB API QRIS DYNAMIC GATEWAY)

> Dokumen ini menyintesis seluruh panduan spesifikasi yang telah disusun (`PRD_WARIS.md`, `ERD_DATABASE_WARIS.md`, `FLOW_BISNIS_WARIS.md`, `LARAVEL_REFACTORING_SECURITY_PRODUCTION.md`, `DESIGN_INTELLIGENCE.md`, dan `UI_COMPONENTS_LIBRARY.md`) ke dalam rencana eksekusi produksi yang terstruktur, bertahap, dan terukur.

---

## 🔍 BAGIAN 1: SINTESIS & ANALISIS SELURUH DOKUMEN `.md`

### 1.1 Temuan & Keselarasan Antar-Dokumen
| Dokumen | Peran & Kontribusi Arsitektural | Hubungan Kritis Antar-Komponen |
| :--- | :--- | :--- |
| **`PRD_WARIS.md`** | Mendefinisikan visi, personas (Admin, Merchant, Buyer), kebutuhan fungsional, dan matriks API. | Menjadi acuan ruang lingkup (*scope boundary*) agar sistem tidak *over-engineered*. |
| **`ERD_DATABASE_WARIS.md`** | Skema 10 tabel utama, kamus data, tipe data desimal presisi, dan foreign keys. | Menjamin integritas referensial dan kesiapan struktur untuk transaksi atomik. |
| **`FLOW_BISNIS_WARIS.md`** | Alur bisnis end-to-end, logika EMVCo (Tag 54 & CRC16), sistem Android Listener, dan webhook. | Memandu alur kerja (*sequence flow*) saat coding Controller, Service, dan Queue Job. |
| **`LARAVEL_REFACTORING_SECURITY_PRODUCTION.md`** | Standar keamanan, audit N+1, isolasi transaksi `DB::transaction()`, dan sanitasi data. | Menjadi filter kepatuhan (*compliance gate*) sebelum kode dinyatakan siap rilis. |
| **`DESIGN_INTELLIGENCE.md`** | 7 Pilar Desain (Electric Purple Glassmorphism, Midnight Obsidian, Space Grotesk + DM Sans). | Memastikan konsistensi visual identitas resmi WARIS di Compro dan Dashboard. |
| **`UI_COMPONENTS_LIBRARY.md`** | Inventaris 10 kategori reusable components (Elements, Forms, Overlays, Layout, dll). | Menjadi blok pembangun (*building blocks*) untuk frontend React + Inertia. |

---

## ⚙️ BAGIAN 2: PONDASI INFRASTRUKTUR TEKNIS (REDIS, REVERB, QUEUE, UUID, SOFTDELETES & N+1)

```mermaid
graph TD
    subgraph Client Layers
        BROWSER[Web Browser / Merchant Dashboard]
        HP[HP Android Listener App]
        EXTERNAL_API[Merchant Online Store API]
    end

    subgraph Laravel Application
        ROUTER[Routes & Middleware]
        CTRL[Skinny Controllers]
        SERVICE[Domain Services: Qris, Wallet, Reconcile]
        MODEL[Eloquent Models + UUID + SoftDeletes]
    end

    subgraph Realtime & Async Infrastructure
        REDIS[(Redis 7.x)]
        REVERB[Laravel Reverb WebSocket]
        QUEUE[Queue Workers / Jobs]
    end

    subgraph Database
        PGSQL[(PostgreSQL Database)]
    end

    BROWSER <-->|WebSocket Realtime| REVERB
    HP -->|HTTP Heartbeat & Notify| ROUTER
    EXTERNAL_API -->|POST /api/v1/qris/generate| ROUTER
    ROUTER --> CTRL --> SERVICE --> MODEL --> PGSQL
    SERVICE -->|Publish Events| REVERB
    SERVICE -->|Dispatch Webhook Job| QUEUE
    QUEUE <-->|Queue Driver| REDIS
    REVERB <-->|Redis Pub/Sub| REDIS
```

### 2.1 Konfigurasi Redis (Cache, Session, Queue & Rate Limiter)
* **Kebutuhan**: Kecepatan respons API < 100ms menuntut caching dan rate limiting yang instan.
* **Driver**: `REDIS_CLIENT=phpredis` (ekstensi C berkinerja tinggi).
* **Alokasi**:
  * `CACHE_STORE=redis` (Cache konfigurasi sistem, public API rate limiter).
  * `QUEUE_CONNECTION=redis` (Antrean background job untuk pengiriman webhook dan parsing notifikasi).
  * `SESSION_DRIVER=redis` (Sesi login cepat tanpa beban I/O database).

### 2.2 Konfigurasi Laravel Reverb (Real-Time WebSocket)
* **Kebutuhan**: Memberikan update instan di layar merchant tanpa refresh browser saat:
  1. Pembeli berhasil membayar QRIS (transaksi berubah jadi `PAID` seketika).
  2. Status Android Listener berubah (`ONLINE` / `OFFLINE` / level baterai / kualitas sinyal).
* **Channel Architecture**:
  * Private Channel: `private-merchant.{userId}` (Hanya merchant pemilik yang dapat mendengarkan event pembayaran dan update perangkatnya).
  * Event: `PaymentReceivedEvent`, `DeviceHeartbeatUpdatedEvent`.

### 2.3 Konfigurasi Queue & Background Jobs
* **Kebutuhan**: Menjamin proses berat tidak menghambat respons HTTP client.
* **Jobs yang Dijalankan di Antrean**:
  1. `DispatchMerchantWebhookJob`: Mengirim callback HTTP POST ke URL toko online merchant dengan mekanisme *Exponential Backoff Retry* (3x - 5x) jika server merchant sempat down.
  2. `ProcessBankNotificationJob`: Menganalisis string notifikasi bank dari HP Android Listener dan mencocokkannya dengan database.
  3. `PruneExpiredQrisJob`: Scheduled command setiap 5 menit untuk menandai transaksi QRIS yang melewati batas kedaluwarsa.

### 2.4 Standar UUID / ULID (Keamanan & Anti-Enumeration)
* **Aturan Arsitektur**:
  * Kolom Primary Key internal database tetap menggunakan `BIGINT UNSIGNED` / `bigIncrements` demi efisiensi indeks B-Tree dan kecepatan foreign key traversal.
  * Tambahkan kolom `uuid` (UUIDv4 atau ULID) di tabel yang terekspos ke publik:
    * `topup_requests.uuid` (misal untuk URL invoice publik).
    * `qris_generations.uuid` (untuk URL halaman pembayaran QR publik).
    * `listener_devices.uuid` (untuk pairing token perangkat).
  * Mencegah kompetitor atau penyerang menebak jumlah total transaksi (*Insecure Direct Object Reference / IDOR*).

### 2.5 Standar SoftDeletes (Integritas Data Transaksional)
* Diterapkan pada tabel master agar riwayat transaksi masa lalu tidak rusak (*data integrity*):
  * `users` (SoftDeletes)
  * `customer_qris` (SoftDeletes — jika QRIS dinonaktifkan/dihapus merchant, riwayat transaksi lama tetap valid).
  * `api_keys` (SoftDeletes)
  * `listener_devices` (SoftDeletes)
  * `merchant_webhooks` (SoftDeletes)

### 2.6 Pencegahan N+1 Query & Strict Model Protection
Diaktifkan di `app/Providers/AppServiceProvider.php`:
```php
use Illuminate\Database\Eloquent\Model;

public function boot(): void
{
    // Mencegah N+1 Query pada environment local/testing
    Model::preventLazyLoading(! app()->isProduction());
    
    // Mencegah silent failure saat mass assignment
    Model::preventSilentlyDiscardingAttributes(! app()->isProduction());
    
    // Mencegah akses kolom yang tidak di-select
    Model::preventAccessingMissingAttributes(! app()->isProduction());
}
```

---

## 🗺️ BAGIAN 3: STEP-BY-STEP IMPLEMENTATION ROADMAP

```mermaid
flowchart TD
    S1[Step 1: Migrations, Models, UUID & Indexing] --> S2[Step 2: Core Domain Services]
    S2 --> S3[Step 3: Role & Permissions + Auth Middleware]
    S3 --> S4[Step 4: Web Compro Landing Page]
    S4 --> S5[Step 5: Login & Register UI]
    S5 --> S6[Step 6: Customer Merchant Dashboard]
    S6 --> S7[Step 7: Admin Control Panel]
    S7 --> S8[Step 8: Interactive API Documentation]
    S8 --> S9[Step 9: Testing, Audit N+1, & Production Polish]
```

---

### 🔹 STEP 1: Database Migrations, Models, UUID & Indeks Komposit
1. **Migrations**:
   * Modifikasi tabel `users` (role, custom fee, phone, is_active, soft deletes).
   * Tabel `customer_qris` (user_id, qris_code, label, raw_payload, nmid, merchant_name, is_active, soft deletes).
   * Tabel `api_keys` (user_id, name, api_key, api_secret_hash, is_active, last_used_at, soft deletes).
   * Tabel `wallets` & `wallet_transactions` (balance, type: credit/debit, balance_before/after, reference).
   * Tabel `topup_requests` (uuid, invoice_number, amount, unique_code, total_pay, proof_file, status, approved_by).
   * Tabel `qris_generations` (uuid, reference_id, amount, fee_charged, dynamic_payload, status, paid_at).
   * Tabel `listener_devices` (uuid, pairing_code, device_token, is_online, battery_level, signal_dbm, assigned_qris_codes, soft deletes).
   * Tabel `listener_notifications` (device_id, bank_name, amount, raw_text, match_status, matched_generation_id).
   * Tabel `merchant_webhooks` & `webhook_deliveries` (webhook_url, secret_key, payload, response_status, attempt_count).
   * Tabel `system_settings` (key, value, description).
2. **Indexing & Composite Constraints**:
   * `UNIQUE(user_id, qris_code)`
   * `INDEX(user_id, is_active)`
   * `INDEX(amount, match_status, created_at)`
   * `INDEX(wallet_id, created_at)`
3. **Eloquent Relationships**:
   * Model `User` hasOne `Wallet`, hasMany `CustomerQris`, `ApiKey`, `TopupRequest`, `QrisGeneration`, `ListenerDevice`.
   * Eager loading queries (`with('customerQris')`, `withCount('generations')`).

---

### 🔹 STEP 2: Core Domain Services (Business Logic Isolation)
1. **`App\Services\QrisService`**:
   * `parseStaticPayload(string $rawQr): array` (Validasi EMVCo & CRC16, ekstrak Tag 59 nama, Tag 60 kota, Tag 51/26 NMID).
   * `generateDynamicQr(CustomerQris $qris, float $amount): string` (Injeksi Tag 01='12', Tag 54 nominal, kalkulasi ulang CRC-16 CCITT).
   * `generateQrImage(string $payload): string` (SVG / PNG base64).
2. **`App\Services\WalletService`**:
   * `deductFee(User $user, float $fee, string $refId)` menggunakan `DB::transaction()` & `lockForUpdate()`.
   * `creditTopup(TopupRequest $topup, User $admin)`.
3. **`App\Services\ReconciliationService`**:
   * Pencocokan notifikasi uang masuk dari HP Android dengan transaksi pending (toleransi window waktu dan kesesuaian QRIS).
4. **`App\Services\WebhookService`**:
   * Dispatching payload dengan signature `X-WARIS-SIGNATURE: hash_hmac('sha256', $payload, $secret)`.

---

### 🔹 STEP 3: Role, Permissions & Autentikasi
1. **Roles**:
   * `admin`: Akses penuh ke approval topup, master setting, kelola custom fee per user, monitoring server.
   * `customer`: Akses ke dashboard merchant pribadi, saldo, kelola QRIS, API key, telemetri listener, dan log transaksi.
2. **Middleware**:
   * `EnsureUserRole:admin` / `EnsureUserRole:customer`
   * `AuthenticateApiKey`: Memvalidasi header `X-API-KEY` dan `X-API-SECRET` untuk endpoint mesin-ke-mesin (`/api/v1/*`).
   * `EnsureSufficientBalance`: Memeriksa saldo sebelum proses generate QRIS diizinkan.

---

### 🔹 STEP 4: Tampilan Awal (Web Compro / Landing Page)
* **Nuansa Visual**: *Electric Violet Glassmorphism* (`#0B0720` background, `#7C3AED` primary, neon violet highlights, logo resmi WARIS di navbar).
* **Komponen Landing Page**:
  1. **Navbar**: Logo WARIS, link navigasi (Fitur, Demo Live, Simulasi Biaya, API Docs), tombol *Login* & CTA *Mulai Gratis*.
  2. **Hero Section**: Headline persuasif, badge keunggulan (*"Tanpa Biaya MDR 0.7% • Latensi < 100ms"*), dan CTA ganda.
  3. **Live Interactive QRIS Simulator**: Pengunjung menempelkan string QRIS statis dan mengetik nominal, lalu melihat preview QR dinamis terbentuk seketika.
  4. **Komparasi Biaya (Kalkulator Hemat)**: Menghitung penghematan transaksi Rp 1.000.000 (MDR Bank Rp 7.000 vs WARIS Flat Rp 100).
  5. **Fitur Unggulan**: Multi-QRIS rotation, Android notification companion, webhook instan, developer SDK.
  6. **Footer**: Navigasi lengkap, hak cipta, dan trust badges.

---

### 🔹 STEP 5: Autentikasi (Login & Register)
1. **Halaman Login**:
   * Input email dan password dengan styling form premium.
   * Tombol "Ingat Saya" dan "Lupa Password".
   * Redirection cerdas: Jika role admin -> `/admin/dashboard`, jika customer -> `/dashboard`.
2. **Halaman Register**:
   * Form registrasi merchant: Nama Toko/Pemilik, Email, Nomor WhatsApp, Password.
   * Pembuatan dompet saldo otomatis (`wallets.balance = 0.00`) setelah user berhasil dibuat.
   * Default API Key langsung diterbitkan agar merchant siap memulai.

---

### 🔹 STEP 6: Merchant Dashboard (Customer Portal)
1. **Overview**:
   * Kartu Saldo Aktif dengan tombol cepat *"Topup Saldo"*.
   * Status Jaringan Android Listener (🟢 Online / 🔴 Offline counter).
   * Statistik Transaksi Hari Ini: Total Generate, Total Sukses Bayar, Biaya Terpotong.
2. **Manajemen QRIS (Multi-QRIS Manager)**:
   * Daftar QRIS statis aktif dengan kode (`qris_code`, contoh: `QRS-BCA-01`).
   * Modal Tambah QRIS: Upload gambar QR (auto-decode) atau paste raw EMVCo string.
   * Switch toggle aktif/nonaktif QRIS.
3. **Android Listeners & Live Network Telemetry**:
   * Tombol unduh APK Android Listener.
   * Tombol *"Pair Perangkat Baru"* (menampilkan QR Pairing & kode 6 karakter).
   * Kartu Status HP Realtime: Nama Device, Indikator Sinyal (WiFi/4G), Baterai HP (%), Latensi (ms), dan waktu terakhir terlihat via Reverb WebSocket.
4. **Billing & Topup Saldo**:
   * Form pengajuan topup: pilih nominal cepat (Rp 50rb, 100rb, 250rb, 500rb) atau custom.
   * Generate invoice dengan kode unik 3 digit untuk verifikasi transfer bank otomatis/manual.
   * Upload bukti transfer & riwayat mutasi saldo (*wallet ledger*).
5. **API Credentials & Webhook**:
   * Kelola API Key (`wrs_live_...`) & API Secret.
   * Konfigurasi Webhook URL toko online merchant dan uji coba tes pengiriman ping webhook.
6. **Riwayat Transaksi**:
   * Tabel transaksi dinamis: Reference ID, QRIS yang dipakai, nominal, status (*Pending / Paid / Expired*), waktu terbayar.

---

### 🔹 STEP 7: Admin Control Panel (Super Admin)
1. **Master Overview**:
   * Total Merchant, Total Saldo Beredar (*floating fund*), Total Generate QR, Total Keuntungan Fee Platform.
2. **Manajemen Merchant**:
   * Daftar merchant, status akun, tombol suspend/aktifkan.
   * Modal Atur Custom Fee: Menentukan biaya khusus per generate untuk merchant tertentu (contoh: promo Rp 50/generate).
3. **Antrean Verifikasi Topup (Billing Approval)**:
   * Daftar permintaan topup pending dengan gambar bukti transfer modal preview.
   * Tombol 1-klik *Approve* (saldo otomatis masuk via transaksi atomik) atau *Reject* (dengan catatan alasan).
4. **Pengaturan Global**:
   * Biaya generate default platform (contoh: Rp 100).
   * Rekening bank tujuan transfer deposit.

---

### 🔹 STEP 8: Dokumentasi API Interaktif (Developer Portal)
* Desain halaman *Read-mode* yang nyaman dengan dark theme untuk blok kode.
* **Fitur Dokumentasi**:
  1. **Quickstart Guide**: Penjelasan autentikasi header `X-API-KEY` & `X-API-SECRET`.
  2. **Code Examples Multi-Bahasa**: Tab cURL, PHP (Guzzle/cURL), Node.js (Axios/Fetch), dan Python.
  3. **Dokumentasi Endpoint**:
     * `POST /api/v1/qris/generate` (dengan opsi `qris_code: "spesifik"` vs `qris_code: "random"`).
     * `GET /api/v1/account/balance`.
     * `GET /api/v1/qris/list`.
     * `POST /api/v1/listener/pair`, `/api/v1/listener/heartbeat`, `/api/v1/listener/notify`.
  4. **Spesifikasi Webhook Callback**: Format JSON payload, verifikasi signature `X-WARIS-SIGNATURE`, dan contoh penanganan di sisi toko merchant.
  5. **Interactive API Playground**: Merchant dapat langsung mencoba menembak API dari browser menggunakan API key mereka.

---

### 🔹 STEP 9: Testing, Audit N+1, Keamanan & Production Polish
1. **Pest Feature Tests**:
   * Test generate QRIS dinamis (saldo cukup vs saldo kurang).
   * Test isolasi transaksi wallet (pencegahan saldo minus).
   * Test rotasi QRIS spesifik vs random.
   * Test webhook dispatching dengan signature yang valid.
2. **Audit Kinerja & N+1**:
   * Verifikasi log query untuk memastikan eager loading berjalan optimal.
3. **Pint Code Formatting**:
   * Menjalankan `vendor/bin/pint --format agent` untuk menjaga gaya kode sesuai standar Laravel.

---

### 🔹 STEP 10: Standardisasi Brand Titles, HP Pendamping & Cloudflare Tunnel Production

1. **Standardisasi Navigasi 4 Brand Titles**:
   * Mengelompokkan seluruh halaman Merchant & Admin ke dalam 4 Brand Title terstruktur:
     * **PEMBAYARAN**: Buat Tagihan (`/dashboard/invoices`), Link Bayar (`/dashboard/payment-links`), Transaksi (`/dashboard/transactions`), Analitik (`/dashboard/analytics`).
     * **QRIS & HP**: QRIS SAYA (`/dashboard/qris`), Hp Pendamping (`/dashboard/listeners`), Mutasi Masuk (`/dashboard/mutations`).
     * **SALDO & BIAYA**: Saldo Aktif (`/dashboard/billing`), Biaya & Cara Kerja (`/dashboard/pricing`).
     * **DEVELOPER**: Integrasi (`/dashboard/developer`), Dokumentasi API (`/docs`).
   * Sinkronisasi styling layout antara `AppLayout.tsx` (Merchant) dan `AdminLayout.tsx` (Admin).

2. **Ekosistem HP Pendamping (Android Companion App)**:
   * **Fungsi Utama**: *(HP Android yang membaca notifikasi dana masuk dari aplikasi bank/e-wallet dan melapor ke WARIS)*.
   * **Akses Unduhan**:
     * Menu **Hp Pendamping** di portal merchant (`/dashboard/listeners`).
     * Halaman panduan instalasi publik: `/download/companion`.
     * Direct binary download route: `/download/companion.apk`.
     * Web App / PWA installable: `/companion`.
   * **Mekanisme Pairing**:
     * 6-digit Mobile Code (e.g. `WRS-8921`) dengan TTL 15 menit.
     * Scan QR Code pairing langsung dari kamera HP kasir tanpa input password manual.
   * **Auto-Reconciliation Engine**:
     * HP membaca push notifikasi BCA, Mandiri, BRI, BNI, DANA, GoPay, OVO, ShopeePay.
     * Notifikasi diposting ke `/api/v1/listener/notify` dengan header `X-DEVICE-TOKEN`.
     * Server WARIS mencocokkan nominal dengan invoice/link bayar pending secara atomik (`lockForUpdate`), mengubah status menjadi `PAID`, dan mentrigger webhook real-time.
   * **Feed Mutasi Masuk**:
     * Menampilkan daftar mutasi bank secara transparan di `/dashboard/mutations` dengan chip bank visual dan status rekonsiliasi.

3. **Fitur Batalkan Transaksi Topup Saldo**:
   * Pada halaman `/dashboard/billing`, merchant dapat membatalkan tiket deposit QRIS yang belum dibayar jika ingin mengganti nominal.

4. **Konfigurasi Cloudflare Tunnel Production (`https://analisis.giradia.id/`)**:
   * `APP_URL=https://analisis.giradia.id`.
   * `bootstrap/app.php`: `$middleware->trustProxies(at: '*')`.
   * `app/Providers/AppServiceProvider.php`: `URL::forceScheme('https')` untuk mencegah mixed content dan infinite redirect loop.
   * `capacitor.config.ts`: disinkronkan ke server URL tunnel.

5. **Status Verifikasi Kualitas**:
   * ✅ **32 Pest Tests Passed** (170 assertions).
   * ✅ **Laravel Pint Code Formatter**: 0 style violations.
   * ✅ **Vite Production Build**: 64 chunks terkompilasi bersih tanpa error.


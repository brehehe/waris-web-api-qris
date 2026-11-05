# 🗄️ SPESIFIKASI ENTITY RELATIONSHIP DIAGRAM (ERD) & DESAIN DATABASE
## SISTEM WARIS (WEB API QRIS DYNAMIC GATEWAY)

> Dokumen ini mendeskripsikan secara mendalam rancangan basis data sistem **WARIS**, mencakup diagram relasi (ERD), kamus data terperinci, strategi pengindeksan, proteksi saldo atomik (*pessimistic locking*), modul **Android Notification Listener & Network Health Monitoring**, sistem **Webhook Callback**, skrip SQL DDL, dan *blueprint* migrasi Laravel.

---

## 1. Visual Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    USERS ||--o{ CUSTOMER_QRIS : "memiliki banyak QRIS"
    USERS ||--o{ API_KEYS : "memiliki banyak Kunci API"
    USERS ||--|| WALLETS : "memiliki 1 Dompet Saldo"
    USERS ||--o{ TOPUP_REQUESTS : "membuat permintaan Topup"
    USERS ||--o{ QRIS_GENERATIONS : "melakukan generate QR"
    USERS ||--o{ LISTENER_DEVICES : "mendaftarkan banyak HP Listener"
    USERS ||--o{ MERCHANT_WEBHOOKS : "mengatur endpoint webhook"
    
    WALLETS ||--o{ WALLET_TRANSACTIONS : "mencatat mutasi saldo"
    CUSTOMER_QRIS ||--o{ QRIS_GENERATIONS : "digunakan sebagai sumber QR"
    USERS ||--o{ TOPUP_REQUESTS : "admin memverifikasi (approved_by)"

    LISTENER_DEVICES ||--o{ LISTENER_NOTIFICATIONS : "menangkap notifikasi dana masuk"
    QRIS_GENERATIONS ||--o| LISTENER_NOTIFICATIONS : "dicocokkan (matched)"
    MERCHANT_WEBHOOKS ||--o{ WEBHOOK_DELIVERIES : "mencatat riwayat kirim webhook"
    QRIS_GENERATIONS ||--o{ WEBHOOK_DELIVERIES : "mentrigger webhook"

    USERS {
        bigint id PK
        string name
        string email UK
        string phone
        string password
        enum role "admin, customer"
        decimal custom_fee_per_generate "Nullable"
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }

    CUSTOMER_QRIS {
        bigint id PK
        bigint user_id FK
        string qris_code "e.g. QRS-BCA-01"
        string label
        text raw_static_payload
        string merchant_name
        string nmid
        string merchant_city
        string postal_code
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }

    API_KEYS {
        bigint id PK
        bigint user_id FK
        string name
        string api_key UK
        string api_secret_hash
        timestamp last_used_at
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }

    WALLETS {
        bigint id PK
        bigint user_id FK, UK
        decimal balance "default: 0.00"
        timestamp updated_at
    }

    WALLET_TRANSACTIONS {
        bigint id PK
        bigint wallet_id FK
        enum type "credit, debit, refund"
        decimal amount
        decimal balance_before
        decimal balance_after
        string reference_type
        bigint reference_id
        text description
        timestamp created_at
    }

    TOPUP_REQUESTS {
        bigint id PK
        string invoice_number UK
        bigint user_id FK
        decimal amount
        decimal unique_code
        decimal total_pay
        enum payment_method "qris, manual_transfer"
        string proof_file
        enum status "pending, approved, rejected, expired, cancelled"
        bigint approved_by_user_id FK
        text admin_notes
        timestamp paid_at
        timestamp created_at
        timestamp updated_at
    }

    QRIS_GENERATIONS {
        bigint id PK
        bigint user_id FK
        bigint customer_qris_id FK
        string reference_id UK
        string type "invoice, payment_link, api"
        text notes "Keterangan tagihan / item"
        decimal amount
        decimal fee_charged
        text dynamic_payload "Payload EMVCo Tag 54 Dinamis"
        string qr_image_path
        enum status "pending, paid, expired, cancelled"
        timestamp expires_at
        timestamp paid_at
        string ip_address
        string user_agent
        timestamp created_at
    }

    LISTENER_DEVICES {
        bigint id PK
        bigint user_id FK
        string device_name "e.g. HP Kasir Cabang 1"
        string pairing_code UK "6 chars code (e.g. WRS-8921)"
        string device_token UK "Token autentikasi HP"
        string device_model "e.g. Samsung Galaxy A54"
        string android_version
        boolean is_online "Status live monitoring"
        int battery_level "Persentase baterai HP"
        boolean is_charging
        string network_type "WIFI, 4G, 5G, NONE"
        int signal_dbm "Kekuatan sinyal radio"
        int ping_ms "Latensi jaringan ke server"
        timestamp last_heartbeat_at "Timestamp ping terakhir"
        json assigned_qris_codes "Array qris_code yang disimak"
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }

    LISTENER_NOTIFICATIONS {
        bigint id PK
        bigint listener_device_id FK
        string package_name "com.bca, com.bankmandiri.livin, etc"
        string bank_name "BCA, Mandiri, BRI, DANA, etc"
        decimal amount "Nominal uang masuk terdeteksi"
        string sender_info "Nama pengirim dana"
        text raw_text "Teks asli notifikasi push"
        bigint matched_generation_id FK "Nullable: ID Transaksi QRIS yang match"
        enum match_status "matched, unmatched, ignored"
        timestamp captured_at
        timestamp created_at
    }

    MERCHANT_WEBHOOKS {
        bigint id PK
        bigint user_id FK
        string webhook_url "URL endpoint toko merchant"
        string secret_key "Secret untuk HMAC-SHA256 signature"
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }

    WEBHOOK_DELIVERIES {
        bigint id PK
        bigint merchant_webhook_id FK
        bigint qris_generation_id FK
        text payload "JSON payload yang dikirim"
        int response_status "HTTP status code (e.g. 200, 500)"
        text response_body "Response dari server merchant"
        int attempt_count "Percobaan ke-X"
        enum delivery_status "success, failed, retrying"
        timestamp delivered_at
        timestamp created_at
    }

    SYSTEM_SETTINGS {
        string key PK
        text value
        string description
        timestamp updated_at
    }
```

---

## 2. Kamus Data & Spesifikasi Tabel Tambahan (Android Listener & Webhook)

### 2.1 Tabel `listener_devices` (Monitoring Jaringan & HP Kasir)
Menyimpan perangkat Android Listener yang dihubungkan oleh merchant untuk menyimak notifikasi dana masuk.
| Nama Kolom | Tipe Data | Nullable | Default | Keterangan |
| :--- | :--- | :---: | :---: | :--- |
| `id` | `BIGINT UNSIGNED` | NO | Auto | Primary Key |
| `user_id` | `BIGINT UNSIGNED` | NO | - | Foreign Key ke `users.id` (1 merchant bisa banyak device) |
| `device_name` | `VARCHAR(100)` | NO | - | Label nama HP (e.g. "HP Kasir Utama", "HP BCA Server") |
| `pairing_code` | `VARCHAR(10)` | NO | - | Kode pairing 6-karakter untuk koneksi awal dari web |
| `device_token` | `VARCHAR(64)` | NO | - | Token permanen autentikasi request HP ke backend |
| `device_model` | `VARCHAR(100)` | YES | NULL | Merk & tipe HP (e.g. "Xiaomi Redmi Note 12") |
| `android_version` | `VARCHAR(50)` | YES | NULL | Versi OS Android |
| `is_online` | `BOOLEAN` | NO | `FALSE` | Status koneksi real-time (Online/Offline) |
| `battery_level` | `TINYINT UNSIGNED` | YES | NULL | Level baterai HP (0 - 100) |
| `is_charging` | `BOOLEAN` | NO | `FALSE` | Status pengisian daya baterai |
| `network_type` | `VARCHAR(20)` | YES | NULL | Tipe koneksi: `WIFI`, `4G`, `5G`, `NONE` |
| `signal_dbm` | `SMALLINT` | YES | NULL | Kekuatan sinyal jaringan dalam dBm |
| `ping_ms` | `INT UNSIGNED` | YES | NULL | Latensi jaringan ke server (milidetik) |
| `last_heartbeat_at`| `TIMESTAMP` | YES | NULL | Timestamp ping heartbeat terakhir dari HP |
| `assigned_qris_codes`| `JSON` | YES | NULL | Array `qris_code` yang dipantau oleh perangkat ini |
| `is_active` | `BOOLEAN` | NO | `TRUE` | Saklar aktifkan/nonaktifkan listener |
| `created_at` | `TIMESTAMP` | YES | NULL | - |
| `updated_at` | `TIMESTAMP` | YES | NULL | - |

* **Index**:
  * `PRIMARY KEY (id)`
  * `UNIQUE KEY listener_devices_pairing_code_unique (pairing_code)`
  * `UNIQUE KEY listener_devices_device_token_unique (device_token)`
  * `INDEX listener_devices_user_status_idx (user_id, is_online)`
  * `FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE`

---

### 2.2 Tabel `listener_notifications`
Mencatat seluruh notifikasi push uang masuk yang ditangkap oleh aplikasi Android Listener.
| Nama Kolom | Tipe Data | Nullable | Default | Keterangan |
| :--- | :--- | :---: | :---: | :--- |
| `id` | `BIGINT UNSIGNED` | NO | Auto | Primary Key |
| `listener_device_id`| `BIGINT UNSIGNED` | NO | - | Foreign Key ke `listener_devices.id` |
| `package_name` | `VARCHAR(150)` | NO | - | Package ID app bank (e.g. `com.bca`, `com.bankmandiri.livin`) |
| `bank_name` | `VARCHAR(50)` | NO | - | Nama bank hasil ekstraksi (BCA, Mandiri, BRI, dll) |
| `amount` | `DECIMAL(12,2)` | NO | - | Nominal transfer uang masuk |
| `sender_info` | `VARCHAR(150)` | YES | NULL | Nama pengirim / keterangan mutasi |
| `raw_text` | `TEXT` | NO | - | Teks notifikasi push asli dari Android Notification |
| `matched_generation_id`| `BIGINT UNSIGNED`| YES | NULL | Foreign Key ke `qris_generations.id` jika transaksi cocok |
| `match_status` | `ENUM('matched','unmatched','ignored')` | NO | `'unmatched'` | Status rekonsiliasi otomatis |
| `captured_at` | `TIMESTAMP` | NO | - | Waktu notifikasi muncul di HP |
| `created_at` | `TIMESTAMP` | NO | CURRENT | Waktu notifikasi diterima di server WARIS |

* **Index**:
  * `PRIMARY KEY (id)`
  * `INDEX listener_notif_amount_idx (amount, match_status, created_at)`
  * `FOREIGN KEY (listener_device_id) REFERENCES listener_devices(id) ON DELETE CASCADE`
  * `FOREIGN KEY (matched_generation_id) REFERENCES qris_generations(id) ON DELETE SET NULL`

---

### 2.3 Tabel `merchant_webhooks` & `webhook_deliveries`
Mengelola pengiriman notifikasi pembayaran (*callback*) secara instan ke server toko merchant.
| Nama Kolom | Tipe Data | Nullable | Default | Keterangan |
| :--- | :--- | :---: | :---: | :--- |
| `id` | `BIGINT UNSIGNED` | NO | Auto | Primary Key |
| `user_id` | `BIGINT UNSIGNED` | NO | - | Foreign Key ke `users.id` |
| `webhook_url` | `VARCHAR(255)` | NO | - | URL endpoint HTTP POST merchant |
| `secret_key` | `VARCHAR(64)` | NO | - | Secret key untuk validasi tanda tangan HMAC-SHA256 |
| `is_active` | `BOOLEAN` | NO | `TRUE` | Status aktif |
| `created_at` | `TIMESTAMP` | YES | NULL | - |
| `updated_at` | `TIMESTAMP` | YES | NULL | - |

---

## 3. Logika Heartbeat & Telemetri Jaringan ("Pasti Ada Jaringannya")

Untuk menjamin aplikasi Android di HP kasir tidak mati atau kehilangan sinyal tanpa diketahui:
1. **Heartbeat Job di Android**: Berjalan setiap 30 detik via Background Foreground Service berprioritas tinggi (`PRIORITY_HIGH`).
2. **Scheduled Monitor di Server**: Laravel Scheduler menjalankan cronjob setiap menit:
   ```php
   // Menandai perangkat OFFLINE jika tidak mengirim heartbeat > 90 detik
   ListenerDevice::where('is_online', true)
       ->where('last_heartbeat_at', '<', now()->subSeconds(90))
       ->update(['is_online' => false]);
   ```
3. **Peringatan Merchant (Alert Trigger)**:
   * Jika perangkat kasir berubah status menjadi `OFFLINE`, kirim notifikasi darurat via WhatsApp ke nomor HP merchant: *"Peringatan WARIS: Perangkat HP Kasir Anda terputus dari jaringan! Mohon periksa koneksi internet HP."*

---

## 4. Skrip SQL DDL Tambahan (Listener & Webhooks)

```sql
-- 1. LISTENER DEVICES TABLE
CREATE TABLE `listener_devices` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    `user_id` BIGINT UNSIGNED NOT NULL,
    `device_name` VARCHAR(100) NOT NULL,
    `pairing_code` VARCHAR(10) NOT NULL UNIQUE,
    `device_token` VARCHAR(64) NOT NULL UNIQUE,
    `device_model` VARCHAR(100) NULL,
    `android_version` VARCHAR(50) NULL,
    `is_online` BOOLEAN NOT NULL DEFAULT FALSE,
    `battery_level` TINYINT UNSIGNED NULL,
    `is_charging` BOOLEAN NOT NULL DEFAULT FALSE,
    `network_type` VARCHAR(20) NULL,
    `signal_dbm` SMALLINT NULL,
    `ping_ms` INT UNSIGNED NULL,
    `last_heartbeat_at` TIMESTAMP NULL,
    `assigned_qris_codes` JSON NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT TRUE,
    `created_at` TIMESTAMP NULL,
    `updated_at` TIMESTAMP NULL,
    INDEX `idx_listener_user_online` (`user_id`, `is_online`),
    CONSTRAINT `fk_listener_devices_user_id` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. LISTENER NOTIFICATIONS TABLE
CREATE TABLE `listener_notifications` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    `listener_device_id` BIGINT UNSIGNED NOT NULL,
    `package_name` VARCHAR(150) NOT NULL,
    `bank_name` VARCHAR(50) NOT NULL,
    `amount` DECIMAL(12,2) NOT NULL,
    `sender_info` VARCHAR(150) NULL,
    `raw_text` TEXT NOT NULL,
    `matched_generation_id` BIGINT UNSIGNED NULL,
    `match_status` ENUM('matched', 'unmatched', 'ignored') NOT NULL DEFAULT 'unmatched',
    `captured_at` TIMESTAMP NOT NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX `idx_listener_match` (`amount`, `match_status`, `created_at`),
    CONSTRAINT `fk_listener_notif_device` FOREIGN KEY (`listener_device_id`) REFERENCES `listener_devices` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_listener_notif_gen` FOREIGN KEY (`matched_generation_id`) REFERENCES `qris_generations` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. MERCHANT WEBHOOKS TABLE
CREATE TABLE `merchant_webhooks` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    `user_id` BIGINT UNSIGNED NOT NULL,
    `webhook_url` VARCHAR(255) NOT NULL,
    `secret_key` VARCHAR(64) NOT NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT TRUE,
    `created_at` TIMESTAMP NULL,
    `updated_at` TIMESTAMP NULL,
    INDEX `idx_merchant_webhooks_user` (`user_id`),
    CONSTRAINT `fk_merchant_webhooks_user_id` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. WEBHOOK DELIVERIES TABLE
CREATE TABLE `webhook_deliveries` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    `merchant_webhook_id` BIGINT UNSIGNED NOT NULL,
    `qris_generation_id` BIGINT UNSIGNED NOT NULL,
    `payload` TEXT NOT NULL,
    `response_status` INT NULL,
    `response_body` TEXT NULL,
    `attempt_count` INT NOT NULL DEFAULT 1,
    `delivery_status` ENUM('success', 'failed', 'retrying') NOT NULL DEFAULT 'retrying',
    `delivered_at` TIMESTAMP NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX `idx_webhook_deliv_status` (`delivery_status`),
    CONSTRAINT `fk_webhook_deliv_wh` FOREIGN KEY (`merchant_webhook_id`) REFERENCES `merchant_webhooks` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_webhook_deliv_gen` FOREIGN KEY (`qris_generation_id`) REFERENCES `qris_generations` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

---

## 5. Blueprint File Migrasi Laravel Lengkap

1. `create_users_table.php` (dengan role & custom fee)
2. `create_customer_qris_table.php` (master QRIS & `qris_code`)
3. `create_api_keys_table.php` (autentikasi mesin ke mesin)
4. `create_wallets_table.php` & `create_wallet_transactions_table.php` (saldo prabayar atomik)
5. `create_topup_requests_table.php` (invoice & bukti transfer)
6. `create_qris_generations_table.php` (log transaksi QR dynamic)
7. `create_listener_devices_table.php` (perangkat HP Android & status jaringan live)
8. `create_listener_notifications_table.php` (notifikasi uang masuk yang ditangkap HP)
9. `create_merchant_webhooks_table.php` & `create_webhook_deliveries_table.php` (outgoing callback & retry)
10. `create_system_settings_table.php` (parameter global platform)

# Laravel Refactoring, Performance, Security, Data Encryption & Production Readiness

Rapikan, audit, refactor, dan tingkatkan project Laravel ini berdasarkan kondisi kode yang sudah ada. Targetkan aplikasi yang clean, maintainable, scalable, aman, efisien, dan siap production.

> [!IMPORTANT]
> **Jangan rewrite aplikasi. Audit terlebih dahulu, buat rencana, kemudian implementasikan perubahan secara bertahap.**

---

## 1. Architecture & Code Quality

- Buat Controller tipis (*skinny controllers*) dan pindahkan business logic ke Action atau Service sesuai kebutuhan.
- Rapikan struktur folder, namespace, naming, dependency, dan duplicate code.
- Gunakan Form Request, Policy, Gate, Enum, dan abstraction hanya jika diperlukan.
- Audit Model, Eloquent relationship, route, validation, authorization, middleware, dan exception handling.
- Hindari over-engineering, duplikasi logic, dan penambahan layer yang tidak diperlukan.
- Pertahankan struktur arsitektur dan teknologi existing selama masih layak digunakan.

---

## 2. Database & Performance Optimization

- Audit UUID, primary key, foreign key, relationship, migration, constraint, dan integritas data.
- Evaluasi indexing, composite index, unique constraint, query berat, serta kebutuhan indexing berdasarkan pola query aktual.
- Deteksi dan perbaiki N+1 query, lazy loading, over-fetching, duplicate query, query dalam loop, dan pagination yang tidak efisien.
- Gunakan eager loading, `withCount()`, `withExists()`, `withSum()`, aggregation, dan query builder secara tepat.
- Audit Soft Deletes, termasuk delete, restore, force delete, `withTrashed()`, dan `onlyTrashed()`.
- Periksa penggunaan transaksi database, concurrency, dan potensi race condition.
- Gunakan migration baru untuk perubahan database yang diperlukan. Jangan mengubah migration lama yang sudah digunakan di production atau merusak data existing.
- Hindari caching yang menyebabkan data tidak konsisten. Gunakan invalidasi cache yang tepat dan Redis jika memang diperlukan.

---

## 3. Transaction & Error Handling

- Gunakan `DB::transaction()` untuk operasi database yang harus berhasil atau gagal sebagai satu kesatuan.
- Pastikan exception menyebabkan rollback dan tidak menghasilkan partial data.
- Gunakan `try-catch` hanya jika diperlukan dan jangan mengabaikan exception.
- Terapkan logging aman, exception handling, dan response error sesuai mekanisme Laravel.
- Jangan menampilkan stack trace, SQL error, credential, atau informasi internal kepada user.
- Pastikan proses eksternal, pengiriman notifikasi, dan background job ditangani dengan tepat agar konsisten dengan transaksi database.

---

## 4. Redis, Queue & Background Jobs

- Audit kebutuhan Redis untuk cache, session, queue, dan rate limiting.
- Konfigurasikan Laravel Queue, worker, retry, timeout, backoff, dan failed jobs jika diperlukan.
- Pastikan Job aman terhadap retry, idempotent, dan tidak menyebabkan proses ganda.
- Gunakan `afterCommit` atau mekanisme after-commit yang sesuai untuk Job yang bergantung pada transaksi database.
- Evaluasi cache key, TTL, invalidasi cache, dan pemisahan data antar-user.
- Dokumentasikan konfigurasi, monitoring, dan deployment tanpa mengekspos secret.
- Jangan menambahkan Redis atau Queue hanya demi mengikuti tren jika belum dibutuhkan.

---

## 5. Laravel Reverb & Real-Time

- Audit kebutuhan real-time dan konfigurasi Laravel Reverb jika sesuai dengan project.
- Konfigurasikan broadcasting, event, listener, dan integrasi frontend berdasarkan stack existing.
- Pastikan private channel dan presence channel memiliki authorization yang benar.
- Lindungi secret, batasi origin sesuai kebutuhan, dan jangan mengekspos port internal secara sembarangan.
- Pastikan data yang dikirim melalui event tidak mengandung informasi sensitif yang tidak diperlukan.
- Pastikan kegagalan koneksi real-time tidak merusak proses bisnis utama.
- Jika Reverb belum dibutuhkan, dokumentasikan hasil audit tanpa memaksakan instalasi.

---

## 6. Security Audit

Audit dan perbaiki kerentanan yang ditemukan, termasuk:

- Authentication, authorization, Policy/Gate, role, permission, dan middleware.
- SQL injection, XSS, CSRF, IDOR, mass assignment, serta insecure direct object access.
- Validasi input, file upload, session, cookie, password hashing, dan rate limiting.
- CORS, security headers, HTTPS, dan konfigurasi reverse proxy.
- Proteksi `.env`, credential, API key, log, error response, dan file sensitif.
- Dependency vulnerability, konfigurasi debug, permission file, serta endpoint sensitif.
- Pembatasan akses data berdasarkan kepemilikan, role, dan permission, termasuk API, export, Queue Job, dan broadcasting channel.
- Pastikan perubahan tidak melemahkan authorization atau membuka akses data antar-user.

> [!NOTE]
> Gunakan mekanisme keamanan bawaan Laravel terlebih dahulu. Tambahkan dependency hanya jika benar-benar diperlukan. Dokumentasikan risiko yang belum dapat diselesaikan atau diverifikasi.

---

## 7. Data Encryption & Sensitive Information Protection

Audit dan lindungi data rahasia yang disimpan, diproses, dikirim, ditampilkan, atau dicadangkan oleh aplikasi.

### 7.1 Identifikasi Data Sensitif
- Identifikasi kolom dan alur data sensitif pada Model, migration, database, API, log, cache, session, file storage, Queue Job, dan integrasi eksternal.
- Prioritaskan NIK, nomor KK, nomor SIM, nomor identitas, data pribadi, informasi rekening, data keuangan, token, API secret, credential integrasi, serta informasi bisnis rahasia sesuai kebutuhan aplikasi.
- Klasifikasikan data berdasarkan tingkat sensitivitas dan kebutuhan penggunaannya. Jangan mengenkripsi semua kolom secara membabi buta.

### 7.2 Implementasi Enkripsi dan Hashing
- Gunakan enkripsi bawaan Laravel seperti `Crypt` atau encrypted Eloquent casts jika sesuai dengan kebutuhan.
- Gunakan enkripsi terautentikasi melalui mekanisme kriptografi yang teruji untuk data rahasia yang harus dapat dibaca kembali.
- Gunakan hashing password Laravel untuk password. Jangan mengenkripsi password dengan mekanisme yang dapat dibalik.
- Gunakan keyed hash/HMAC atau blind index hanya jika dibutuhkan untuk pencarian atau verifikasi data sensitif, dengan mempertimbangkan risiko kebocoran pola dan duplikasi nilai.
- Jangan membuat algoritma kriptografi sendiri atau menggunakan algoritma yang sudah usang.
- Pastikan data sensitif tidak tersimpan sebagai plaintext tanpa perlindungan yang sesuai di database, log, cache, session, file sementara, dan backup.

### 7.3 Key Management
- Jangan menanamkan encryption key, `APP_KEY`, API key, atau secret di source code maupun repository Git.
- Kelola key melalui environment atau secret manager yang sesuai dengan infrastruktur existing.
- Batasi akses key berdasarkan prinsip least privilege.
- Jangan mengganti `APP_KEY` sembarangan karena dapat menyebabkan data terenkripsi existing tidak dapat dibaca.
- Rancang rotasi key dan re-enkripsi data secara terkontrol jika diperlukan.
- Jangan pernah menampilkan key atau secret dalam laporan audit.

### 7.4 Database, API, dan Akses Data
- Evaluasi dampak enkripsi terhadap pencarian, filtering, sorting, indexing, unique constraint, relasi, dan integritas database.
- Jangan mengasumsikan kolom terenkripsi dapat digunakan untuk pencarian `LIKE`, range query, atau query biasa.
- Terapkan masking pada UI dan API response sesuai role, permission, dan kebutuhan bisnis.
- Jangan mengekspos plaintext melalui log, exception, API Resource, export, URL query parameter, analytics, atau broadcasting event.
- Lindungi file sensitif melalui validasi, authorization, pembatasan download, dan kontrol akses storage.
- Gunakan HTTPS/TLS untuk data saat transit serta enkripsi disk, storage, database, dan backup sesuai kemampuan infrastruktur.
- Terapkan audit trail untuk akses atau perubahan data sensitif jika diperlukan, tanpa mencatat nilai rahasianya.

### 7.5 Migrasi dan Verifikasi
- Gunakan migration baru dan strategi migrasi bertahap untuk data existing.
- Pertahankan kompatibilitas aplikasi selama proses transisi serta sediakan rencana rollback yang telah diuji.
- Jangan menjalankan enkripsi massal pada production tanpa backup terverifikasi, pengujian, pemeriksaan dampak, dan persetujuan yang diperlukan.
- Tambahkan test untuk memastikan ciphertext tersimpan di database, proses dekripsi berjalan sesuai kebutuhan, authorization benar, dan plaintext tidak bocor melalui API maupun log.
- Dokumentasikan data yang dilindungi, metode enkripsi, kebutuhan pencarian, pengelolaan key, proses rotasi, dan risiko tersisa.

> [!IMPORTANT]
> **Prinsip Utama:** Enkripsi tidak menggantikan authorization, masking, atau pengamanan key. Terapkan perlindungan menyeluruh berdasarkan sensitivitas data dan kebutuhan aplikasi.

---

## 8. Environment & Production Readiness

- Audit `.env.example`, konfigurasi database, cache, session, queue, broadcasting, mail, dan storage.
- Pastikan secret tidak masuk Git. Dokumentasikan environment variables yang diperlukan tanpa nilai rahasia.
- Periksa konfigurasi production, `APP_DEBUG`, HTTPS, permission file, log rotation, dan penanganan error.
- Sesuaikan worker, scheduler, Redis, dan Reverb dengan infrastruktur existing.
- Ikuti konfigurasi Docker, Supervisor, systemd, dan Nginx yang sudah digunakan.
- Audit backup dan pemulihan data, termasuk perlindungan backup yang berisi informasi sensitif.
- Jangan menjalankan migrasi destruktif, menghapus data, atau merestart service production tanpa memeriksa dampak dan persetujuan yang diperlukan.

---

## 9. Testing & Verification

- Jalankan test yang tersedia dan tambahkan test untuk perubahan penting.
- Periksa CRUD, authorization, validation, UUID, relationship, Soft Deletes, transaksi, rollback, dan integritas data.
- Verifikasi N+1 query, pagination, indexing, serta performa query yang relevan.
- Uji Redis, Queue, Reverb, dan security jika fitur tersebut digunakan.
- Uji enkripsi/dekripsi, masking, akses data sensitif, migrasi data existing, serta perlindungan terhadap kebocoran plaintext.
- Jalankan formatter dan static analysis jika tool tersedia.
- Laporkan test yang berhasil, gagal, atau belum dijalankan secara jujur. Jangan mengklaim hasil yang belum diverifikasi.

---

## 10. Implementation Rules & Constraints

- Audit kode dan pahami dependency sebelum melakukan perubahan.
- Implementasikan perbaikan secara langsung pada project jika akses tersedia. Jangan berhenti pada analisis atau contoh kode saja.
- Prioritaskan masalah berdasarkan tingkat risiko dan dampak bisnis.
- Pertahankan fitur, UI/UX, business rules, route, API request/response, permission, dan behavior existing.
- Jangan mengganti framework, stack, atau arsitektur besar tanpa alasan teknis yang kuat.
- Jangan menambahkan package jika kemampuan bawaan Laravel atau dependency existing sudah memadai.
- Jangan membuat Seeder, factory, dummy data, atau data awal baru sebagai bagian dari refactoring.
- Jangan menghapus file, route, tabel, kolom, atau fitur sebelum memastikan dependency dan dampaknya.
- Jangan mengubah `.env` atau mengekspos secret. Perbarui `.env.example` jika konfigurasi baru diperlukan.
- Hindari over-engineering dan jangan menebak kebutuhan bisnis.
- Jika perubahan berisiko, tidak dapat diverifikasi, atau membutuhkan keputusan bisnis, dokumentasikan masalah dan batasannya.

---

## 11. Workflow

Ikuti proses secara bertahap:

```mermaid
flowchart LR
    A[1. Audit] --> B[2. Identifikasi Masalah]
    B --> C[3. Prioritas Risiko]
    C --> D[4. Rencana]
    D --> E[5. Implementasi]
    E --> F[6. Testing]
    F --> G[7. Final Audit]
```

> Jangan langsung mengubah seluruh project. Telusuri dependency dan penggunaan kode terlebih dahulu. Terapkan perubahan secara terukur, verifikasi setiap perubahan penting, dan pastikan kompatibilitas dengan aplikasi existing.

---

## 12. Final Report

Setelah pekerjaan selesai, laporkan:

- Ringkasan hasil audit dan perubahan.
- Struktur dan file yang diubah.
- Controller, Action, Service, Model, dan business logic yang direfactor.
- Hasil audit UUID, relationship, indexing, Soft Deletes, N+1, dan query database.
- Status Redis, Queue, Reverb, dan security.
- Data sensitif yang diidentifikasi, strategi enkripsi yang diterapkan, pengelolaan key, masking, serta hasil pengujian.
- Test yang berhasil, gagal, atau belum dijalankan.
- Environment variables dan langkah deployment yang diperlukan.
- Migration atau perubahan database beserta dampak dan langkah rollback.
- Risiko tersisa, batasan implementasi, dan technical debt.

> [!CAUTION]
> **Aturan Utama:** Pertahankan fitur, UI/UX, business rules, route, API response, permission, dan behavior existing. Jangan melakukan rewrite sembarangan, jangan membuat Seeder, jangan merusak data existing, dan jangan mengklaim perbaikan yang belum diverifikasi.

---

## 13. Audit Keamanan & Produksi: Cloudflare Tunnel, HP Pendamping & Public Payment Links

### 13.1 Konfigurasi Reverse Proxy & Cloudflare Tunnel
Aplikasi diakses melalui domain publik **`https://analisis.giradia.id/`** yang dialirkan melalui Cloudflare Tunnel (`cloudflared`). Standar konfigurasi produksi yang wajib diterapkan:

1. **Trusted Proxies di `bootstrap/app.php`**:
   ```php
   ->withMiddleware(function (Middleware $middleware): void {
       $middleware->trustProxies(at: '*');
   })
   ```
   Menjamin `Request::ip()` membaca header asli `CF-Connecting-IP` untuk pencatatan audit log transaksi dan rate limiting.
2. **Paksa Skema HTTPS di `app/Providers/AppServiceProvider.php`**:
   ```php
   if (str_starts_with(config('app.url'), 'https://') || request()->header('X-Forwarded-Proto') === 'https') {
       \Illuminate\Support\Facades\URL::forceScheme('https');
   }
   ```
   Mencegah *Mixed Content Warning* pada aset CSS/JS Vite dan mencegah *Infinite Redirect Loops* antara Cloudflare SSL Flex/Full dan web server lokal.

### 13.2 Keamanan Endpoint Publik Link Bayar (`/pay/{reference}`)
1. **Pencegahan IDOR (Insecure Direct Object Reference)**:
   * Menggunakan format referensi acak terproteksi (e.g. `PAY-1793845-XXXX`) bukan ID sekuensial auto-increment database.
2. **Rate Limiting Polling**:
   * Endpoint `/pay/{reference}/status` diproteksi dengan rate limiter (maksimal 60 request/menit per IP) untuk mencegah penyerang membombardir status transaksi.
3. **Sanitasi XSS**:
   * Catatan pesanan (*notes*) dan nama merchant disanitasi sebelum di-render ke antarmuka React Inertia.

### 13.3 Keamanan Pengiriman File APK HP Pendamping (`/download/companion.apk`)
1. **Pencegahan Path Traversal**:
   * Pengiriman file APK menggunakan path absolut terkontrol (`public_path('downloads/WARIS-Companion-v1.2.0.apk')`) tanpa parameter direktori dinamis dari input user.
2. **MIME Type & Headers**:
   * Mengirim header `Content-Type: application/vnd.android.package-archive` dan `Content-Disposition: attachment; filename="WARIS-Companion-v1.2.0.apk"`.

### 13.4 Keamanan Pairing & Autentikasi HP Pendamping
1. **Expiry Window Pairing Code**:
   * Kode pairing 6-digit (e.g. `WRS-8921`) otomatis hangus setelah 15 menit jika belum di-pair oleh HP kasir.
2. **Device Token Cryptographic Random**:
   * Token autentikasi perangkat diterbitkan menggunakan string acak 60 karakter (`Str::random(60)`) dan divalidasi via header `X-DEVICE-TOKEN` pada setiap panggilan `/heartbeat` dan `/notify`.
3. **Atomic Mutex pada Auto-Reconciliation**:
   * Ketika notifikasi uang masuk diterima dari HP Pendamping, proses pencocokan invoice pending dijalankan dalam blok `DB::transaction()` dengan pessimistic locking `lockForUpdate()` agar tidak terjadi double-settlement.


# Prompt — Build Complete UI Components Library

Buat dan kumpulkan **reusable UI Components Library** berdasarkan referensi desain resmi **Tailwind Plus UI Blocks** (https://tailwindcss.com/plus/ui-blocks).

---

## 🛠️ Tech Stack & Konvensi
- **Framework & Runtime**: React 18+ & TypeScript
- **Styling**: Tailwind CSS (Tailwind v3 / v4 utility-first)
- **Fullstack Bridge**: Laravel 12/13 + Inertia.js
- **Micro-Interactions & Animation**: Framer Motion (digunakan seperlunya untuk transisi halus: dropdown, modal, drawer, tab indicator, toast notification)
- **Icons**: Lucide React / Heroicons

---

## 📦 Kategori Components

```mermaid
mindmap
  root((UI Components Library))
    Elements
      Button
      Badge
      Avatar
      Dropdown
      Button Group
    Forms
      Input
      Select
      Combobox
      Checkbox
      Radio
      Toggle
      Textarea
      Form Layout
    Navigation
      Navbar
      Sidebar
      Tabs
      Breadcrumb
      Pagination
      Command Palette
    Data Display
      Table
      Description List
      Stats
      Calendar
      Stacked List
      Grid List
      Feed
    Feedback
      Alert
      Notification / Toast
      Empty State
      Loading State / Skeleton
    Overlays
      Modal
      Dialog
      Drawer
      Popover
    Layout
      Container
      Card
      Divider
      Section
      Grid
    Headings
      Page Heading
      Section Heading
      Card Heading
    Marketing
      Hero
      Features
      Pricing
      Testimonials
      FAQ
      CTA
      Footer
    Ecommerce
      Product Card
      Product List
      Product Overview
      Cart
      Checkout
      Order Summary
```

### 1. Elements
* **Button**: Variasi variant (`primary`, `secondary`, `outline`, `ghost`, `danger`), ukuran (`xs`, `sm`, `md`, `lg`, `xl`), icon slot (kiri/kanan), loading spinner state, disabled state.
* **Badge**: Status indicators (`default`, `success`, `warning`, `danger`, `info`), ukuran, dot indicator, dismissible badge.
* **Avatar**: Single avatar (gambar/inisial/fallback), status dot online/offline, avatar group (*stacked*).
* **Dropdown**: Menu popover, trigger button, menu items, header, dividers, support shortcut keys.
* **Button Group**: Sekelompok button yang tersambung rapi secara horizontal atau vertikal.

### 2. Forms
* **Input**: Text, email, password (dengan toggle visibility), number, search dengan icon, prefix/suffix addon, error state, helper text.
* **Select**: Native select & custom styled select.
* **Combobox / Autocomplete**: Input pencarian dengan dropdown filterable options.
* **Checkbox**: Single checkbox, checkbox list, indeterminate state, card checkbox.
* **Radio**: Radio group, custom radio cards (cocok untuk memilih paket/metode pembayaran).
* **Toggle / Switch**: On/off toggle switch dengan label dan deskripsi.
* **Textarea**: Auto-resize, character count counter, error state.
* **Form Layout**: Form section, grid 2/3 kolom, fieldset, label + required asterisks, inline error message.

### 3. Navigation
* **Navbar**: Top header navigation, responsive mobile hamburger drawer, user profile dropdown, notification trigger.
* **Sidebar**: Collapsible sidebar, navigation link dengan active state indikator, badge counter, sub-menu grouping.
* **Tabs**: Underline tabs, pill tabs, bar tabs dengan animasi transisi Framer Motion.
* **Breadcrumb**: Path navigation dengan pemisah chevron/slash, semantic `aria-label="Breadcrumb"`.
* **Pagination**: Previous/Next buttons, page number list, jump to page, total items counter.
* **Command Palette (Cmd+K)**: Quick search popup modal untuk navigasi dan aksi cepat aplikasi.

### 4. Data Display
* **Table**: Responsive data table, sortable column header, striped row, hoverable row, empty state, action buttons slot.
* **Description List**: Key-value detail tampilan data (2-column layout untuk detail transaksi atau profil merchant).
* **Stats**: Metric cards (Total Saldo, Total Generate QR, Revenue Fee) lengkap dengan tren persentase naik/turun dan icon.
* **Calendar**: Datepicker input, mini calendar view.
* **Stacked List**: List item bertumpuk dengan metadata, timestamp, dan avatar.
* **Grid List**: Card-based grid list dengan filter.
* **Feed**: Timeline aktivitas audit log atau riwayat transaksi generate QR.

### 5. Feedback
* **Alert**: Banner pemberitahuan inline (`info`, `success`, `warning`, `danger`) dengan tombol dismiss.
* **Notification / Toast**: Floating toast notification di sudut layar dengan auto-dismiss timer.
* **Empty State**: Ilustrasi/icon, judul, deskripsi, dan tombol CTA ketika data belum ada (contoh: Belum ada QRIS terdaftar).
* **Loading State / Skeleton**: Skeleton loader placeholder untuk text, card, tabel, dan avatar saat data dimuat.

### 6. Overlays
* **Modal**: Backdrop overlay, modal container (ukuran: `sm`, `md`, `lg`, `xl`, `full`), header, body, footer actions, animasi enter/exit.
* **Dialog**: Alert confirmation dialog (Konfirmasi Hapus, Konfirmasi Topup Approval) dengan tombol Batal dan Konfirmasi.
* **Drawer / Slide-over**: Panel samping yang meluncur dari kanan atau kiri layar untuk filter atau detail panel.
* **Popover**: Floating bubble info saat hover atau click.

### 7. Layout
* **Container**: Max-width wrapper (`sm`, `md`, `lg`, `xl`, `7xl`, `full`) dengan padding horizontal responsif.
* **Card**: Card container dengan variasi `bordered`, `elevated` (shadow), header, body, dan footer slots.
* **Divider**: Garis pemisah horizontal/vertikal, opsi dengan label text di tengah (*divider with title*).
* **Section**: Section wrapper dengan padding vertikal terstandarisasi.
* **Grid**: Responsive grid system (1 s/d 12 kolom) dengan gap terukur.

### 8. Headings
* **Page Heading**: Judul halaman dashboard utama, subtitle, breadcrumb, dan action buttons di kanan.
* **Section Heading**: Pemisah antar seksi dalam satu halaman.
* **Card Heading**: Header internal dalam card dengan opsi filter/tab kecil.

### 9. Marketing (Compro / Landing Page)
* **Hero**: Banner pembuka dengan headline kuat, sub-headline, double CTA buttons, dan preview mockup aplikasi / interactive demo QRIS.
* **Features**: Grid fitur unggulan dengan icon modern, judul, dan penjelasan ringkas.
* **Pricing**: Tabel komparasi paket / pricing tiers (Pay-as-you-go flat fee) dengan checklist fitur.
* **Testimonials**: Grid atau slider ulasan pengguna/merchant.
* **FAQ**: Accordion interaktif untuk pertanyaan umum seputar biaya, integrasi API, dan cara kerja QRIS dinamis.
* **CTA (Call to Action)**: Banner ajakan registrasi di bagian bawah halaman.
* **Footer**: Navigasi footer lengkap, copyright, social media links, dan badge legalitas/keamanan.

### 10. Ecommerce / Checkout Flow
* **Product Card**: Card produk untuk katalog merchant (gambar, judul, harga, badge promo).
* **Product List & Overview**: Tampilan daftar dan detail produk.
* **Cart & Checkout**: Formulir checkout belanja, ringkasan pesanan (*Order Summary*), dan slot pembayaran QRIS Dinamis WARIS.

### 11. Domain-Specific Fintech Components (WARIS Specialized Blocks)
* **`InvoiceCreatorCard` (`Merchant/Invoices/Create.tsx`)**:
  * Komponen kasir pembuat tagihan QRIS dinamis.
  * Input nominal dengan auto-format Rupiah, pemilihan multi-QRIS tujuan, validasi kecukupan saldo deposit fee, dan generator instan Tag 54 dengan live SVG viewfinder & countdown timer 15 menit.
* **`PaymentLinkBuilder` (`Merchant/PaymentLinks.tsx`)**:
  * Generator link bayar publik shareable (`/pay/{reference}`).
  * Tombol 1-klik salin URL, tombol buka tab baru, dan tombol unduh barcode QRIS PNG untuk cetak banner meja kasir.
* **`PublicPayCheckout` (`Public/Pay.tsx`)**:
  * Halaman kasir mandiri pelanggan (mobile-responsive).
  * Menampilkan barcode QRIS dinamis beresolusi tinggi, nominal terkunci (Tag 54) yang tidak bisa salah ketik, timer countdown kedaluwarsa, instruksi bayar per bank, dan transisi sukses otomatis via auto-polling.
* **`CompanionPairingCard` & `DownloadGuide` (`Merchant/Listeners.tsx` & `Companion/Download.tsx`)**:
  * Kartu telemetri HP Pendamping dengan status "Pasti Ada Jaringannya" (Sinyal dBm, Baterai, Ping ms).
  * Tombol unduh APK Android langsung (`/download/companion.apk`).
  * Modal pairing instan dengan kode 6-karakter mobile code dan QR code pairing untuk di-scan oleh kamera HP Android kasir.
* **`MutationFeedTable` (`Merchant/Mutations.tsx`)**:
  * Tabel audit real-time mutasi uang masuk dari push notification bank/e-wallet.
  * Badge bank berkarakter unik (BCA Blue, Mandiri Gold, BRI Blue, GoPay Green, DANA Cyan), rincian teks mentah (*raw payload*), dan status pencocokan (*Matched* vs *Unmatched*).
* **`FeeVsMdrCalculator` (`Merchant/Pricing.tsx`)**:
  * Slider interaktif simulasi perbandingan penghematan biaya WARIS Flat-Fee Rp 100 vs Potongan MDR 0.7% bank konvensional.

---

## 📋 Ketentuan Pengembangan & Best Practices

1. **Audit Terlebih Dahulu**:
   * Periksa komponen yang sudah ada di dalam `resources/js/Components/` sebelum membuat komponen baru untuk mencegah duplikasi.
2. **Reusable & Modular**:
   * Setiap komponen harus independen, menerima props yang eksplisit dengan TypeScript interfaces / types, dan mudah dikomposisikan (*composition over inheritance*).
3. **Accessibility (a11y)**:
   * Menggunakan semantic HTML (`<button>`, `<dialog>`, `<nav>`, `<aside>`).
   * Mendukung navigasi keyboard (`Tab`, `Escape`, `Arrow keys`, `Enter`, `Space`).
   * Menambahkan atribut ARIA yang tepat (`aria-expanded`, `aria-haspopup`, `aria-hidden`, `aria-describedby`).
4. **Desain Bersih & Konsisten**:
   * Mengikuti hierarki visual, kontras warna yang ramah mata (*WCAG compliance*), tipografi presisi, dan transisi halus.
   * Hindari desain yang berlebihan (*over-styled*), pertahankan estetika modern, minimalis, dan berkelas.
5. **Separation of Concerns**:
   * Pisahkan direktori:
     * `resources/js/Components/Elements/` (UI Primitives)
     * `resources/js/Components/Forms/`
     * `resources/js/Components/Navigation/`
     * `resources/js/Components/Overlays/`
     * `resources/js/Components/Marketing/`
     * `resources/js/Pages/` (Page-specific layouts)
6. **Integrasi Inertia.js**:
   * Komponen navigasi (Link, Button) harus kompatibel dengan `@inertiajs/react` `<Link />`.
7. **Ketentuan Lisensi Tailwind Plus**:
   * Gunakan source code Tailwind Plus hanya jika tersedia dan pengguna memiliki hak lisensi yang sesuai.
   * Jika tidak, implementasikan komponen orisinal berkualitas tinggi berdasarkan pola desain umum tanpa menyalin source code berlisensi secara langsung.
8. **Dokumentasi & Typing**:
   * Sertakan contoh penggunaan props dan TypeScript interface yang lengkap di setiap komponen.
9. **Verifikasi**:
   * Setiap komponen yang dibuat wajib lolos uji type-checking (`tsc --noEmit`) dan build test (`npm run build`).


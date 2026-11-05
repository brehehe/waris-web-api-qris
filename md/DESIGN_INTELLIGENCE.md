# 🎨 DESIGN INTELLIGENCE & SYSTEM SETUP
## WARIS (WEB API QRIS DYNAMIC GATEWAY)

> Dokumen ini merupakan panduan terpadu (*Master Design System & Standard Operating Procedure*) yang mengintegrasikan **7 Pilar Design Intelligence** untuk membangun antarmuka web berkelas tinggi, fungsional, berkarakter unik (*out-of-distribution craft*), dan siap produksi berdasarkan **Identitas Brand Resmi WARIS**.

---

## 🏛️ Tujuh Pilar Design Intelligence WARIS (Status: Terpasang di Proyek)

```mermaid
graph TD
    DI[Design Intelligence WARIS]
    DI --> P1[1. UI/UX Pro Max]
    DI --> P2[2. Frontend Design]
    DI --> P3[3. Impeccable]
    DI --> P4[4. Baseline UI]
    DI --> P5[5. Theme Factory & Tokens]
    DI --> P6[6. Brand Guidelines Resmi]
    DI --> P7[7. Framer Motion]

    P1 -.->|Pola Desain Fintech| BUILD[Komponen UI & Halaman]
    P2 -.->|Karakter Unik Non-Template| BUILD
    P3 -.->|Surface Modes: Persuade/Operate/Read| BUILD
    P4 -.->|Anti-Slop & Standar Aksesibilitas| BUILD
    P5 -.->|Color Tokens & Dark/Light Mode| BUILD
    P6 -.->|Identitas Brand Ungu Neon WARIS| BUILD
    P7 -.->|Animasi Mikro Presisi| BUILD
```

| Skill / Intelligence Engine | Lokasi Instalasi Lokal Proyek | Status |
| :--- | :--- | :---: |
| **UI/UX Pro Max** | `.agents/skills/ui-ux-pro-max/` | ✅ **Installed** |
| **Frontend Design** | `.agents/skills/frontend-design/` | ✅ **Installed** |
| **Impeccable** | `.agents/skills/impeccable/` | ✅ **Installed** |
| **Baseline UI** | `.agents/skills/baseline-ui/` | ✅ **Installed** |
| **Framer Motion** | `.agents/skills/framer-motion/` | ✅ **Installed** |
| **Web Design Guidelines** | `.agents/skills/web-design-guidelines/` | ✅ **Installed** |
| **Tailwind Development** | `.agents/skills/tailwindcss-development/` | ✅ **Installed** |
| **Laravel Best Practices** | `.agents/skills/laravel-best-practices/` | ✅ **Installed** |

---

## 1. UI/UX Pro Max (Fintech Intelligence)

Berdasarkan analisis domain **Fintech Developer SaaS & Payment Gateway**:
* **Rekomendasi Pola**: *Enterprise Gateway*
  * Conversion Pattern: Live demo simulator konversi QRIS statis, tabel komparasi biaya transparan, trust indicators (ASPI / EMVCo standard compliance), logo carousel perbankan/e-wallet yang didukung (BCA, Mandiri, BRI, BNI, GoPay, DANA, ShopeePay, OVO).
  * Navigation: Header ringkas dengan primary CTA *"Daftar Merchant"* dan secondary link *"Dokumentasi API"*.
* **Gaya Visual (Style)**: *Electric Purple Glassmorphism & Midnight Obsidian*
  * Efek: Latar belakang gelap midnight obsidian (`#0B0720`) dengan frosted glass pada card dan navbar (`backdrop-blur-md bg-purple-950/40 border border-purple-500/20`), dan elevasi cahaya ungu neon melengkung (*curved neon light reflection*).
* **Anti-Patterns yang Wajib Dihindari**:
  * ❌ Menampilkan layout monokrom pucat tanpa indikator status transaksi yang jelas.
  * ❌ Menggunakan emoji sebagai icon antarmuka (wajib gunakan SVG dari Lucide React).
  * ❌ Hilangnya indikator `cursor-pointer` pada elemen interaktif.

---

## 2. Frontend Design (Distinctive & Opinionated Craft)

* **Menghindari Jebakan AI-Generated Tells**:
  * ❌ Tidak menggunakan warna default klise: latar warm-cream `#F4F1EA` dengan aksen terracotta `#D97757`.
  * ❌ Tidak menggunakan template label huruf kapital berjarak renggang (`TRACKED-OUT ALL CAPS`) di atas setiap heading.
  * ❌ Tidak menggunakan kartu SaaS generic identik dengan border-radius seragam tanpa hierarki visual.
  * ❌ Tidak menyematkan panah `→` di akhir setiap tombol secara seragam.
* **Pendekatan WARIS**:
  * **Tipografi Berkarakter**: Perpaduan **Space Grotesk / Outfit** (display & numbers: modern, geometris, futuristic tech) dan **DM Sans** (body text: sangat nyaman dibaca untuk data angka/keuangan).
  * **Batas Panjang Kalimat**: Maksimal 75-80 karakter per baris untuk kenyamanan mata.
  * **Keberanian Terukur (*Spend boldness in one place*)**: Pada Landing Page Compro, titik fokus utama adalah **Interactive Live QRIS Simulator** yang berfungsi nyata di layar pertama. Bagian sekelilingnya dibuat tenang, rapi, dan terdisiplin.

---

## 3. Impeccable (Surface Modes & Craft Floor)

Setiap tampilan dalam sistem WARIS dikelompokkan ke dalam mode yang tepat sesuai tujuan pengguna:

| Surface Mode | Halaman Target | Fokus Utama Desain |
| :--- | :--- | :--- |
| **Persuade** | Web Compro (Landing Page, Pricing, Features) | Menghasilkan konversi registrasi merchant; visual percaya diri dengan aksen ungu neon khas WARIS, interaktif, bukti kalkulator penghematan biaya. |
| **Operate** | Merchant Dashboard & Admin Panel | Kecepatan kerja, kepadatan informasi yang optimal, scanability data mutasi saldo, kejelasan tabel QRIS, live telemetri Android Listener, dan tombol aksi cepat. |
| **Read** | Interactive API Documentation | Struktur hierarki jelas, sintaks highlighter rapi, tombol satu-klik salin (*Copy cURL*), dan playground pengujian langsung. |

### Craft Floor (Standar Kualitas Mutlak):
1. **Interactive States**: Setiap tombol dan tautan wajib memiliki status `:hover`, `:active`, `:focus-visible`, dan `:disabled`.
2. **Keyboard Navigation**: Seluruh modal, dropdown, dan input form dapat dioperasikan penuh dengan tombol keyboard (`Tab`, `Escape`, `Enter`).
3. **Responsive Consistency**: Teruji rapi pada resolusi 375px (Mobile), 768px (Tablet), 1024px (Laptop), dan 1440px (Desktop Wide).

---

## 4. Baseline UI (Anti-Slop Constraints)

Standar pengkodean untuk menjaga kode antarmuka tetap bersih dan kokoh:

1. **Utility `cn` Wajib Digunakan**:
   * Seluruh penggabungan class Tailwind dinamis wajib menggunakan fungsi `cn()` (`clsx` + `tailwind-merge`) yang telah disiapkan di `resources/js/lib/utils.ts`.
2. **Layout & Viewport**:
   * ❌ Dilarang menggunakan `h-screen`.
   * ✅ Wajib menggunakan **`h-dvh`** (*dynamic viewport height*) untuk mencegah layout terpotong address bar di browser mobile (iOS Safari / Chrome Mobile).
   * ✅ Hormati `safe-area-inset` untuk navbar atau action bar melayang.
3. **Form & Interaksi**:
   * ❌ Dilarang memblokir fungsi *paste* pada input string QRIS atau API Key.
   * ✅ Tampilkan pesan error validasi tepat di bawah field input yang bermasalah.
   * ✅ Gunakan dialog konfirmasi (`AlertDialog`) untuk aksi krusial seperti *Revoke API Key*, *Hapus QRIS*, atau *Reject Topup*.
4. **Loading States**:
   * Gunakan *Structural Skeleton Loader* yang menyerupai bentuk asli komponen (bukan spinner melayang di tengah layar).

---

## 5. Theme Factory & Design Tokens (Sesuai Logo Resmi WARIS)

Warna resmi diekstraksi langsung dari logo resmi **WARIS (WEB API QRIS)**:

```mermaid
graph LR
    A["Midnight Obsidian<br/>#0B0720<br/>Canvas Background"] --- B["Deep Purple Glass<br/>#2E1065<br/>Surface & Card"]
    B --- C["Electric Violet<br/>#7C3AED<br/>Primary Brand"]
    C --- D["Neon Magenta<br/>#A855F7<br/>Glow & Accents"]
    D --- E["Crisp White<br/>#FFFFFF<br/>Headings & Text"]
    E --- F["Emerald Success<br/>#10B981<br/>Status Paid"]
```

### 5.1 CSS Custom Properties (Tokens)
```css
:root {
  /* Official Brand WARIS Tokens */
  --color-canvas-bg: #0B0720;
  --color-surface-card: rgba(46, 16, 101, 0.4);
  --color-surface-border: rgba(139, 92, 246, 0.25);
  
  --color-brand-primary: #7C3AED;        /* Electric Violet */
  --color-brand-primary-hover: #6D28D9;
  --color-brand-glow: #A855F7;           /* Neon Purple Glow */
  --color-brand-light: #DDD6FE;          /* Soft Lavender */
  
  /* Status Indicators */
  --color-status-success: #10B981;       /* Uang Masuk / Paid */
  --color-status-warning: #F59E0B;       /* Pending Topup */
  --color-status-danger: #F43F5E;        /* Device Offline / Error */
  --color-status-info: #38BDF8;          /* Info */
  
  /* Radii Standards */
  --radius-sm: 8px;   /* Badges, Chips */
  --radius-md: 12px;  /* Buttons, Input Fields */
  --radius-lg: 20px;  /* Cards, Modals */
  --radius-xl: 28px;  /* App Icon, Featured Hero Containers */
}
```

---

## 6. Brand Guidelines Resmi (WARIS Identity)

* **Brand Name**: **WARIS**
* **Sub-title**: **WEB API QRIS**
* **Aset Logo**:
  * Tersimpan di: `public/images/waris-logo.jpg`
  * Karakter Logo:
    * Simbol huruf **"W"** 3D ribbon geometris yang melambangkan fleksibilitas dan kecepatan aliran data.
    * Ikon **QR Viewfinder Camera Bracket** di bagian atas melambangkan scanner QRIS dan ketepatan presisi EMVCo.
    * Tipografi huruf **"A"** pada kata "WARIS" memiliki segitiga/caret dinamis bernuansa ungu.
* **Tagline**: *"Ubah QRIS Statis Menjadi QRIS Dinamis Seketika — Presisi, Cepat, Tanpa Beban MDR"*
* **Karakter Brand (Voice & Tone)**:
  * **Cepat & Handal**: Menekankan latensi pemrosesan < 100ms dan ketersediaan 99.9%.
  * **Developer-First**: API bersih, dokumentasi lengkap, integrasi 1 klik.
  * **Transparan**: Tarif flat fee tanpa biaya tersembunyi.

---

## 7. Framer Motion (Animation & Interaction Standards)

Animasi digunakan secara fungsional untuk memperjelas konteks antarmuka, bukan sebagai dekorasi berlebihan.

### 7.1 Setup & Package
Menggunakan package terbaru **`motion`** (v14+):
```tsx
import { motion, AnimatePresence } from "motion/react";
```

### 7.2 Standar Durasi & Easing
* **Micro-interactions (Hover, Tap)**: Durasi 150ms – 200ms, easing `easeOut`.
* **Overlays (Modal, Drawer, Toast)**: Durasi 250ms – 300ms, bezier curve `[0.16, 1, 0.3, 1]` (out-expo).
* **Kompositor Mandatori**: Hanya menganimasikan atribut `opacity` dan `transform` (`scale`, `x`, `y`). Dilarang menganimasikan `width`, `height`, atau `padding` secara mentah.
* **Reduced Motion**: Menghormati pengaturan pengguna dengan hook `useReducedMotion()`.

---

## 8. Verifikasi Status Sistem & Lingkungan Teknis

### 8.1 Backend & Frontend Dependencies (100% Ready)
* ✅ `inertiajs/inertia-laravel`: v3.7.0 (Via Composer)
* ✅ `@inertiajs/react`: v3.11.0
* ✅ `react` & `react-dom`: v19.3.1
* ✅ `motion`: v14.9.1 (Framer Motion v12+)
* ✅ `lucide-react`: v1.68.0
* ✅ `clsx` & `tailwind-merge` (`cn` utility di `resources/js/lib/utils.ts`)
* ✅ `@vitejs/plugin-react`: v6.2.1
* ✅ `typescript`: v7.0.2

### 8.2 File Brand Assets & Token Master:
* 🖼️ `public/images/waris-logo.jpg` — Logo resmi WARIS
* 📄 `design-system/waris-web-api-qris/MASTER.md` — Master Source of Truth dari `ui-ux-pro-max`
* 📄 `resources/js/lib/utils.ts` — Fungsi `cn()`
* 📄 `resources/js/app.tsx` — Entrypoint React + Inertia
* 📄 `vite.config.js` — Vite + React + Tailwind + Google Fonts

---

## 9. Desain Navigasi Brand Titles & Antarmuka HP Pendamping

### 9.1 Hirarki Sidebar Brand Titles (Merchant & Admin Layouts)
Sidebar portal merchant dan admin dirancang dengan hirarki Brand Titles konsisten menggunakan tipografi micro-caps berjarak rapi (`text-xs font-semibold tracking-wider text-purple-300/50 uppercase`):

1. **PEMBAYARAN**:
   * **Buat Tagihan** (`ReceiptText` icon): Generator dinamis instan di kasir toko.
   * **Link Bayar** (`Link2` icon): Generator shareable link publik `/pay/{ref}`.
   * **Transaksi** (`CreditCard` icon): Tabel log mutasi QRIS dengan filter status.
   * **Analitik** (`BarChart3` icon): Metrik omset harian, grafik tren 7-hari, dan distribusi perbankan.
2. **QRIS & HP**:
   * **QRIS SAYA** (`QrCode` icon): Master data string QRIS statis merchant.
   * **Hp Pendamping** (`Smartphone` icon): Download APK, pairing QR code, dan monitor sinyal/baterai.
   * **Mutasi Masuk** (`ArrowDownLeft` icon): Audit feed notifikasi perbankan real-time.
3. **SALDO & BIAYA**:
   * **Saldo Aktif** (`Wallet` icon): Saldo prabayar kuota generate, topup QRIS dinamis admin, tombol batalkan tagihan.
   * **Biaya & Cara Kerja** (`Sparkles` icon): Kalkulator penghematan vs MDR 0.7% bank dan 4 langkah cara kerja.
4. **DEVELOPER**:
   * **Integrasi** (`Terminal` icon): API Keys, Secrets, dan Webhook destination.
   * **Dokumentasi API** (`ExternalLink` icon): Interactive API reference & playground.

### 9.2 Desain Antarmuka HP Pendamping (`Companion/Download` & `Companion/App`)
* **Status Badge ("Pasti Ada Jaringannya")**: Menggunakan animasi dot berkedip Framer Motion (`animate={{ scale: [1, 1.25, 1], opacity: [1, 0.7, 1] }}`) berwarna Emerald untuk menandakan service Android pendamping aktif menerima notifikasi uang masuk.
* **Bank Chips Palette**:
  * BCA: Blue chip (`bg-blue-500/10 text-blue-400 border-blue-500/20`)
  * Mandiri: Amber/Gold chip (`bg-amber-500/10 text-amber-400 border-amber-500/20`)
  * BRI: Cyan/Blue chip (`bg-sky-500/10 text-sky-400 border-sky-500/20`)
  * GoPay: Emerald chip (`bg-emerald-500/10 text-emerald-400 border-emerald-500/20`)
  * DANA: Blue/Cyan chip (`bg-cyan-500/10 text-cyan-400 border-cyan-500/20`)
* **Public Checkout Screen (`/pay/{reference}`)**:
  * Glassmorphism Card dengan preview QRIS SVG/PNG besar dan fokus tinggi.
  * Tag 54 nominal terkunci berukuran jumbo (`text-3xl font-mono text-purple-200`).
  * Real-time polling transition menggunakan `AnimatePresence` yang beralih mulus ke animasi centang hijau saat notifikasi HP Pendamping berhasil dicocokkan.

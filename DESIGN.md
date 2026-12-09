# Design Direction: SIPENA KPI

SIPENA KPI: Sistem Inventarisasi Penalaran dan Keilmuan KPI, milik UKM Keilmuan dan Penalaran Ilmiah Universitas Hasanuddin.

## 0. Logo & Nama
- **Logo:** buku terbuka dengan pena bergaris sirkuit (`logo.jpg`). Aset web ada di `client/public/`: `logo-mark.png` (simbol, latar transparan), `logo-sipena.png` (logo lengkap), `favicon.png`, `apple-touch-icon.png`.
- **Pemakaian:** simbol selalu di atas petak putih (`components/ui/BrandMark.jsx`) supaya sisi navy tetap terlihat di sidebar navy dan mode gelap. Logo lengkap hanya di atas latar putih.
- **Warna logo:** navy `#092442`, cyan `#05a6c3`. Navy sidebar `#082f49` dan primary `#0284c7` sudah satu keluarga.
- **Arti nama:** S = Sistem, I = Inventarisasi, PENA = simbol keilmuan, kepenulisan, dan penalaran ilmiah, KPI = identitas lembaga.

## 1. Identity & Personality
- **Karakter:** Akademis, terpercaya, terstruktur, modern, dan fungsional.
- **Audience:** Mahasiswa, pengurus UKM, dosen pembina, dan civitas akademika.
- **Prinsip:** Utamakan kejelasan data dan kemudahan navigasi dibanding dekorasi berlebih. Tanpa efek generik AI (tidak ada gradien ungu neon, tidak ada glassmorphism berlebihan yang mengorbankan keterbacaan).

## 2. Color Palette & Tokens (Bright / Cerah Palette)
Merujuk pada `client/src/index.css`:
- **Primary (Bright Azure / Cerulean Blue):**
  - `--color-primary-400`: `#38bdf8` (Bright sky highlight / focus glow)
  - `--color-primary-500`: `#0284c7` (Primary brand color — vivid, high-contrast, fresh)
  - `--color-primary-600`: `#0369a1` (Solid interactive hover & buttons)
  - `--color-primary-900`: `#082f49` (Deep background / solid dark accents)
- **Accent (Sunny Tangerine Orange):**
  - `--color-accent`: `#f97316` (Bright CTA, badges penting, active state)
  - `--color-accent-light`: `#fb923c`
  - `--color-accent-dark`: `#ea580c`
- **Surface & Background:**
  - Light mode base: `#f8fafc` (`--color-light`), cards: `#ffffff` (luminous, crisp, high-contrast)
  - Dark mode base: `#0f172a` (`--color-surface`), cards: `#1e293b` (`--color-surface-2`)
  - Border: `#334155` (`--color-border` / `border-slate-200` pada light mode)
  - Text: `#0f172a` (Light mode) / `#f8fafc` (Dark mode)
  - Text Muted: `#64748b` (`--color-text-muted`)

## 3. Typography & Spacing
- **Font Family:** `"Inter", system-ui, sans-serif`
- **Scale:**
  - H1 / Page Titles: `text-2xl font-bold tracking-tight`
  - H2 / Section Titles: `text-xl font-semibold`
  - Body: `text-sm` atau `text-base text-slate-800 dark:text-slate-200`
  - Meta/Caption: `text-xs text-slate-500 dark:text-text-muted`
- **Border Radius:** `rounded-xl` (`0.75rem`) untuk card dan modal.

## 4. Affordance & Human Factors (Antislop Guardrails)
- **Liveliness Dials:** ENERGY 2 / RHYTHM 2 / MOTION 2 (GSAP choreographed reveal, scroll-triggered entrance, interactive perspective tilt on mockup card, respect `prefers-reduced-motion`).
- **Interactive Controls:** Semua elemen klik (`button`, dropdown, tab, link) wajib memiliki `cursor-pointer` dan visible hover/active state.
- **Focus States:** Selalu sediakan `focus-visible:ring-2 focus-visible:ring-primary-400 focus-visible:ring-offset-2`.
- **Mobile Touch Targets:** Minimum 44×44px untuk touch target pada perangkat mobile.
- **Contrast:** Menjaga rasio kontras teks minimal 4.5:1 untuk normal text dan 3:1 untuk control borders (WCAG AA).


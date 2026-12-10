import { useState, useRef } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Sun, Moon, Menu, X, MapPin, Clock, Package, FolderOpen } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { useAuth } from "../contexts/AuthContext";
import { useTheme } from "../contexts/ThemeContext";
import BrandMark from "../components/ui/BrandMark";
import AuthScene from "../components/auth/AuthScene";
import ScrollExpand from "../components/landing/ScrollExpand";

gsap.registerPlugin(ScrollTrigger);

const ADMIN_ROLES = ["admin", "ketua", "sekretaris", "bendahara", "koordinator"];

const NAV = [
  { href: "#layanan", label: "Layanan" },
  { href: "#alur", label: "Alur" },
  { href: "#tentang", label: "Arti nama" },
  { href: "#sekretariat", label: "Sekretariat" },
];

const SERVICES = [
  {
    id: "peminjaman",
    icon: Package,
    code: "INV",
    title: "Peminjaman alat kegiatan",
    lead: "Proyektor, pointer, kabel roll, papan tulis, dan sarana lain untuk forum diskusi dan riset.",
    points: [
      ["Per jam atau per hari", "Pinjam 1 sampai 12 jam untuk presentasi, atau beberapa hari untuk seminar."],
      ["Beberapa alat sekaligus", "Kumpulkan alat di keranjang, lalu ajukan dalam satu permohonan."],
      ["Status dan jatuh tempo", "Lihat kapan permohonan disetujui dan kapan alat harus kembali."],
    ],
    to: "/items",
    cta: "Lihat katalog alat",
  },
  {
    id: "arsip",
    icon: FolderOpen,
    code: "ARS",
    title: "Arsip dan karya ilmiah",
    lead: "Modul pelatihan, laporan pertanggungjawaban, dan dokumen organisasi di Google Drive resmi KPI.",
    points: [
      ["Akses lewat izin", "Ajukan akses ke berkas atau folder. Pengurus memutuskan sesuai kebutuhan."],
      ["Baca di dalam aplikasi", "Buka PDF dan telusuri folder Drive tanpa pindah aplikasi."],
      ["Izin punya masa berlaku", "Akses berakhir otomatis, dari 1 hari sampai permanen."],
    ],
    to: "/archives",
    cta: "Buka arsip",
  },
];

const STEPS = [
  ["Daftar", "Buat akun dengan Nomor Registrasi Anggota (NRA) dan foto KTA aktif."],
  ["Diverifikasi", "Pengurus memeriksa KTA dan NRA. Akun aktif setelah disetujui."],
  ["Ajukan", "Pilih alat dan durasinya, atau minta akses ke berkas arsip."],
  ["Disetujui", "Sekretariat mengecek ketersediaan dan jadwal kegiatan."],
  ["Ambil atau buka", "Ambil alat di sekretariat sesuai jadwal, atau buka arsip langsung di aplikasi."],
];

const NAME_PARTS = [
  { code: "S", term: "Sistem", desc: "Platform untuk mengelola dan mempermudah proses pendataan inventaris." },
  { code: "I", term: "Inventarisasi", desc: "Fungsi utamanya: mencatat, mendata, dan mengelola inventaris secara terstruktur." },
  {
    code: "PENA",
    term: "Pena",
    desc: "Simbol identitas UKM KPI yang lekat dengan keilmuan, kepenulisan, dan penalaran ilmiah. Pena mewakili proses menuangkan gagasan, mengembangkan pemikiran kritis, dan menghasilkan karya ilmiah.",
  },
  { code: "KPI", term: "KPI", desc: "Identitas lembaga: Unit Kegiatan Mahasiswa Keilmuan dan Penalaran Ilmiah Universitas Hasanuddin." },
];

const focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#082f49]";
const focusRingLight = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284c7] focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-slate-950";

export default function LandingPage() {
  const { user } = useAuth();
  const { isDarkMode, toggleTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const pageRef = useRef(null);

  const dashboardPath = ADMIN_ROLES.includes(user?.role) ? "/admin/dashboard" : "/dashboard";

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.utils.toArray(".reveal").forEach((el) => {
        gsap.from(el.children, {
          scrollTrigger: { trigger: el, start: "top 85%", once: true },
          opacity: 0,
          y: 22,
          duration: 0.6,
          ease: "power2.out",
          stagger: 0.08,
        });
      });
    },
    { scope: pageRef }
  );

  const ThemeIcon = isDarkMode ? Moon : Sun;

  return (
    <div
      ref={pageRef}
      className="min-h-dvh bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 selection:bg-[#0284c7] selection:text-white"
    >
      <header className="sticky top-0 z-40 bg-[#082f49] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className={`flex items-center gap-3 min-h-[44px] rounded-xl ${focusRing}`}>
            <BrandMark className="w-10 h-10 rounded-xl" />
            <span className="leading-tight">
              <span className="block font-bold tracking-wide">SIPENA KPI</span>
              <span className="hidden sm:block text-[11px] text-sky-200/90">UKM KPI Universitas Hasanuddin</span>
            </span>
          </Link>

          <nav aria-label="Bagian halaman" className="hidden md:flex items-center gap-1 text-sm text-sky-100/90">
            {NAV.map((n) => (
              <a key={n.href} href={n.href} className={`px-3 min-h-[44px] inline-flex items-center rounded-lg hover:text-white hover:bg-white/10 transition-colors ${focusRing}`}>
                {n.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Ganti ke tema ${isDarkMode ? "terang" : "gelap"}`}
              className={`cursor-pointer min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl text-sky-100 hover:bg-white/10 transition-colors ${focusRing}`}
            >
              <ThemeIcon className="w-5 h-5" aria-hidden="true" />
            </button>
            {user ? (
              <Link
                to={dashboardPath}
                className={`hidden sm:inline-flex items-center gap-2 px-4 min-h-[44px] rounded-xl text-sm font-semibold bg-white text-[#082f49] hover:bg-sky-50 transition-colors ${focusRing}`}
              >
                Buka dashboard
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            ) : (
              <div className="hidden sm:flex items-center gap-1">
                <Link to="/login" className={`px-4 min-h-[44px] inline-flex items-center rounded-xl text-sm font-medium text-sky-100 hover:text-white hover:bg-white/10 transition-colors ${focusRing}`}>
                  Masuk
                </Link>
                <Link to="/register" className={`px-4 min-h-[44px] inline-flex items-center rounded-xl text-sm font-semibold bg-white text-[#082f49] hover:bg-sky-50 transition-colors ${focusRing}`}>
                  Daftar
                </Link>
              </div>
            )}
            {!user && (
              <Link to="/login" className={`sm:hidden px-3 min-h-[44px] inline-flex items-center rounded-xl text-sm font-semibold bg-white text-[#082f49] ${focusRing}`}>
                Masuk
              </Link>
            )}
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-controls="landing-menu"
              aria-label={menuOpen ? "Tutup menu" : "Buka menu"}
              className={`md:hidden cursor-pointer min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl text-white hover:bg-white/10 ${focusRing}`}
            >
              {menuOpen ? <X className="w-6 h-6" aria-hidden="true" /> : <Menu className="w-6 h-6" aria-hidden="true" />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div id="landing-menu" className="md:hidden border-t border-white/10 px-4 pb-4 pt-2">
            <nav aria-label="Bagian halaman" className="flex flex-col">
              {NAV.map((n) => (
                <a
                  key={n.href}
                  href={n.href}
                  onClick={() => setMenuOpen(false)}
                  className={`min-h-[44px] flex items-center px-2 rounded-lg text-[15px] text-sky-50 hover:bg-white/10 ${focusRing}`}
                >
                  {n.label}
                </a>
              ))}
            </nav>
            <div className="sm:hidden mt-3 pt-3 border-t border-white/10 grid grid-cols-2 gap-2">
              {user ? (
                <Link to={dashboardPath} className={`col-span-2 min-h-[48px] inline-flex items-center justify-center rounded-xl text-sm font-semibold bg-white text-[#082f49] ${focusRing}`}>
                  Buka dashboard
                </Link>
              ) : (
                <>
                  <Link to="/login" className={`min-h-[48px] inline-flex items-center justify-center rounded-xl text-sm font-medium border border-white/25 text-white ${focusRing}`}>
                    Masuk
                  </Link>
                  <Link to="/register" className={`min-h-[48px] inline-flex items-center justify-center rounded-xl text-sm font-semibold bg-white text-[#082f49] ${focusRing}`}>
                    Daftar
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main>
        {/* Hero: the logo-derived 3D scene (same as login) in a frame that opens to full bleed on scroll. */}
        <section aria-labelledby="hero-title" className="bg-slate-50 dark:bg-slate-950">
          <ScrollExpand
            title={
              <span className="flex flex-col items-center gap-3">
                <span>SIPENA KPI</span>
                <span className="text-[max(0.22em,13px)] font-medium tracking-normal text-sky-200 leading-snug">Sistem Inventarisasi Penalaran dan Keilmuan</span>
              </span>
            }
            hint="Gulir ke bawah"
            media={
              <div className="absolute inset-0 isolate bg-[#082f49] bg-[radial-gradient(110%_90%_at_75%_30%,#0c4a6e_0%,#082f49_55%,#061f33_100%)]">
                <AuthScene className="absolute inset-0 -z-10 lg:left-[30%]" />
              </div>
            }
          >
            <div className="absolute inset-0 bg-gradient-to-t from-[#061f33] from-35% via-[#061f33]/60 via-60% to-transparent lg:bg-gradient-to-r lg:from-[#061f33] lg:from-0% lg:via-[#061f33]/60 lg:via-50% lg:to-transparent" />
            <div className="relative h-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-end lg:items-center pb-10 sm:pb-14 lg:pb-0 text-white">
              <div className="max-w-xl">
                <p className="text-sm font-medium text-sky-300">UKM KPI Universitas Hasanuddin</p>
                <h1 id="hero-title" className="mt-3 text-[2rem] leading-[1.12] sm:text-5xl lg:text-[3.4rem] font-bold tracking-tight text-balance">
                  Pinjam alat dan buka arsip KPI dari satu akun.
                </h1>
                <p className="mt-5 text-base sm:text-lg text-sky-100/90 leading-relaxed">
                  SIPENA mencatat siapa meminjam apa, sampai kapan, dan siapa yang boleh membuka arsip karya ilmiah KPI.
                </p>
                <div className="mt-8 flex flex-col sm:flex-row gap-3">
                  {user ? (
                    <Link
                      to={dashboardPath}
                      className={`inline-flex items-center justify-center gap-2 px-6 min-h-[52px] rounded-xl font-semibold bg-white text-[#082f49] hover:bg-sky-50 transition-colors ${focusRing}`}
                    >
                      Buka dashboard
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                  ) : (
                    <>
                      <Link
                        to="/login"
                        className={`inline-flex items-center justify-center gap-2 px-6 min-h-[52px] rounded-xl font-semibold bg-white text-[#082f49] hover:bg-sky-50 transition-colors ${focusRing}`}
                      >
                        Masuk
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </Link>
                      <Link
                        to="/register"
                        className={`inline-flex items-center justify-center px-6 min-h-[52px] rounded-xl font-semibold border border-white/30 text-white hover:bg-white/10 transition-colors ${focusRing}`}
                      >
                        Daftar sebagai anggota
                      </Link>
                    </>
                  )}
                </div>
                {!user && (
                  <p className="mt-4 text-sm text-sky-200/80">Akun baru aktif setelah KTA dan NRA diverifikasi pengurus.</p>
                )}
              </div>
            </div>
          </ScrollExpand>
        </section>

        {/* Services: two real halves of the product, side by side, not feature cards. */}
        <section id="layanan" aria-labelledby="layanan-title" className="scroll-mt-16 py-16 sm:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <h2 id="layanan-title" className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
                Dua layanan, satu akun anggota
              </h2>
              <p className="mt-3 text-[15px] sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
                Setiap permohonan, persetujuan, dan masa pinjam tercatat, jadi pengurus dan peminjam melihat data yang sama.
              </p>
            </div>

            <div className="reveal mt-10 sm:mt-14 grid gap-10 lg:gap-0 lg:grid-cols-2 lg:divide-x divide-slate-200 dark:divide-slate-800">
              {SERVICES.map((s, i) => {
                const Icon = s.icon;
                return (
                  <article id={s.id} key={s.id} className={`scroll-mt-20 ${i === 0 ? "lg:pr-12" : "lg:pl-12"}`}>
                    <div className="flex items-center gap-3">
                      <span className="w-11 h-11 rounded-xl bg-[#082f49] text-sky-200 inline-flex items-center justify-center">
                        <Icon className="w-5 h-5" aria-hidden="true" />
                      </span>
                      <span className="font-mono text-[11px] font-bold px-1.5 py-1 leading-none rounded-[3px] border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300">
                        {s.code}
                      </span>
                    </div>
                    <h3 className="mt-5 text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-50">{s.title}</h3>
                    <p className="mt-2 text-[15px] text-slate-600 dark:text-slate-400 leading-relaxed">{s.lead}</p>
                    <dl className="mt-6 border-t border-slate-200 dark:border-slate-800">
                      {s.points.map(([term, desc]) => (
                        <div key={term} className="py-4 border-b border-slate-200 dark:border-slate-800 sm:grid sm:grid-cols-[11rem_1fr] sm:gap-6">
                          <dt className="text-sm font-semibold text-slate-900 dark:text-slate-100">{term}</dt>
                          <dd className="mt-1 sm:mt-0 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{desc}</dd>
                        </div>
                      ))}
                    </dl>
                    <Link
                      to={s.to}
                      className={`mt-5 inline-flex items-center gap-2 min-h-[44px] rounded-lg text-sm font-semibold text-[#0369a1] dark:text-sky-300 hover:text-[#082f49] dark:hover:text-sky-200 group ${focusRingLight}`}
                    >
                      {s.cta}
                      <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                    </Link>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Flow: five real steps, drawn as a track because they happen in order. */}
        <section id="alur" aria-labelledby="alur-title" className="scroll-mt-16 py-16 sm:py-24 bg-white dark:bg-slate-900/60 border-y border-slate-200 dark:border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 id="alur-title" className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
              Dari daftar sampai alat di tangan
            </h2>
            <p className="mt-3 max-w-2xl text-[15px] sm:text-base text-slate-600 dark:text-slate-400">
              Berlaku untuk semua anggota UKM KPI. Langkah 1 dan 2 cukup sekali.
            </p>

            <ol className="reveal mt-10 sm:mt-14 grid gap-0 lg:grid-cols-5 lg:gap-6">
              {STEPS.map(([title, desc], i) => (
                <li key={title} className="relative flex gap-4 lg:block pb-8 lg:pb-0 last:pb-0">
                  {/* connector: vertical on phones, horizontal on desktop */}
                  {i < STEPS.length - 1 && (
                    <span aria-hidden="true" className="absolute left-[19px] top-10 bottom-0 w-px bg-slate-200 dark:bg-slate-700 lg:left-12 lg:right-[-1.5rem] lg:top-5 lg:bottom-auto lg:w-auto lg:h-px" />
                  )}
                  <span className={`relative z-10 shrink-0 w-10 h-10 rounded-xl inline-flex items-center justify-center font-mono text-sm font-bold ${i < 2 ? "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 ring-1 ring-slate-300 dark:ring-slate-600" : "bg-[#082f49] text-white"}`}>
                    {i + 1}
                  </span>
                  <div className="lg:mt-5 pt-1.5 lg:pt-0">
                    <h3 className="font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{desc}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Name meaning */}
        <section id="tentang" aria-labelledby="tentang-title" className="scroll-mt-16 py-16 sm:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-5">
              <div className="bg-white rounded-3xl border border-slate-200 dark:border-slate-700 p-8 sm:p-10 max-w-sm mx-auto lg:max-w-none">
                <img
                  src="/logo-sipena.png"
                  alt="Logo SIPENA KPI: buku terbuka dengan pena bergaris sirkuit, di atas tulisan SIPENA KPI, Sistem Inventarisasi Penalaran dan Keilmuan"
                  className="w-full h-auto"
                  loading="lazy"
                />
              </div>
            </div>
            <div className="lg:col-span-7">
              <h2 id="tentang-title" className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
                Arti nama SIPENA KPI
              </h2>
              <p className="mt-3 text-[15px] sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
                Sistem Inventarisasi Penalaran dan Keilmuan KPI. Setiap bagian namanya membawa arti.
              </p>
              <dl className="reveal mt-6 divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
                {NAME_PARTS.map((row) => (
                  <div key={row.code} className="py-4 grid grid-cols-[4.5rem_1fr] sm:grid-cols-[5.5rem_1fr] gap-4 items-start">
                    <dt className="font-mono text-sm font-bold text-[#082f49] dark:text-sky-200 border border-slate-300 dark:border-slate-600 rounded-[3px] px-2 py-1 text-center bg-white dark:bg-slate-900">
                      {row.code}
                    </dt>
                    <dd>
                      <span className="block text-sm font-semibold text-slate-900 dark:text-slate-100">{row.term}</span>
                      <span className="block text-sm text-slate-600 dark:text-slate-400 leading-relaxed mt-0.5">{row.desc}</span>
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        {/* Secretariat + closing call, on navy to bookend the hero. */}
        <section id="sekretariat" aria-labelledby="sekretariat-title" className="scroll-mt-16 pb-16 sm:pb-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="reveal rounded-3xl bg-[#082f49] text-white p-6 sm:p-10 lg:p-12 grid gap-10 lg:grid-cols-[1.3fr_1fr] lg:items-end">
              <div>
                <h2 id="sekretariat-title" className="text-2xl sm:text-3xl font-bold tracking-tight">
                  Sekretariat UKM KPI
                </h2>
                <p className="mt-3 text-[15px] sm:text-base text-sky-100/85 leading-relaxed max-w-xl">
                  Alat yang sudah disetujui diambil dan dikembalikan di sekretariat, dilayani pengurus yang sedang piket.
                </p>
                <dl className="mt-8 grid gap-6 sm:grid-cols-2">
                  <div className="flex gap-3">
                    <Clock className="w-5 h-5 mt-0.5 shrink-0 text-sky-300" aria-hidden="true" />
                    <div>
                      <dt className="text-sm text-sky-200/80">Jam piket</dt>
                      <dd className="mt-0.5 font-semibold">Senin sampai Jumat, 09.00 sampai 17.00 WITA</dd>
                      <dd className="mt-0.5 text-sm text-sky-200/80">Tutup pada hari libur nasional</dd>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <MapPin className="w-5 h-5 mt-0.5 shrink-0 text-sky-300" aria-hidden="true" />
                    <div>
                      <dt className="text-sm text-sky-200/80">Lokasi</dt>
                      <dd className="mt-0.5 font-semibold">Gedung PKM, lantai 2</dd>
                      <dd className="mt-0.5 text-sm text-sky-200/80">Ruang Sekretariat UKM KPI</dd>
                    </div>
                  </div>
                </dl>
              </div>

              <div className="lg:border-l lg:border-white/15 lg:pl-10">
                <p className="font-semibold">{user ? "Lanjutkan di dashboard." : "Sudah anggota KPI?"}</p>
                <p className="mt-1 text-sm text-sky-100/80">
                  {user ? "Cek stok alat dan status permohonan Anda." : "Masuk untuk cek stok alat, atau daftar dulu kalau belum punya akun."}
                </p>
                <div className="mt-5 flex flex-col gap-2.5">
                  <Link
                    to={user ? dashboardPath : "/login"}
                    className={`inline-flex items-center justify-center gap-2 min-h-[48px] rounded-xl text-sm font-semibold bg-white text-[#082f49] hover:bg-sky-50 transition-colors ${focusRing}`}
                  >
                    {user ? "Buka dashboard" : "Masuk"}
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                  {!user && (
                    <Link
                      to="/register"
                      className={`inline-flex items-center justify-center min-h-[48px] rounded-xl text-sm font-medium border border-white/25 text-white hover:bg-white/10 transition-colors ${focusRing}`}
                    >
                      Daftar sebagai anggota
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <BrandMark className="w-8 h-8 rounded-lg" />
            <span className="font-bold text-slate-900 dark:text-slate-100 text-sm tracking-wide">SIPENA KPI</span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            UKM Keilmuan dan Penalaran Ilmiah, Universitas Hasanuddin.
          </p>
        </div>
      </footer>
    </div>
  );
}

import { useState, useRef } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, ArrowLeft, Eye, EyeOff, AlertCircle } from "lucide-react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { useAuth } from "../../contexts/AuthContext";
import BrandMark from "../../components/ui/BrandMark";
import AuthScene from "../../components/auth/AuthScene";

const NAME_PARTS = [
  { code: "S", label: "Sistem" },
  { code: "I", label: "Inventarisasi" },
  { code: "PENA", label: "Keilmuan" },
  { code: "KPI", label: "Lembaga" },
];

const fieldClass =
  "w-full min-h-[48px] bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl px-4 text-[15px] placeholder-slate-400 dark:placeholder-slate-500 transition-colors hover:border-slate-400 dark:hover:border-slate-600 focus:outline-none focus:border-[#0284c7] focus:ring-4 focus:ring-[#0284c7]/15";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  // Only same-site paths, so `next` cannot bounce users to another domain.
  const rawNext = searchParams.get("next") || "";
  const nextPath = rawNext.startsWith("/") && !rawNext.startsWith("//") && !rawNext.startsWith("/\\") ? rawNext : null;
  const [form, setForm] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const pageRef = useRef(null);

  useGSAP(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.from(".login-brand > *", { opacity: 0, y: 16, duration: 0.7, ease: "power3.out", stagger: 0.08, delay: 0.15 });
    gsap.from(".login-form > *", { opacity: 0, y: 12, duration: 0.55, ease: "power2.out", stagger: 0.06, delay: 0.1 });
  }, { scope: pageRef });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const user = await login(form.email, form.password);
      const isAdmin = ["admin", "ketua", "sekretaris"].includes(user.role);
      navigate(nextPath || (isAdmin ? "/admin/dashboard" : "/dashboard"), { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Email atau kata sandi tidak sesuai.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      ref={pageRef}
      className="min-h-dvh bg-slate-50 dark:bg-slate-950 lg:grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] selection:bg-[#0284c7] selection:text-white"
    >
      {/* Brand panel: 3D scene from the logo. A band on phones, a full column on desktop. */}
      <section
        aria-label="SIPENA KPI"
        className="relative isolate overflow-hidden bg-[#082f49] bg-[radial-gradient(120%_90%_at_70%_20%,#0c4a6e_0%,#082f49_55%,#061f33_100%)] h-[240px] sm:h-[280px] lg:h-auto lg:min-h-dvh"
      >
        <AuthScene className="absolute inset-0 -z-10" />
        <div className="absolute inset-x-0 bottom-0 h-2/3 -z-10 bg-gradient-to-t from-[#061f33] via-[#061f33]/70 to-transparent lg:h-1/2" />
        <div className="absolute inset-x-0 top-0 h-28 -z-10 bg-gradient-to-b from-[#061f33]/80 to-transparent" />

        <div className="login-brand relative h-full flex flex-col justify-between p-5 pb-10 sm:p-8 sm:pb-12 lg:p-12 xl:p-16 text-white">
          <Link
            to="/"
            className="self-start inline-flex items-center gap-3 min-h-[44px] rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
          >
            <BrandMark className="w-10 h-10 rounded-xl lg:w-11 lg:h-11" />
            <span className="leading-tight">
              <span className="block font-bold tracking-wide">SIPENA KPI</span>
              <span className="block text-xs text-sky-200/90">UKM KPI Universitas Hasanuddin</span>
            </span>
          </Link>

          <div className="max-w-lg">
            <p className="hidden lg:block text-sm font-medium text-sky-300 mb-4">
              Sistem Inventarisasi Penalaran dan Keilmuan
            </p>
            <h2 className="text-xl sm:text-2xl lg:text-[2.6rem] font-bold leading-[1.15] tracking-tight text-balance">
              Inventaris, peminjaman, dan arsip karya ilmiah KPI, tercatat di satu tempat.
            </h2>
            <dl className="hidden lg:flex flex-wrap gap-x-6 gap-y-3 mt-8">
              {NAME_PARTS.map((p) => (
                <div key={p.code} className="flex items-center gap-2">
                  <dt className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded-[3px] border border-sky-300/40 text-sky-100 bg-white/5">
                    {p.code}
                  </dt>
                  <dd className="text-xs text-sky-200/90">{p.label}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* Form panel */}
      <main className="relative -mt-6 lg:mt-0 rounded-t-3xl lg:rounded-none bg-slate-50 dark:bg-slate-950 flex flex-col px-5 sm:px-10 lg:px-14 xl:px-20 pt-4 pb-8 lg:py-10 min-h-[calc(100dvh-216px)] sm:min-h-[calc(100dvh-256px)] lg:min-h-dvh">
        <div className="flex justify-end">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 min-h-[44px] px-2 -mr-2 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284c7]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Beranda
          </Link>
        </div>

        <div className="login-form flex-1 flex flex-col justify-center w-full max-w-[400px] mx-auto py-2 lg:py-10">
          <h1 className="text-[1.75rem] sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Masuk
          </h1>
          <p className="mt-2 text-[15px] text-slate-600 dark:text-slate-400">
            Satu pintu untuk admin, pengurus, dan anggota. Pakai email dan kata sandi akun Anda.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-6 flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-sm text-red-700 dark:text-red-300"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-7 space-y-5">
            <div className="space-y-2">
              <label htmlFor="login-email" className="block text-sm font-medium text-slate-800 dark:text-slate-200">
                Email
              </label>
              <input
                id="login-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                required
                placeholder="nama@email.com"
                value={form.email}
                onChange={(e) => { setForm({ ...form, email: e.target.value }); setError(""); }}
                aria-invalid={Boolean(error)}
                className={fieldClass}
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="login-password" className="block text-sm font-medium text-slate-800 dark:text-slate-200">
                Kata sandi
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  placeholder="Kata sandi akun"
                  value={form.password}
                  onChange={(e) => { setForm({ ...form, password: e.target.value }); setError(""); }}
                  aria-invalid={Boolean(error)}
                  className={`${fieldClass} pr-12`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                  aria-pressed={showPassword}
                  aria-controls="login-password"
                  className="absolute right-1 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284c7]"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" aria-hidden="true" /> : <Eye className="w-5 h-5" aria-hidden="true" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="group w-full min-h-[52px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#082f49] hover:bg-[#0c4a6e] dark:bg-[#0284c7] dark:hover:bg-[#0369a1] text-white text-[15px] font-semibold shadow-[0_1px_0_rgba(255,255,255,0.12)_inset,0_8px_24px_-10px_rgba(8,47,73,0.6)] transition-colors cursor-pointer disabled:cursor-wait disabled:opacity-80 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0284c7]/30"
            >
              {loading ? (
                <>
                  <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin motion-reduce:animate-none" aria-hidden="true" />
                  Memeriksa akun...
                </>
              ) : (
                <>
                  Masuk
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" aria-hidden="true" />
                </>
              )}
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800 text-sm text-slate-600 dark:text-slate-400">
            Belum punya akun?{" "}
            <Link
              to="/register"
              className="font-semibold text-[#0369a1] dark:text-[#38bdf8] underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284c7] rounded"
            >
              Daftar sebagai anggota
            </Link>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-500">
              Akun baru aktif setelah KTA dan NRA diverifikasi pengurus.
            </p>
          </div>
        </div>

        <p className="w-full max-w-[400px] mx-auto text-center lg:text-left text-xs text-slate-500 dark:text-slate-500">
          UKM Keilmuan dan Penalaran Ilmiah, Universitas Hasanuddin
        </p>
      </main>
    </div>
  );
}

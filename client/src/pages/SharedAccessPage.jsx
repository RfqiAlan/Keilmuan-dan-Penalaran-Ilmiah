import { useCallback, useEffect, useState } from "react";
import { Link, useParams, useLocation } from "react-router-dom";
import { FolderArchive, Folder, FileText, LogIn, LinkIcon, Clock } from "lucide-react";
import api from "../api/axios";
import { useAuth } from "../contexts/AuthContext";
import DriveFolderBrowser from "../components/ui/DriveFolderBrowser";

const ERROR_COPY = {
  NOT_FOUND: { title: "Link tidak ditemukan", hint: "Pastikan alamatnya lengkap, atau minta link baru ke pengurus." },
  REVOKED: { title: "Link sudah dicabut", hint: "Pengurus menonaktifkan link ini. Minta link baru jika masih perlu mengakses." },
  EXPIRED: { title: "Masa berlaku link habis", hint: "Minta pengurus membuat link baru jika masih perlu mengakses." },
  NOT_RECIPIENT: { title: "Link ini bukan untuk akun Anda", hint: "Pengurus membagikan link ini untuk anggota tertentu. Kalau Anda memang penerimanya, keluar lalu masuk dengan akun yang benar, atau minta link sendiri ke pengurus." },
};

export default function SharedAccessPage() {
  const { token } = useParams();
  const location = useLocation();
  const { user, loading: authLoading } = useAuth();
  const [link, setLink] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (authLoading) return;
    setLoading(true);
    setError(null);
    api.get(`/shared/${encodeURIComponent(token)}`)
      .then((r) => setLink(r.data.link))
      .catch((err) => {
        setLink(null);
        setError({
          code: err.response?.data?.code || "UNKNOWN",
          message: err.response?.data?.message || "Gagal membuka link. Periksa koneksi lalu muat ulang halaman.",
        });
      })
      .finally(() => setLoading(false));
  }, [token, authLoading, user?.id]);

  const searchSharedItems = useCallback(
    (q) => api.get(`/shared/${encodeURIComponent(token)}/search`, { params: { q } }),
    [token]
  );

  const loadSharedItems = useCallback(
    (_folderId, path) => api.get(`/shared/${encodeURIComponent(token)}/contents`, { params: { path: path.join(",") } }),
    [token]
  );

  useEffect(() => {
    document.title = link ? `${link.name} · SIMPAR UKM KPI` : "Link Berbagi · SIMPAR UKM KPI";
  }, [link]);

  const loginHref = `/login?next=${encodeURIComponent(location.pathname)}`;
  const homeHref = user ? (["admin", "ketua", "sekretaris"].includes(user.role) ? "/admin/dashboard" : "/dashboard") : "/";

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
      <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <Link
            to={homeHref}
            className="inline-flex items-center gap-2.5 min-h-[44px] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284c7]"
          >
            <span className="w-8 h-8 rounded-lg bg-[#0284c7] text-white flex items-center justify-center" aria-hidden="true">
              <FolderArchive className="w-4.5 h-4.5" />
            </span>
            <span className="font-bold text-slate-900 dark:text-slate-100">SIMPAR UKM KPI</span>
          </Link>
          {user ? (
            <span className="text-xs text-slate-600 dark:text-slate-400 truncate">Masuk sebagai {user.name}</span>
          ) : (
            <Link
              to={loginHref}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-lg text-sm font-medium text-[#0369a1] dark:text-[#38bdf8] hover:bg-sky-50 dark:hover:bg-sky-950/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284c7]"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" /> Masuk
            </Link>
          )}
        </div>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 py-6 sm:py-8">
        {loading || authLoading ? (
          <div className="flex flex-col items-center justify-center py-24 gap-3" role="status">
            <div className="animate-spin w-8 h-8 border-2 border-[#0284c7] border-t-transparent rounded-full motion-reduce:animate-none" aria-hidden="true" />
            <p className="text-sm text-slate-600 dark:text-slate-400">Memeriksa link...</p>
          </div>
        ) : error?.code === "LOGIN_REQUIRED" ? (
          <StatusCard icon={LogIn} title="Masuk untuk membuka arsip ini" hint="Link ini hanya untuk anggota yang dipilih pengurus. Masuk dengan akun Anda untuk membukanya.">
            <Link
              to={loginHref}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-lg text-sm font-medium bg-[#0284c7] hover:bg-[#0369a1] text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284c7] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
            >
              Masuk dengan akun anggota
            </Link>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-3">Setelah masuk, Anda langsung kembali ke halaman ini.</p>
          </StatusCard>
        ) : error ? (
          <StatusCard
            icon={LinkIcon}
            title={ERROR_COPY[error.code]?.title || "Link tidak bisa dibuka"}
            hint={ERROR_COPY[error.code]?.hint || error.message}
          />
        ) : link ? (
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div
                className={`shrink-0 w-11 h-11 rounded-xl flex items-center justify-center ${
                  link.target_type === "folder"
                    ? "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400"
                    : "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400"
                }`}
                aria-hidden="true"
              >
                {link.target_type === "folder" ? <Folder className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
              </div>
              <div className="min-w-0">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 break-words">{link.name}</h1>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5 break-words">
                  {link.name !== link.archive_title && <>Dari arsip {link.archive_title} · </>}
                  Periode {link.archive_year}
                  {link.shared_by && <> · Dibagikan oleh {link.shared_by}</>}
                </p>
                {link.expires_at && (
                  <p className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 mt-1.5">
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    Akses berlaku sampai {new Date(link.expires_at).toLocaleString("id-ID", { dateStyle: "long", timeStyle: "short" })}
                  </p>
                )}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 sm:p-4">
              {link.target_type === "folder" ? (
                <DriveFolderBrowser
                  rootFolderId={link.drive_id}
                  rootFolderName={link.name}
                  loadItems={loadSharedItems}
                  searchItems={searchSharedItems}
                />
              ) : (
                <div className="rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 relative bg-slate-900 h-[70vh] sm:h-[640px]">
                  <iframe src={link.preview_url} className="w-full h-full" title={link.name} allow="autoplay" />
                  <div className="absolute top-0 right-0 w-16 h-16 z-10 bg-transparent cursor-not-allowed" title="Pop-out dibatasi" />
                </div>
              )}
            </div>
          </div>
        ) : null}
      </main>
    </div>
  );
}

function StatusCard({ icon: Icon, title, hint, children }) {
  return (
    <div className="max-w-md mx-auto mt-8 sm:mt-16 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 text-center">
      <div className="w-12 h-12 mx-auto rounded-xl bg-sky-50 dark:bg-sky-950/40 text-[#0369a1] dark:text-[#38bdf8] flex items-center justify-center mb-4" aria-hidden="true">
        <Icon className="w-6 h-6" />
      </div>
      <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">{title}</h1>
      <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5 mb-5">{hint}</p>
      {children}
    </div>
  );
}

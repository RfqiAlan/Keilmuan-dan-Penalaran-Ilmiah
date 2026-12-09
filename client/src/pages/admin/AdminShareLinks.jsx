import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Search, Folder, FileText, Copy, ExternalLink, Ban, Link2, Users } from "lucide-react";
import api from "../../api/axios";
import Button from "../../components/ui/Button";
import Modal from "../../components/ui/Modal";
import EmptyState from "../../components/ui/EmptyState";
import { SkeletonTable } from "../../components/ui/Skeleton";
import { useToast } from "../../contexts/ToastContext";
import { shareUrlFor, copyText } from "../../utils/shareLink";

const TABS = [
  { key: "file", label: "Per File", icon: FileText },
  { key: "folder", label: "Per Folder", icon: Folder },
];

const STATUS_FILTERS = [
  { key: "active", label: "Aktif" },
  { key: "inactive", label: "Dicabut / kedaluwarsa" },
  { key: "", label: "Semua" },
];

const STATE_STYLE = {
  active: { label: "Aktif", cls: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800" },
  expired: { label: "Kedaluwarsa", cls: "bg-slate-100 dark:bg-slate-700/60 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-600" },
  revoked: { label: "Dicabut", cls: "bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800" },
};

const fmtDate = (d) =>
  d ? new Date(d).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }) : null;

export default function AdminShareLinks() {
  const { showToast } = useToast();
  const [tab, setTab] = useState("file");
  const [status, setStatus] = useState("active");
  const [search, setSearch] = useState("");
  const [links, setLinks] = useState([]);
  const [counts, setCounts] = useState({ file: 0, folder: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revokeTarget, setRevokeTarget] = useState(null);
  const [revoking, setRevoking] = useState(false);

  const fetchLinks = () => {
    setLoading(true);
    setError("");
    const params = new URLSearchParams({ type: tab });
    if (status) params.set("status", status);
    if (search.trim()) params.set("search", search.trim());
    api.get(`/share-links?${params}`)
      .then((r) => {
        setLinks(r.data.links || []);
        setCounts(r.data.counts || { file: 0, folder: 0 });
      })
      .catch((err) => {
        setLinks([]);
        setError(err.response?.data?.message || "Gagal memuat daftar link.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(fetchLinks, search ? 300 : 0);
    return () => clearTimeout(t);
  }, [tab, status, search]);

  const handleCopy = async (link) => {
    if (await copyText(shareUrlFor(link.token))) showToast("Link disalin.", "success");
    else showToast("Browser menolak akses clipboard.", "error");
  };

  const handleRevoke = async () => {
    setRevoking(true);
    try {
      const res = await api.put(`/share-links/${revokeTarget.id}/revoke`);
      showToast(res.data.message || "Link dicabut.", "success");
      setRevokeTarget(null);
      fetchLinks();
    } catch (err) {
      showToast(err.response?.data?.message || "Gagal mencabut link.", "error");
    } finally {
      setRevoking(false);
    }
  };

  const isFiltered = status !== "active" || search.trim();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">Link Berbagi</h1>
        <p className="text-slate-600 dark:text-slate-400 text-sm mt-1 max-w-2xl">
          Link akses arsip yang dibuat pengurus untuk anggota. Buat link baru dari menu{" "}
          <Link to="/admin/archives" className="text-[#0369a1] dark:text-[#38bdf8] font-medium underline underline-offset-2 hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284c7] rounded">
            Arsip
          </Link>
          : tombol bagikan di baris arsip, atau di samping file dan folder saat membuka pratinjau folder.
        </p>
      </div>

      {/* File / folder tabs */}
      <div role="tablist" aria-label="Jenis link" className="flex gap-1 border-b border-slate-200 dark:border-slate-700">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.key)}
              className={`cursor-pointer inline-flex items-center gap-2 min-h-[44px] px-4 -mb-px border-b-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0284c7] rounded-t-lg ${
                active
                  ? "border-[#0284c7] text-[#0369a1] dark:text-[#38bdf8] dark:border-[#38bdf8]"
                  : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              {t.label}
              <span className="text-xs tabular-nums text-slate-500 dark:text-slate-400">{counts[t.key] ?? 0}</span>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari file, folder, arsip, atau penerima"
            aria-label="Cari link"
            className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-slate-100 rounded-xl pl-10 pr-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0284c7] placeholder-slate-500"
          />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          aria-label="Status link"
          className="cursor-pointer bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-slate-100 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0284c7] sm:w-56"
        >
          {STATUS_FILTERS.map((f) => (
            <option key={f.key} value={f.key}>{f.label}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <SkeletonTable rows={4} cols={4} />
      ) : error ? (
        <div role="alert" className="p-4 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-xl text-sm text-red-700 dark:text-red-300 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <span>{error}</span>
          <Button size="sm" variant="secondary" onClick={fetchLinks}>Coba lagi</Button>
        </div>
      ) : links.length === 0 ? (
        <EmptyState
          icon={Link2}
          title={isFiltered ? "Tidak ada link yang cocok" : `Belum ada link ${tab === "file" ? "file" : "folder"} yang aktif`}
          description={
            isFiltered
              ? "Ubah kata kunci atau status untuk melihat link lain."
              : `Buka menu Arsip, lalu tekan tombol bagikan pada ${tab === "file" ? "arsip berbentuk file atau file di dalam folder" : "arsip berbentuk folder atau subfolder"}.`
          }
          actionLabel={isFiltered ? "Reset filter" : undefined}
          onAction={isFiltered ? () => { setSearch(""); setStatus("active"); } : undefined}
        />
      ) : (
        <ul className="space-y-2.5">
          {links.map((l) => {
            const st = STATE_STYLE[l.state] || STATE_STYLE.active;
            const TypeIcon = l.target_type === "folder" ? Folder : FileText;
            return (
              <li
                key={l.id}
                className="bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center gap-3 lg:gap-5"
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <TypeIcon className={`w-5 h-5 shrink-0 mt-0.5 ${l.target_type === "folder" ? "text-amber-600 dark:text-amber-400" : "text-emerald-600 dark:text-emerald-400"}`} aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 break-all">{l.target_name}</span>
                      <span className={`px-2 py-0.5 rounded text-[11px] font-medium border ${st.cls}`}>{st.label}</span>
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 break-words">
                      Arsip {l.archive_number} · {l.archive_title}
                    </div>
                    <div className="text-xs text-slate-800 dark:text-slate-200 mt-1.5 break-words flex items-start gap-1.5">
                      <Users className="w-3.5 h-3.5 shrink-0 mt-px text-slate-500" aria-hidden="true" />
                      <span>
                        <span className="text-slate-600 dark:text-slate-400">Untuk:</span>{" "}
                        {l.recipients?.length
                          ? l.recipients.map((r) => r.name).join(", ")
                          : l.note || "Belum ada penerima (hanya admin dan pembuat link)"}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-xs text-slate-600 dark:text-slate-400">
                      <span>
                        {l.state === "revoked"
                          ? `Dicabut ${fmtDate(l.revoked_at)}`
                          : l.expires_at
                            ? `${l.state === "expired" ? "Berakhir" : "Berlaku sampai"} ${fmtDate(l.expires_at)}`
                            : "Tanpa batas waktu"}
                      </span>
                      <span>Dibuka {l.view_count}x</span>
                      <span>Dibuat {l.created_by_name || "pengurus"}, {fmtDate(l.created_at)}</span>
                    </div>
                  </div>
                </div>

                {l.state === "active" && (
                  <div className="flex flex-wrap gap-2 lg:shrink-0 pl-8 lg:pl-0">
                    <Button size="sm" variant="primary" onClick={() => handleCopy(l)} className="min-h-[44px] sm:min-h-[36px]">
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" /> Salin link
                    </Button>
                    <a
                      href={shareUrlFor(l.token)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 min-h-[44px] sm:min-h-[36px] px-3 py-1.5 text-xs rounded-lg font-medium cursor-pointer bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284c7]"
                    >
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" /> Buka
                    </a>
                    <Button size="sm" variant="danger" onClick={() => setRevokeTarget(l)} className="min-h-[44px] sm:min-h-[36px]">
                      <Ban className="w-3.5 h-3.5" aria-hidden="true" /> Cabut
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <Modal isOpen={Boolean(revokeTarget)} onClose={() => setRevokeTarget(null)} title="Cabut link?" size="sm">
        {revokeTarget && (
          <div className="space-y-4">
            <p className="text-sm text-slate-700 dark:text-slate-300">
              Link untuk <strong className="text-slate-900 dark:text-slate-100 break-all">{revokeTarget.target_name}</strong>
              {revokeTarget.recipients?.length ? ` untuk ${revokeTarget.recipients.map((r) => r.name).join(", ")}` : ""} langsung berhenti bekerja. Penerima akan melihat pesan bahwa link sudah dicabut. Tindakan ini tidak bisa dibatalkan, tapi Anda bisa membuat link baru.
            </p>
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
              <Button variant="secondary" onClick={() => setRevokeTarget(null)}>Batal</Button>
              <Button
                onClick={handleRevoke}
                disabled={revoking}
                className="!bg-red-600 hover:!bg-red-700 !text-white !shadow-none"
              >
                {revoking ? "Mencabut..." : "Cabut link"}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

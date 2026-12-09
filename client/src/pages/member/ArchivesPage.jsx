import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Folder, FileText, AlertTriangle, Archive, Eye, Lock, LockOpen, Plus, Check, ShoppingBasket, Clock,
} from "lucide-react";
import api from "../../api/axios";
import { useAuth } from "../../contexts/AuthContext";
import Button from "../../components/ui/Button";
import Modal from "../../components/ui/Modal";
import DriveFolderBrowser from "../../components/ui/DriveFolderBrowser";
import FilterChips from "../../components/ui/FilterChips";
import FilterBar from "../../components/ui/FilterBar";
import PageHeader from "../../components/ui/PageHeader";
import CatalogCode from "../../components/ui/CatalogCode";
import { SkeletonTable } from "../../components/ui/Skeleton";
import EmptyState from "../../components/ui/EmptyState";
import { useToast } from "../../contexts/ToastContext";
import { useBorrowCart, MAX_CART_ITEMS } from "../../contexts/BorrowCartContext";
import BorrowCheckoutModal from "../../components/ui/BorrowCheckoutModal";

const CATEGORIES = [
  "arsip_divisi", "arsip_karya", "arsip_inovasi", "lpj", "arsip_kegiatan", "proposal",
  "surat_masuk", "surat_keluar", "notulen", "sk", "keuangan", "sertifikat",
];

const categoryLabel = (c) => (c || "").split(",").map((x) => x.replace(/_/g, " ")).join(", ");

// What the member can do with an archive right now. Drives the status text
// and the single action button, so a row never offers two paths to one goal.
const STATE_META = {
  open:     { icon: LockOpen,      text: "Bisa dibuka",          cls: "text-emerald-700 dark:text-emerald-400" },
  locked:   { icon: Lock,          text: "Perlu dipinjam",       cls: "text-slate-600 dark:text-slate-400" },
  in_cart:  { icon: ShoppingBasket, text: "Di daftar pinjam",    cls: "text-[#0369a1] dark:text-sky-300" },
  pending:  { icon: Clock,         text: "Menunggu persetujuan", cls: "text-amber-700 dark:text-amber-400" },
};

export default function ArchivesPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const cart = useBorrowCart();
  const [archives, setArchives] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [filterCat, setFilterCat] = useState("");
  const [filterYear, setFilterYear] = useState("");
  const [filterType, setFilterType] = useState("");
  const [availableYears, setAvailableYears] = useState([]);
  const [previewModal, setPreviewModal] = useState({ open: false, archive: null, previewUrl: null });
  const [openingId, setOpeningId] = useState(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  // archive_id -> "approved" | "pending" for this member's live requests
  const [requestStatus, setRequestStatus] = useState({});

  const fetchMyRequests = () => {
    api.get("/access-requests/my")
      .then((r) => {
        const map = {};
        const now = new Date();
        (r.data.requests || []).forEach((q) => {
          if (q.expired_at && new Date(q.expired_at) <= now) return;
          if (q.status === "approved") map[q.archive_id] = "approved";
          else if (q.status === "pending" && map[q.archive_id] !== "approved") map[q.archive_id] = "pending";
        });
        setRequestStatus(map);
      })
      .catch(() => setRequestStatus({}));
  };

  const fetchArchives = () => {
    setLoading(true);
    setLoadError("");
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (filterCat) params.set("category", filterCat);
    if (filterYear) params.set("year", filterYear);
    if (filterType) params.set("drive_type", filterType);
    api.get(`/archives?${params}`)
      .then((r) => setArchives(r.data.archives || []))
      .catch((err) => {
        setArchives([]);
        setLoadError(err.response?.data?.message || "Daftar arsip gagal dimuat.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    api.get("/archives/years")
      .then((res) => setAvailableYears(res.data.years || []))
      .catch(() => setAvailableYears([]));
    fetchMyRequests();
  }, []);

  useEffect(() => {
    const t = setTimeout(fetchArchives, search ? 300 : 0);
    return () => clearTimeout(t);
  }, [search, filterCat, filterYear, filterType]);

  const hasRoleAccess = (a) => user?.role === "admin" || (a.access_level || "").split(",").includes(user?.role);
  const stateOf = (a) => {
    if (hasRoleAccess(a) || requestStatus[a.id] === "approved") return "open";
    if (requestStatus[a.id] === "pending") return "pending";
    return cart.has(a.id) ? "in_cart" : "locked";
  };

  const toggleCart = (a) => {
    if (cart.has(a.id)) {
      cart.remove(a.id);
      return;
    }
    if (!cart.add(a)) showToast(`Daftar pinjam maksimal ${MAX_CART_ITEMS} arsip. Ajukan dulu yang sudah ada.`, "error");
  };

  const handleOpenDoc = async (archive) => {
    setOpeningId(archive.id);
    try {
      const previewRes = await api.get(`/archives/${archive.id}/preview`);
      setPreviewModal({ open: true, archive, previewUrl: previewRes.data.previewUrl });
    } catch (err) {
      showToast(err.response?.data?.message || "Dokumen gagal dibuka.", "error");
      fetchMyRequests();
    } finally {
      setOpeningId(null);
    }
  };

  const isFiltered = Boolean(search || filterType || filterCat || filterYear);
  const resetFilters = () => {
    setSearch(""); setFilterType(""); setFilterCat(""); setFilterYear("");
  };

  const ActionButton = ({ a, state, full }) => {
    const width = full ? "w-full sm:w-auto" : "";
    if (state === "open") {
      return (
        <Button size="sm" onClick={() => handleOpenDoc(a)} disabled={openingId === a.id} className={`min-h-[44px] sm:min-h-[36px] ${width}`}>
          <Eye className="w-4 h-4" aria-hidden="true" /> {openingId === a.id ? "Membuka..." : "Buka"}
        </Button>
      );
    }
    if (state === "pending") {
      return (
        <Link
          to="/access-requests/my"
          className={`inline-flex items-center justify-center gap-2 min-h-[44px] sm:min-h-[36px] px-3 text-xs rounded-lg font-medium border border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284c7] ${width}`}
        >
          Lihat status
        </Link>
      );
    }
    const inCart = state === "in_cart";
    return (
      <Button
        size="sm"
        variant={inCart ? "secondary" : "primary"}
        onClick={() => toggleCart(a)}
        aria-pressed={inCart}
        aria-label={inCart ? `Keluarkan ${a.title} dari daftar pinjam` : `Pinjam ${a.title}`}
        className={`min-h-[44px] sm:min-h-[36px] ${width} ${inCart ? "!border-[#0284c7] !text-[#075985] dark:!text-sky-300 dark:!border-sky-500" : ""}`}
      >
        {inCart ? <Check className="w-4 h-4" aria-hidden="true" /> : <Plus className="w-4 h-4" aria-hidden="true" />}
        {inCart ? "Di daftar" : "Pinjam"}
      </Button>
    );
  };

  const StateLabel = ({ state }) => {
    const m = STATE_META[state];
    const Icon = m.icon;
    return (
      <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${m.cls}`}>
        <Icon className="w-3.5 h-3.5" aria-hidden="true" /> {m.text}
      </span>
    );
  };

  const TypeIcon = ({ a }) =>
    a.drive_type === "folder"
      ? <Folder className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" aria-label="Folder" />
      : <FileText className="w-5 h-5 text-slate-500 dark:text-slate-400 shrink-0" aria-label="File" />;

  return (
    <div className={`space-y-5 ${cart.items.length > 0 ? "pb-24" : ""}`}>
      <PageHeader
        title="Arsip"
        description="Arsip bertanda gembok perlu dipinjam dulu. Tekan Pinjam pada beberapa arsip sekaligus, lalu ajukan semuanya dalam satu pengajuan."
      />

      <div className="space-y-3">
        <FilterBar
          search={search}
          onSearch={setSearch}
          searchPlaceholder="Cari judul, nomor arsip, atau divisi"
          onReset={resetFilters}
          filters={[
            { id: "type", label: "Format", value: filterType, onChange: setFilterType,
              options: [{ value: "", label: "Semua format" }, { value: "file", label: "File" }, { value: "folder", label: "Folder" }] },
            { id: "year", label: "Periode", value: filterYear, onChange: setFilterYear,
              options: [{ value: "", label: "Semua periode" }, ...availableYears.map((y) => ({ value: String(y), label: `Periode ${y}` }))] },
          ]}
        />
        <FilterChips categories={CATEGORIES} selected={filterCat} onSelect={setFilterCat} multiple allLabel="Semua kategori" />
      </div>

      {loading ? (
        <SkeletonTable rows={6} cols={5} />
      ) : loadError ? (
        <div role="alert" className="p-4 rounded-xl border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/10 text-sm text-red-700 dark:text-red-300 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <span>{loadError}</span>
          <Button size="sm" variant="secondary" onClick={fetchArchives}>Coba lagi</Button>
        </div>
      ) : archives.length === 0 ? (
        <EmptyState
          icon={Archive}
          title={isFiltered ? "Tidak ada arsip yang cocok" : "Belum ada arsip"}
          description={isFiltered ? "Ubah kata kunci atau hapus filter untuk melihat arsip lain." : "Pengurus belum mengunggah arsip yang bisa dilihat anggota."}
          actionLabel={isFiltered ? "Hapus filter" : undefined}
          onAction={isFiltered ? resetFilters : undefined}
        />
      ) : (
        <>
          {/* Phones: one card per archive, action always visible */}
          <ul className="md:hidden space-y-2.5">
            {archives.map((a) => {
              const state = stateOf(a);
              return (
                <li
                  key={a.id}
                  className={`rounded-xl border p-4 ${state === "in_cart" ? "border-[#0284c7]/50 bg-sky-50/60 dark:bg-sky-950/20 dark:border-sky-700" : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"}`}
                >
                  <div className="flex items-start gap-3">
                    <TypeIcon a={a} />
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-slate-900 dark:text-slate-100 break-words">{a.title}</div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
                        <CatalogCode>{a.archive_number}</CatalogCode>
                        <span>Periode {a.year}</span>
                        <span className="capitalize">{categoryLabel(a.category)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <StateLabel state={state} />
                    <ActionButton a={a} state={state} />
                  </div>
                </li>
              );
            })}
          </ul>

          {/* Tablet and up: table */}
          <div className="hidden md:block bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="border-b border-slate-200 dark:border-slate-800">
                <tr className="text-left text-xs font-semibold text-slate-600 dark:text-slate-400">
                  <th scope="col" className="px-4 py-3">Arsip</th>
                  <th scope="col" className="px-4 py-3">Kategori</th>
                  <th scope="col" className="px-4 py-3">Periode</th>
                  <th scope="col" className="px-4 py-3">Akses</th>
                  <th scope="col" className="px-4 py-3 text-right"><span className="sr-only">Aksi</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {archives.map((a) => {
                  const state = stateOf(a);
                  return (
                    <tr key={a.id} className={state === "in_cart" ? "bg-sky-50/60 dark:bg-sky-950/20" : "hover:bg-slate-50 dark:hover:bg-slate-800/40"}>
                      <td className="px-4 py-3">
                        <div className="flex items-start gap-3">
                          <TypeIcon a={a} />
                          <div className="min-w-0">
                            <div className="font-medium text-slate-900 dark:text-slate-100 max-w-md truncate" title={a.title}>{a.title}</div>
                            <div className="mt-1 flex items-center gap-2">
                              <CatalogCode>{a.archive_number}</CatalogCode>
                              {a.division && <span className="text-xs text-slate-600 dark:text-slate-400 truncate">{a.division}</span>}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-700 dark:text-slate-300 capitalize">{categoryLabel(a.category)}</td>
                      <td className="px-4 py-3 text-slate-700 dark:text-slate-300 tabular-nums">{a.year}</td>
                      <td className="px-4 py-3"><StateLabel state={state} /></td>
                      <td className="px-4 py-3 text-right"><ActionButton a={a} state={state} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Checkout bar: visible while the borrow list has items */}
      {cart.items.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 lg:left-64 z-20 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
            <div className="min-w-0 text-sm">
              <div className="font-semibold text-slate-900 dark:text-slate-100">{cart.items.length} arsip di daftar pinjam</div>
              <div className="text-xs text-slate-600 dark:text-slate-400 truncate">
                {cart.items.filter((i) => i.drive_type !== "folder").length} file, {cart.items.filter((i) => i.drive_type === "folder").length} folder
              </div>
            </div>
            <Button onClick={() => setCheckoutOpen(true)} className="shrink-0 min-h-[44px]">
              <ShoppingBasket className="w-4 h-4" aria-hidden="true" /> Ajukan pinjam
            </Button>
          </div>
        </div>
      )}

      {checkoutOpen && <BorrowCheckoutModal onClose={() => setCheckoutOpen(false)} onSubmitted={fetchMyRequests} />}

      <Modal
        isOpen={previewModal.open}
        onClose={() => setPreviewModal({ open: false, archive: null, previewUrl: null })}
        title={previewModal.archive?.title || "Pratinjau"}
        size="xl"
      >
        <div className="space-y-4">
          <div className="flex items-center flex-wrap gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
            <CatalogCode>{previewModal.archive?.archive_number}</CatalogCode>
            <span>Periode {previewModal.archive?.year}</span>
            <span className="capitalize">{categoryLabel(previewModal.archive?.category)}</span>
          </div>

          <p className="flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300">
            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            Hanya untuk ditinjau. Jangan sebarkan isi arsip ke luar organisasi.
          </p>

          {previewModal.archive?.drive_type === "folder" ? (
            <DriveFolderBrowser
              rootFolderId={previewModal.archive?.drive_file_id}
              rootFolderName={previewModal.archive?.title}
              searchItems={(q) => api.get(`/archives/${previewModal.archive.id}/search`, { params: { q } })}
            />
          ) : (
            <div className="rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 relative bg-slate-900 h-[60vh] sm:h-[520px]">
              {previewModal.previewUrl && (
                <>
                  <iframe src={previewModal.previewUrl} className="w-full h-full" title={previewModal.archive?.title || "Pratinjau dokumen"} allow="autoplay" />
                  <div className="absolute top-0 right-0 w-16 h-16 z-10 bg-transparent cursor-not-allowed" title="Pop-out dibatasi" />
                </>
              )}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}

import { useState } from "react";
import { Link } from "react-router-dom";
import { Folder, FileText, X, CheckCircle2, AlertCircle } from "lucide-react";
import api from "../../api/axios";
import Modal from "./Modal";
import Button from "./Button";
import { Textarea } from "./Input";
import { useBorrowCart } from "../../contexts/BorrowCartContext";
import { useToast } from "../../contexts/ToastContext";

// Mount only while open so each checkout starts from a clean form.
export default function BorrowCheckoutModal({ onClose, onSubmitted }) {
  const { items, remove, removeMany } = useBorrowCart();
  const { showToast } = useToast();
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  const fileCount = items.filter((i) => i.drive_type !== "folder").length;
  const folderCount = items.length - fileCount;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!reason.trim()) {
      setError("Tulis alasan peminjaman dulu.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const res = await api.post("/access-requests/checkout", {
        archive_ids: items.map((i) => i.id),
        reason,
      });
      settle(res.data);
      showToast(res.data.message, "success");
    } catch (err) {
      if (err.response?.status === 409 && err.response.data?.skipped) {
        settle(err.response.data);
      } else {
        setError(err.response?.data?.message || "Gagal mengirim pengajuan. Coba lagi.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Everything the server answered for leaves the cart: created items are
  // done, skipped ones would be skipped again.
  const settle = (data) => {
    const created = data.created || [];
    const skipped = data.skipped || [];
    removeMany([...created.map((c) => c.archive_id), ...skipped.map((s) => s.archive_id)]);
    setResult({ created, skipped });
    onSubmitted?.();
  };

  return (
    <Modal isOpen onClose={onClose} title={result ? "Pengajuan terkirim" : "Daftar Pinjam"} size="md">
      {result ? (
        <div className="space-y-4">
          {result.created.length > 0 ? (
            <div className="flex items-start gap-3 p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
              <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
              <div className="text-sm text-emerald-900 dark:text-emerald-200">
                <p className="font-semibold">
                  {result.created.length === 1 ? "1 arsip diajukan." : `${result.created.length} arsip diajukan dalam satu pengajuan.`}
                </p>
                <p className="mt-0.5">
                  {result.created.length === 1 ? "" : "Pengurus bisa menyetujui semuanya sekaligus. "}
                  Statusnya bisa dipantau di Permintaan Akses.
                </p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-700 dark:text-slate-300">Tidak ada arsip baru yang diajukan.</p>
          )}

          {result.skipped.length > 0 && (
            <div>
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200 mb-2">Tidak ikut diajukan:</p>
              <ul className="space-y-1.5">
                {result.skipped.map((s) => (
                  <li key={s.archive_id} className="flex items-start gap-2 text-sm">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                    <span className="text-slate-700 dark:text-slate-300">
                      <span className="font-medium text-slate-900 dark:text-slate-100">{s.title || `Arsip #${s.archive_id}`}</span>: {s.reason}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
            <Button variant="secondary" onClick={onClose}>Tutup</Button>
            <Link
              to="/access-requests/my"
              onClick={onClose}
              className="inline-flex items-center justify-center min-h-[40px] px-4 py-2 text-sm rounded-lg font-medium cursor-pointer bg-[#0284c7] hover:bg-[#0369a1] active:bg-[#075985] text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284c7] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
            >
              Lihat status pengajuan
            </Link>
          </div>
        </div>
      ) : items.length === 0 ? (
        <div className="text-center py-6">
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">Daftar pinjam masih kosong.</p>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Tekan "Pinjam" pada arsip yang ingin dibuka, lalu ajukan semuanya sekaligus dari sini.
          </p>
          <Button variant="secondary" className="mt-4" onClick={onClose}>Kembali ke daftar arsip</Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {items.length} arsip ({fileCount} file, {folderCount} folder) akan diajukan dengan satu alasan.
          </p>

          <ul className="divide-y divide-slate-100 dark:divide-slate-700/60 border border-slate-200 dark:border-slate-700 rounded-xl max-h-64 overflow-y-auto">
            {items.map((i) => {
              const Icon = i.drive_type === "folder" ? Folder : FileText;
              return (
                <li key={i.id} className="flex items-center gap-3 pl-3 pr-1 py-1.5">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${i.drive_type === "folder" ? "text-amber-600 dark:text-amber-400" : "text-emerald-600 dark:text-emerald-400"}`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate" title={i.title}>{i.title}</div>
                    <div className="text-xs text-slate-600 dark:text-slate-400">
                      {i.drive_type === "folder" ? "Folder" : "File"} · {i.archive_number} · Periode {i.year}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => remove(i.id)}
                    aria-label={`Keluarkan ${i.title} dari daftar pinjam`}
                    title="Keluarkan dari daftar"
                    className="cursor-pointer shrink-0 w-11 h-11 flex items-center justify-center rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 dark:text-slate-400 dark:hover:text-red-400 dark:hover:bg-red-500/10 active:bg-red-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284c7]"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>

          <Textarea
            id="borrow-reason"
            label="Alasan peminjaman"
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              if (error) setError("");
            }}
            placeholder="Contoh: referensi penulisan karya PPKO tim kami"
            rows={3}
            error={error}
          />

          <p className="text-xs text-slate-600 dark:text-slate-400">
            Pengurus menentukan lama akses saat menyetujui. Arsip yang sudah bisa Anda buka atau masih menunggu persetujuan akan dilewati otomatis.
          </p>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
            <Button type="button" variant="secondary" onClick={onClose}>Lanjut pilih arsip</Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Mengirim..." : `Ajukan ${items.length} arsip`}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}

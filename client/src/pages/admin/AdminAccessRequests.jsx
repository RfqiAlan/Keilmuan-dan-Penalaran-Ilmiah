import { Fragment, useEffect, useState } from "react";
import { KeyRound, Check, X, Layers } from "lucide-react";
import api from "../../api/axios";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Modal from "../../components/ui/Modal";
import { Select, Textarea } from "../../components/ui/Input";
import { SkeletonTable } from "../../components/ui/Skeleton";
import EmptyState from "../../components/ui/EmptyState";
import { useToast } from "../../contexts/ToastContext";

export default function AdminAccessRequests() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState("pending");
  const [actionModal, setActionModal] = useState({ open: false, type: "", request: null });
  const [note, setNote] = useState("");
  const [duration, setDuration] = useState("1d");
  const [processing, setProcessing] = useState(false);
  const { showToast } = useToast();

  const fetchRequests = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (filterStatus) params.set("status", filterStatus);
    api.get(`/access-requests?${params}`)
      .then((r) => setRequests(r.data.requests || []))
      .catch(() => setRequests([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchRequests();
  }, [filterStatus]);

  const openAction = (type, request) => {
    setNote("");
    setDuration("1d");
    setActionModal({ open: true, type, request });
  };

  // Rows from one checkout share a batch_id; show them under one header.
  const batchItems = (batchId) => requests.filter((r) => r.batch_id === batchId);
  const isBatchStart = (r, i) => r.batch_id && r.batch_size > 1 && (i === 0 || requests[i - 1].batch_id !== r.batch_id);

  const openBatchAction = (type, first) => {
    setNote("");
    setDuration("1d");
    const items = batchItems(first.batch_id).filter((r) => r.status === "pending");
    setActionModal({ open: true, type, request: { ...first, batchPending: items } });
  };

  const handleAction = async () => {
    setProcessing(true);
    const { type, request } = actionModal;
    try {
      if (type === "approve_batch" || type === "reject_batch") {
        const verb = type === "approve_batch" ? "approve" : "reject";
        const res = await api.put(`/access-requests/batch/${request.batch_id}/${verb}`, { admin_note: note, duration });
        showToast(res.data.message, verb === "approve" ? "success" : "info");
      } else if (type === "approve") {
        await api.put(`/access-requests/${request.id}/approve`, { admin_note: note, duration });
        showToast("Permintaan akses berhasil disetujui!", "success");
      } else {
        await api.put(`/access-requests/${request.id}/reject`, { admin_note: note });
        showToast("Permintaan akses telah ditolak.", "info");
      }
      setActionModal({ open: false, type: "", request: null });
      fetchRequests();
    } catch (err) {
      const msg = err.response?.data?.message || "Gagal memproses permintaan akses.";
      showToast(msg, "error");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
          Permintaan Akses Dokumen
        </h1>
        <p className="text-slate-600 dark:text-slate-400 text-sm mt-1">
          Tinjau dan beri izin akses pada dokumen arsip terbatas
        </p>
      </div>

      <div className="flex gap-3">
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="cursor-pointer bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-slate-100 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0284c7] shadow-xs w-full sm:w-auto"
        >
          <option value="">Semua Status</option>
          {["pending", "approved", "rejected", "expired"].map((s) => (
            <option key={s} value={s}>
              {s.toUpperCase()}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <SkeletonTable rows={6} cols={7} />
      ) : requests.length === 0 ? (
        <EmptyState
          icon={KeyRound}
          title="Tidak Ada Permintaan Akses"
          description={
            filterStatus === "pending"
              ? "Tidak ada permohonan akses arsip yang menunggu persetujuan saat ini."
              : "Belum ada catatan permintaan akses dengan status ini."
          }
          actionLabel={filterStatus !== "" ? "Tampilkan Semua Status" : undefined}
          onAction={filterStatus !== "" ? () => setFilterStatus("") : undefined}
        />
      ) : (
        <div className="bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 rounded-xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[740px]">
              <thead className="bg-slate-50 dark:bg-slate-800/90 border-b border-slate-200 dark:border-slate-700/60">
                <tr>
                  {["User", "Dokumen", "Alasan", "Status", "Tgl Request", "Kedaluwarsa", "Aksi"].map(
                    (h) => (
                      <th
                        key={h}
                        className="text-left px-4 py-3 text-slate-600 dark:text-slate-400 font-semibold text-xs uppercase tracking-wider"
                      >
                        {h}
                      </th>
                    )
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700/40">
                {requests.map((r, i) => {
                  const inBatch = r.batch_id && r.batch_size > 1;
                  const pendingInBatch = inBatch ? batchItems(r.batch_id).filter((x) => x.status === "pending").length : 0;
                  return (
                  <Fragment key={r.id}>
                  {isBatchStart(r, i) && (
                    <tr className="bg-sky-50/70 dark:bg-sky-950/20">
                      <td colSpan={7} className="px-4 py-2.5">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                          <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 min-w-0">
                            <Layers className="w-4 h-4 shrink-0 text-[#0369a1] dark:text-[#38bdf8]" aria-hidden="true" />
                            <span className="truncate">
                              <strong className="text-slate-900 dark:text-slate-100">Pengajuan #{r.batch_id}</strong> oleh {r.user_name}: {r.batch_size} arsip dalam satu checkout
                              {pendingInBatch > 0 && pendingInBatch < r.batch_size ? `, ${pendingInBatch} masih menunggu` : ""}
                            </span>
                          </div>
                          {pendingInBatch > 0 && (
                            <div className="flex items-center gap-1.5 shrink-0">
                              <Button size="sm" variant="success" onClick={() => openBatchAction("approve_batch", r)}>
                                <Check className="w-3.5 h-3.5" aria-hidden="true" /> Setujui semua ({pendingInBatch})
                              </Button>
                              <Button size="sm" variant="danger" onClick={() => openBatchAction("reject_batch", r)}>
                                <X className="w-3.5 h-3.5" aria-hidden="true" /> Tolak semua
                              </Button>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                  <tr
                    className={`hover:bg-slate-50/70 dark:hover:bg-slate-700/30 transition-colors ${inBatch ? "bg-sky-50/30 dark:bg-sky-950/10" : ""}`}
                  >
                    <td className="px-4 py-3.5">
                      <div className="text-slate-900 dark:text-slate-100 font-medium">
                        {r.user_name}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {r.user_email}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div
                        className="text-slate-900 dark:text-slate-100 font-medium max-w-44 truncate"
                        title={r.archive_title}
                      >
                        {r.archive_title}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 capitalize">
                        {r.archive_category?.replace(/_/g, " ")}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300 max-w-44 truncate text-xs" title={r.reason}>
                      {r.reason}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge status={r.status} />
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 dark:text-slate-400 text-xs">
                      {new Date(r.requested_at).toLocaleDateString("id-ID")}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 dark:text-slate-400 text-xs">
                      {r.expired_at ? new Date(r.expired_at).toLocaleDateString("id-ID") : "-"}
                    </td>
                    <td className="px-4 py-3.5">
                      {r.status === "pending" && (
                        <div className="flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="success"
                            onClick={() => openAction("approve", r)}
                            title="Setujui Izin Akses"
                          >
                            <Check className="w-3.5 h-3.5 mr-1" /> Setujui
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() => openAction("reject", r)}
                            title="Tolak Permintaan"
                          >
                            <X className="w-3.5 h-3.5 mr-1" /> Tolak
                          </Button>
                        </div>
                      )}
                    </td>
                  </tr>
                  </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Action Modal */}
      <Modal
        isOpen={actionModal.open}
        onClose={() => setActionModal({ open: false, type: "", request: null })}
        title={
          actionModal.type === "approve_batch"
            ? "Setujui Semua Arsip di Pengajuan"
            : actionModal.type === "reject_batch"
            ? "Tolak Semua Arsip di Pengajuan"
            : actionModal.type === "approve"
            ? "Setujui Akses Dokumen"
            : "Tolak Permintaan Akses"
        }
        size="sm"
      >
        <div className="space-y-4">
          {actionModal.request && (
            <div className="p-3.5 bg-sky-50 dark:bg-slate-700/40 rounded-xl text-sm border border-sky-100 dark:border-slate-600 space-y-1">
              <div className="text-slate-900 dark:text-slate-100 font-semibold">
                {actionModal.request.user_name}
              </div>
              {actionModal.request.batchPending ? (
                <ul className="text-slate-600 dark:text-slate-300 text-xs list-disc pl-4 space-y-0.5">
                  {actionModal.request.batchPending.map((x) => (
                    <li key={x.id}>{x.archive_title}</li>
                  ))}
                </ul>
              ) : (
                <div className="text-slate-600 dark:text-slate-300 text-xs">
                  Dokumen: {actionModal.request.archive_title}
                </div>
              )}
              <div className="text-slate-500 dark:text-slate-400 text-xs italic pt-1">
                "{actionModal.request.reason}"
              </div>
            </div>
          )}

          {(actionModal.type === "approve" || actionModal.type === "approve_batch") && (
            <Select
              label="Durasi Akses Diberikan"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
            >
              <option value="1h">1 Jam</option>
              <option value="2h">2 Jam</option>
              <option value="4h">4 Jam</option>
              <option value="8h">8 Jam</option>
              <option value="12h">12 Jam</option>
              <option value="1d">1 x 24 Jam (Standar)</option>
              <option value="3d">3 Hari</option>
              <option value="7d">7 Hari (1 Minggu)</option>
              <option value="permanent">Permanen</option>
            </Select>
          )}

          <Textarea
            label="Catatan Admin (opsional)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Tambahkan catatan untuk pemohon..."
            rows={3}
          />

          <div className="flex gap-3 justify-end pt-2">
            <Button
              variant="secondary"
              onClick={() => setActionModal({ open: false, type: "", request: null })}
            >
              Batal
            </Button>
            <Button
              variant={actionModal.type.startsWith("reject") ? "danger" : "success"}
              onClick={handleAction}
              disabled={processing}
            >
              {processing
                ? "Memproses..."
                : actionModal.type === "approve_batch"
                ? `Beri akses ${actionModal.request?.batchPending?.length || ""} arsip`
                : actionModal.type === "reject_batch"
                ? "Tolak semua"
                : actionModal.type === "approve"
                ? "Beri Akses"
                : "Tolak Permintaan"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

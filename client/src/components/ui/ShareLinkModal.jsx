import { useState } from "react";
import { Folder, FileText, Copy, Check, ExternalLink } from "lucide-react";
import api from "../../api/axios";
import Modal from "./Modal";
import Button from "./Button";
import { Select } from "./Input";
import RecipientPicker from "./RecipientPicker";
import { useToast } from "../../contexts/ToastContext";
import { shareUrlFor, copyText } from "../../utils/shareLink";

const EXPIRY_OPTIONS = [
  { value: "1", label: "1 hari" },
  { value: "7", label: "7 hari" },
  { value: "30", label: "30 hari" },
  { value: "90", label: "90 hari" },
  { value: "", label: "Tidak ada batas (cabut manual)" },
];

/**
 * target: null to share the archive itself, or a Drive item
 *   `{ id, name, isFolder }` inside a folder archive.
 * path: folder ids from the archive root to the folder holding `target`.
 * Mount it only while open so every share starts from a clean form.
 */
export default function ShareLinkModal({ isOpen, onClose, archive, target, path = [] }) {
  const { showToast } = useToast();
  const [form, setForm] = useState({ recipients: [], expires_in_days: "7" });
  const [recipientError, setRecipientError] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState(null);
  const [copied, setCopied] = useState(false);

  if (!archive) return null;

  const isFolder = target ? target.isFolder : archive.drive_type === "folder";
  const targetName = target ? target.name : archive.title;
  const TypeIcon = isFolder ? Folder : FileText;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.recipients.length === 0) {
      setRecipientError("Pilih minimal satu penerima.");
      document.getElementById("share-recipients")?.focus();
      return;
    }
    setSaving(true);
    setError("");
    try {
      const res = await api.post("/share-links", {
        archive_id: archive.id,
        target_id: target?.id || null,
        path,
        recipient_ids: form.recipients.map((u) => u.id),
        expires_in_days: form.expires_in_days ? Number(form.expires_in_days) : null,
      });
      setCreated(res.data.link);
      const url = shareUrlFor(res.data.link.token);
      if (await copyText(url)) {
        setCopied(true);
        showToast("Link dibuat dan sudah disalin.", "success");
      } else {
        showToast("Link dibuat. Salin dari kotak di bawah.", "success");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Gagal membuat link.");
    } finally {
      setSaving(false);
    }
  };

  const handleCopy = async () => {
    if (await copyText(shareUrlFor(created.token))) {
      setCopied(true);
      showToast("Link disalin.", "success");
    } else {
      showToast("Browser menolak akses clipboard. Salin manual dari kotak link.", "error");
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={isFolder ? "Bagikan Folder" : "Bagikan File"} size="md">
      <div className="space-y-5">
        {/* What is being shared */}
        <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700">
          <div
            className={`shrink-0 w-10 h-10 rounded-lg flex items-center justify-center ${
              isFolder
                ? "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400"
                : "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400"
            }`}
          >
            <TypeIcon className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 break-words">{targetName}</div>
            <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 break-words">
              {target ? `Di dalam arsip ${archive.title}` : `Arsip ${archive.archive_number} · Periode ${archive.year}`}
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              {isFolder
                ? "Penerima bisa membuka semua subfolder dan file di dalamnya, tidak bisa keluar dari folder ini."
                : "Penerima hanya bisa melihat file ini."}
            </div>
          </div>
        </div>

        {created ? (
          <div className="space-y-3">
            <label htmlFor="share-link-url" className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Link siap dikirim
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="share-link-url"
                readOnly
                value={shareUrlFor(created.token)}
                onFocus={(e) => e.target.select()}
                className="flex-1 min-w-0 bg-slate-50 dark:bg-slate-900/60 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-slate-100 rounded-lg px-3 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#0284c7]"
              />
              <Button type="button" onClick={handleCopy} className="shrink-0">
                {copied ? <Check className="w-4 h-4" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}
                {copied ? "Tersalin" : "Salin"}
              </Button>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Hanya bisa dibuka {created.recipients?.map((r) => r.name).join(", ")} setelah login.{" "}
              {created.expires_at
                ? `Berlaku sampai ${new Date(created.expires_at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}.`
                : "Berlaku sampai dicabut."}{" "}
              Link bisa dicabut kapan saja dari menu Link Berbagi.
            </p>
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
              <Button type="button" variant="secondary" onClick={onClose}>Selesai</Button>
              <a
                href={shareUrlFor(created.token)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 text-sm rounded-lg font-medium cursor-pointer bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284c7] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
              >
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
                Coba buka
              </a>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <RecipientPicker
              value={form.recipients}
              onChange={(recipients) => { setForm({ ...form, recipients }); setRecipientError(""); }}
              error={recipientError}
            />

            <Select
              id="share-expiry"
              label="Masa berlaku"
              value={form.expires_in_days}
              onChange={(e) => setForm({ ...form, expires_in_days: e.target.value })}
            >
              {EXPIRY_OPTIONS.map((o) => (
                <option key={o.label} value={o.value}>{o.label}</option>
              ))}
            </Select>

            {error && (
              <p role="alert" className="p-3 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-lg text-sm text-red-700 dark:text-red-300">
                {error}
              </p>
            )}

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
              <Button type="button" variant="secondary" onClick={onClose}>Batal</Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Membuat link..." : "Buat link"}
              </Button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
}

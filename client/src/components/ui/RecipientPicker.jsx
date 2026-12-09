import { useEffect, useMemo, useState } from "react";
import { Search, X, Check } from "lucide-react";
import api from "../../api/axios";

const ROLE_LABELS = {
  admin: "Admin",
  ketua: "Ketua",
  sekretaris: "Sekretaris",
  bendahara: "Bendahara",
  koordinator: "Koordinator",
  anggota: "Anggota",
};

/**
 * Pick one or more registered, active users. `value` is an array of user
 * objects `{ id, name, nra, role }`; `onChange` receives the new array.
 */
export default function RecipientPicker({ value, onChange, error, id = "share-recipients" }) {
  const [users, setUsers] = useState([]);
  const [status, setStatus] = useState("loading");
  const [query, setQuery] = useState("");

  const fetchUsers = () =>
    api.get("/share-links/recipients")
      .then((res) => { setUsers(res.data.users || []); setStatus("ready"); })
      .catch(() => setStatus("error"));

  const load = () => { setStatus("loading"); fetchUsers(); };

  useEffect(() => { fetchUsers(); }, []);

  const selectedIds = useMemo(() => new Set(value.map((u) => u.id)), [value]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) =>
      [u.name, u.nra, ROLE_LABELS[u.role] || u.role].some((v) => v && String(v).toLowerCase().includes(q))
    );
  }, [users, query]);

  const toggle = (u) => {
    onChange(selectedIds.has(u.id) ? value.filter((v) => v.id !== u.id) : [...value, u]);
  };

  const describedBy = error ? `${id}-error` : `${id}-hint`;

  return (
    <fieldset className="space-y-2" aria-describedby={describedBy}>
      <legend className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
        Dibagikan untuk <span className="text-red-600 dark:text-red-400" aria-hidden="true">*</span>
      </legend>
      <p id={`${id}-hint`} className="text-xs text-slate-600 dark:text-slate-400">
        Hanya akun yang dipilih yang bisa membuka link ini, dan harus login dulu.
      </p>

      {value.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Penerima terpilih">
          {value.map((u) => (
            <li key={u.id}>
              <button
                type="button"
                onClick={() => toggle(u)}
                aria-label={`Hapus ${u.name} dari penerima`}
                className="inline-flex items-center gap-1.5 min-h-[32px] pl-2.5 pr-1.5 rounded-md text-xs font-medium bg-sky-50 dark:bg-sky-950/40 text-[#075985] dark:text-sky-200 border border-sky-200 dark:border-sky-800 hover:bg-sky-100 dark:hover:bg-sky-900/50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284c7]"
              >
                {u.name}
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="border border-slate-300 dark:border-slate-600 rounded-lg overflow-hidden">
        <div className="relative border-b border-slate-200 dark:border-slate-700">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
          <input
            id={id}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama atau NRA"
            aria-label="Cari penerima berdasarkan nama atau NRA"
            className="w-full min-h-[44px] bg-white dark:bg-slate-900/60 text-slate-900 dark:text-slate-100 pl-9 pr-3 text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[#0284c7]"
          />
        </div>

        <div className="max-h-56 overflow-y-auto bg-white dark:bg-slate-900/40">
          {status === "loading" ? (
            <p className="px-3 py-4 text-sm text-slate-600 dark:text-slate-400" role="status">Memuat daftar pengguna...</p>
          ) : status === "error" ? (
            <div className="px-3 py-4 text-sm text-red-700 dark:text-red-300" role="alert">
              Daftar pengguna gagal dimuat.{" "}
              <button type="button" onClick={load} className="underline underline-offset-2 font-semibold cursor-pointer">
                Coba lagi
              </button>
            </div>
          ) : filtered.length === 0 ? (
            <p className="px-3 py-4 text-sm text-slate-600 dark:text-slate-400">
              {users.length === 0 ? "Belum ada pengguna aktif." : `Tidak ada pengguna yang cocok dengan "${query.trim()}".`}
            </p>
          ) : (
            <ul>
              {filtered.map((u) => {
                const checked = selectedIds.has(u.id);
                return (
                  <li key={u.id}>
                    <label className="flex items-center gap-3 min-h-[48px] px-3 py-2 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/60 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-inset has-[:focus-visible]:ring-[#0284c7]">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggle(u)}
                        className="sr-only"
                      />
                      <span
                        className={`shrink-0 w-5 h-5 rounded border flex items-center justify-center ${
                          checked ? "bg-[#0284c7] border-[#0284c7] text-white" : "border-slate-400 dark:border-slate-500"
                        }`}
                        aria-hidden="true"
                      >
                        {checked && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium text-slate-900 dark:text-slate-100 truncate">{u.name}</span>
                        <span className="block text-xs text-slate-600 dark:text-slate-400 truncate">
                          {[u.nra ? `NRA ${u.nra}` : null, ROLE_LABELS[u.role] || u.role].filter(Boolean).join(" · ")}
                        </span>
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs font-medium text-red-700 dark:text-red-300">{error}</p>
      )}
    </fieldset>
  );
}

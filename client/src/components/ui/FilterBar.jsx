import { useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";

/**
 * Search stays visible everywhere. Other filters sit inline from `sm` up;
 * on phones they fold behind one "Filter" button so the data is not pushed
 * below a stack of dropdowns.
 *
 * filters: [{ id, label, value, onChange, options: [{ value, label }] }]
 */
export default function FilterBar({ search, onSearch, searchPlaceholder = "Cari...", filters = [], onReset }) {
  const [open, setOpen] = useState(false);
  const activeCount = filters.filter((f) => f.value).length;

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="w-full min-h-[44px] bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg pl-9 pr-3 text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0284c7] focus:border-transparent"
          />
        </div>
        {filters.length > 0 && (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="filterbar-panel"
            className="sm:hidden shrink-0 inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284c7]"
          >
            <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
            Filter
            {activeCount > 0 && (
              <span className="min-w-[20px] h-5 px-1 rounded bg-[#0284c7] text-white text-xs font-bold flex items-center justify-center">{activeCount}</span>
            )}
          </button>
        )}
      </div>

      {filters.length > 0 && (
        <div
          id="filterbar-panel"
          className={`${open ? "grid" : "hidden"} sm:flex grid-cols-1 gap-2 sm:flex-wrap sm:items-center`}
        >
          {filters.map((f) => (
            <label key={f.id} className="flex flex-col gap-1 sm:block">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300 sm:sr-only">{f.label}</span>
              <select
                value={f.value}
                onChange={(e) => f.onChange(e.target.value)}
                className={`w-full sm:w-auto min-h-[44px] sm:min-h-[40px] bg-white dark:bg-slate-900 border rounded-lg px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0284c7] ${
                  f.value
                    ? "border-[#0284c7] text-[#075985] dark:text-sky-300 dark:border-sky-500 font-medium"
                    : "border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200"
                }`}
              >
                {f.options.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </label>
          ))}
          {onReset && (activeCount > 0 || search) && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center justify-center gap-1 min-h-[44px] sm:min-h-[40px] px-3 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284c7]"
            >
              <X className="w-4 h-4" aria-hidden="true" /> Hapus filter
            </button>
          )}
        </div>
      )}
    </div>
  );
}

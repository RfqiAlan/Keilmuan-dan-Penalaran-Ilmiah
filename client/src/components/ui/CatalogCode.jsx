// Identity motif: archive numbers and item codes render like a library
// catalogue label (small mono text in a squared frame), the one place the
// app uses monospace. It marks "this is a reference you can quote".
export default function CatalogCode({ children, className = "" }) {
  if (!children) return null;
  return (
    <span
      className={`inline-block font-mono text-[11px] leading-none px-1.5 py-1 rounded-[3px] border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 whitespace-nowrap ${className}`}
    >
      {children}
    </span>
  );
}

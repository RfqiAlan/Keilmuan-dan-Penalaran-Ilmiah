/**
 * The SIPENA KPI symbol (open book with a circuit pen) on a white tile.
 * The tile keeps the navy half of the mark visible on the navy sidebar
 * and in dark mode. Decorative: pair it with the visible name.
 */
export default function BrandMark({ className = "w-9 h-9 rounded-lg" }) {
  return (
    <span
      className={`shrink-0 inline-flex items-center justify-center bg-white ring-1 ring-slate-200/80 dark:ring-white/10 ${className}`}
      aria-hidden="true"
    >
      <img src="/logo-mark.png" alt="" className="w-[84%] h-[84%] object-contain" draggable="false" />
    </span>
  );
}

import { useEffect, useRef, useState } from "react";
import { Folder, FileText, Share2 } from "lucide-react";
import "./FolderPeek.css";

/**
 * A Drive subfolder drawn as a navy folder. On hover or keyboard focus the
 * flap tips open and the first few things inside spring out as paper slips,
 * so you can see what is in it, or jump straight to one, before opening it.
 *
 * The contents load only on the first peek and are cached. Touch screens have
 * no hover, so a tap simply opens the folder.
 */

const MAX_SLIPS = 3;
const HOVER_DELAY = 140;

// Stable pseudo-random per slip, so the fan does not reshuffle on every render.
const jitter = (i) => {
  const x = Math.sin(i * 12.9898 + 4.1414) * 43758.5453;
  return x - Math.floor(x);
};

export default function FolderPeek({ name, sublabel = "Folder", loadPreview, onOpen, onPick, onShare }) {
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState({ status: "idle", items: [] });
  const timer = useRef(0);
  const started = useRef(false);

  useEffect(() => () => clearTimeout(timer.current), []);

  const fetchPreview = () => {
    if (started.current || !loadPreview) return;
    started.current = true;
    setPreview({ status: "loading", items: [] });
    loadPreview()
      .then((items) => setPreview({ status: "done", items: items || [] }))
      .catch(() => {
        started.current = false; // allow a retry on the next peek
        setPreview({ status: "error", items: [] });
      });
  };

  const peek = (next) => {
    clearTimeout(timer.current);
    if (!next) {
      setOpen(false);
      return;
    }
    timer.current = setTimeout(() => {
      setOpen(true);
      fetchPreview();
    }, HOVER_DELAY);
  };

  const isFinePointer = (e) => e.pointerType === "mouse" || e.pointerType === "pen";

  let slips;
  if (preview.status === "done") {
    const shown = preview.items.slice(0, MAX_SLIPS).map((item) => ({ key: item.id, label: item.name, item }));
    const rest = preview.items.length - shown.length;
    if (rest > 0) shown.push({ key: "__more", label: `+${rest} lainnya`, more: true });
    if (!shown.length) shown.push({ key: "__empty", label: "Folder kosong", inert: true });
    slips = shown;
  } else if (preview.status === "error") {
    slips = [{ key: "__err", label: "Isi tidak bisa dimuat", inert: true }];
  } else {
    slips = [{ key: "__load", label: "Memuat isi...", inert: true }];
  }

  const count = preview.status === "done" ? `${preview.items.length} item` : sublabel;

  return (
    <div
      className="folder-peek"
      data-open={open ? "" : undefined}
      style={{ "--fp-n": slips.length }}
      onPointerEnter={(e) => isFinePointer(e) && peek(true)}
      onPointerLeave={(e) => isFinePointer(e) && peek(false)}
      onFocus={() => peek(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) peek(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          e.stopPropagation();
          setOpen(false);
        }
      }}
    >
      <div className="folder-peek__folder">
        <span className="folder-peek__back" aria-hidden="true" />
        <span className="folder-peek__paper" aria-hidden="true" />
        <span className="folder-peek__front" aria-hidden="true">
          <span className="folder-peek__label">{name}</span>
          <span className="folder-peek__sub">{count}</span>
        </span>
        <button type="button" className="folder-peek__trigger" aria-label={`Buka folder ${name}`} onClick={onOpen} />
        {onShare && (
          <button
            type="button"
            className="folder-peek__share"
            onClick={onShare}
            aria-label={`Bagikan folder ${name}`}
            title="Bagikan folder ini"
          >
            <Share2 className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>
      <div className="folder-peek__slips" aria-hidden={!open}>
        {slips.map((s, i) => {
          const j = jitter(i + name.length);
          const style = {
            "--i": i,
            "--x": `${(j - 0.5) * 18}px`,
            "--y": `${-18 - (slips.length - 1 - i) * 36}px`,
            "--r": `${(j * 2 - 1) * 4}deg`,
          };
          if (s.inert) {
            return (
              <span key={s.key} className="folder-peek__slip folder-peek__slip--inert" style={style}>
                {s.label}
              </span>
            );
          }
          const Icon = s.item?.isFolder ? Folder : FileText;
          return (
            <button
              key={s.key}
              type="button"
              tabIndex={open ? 0 : -1}
              className="folder-peek__slip"
              style={style}
              title={s.label}
              onClick={() => (s.more ? onOpen() : onPick(s.item))}
            >
              {!s.more && <Icon className="w-3.5 h-3.5 shrink-0 text-[#0369a1]" aria-hidden="true" />}
              <span className="truncate">{s.label}</span>
            </button>
          );
        })}
      </div>

    </div>
  );
}

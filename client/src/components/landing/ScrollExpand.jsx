import { useEffect, useRef } from "react";

/**
 * A rounded media frame that opens to full bleed as the page scrolls.
 * The stage sticks below the site header, the title fades out as the frame
 * opens, and `children` (the real hero copy) fades in once it is full size.
 *
 * Reduced motion: no scroll track, the frame renders already open.
 */

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a || 1e-6), 0, 1);
  return t * t * (3 - 2 * t);
};

const DEFAULT_START_W = (w) => (w < 640 ? 82 : w < 1024 ? 64 : 46);
const DEFAULT_START_H = (w) => (w < 640 ? 52 : 58);

export default function ScrollExpand({
  media,
  title,
  hint,
  children,
  headerOffset = 64,
  startWidth = DEFAULT_START_W,
  startHeight = DEFAULT_START_H,
  startRadius = 24,
  mediaZoom = 1.25,
  scrollDistance = 0.9,
  holdDistance = 0.25,
  smoothing = 0.1,
  className = "",
}) {
  const trackRef = useRef(null);
  const stageRef = useRef(null);
  const frameRef = useRef(null);
  const mediaRef = useRef(null);
  const titleRef = useRef(null);
  const hintRef = useRef(null);
  const overlayRef = useRef(null);
  useEffect(() => {
    const c = { startWidth, startHeight, startRadius, mediaZoom, scrollDistance, holdDistance, smoothing, headerOffset };
    const track = trackRef.current;
    const stage = stageRef.current;
    if (!track || !stage) return undefined;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let stageH = 0;
    let sw = 46;
    let sh = 58;
    let current = 0;
    let target = 0;
    let raf = 0;

    const apply = (p) => {
      const e = smoothstep(0, 1, p);
      const w = sw + (100 - sw) * e;
      const h = sh + (100 - sh) * e;
      const r = c.startRadius * (1 - e);
      if (frameRef.current) frameRef.current.style.clipPath = `inset(${(100 - h) / 2}% ${(100 - w) / 2}% round ${r}px)`;
      if (mediaRef.current) mediaRef.current.style.transform = `scale(${c.mediaZoom + (1 - c.mediaZoom) * e})`;
      if (titleRef.current) {
        const out = smoothstep(0.35, 0.8, p);
        titleRef.current.style.opacity = `${1 - out}`;
        titleRef.current.style.transform = `translate3d(0, ${-28 * out}px, 0) scale(${1 + 0.06 * out})`;
      }
      if (hintRef.current) {
        const gone = smoothstep(0, 0.12, p);
        hintRef.current.style.opacity = `${1 - gone}`;
        hintRef.current.style.transform = `translate3d(0, ${8 * gone}px, 0)`;
      }
      if (overlayRef.current) {
        const inn = smoothstep(0.65, 1, p);
        const o = overlayRef.current;
        o.style.opacity = `${inn}`;
        o.style.transform = `translate3d(0, ${18 * (1 - inn)}px, 0)`;
        // Hidden copy must not catch taps or keyboard focus.
        o.style.visibility = inn < 0.02 ? "hidden" : "visible";
        o.style.pointerEvents = inn > 0.6 ? "auto" : "none";
      }
    };

    const measure = () => {
      const vw = window.innerWidth;
      stageH = Math.max(320, window.innerHeight - c.headerOffset);
      sw = typeof c.startWidth === "function" ? c.startWidth(vw) : c.startWidth;
      sh = typeof c.startHeight === "function" ? c.startHeight(vw) : c.startHeight;
      stage.style.height = `${stageH}px`;
      stage.style.top = `${c.headerOffset}px`;
      stage.style.setProperty("--se-title", `${clamp(vw * 0.075, 30, 84)}px`);
      track.style.height = reduce ? `${stageH}px` : `${stageH * (1 + c.scrollDistance + c.holdDistance)}px`;
    };

    const read = () => {
      if (reduce) return 1;
      const span = stageH * Math.max(0.01, c.scrollDistance);
      return clamp((c.headerOffset - track.getBoundingClientRect().top) / span, 0, 1);
    };

    const tick = () => {
      const k = 1 - Math.exp(-1 / (60 * c.smoothing));
      current += (target - current) * k;
      if (Math.abs(target - current) < 0.0004) current = target;
      apply(current);
      raf = current === target ? 0 : requestAnimationFrame(tick);
    };

    const onScroll = () => {
      target = read();
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const onResize = () => {
      measure();
      current = target = read();
      apply(current);
    };

    onResize();
    if (!reduce) window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, [startWidth, startHeight, startRadius, mediaZoom, scrollDistance, holdDistance, smoothing, headerOffset]);

  return (
    <div ref={trackRef} className={`relative w-full ${className}`}>
      <div ref={stageRef} className="sticky w-full overflow-hidden">
        <div ref={frameRef} className="absolute inset-0 [will-change:clip-path]">
          <div ref={mediaRef} className="absolute inset-0 origin-center [will-change:transform]">
            {media}
          </div>
          {children && (
            <div ref={overlayRef} className="absolute inset-0 opacity-0 invisible">
              {children}
            </div>
          )}
        </div>
        {title && (
          <div
            ref={titleRef}
            className="pointer-events-none absolute inset-0 flex items-center justify-center px-[6%] text-center font-bold leading-none tracking-[-0.03em] text-white [font-size:var(--se-title)] [text-shadow:0_2px_24px_rgba(0,0,0,0.45)]"
          >
            {title}
          </div>
        )}
        {hint && (
          <div ref={hintRef} className="pointer-events-none absolute inset-x-0 bottom-5 text-center text-[13px] text-slate-500 dark:text-slate-400">
            {hint}
          </div>
        )}
      </div>
    </div>
  );
}

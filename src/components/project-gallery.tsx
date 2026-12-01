"use client";

import { useCallback, useEffect, useState } from "react";
import { CaretLeft, CaretRight, CornersOut, X } from "@phosphor-icons/react/ssr";
import { mediaUrl } from "@/lib/media-url";

export function ProjectGallery({
  images,
  title,
}: {
  images: string[];
  title: string;
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const resolved = images
    .map((id) => mediaUrl(id))
    .filter((u): u is string => Boolean(u));

  const close = useCallback(() => setActiveIndex(null), []);
  const prev = useCallback(() => {
    setActiveIndex((i) =>
      i === null ? null : (i - 1 + resolved.length) % resolved.length
    );
  }, [resolved.length]);
  const next = useCallback(() => {
    setActiveIndex((i) => (i === null ? null : (i + 1) % resolved.length));
  }, [resolved.length]);

  useEffect(() => {
    if (activeIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowLeft") prev();
      else if (e.key === "ArrowRight") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeIndex, close, prev, next]);

  if (resolved.length === 0) return null;

  return (
    <>
      <div className="mt-6 flex flex-col gap-3">
        <button
          type="button"
          onClick={() => setActiveIndex(0)}
          className="group relative overflow-hidden rounded-3xl border border-border bg-muted text-left focus:outline-none focus:ring-2 focus:ring-foreground/30"
          aria-label={`Open ${title} image 1 in lightbox`}
        >
          <img
            src={resolved[0]}
            alt={`${title} screenshot 1`}
            className="max-h-[420px] w-full object-cover transition-transform duration-300 group-hover:scale-[1.01]"
          />
          <span className="glass absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-[11px] text-foreground opacity-0 transition-opacity group-hover:opacity-100">
            <CornersOut className="h-3.5 w-3.5" />
            {resolved.length > 1 ? `1 / ${resolved.length}` : "Expand"}
          </span>
        </button>

        {resolved.length > 1 && (
          <div className="grid grid-cols-3 gap-3">
            {resolved.slice(1).map((src, idx) => (
              <button
                key={src + idx}
                type="button"
                onClick={() => setActiveIndex(idx + 1)}
                className="group relative overflow-hidden rounded-2xl border border-border bg-muted focus:outline-none focus:ring-2 focus:ring-foreground/30"
                aria-label={`Open ${title} image ${idx + 2} in lightbox`}
              >
                <img
                  src={src}
                  alt={`${title} screenshot ${idx + 2}`}
                  className="h-24 w-full object-cover transition-transform duration-300 group-hover:scale-105 sm:h-32"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Fullscreen Lightbox */}
      {activeIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${title} image viewer`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
          onClick={close}
        >
          <button
            type="button"
            onClick={close}
            aria-label="Close lightbox"
            className="absolute right-4 top-4 rounded-full bg-white/10 p-2.5 text-white transition-colors hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>

          {resolved.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  prev();
                }}
                aria-label="Previous image"
                className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-3 text-white transition-colors hover:bg-white/20 sm:left-6"
              >
                <CaretLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  next();
                }}
                aria-label="Next image"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-3 text-white transition-colors hover:bg-white/20 sm:right-6"
              >
                <CaretRight className="h-5 w-5" />
              </button>
            </>
          )}

          <div
            className="relative flex max-h-[85vh] max-w-5xl flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={resolved[activeIndex]}
              alt={`${title} image ${activeIndex + 1}`}
              className="max-h-[80vh] w-auto rounded-2xl object-contain shadow-2xl"
            />
            {resolved.length > 1 && (
              <div className="mt-3 flex items-center gap-3">
                <span className="font-mono text-xs text-white/80">
                  {activeIndex + 1} / {resolved.length}
                </span>
                <div className="flex gap-1.5">
                  {resolved.map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setActiveIndex(i)}
                      aria-label={`View image ${i + 1}`}
                      className={`h-1.5 rounded-full transition-all ${
                        i === activeIndex ? "w-5 bg-white" : "w-1.5 bg-white/40 hover:bg-white/70"
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

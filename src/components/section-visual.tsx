"use client";

import { useEffect, useState } from "react";
import { getImageProps } from "next/image";

const ROTATE_MS = 4500;

/** `phone` and `wide` are lighter AVIF files, see heroSources() in lib/photos.ts. */
type Photo = { src: string; phone?: string; wide?: string };

function Slide({ photo, first, active }: { photo: Photo; first: boolean; active: boolean }) {
  const { props } = getImageProps({
    alt: "",
    sizes: "100vw",
    fill: true,
    src: photo.src,
    loading: first ? "eager" : "lazy",
    fetchPriority: first ? "high" : "low",
    className:
      "ken-burns object-cover object-center transition-opacity duration-1000 ease-in-out " +
      (active ? "opacity-100" : "opacity-0"),
  });
  return (
    <picture>
      {photo.phone ? (
        <source media="(max-width: 640px) and (orientation: portrait)" type="image/avif" srcSet={photo.phone} />
      ) : null}
      {photo.wide ? <source media="(max-width: 1920px)" type="image/avif" srcSet={photo.wide} /> : null}
      <img {...props} alt="" />
    </picture>
  );
}

/**
 * Full-bleed background for a section page's hero — a single photo, or,
 * when given more than one, an auto-rotating crossfade carousel (pauses
 * on hover, dots let you jump to any slide). Fills its positioned parent;
 * the parent controls the section's height and overlays its own content.
 *
 * Only the first photo is in the page's HTML. The others are added once the
 * page has loaded, one ahead of the slide showing, so they never compete
 * with the first paint.
 */
export function SectionVisual({ photos }: { photos: Photo[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [seen, setSeen] = useState<number[]>([0]);
  const multi = photos.length > 1;

  const show = (i: number) => {
    setIndex(i);
    setSeen((s) => (s.includes(i) ? s : [...s, i]));
  };

  useEffect(() => {
    if (!multi) return;
    const done = () => setLoaded(true);
    if (document.readyState === "complete") {
      const id = setTimeout(done, 0);
      return () => clearTimeout(id);
    }
    window.addEventListener("load", done, { once: true });
    return () => window.removeEventListener("load", done);
  }, [multi]);

  useEffect(() => {
    if (!multi || !loaded || paused) return;
    const next = (index + 1) % photos.length;
    // Fetch the next photo halfway through, so it is ready for the fade.
    const fetchNext = setTimeout(() => setSeen((s) => (s.includes(next) ? s : [...s, next])), ROTATE_MS / 2);
    const advance = setTimeout(() => setIndex(next), ROTATE_MS);
    return () => {
      clearTimeout(fetchNext);
      clearTimeout(advance);
    };
  }, [multi, loaded, paused, index, photos.length]);

  return (
    <div
      className="absolute inset-0"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {photos.map((photo, i) =>
        seen.includes(i) ? <Slide key={photo.src} photo={photo} first={i === 0} active={i === index} /> : null,
      )}

      {multi ? (
        <div className="absolute bottom-3 right-2 z-10 flex sm:bottom-5 sm:right-5">
          {photos.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Show photo ${i + 1} of ${photos.length}`}
              aria-current={i === index}
              onClick={() => show(i)}
              className="group flex h-11 w-11 items-center justify-center"
            >
              <span
                aria-hidden
                className={
                  "block h-2 w-2 rounded-full transition-colors " +
                  (i === index
                    ? "bg-white"
                    : "bg-white/40 group-hover:bg-white/70")
                }
              />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

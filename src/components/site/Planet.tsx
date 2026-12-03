import { useState } from 'react';
import { Globe } from '../ui/Globe';

/**
 * The SynQuanta planet: the live cobe globe (the same settings that produced
 * /r2/globe.png, which was captured from this canvas) clipped to a circle.
 * The PNG is the poster until WebGL paints, and the whole planet when WebGL
 * is unavailable or `live` is false.
 *
 * `size` is the visible circle. The canvas/poster box is size / 0.85 so the
 * globe's rim lands on the circle edge, as drawn in the design.
 */
export const Planet = ({ size, className = '', live = true }: { size: number; className?: string; live?: boolean }) => {
  const [ready, setReady] = useState(false);
  const inner = Math.round(size / 0.85);
  const off = -(inner - size) / 2;
  return (
    <div className={`relative overflow-hidden rounded-full ${className}`} style={{ width: size, height: size }} aria-hidden="true">
      <div className="absolute" style={{ width: inner, height: inner, left: off, top: off }}>
        <picture>
          <source srcSet="/r2/globe.avif" type="image/avif" />
          <source srcSet="/r2/globe.webp" type="image/webp" />
          <img
            src="/r2/globe.png"
            alt=""
            width={inner}
            height={inner}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full max-w-none transition-opacity duration-700"
            style={{ opacity: ready ? 0 : 1 }}
          />
        </picture>
        {live && (
          <div className="absolute inset-0">
            <Globe className="h-full w-full" ariaLabel="" onReady={() => setReady(true)} />
          </div>
        )}
      </div>
    </div>
  );
};

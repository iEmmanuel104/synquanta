import { useEffect, useRef } from 'react';
import { MQ } from '../../../motion/gsap';

const SOURCES = {
  desktop: [
    { src: '/r2/hero-loop.webm', type: 'video/webm' },
    { src: '/r2/hero-loop.mp4', type: 'video/mp4' },
  ],
  mobile: [
    { src: '/r2/hero-loop-mobile.webm', type: 'video/webm' },
    { src: '/r2/hero-loop-mobile.mp4', type: 'video/mp4' },
  ],
};

/**
 * The hero landscape in motion: grass moving in the wind and the clouds
 * billowing, a 6.5s loop that starts and ends on the hero still, so it
 * repeats without a jump.
 *
 * The still image stays the first paint (and the LCP element). The loop only
 * loads once the page has finished loading, picks the desktop or mobile cut,
 * and fades in over the still once it is actually playing, so the swap is
 * invisible. It pauses while the hero is off screen. No loop at all with
 * reduced motion or Data Saver: visitors keep the still.
 */
export const HeroLoop = () => {
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (window.matchMedia(MQ.reduce).matches) return;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData) return;

    let visible = true;
    let started = false;
    const cut = window.matchMedia(MQ.desktop).matches ? SOURCES.desktop : SOURCES.mobile;

    const start = () => {
      if (started) return;
      started = true;
      for (const s of cut) {
        const el = document.createElement('source');
        el.src = s.src;
        el.type = s.type;
        v.appendChild(el);
      }
      v.load();
      if (visible) v.play().catch(() => {});
    };

    const onPlaying = () => v.classList.add('is-playing');
    v.addEventListener('playing', onPlaying);

    // Pause off screen; resume on the way back.
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!started) return;
      if (visible) v.play().catch(() => {});
      else v.pause();
    });
    io.observe(v);

    // Wait for the page (and the still) to finish loading first.
    let idle: number | undefined;
    const kick = () => {
      idle = window.setTimeout(start, 300);
    };
    if (document.readyState === 'complete') kick();
    else window.addEventListener('load', kick, { once: true });

    return () => {
      window.removeEventListener('load', kick);
      if (idle) window.clearTimeout(idle);
      io.disconnect();
      v.removeEventListener('playing', onPlaying);
      v.pause();
    };
  }, []);

  return (
    <video
      ref={video}
      className="home-hero-loop absolute inset-0 h-full w-full object-cover object-bottom lg:object-center"
      muted
      loop
      playsInline
      preload="none"
      aria-hidden="true"
      tabIndex={-1}
      disablePictureInPicture
    />
  );
};

import { useEffect, type RefObject } from 'react';
import { MQ } from '../../../motion/gsap';

/**
 * A silent loop over a still. The still is the first paint; the video's file is
 * only asked for the first time it should play, and it fades in once it really
 * is playing (.film-loop in films.css), so a slow or blocked video costs nothing
 * but the movement. Never with reduced motion or Data Saver.
 */
export const useLoop = (ref: RefObject<HTMLVideoElement>, play: boolean, src: string, phoneSrc = src) => {
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (!play) {
      v.pause();
      return;
    }
    if (window.matchMedia(MQ.reduce).matches) return;
    if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
    const start = () => {
      if (!v.src) {
        v.muted = true; // React leaves the attribute out, and phones only autoplay muted video
        v.src = window.matchMedia('(max-width: 640px)').matches ? phoneSrc : src;
      }
      v.play().catch(() => {}); // refused (low power mode): the still stays
    };
    const onPlaying = () => v.classList.add('is-playing');
    v.addEventListener('playing', onPlaying);
    // The page's own photo, fonts and script first.
    if (document.readyState === 'complete') start();
    else window.addEventListener('load', start, { once: true });
    return () => {
      window.removeEventListener('load', start);
      v.removeEventListener('playing', onPlaying);
    };
  }, [ref, play, src, phoneSrc]);
};

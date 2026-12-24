import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { films, kindLabel } from '../../../constants/films';
import { captureEvent } from '../../../lib/posthog';
import { gsap, prefersReducedMotion } from '../../../motion/gsap';
import { useLenis } from '../../../motion/SmoothScroll';
import { FilmScreen, type Sound } from './FilmScreen';

const useIso = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/** Open film n, growing out of the element that was clicked. */
export type OpenFilm = (index: number, from: HTMLElement | null) => void;

interface Props {
  index: number | null;
  from: HTMLElement | null;
  setIndex: (i: number | null) => void;
  onStart: () => void;
}

/**
 * The player: a modal <dialog>, so the browser handles focus, Escape and
 * everything behind it. The film grows out of the tile that was clicked and
 * shrinks back into it, unless the visitor has moved on to another film since.
 */
export const FilmPlayer = ({ index, from, setIndex, onStart }: Props) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const opened = useRef<number | null>(null);
  const closing = useRef(false);
  const [sound, setSound] = useState<Sound>({ volume: 1, muted: false });
  const lenis = useLenis();
  const open = index !== null;

  /** Where the tile is, as a transform on the stage. */
  const atTile = () => {
    const a = from?.getBoundingClientRect();
    const b = stage.current!.getBoundingClientRect();
    if (!a || a.bottom < 0 || a.top > window.innerHeight) return { scale: 0.94, y: 24, autoAlpha: 0 };
    return { x: a.left - b.left, y: a.top - b.top, scale: a.width / b.width, transformOrigin: '0 0' };
  };

  useIso(() => {
    const d = dialog.current;
    if (!open || !d) return;
    closing.current = false;
    opened.current = index;
    d.showModal();
    lenis?.stop();
    const { overflow } = document.documentElement.style;
    document.documentElement.style.overflow = 'hidden';
    d.querySelector<HTMLElement>('[data-film-play]')?.focus({ preventScroll: true });
    if (!prefersReducedMotion()) {
      gsap.from(stage.current, { ...atTile(), duration: 0.6, ease: 'sq', clearProps: 'all' });
      // Opacity only: autoAlpha hides them, and the play button would lose the focus it just got.
      gsap.from(d.querySelectorAll('[data-player-ui]'), { opacity: 0, y: 10, duration: 0.4, delay: 0.3, clearProps: 'all' });
    }
    return () => {
      document.documentElement.style.overflow = overflow;
      lenis?.start();
      if (d.open) d.close();
    };
    // Only opening and closing: changing film keeps the dialog as it is.
  }, [open]);

  useEffect(() => {
    if (index === null) return;
    captureEvent('film_played', { film: films[index].slug });
  }, [index]);

  const close = (then?: () => void) => {
    if (closing.current) return;
    closing.current = true;
    const done = () => {
      dialog.current?.close(); // while it is still on the page: this hands the focus back
      setIndex(null);
      // Once React has taken the player away and the page can scroll again.
      if (then) window.setTimeout(then, 60);
    };
    video.current?.pause();
    if (prefersReducedMotion()) return done();
    const back = !then && opened.current === index ? atTile() : { scale: 0.96, y: 16, autoAlpha: 0 };
    gsap.killTweensOf(stage.current);
    gsap.to(dialog.current!.querySelectorAll('[data-player-ui]'), { autoAlpha: 0, duration: 0.15 });
    gsap.to(dialog.current, { '--shade': 0, duration: 0.32, ease: 'power2.inOut' });
    gsap.to(stage.current, { ...back, duration: 0.36, ease: 'power3.inOut', onComplete: done });
  };

  if (index === null) return null;
  const film = films[index];
  const step = (by: number) => setIndex((index + by + films.length) % films.length);
  const round =
    'flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/25 text-white transition-colors hover:border-white hover:bg-white hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';
  const arrows = (
    <>
      <button type="button" onClick={() => step(-1)} aria-label="Previous film" className={round}>
        <ChevronLeft size={20} aria-hidden="true" />
      </button>
      <button type="button" onClick={() => step(1)} aria-label="Next film" className={round}>
        <ChevronRight size={20} aria-hidden="true" />
      </button>
    </>
  );
  const startButton = (
    <button
      type="button"
      onClick={() => close(onStart)}
      className="sq-press shrink-0 rounded-full bg-white px-5 py-3 text-[15px] font-medium leading-[1.3] text-ink hover:bg-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white lg:text-base"
    >
      Start a film
    </button>
  );

  return (
    <dialog
      ref={dialog}
      aria-label={`${film.name}, the film`}
      onCancel={(e) => {
        e.preventDefault();
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); // one step at a time
        else close();
      }}
      onClick={(e) => e.target === e.currentTarget && close()}
      data-lenis-prevent
      className="film-player"
    >
      <div className="film-player-box">
        <div data-player-ui className="flex items-center gap-2 pb-3 lg:pb-4">
          <p className="mr-auto min-w-0 truncate text-[17px] text-white lg:text-xl" aria-live="polite">
            {film.name}
            <span className="ml-3 hidden text-[15px] text-on-night lg:inline">{kindLabel[film.kind]}</span>
          </p>
          <div className="hidden gap-2 sm:flex">
            {arrows}
            <span className="w-2" />
            {startButton}
          </div>
          <button type="button" onClick={() => close()} aria-label="Close the film" className={round}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <FilmScreen
          film={film}
          next={films[(index + 1) % films.length]}
          onNext={() => step(1)}
          stage={stage}
          video={video}
          sound={sound}
          setSound={setSound}
        />
        <div data-player-ui className="mt-4 flex items-center justify-between sm:hidden">
          <div className="flex gap-2">{arrows}</div>
          {startButton}
        </div>
      </div>
    </dialog>
  );
};

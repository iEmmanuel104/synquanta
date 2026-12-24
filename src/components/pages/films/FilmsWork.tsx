import { useEffect, useRef, useState } from 'react';
import { Play } from 'lucide-react';
import { films, filmVideos, kindLabel, type Film } from '../../../constants/films';
import { gsap, MQ, useGSAP } from '../../../motion/gsap';
import { revealLines } from '../../../motion/reveal';
import { Picture } from '../../ui/Picture';
import type { OpenFilm } from './FilmPlayer';
import { useLoop } from './useLoop';

interface TileProps {
  film: Film;
  onOpen: (from: HTMLElement | null) => void;
  still: boolean;
  /** The wide one at the top: it plays while it is on screen, without a pointer. */
  lead?: boolean;
}

/**
 * One film. With a mouse its loop plays under the pointer; on touch screens,
 * where nothing hovers, the tile crossing the middle of the screen plays.
 */
const Tile = ({ film, onOpen, still, lead = false }: TileProps) => {
  const tile = useRef<HTMLButtonElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [over, setOver] = useState(false);
  const [centred, setCentred] = useState(false);
  useLoop(video, !still && (over || centred), `${filmVideos}/${film.slug}-loop.mp4`);

  useEffect(() => {
    if (!lead && window.matchMedia('(hover: hover)').matches) return;
    const io = new IntersectionObserver(([e]) => setCentred(e.isIntersecting), { rootMargin: '-45% 0px -45% 0px' });
    if (tile.current) io.observe(tile.current);
    return () => io.disconnect();
  }, [lead]);

  return (
    <li className={lead ? 'lg:col-span-2' : ''}>
      <button
        ref={tile}
        type="button"
        data-film-tile
        onClick={() => onOpen(tile.current)}
        onPointerEnter={(e) => e.pointerType === 'mouse' && setOver(true)}
        onPointerLeave={() => setOver(false)}
        onFocus={() => setOver(true)}
        onBlur={() => setOver(false)}
        aria-label={`Watch ${film.name}, ${film.seconds} seconds, with sound`}
        className="group relative block aspect-video w-full overflow-hidden rounded-2xl bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mint lg:rounded-3xl"
      >
        <span data-film-pic className="absolute inset-0 block">
          <Picture
            src={`/films/${film.slug}.jpg`}
            alt=""
            loading="lazy"
            phone
            width={1600}
            height={900}
            className="h-full w-full object-cover transition-transform duration-700 ease-[var(--ease-sq)] group-hover:scale-[1.02]"
          />
        </span>
        <video ref={video} className="film-loop" muted loop playsInline preload="none" aria-hidden="true" tabIndex={-1} disablePictureInPicture />
        <span
          aria-hidden="true"
          className="absolute bottom-3 left-3 flex h-11 w-11 items-center justify-center rounded-full bg-white text-ink transition-[background-color,transform] duration-300 ease-[var(--ease-sq)] group-hover:scale-110 group-hover:bg-cream lg:bottom-5 lg:left-5 lg:h-[52px] lg:w-[52px]"
        >
          <Play size={18} fill="currentColor" className="ml-0.5" />
        </span>
      </button>
      <div className="mt-4 flex items-baseline justify-between gap-5 lg:mt-5">
        <h3 className="text-[20px] leading-[1.25] tracking-[-0.4px] text-white lg:text-2xl lg:tracking-[-0.6px]">{film.name}</h3>
        <p className="shrink-0 text-sm text-on-night lg:text-[15px]">
          {kindLabel[film.kind]}, {film.seconds} s
        </p>
      </div>
      <p className="mt-1.5 max-w-[520px] text-base leading-[1.5] text-on-night">{film.line}</p>
    </li>
  );
};

/** The other five films, on the dark ground the hero film runs into. */
export const FilmsWork = ({ onOpen, still }: { onOpen: OpenFilm; still: boolean }) => {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        const split = revealLines(root.current!.querySelector('h2')!);
        // Each frame opens like a shutter while its picture settles back.
        gsap.utils.toArray<HTMLElement>('[data-film-tile]', root.current).forEach((tile) => {
          gsap
            .timeline({ scrollTrigger: { trigger: tile, start: 'top 88%', once: true }, defaults: { duration: 1, ease: 'sq' } })
            .fromTo(tile, { clipPath: 'inset(14% 8% 14% 8% round 24px)' }, { clipPath: 'inset(0% 0% 0% 0% round 24px)', clearProps: 'clipPath' })
            .fromTo(tile.querySelector('[data-film-pic]'), { scale: 1.14 }, { scale: 1, clearProps: 'transform' }, 0);
        });
        return () => split.revert();
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} id="work" aria-labelledby="films-work-title" className="bg-night px-5 pb-20 pt-16 lg:px-24 lg:pb-32 lg:pt-28">
      <div className="mx-auto max-w-[1248px]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
          <h2
            id="films-work-title"
            className="text-balance max-w-[720px] text-[36px] leading-[1.06] tracking-[-1.7px] text-white lg:text-[64px] lg:leading-[1.02] lg:tracking-[-3.2px]"
          >
            Six films, all for things we made ourselves.
          </h2>
          <p className="max-w-[360px] text-[17px] leading-[1.5] text-on-night lg:pb-2 lg:text-[19px]">
            The Missing Room is the one at the top. Here are the other five, and each one plays with sound.
          </p>
        </div>
        <ul className="mt-10 grid grid-cols-1 gap-x-8 gap-y-12 lg:mt-16 lg:grid-cols-2 lg:gap-y-16">
          {films.slice(1).map((f, i) => (
            <Tile key={f.slug} film={f} lead={i === 0} still={still} onOpen={(from) => onOpen(i + 1, from)} />
          ))}
        </ul>
      </div>
    </section>
  );
};

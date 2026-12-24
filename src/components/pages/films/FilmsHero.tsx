import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { filmPrices, films, filmVideos, usd } from '../../../constants/films';
import { gsap, MQ, useGSAP } from '../../../motion/gsap';
import { introPlayed } from '../../../motion/boot';
import { onPageEnter } from '../../../motion/pageEnter';
import { revealLines } from '../../../motion/reveal';
import { Picture } from '../../ui/Picture';
import type { OpenFilm } from './FilmPlayer';
import { useLoop } from './useLoop';

interface Props {
  onStart: () => void;
  onOpen: OpenFilm;
  /** The visitor stopped the silent loops (one switch for the whole page). */
  still: boolean;
  setStill: (s: boolean) => void;
  /** The player is open: nothing plays behind it. */
  covered: boolean;
}

/**
 * The offer in one line, then the film itself. The words stay off the picture:
 * the film has its own.
 * Scroll: the film grows from the 1248 column to the full width of the window
 * and runs straight into the dark section under it (.films-stage in films.css
 * keeps the room for that). Reduced motion: it stays in the column.
 */
export const FilmsHero = ({ onStart, onOpen, still, setStill, covered }: Props) => {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [seen, setSeen] = useState(true);
  const playing = !still && seen && !covered;
  useLoop(video, playing, `${filmVideos}/hero.mp4`, `${filmVideos}/hero-phone.mp4`);

  const watch = () => onOpen(0, stage.current);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting));
    if (stage.current) io.observe(stage.current);
    return () => io.disconnect();
  }, []);

  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      const mm = gsap.matchMedia();

      mm.add(MQ.motion, () => {
        const el = stage.current!;
        gsap.fromTo(
          el,
          { scale: 1, borderRadius: 24 },
          {
            scale: () => root.current!.clientWidth / el.offsetWidth,
            borderRadius: 0,
            ease: 'none',
            scrollTrigger: { trigger: el.parentElement, start: 0, end: 'top top', scrub: 0.4, invalidateOnRefresh: true },
          },
        );
      });

      mm.add(MQ.motion, () => {
        if (introPlayed()) return; // first load: CSS plays it (motion/boot.ts)
        const after = q('[data-intro]:not(h1)');
        gsap.set(after, { autoAlpha: 0, y: 16 });
        let split: ReturnType<typeof revealLines> | undefined;
        const cancel = onPageEnter(() => {
          split = revealLines(q('h1')[0], { onScroll: false, stagger: 0.1 });
          gsap.to(after, { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.08, delay: 0.3 });
        });
        return () => {
          cancel();
          split?.revert();
        };
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} aria-labelledby="films-title" className="relative z-[1] bg-surface pt-9 lg:pt-14">
      <div className="mx-auto max-w-[1440px] px-5 lg:px-24">
        <div className="mx-auto flex max-w-[1248px] flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
          <h1
            id="films-title"
            data-intro
            className="text-balance max-w-[780px] text-[44px] leading-[1.02] tracking-[-2.2px] text-ink lg:text-[76px] lg:leading-[1] lg:tracking-[-4px]"
          >
            A launch film for your product, in 5&nbsp;days.
          </h1>
          <div data-intro className="flex flex-col gap-5 lg:max-w-[300px] lg:pb-2">
            <p className="text-[17px] leading-[1.5] text-body lg:text-[19px]">
              About 30 seconds, with music and sound. From {usd(filmPrices[0].usd)}, flat. 3D films take longer.
            </p>
            <button
              type="button"
              onClick={onStart}
              className="sq-press self-stretch rounded-full bg-ink px-6 py-3.5 text-base font-medium leading-[1.3] text-white hover:bg-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink lg:self-start"
            >
              Start a film
            </button>
          </div>
        </div>
      </div>

      <div data-intro className="films-stage-room mt-8 lg:mt-12">
        <div ref={stage} className="films-stage relative aspect-video rounded-3xl bg-night">
          <Picture
            src="/films/missing-room.jpg"
            alt="Two orange chairs in front of a red curtain, between hotel doors 403 and 405, under a sign that says 404"
            noAvif
            phone
            width={1600}
            height={900}
            className="absolute inset-0 h-full w-full object-cover"
            {...{ fetchpriority: 'high' }}
          />
          <video ref={video} className="film-loop" muted loop playsInline preload="none" aria-hidden="true" tabIndex={-1} disablePictureInPicture />
          {/* The whole picture opens the film too; the button below is the one with the name. */}
          <button type="button" tabIndex={-1} aria-hidden="true" onClick={watch} className="absolute inset-0" />
          <div className="films-controls">
            <button
              type="button"
              onClick={watch}
              className="sq-press pointer-events-auto flex items-center gap-2.5 rounded-full bg-white px-4 py-3 text-[15px] font-medium leading-[1.3] text-ink hover:bg-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white lg:px-6 lg:py-3.5 lg:text-base"
            >
              <Play size={16} fill="currentColor" aria-hidden="true" />
              <span>
                Watch<span className="sr-only"> {films[0].name}</span>
                <span className="hidden sm:inline"> with sound</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => setStill(!still)}
              aria-label={still ? 'Play the silent previews' : 'Pause the silent previews'}
              className="films-pause pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full bg-night/70 text-white transition-colors hover:bg-night focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white lg:h-[49px] lg:w-[49px]"
            >
              {still ? <Play size={18} aria-hidden="true" /> : <Pause size={18} aria-hidden="true" />}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

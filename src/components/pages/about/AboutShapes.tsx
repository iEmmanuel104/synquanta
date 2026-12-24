import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { Clapperboard, FlaskConical, Layers, Monitor, Puzzle, Smartphone, Sparkles, type LucideIcon } from 'lucide-react';
import { gsap, MQ, ScrollTrigger, useGSAP } from '../../../motion/gsap';
import { Picture } from '../../ui/Picture';

type Loop = 'stack' | 'blink' | 'vibrate' | 'click' | 'twinkle' | 'bubbles' | 'clap';

interface Tile {
  key: string;
  title: string;
  text: string;
  Icon: LucideIcon;
  loop: Loop;
  /** Grid placement (mobile masonry / desktop bento) and surface. */
  cls: string;
  box: string;
}

const TILES: Tile[] = [
  {
    key: 'platforms',
    title: 'Platforms',
    text: 'Multi-sided systems and the dashboards that keep them running.',
    Icon: Layers,
    loop: 'stack',
    cls: 'col-span-2 row-start-1 bg-ink lg:col-start-1 lg:row-start-1',
    box: 'bg-cream text-ink lg:bg-white/10 lg:text-white/50',
  },
  {
    key: 'web',
    title: 'Web products',
    text: 'Web apps that stay fast, and work for people using a screen reader.',
    Icon: Monitor,
    loop: 'blink',
    cls: 'col-start-1 row-start-2 bg-white lg:col-start-3 lg:row-start-1',
    box: 'bg-cream text-ink',
  },
  {
    key: 'mobile',
    title: 'Mobile apps',
    text: 'iOS and Android products that survive past the first week on a phone.',
    Icon: Smartphone,
    loop: 'vibrate',
    cls: 'col-start-2 row-span-2 row-start-2 bg-cream lg:col-start-4 lg:row-span-2 lg:row-start-1',
    box: 'bg-cream text-ink lg:bg-white',
  },
  {
    key: 'custom',
    title: 'Custom software',
    text: 'Tools shaped around how your team already works.',
    Icon: Puzzle,
    loop: 'click',
    cls: 'col-start-1 row-span-2 row-start-3 bg-white lg:col-start-1 lg:row-span-1 lg:row-start-2',
    box: 'bg-cream text-ink',
  },
  {
    key: 'ai',
    title: 'AI features',
    text: 'AI aimed at a specific job inside a real workflow.',
    Icon: Sparkles,
    loop: 'twinkle',
    cls: 'col-start-2 row-start-4 bg-surface-2 lg:col-start-2 lg:row-start-2 lg:bg-white',
    box: 'bg-cream text-ink',
  },
  {
    key: 'mvps',
    title: 'MVPs',
    text: 'A first version lean enough to test the idea before you commit to it.',
    Icon: FlaskConical,
    loop: 'bubbles',
    cls: 'col-span-2 row-start-5 flex-row items-start gap-4 bg-white p-5 lg:col-span-1 lg:col-start-3 lg:row-start-2 lg:flex-col lg:items-stretch lg:justify-end lg:gap-3.5 lg:bg-surface-2 lg:p-8',
    box: 'bg-cream text-ink',
  },
];

/** Each icon's small loop; every timeline starts and ends at rest. */
const buildLoop = (tile: HTMLElement, loop: Loop) => {
  const icon = tile.querySelector('[data-icon]') as SVGElement;
  const tl = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 0.6 });
  switch (loop) {
    case 'stack': {
      const parts = icon.querySelectorAll('path');
      tl.to(parts, { y: -2.5, duration: 0.22, stagger: 0.08, ease: 'power2.out' }).to(parts, {
        y: 0,
        duration: 0.35,
        stagger: 0.08,
        ease: 'back.out(3)',
      });
      break;
    }
    case 'blink':
      tl.set(tile.querySelector('[data-cursor]'), { opacity: 1 })
        .set(tile.querySelector('[data-cursor]'), { opacity: 0 }, 0.4)
        .set(tile.querySelector('[data-cursor]'), { opacity: 1 }, 0.8)
        .set(tile.querySelector('[data-cursor]'), { opacity: 0 }, 1.2);
      break;
    case 'vibrate':
      tl.to(icon, { rotation: -10, duration: 0.05 })
        .to(icon, { rotation: 10, duration: 0.07, repeat: 5, yoyo: true, ease: 'none' })
        .to(icon, { rotation: 0, duration: 0.08 });
      break;
    case 'click':
      tl.to(icon, { x: -4, y: -4, rotation: -14, duration: 0.25, ease: 'power2.out' }).to(icon, {
        x: 0,
        y: 0,
        rotation: 0,
        duration: 0.45,
        ease: 'back.out(3)',
      });
      break;
    case 'twinkle':
      tl.to(icon, { scale: 1.22, rotation: 14, duration: 0.3, ease: 'power2.out', transformOrigin: '50% 50%' })
        .to(icon, { scale: 1, rotation: 0, duration: 0.45, ease: 'back.out(2)' })
        .to(icon.querySelectorAll('path:not(:first-child)'), { opacity: 0.2, duration: 0.15, yoyo: true, repeat: 1 }, 0.1);
      break;
    case 'bubbles': {
      const b = tile.querySelectorAll('[data-bubble]');
      tl.fromTo(b, { y: 0, opacity: 0 }, { keyframes: { y: [0, -8, -16], opacity: [0, 1, 0] }, duration: 1, stagger: 0.3, ease: 'none' });
      break;
    }
    case 'clap': {
      const arm = icon.querySelectorAll('path:not(:last-child)');
      tl.to(arm, { rotation: -16, svgOrigin: '3 11', duration: 0.3, ease: 'power2.out' })
        .to(arm, { rotation: 0, svgOrigin: '3 11', duration: 0.14, ease: 'power3.in' })
        .to(icon, { y: 1.5, duration: 0.07, yoyo: true, repeat: 1, ease: 'none' });
      break;
    }
  }
  return tl;
};

/**
 * The shapes this usually takes: six tiles in a bento (desktop) or masonry
 * (mobile), and a wide one under them for the launch film. Tiles rise in a diagonal wave (70ms apart). Each icon has its own
 * small loop: layers stack, the monitor blinks a cursor, the phone vibrates,
 * the puzzle piece clicks in, the sparkle twinkles, the flask bubbles, the
 * clapperboard claps. Desktop
 * plays a loop once when the bento arrives and while a tile is hovered; mobile
 * plays it while the tile is centred. Reduced motion: static.
 */
export const AboutShapes = () => {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add({ motion: MQ.motion, desktop: MQ.desktop }, (ctx) => {
        const { motion, desktop } = ctx.conditions as { motion: boolean; desktop: boolean };
        if (!motion) return;
        const bento = root.current!.querySelector('[data-bento]') as HTMLElement;
        const tiles = gsap.utils.toArray<HTMLElement>('[data-tile]', bento);
        const loops = tiles.map((t) => buildLoop(t, t.dataset.tile as Loop));

        // Diagonal wave: rank tiles by x + y and step 70ms per rank.
        const b = bento.getBoundingClientRect();
        const ranks = tiles
          .map((t, i) => {
            const r = t.getBoundingClientRect();
            return { i, d: (r.left - b.left) / b.width + (r.top - b.top) / b.height };
          })
          .sort((a, c) => a.d - c.d)
          .reduce<number[]>((acc, v, rank) => ((acc[v.i] = rank), acc), []);
        gsap.from(tiles, {
          y: 48,
          autoAlpha: 0,
          duration: 0.8,
          delay: (i: number) => ranks[i] * 0.07,
          scrollTrigger: { trigger: bento, start: 'top 82%', once: true },
          onComplete: () => {
            if (desktop) loops.forEach((tl, i) => gsap.delayedCall(i * 0.15, () => tl.tweenFromTo(0, tl.duration())));
          },
        });

        const cleanups: (() => void)[] = [];
        tiles.forEach((t, i) => {
          const tl = loops[i];
          if (desktop) {
            const on = () => tl.restart();
            const off = () => tl.pause(0);
            t.addEventListener('pointerenter', on);
            t.addEventListener('pointerleave', off);
            cleanups.push(() => {
              t.removeEventListener('pointerenter', on);
              t.removeEventListener('pointerleave', off);
            });
          } else {
            ScrollTrigger.create({
              trigger: t,
              start: 'top 62%',
              end: 'bottom 38%',
              onToggle: (self) => (self.isActive ? tl.restart() : tl.pause(0)),
            });
          }
        });
        return () => cleanups.forEach((c) => c());
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} aria-labelledby="shapes-title" className="bg-surface px-5 py-14 lg:px-24 lg:py-28">
      <div className="mx-auto flex max-w-[1248px] flex-col gap-3 lg:grid lg:grid-cols-[1fr_auto] lg:items-end lg:gap-x-0 lg:gap-y-12">
        <div className="flex max-w-[760px] flex-col gap-4 pb-3 lg:pb-0">
          <h2 id="shapes-title" className="text-4xl leading-[1.06] tracking-[-1.8px] text-ink lg:text-5xl lg:tracking-[-2.4px]">
            The shapes this usually takes.
          </h2>
          <p className="text-base leading-[1.5] text-body lg:text-[19px]">
            Design and engineering, from the first conversation to the live product.
          </p>
        </div>

        <ul
          data-bento
          className="grid grid-cols-2 grid-rows-[minmax(150px,auto)_minmax(236px,auto)_8px_minmax(216px,auto)_auto] gap-3 lg:col-span-2 lg:grid-cols-4 lg:grid-rows-[270px_270px_270px] lg:gap-4"
        >
          {TILES.map((t) => {
            const dark = t.key === 'platforms';
            return (
              <li
                key={t.key}
                data-tile={t.loop}
                className={`flex rounded-[20px] border border-line lg:rounded-3xl ${t.key === 'mvps' ? '' : 'flex-col justify-end gap-1.5 p-4 lg:gap-3.5 lg:p-8'} ${t.cls}`}
              >
                {t.key === 'mobile' && (
                  <img
                    src="/illustrations/mobile-development.svg"
                    alt=""
                    loading="lazy"
                    className="hidden h-[250px] w-full object-contain lg:block"
                  />
                )}
                <span
                  aria-hidden="true"
                  className={`relative flex size-10 shrink-0 items-center justify-center rounded-xl lg:size-12 lg:rounded-[14px] ${t.box}`}
                >
                  <t.Icon data-icon strokeWidth={1.75} className="size-5 lg:size-[22px]" />
                  {t.loop === 'blink' && (
                    <span data-cursor className="absolute left-1/2 top-[15px] h-[7px] w-[1.5px] -translate-x-1/2 bg-ink opacity-0 lg:top-[17px]" />
                  )}
                  {t.loop === 'bubbles' && (
                    <>
                      <span data-bubble className="absolute left-[18px] top-[14px] size-[3px] rounded-full bg-sage opacity-0 lg:left-[22px] lg:top-[16px]" />
                      <span data-bubble className="absolute left-[21px] top-[16px] size-[2px] rounded-full bg-sage opacity-0 lg:left-[25px] lg:top-[18px]" />
                    </>
                  )}
                </span>
                <div className="flex flex-col gap-1.5 lg:gap-3.5">
                  <h3
                    className={`text-lg font-medium leading-[1.3] ${
                      dark ? 'text-white lg:text-[32px] lg:tracking-[-1.2px]' : 'text-ink lg:text-[22px]'
                    }`}
                  >
                    {t.title}
                  </h3>
                  <p className={`text-[15px] leading-[1.5] lg:text-base ${dark ? 'text-white lg:text-cream' : 'text-body'}`}>{t.text}</p>
                </div>
              </li>
            );
          })}
          {/* Frames from our own films: one on phones and narrow computers, two when there is room. */}
          <li
            data-tile="clap"
            className="relative col-span-2 row-start-6 flex flex-col overflow-hidden rounded-[20px] bg-night lg:col-span-4 lg:row-start-3 lg:flex-row-reverse lg:rounded-3xl"
          >
            <div className="flex gap-1 lg:min-w-0 lg:flex-1">
              <Picture
                src="/films/estateos.jpg"
                alt=""
                loading="lazy"
                phone
                className="aspect-video w-full object-cover lg:aspect-auto lg:h-[270px] lg:w-0 lg:flex-1 xl:w-[480px] xl:flex-none"
              />
              <Picture src="/films/the-sketch.jpg" alt="" loading="lazy" className="hidden h-[270px] w-0 flex-1 object-cover xl:block" />
            </div>
            <div className="flex gap-4 p-5 lg:w-[400px] lg:shrink-0 lg:flex-col lg:justify-end lg:gap-3.5 lg:p-8">
              <span
                aria-hidden="true"
                className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-mint lg:size-12 lg:rounded-[14px]"
              >
                <Clapperboard data-icon strokeWidth={1.75} className="size-5 overflow-visible lg:size-[22px]" />
              </span>
              <div className="flex flex-col items-start gap-1.5 lg:gap-3.5">
                <h3 className="text-lg font-medium leading-[1.3] text-white lg:text-[22px]">Launch films</h3>
                <p className="text-[15px] leading-[1.5] text-cream lg:text-base">
                  Thirty seconds that show people what you built, ready for launch day.
                </p>
                <Link
                  to="/launch-films"
                  className="border-b border-white pb-[3px] text-[15px] font-medium leading-tight text-white transition-colors after:absolute after:inset-0 hover:border-mint hover:text-mint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint lg:text-base"
                >
                  Watch the films
                </Link>
              </div>
            </div>
          </li>
        </ul>

        <div className="pt-3 lg:col-start-2 lg:row-start-1 lg:pt-0">
          <Link
            to="/services"
            className="inline-block border-b border-ink pb-[3px] text-base font-medium leading-tight text-ink transition-colors hover:border-forest hover:text-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            Explore services
          </Link>
        </div>
      </div>
    </section>
  );
};

import { useRef, useState, type MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { gsap, MQ, ScrollTrigger, useGSAP } from '../../../motion/gsap';
import { scrollToTarget, useLenis } from '../../../motion/SmoothScroll';
import { services } from '../../../constants';
import { Picture } from '../../ui/Picture';
import { FilmClip, PlayMark } from '../films/FilmClip';
import { DigitRoll } from './DigitRoll';

const TOTAL = String(services.length).padStart(2, '0');

/**
 * ★ Catalogue sticky split. Desktop: the left column (counter, art card,
 * progress) sticks while the list scrolls; the row crossing the viewport
 * centre becomes active (white, mint bar), the counter rolls, the art
 * cross-fades and slides to that service's illustration while the outgoing
 * one parks small behind on the left, and the progress bar steps 1/9.
 * Clicking a row smooth-scrolls it to the centre. Launch films fill the card
 * with a frame of our own ad, which plays while that row is active.
 * Mobile: no pin; a slim counter bar sticks under the header, each card shows
 * its illustration inline (small float loop) and fades up.
 *
 * Active-row tracking is state, not motion, so it runs under reduced motion
 * too (the swaps are instant there). Row ids match the footer's
 * /services#<id> links.
 */
export const Catalogue = () => {
  const root = useRef<HTMLElement>(null);
  const lenis = useLenis();
  const [active, setActive] = useState(0);
  const [parked, setParked] = useState(1);
  const current = useRef(0);

  const activate = (i: number) => {
    if (i === current.current) return;
    setParked(current.current);
    current.current = i;
    setActive(i);
  };

  useGSAP(
    () => {
      const rows = gsap.utils.toArray<HTMLElement>('[data-service-row]', root.current);
      rows.forEach((row, i) =>
        ScrollTrigger.create({
          trigger: row,
          start: 'top center',
          end: 'bottom center',
          onToggle: (self) => self.isActive && activate(i),
          // Back above the list: the first service is current again.
          onLeaveBack: i === 0 ? () => activate(0) : undefined,
        }),
      );

      const mm = gsap.matchMedia();
      mm.add(`${MQ.motion} and ${MQ.mobile}`, () => {
        gsap.set(rows, { autoAlpha: 0, y: 28 });
        ScrollTrigger.batch(rows, {
          start: 'top 88%',
          once: true,
          onEnter: (batch) => gsap.to(batch, { autoAlpha: 1, y: 0, duration: 0.6, stagger: 0.08 }),
        });
        gsap.utils.toArray<HTMLElement>('[data-float]', root.current).forEach((el, i) =>
          gsap.to(el, { y: -6, duration: 2.4, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: (i % 3) * 0.4 }),
        );
      });
    },
    { scope: root },
  );

  const onRowClick = (e: MouseEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest('a')) return;
    if (!window.matchMedia(MQ.desktop).matches) return;
    const row = e.currentTarget;
    scrollToTarget(lenis, row, -(window.innerHeight / 2 - row.offsetHeight / 2));
  };

  const progress = `${((active + 1) / services.length) * 100}%`;

  return (
    <section
      ref={root}
      aria-labelledby="catalogue-title"
      className="rounded-t-3xl bg-surface-2 px-5 py-14 lg:rounded-t-[32px] lg:px-24 lg:py-28"
    >
      <div className="mx-auto max-w-[1248px]">
        <div className="flex max-w-[760px] flex-col gap-4 pb-4 lg:pb-0">
          <h2 id="catalogue-title" className="text-4xl leading-[1.06] tracking-[-1.8px] text-ink lg:text-5xl lg:tracking-[-2.4px]">
            The work itself.
          </h2>
          <p className="text-base leading-[1.5] text-body lg:text-[19px]">
            Most projects end up touching two or three of these at once.
          </p>
        </div>

        <div className="mt-4 flex gap-[72px] lg:mt-12">
          {/* Desktop sticky column */}
          <div
            aria-hidden="true"
            className="sticky top-[calc(var(--header-offset)+40px)] hidden w-[520px] shrink-0 self-start transition-[top] duration-300 lg:block"
          >
            <div className="flex items-end gap-2">
              <DigitRoll value={active + 1} className="text-[88px] tracking-[-4.4px] text-ink" />
              <span className="pb-1 text-[22px] text-[#8A9A90]">/ {TOTAL}</span>
            </div>
            <div className="relative mt-6 h-[400px] overflow-hidden rounded-[28px] bg-cream">
              {services.map((s, i) => (
                <div
                  key={`p-${s.id}`}
                  className="absolute -left-10 top-5 h-[360px] w-[240px] rounded-[20px] bg-[#C5EBCF] transition-opacity duration-500 motion-reduce:transition-none"
                  style={{ opacity: i === parked && i !== active ? 0.35 : 0 }}
                >
                  {s.film ? (
                    <Picture src={s.illustration} alt="" loading="lazy" className="h-full w-full rounded-[20px] object-cover" />
                  ) : (
                    <img src={s.illustration} alt="" loading="lazy" className="h-full w-full object-contain" />
                  )}
                </div>
              ))}
              {services.map((s, i) =>
                s.film ? (
                  // Fills the card, so it settles back instead of sliding (that would show the card's edge).
                  <Link
                    key={`a-${s.id}`}
                    to={s.href!}
                    tabIndex={-1}
                    className={`group absolute inset-0 transition-[opacity,transform] duration-500 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none ${i === active ? '' : 'pointer-events-none'}`}
                    style={{ opacity: i === active ? 1 : 0, transform: `scale(${i === active ? 1 : 1.06})` }}
                  >
                    <FilmClip slug={s.film} play={i === active} />
                    <PlayMark />
                  </Link>
                ) : (
                  <img
                    key={`a-${s.id}`}
                    src={s.illustration}
                    alt=""
                    loading={i < 2 ? 'eager' : 'lazy'}
                    className="absolute left-10 top-5 h-[360px] w-[440px] object-contain transition-[opacity,transform] duration-500 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none"
                    style={{
                      opacity: i === active ? 1 : 0,
                      transform: `translateX(${i === active ? 0 : i > active ? 40 : -40}px)`,
                    }}
                  />
                ),
              )}
            </div>
            <div className="mt-6 h-[3px] overflow-hidden rounded-sm bg-ink/10">
              <div
                className="h-full bg-ink transition-[width] duration-500 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none"
                style={{ width: progress }}
              />
            </div>
          </div>

          {/* List */}
          <div className="flex min-w-0 flex-1 flex-col gap-4 lg:gap-0 lg:border-t lg:border-line">
            {/* Mobile counter bar */}
            <div
              aria-hidden="true"
              className="sticky top-[calc(var(--header-offset)+8px)] z-10 flex items-center gap-2.5 rounded-full border border-line bg-white px-4 py-3 transition-[top] duration-300 lg:hidden"
            >
              <span className="shrink-0 whitespace-nowrap text-[13px] font-semibold text-ink">
                {String(active + 1).padStart(2, '0')} / {TOTAL}
              </span>
              <span className="h-3.5 w-px bg-line" />
              <span className="truncate text-[13px] font-medium text-body">{services[active].title}</span>
              <span className="relative ml-auto h-[3px] w-[107px] shrink-0 overflow-hidden rounded-sm bg-ink/10">
                <span
                  className="absolute inset-y-0 left-0 bg-ink transition-[width] duration-500 motion-reduce:transition-none"
                  style={{ width: progress }}
                />
              </span>
            </div>

            {services.map((s, i) => {
              const on = i === active;
              return (
                <article
                  key={s.id}
                  id={s.id}
                  data-service-row
                  onClick={onRowClick}
                  className={`flex scroll-mt-[calc(var(--header-h)+64px)] flex-col gap-1 rounded-[20px] border border-line bg-white p-2.5 lg:scroll-mt-[calc(var(--header-h)+24px)] lg:cursor-pointer lg:flex-row lg:gap-6 lg:border-0 lg:border-b lg:py-7 lg:pr-6 lg:transition-[background-color,padding,box-shadow,border-color] lg:duration-300 lg:ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none ${
                    on
                      ? 'lg:rounded-[20px] lg:border-b-transparent lg:bg-white lg:pl-6 lg:shadow-[inset_3px_0_0_#52B788]'
                      : 'lg:rounded-none lg:border-b-line lg:bg-transparent lg:pl-0'
                  }`}
                >
                  {s.film ? (
                    <Link
                      to={s.href!}
                      tabIndex={-1}
                      aria-hidden="true"
                      className="relative block h-[150px] overflow-hidden rounded-[14px] lg:hidden"
                    >
                      <Picture src={s.illustration} alt="" loading="lazy" phone className="h-full w-full object-cover" />
                      <PlayMark />
                    </Link>
                  ) : (
                    <div className="flex h-[150px] items-center justify-center overflow-hidden rounded-[14px] bg-cream lg:hidden">
                      <img data-float src={s.illustration} alt="" loading="lazy" className="h-full w-full object-contain" />
                    </div>
                  )}
                  <span aria-hidden="true" className="hidden pt-[3px] text-sm font-semibold text-forest lg:block">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <div className="flex flex-col gap-2 px-2.5 pb-3 pt-3.5 lg:gap-3 lg:p-0">
                    <h3 className="text-[19px] font-medium leading-[1.3] text-ink lg:text-[22px] lg:leading-[1.25]">
                      {s.title}
                    </h3>
                    <p className="text-[15px] leading-[1.5] text-body lg:text-base">{s.description}</p>
                    {s.href && (
                      <Link
                        to={s.href}
                        className="mt-1 self-start border-b border-ink pb-[3px] text-[15px] font-medium leading-tight text-ink transition-colors hover:border-forest hover:text-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink lg:mt-0"
                      >
                        {s.linkLabel}
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

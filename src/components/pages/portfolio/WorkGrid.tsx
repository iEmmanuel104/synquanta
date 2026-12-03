import { useLayoutEffect, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { gsap, Flip, MQ, ScrollTrigger, useGSAP, prefersReducedMotion } from '../../../motion/gsap';
import { onPageEnter } from '../../../motion/pageEnter';
import { portfolioProjects, portfolioTypes } from '../../../constants/portfolio';
import type { PortfolioType } from '../../../types';
import { WorkCard } from './WorkCard';

const useIso = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

type Filter = 'all' | PortfolioType;
type Tab = { id: Filter; label: string; count: number };

const TOTAL = portfolioProjects.length;
const FEATURED = portfolioProjects[0].slug;

const tabs: Tab[] = [
  { id: 'all' as const, label: 'All work', count: TOTAL },
  ...portfolioTypes.map<Tab>((t) => ({ ...t, count: portfolioProjects.filter((p) => p.types.includes(t.id)).length })),
].filter((t) => t.count > 0);

const visibleFor = (f: Filter) => (f === 'all' ? portfolioProjects : portfolioProjects.filter((p) => p.types.includes(f)));

/**
 * The work grid (★ on the Portfolio motion notes).
 * - Sticky frosted filter bar; the active pill slides between filters (280ms)
 *   and "Showing x of 8" ticks.
 * - One featured card, then two columns; column B starts lower and drifts
 *   faster on scroll so the columns slide past each other. Column B ends with
 *   the "Yours could be the ninth." tile.
 * - Load: cards fan out of a stack (desktop) or fade up in sequence (mobile).
 * - Filter: cards that stay re-flow with FLIP (400ms), the rest scale to .9 and fade.
 * Reduced motion: everything is static and filtering is instant.
 */
export const WorkGrid = () => {
  const root = useRef<HTMLElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const ghosts = useRef<HTMLDivElement>(null);
  const colB = useRef<HTMLDivElement>(null);
  const shown = useRef<HTMLSpanElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const cardState = useRef<Flip.FlipState | null>(null);
  const thumbState = useRef<Flip.FlipState | null>(null);
  const [filter, setFilter] = useState<Filter>('all');

  const visible = visibleFor(filter);
  const featured = visible.find((p) => p.slug === FEATURED);
  const rest = visible.filter((p) => p.slug !== FEATURED);
  // Alternate the rest between the columns, newest first: A, B, A, B...
  const colA = rest.filter((_, i) => i % 2 === 0);
  const colBItems = rest.filter((_, i) => i % 2 === 1);
  // Mobile reads as one list in date order; `order` re-threads the columns.
  const orderOf = (slug: string) => visible.findIndex((p) => p.slug === slug);

  const choose = (next: Filter) => {
    if (next === filter) return;
    const reduce = prefersReducedMotion();
    const from = visible.length;
    const to = visibleFor(next).length;
    if (!reduce && root.current && grid.current && ghosts.current) {
      thumbState.current = Flip.getState(root.current.querySelectorAll('[data-thumb]'));
      cardState.current = Flip.getState(grid.current.querySelectorAll('[data-card], [data-next]'));
      // Cards on their way out are cloned into an overlay so they can shrink
      // and fade in place while React has already removed the real ones.
      const keep = new Set(visibleFor(next).map((p) => p.slug));
      const box = grid.current.getBoundingClientRect();
      grid.current.querySelectorAll<HTMLElement>('[data-card]').forEach((el) => {
        if (keep.has(el.dataset.flipId ?? '')) return;
        const r = el.getBoundingClientRect();
        const ghost = el.cloneNode(true) as HTMLElement;
        ghost.removeAttribute('data-card');
        ghost.removeAttribute('data-flip-id');
        Object.assign(ghost.style, {
          position: 'absolute',
          left: `${r.left - box.left}px`,
          top: `${r.top - box.top}px`,
          width: `${r.width}px`,
          height: `${r.height}px`,
          margin: '0',
          transform: 'none',
        });
        ghosts.current!.appendChild(ghost);
        gsap.to(ghost, { scale: 0.9, autoAlpha: 0, duration: 0.4, ease: 'sq', onComplete: () => ghost.remove() });
      });
      const n = { v: from };
      gsap.to(n, {
        v: to,
        duration: 0.4,
        ease: 'power2.out',
        onUpdate: () => {
          if (shown.current) shown.current.textContent = String(Math.round(n.v));
        },
      });
    } else if (shown.current) {
      shown.current.textContent = String(to);
    }
    setFilter(next);
  };

  // Run the FLIPs once React has committed the new layout.
  const mounted = useRef(false);
  useIso(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    if (thumbState.current) {
      Flip.from(thumbState.current, { targets: root.current?.querySelectorAll('[data-thumb]'), duration: 0.28, ease: 'sq' });
      thumbState.current = null;
    }
    if (cardState.current && grid.current) {
      Flip.from(cardState.current, {
        targets: grid.current.querySelectorAll('[data-card], [data-next]'),
        duration: 0.4,
        ease: 'sq',
        simple: true,
        onEnter: (els) => gsap.fromTo(els, { autoAlpha: 0, scale: 0.9 }, { autoAlpha: 1, scale: 1, duration: 0.4, ease: 'sq' }),
        onComplete: () => ScrollTrigger.refresh(),
      });
      cardState.current = null;
      // Cards still waiting for their mobile fade-up would stay hidden after
      // the re-flow, so show whatever the filter left on the page.
      const waiting = gsap.utils
        .toArray<HTMLElement>('[data-card]', grid.current)
        .filter((el) => getComputedStyle(el).visibility === 'hidden');
      if (waiting.length) gsap.to(waiting, { autoAlpha: 1, duration: 0.4, ease: 'sq', onComplete: () => gsap.set(waiting, { y: 0 }) });
    } else {
      ScrollTrigger.refresh();
    }
  }, [filter]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      // Desktop: fan out of a stack, column B drifts, the ninth tile fades up last.
      mm.add(`${MQ.motion} and ${MQ.desktop}`, () => {
        const g = grid.current!;
        const cards = gsap.utils.toArray<HTMLElement>('[data-card]', g);
        const inView = cards.filter((el) => el.getBoundingClientRect().top < window.innerHeight + 120);
        gsap.set(inView, { autoAlpha: 0 });
        const cancel = onPageEnter(() => {
          const box = g.getBoundingClientRect();
          const cx = box.left + box.width / 2;
          const cy = box.top + Math.min(300, window.innerHeight - box.top - 160);
          gsap.fromTo(
            inView,
            {
              autoAlpha: 1,
              x: (_i: number, el: HTMLElement) => {
                const r = el.getBoundingClientRect();
                return cx - (r.left + r.width / 2);
              },
              y: (_i: number, el: HTMLElement) => {
                const r = el.getBoundingClientRect();
                return cy - (r.top + r.height / 2);
              },
              rotation: (i: number) => (i % 2 ? 6 : -6) * (1 - i * 0.12),
              scale: 0.42,
            },
            {
              x: 0,
              y: 0,
              rotation: 0,
              scale: 1,
              duration: 0.9,
              ease: 'sq',
              delay: 0.3,
              stagger: 0.06,
              clearProps: 'transform',
            },
          );
        });

        if (colB.current) {
          gsap.fromTo(
            colB.current,
            { y: 110 },
            {
              y: -110,
              ease: 'none',
              scrollTrigger: { trigger: g, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true },
            },
          );
        }

        const next = g.querySelector('[data-next]');
        if (next) gsap.from(next, { autoAlpha: 0, y: 40, duration: 0.8, scrollTrigger: { trigger: next, start: 'top 92%', once: true } });
        return cancel;
      });

      // Mobile: cards fade up in sequence as they arrive.
      mm.add(`${MQ.motion} and ${MQ.mobile}`, () => {
        const cards = gsap.utils.toArray<HTMLElement>('[data-card]', grid.current);
        gsap.set(cards, { autoAlpha: 0, y: 24 });
        ScrollTrigger.batch(cards, {
          start: 'top 92%',
          once: true,
          onEnter: (batch) => gsap.to(batch, { autoAlpha: 1, y: 0, duration: 0.6, stagger: 0.08, ease: 'sq', overwrite: true }),
        });
      });
    },
    { scope: root },
  );

  // Arrow-key roving focus across the filter tabs (WAI-ARIA tabs pattern).
  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const delta = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!delta) return;
    e.preventDefault();
    const n = (i + delta + tabs.length) % tabs.length;
    choose(tabs[n].id);
    tabRefs.current[n]?.focus();
  };

  return (
    <section ref={root} aria-label="Projects" className="px-5 pb-14 lg:px-24 lg:pb-28">
      <div className="mx-auto max-w-[1248px]">
        {/* Filter bar: frosted, sticks under the header. */}
        <div
          className="sticky-sub z-30 -mx-5 flex items-center justify-between gap-6 bg-surface/85 px-5 py-2 backdrop-blur-md [--pf-stick:0px] lg:mx-0 lg:bg-transparent lg:px-0 lg:py-0 lg:backdrop-blur-none lg:[--pf-stick:12px]"
          style={{ top: 'calc(var(--header-offset) + var(--pf-stick))' }}
        >
          <div
            role="tablist"
            aria-label="Filter work by type"
            className="pf-filter-row -mx-5 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:overflow-visible lg:rounded-full lg:border lg:border-line lg:bg-white/90 lg:p-2 lg:shadow-[0_10px_30px_rgba(16,40,29,0.08)] lg:backdrop-blur-md"
          >
            {tabs.map((t, i) => {
              const selected = t.id === filter;
              return (
                <button
                  key={t.id}
                  ref={(el) => {
                    tabRefs.current[i] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`portfolio-tab-${t.id}`}
                  aria-selected={selected}
                  aria-controls="portfolio-panel"
                  tabIndex={selected ? 0 : -1}
                  onClick={() => choose(t.id)}
                  onKeyDown={(e) => onTabKey(e, i)}
                  className={`sq-press relative inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-[7px] text-[13px] font-medium leading-[17px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage lg:gap-2 lg:px-4 lg:py-2.5 lg:text-[15px] lg:leading-[18px] ${
                    selected ? 'border-transparent text-white' : 'border-line bg-white text-ink hover:border-mint hover:bg-surface-2'
                  }`}
                >
                  {selected && <span data-thumb data-flip-id="pf-thumb" aria-hidden="true" className="absolute inset-0 rounded-full bg-ink" />}
                  <span className="relative">{t.label}</span>
                  <span
                    className={`relative rounded-full px-[7px] py-px text-[11px] font-medium leading-[14px] lg:px-2 lg:py-0.5 lg:text-xs lg:leading-4 ${
                      selected ? 'bg-white/15 text-white' : 'bg-surface-2 text-body'
                    }`}
                  >
                    {t.count}
                  </span>
                </button>
              );
            })}
          </div>
          <p aria-live="polite" className="hidden shrink-0 rounded-full bg-surface/80 px-3 py-1.5 -mr-3 text-sm font-medium text-body backdrop-blur-md lg:block">
            Showing <span ref={shown}>{TOTAL}</span> of {TOTAL}
          </p>
        </div>

        <div ref={grid} id="portfolio-panel" role="tabpanel" aria-labelledby={`portfolio-tab-${filter}`} className="relative mt-4 lg:mt-8">
          <div data-intro className="flex flex-col gap-4 lg:gap-8">
            {featured && (
              <div style={{ order: 0 }}>
                <WorkCard project={featured} featured />
              </div>
            )}
            <div className="contents lg:flex lg:items-start lg:gap-6">
              <div className="contents lg:flex lg:min-w-0 lg:flex-1 lg:flex-col lg:gap-8">
                {colA.map((p) => (
                  <div key={p.slug} style={{ order: orderOf(p.slug) }}>
                    <WorkCard project={p} />
                  </div>
                ))}
              </div>
              <div ref={colB} className="contents lg:flex lg:min-w-0 lg:flex-1 lg:flex-col lg:gap-8 lg:pt-40">
                {colBItems.map((p) => (
                  <div key={p.slug} style={{ order: orderOf(p.slug) }}>
                    <WorkCard project={p} />
                  </div>
                ))}
                <NextTile />
              </div>
            </div>
          </div>
          <div ref={ghosts} aria-hidden="true" className="pointer-events-none absolute inset-0 z-10" />
        </div>
      </div>
    </section>
  );
};

/** Column B's closing tile (desktop only). */
const NextTile = () => (
  <div
    data-next
    data-flip-id="pf-next"
    style={{ order: 99 }}
    className="hidden min-h-[466px] flex-col justify-between rounded-3xl bg-ink p-12 lg:flex"
  >
    <div className="flex max-w-[440px] flex-col gap-4">
      <h2 className="text-[44px] font-normal leading-[1.1] tracking-[-1.5px] text-white">Yours could be the ninth.</h2>
      <p className="text-[17px] leading-[1.6] text-white/70">
        Tell us what you need built. You get a written plan and a quote back before any work starts.
      </p>
    </div>
    <Link
      to="/contact"
      className="sq-press self-start rounded-full bg-white px-7 py-4 text-base font-medium leading-[21px] text-ink hover:bg-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint"
    >
      Request a quote
    </Link>
  </div>
);

import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, MousePointer2 } from 'lucide-react';
import { gsap, MQ, prefersReducedMotion, useGSAP } from '../../../motion/gsap';
import { Picture } from '../../ui/Picture';
import { FilmClip, PlayMark } from '../films/FilmClip';

/** The design's service rows (short descriptions differ from constants/services.ts). */
const SERVICES = [
  {
    title: 'Web Application Development',
    desc: 'Web apps and platforms that stay quick as the data grows and the user count climbs.',
    img: '/illustrations/web-development.svg',
    to: '/services',
  },
  {
    title: 'Custom ERP Systems',
    desc: 'Inventory, finance, HR, procurement and reporting in one system, built around how your business actually works.',
    img: '/illustrations/custom-erp.svg',
    to: '/erp',
  },
  {
    title: 'AI Systems & Agents',
    desc: 'Bespoke AI agents and decision systems that take on a real job end to end, grounded in your own data.',
    img: '/illustrations/ai-systems.svg',
    to: '/services',
  },
  {
    title: 'Mobile Application Development',
    desc: 'iOS and Android apps, native or cross-platform, built to the standard people expect from an app they paid for.',
    img: '/illustrations/mobile-development.svg',
    to: '/services',
  },
  {
    title: 'AI Integrations',
    desc: 'Language models, copilots and automation wired into the tools you already run.',
    img: '/illustrations/ai-integrations.svg',
    to: '/services',
  },
  {
    title: 'Custom Software & Platforms',
    desc: 'Software written for the way your business actually runs.',
    img: '/illustrations/custom-software.svg',
    to: '/services',
  },
  {
    title: 'System Architecture & Consulting',
    desc: 'Help with the decisions that are expensive to reverse later: architecture, infrastructure, and what to build in-house.',
    img: '/illustrations/system-architecture.svg',
    to: '/services',
  },
  {
    title: 'Blockchain & Distributed Systems',
    desc: 'Smart contracts and decentralised apps, written carefully, because on-chain mistakes are permanent.',
    img: '/illustrations/blockchain.svg',
    to: '/services',
  },
  // Last on purpose: the heading is "From first sketch to launch."
  {
    title: 'Launch Films',
    desc: 'A 30-second film that shows what your product does, designed or in 3D, with music and sound.',
    film: 'the-sketch',
    to: '/launch-films',
  },
];

const DEFAULT_ACTIVE = 3; // the design shows "Mobile Application Development" as the active row
const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Services as a sticky split.
 * Desktop: the left column stays put while the rows pass; the row crossing the
 * middle of the screen (or the hovered one) becomes active, the 04/09 counter
 * flips to it and the illustration card cross-fades to its picture and tilts
 * toward the cursor. Launch Films shows a frame of our own ad there instead,
 * and the ad plays while that row is active. Row hairlines draw on enter, and the background warms to
 * sage as Process approaches.
 * Mobile: no pin or counter; tap a row and its illustration opens inline.
 * Reduced motion: no tilt or flip, instant swap.
 */
export const HomeServices = () => {
  const root = useRef<HTMLElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const digits = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState(DEFAULT_ACTIVE);
  const [open, setOpen] = useState<number | null>(DEFAULT_ACTIVE);
  const prev = useRef(active);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        const el = root.current!;
        gsap.utils.toArray<HTMLElement>('[data-svc-list]', el).forEach((list) => {
          const lines = list.querySelectorAll('[data-hairline]');
          gsap.from(lines, {
            scaleX: 0,
            transformOrigin: 'left center',
            duration: 0.9,
            stagger: 0.06,
            scrollTrigger: { trigger: list, start: 'top 85%', once: true },
          });
        });
      });

      mm.add(`${MQ.motion} and ${MQ.desktop}`, () => {
        const el = root.current!;
        // Active row follows the row crossing the middle of the screen. The line
        // sits lower for the later rows (55% to 80%): the left column has let go
        // by then, and its card would be off the screen before they light up.
        gsap.utils.toArray<HTMLElement>('[data-svc-row]', el).forEach((row, i, rows) => {
          const line = 55 + (25 * i) / (rows.length - 1);
          gsap.timeline({
            scrollTrigger: {
              trigger: row,
              start: `top ${line}%`,
              end: `bottom ${line}%`,
              onToggle: (self) => self.isActive && setActive(i),
            },
          });
        });

        // Background warms off-white → sage as Process approaches.
        gsap.fromTo(
          el,
          { backgroundColor: '#FFFFFF' },
          {
            backgroundColor: '#EEF4F0',
            ease: 'none',
            scrollTrigger: { trigger: el, start: 'bottom 95%', end: 'bottom 45%', scrub: true },
          },
        );

        // Illustration card tilts toward the cursor (lerped).
        const c = card.current!;
        gsap.set(c, { transformPerspective: 900 });
        const rx = gsap.quickTo(c, 'rotationX', { duration: 0.6, ease: 'power3' });
        const ry = gsap.quickTo(c, 'rotationY', { duration: 0.6, ease: 'power3' });
        const move = (e: PointerEvent) => {
          const r = c.getBoundingClientRect();
          const dx = gsap.utils.clamp(-1, 1, (e.clientX - (r.left + r.width / 2)) / 500);
          const dy = gsap.utils.clamp(-1, 1, (e.clientY - (r.top + r.height / 2)) / 500);
          ry(dx * 8);
          rx(-dy * 8);
        };
        const leave = () => {
          rx(0);
          ry(0);
        };
        el.addEventListener('pointermove', move);
        el.addEventListener('pointerleave', leave);
        return () => {
          el.removeEventListener('pointermove', move);
          el.removeEventListener('pointerleave', leave);
        };
      });
    },
    { scope: root },
  );

  // Counter digits flip in the direction of travel.
  useEffect(() => {
    const dir = active > prev.current ? 1 : -1;
    prev.current = active;
    if (!digits.current || prefersReducedMotion()) return;
    gsap.fromTo(digits.current, { yPercent: 70 * dir, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.45, ease: 'sq' });
  }, [active]);

  return (
    <section
      ref={root}
      data-thread-services
      aria-labelledby="home-services-title"
      className="relative bg-white px-5 py-16 lg:px-24 lg:py-28"
    >
      <div className="mx-auto flex max-w-[1248px] flex-col gap-6 lg:flex-row lg:items-start lg:gap-24">
        {/* Left column (sticky on desktop) */}
        <div className="flex flex-col lg:sticky lg:top-[100px] lg:h-[840px] lg:w-[420px] lg:shrink-0">
          <h2
            id="home-services-title"
            className="text-4xl font-normal leading-[1.08] tracking-[-1.6px] text-ink lg:text-[56px] lg:leading-[1.05] lg:tracking-[-2.6px]"
          >
            From first sketch to launch.
          </h2>
          <p className="mt-6 text-base leading-[1.5] text-body lg:text-lg">
            Research, design and engineering for web, mobile and custom software, and a film for launch day.
          </p>
          <div className="hidden pt-4 lg:mt-6 lg:block">
            <Link
              to="/services"
              className="sq-press inline-flex h-[49px] items-center rounded-full border border-ink px-[26px] text-base font-medium text-ink hover:bg-ink hover:text-white"
            >
              Explore services
            </Link>
          </div>

          {/* Illustration card: stays inside the column, swaps per active row. */}
          <div className="relative hidden min-h-[230px] flex-1 lg:block" aria-hidden="true">
            <div
              ref={card}
              className="absolute left-[41px] top-[19px] h-[208px] w-[273px] -rotate-4 rounded-[20px] bg-cream p-2.5 shadow-[0_18px_40px_rgba(16,40,29,0.15)]"
            >
              <div className="relative h-[170px] w-[240px] overflow-hidden rounded-[14px]">
                {SERVICES.map(
                  (s, i) =>
                    s.img && (
                      <img
                        key={s.title}
                        src={s.img}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="absolute inset-0 h-full w-full object-contain transition-opacity duration-500"
                        style={{ opacity: i === active ? 1 : 0 }}
                      />
                    ),
                )}
              </div>
              {SERVICES.map(
                (s, i) =>
                  s.film && (
                    <Link
                      key={s.title}
                      to={s.to}
                      tabIndex={-1}
                      className={`group absolute inset-2.5 overflow-hidden rounded-[14px] transition-opacity duration-500 ${i === active ? '' : 'pointer-events-none'}`}
                      style={{ opacity: i === active ? 1 : 0 }}
                    >
                      <FilmClip slug={s.film} play={i === active} />
                      <PlayMark className="bottom-2.5 right-2.5 h-9 w-9" size={15} />
                    </Link>
                  ),
              )}
              <MousePointer2 className="pointer-events-none absolute left-4 top-[140px] h-[26px] w-[26px] text-ink" strokeWidth={1.75} />
            </div>
          </div>

          <div className="hidden lg:block" aria-hidden="true">
            <div className="flex items-end gap-2">
              <span className="block overflow-hidden pb-1">
                <span ref={digits} className="block text-[96px] font-normal leading-[0.9] tracking-[-5px] text-ink">
                  {pad(active + 1)}
                </span>
              </span>
              <span className="pb-1 text-2xl text-[#8A9A90]">/ {pad(SERVICES.length)}</span>
            </div>
            <p className="mt-1.5 text-[15px] font-medium text-body">{SERVICES[active].title}</p>
          </div>
        </div>

        {/* Desktop list */}
        <ul data-svc-list className="relative hidden flex-1 border-b border-line lg:block">
          {SERVICES.map((s, i) => (
            <li key={s.title} data-svc-row className="relative">
              <span data-hairline aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-line" />
              <Link
                to={s.to}
                onPointerEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                className={[
                  'group flex min-h-[84px] items-center gap-8 rounded-2xl px-6 py-[22px] transition-colors duration-300',
                  i === active ? 'bg-surface-2' : 'bg-transparent',
                ].join(' ')}
              >
                <span className="w-[340px] shrink-0 text-[22px] leading-[1.3] tracking-[-0.5px] text-ink">{s.title}</span>
                <span className="flex-1 text-base leading-[1.5] text-body">{s.desc}</span>
                <ArrowUpRight
                  aria-hidden="true"
                  className="h-5 w-5 shrink-0 text-ink transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  strokeWidth={1.75}
                />
              </Link>
            </li>
          ))}
        </ul>

        {/* Mobile list: tap a row to open its illustration */}
        <ul data-svc-list className="border-b border-line lg:hidden">
          {SERVICES.map((s, i) => {
            const isOpen = open === i;
            const id = `home-svc-${i}`;
            return (
              <li key={s.title} className="relative">
                <span data-hairline aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-line" />
                <div
                  className={[
                    'flex gap-3 rounded-2xl py-[18px] transition-[background-color,padding] duration-300',
                    isOpen ? 'bg-surface-2 px-4' : 'px-0',
                  ].join(' ')}
                >
                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={id}
                      onClick={() => setOpen(isOpen ? null : i)}
                      className="block w-full text-left"
                    >
                      <span className="block text-lg leading-[1.3] tracking-[-0.3px] text-ink">{s.title}</span>
                      <span className="mt-1.5 block text-[15px] leading-[1.5] text-body">{s.desc}</span>
                    </button>
                    <div id={id} className="home-collapse" data-open={isOpen}>
                      <div>
                        {s.film ? (
                          <Link
                            to={s.to}
                            tabIndex={-1}
                            aria-hidden="true"
                            className="relative mt-1.5 block h-[180px] overflow-hidden rounded-[14px]"
                          >
                            <Picture src={`/films/${s.film}.jpg`} alt="" loading="lazy" phone className="h-full w-full object-cover" />
                            <PlayMark />
                          </Link>
                        ) : (
                          <div className="mt-1.5 flex h-[180px] items-center justify-center rounded-[14px] bg-cream">
                            <img src={s.img} alt="" loading="lazy" decoding="async" className="h-full w-full object-contain" />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  <Link to={s.to} aria-label={`${s.title}: read more`} className="-m-2 h-fit p-2 text-ink">
                    <ArrowUpRight aria-hidden="true" className="h-[18px] w-[18px]" strokeWidth={1.75} />
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>

        <Link
          to="/services"
          className="sq-press flex h-[52px] items-center justify-center rounded-full border border-ink text-base font-medium text-ink hover:bg-ink hover:text-white lg:hidden"
        >
          Explore services
        </Link>
      </div>
    </section>
  );
};

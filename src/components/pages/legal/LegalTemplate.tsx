import { Children, isValidElement, useEffect, useRef, useState, type ReactNode } from 'react';
import { Check, ChevronDown, Clock, Link2, Printer, X } from 'lucide-react';
import { gsap, MQ, useGSAP } from '../../../motion/gsap';
import { onPageEnter } from '../../../motion/pageEnter';
import { introPlayed } from '../../../motion/boot';
import { revealLines } from '../../../motion/reveal';
import { useLenis, scrollToTarget } from '../../../motion/SmoothScroll';
import '../../../styles/pages/legal.css';

export interface LegalSection {
  /** URL hash for the section, e.g. "who-owns-what". */
  id: string;
  /** Heading as written in the document, number included ("3. Who owns what"). */
  title: string;
  body: ReactNode;
}

export interface SummarySentence {
  text: string;
  /** Indexes (0-based) of the sections this sentence summarises. */
  sections: number[];
}

interface Props {
  title: string;
  sub: string;
  /** The page's plain-English summary, split into sentences. Joined with a space they give the full text. */
  summary: SummarySentence[];
  lastUpdated: string;
  lastUpdatedIso: string;
  sections: LegalSection[];
}

const WPM = 200;

/** Words in a React tree (strings and numbers), so reading time works in the prerender too. */
const countWords = (node: ReactNode): number => {
  let n = 0;
  Children.forEach(node, (c) => {
    if (typeof c === 'string' || typeof c === 'number') n += String(c).split(/\s+/).filter(Boolean).length;
    else if (isValidElement<{ children?: ReactNode }>(c)) n += countWords(c.props.children);
  });
  return n;
};

const headerH = () =>
  parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-offset')) || 0;

/**
 * Terms / Privacy template (frames D4SmN desktop, BDhjg mobile).
 * Reading-progress bar under the header, sticky contents with scroll-spy,
 * sticky plain-English card whose sentence for the current section is marked,
 * reading time left, print and copy-link tools; on phones a sticky contents
 * pill that opens a sheet. The document text is passed in unchanged.
 */
export const LegalTemplate = ({ title, sub, summary, lastUpdated, lastUpdatedIso, sections }: Props) => {
  const scope = useRef<HTMLDivElement>(null);
  const colRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLDivElement>(null);
  const pillBtnRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [stuck, setStuck] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<number>();
  const lenis = useLenis();

  const words = sections.map((s) => countWords(s.title) + countWords(s.body));
  const total = words.reduce((a, b) => a + b, 0);
  const readMin = Math.max(1, Math.ceil(total / WPM));
  const leftMin = Math.max(1, Math.ceil(words.slice(active).reduce((a, b) => a + b, 0) / WPM));
  // Phones show one line: the most specific sentence for the current section.
  const current = summary
    .filter((s) => s.sections.includes(active))
    .sort((a, b) => a.sections.length - b.sections.length)[0];

  // Scroll-spy, reading progress and the "pill is stuck" flag. Runs with or
  // without reduced motion (the bar still fills, swaps are just instant).
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const col = colRef.current;
      if (!col) return;
      const line = window.innerHeight * 0.35;
      const secs = col.querySelectorAll<HTMLElement>('[data-sec]');
      let idx = 0;
      secs.forEach((s, i) => {
        if (s.getBoundingClientRect().top <= line) idx = i;
      });
      setActive(idx);
      const r = col.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (line - r.top) / Math.max(1, r.height - line * 0.5)));
      if (barRef.current) barRef.current.style.transform = `scaleX(${p})`;
      if (pillRef.current) {
        const top = pillRef.current.getBoundingClientRect().top;
        setStuck(top <= headerH() + 4 && r.bottom > top + 80);
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  // Opened at one section (a copied link, or the festive offer's "T&Cs apply"):
  // go straight there, once PageTransition has measured the page. Measuring
  // cancels the browser's own scroll to it.
  useEffect(() => {
    const el = document.getElementById(window.location.hash.slice(1));
    if (!el) return;
    const t = window.setTimeout(() => el.scrollIntoView({ behavior: 'instant' }), 100);
    return () => window.clearTimeout(t);
  }, []);

  // Heading lines rise on load; the rest of the page is already in place.
  useGSAP(
    () => {
      const root = scope.current;
      if (!root) return;
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        if (introPlayed()) return; // first load: CSS plays it (motion/boot.ts)
        const intro = root.querySelectorAll('[data-intro]');
        gsap.set(intro, { autoAlpha: 0, y: 12 });
        let split: ReturnType<typeof revealLines> | undefined;
        const cancel = onPageEnter(() => {
          const t = root.querySelector('[data-title]');
          if (t) split = revealLines(t, { onScroll: false });
          gsap.to(intro, { autoAlpha: 1, y: 0, duration: 0.6, stagger: 0.08, delay: 0.2, ease: 'sq' });
        });
        return () => {
          cancel();
          split?.revert();
        };
      });
    },
    { scope },
  );

  // Sheet: Escape closes, focus moves in and back, page scroll pauses.
  useEffect(() => {
    if (!sheet) return;
    lenis?.stop();
    const pill = pillBtnRef.current;
    const first = sheetRef.current?.querySelector<HTMLElement>('a,button');
    first?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSheet(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      lenis?.start();
      pill?.focus({ preventScroll: true });
    };
  }, [sheet, lenis]);

  const jump = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    const el = document.getElementById(id);
    if (!el) return;
    const mobile = window.matchMedia(MQ.mobile).matches;
    // Clear the header, the progress bar and (on phones) the sticky pill.
    const offset = -(headerH() + 3 + (mobile ? 72 : 28));
    setSheet(false);
    lenis?.start(); // the open sheet paused it
    scrollToTarget(lenis, el, offset);
    window.history.replaceState(window.history.state, '', `#${id}`);
  };

  const copyLink = () => {
    const url = `${window.location.origin}${window.location.pathname}#${sections[active].id}`;
    try {
      void navigator.clipboard?.writeText(url).then(
        () => {
          setCopied(true);
          window.clearTimeout(copyTimer.current);
          copyTimer.current = window.setTimeout(() => setCopied(false), 1500);
        },
        () => {},
      );
    } catch {
      /* no clipboard */
    }
  };

  const summaryText = (big: boolean) => (
    <p className={big ? 'text-[17px] leading-[1.6] text-ink' : 'text-[15px] leading-[1.6] text-ink'}>
      {summary.map((s, i) => (
        <span key={i}>
          {i > 0 && ' '}
          <span className="lg-mark" data-on={s.sections.includes(active) || undefined}>
            {s.text}
          </span>
        </span>
      ))}
    </p>
  );

  const updated = (
    <>
      Updated <time dateTime={lastUpdatedIso}>{lastUpdated}</time>
    </>
  );

  const tocItem = (s: LegalSection, i: number, onClick?: () => void) => {
    const state = i < active ? 'read' : i === active ? 'on' : 'next';
    return (
      <li key={s.id}>
        <a
          href={`#${s.id}`}
          onClick={(e) => {
            onClick?.();
            jump(e, s.id);
          }}
          aria-current={state === 'on' ? 'location' : undefined}
          className={[
            'group flex items-center gap-[10px] rounded-[10px] px-3 py-2 text-[14px] leading-[18px] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-ink',
            state === 'on' ? 'bg-surface-2 font-semibold text-ink' : 'hover:bg-surface-2/60',
            state === 'read' ? 'text-[#2D4A3A]' : '',
            state === 'next' ? 'text-body' : '',
          ].join(' ')}
        >
          <span
            aria-hidden="true"
            className={[
              'h-[2px] shrink-0 transition-[width,background-color] duration-300 ease-[var(--ease-sq)] motion-reduce:transition-none',
              state === 'on' ? 'w-4 bg-ink' : state === 'read' ? 'w-[6px] bg-ink' : 'w-[6px] bg-[#1B433240]',
            ].join(' ')}
          />
          {s.title}
        </a>
      </li>
    );
  };

  return (
    <div ref={scope}>
      {/* Reading progress, under the header */}
      <div
        aria-hidden="true"
        className="sticky-sub lg-noprint z-30 h-[3px] bg-[#1B43321A]"
      >
        <div ref={barRef} className="h-full origin-left bg-sage-bright" style={{ transform: 'scaleX(0)' }} />
      </div>

      <div className="mx-auto max-w-[1440px] px-5 pb-16 pt-10 lg:px-12 lg:pb-[120px] lg:pt-[88px] xl:px-24">
        <header className="flex flex-col gap-4">
          <p data-intro className="text-[14px] font-medium leading-[18px] text-body lg:text-[15px] lg:leading-[19px]">
            Legal
          </p>
          <h1
            data-title
            className="text-[40px] leading-[1.06] tracking-[-0.05em] text-ink lg:text-[64px]"
          >
            {title}
          </h1>
          <p data-intro className="text-[17px] leading-[1.5] text-body lg:text-[20px]">
            {sub}
          </p>
        </header>

        {/* Phones: summary card, then the sticky contents pill */}
        <div className="lg:hidden">
          <div data-intro className="mt-7 rounded-[20px] bg-cream p-5">
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <p className="text-[15px] font-semibold leading-[19px] text-ink">In plain English</p>
              <p className="text-[13px] leading-[17px] text-forest">{updated}</p>
            </div>
            {summaryText(false)}
          </div>

        </div>

        <div className="lg:mt-10 lg:grid lg:grid-cols-[200px_minmax(0,1fr)_260px] lg:items-start lg:gap-10 xl:grid-cols-[240px_580px_300px] xl:gap-16">
          {/* Phones: sticky contents pill (sits in this wrapper so it sticks through the document) */}
          <div
            ref={pillRef}
            className="lg-noprint lg:hidden sticky top-[calc(var(--header-offset)+3px)] z-20 -mx-5 mb-5 mt-5 px-5 py-2 transition-[top] duration-300"
          >
            <button
              ref={pillBtnRef}
              type="button"
              onClick={() => setSheet(true)}
              aria-haspopup="dialog"
              aria-expanded={sheet}
              aria-controls="lg-sheet"
              className="sq-press flex h-[42px] w-full items-center gap-2 rounded-full border border-line bg-white px-4 text-left shadow-[0_4px_16px_-8px_rgba(16,40,29,0.18)]"
            >
              <span className="text-[13px] font-semibold leading-[17px] text-[#8A9A90]">Contents</span>
              <span className="min-w-0 flex-1 truncate text-[14px] font-medium leading-[18px] text-ink">
                {sections[active].title}
              </span>
              <ChevronDown size={16} aria-hidden="true" className="shrink-0 text-ink" />
            </button>
            {stuck && current && (
              <p
                key={active}
                className="lg-swap mt-2 line-clamp-3 rounded-[14px] bg-cream/95 px-4 py-[10px] text-[13px] leading-[1.5] text-ink shadow-[0_4px_16px_-8px_rgba(16,40,29,0.18)] backdrop-blur"
              >
                {current.text}
              </p>
            )}
          </div>
          {/* Contents (desktop) */}
          <nav
            aria-label="On this page"
            className="lg-noprint sticky top-[calc(var(--header-offset)+35px)] hidden transition-[top] duration-300 lg:block"
          >
            <p className="mb-1 text-[13px] font-semibold leading-[17px] text-[#8A9A90]">On this page</p>
            <ol className="flex flex-col gap-1">{sections.map((s, i) => tocItem(s, i))}</ol>
          </nav>

          {/* Reading column */}
          <div ref={colRef} className="flex flex-col gap-7 lg:gap-9">
            {sections.map((s, i) => (
              <section
                key={s.id}
                id={s.id}
                data-sec
                aria-labelledby={`${s.id}-h`}
                className="relative scroll-mt-32 border-t border-line pt-5 lg:pt-7"
              >
                <span
                  aria-hidden="true"
                  className={[
                    'absolute -left-6 bottom-0 top-5 hidden w-[3px] origin-top rounded-full bg-sage-bright transition-transform duration-300 ease-[var(--ease-sq)] motion-reduce:transition-none lg:top-7 lg:block',
                    i === active ? 'scale-y-100' : 'scale-y-0',
                  ].join(' ')}
                />
                <h2
                  id={`${s.id}-h`}
                  className="mb-3 text-[19px] font-medium leading-[25px] text-ink lg:text-[22px] lg:leading-[29px]"
                >
                  {s.title}
                </h2>
                <div className="lg-prose">{s.body}</div>
              </section>
            ))}
          </div>

          {/* Plain-English card and tools (desktop) */}
          <aside
            aria-label="Summary"
            className="sticky top-[calc(var(--header-offset)+35px)] hidden flex-col gap-5 transition-[top] duration-300 lg:flex"
          >
            <div className="flex flex-col gap-3 rounded-[24px] bg-cream p-8">
              <div className="flex flex-col gap-1">
                <p className="text-[16px] font-semibold leading-[21px] text-ink">In plain English</p>
                <p className="text-[13px] leading-[17px] text-forest">{updated}</p>
              </div>
              {summaryText(true)}
            </div>
            <div className="lg-noprint flex flex-col gap-3 border-t border-line pt-4 text-[14px] leading-[18px] text-body">
              <p className="flex items-center gap-[10px]">
                <Clock size={16} aria-hidden="true" className="shrink-0 text-forest" />
                <span>
                  {readMin} min read · <span aria-live="polite">{leftMin} min left</span>
                </span>
              </p>
              <button
                type="button"
                onClick={() => window.print()}
                className="sq-underline flex items-center gap-[10px] self-start bg-[length:0%_1px] text-left hover:text-ink"
              >
                <Printer size={16} aria-hidden="true" className="shrink-0 text-forest" />
                Print or save as PDF
              </button>
              <button
                type="button"
                onClick={copyLink}
                className="flex items-center gap-[10px] self-start text-left hover:text-ink"
              >
                <span className="relative h-4 w-4 shrink-0" aria-hidden="true">
                  <Link2
                    size={16}
                    className={`absolute inset-0 text-forest transition-[opacity,transform] duration-200 ${copied ? 'scale-50 opacity-0' : ''}`}
                  />
                  <Check
                    size={16}
                    className={`absolute inset-0 text-forest transition-[opacity,transform] duration-200 ${copied ? '' : 'scale-50 opacity-0'}`}
                  />
                </span>
                Copy link to this section
                <span className="sr-only" aria-live="polite">
                  {copied ? 'Link copied' : ''}
                </span>
              </button>
            </div>
          </aside>
        </div>
      </div>

      {/* Phones: contents sheet */}
      <div
        aria-hidden="true"
        onClick={() => setSheet(false)}
        className={`lg-scrim fixed inset-0 z-[60] bg-night/40 transition-opacity duration-[280ms] lg:hidden ${sheet ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
      />
      <div
        id="lg-sheet"
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-label="Contents"
        data-lenis-prevent
        className={`lg-sheet fixed inset-x-0 bottom-0 z-[61] max-h-[80svh] overflow-y-auto rounded-t-[24px] bg-white px-5 pb-8 pt-5 shadow-[0_-12px_40px_-12px_rgba(16,40,29,0.3)] transition-[transform,visibility] duration-[280ms] ease-[var(--ease-sq)] lg:hidden ${sheet ? 'visible translate-y-0' : 'invisible translate-y-full'}`}
      >
        <div className="mb-3 flex items-center justify-between">
          <p className="text-[13px] font-semibold leading-[17px] text-[#8A9A90]">Contents</p>
          <button
            type="button"
            onClick={() => setSheet(false)}
            aria-label="Close contents"
            className="sq-press flex h-9 w-9 items-center justify-center rounded-full border border-line text-ink"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <ol className="flex flex-col gap-1">{sections.map((s, i) => tocItem(s, i))}</ol>
      </div>
    </div>
  );
};

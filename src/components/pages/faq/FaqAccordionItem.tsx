import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { gsap, prefersReducedMotion } from '../../../motion/gsap';
import type { FaqItem } from '../../../types';
import { highlight } from './search';

const useIso = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/** Phrases in the answers that link elsewhere on this page only. */
const LINKS: [string, string][] = [
  ['Portfolio page', '/portfolio'],
  ['Launch films page', '/launch-films'],
  ['contact page', '/contact'],
];

const renderAnswer = (a: string): ReactNode[] => {
  const out: ReactNode[] = [];
  let rest = a;
  for (;;) {
    let first: { at: number; phrase: string; to: string } | null = null;
    for (const [phrase, to] of LINKS) {
      const at = rest.indexOf(phrase);
      if (at !== -1 && (!first || at < first.at)) first = { at, phrase, to };
    }
    if (!first) break;
    out.push(rest.slice(0, first.at));
    out.push(
      <Link key={out.length} to={first.to} className="text-ink underline decoration-line underline-offset-4 transition-colors hover:decoration-ink">
        {first.phrase}
      </Link>,
    );
    rest = rest.slice(first.at + first.phrase.length);
  }
  out.push(rest);
  return out;
};

interface Props {
  item: FaqItem;
  index: number;
  open: boolean;
  onToggle: () => void;
  query: string;
  /** Searching and this is the open match: draw it as a highlighted card. */
  spotlight: boolean;
}

/**
 * One question. Opening springs the panel to its height with a slight
 * overshoot (~300ms); the + turns into a −. Reduced motion: instant.
 */
export const FaqAccordionItem = ({ item, index, open, onToggle, query, spotlight }: Props) => {
  const panel = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  const qId = `faq-q-${index}`;
  const aId = `faq-a-${index}`;

  useIso(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const el = panel.current;
    if (!el || prefersReducedMotion()) return;
    gsap.killTweensOf(el);
    if (open) {
      gsap.fromTo(el, { height: 0 }, { height: 'auto', duration: 0.38, ease: 'back.out(1.5)', clearProps: 'height' });
    } else {
      gsap.fromTo(
        el,
        { height: el.scrollHeight, visibility: 'visible' },
        { height: 0, duration: 0.26, ease: 'power2.inOut', clearProps: 'height,visibility' },
      );
    }
  }, [open]);

  return (
    <div
      data-faq-item={index}
      className={`flex flex-col border-line transition-[background-color,padding,border-radius] duration-300 ${
        spotlight ? 'rounded-2xl border-l-[3px] border-l-sage-bright bg-surface-2 px-4 lg:px-5' : 'border-t'
      }`}
    >
      <h3 className="font-sans">
        <button
          type="button"
          id={qId}
          aria-expanded={open}
          aria-controls={aId}
          onClick={onToggle}
          className={`group flex w-full items-center gap-4 pt-5 text-left transition-[padding] duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage lg:pt-7 ${open ? 'pb-3' : 'pb-5 lg:pb-7'}`}
        >
          <span className="flex-1 text-[17px] font-medium leading-[1.3] text-ink lg:text-[21px]">
            {highlight(item.q, query).map((s, i) =>
              s.mark ? (
                <mark key={i} className="-mx-1 rounded-md bg-mint-soft px-1 text-ink">
                  {s.text}
                </mark>
              ) : (
                s.text
              ),
            )}
          </span>
          <span
            aria-hidden="true"
            className={`relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line transition-colors duration-300 lg:h-9 lg:w-9 ${
              open && !spotlight ? 'bg-ink text-white' : 'bg-white text-ink group-hover:border-ink'
            }`}
          >
            <span className="absolute h-[1.75px] w-3 rounded-full bg-current" />
            <span
              className={`absolute h-3 w-[1.75px] rounded-full bg-current transition-transform duration-300 ${open ? 'rotate-90 scale-y-0' : ''}`}
              style={{ transitionTimingFunction: 'cubic-bezier(.22,1,.36,1)' }}
            />
          </span>
        </button>
      </h3>
      <div
        ref={panel}
        id={aId}
        role="region"
        aria-labelledby={qId}
        className={`overflow-hidden ${open ? '' : 'invisible h-0'}`}
      >
        <p className="max-w-[720px] pb-5 text-[15px] leading-[1.6] text-body lg:pb-7 lg:text-[17px]">
          {renderAnswer(item.a)}
        </p>
      </div>
    </div>
  );
};

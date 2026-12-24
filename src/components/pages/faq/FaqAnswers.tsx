import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Check, Copy, Mail, Search } from 'lucide-react';
import { gsap, ScrollTrigger, prefersReducedMotion } from '../../../motion/gsap';
import { useLenis, scrollToTarget } from '../../../motion/SmoothScroll';
import { faqs, faqTopics } from '../../../constants/faq';
import { FaqAccordionItem } from './FaqAccordionItem';
import { matchesQuery } from './search';

const useIso = typeof window !== 'undefined' ? useLayoutEffect : useEffect;
const EMAIL = 'info@synquanta.com';
const topicOf = (i: number) => Math.max(0, faqTopics.findIndex((t) => t.questions.includes(i)));
/** Display order on this page: questions grouped by topic. */
const ORDER = faqTopics.flatMap((t) => t.questions);

interface FaqAnswersProps {
  query: string;
  setQuery: (q: string) => void;
}

/**
 * Answers: a sticky aside (topic index that scroll-spies the list, and the
 * "Still stuck?" card) beside the accordion. Searching collapses the
 * non-matches (300ms), opens the best match and adds a "Show all" row.
 * Mobile: the search field follows you under the header while the answers
 * are on screen, and a "Still stuck? Email us" pill sticks to the bottom.
 */
export const FaqAnswers = ({ query, setQuery }: FaqAnswersProps) => {
  const root = useRef<HTMLElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const lenis = useLenis();
  const [open, setOpen] = useState<number | null>(0);
  const [active, setActive] = useState(0);
  const [stuck, setStuck] = useState(false);

  const searching = query.trim().length > 0;
  const matched = faqs.map((f) => matchesQuery(f, query));
  const matchCount = matched.filter(Boolean).length;
  const hidden = faqs.length - matchCount;
  // A question that asks it beats an answer that only mentions it.
  const bestMatch = ORDER.find((i) => matchesQuery({ q: faqs[i].q, a: '' }, query)) ?? ORDER.find((i) => matched[i]) ?? -1;
  const key = matched.map((m) => (m ? 1 : 0)).join('');

  // Searching opens the best match.
  useEffect(() => {
    if (searching && bestMatch !== -1) setOpen(bestMatch);
  }, [query]); // eslint-disable-line react-hooks/exhaustive-deps

  // Collapse non-matches / bring matches back.
  const prevKey = useRef(key);
  useIso(() => {
    if (prevKey.current === key || !list.current) return;
    const before = prevKey.current;
    prevKey.current = key;
    const instant = prefersReducedMotion();
    list.current.querySelectorAll<HTMLElement>('[data-faq-item]').forEach((el) => {
      const i = Number(el.dataset.faqItem);
      const was = before[i] === '1';
      const now = key[i] === '1';
      if (was === now) return;
      gsap.killTweensOf(el);
      if (now) {
        gsap.set(el, { display: '' });
        if (instant) gsap.set(el, { clearProps: 'all' });
        else gsap.fromTo(el, { height: 0, autoAlpha: 0 }, { height: 'auto', autoAlpha: 1, duration: 0.3, ease: 'sq', clearProps: 'all' });
      } else if (instant) {
        gsap.set(el, { display: 'none' });
      } else {
        gsap.to(el, { height: 0, autoAlpha: 0, overflow: 'hidden', duration: 0.3, ease: 'sq', onComplete: () => gsap.set(el, { display: 'none' }) });
      }
    });
    gsap.delayedCall(instant ? 0 : 0.42, () => ScrollTrigger.refresh());
  }, [key]);

  // Scroll-spy: the topic of the item crossing 40% of the viewport.
  useEffect(() => {
    let raf = 0;
    const spy = () => {
      raf = 0;
      const items = list.current?.querySelectorAll<HTMLElement>('[data-faq-item]');
      if (!items) return;
      const line = window.innerHeight * 0.4;
      let current = -1;
      items.forEach((el) => {
        if (el.style.display === 'none') return;
        if (current === -1 || el.getBoundingClientRect().top <= line) current = Number(el.dataset.faqItem);
      });
      if (current !== -1) setActive(topicOf(current));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(spy);
    };
    spy();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(raf);
    };
  }, [key]);

  // Mobile: the sticky search shows while the answers are on screen.
  useEffect(() => {
    const st = ScrollTrigger.create({
      trigger: root.current,
      start: 'top 70px',
      end: 'bottom 140px',
      onToggle: (self) => setStuck(self.isActive),
    });
    return () => st.kill();
  }, []);

  const goTopic = (t: number) => {
    const jump = () => {
      const el = list.current?.querySelector<HTMLElement>(`[data-faq-item="${faqTopics[t].questions[0]}"]`);
      if (el) scrollToTarget(lenis, el, -120);
    };
    if (searching) {
      setQuery('');
      window.setTimeout(jump, 450);
    } else jump();
  };

  return (
    <section ref={root} aria-label="Answers" className="px-5 pb-6 pt-2 lg:px-24 lg:pb-12 lg:pt-8">
      <div className="mx-auto flex max-w-[1248px] gap-20">
        {/* Aside (desktop) */}
        <aside className="sticky-sub hidden w-[360px] shrink-0 self-start lg:block" style={{ top: 'calc(var(--header-offset) + 24px)' }}>
          <nav aria-label="Topics" className="border-t border-line">
            <ul>
              {faqTopics.map((t, i) => {
                const on = i === active;
                return (
                  <li key={t.id} className="border-b border-line">
                    <button
                      type="button"
                      onClick={() => goTopic(i)}
                      aria-current={on ? 'true' : undefined}
                      className="group flex w-full items-center justify-between py-3.5 text-left [&>span]:leading-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage"
                    >
                      <span className="flex items-center gap-2.5">
                        <span
                          aria-hidden="true"
                          className={`h-0.5 rounded-full transition-[width,background-color] duration-300 ${on ? 'w-[18px] bg-ink' : 'w-1.5 bg-ink/25 group-hover:w-3'}`}
                          style={{ transitionTimingFunction: 'cubic-bezier(.22,1,.36,1)' }}
                        />
                        <span className={`text-base leading-5 transition-colors ${on ? 'font-semibold text-ink' : 'font-medium text-body group-hover:text-ink'}`}>
                          {t.label}
                        </span>
                      </span>
                      <span className="text-[13px] text-[#8A9A90]">{t.questions.length}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
          <StillStuck />
        </aside>

        {/* Accordion */}
        <div className="min-w-0 flex-1">
          <div ref={list} className="border-b border-line">
            {ORDER.map((i) => (
              <FaqAccordionItem
                key={faqs[i].q}
                item={faqs[i]}
                index={i}
                open={open === i}
                onToggle={() => setOpen(open === i ? null : i)}
                query={query}
                spotlight={searching && matched[i] && open === i}
              />
            ))}
            {searching && (
              <div className="flex items-center justify-between gap-4 border-t border-line py-6">
                <p className="text-sm text-body lg:text-[15px]">
                  {matchCount === 0
                    ? `${hidden} questions hidden by your search`
                    : `${hidden} other ${hidden === 1 ? 'question' : 'questions'} hidden by your search`}
                </p>
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="sq-press shrink-0 border-b border-ink pb-[3px] text-[15px] font-medium leading-[21px] text-ink hover:border-sage hover:text-sage lg:text-base"
                >
                  Show all {faqs.length}
                </button>
              </div>
            )}
          </div>

          {/* Mobile: sticks to the bottom of the screen while the answers are in view. */}
          <a
            href={`mailto:${EMAIL}`}
            className="sq-press sticky bottom-4 z-20 mt-0 flex items-center justify-between rounded-full bg-night px-4 py-3.5 text-sm font-medium leading-[18px] text-white shadow-[0_12px_30px_rgba(16,40,29,0.25)] lg:hidden"
          >
            Still stuck? Email us
            <Mail aria-hidden="true" size={16} className="text-mint" />
          </a>
        </div>
      </div>

      {/* Mobile: the search follows under the header. */}
      <div
        className={`fixed inset-x-0 z-40 bg-surface/90 px-5 py-2.5 backdrop-blur-md transition-[translate,opacity] duration-300 lg:hidden motion-reduce:transition-none ${
          stuck ? 'translate-y-0 opacity-100' : 'pointer-events-none -translate-y-3 opacity-0'
        }`}
        style={{ top: 'var(--header-offset)', transitionProperty: 'top, translate, opacity' }}
        aria-hidden={!stuck}
      >
        <div className="flex h-12 items-center gap-2.5 rounded-full border-[1.5px] border-ink bg-white px-4 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-sage">
          <Search aria-hidden="true" size={16} strokeWidth={2} className="shrink-0 text-ink" />
          <label htmlFor="faq-search-sticky" className="sr-only">
            Search the questions
          </label>
          <input
            id="faq-search-sticky"
            type="search"
            autoComplete="off"
            tabIndex={stuck ? 0 : -1}
            value={query}
            placeholder="Search the questions"
            onChange={(e) => setQuery(e.target.value)}
            className="faq-input min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-muted"
          />
          {searching && (
            <span className="shrink-0 rounded-full bg-cream px-2.5 py-1 text-xs font-semibold text-ink">
              {matchCount} {matchCount === 1 ? 'match' : 'matches'}
            </span>
          )}
        </div>
      </div>
    </section>
  );
};

/** Night-green card: copy the email, the icon morphs to a tick + "Copied" for 1.5s. */
const StillStuck = () => {
  const [copied, setCopied] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 1500);
    } catch {
      window.location.href = `mailto:${EMAIL}`;
    }
  };

  return (
    <div className="mt-6 flex flex-col gap-3.5 rounded-3xl bg-night p-7">
      <span aria-hidden="true" className="flex h-11 w-11 items-center justify-center rounded-full bg-white/[.08]">
        <Mail size={20} className="text-mint" />
      </span>
      <h2 className="pt-0.5 font-sans text-[26px] font-normal leading-[34px] tracking-[-1px] text-white">Still stuck?</h2>
      <p className="text-[15px] leading-[1.5] text-white/70">Send us your question and a real person replies within one working day.</p>
      <button
        type="button"
        onClick={copy}
        aria-label={`Copy ${EMAIL}`}
        className="sq-press flex items-center justify-between rounded-full bg-white px-4 py-3 text-left text-[15px] font-medium leading-[19px] text-ink hover:bg-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint"
      >
        {EMAIL}
        <span className="relative flex h-4 items-center justify-end">
          <span className={`flex items-center transition-[opacity,scale] duration-200 ${copied ? 'scale-50 opacity-0' : 'opacity-100'}`}>
            <Copy aria-hidden="true" size={16} />
          </span>
          <span
            className={`absolute right-0 flex items-center gap-1 whitespace-nowrap text-[13px] font-semibold text-forest transition-[opacity,scale] duration-200 ${
              copied ? 'opacity-100' : 'scale-50 opacity-0'
            }`}
          >
            <Check aria-hidden="true" size={16} strokeWidth={2.5} />
            Copied
          </span>
        </span>
      </button>
      <span role="status" className="sr-only">
        {copied ? 'Email address copied' : ''}
      </span>
    </div>
  );
};

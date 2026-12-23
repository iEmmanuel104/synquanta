import { useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { gsap, MQ, T, useGSAP, type SplitText } from '../../../motion/gsap';
import { revealLines } from '../../../motion/reveal';
import { onPageEnter } from '../../../motion/pageEnter';
import { introPlayed } from '../../../motion/boot';
import { Picture } from '../../ui/Picture';
import { faqs, faqSearchChips, faqSearchExamples } from '../../../constants/faq';

interface FaqHeroProps {
  query: string;
  setQuery: (q: string) => void;
  matchCount: number;
}

/**
 * ★ Search hero. While idle the field types example questions, deletes them
 * and types the next (60ms a character, 1.6s hold) with a blinking mint
 * caret. The demo is only a placeholder: it never filters, it is hidden from
 * screen readers, and it stops for good on focus, hover or any key. Real
 * typing filters the answers live (FaqAnswers). The forest texture drifts
 * behind at .9x. Reduced motion: no demo, no drift.
 */
export const FaqHero = ({ query, setQuery, matchCount }: FaqHeroProps) => {
  const root = useRef<HTMLElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [demo, setDemo] = useState('');
  const [demoOn, setDemoOn] = useState(false);
  const stopDemo = useRef<() => void>(() => {});

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        const el = root.current!;
        // Intro: title lines rise, the field and chips follow. On the first load
        // CSS plays it instead (motion/boot.ts).
        let split: SplitText | undefined;
        let cancel = () => {};
        if (!introPlayed()) {
          const title = el.querySelector('[data-title]');
          const rest = gsap.utils.toArray<HTMLElement>('[data-rise]', el);
          gsap.set(rest, { autoAlpha: 0, y: 16 });
          cancel = onPageEnter(() => {
            if (title) split = revealLines(title, { onScroll: false });
            gsap.to(rest, { autoAlpha: 1, y: 0, duration: T.reveal, stagger: 0.1, delay: 0.2 });
          });
        }

        // Texture drift (parallax .9).
        const bg = el.querySelector('[data-bg]');
        if (bg) {
          gsap.fromTo(bg, { y: 0 }, { y: () => el.offsetHeight * 0.1, ease: 'none', scrollTrigger: { trigger: el, start: 'top top', end: 'bottom top', scrub: true, invalidateOnRefresh: true } });
        }

        // Typing demo.
        let alive = true;
        let timer = 0;
        const wait = (ms: number, fn: () => void) => {
          timer = window.setTimeout(() => alive && fn(), ms);
        };
        const type = (i: number, n: number) => {
          const text = faqSearchExamples[i % faqSearchExamples.length];
          setDemo(text.slice(0, n));
          if (n < text.length) wait(60, () => type(i, n + 1));
          else wait(1600, () => erase(i, n));
        };
        const erase = (i: number, n: number) => {
          setDemo(faqSearchExamples[i % faqSearchExamples.length].slice(0, n));
          if (n > 0) wait(28, () => erase(i, n - 1));
          else wait(420, () => type(i + 1, 1));
        };
        const stop = () => {
          alive = false;
          window.clearTimeout(timer);
          setDemoOn(false);
          setDemo('');
        };
        stopDemo.current = stop;
        setDemoOn(true);
        wait(1100, () => type(0, 1));
        return () => {
          cancel();
          split?.revert();
          stop();
        };
      });
    },
    { scope: root },
  );

  const showDemo = demoOn && !query;
  const fill = (q: string) => {
    stopDemo.current();
    setQuery(q);
  };

  return (
    <section ref={root} className="relative overflow-hidden px-5 pb-12 pt-10 lg:px-24 lg:pb-24 lg:pt-[120px]">
      <div data-bg aria-hidden="true" className="absolute inset-x-0 -top-[6%] h-[112%]">
        <Picture src="/r2/faq-texture.jpg" alt="" noAvif phone {...{ fetchpriority: 'high' }} className="h-full w-full object-cover" />
      </div>
      <div aria-hidden="true" className="absolute inset-0 bg-surface/[.92]" />

      <div className="relative mx-auto flex max-w-[1248px] flex-col gap-5 lg:items-center lg:gap-9">
        <div className="flex flex-col gap-5 lg:max-w-[900px] lg:items-center lg:text-center">
          <p data-rise data-intro className="text-sm font-medium text-body lg:text-[15px]">
            Answers<span className="max-lg:hidden"> · {faqs.length} questions</span>
          </p>
          <h1
            data-title
            data-intro
            className="text-[44px] font-normal leading-none tracking-[-2.2px] text-ink lg:text-[88px] lg:leading-[0.98] lg:tracking-[-4.6px]"
          >
            What do you <br className="max-lg:hidden" />
            want to know?
          </h1>
          <p data-rise data-intro className="text-[17px] leading-[1.5] text-body lg:max-w-[560px] lg:text-xl">
            What people usually want to know before they get in touch. If yours isn’t here, just ask.
          </p>
        </div>

        <div data-rise data-intro className="flex w-full flex-col gap-5 lg:items-center lg:gap-9">
          <form
            role="search"
            onSubmit={(e) => e.preventDefault()}
            className="relative flex h-[60px] w-full items-center gap-2.5 rounded-full border-[1.5px] border-ink bg-white pl-5 pr-2.5 shadow-[0_18px_44px_rgba(16,40,29,0.12)] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-sage lg:h-[76px] lg:max-w-[760px] lg:gap-3.5 lg:pl-7 lg:pr-3"
            onPointerEnter={() => stopDemo.current()}
          >
            <Search aria-hidden="true" strokeWidth={2} className="h-[18px] w-[18px] shrink-0 text-ink lg:h-[22px] lg:w-[22px]" />
            <label htmlFor="faq-search" className="sr-only">
              Search the questions
            </label>
            <div className="relative min-w-0 flex-1">
              <input
                ref={input}
                id="faq-search"
                type="search"
                autoComplete="off"
                spellCheck={false}
                value={query}
                placeholder={showDemo ? '' : 'Search the questions'}
                onChange={(e) => setQuery(e.target.value)}
                onFocus={() => stopDemo.current()}
                onKeyDown={() => stopDemo.current()}
                className="faq-input w-full bg-transparent text-base leading-[21px] text-ink outline-none placeholder:text-muted lg:text-xl lg:leading-[26px]"
              />
              {showDemo && (
                <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 flex items-center gap-0.5 whitespace-nowrap text-base text-ink lg:text-xl">
                  {demo}
                  <span className="faq-caret inline-block h-5 w-0.5 bg-sage-bright lg:h-6" />
                </span>
              )}
            </div>
            {query && (
              <span key={matchCount} className="faq-pop shrink-0 rounded-full bg-cream px-3 py-2 text-[13px] font-semibold leading-[18px] text-ink lg:px-4 lg:py-2.5 lg:text-sm">
                {matchCount} {matchCount === 1 ? 'match' : 'matches'}
              </span>
            )}
          </form>

          <div className="flex flex-wrap items-center gap-2 lg:justify-center lg:gap-2.5">
            <span className="hidden text-sm text-body lg:inline">Try:</span>
            {faqSearchChips.map((c) => (
              <button
                key={c.label}
                type="button"
                onClick={() => fill(c.query)}
                className={`sq-press rounded-full border border-line bg-white px-3 py-1.5 text-[13px] font-medium leading-[17px] text-ink hover:border-mint hover:bg-surface-2 lg:bg-white/80 lg:px-3.5 lg:py-[7px] lg:text-sm lg:leading-[18px] ${
                  c.mobile ? '' : 'max-lg:hidden'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

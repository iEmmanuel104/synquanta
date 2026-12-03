import { useCallback, useRef, useState } from 'react';
import { ErpIntake, type IntakeProgress } from '../../sections/ErpIntake';
import { gsap, MQ, useGSAP } from '../../../motion/gsap';
import { revealLines } from '../../../motion/reveal';

type Mode = 'questionnaire' | 'booking';

const NEXT_STEPS = [
  ['01', 'Tell us about your business', 'About 2 minutes, mostly taps.'],
  ['02', 'We reply within one working day', 'A real person, with first thoughts.'],
  ['03', 'Session with our team', 'We map how you work and plan the first step.'],
] as const;

/**
 * Intake band: the form (left) and the night "from your answers to a plan"
 * card (right). Desktop: the night card sticks while the form scrolls, and its
 * steps light with the form (01 while filling in, 02 once sent).
 * Mobile: a slim step bar sticks under the header while the form is in view;
 * the full card follows the form.
 * The band rises over the pinned hero, so it carries the rounded top corners.
 */
export const IntakeBand = ({ mode, request }: { mode: Mode; request: number }) => {
  const root = useRef<HTMLElement>(null);
  const [progress, setProgress] = useState<IntakeProgress | null>(null);
  const onProgress = useCallback((p: IntakeProgress) => setProgress(p), []);

  const lit = progress?.status === 'sent' ? 1 : 0;
  const bar =
    progress?.status === 'sent'
      ? null
      : !progress || progress.mode === 'questionnaire'
        ? `Step ${(progress?.step ?? 0) + 1} of ${progress?.total ?? 5} · ${progress?.stepName ?? 'Your business'}`
        : 'Book a session';

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        const h = root.current?.querySelector('[data-erp-intake-title]');
        if (h) revealLines(h);
      });
    },
    { scope: root },
  );

  return (
    <section
      ref={root}
      aria-labelledby="erp-intake-title"
      className="relative z-10 rounded-t-3xl bg-surface px-5 py-12 lg:rounded-t-[32px] lg:px-24 lg:py-28"
    >
      <div className="mx-auto flex max-w-[1248px] flex-col gap-5 lg:flex-row lg:items-start lg:gap-12">
        <div id="start" className="min-w-0 flex-1 scroll-mt-24 lg:max-w-[820px]">
          <div className="mb-5 flex flex-col gap-4 lg:mb-7">
            <h2
              id="erp-intake-title"
              data-erp-intake-title
              className="font-normal text-[32px] leading-[1.06] tracking-[-1.6px] text-ink lg:text-[44px] lg:tracking-[-2.2px]"
            >
              Let’s start with your business.
            </h2>
            <p className="text-base leading-[1.5] text-body lg:text-lg">
              Choose how you’d like to begin. Either way, a real person on our team replies by email within one working day.
            </p>
          </div>

          {bar && (
            <div
              aria-hidden="true"
              className="sticky top-[calc(var(--header-offset)+8px)] z-20 mb-5 flex items-center gap-2.5 rounded-full bg-night px-4 py-3 shadow-[0_8px_24px_rgba(16,40,29,0.18)] [transition:top_320ms_cubic-bezier(.22,1,.36,1)] lg:hidden"
            >
              <span className="h-2 w-2 shrink-0 rounded-full bg-sage-bright" />
              <span className="text-[13px] font-medium text-white">{bar}</span>
            </div>
          )}

          <ErpIntake initialMode={mode} request={request} onProgress={onProgress} />
        </div>

        <aside
          aria-labelledby="erp-next-title"
          className="rounded-[20px] bg-night p-6 lg:sticky lg:top-[calc(var(--header-offset)+24px)] lg:w-[380px] lg:shrink-0 lg:rounded-[28px] lg:p-8 lg:[transition:top_320ms_cubic-bezier(.22,1,.36,1)]"
        >
          <h3 id="erp-next-title" className="mb-5 text-2xl leading-[1.12] tracking-[-1.2px] text-white lg:text-[28px]">
            From your answers to a plan.
          </h3>
          <ol className="flex flex-col gap-5">
            {NEXT_STEPS.map(([n, t, d], i) => {
              const on = i === lit;
              return (
                <li
                  key={n}
                  aria-current={on ? 'step' : undefined}
                  className={`flex gap-3.5 transition-[opacity,background-color,border-color] duration-500 ${
                    on
                      ? 'rounded-[14px] border-l-[3px] border-sage-bright bg-ink p-3 lg:p-3.5'
                      : 'border-t border-white/12 pt-4 opacity-45 lg:p-3.5'
                  }`}
                >
                  <span className="pt-px text-sm font-semibold text-mint">{n}</span>
                  <span className="flex flex-col gap-1">
                    <span className="text-base font-medium leading-[1.3] text-white">{t}</span>
                    <span className="text-sm leading-[1.5] text-white/65">{d}</span>
                  </span>
                </li>
              );
            })}
          </ol>
          <p className="mt-5 text-sm leading-[1.5] text-cream">No obligation. You only go ahead once you’re happy with the plan and the cost.</p>
        </aside>
      </div>
    </section>
  );
};

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, CircleAlert, Loader2 } from 'lucide-react';
import { filmPrices, kindLabel, usd, type FilmKind } from '../../../constants/films';
import { captureEvent } from '../../../lib/posthog';
import { trackFormStart } from '../../../lib/facebook-pixel';
import { gsap, MQ, prefersReducedMotion, useGSAP } from '../../../motion/gsap';
import { revealLines } from '../../../motion/reveal';
import { FloatField } from '../contact/FloatField';
import { EMAIL_RE, SEND_FAILED, sendEnquiry } from '../contact/useEnquiry';

const useIso = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export type FilmChoice = FilmKind | 'unsure';
const CHOICES: { value: FilmChoice; label: string }[] = [
  ...filmPrices.map((p) => ({ value: p.kind, label: `${kindLabel[p.kind]}, ${usd(p.usd)}` })),
  { value: 'unsure', label: 'Not sure yet' },
];

const NEED = 'A launch film';
type Key = 'link' | 'name' | 'email' | 'launch';
type Errors = Partial<Record<Key, string>>;
const blank = { link: '', name: '', email: '', launch: '', website: '' };

const check = (f: typeof blank): Errors => {
  const e: Errors = {};
  if (!f.link.trim()) e.link = 'Add a link to your product. If it isn’t public yet, say that here.';
  if (!f.name.trim()) e.name = 'Please add your name.';
  if (!f.email.trim()) e.email = 'Please add your email address.';
  else if (!EMAIL_RE.test(f.email.trim())) e.email = 'Enter a full email address, like ada@company.com.';
  return e;
};

/**
 * Start a film. It goes through the same endpoint as the contact form
 * (/api/contact), so it lands in the same place and the same inbox; the link,
 * the film and the date are written into the message. Nobody pays here: the
 * reply carries the payment link, once we have looked at the product.
 */
export const FilmForm = ({ choice, setChoice }: { choice: FilmChoice; setChoice: (c: FilmChoice) => void }) => {
  const root = useRef<HTMLElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const [form, setForm] = useState(blank);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [failure, setFailure] = useState('');
  const started = useRef(false);
  const height = useRef(0);

  const noteStart = () => {
    if (started.current) return;
    started.current = true;
    captureEvent('film_form_started');
    trackFormStart();
  };

  const field = (k: Key) => ({
    id: `film-${k}`,
    value: form[k],
    error: errors[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      noteStart();
      const next = { ...form, [k]: e.target.value };
      setForm(next);
      if (errors[k]) setErrors((now) => ({ ...now, [k]: check(next)[k] }));
    },
    onBlur: () => form[k].trim() && setErrors((now) => ({ ...now, [k]: check(form)[k] })),
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === 'sending') return;
    const problems = check(form);
    setErrors(problems);
    const first = (['link', 'name', 'email'] as const).find((k) => problems[k]);
    if (first) {
      document.getElementById(`film-${first}`)?.focus();
      return;
    }
    setStatus('sending');
    try {
      await sendEnquiry({
        name: form.name,
        email: form.email,
        need: NEED,
        message: [
          `Product: ${form.link.trim()}`,
          `Film: ${CHOICES.find((c) => c.value === choice)!.label}`,
          `Launch date: ${form.launch.trim() || 'not given'}`,
        ].join('\n'),
        website: form.website,
      });
      captureEvent('film_form_submitted', { film: choice, has_launch_date: Boolean(form.launch.trim()) });
      height.current = card.current?.offsetHeight ?? 0;
      setStatus('sent');
    } catch (err) {
      setFailure(err instanceof Error ? err.message : SEND_FAILED);
      setStatus('error');
    }
  };

  // The form folds down to the confirmation, which takes the focus.
  useIso(() => {
    const el = card.current;
    if (status !== 'sent' || !el) return;
    el.querySelector<HTMLElement>('[data-sent]')?.focus({ preventScroll: true });
    if (!prefersReducedMotion() && height.current) {
      gsap.fromTo(el, { height: height.current }, { height: 'auto', duration: 0.5, clearProps: 'height' });
      gsap.from(el.querySelectorAll('[data-sent-row]'), { y: 12, autoAlpha: 0, duration: 0.5, stagger: 0.07, delay: 0.15 });
    }
    // The form is taller than its confirmation: on a phone that would leave them below it.
    const top = el.getBoundingClientRect().top;
    if (top < 90) window.scrollTo({ top: window.scrollY + top - 110 });
  }, [status]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        const split = revealLines(root.current!.querySelector('h2')!);
        return () => split.revert();
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} id="start" aria-labelledby="film-form-title" className="scroll-mt-[69px] bg-cream px-5 py-20 lg:scroll-mt-[89px] lg:px-24 lg:py-28">
      <div className="mx-auto max-w-[1248px] lg:grid lg:grid-cols-[5fr_7fr] lg:gap-20">
        <div>
          <h2
            id="film-form-title"
            tabIndex={-1}
            className="outline-none text-balance text-[44px] leading-[1.02] tracking-[-2.2px] text-ink lg:text-[76px] lg:leading-[1] lg:tracking-[-4px]"
          >
            Start a film.
          </h2>
          <p className="mt-5 max-w-[400px] text-pretty text-[17px] leading-[1.5] text-ink lg:mt-7 lg:text-[19px]">
            Send us your product and we’ll take a proper look. You hear back within one working day, and you don’t pay anything
            until we both say yes.
          </p>
        </div>

        <div ref={card} className="mt-8 rounded-3xl bg-white p-5 lg:mt-0 lg:rounded-[32px] lg:p-10">
          {status === 'sent' ? (
            <div data-sent tabIndex={-1} role="status" className="flex flex-col items-start gap-4 p-2 outline-none lg:p-0">
              <span data-sent-row aria-hidden="true" className="flex h-14 w-14 items-center justify-center rounded-full bg-cream text-ink">
                <Check size={26} />
              </span>
              {/* ph-no-capture: their name and email stay out of PostHog's visit recordings. */}
              <h3 data-sent-row className="ph-no-capture text-[28px] leading-[1.1] tracking-[-1.2px] text-ink lg:text-[36px]">
                Got it, {form.name.trim().split(' ')[0]}.
              </h3>
              <p data-sent-row className="ph-no-capture max-w-[480px] break-words text-[17px] leading-[1.5] text-body">
                We’ll look at your product and reply to <span className="font-medium text-ink">{form.email.trim()}</span> within one
                working day.
              </p>
            </div>
          ) : (
            <form onSubmit={submit} noValidate aria-labelledby="film-form-title" className="flex flex-col gap-5">
              <fieldset>
                <legend className="text-[15px] font-medium text-ink">Which film?</legend>
                <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                  {CHOICES.map((c) => (
                    <label key={c.value} className="films-choice">
                      <input
                        type="radio"
                        name="film-choice"
                        value={c.value}
                        checked={choice === c.value}
                        onChange={() => {
                          noteStart();
                          setChoice(c.value);
                        }}
                      />
                      <span>{c.label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <FloatField {...field('link')} label="Link to your product" hint="*" required inputMode="url" autoComplete="url" />
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 lg:gap-4">
                <FloatField {...field('name')} label="Your name" hint="*" required autoComplete="name" />
                <FloatField {...field('email')} label="Email" hint="*" required type="email" inputMode="email" autoComplete="email" />
              </div>
              <FloatField {...field('launch')} label="Launch date" hint="(a rough one is fine)" />
              {/* Honeypot: hidden from humans */}
              <input
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={form.website}
                onChange={(e) => setForm({ ...form, website: e.target.value })}
                className="hidden"
                aria-hidden="true"
              />
              {status === 'error' && (
                <div role="alert" className="flex items-start gap-3 rounded-[14px] border border-[#FECDCA] bg-[#FEF3F2] px-4 py-[14px] text-[14px] leading-[1.5] text-[#7A271A]">
                  <CircleAlert size={18} aria-hidden="true" className="mt-[2px] shrink-0 text-[#B42318]" />
                  <span>{failure}</span>
                </div>
              )}
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-6">
                <button
                  type="submit"
                  aria-disabled={status === 'sending'}
                  className="sq-press inline-flex h-[49px] items-center justify-center gap-2 whitespace-nowrap rounded-full bg-ink px-6 text-base font-medium text-white hover:bg-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink aria-disabled:bg-[#1B4332B3]"
                >
                  {status === 'sending' ? (
                    <>
                      <Loader2 size={18} aria-hidden="true" className="animate-spin motion-reduce:animate-none" />
                      Sending
                    </>
                  ) : (
                    'Send my product'
                  )}
                </button>
                <p className="text-[14px] leading-[1.5] text-body">
                  We only use this to reply to you.{' '}
                  <Link to="/privacy" className="sq-underline font-medium text-ink">
                    Privacy Policy
                  </Link>
                </p>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
};

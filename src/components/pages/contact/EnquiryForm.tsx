import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, CircleAlert, Loader2 } from 'lucide-react';
import { gsap, prefersReducedMotion } from '../../../motion/gsap';
import { useLenis, scrollToTarget } from '../../../motion/SmoothScroll';
import { FloatField } from './FloatField';
import { EMAIL_RE, needOptions, useEnquiry, type FieldErrors } from './useEnquiry';

const useIso = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/** What the submit button shows. Driven by the request status, then a short morph. */
type Btn = 'idle' | 'sending' | 'tick' | 'sent';

/**
 * The enquiry form (Contact · Desktop prhGt right side, Contact · Mobile
 * imWYh, states board giIPw). Progress line, floating labels, inline field
 * errors separate from the send-failure banner, and the submit morph
 * Request → Sending → tick → Sent before the form folds into the success card.
 */
export const EnquiryForm = () => {
  const { status, error, form, fieldErrors, festive, set, blurCheck, submit, reset } = useEnquiry();
  const [btn, setBtn] = useState<Btn>('idle');
  const [done, setDone] = useState(false);
  const [shake, setShake] = useState<{ n: number; keys: (keyof FieldErrors)[] }>({ n: 0, keys: [] });
  const btnRef = useRef<HTMLButtonElement>(null);
  const prevW = useRef(0);
  const boxRef = useRef<HTMLDivElement>(null);
  const prevH = useRef(0);
  const lenis = useLenis();

  const answered = [form.name.trim() !== '', EMAIL_RE.test(form.email.trim()), form.need !== ''].filter(Boolean)
    .length;

  // Record the button's width before its content changes, so the layout
  // effect below can animate from it.
  const morphTo = (next: Btn) => {
    if (btnRef.current) prevW.current = btnRef.current.offsetWidth;
    setBtn(next);
  };

  // Request status → button state, then the success morph (300ms steps).
  useEffect(() => {
    if (status === 'sending') morphTo('sending');
    else if (status === 'error' || status === 'idle') morphTo('idle');
    else if (status === 'sent') {
      if (prefersReducedMotion()) {
        finish();
        return;
      }
      morphTo('tick');
      const t1 = window.setTimeout(() => morphTo('sent'), 420);
      const t2 = window.setTimeout(finish, 1200);
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
      };
    }
  }, [status]);

  const finish = () => {
    if (boxRef.current) prevH.current = boxRef.current.offsetHeight;
    setDone(true);
  };

  // Width morph of the submit button.
  useIso(() => {
    const el = btnRef.current;
    if (!el || !prevW.current || prefersReducedMotion()) return;
    const to = el.offsetWidth;
    if (Math.abs(to - prevW.current) < 1) return;
    gsap.fromTo(el, { width: prevW.current }, { width: to, duration: 0.3, ease: 'sq', clearProps: 'width' });
  }, [btn]);

  // Form folds into the success card; on phones the card scrolls into view.
  useIso(() => {
    const el = boxRef.current;
    if (!el || !done) return;
    if (!prefersReducedMotion() && prevH.current) {
      gsap.fromTo(el, { height: prevH.current }, { height: 'auto', duration: 0.5, ease: 'sq', clearProps: 'height' });
      gsap.from(el.querySelectorAll('[data-success] > *'), {
        y: 12,
        autoAlpha: 0,
        duration: 0.5,
        stagger: 0.06,
        delay: 0.15,
        ease: 'sq',
      });
    }
    if (window.matchMedia('(max-width: 1023px)').matches) {
      const offset = -(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 69) - 16;
      scrollToTarget(lenis, el, offset);
    }
    (el.querySelector('[data-success-title]') as HTMLElement | null)?.focus({ preventScroll: true });
  }, [done]);

  // Invalid fields shake 4px once and focus the first one; messages slide in.
  useIso(() => {
    if (!shake.n || !boxRef.current) return;
    const root = boxRef.current;
    const first = shake.keys[0];
    if (first) (root.querySelector(`#enq-${first}`) as HTMLElement | null)?.focus();
    if (prefersReducedMotion()) return;
    shake.keys.forEach((k) => {
      const f = root.querySelector(`[data-field="enq-${k}"]`);
      if (!f) return;
      gsap.fromTo(f, { x: 0 }, { keyframes: { x: [-4, 4, -3, 2, 0] }, duration: 0.32, ease: 'none' });
    });
  }, [shake]);

  // Any newly shown field message slides in under its field.
  const msgKey = Object.entries(fieldErrors)
    .map(([k, v]) => `${k}:${v}`)
    .join('|');
  useIso(() => {
    if (!boxRef.current || prefersReducedMotion()) return;
    const msgs = boxRef.current.querySelectorAll('[data-field-msg]:not([data-shown])');
    msgs.forEach((m) => m.setAttribute('data-shown', ''));
    if (msgs.length) gsap.from(msgs, { y: -6, autoAlpha: 0, duration: 0.22, ease: 'sq' });
  }, [msgKey]);

  const onSubmit = async (e: React.FormEvent) => {
    const problems = await submit(e);
    const keys = (['name', 'email', 'need'] as const).filter((k) => problems[k]);
    if (keys.length) setShake((s) => ({ n: s.n + 1, keys }));
  };

  const again = () => {
    reset();
    prevW.current = 0;
    setBtn('idle');
    setDone(false);
  };

  const live =
    status === 'sending'
      ? 'Sending your enquiry.'
      : status === 'sent'
        ? 'Your enquiry was sent.'
        : status === 'error'
          ? error
          : '';

  return (
    <div
      ref={boxRef}
      className={
        done
          ? 'overflow-hidden rounded-[20px] border border-line bg-white p-7 lg:rounded-[28px] lg:p-10'
          : 'rounded-[20px] border border-line bg-white p-5 lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0'
      }
    >
      <p className="sr-only" aria-live="polite" role="status">
        {live}
      </p>

      {done ? (
        <div data-success className="flex flex-col items-start gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-cream" aria-hidden="true">
            <Check size={26} className="text-ink" />
          </div>
          <h2
            data-success-title
            tabIndex={-1}
            className="text-[28px] leading-[1.06] tracking-[-0.05em] text-ink outline-none lg:text-[32px]"
          >
            That&rsquo;s with us now.
          </h2>
          {/* ph-no-capture: their name and email stay out of PostHog's visit recordings. */}
          <p className="ph-no-capture max-w-[576px] text-[16px] leading-[1.5] text-body lg:text-[17px]">
            Thanks{form.name ? `, ${form.name.split(' ')[0]}` : ''}. We&rsquo;ll read through{' '}
            {form.company || 'your project'} and reply to{' '}
            <span className="font-medium text-ink">{form.email || 'your email'}</span> shortly.
          </p>
          <button
            type="button"
            onClick={again}
            className="sq-press rounded-full border border-ink px-[23px] py-[13px] text-[16px] font-medium leading-[21px] text-ink hover:bg-ink hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            Send another
          </button>
        </div>
      ) : (
        <form onSubmit={onSubmit} noValidate aria-labelledby="enq-heading" className="flex flex-col gap-5 lg:gap-8">
          {/* Progress: sticks under the header on phones while the form is in view. */}
          <div className="sticky top-[var(--header-offset)] z-10 -mx-5 -mt-5 rounded-t-[20px] bg-white px-5 pb-0 pt-5 transition-[top] duration-300 lg:static lg:m-0 lg:rounded-none lg:bg-transparent lg:p-0">
            <div className="flex items-baseline justify-between gap-4">
              <h2 id="enq-heading" className="text-[14px] font-semibold leading-[18px] text-ink lg:text-[15px] lg:leading-[19px]">
                Your enquiry
              </h2>
              <p className="text-[13px] leading-[17px] text-body lg:text-[14px] lg:leading-[18px]">
                {answered} of 3 required<span className="hidden lg:inline"> answered</span>
              </p>
            </div>
            <div className="mt-2 h-[3px] overflow-hidden rounded-[2px] bg-[#1B43321A] lg:mt-[10px]" aria-hidden="true">
              <div
                className="h-full origin-left bg-sage-bright transition-transform duration-[400ms] ease-[var(--ease-sq)] motion-reduce:transition-none"
                style={{ transform: `scaleX(${answered / 3})` }}
              />
            </div>
          </div>

          <div className="flex flex-col gap-5">
            {/* They came from the festive offer popup (constants/offer.ts). */}
            {festive && (
              <div className="flex items-center gap-[14px] rounded-[14px] bg-cream px-4 py-[14px] text-[14px] leading-[1.5] text-[#2F4A3D] lg:-mt-3">
                <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true" className="shrink-0">
                  <radialGradient id="enq-glow">
                    <stop stopColor="#E6C772" stopOpacity=".6" />
                    <stop offset="1" stopColor="#E6C772" stopOpacity="0" />
                  </radialGradient>
                  <circle cx="20" cy="20" r="20" fill="#10281D" />
                  <circle cx="20" cy="20" r="18" fill="url(#enq-glow)" />
                  <path d="M20 0v11" stroke="#5E7F70" strokeWidth="1.2" />
                  <path d="M20 10.5v4" stroke="#5E7F70" strokeWidth="4" />
                  <ellipse cx="20" cy="20" rx="5.5" ry="6" fill="#FFE3A1" />
                </svg>
                <p>
                  <span className="block text-[15px] font-semibold text-ink">Festive offer added</span>
                  12 months free maintenance on new builds.{' '}
                  <a
                    href="/terms#festive-offer"
                    target="_blank"
                    rel="noopener"
                    className="whitespace-nowrap text-ink underline underline-offset-3"
                  >
                    T&amp;Cs apply<span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </p>
              </div>
            )}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 lg:gap-4">
              <FloatField
                id="enq-name"
                label="Your name"
                hint="*"
                required
                value={form.name}
                onChange={set('name')}
                onBlur={() => blurCheck('name')}
                error={fieldErrors.name}
                autoComplete="name"
              />
              <FloatField
                id="enq-email"
                label="Email"
                hint="*"
                required
                type="email"
                inputMode="email"
                value={form.email}
                onChange={set('email')}
                onBlur={() => blurCheck('email')}
                error={fieldErrors.email}
                autoComplete="email"
              />
            </div>
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 lg:gap-4">
              <FloatField
                id="enq-company"
                label="Business name"
                compact
                hint="(optional)"
                value={form.company}
                onChange={set('company')}
                autoComplete="organization"
              />
              <FloatField
                id="enq-phone"
                label="Phone"
                compact
                hint="(optional)"
                type="tel"
                value={form.phone}
                onChange={set('phone')}
                autoComplete="tel"
              />
            </div>
            <FloatField
              id="enq-need"
              kind="select"
              label="What do you need help with?"
              hint="*"
              required
              options={needOptions}
              value={form.need}
              onChange={set('need')}
              onBlur={() => blurCheck('need')}
              error={fieldErrors.need}
            />
            <FloatField
              id="enq-message"
              kind="textarea"
              label="Anything we should know?"
              hint="(optional)"
              value={form.message}
              onChange={set('message')}
            />

            {/* Honeypot: hidden from humans */}
            <input
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={form.website}
              onChange={set('website')}
              className="hidden"
              aria-hidden="true"
            />

            {status === 'error' && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-[14px] border border-[#FECDCA] bg-[#FEF3F2] px-4 py-[14px] text-[14px] leading-[1.5] text-[#7A271A]"
              >
                <CircleAlert size={18} aria-hidden="true" className="mt-[2px] shrink-0 text-[#B42318]" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex justify-center lg:block">
                <button
                  ref={btnRef}
                  type="submit"
                  disabled={btn !== 'idle'}
                  aria-disabled={btn !== 'idle'}
                  className={[
                    'sq-press relative inline-flex h-[49px] items-center justify-center overflow-hidden whitespace-nowrap rounded-full text-[16px] font-medium leading-[21px] text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink',
                    btn === 'tick' ? 'w-[49px] bg-sage-bright px-0' : '',
                    btn === 'sent' ? 'gap-2 bg-sage-bright px-6' : '',
                    btn === 'sending' ? 'w-full gap-2 bg-[#1B4332B3] px-6 lg:w-auto' : '',
                    btn === 'idle' ? 'w-full bg-ink px-6 hover:bg-[#245A43] lg:w-auto' : '',
                  ].join(' ')}
                >
                  {btn === 'idle' && 'Request a quote'}
                  {btn === 'sending' && (
                    <>
                      <Loader2 size={18} aria-hidden="true" className="animate-spin motion-reduce:animate-none" />
                      Sending&hellip;
                    </>
                  )}
                  {btn === 'tick' && (
                    <>
                      <Check size={22} aria-hidden="true" />
                      <span className="sr-only">Sent</span>
                    </>
                  )}
                  {btn === 'sent' && (
                    <>
                      <Check size={18} aria-hidden="true" />
                      Sent
                    </>
                  )}
                </button>
              </div>
              <p className="text-[13px] leading-[17px] text-body lg:max-w-[283px]">
                No spam. We only reach out about your enquiry.
                <br />
                <Link to="/privacy" className="sq-underline mt-[2px] inline-block font-medium text-ink">
                  Privacy Policy
                </Link>
              </p>
            </div>
          </div>
        </form>
      )}
    </div>
  );
};

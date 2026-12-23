import { useEffect, useRef, useState } from 'react';
import { CalendarDays, Check, CheckCircle2, ListChecks, Loader2, AlertCircle } from 'lucide-react';
import { captureEvent } from '../../lib/posthog';
import { trackLead, trackFormStart } from '../../lib/facebook-pixel';
import { attributionLine, getAttribution } from '../../lib/attribution';
import { CountrySelect } from '../ui/CountrySelect';
import { gsap, MQ, T, prefersReducedMotion, useGSAP } from '../../motion/gsap';

/**
 * The ERP enquiry flow on /erp: the landing page every ERP ad points at.
 *
 * Two ways in, one destination:
 *  - "Tell us about your business": a short guided questionnaire (5 steps,
 *    about 2 minutes, mostly taps). We learn what kind of business it is, how it
 *    runs today and what hurts, so the first reply can be specific.
 *  - "Book a session": the shortest form that still tells us who they are,
 *    plus when suits them. We confirm a time by email.
 *
 * Both submit through the existing /api/contact pipeline (persisted to the
 * platform DB, team notified, reply-to = the prospect), with need = "A custom
 * ERP system" and the answers written out as a readable brief, so no backend
 * change is required. The ad that brought them is appended from attribution.ts.
 *
 * Redesign (2026-12): restyled to the approved design. The questions, step
 * logic, validation, payload, endpoint and analytics are unchanged. Additions
 * are visual only: the mode highlight slides between the two cards, steps slide
 * sideways, chips pop when picked, and `onProgress` reports the current step so
 * the page can show it in its sticky step bar and "next steps" card.
 */

type Mode = 'questionnaire' | 'booking';
type Status = 'idle' | 'sending' | 'sent' | 'error';

export interface IntakeProgress {
  mode: Mode;
  step: number;
  total: number;
  stepName: string;
  status: Status;
}

const BUSINESS_TYPES = [
  'Distribution / wholesale',
  'Retail / shops',
  'Manufacturing',
  'Services / agency',
  'Property / real estate',
  'Logistics / transport',
  'Healthcare',
  'Education',
  'Hospitality / food',
  'Other',
];
const TEAM_SIZES = ['1–10', '11–50', '51–200', '200+'];
const TOOLS = [
  'Spreadsheets',
  'WhatsApp / chat groups',
  'Email',
  'Paper and notebooks',
  'Accounting software',
  'An off-the-shelf system',
  'Software built for us',
];
const PAINS = [
  'I can’t see the full picture',
  'Stock and inventory mistakes',
  'Slow invoicing or getting paid',
  'Missed follow-ups with clients',
  'Reports take too long',
  'Too much depends on one person',
  'Typing the same thing in twice',
  'Hard to track staff and tasks',
];
const AREAS = ['Sales and clients', 'Stock and purchases', 'Money: invoices and expenses', 'Staff and tasks', 'Projects and delivery', 'Reports'];
const TIMELINES = ['As soon as possible', 'In 1–3 months', 'In 3–6 months', 'Just exploring'];
const NOT_SURE = 'Not sure yet';
const SLOTS = ['Weekday mornings', 'Weekday afternoons', 'Weekday evenings', 'Any time'];

const STEPS = ['Your business', 'How you work today', 'What needs fixing', 'Timing', 'Your details'];

const tz = (() => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  } catch {
    return '';
  }
})();

const empty = {
  businessType: '',
  businessTypeOther: '',
  teamSize: '',
  country: '',
  tools: [] as string[],
  pains: [] as string[],
  areas: [] as string[],
  timeline: '',
  budget: '',
  notes: '',
  name: '',
  email: '',
  company: '',
  phone: '',
  slots: [] as string[],
  followUp: 'email' as 'email' | 'session',
  website: '', // honeypot
};
type Form = typeof empty;

const fieldCls =
  'w-full rounded-[14px] border border-line bg-white px-4 py-[15px] text-[15px] leading-[1.3] text-ink placeholder:text-[#8A9A90] outline-none transition-[border-color,box-shadow] duration-200 focus:border-sage-bright focus:ring-4 focus:ring-mint/30';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Chip pop on select (scale .94 → 1). Skipped under reduced motion. */
const pop = (el: HTMLElement) => {
  if (prefersReducedMotion()) return;
  gsap.fromTo(el, { scale: 0.94 }, { scale: 1, duration: T.ui, ease: 'back.out(2.5)', clearProps: 'transform' });
};

/** A tappable choice. Single- or multi-select depending on the caller. */
const Chip = ({ on, children, onClick }: { on: boolean; children: React.ReactNode; onClick: () => void }) => (
  <button
    type="button"
    aria-pressed={on}
    onClick={(e) => {
      pop(e.currentTarget);
      onClick();
    }}
    className={`inline-flex items-center gap-1.5 rounded-full border px-[13px] py-2 text-left text-[13px] leading-[1.3] lg:px-4 lg:py-[9px] lg:text-sm text-ink transition-[background-color,border-color] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage ${
      on ? 'border-sage-bright bg-cream font-semibold' : 'border-line bg-white font-medium hover:border-mint'
    }`}
  >
    {on && <Check aria-hidden="true" className="erp-check h-3.5 w-3.5 shrink-0" strokeWidth={2.4} />}
    {children}
  </button>
);

const Q = ({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) => (
  <fieldset className="mb-5 lg:mb-6">
    <legend className={`text-lg font-medium leading-[1.3] text-ink lg:text-xl ${hint ? 'mb-1' : 'mb-5 lg:mb-6'}`}>{label}</legend>
    {hint && <p className="mb-4 text-[13px] leading-[1.5] text-body">{hint}</p>}
    <div className="flex flex-wrap gap-2">{children}</div>
  </fieldset>
);

const Field = ({ label, optional, children }: { label: string; optional?: boolean; children: React.ReactNode }) => (
  <label className="mb-4 flex flex-col gap-2">
    <span className="text-sm font-medium text-ink">
      {label} {optional && <span className="font-normal text-body">(optional)</span>}
    </span>
    {children}
  </label>
);

export const ErpIntake = ({
  initialMode = 'questionnaire',
  request = 0,
  onProgress,
}: {
  initialMode?: Mode;
  /** Bumped by the page each time a CTA picks a path. */
  request?: number;
  /** Called whenever the mode, step or send status changes (display only). */
  onProgress?: (p: IntakeProgress) => void;
}) => {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [step, setStep] = useState(0);
  const [f, setF] = useState<Form>(empty);
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState('');
  const [sentMode, setSentMode] = useState<Mode>('questionnaire');
  const started = useRef(false);
  const top = useRef<HTMLDivElement>(null);

  const touch = () => {
    if (started.current) return;
    started.current = true;
    captureEvent('erp_intake_started', { path: mode });
    trackFormStart({ content_category: 'erp', path: mode });
  };
  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    if (k !== 'website') touch();
    setF((s) => ({ ...s, [k]: v }));
  };
  const one = (k: 'businessType' | 'teamSize' | 'timeline' | 'budget', v: string) => set(k, f[k] === v ? '' : v);
  const many = (k: 'tools' | 'pains' | 'areas' | 'slots', v: string) =>
    set(k, f[k].includes(v) ? f[k].filter((x) => x !== v) : [...f[k], v]);
  const inp = (k: 'businessTypeOther' | 'country' | 'notes' | 'name' | 'email' | 'company' | 'phone' | 'website') =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set(k, e.target.value);

  const scrollTop = () => top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const switchMode = (m: Mode) => {
    setMode(m);
    setStep(0);
    setStatus('idle');
    setError('');
    captureEvent('erp_intake_path_selected', { path: m });
  };

  // The page's hero buttons pick a path; follow them without losing answers.
  // `request` changes on every pick, so a repeat pick still applies after the
  // visitor switched tabs by hand (initialMode alone wouldn't change then).
  // After a successful send the form shows its "sent" card; a fresh pick from
  // the page brings the form back instead of scrolling to that card again.
  const modeNow = useRef(mode);
  modeNow.current = mode;
  const statusNow = useRef(status);
  statusNow.current = status;
  const prevInitial = useRef(initialMode);
  useEffect(() => {
    const changed = prevInitial.current !== initialMode;
    prevInitial.current = initialMode;
    if (!changed && modeNow.current === initialMode && statusNow.current !== 'sent') return;
    setMode((m) => (m === initialMode ? m : initialMode));
    setStep(0);
    setError('');
    setStatus((s) => (s === 'sending' ? s : 'idle'));
  }, [initialMode, request]);

  // Report progress to the page (sticky step bar, "next steps" card). Display only.
  useEffect(() => {
    onProgress?.({ mode, step, total: STEPS.length, stepName: STEPS[step], status });
  }, [mode, step, status, onProgress]);

  // ---------------------------------------------------------------- motion (visual only)
  const stepBox = useRef<HTMLDivElement>(null);
  const highlight = useRef<HTMLSpanElement>(null);
  const modeCards = useRef<Record<Mode, HTMLButtonElement | null>>({ questionnaire: null, booking: null });
  const prevStep = useRef(step);
  const prevMode = useRef(mode);

  // Steps slide sideways (x ±24 + fade) when Next/Back or the mode changes.
  useGSAP(
    () => {
      const dir = step >= prevStep.current ? 1 : -1;
      const changed = step !== prevStep.current || mode !== prevMode.current;
      prevStep.current = step;
      if (!changed || !stepBox.current) return;
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        gsap.fromTo(stepBox.current, { x: 24 * dir, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 0.42, ease: 'sq', clearProps: 'all' });
      });
    },
    { dependencies: [step, mode], revertOnUpdate: true },
  );

  // The mode highlight slides from the old card to the new one (280ms).
  useGSAP(
    () => {
      const from = modeCards.current[prevMode.current];
      const to = modeCards.current[mode];
      prevMode.current = mode;
      if (!from || !to || from === to || !from.isConnected || !highlight.current) return;
      const a = from.getBoundingClientRect();
      const b = to.getBoundingClientRect();
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        gsap.from(highlight.current, { x: a.left - b.left, y: a.top - b.top, duration: T.ui, ease: 'sq', clearProps: 'transform' });
      });
    },
    { dependencies: [mode], revertOnUpdate: true },
  );

  const businessLabel = f.businessType === 'Other' && f.businessTypeOther.trim() ? f.businessTypeOther.trim() : f.businessType;

  // What each step needs before "Next" is allowed. Kept light: one answer is enough.
  const stepError = (s: number): string => {
    if (mode === 'questionnaire') {
      if (s === 0 && !f.businessType) return 'Pick the closest type of business.';
      if (s === 1 && !f.tools.length) return 'Pick at least one.';
      if (s === 2 && !f.pains.length) return 'Pick at least one thing that isn’t working.';
      if (s === 3 && !f.timeline) return 'Pick a timing.';
    }
    if (s === STEPS.length - 1 || mode === 'booking') {
      if (mode === 'booking' && !f.businessType) return 'Pick the closest type of business.';
      if (!f.name.trim()) return 'Please add your name.';
      if (!EMAIL_RE.test(f.email.trim())) return 'Please add a valid email address.';
      if (mode === 'booking' && !f.slots.length) return 'Pick when suits you.';
    }
    return '';
  };

  const next = () => {
    const err = stepError(step);
    if (err) return setError(err);
    setError('');
    captureEvent('erp_intake_step_completed', { path: mode, step: STEPS[step] });
    setStep((s) => s + 1);
    scrollTop();
  };
  const back = () => {
    setError('');
    setStep((s) => Math.max(0, s - 1));
    scrollTop();
  };

  /** The answers as a brief the team can read in the notification email. */
  const brief = (): string => {
    const L = (k: string, v: string | string[]) =>
      (Array.isArray(v) ? v.length : v) ? `${k}: ${Array.isArray(v) ? v.join(', ') : v}` : null;
    const head =
      mode === 'booking'
        ? 'ERP enquiry · wants to BOOK A SESSION'
        : `ERP enquiry · questionnaire · follow-up: ${f.followUp === 'session' ? 'BOOK A SESSION' : 'email first'}`;
    return [
      head,
      '',
      L('Business type', businessLabel),
      L('Team size', f.teamSize),
      L('Country', f.country),
      L('Uses today', f.tools),
      L('Not working', f.pains),
      L('Handle first', f.areas),
      L('Timing', f.timeline),
      L('Budget', f.budget),
      L('Good times', f.slots),
      tz ? `Time zone: ${tz}` : null,
      f.notes.trim() ? `\nIn their words:\n${f.notes.trim()}` : null,
      '',
      `Source: ${attributionLine()}`,
    ]
      .filter((l) => l !== null)
      .join('\n');
  };

  const submit = async () => {
    const err = stepError(mode === 'booking' ? 0 : STEPS.length - 1);
    if (err) return setError(err);
    if (status === 'sending') return;
    setStatus('sending');
    setError('');
    const attr = getAttribution();
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: f.name.trim(),
          email: f.email.trim(),
          company: f.company.trim(),
          phone: f.phone.trim(),
          need: 'A custom ERP system',
          message: brief().slice(0, 4900),
          pageUrl: window.location.href.slice(0, 500),
          website: f.website,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not send that.');
      const props = {
        path: mode,
        follow_up: mode === 'booking' ? 'session' : f.followUp,
        business_type: businessLabel || undefined,
        team_size: f.teamSize || undefined,
        timeline: f.timeline || undefined,
        budget: f.budget || undefined,
        utm_content: attr.utm_content,
      };
      captureEvent('erp_intake_submitted', props);
      captureEvent('contact_form_submitted', { need: 'A custom ERP system', has_company: Boolean(f.company) });
      // Category + path only: no name, email or answers go to Meta.
      trackLead({ content_category: 'erp', path: mode });
      setSentMode(mode);
      setStatus('sent');
      scrollTop();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not send that.');
      setStatus('error');
    }
  };

  const contactFields = (
    <>
      <div className="grid grid-cols-1 gap-x-3.5 sm:grid-cols-2">
        <Field label="Your name">
          <input className={fieldCls} value={f.name} onChange={inp('name')} autoComplete="name" placeholder="Your name" />
        </Field>
        <Field label="Email">
          <input className={fieldCls} type="email" value={f.email} onChange={inp('email')} autoComplete="email" placeholder="you@business.com" />
        </Field>
        <Field label="Business name" optional>
          <input className={fieldCls} value={f.company} onChange={inp('company')} autoComplete="organization" placeholder="Your business" />
        </Field>
        <Field label="Phone or WhatsApp" optional>
          <input className={fieldCls} type="tel" value={f.phone} onChange={inp('phone')} autoComplete="tel" placeholder="+44 7700 900123" />
        </Field>
      </div>
      <input type="text" tabIndex={-1} autoComplete="off" value={f.website} onChange={inp('website')} className="hidden" aria-hidden="true" />
    </>
  );

  const businessQ = (
    <>
      <Q label="What kind of business is it?">
        {BUSINESS_TYPES.map((o) => (
          <Chip key={o} on={f.businessType === o} onClick={() => one('businessType', o)}>
            {o}
          </Chip>
        ))}
      </Q>
      {f.businessType === 'Other' && (
        <Field label="Tell us in a few words">
          <input className={fieldCls} value={f.businessTypeOther} onChange={inp('businessTypeOther')} placeholder="e.g. a chain of pharmacies" />
        </Field>
      )}
      <Q label="How many people work there?">
        {TEAM_SIZES.map((o) => (
          <Chip key={o} on={f.teamSize === o} onClick={() => one('teamSize', o)}>
            {o}
          </Chip>
        ))}
      </Q>
    </>
  );

  // ---------------------------------------------------------------- sent
  if (status === 'sent') {
    const wantsSession = sentMode === 'booking' || f.followUp === 'session';
    return (
      <div ref={top} className="scroll-mt-32 rounded-[20px] border border-line bg-white p-6 text-center lg:scroll-mt-24 lg:rounded-[28px] lg:p-12">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-cream">
          <CheckCircle2 className="h-8 w-8 text-forest" aria-hidden="true" />
        </div>
        {/* ph-no-capture: their name and email stay out of PostHog's visit recordings. */}
        <h3 className="ph-no-capture mb-3 text-2xl font-medium tracking-[-0.5px] text-ink lg:text-[28px]">
          Thanks{f.name ? `, ${f.name.trim().split(' ')[0]}` : ''}. That’s with our team now.
        </h3>
        <p className="ph-no-capture mx-auto max-w-lg text-base leading-relaxed text-body">
          {wantsSession
            ? 'We’ll email you within one working day to confirm a time for your session. '
            : 'We’ll read your answers and email you within one working day with our first thoughts and next steps. '}
          Look out for a message to <span className="font-medium text-forest">{f.email}</span>.
        </p>
        <ol className="mx-auto mt-8 grid max-w-2xl gap-3 text-left sm:grid-cols-3">
          {[
            ['1', 'We read it', 'A real person on our team reviews your business.'],
            ['2', 'We reply by email', wantsSession ? 'We confirm a time that suits you.' : 'With questions, first ideas and options.'],
            ['3', 'We talk it through', 'A session with our team, at no cost.'],
          ].map(([n, t, d]) => (
            <li key={n} className="rounded-[14px] bg-surface-2 p-4">
              <div className="mb-1 text-sm font-semibold text-sage">Step {n}</div>
              <div className="font-medium text-ink">{t}</div>
              <div className="text-sm text-body">{d}</div>
            </li>
          ))}
        </ol>
        {!wantsSession && (
          <button
            type="button"
            onClick={() => {
              setF((s) => ({ ...s, slots: [] }));
              switchMode('booking');
            }}
            className="sq-press mt-8 inline-flex items-center gap-2 rounded-full border border-ink px-5 py-3 font-medium text-ink hover:bg-ink hover:text-white"
          >
            <CalendarDays className="h-5 w-5" aria-hidden="true" /> Want to talk sooner? Book a session
          </button>
        )}
      </div>
    );
  }

  const last = mode === 'booking' || step === STEPS.length - 1;

  return (
    <div ref={top} className="erp-intake scroll-mt-32 lg:scroll-mt-24">
      {/* Path picker */}
      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:mb-7" role="tablist" aria-label="How would you like to start?">
        {(
          [
            ['questionnaire', ListChecks, 'Tell us about your business', 'About 2 minutes, mostly taps. We reply with first ideas.'],
            ['booking', CalendarDays, 'Book a session', 'Talk it through with our team. We confirm a time by email.'],
          ] as const
        ).map(([m, Icon, t, d]) => (
          <button
            key={m}
            ref={(el) => {
              modeCards.current[m] = el;
            }}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => mode !== m && switchMode(m)}
            className={`relative flex items-start gap-3.5 rounded-[20px] border border-line p-4 text-left lg:p-5 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage ${
              mode === m ? 'bg-white' : 'bg-white/60 hover:bg-white'
            }`}
          >
            {mode === m && (
              <span ref={highlight} aria-hidden="true" className="pointer-events-none absolute -inset-px z-10 rounded-[20px] border-2 border-ink" />
            )}
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors duration-200 ${
                mode === m ? 'bg-ink text-white' : 'bg-surface-2 text-ink'
              }`}
            >
              <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            <span className="flex flex-col gap-1">
              <span className="block text-base font-semibold leading-[1.3] text-ink lg:text-[17px]">{t}</span>
              <span className="block text-sm leading-[1.5] text-body">{d}</span>
            </span>
          </button>
        ))}
      </div>

      <div className="relative rounded-[20px] border border-line bg-white p-5 lg:rounded-[28px] lg:p-8">
        {mode === 'questionnaire' && (
          <div className="mb-6">
            <div className="mb-2.5 flex justify-between text-[13px]">
              <span className="font-medium text-body">
                Step {step + 1} of {STEPS.length}
              </span>
              <span className="font-semibold text-ink">{STEPS[step]}</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
              <div
                className="h-full rounded-full bg-sage-bright transition-[width] duration-500 [transition-timing-function:cubic-bezier(.22,1,.36,1)]"
                style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
              />
            </div>
          </div>
        )}

        <div ref={stepBox}>
          {mode === 'questionnaire' && step === 0 && (
            <>
              {businessQ}
              <div className="erp-country">
                <CountrySelect label="Country" optional value={f.country} onChange={(v, auto) => (auto ? setF((s) => ({ ...s, country: v })) : set('country', v))} />
              </div>
            </>
          )}

          {mode === 'questionnaire' && step === 1 && (
            <Q label="What does your business run on today?" hint="Pick all that apply.">
              {TOOLS.map((o) => (
                <Chip key={o} on={f.tools.includes(o)} onClick={() => many('tools', o)}>
                  {o}
                </Chip>
              ))}
            </Q>
          )}

          {mode === 'questionnaire' && step === 2 && (
            <>
              <Q label="What isn’t working well?" hint="Pick all that apply.">
                {PAINS.map((o) => (
                  <Chip key={o} on={f.pains.includes(o)} onClick={() => many('pains', o)}>
                    {o}
                  </Chip>
                ))}
              </Q>
              <Q label="What should one system handle first?" hint="Optional. Pick any.">
                {AREAS.map((o) => (
                  <Chip key={o} on={f.areas.includes(o)} onClick={() => many('areas', o)}>
                    {o}
                  </Chip>
                ))}
              </Q>
            </>
          )}

          {mode === 'questionnaire' && step === 3 && (
            <>
              <Q label="When would you like this in place?" hint="We can start as soon as we’ve agreed the plan together, so sooner is very doable.">
                {TIMELINES.map((o, i) => (
                  <Chip key={o} on={f.timeline === o} onClick={() => one('timeline', o)}>
                    {i === 0 ? (
                      <span className="flex items-center gap-2">
                        {o}
                        <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-forest">Most popular</span>
                      </span>
                    ) : (
                      o
                    )}
                  </Chip>
                ))}
              </Q>
              <fieldset className="mb-6">
                <legend className="mb-1 text-lg font-medium leading-[1.3] text-ink lg:text-xl">Do you have a budget in mind?</legend>
                <p className="mb-4 text-[13px] leading-[1.5] text-body">
                  Optional, in US dollars. A rough figure is fine. It helps us suggest the right size of first step.
                </p>
                <div className="flex flex-col items-start gap-2.5 sm:flex-row sm:items-center">
                  <div className="relative w-full sm:flex-1">
                    <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[15px] font-medium text-body">$</span>
                    <input
                      className={`${fieldCls} pl-8`}
                      inputMode="numeric"
                      aria-label="Budget in US dollars"
                      placeholder="e.g. 10,000"
                      value={f.budget === NOT_SURE ? '' : f.budget.replace(/^\$/, '')}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/\D/g, '').slice(0, 9);
                        set('budget', digits ? `$${Number(digits).toLocaleString('en-US')}` : '');
                      }}
                    />
                  </div>
                  <Chip on={f.budget === NOT_SURE} onClick={() => one('budget', NOT_SURE)}>
                    {NOT_SURE}
                  </Chip>
                </div>
              </fieldset>
              <Field label="Anything else we should know?" optional>
                <textarea
                  className={`${fieldCls} min-h-[96px] resize-y`}
                  rows={3}
                  value={f.notes}
                  onChange={inp('notes')}
                  placeholder="In your own words: how the business works, what slows you down, what you’d love to see in one place."
                />
              </Field>
            </>
          )}

          {mode === 'questionnaire' && step === 4 && (
            <>
              <p className="mb-5 text-[15px] text-body">Last step. Where should we send our reply?</p>
              {contactFields}
              <Q label="What would you like next?">
                <Chip on={f.followUp === 'email'} onClick={() => set('followUp', 'email')}>
                  Email me your first thoughts
                </Chip>
                <Chip on={f.followUp === 'session'} onClick={() => set('followUp', 'session')}>
                  Book a session with the team
                </Chip>
              </Q>
            </>
          )}

          {mode === 'booking' && (
            <>
              <p className="mb-6 text-[15px] leading-[1.5] text-body">
                A few details so the session is useful from the first minute. We’ll confirm a time by email
                {tz ? ` (your time zone: ${tz.replace(/_/g, ' ')})` : ''}.
              </p>
              {businessQ}
              {contactFields}
              <Q label="When suits you?">
                {SLOTS.map((o) => (
                  <Chip key={o} on={f.slots.includes(o)} onClick={() => many('slots', o)}>
                    {o}
                  </Chip>
                ))}
              </Q>
              <Field label="What would you like to talk about?" optional>
                <textarea
                  className={`${fieldCls} min-h-[84px] resize-y`}
                  rows={3}
                  value={f.notes}
                  onChange={inp('notes')}
                  placeholder="A line or two about your business and what you want to fix."
                />
              </Field>
            </>
          )}
        </div>

        {error && (
          <div role="alert" className="mb-4 flex items-start gap-2 rounded-[14px] border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> <span>{error}</span>
          </div>
        )}

        <div className="mt-2 flex items-center gap-3 border-t border-line pt-2">
          {mode === 'questionnaire' && (
            <button
              type="button"
              onClick={back}
              disabled={step === 0}
              className="sq-underline -ml-1 px-1 py-2 text-[15px] font-medium text-[#8A9A90] enabled:text-ink disabled:cursor-default"
            >
              Back
            </button>
          )}
          <button
            type="button"
            onClick={last ? submit : next}
            disabled={status === 'sending'}
            className="sq-press ml-auto inline-flex items-center justify-center gap-2 rounded-full bg-ink px-6 py-3.5 text-base font-medium leading-[1.3] text-white hover:bg-forest disabled:opacity-70"
          >
            {status === 'sending' ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> Sending…
              </>
            ) : last ? (
              mode === 'booking' ? 'Request my session' : 'Send to the team'
            ) : (
              'Next'
            )}
          </button>
        </div>
        <p className="mt-6 text-[13px] leading-[1.5] text-body">
          A real person reads every answer. We only use your details to reply to you. See our{' '}
          <a href="/privacy" className="underline underline-offset-2 hover:text-ink">
            privacy policy
          </a>
          .
        </p>
      </div>
    </div>
  );
};

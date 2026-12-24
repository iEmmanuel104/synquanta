import { useEffect, useRef, useState } from 'react';
import { captureEvent } from '../../../lib/posthog';
import { trackLead, trackContact, trackFormStart } from '../../../lib/facebook-pixel';
import { attributionLine } from '../../../lib/attribution';
import { offerClaimed } from '../../../constants/offer';

/**
 * The contact form's data and side effects, moved here unchanged from
 * components/sections/Contact.tsx so the redesigned UI can own the markup.
 *
 * Same contract as before: POST /api/contact (functions/api/contact.ts) with
 * { name, email, company, phone, need, message, pageUrl, website }, the hidden
 * `website` honeypot, the message fallback plus attribution line, PostHog
 * `contact_form_started` / `contact_form_submitted` / `contact_email_clicked`
 * and Meta `FormStart` / `Lead` / `Contact`.
 *
 * Added for the redesign: client-side checks that mirror the API's own rules
 * (name, email shape) plus the "need" choice, which now starts empty, so the
 * visitor gets an inline message before a round trip. The API still validates.
 */

export type Status = 'idle' | 'sending' | 'sent' | 'error';
export type FieldKey = 'name' | 'email' | 'company' | 'phone' | 'need' | 'message' | 'website';
export type FieldErrors = Partial<Record<'name' | 'email' | 'need', string>>;

export const needOptions = [
  'A web app or platform',
  'A mobile app (iOS / Android)',
  'Custom software',
  'A custom ERP system',
  'AI integration or an AI system',
  'Blockchain',
  'A launch film',
  'Bring my idea to life',
  'Something else',
];

// ?need=<key> preselects the dropdown, so a link can say what the visitor came for.
const NEED_KEYS: Record<string, string> = {
  erp: 'A custom ERP system',
  web: 'A web app or platform',
  mobile: 'A mobile app (iOS / Android)',
  ai: 'AI integration or an AI system',
};
const needFromUrl = () => NEED_KEYS[new URLSearchParams(window.location.search).get('need') ?? ''];

/** Same pattern the API uses (functions/api/contact.ts). */
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const SEND_FAILED = 'Could not send your message. Please try again, or email info@synquanta.com.';

const blank = () => ({
  name: '',
  email: '',
  company: '',
  phone: '',
  need: '',
  message: '',
  website: '', // honeypot
});

export const validate = (form: ReturnType<typeof blank>): FieldErrors => {
  const e: FieldErrors = {};
  if (!form.name.trim()) e.name = 'Please add your name.';
  const email = form.email.trim();
  if (!email) e.email = 'Please add your email address.';
  else if (!EMAIL_RE.test(email)) e.email = 'Enter a full email address, like ada@company.com.';
  if (!form.need) e.need = 'Choose the closest option.';
  return e;
};

/**
 * Someone chose to email us instead of using the form. Meta's `Contact`
 * standard event. Weaker than `Lead` (a click is not a sent email), so do
 * not optimise campaigns against it once Lead carries enough volume.
 */
export const noteEmailClick = () => {
  captureEvent('contact_email_clicked', { location: 'contact_section' });
  trackContact({ content_category: 'email' });
};

interface Enquiry {
  name: string;
  email: string;
  company?: string;
  phone?: string;
  need: string;
  message: string;
  /** The honeypot field. */
  website: string;
}

/**
 * Send an enquiry (this form and the launch films one). Adds where the visitor
 * came from, and records Meta's `Lead` once it has gone through. Throws with a
 * message for the visitor when it has not.
 */
export const sendEnquiry = async ({ message, company = '', phone = '', ...rest }: Enquiry) => {
  const res = await fetch('/api/contact', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...rest,
      company,
      phone,
      message: `${message}\n\nSource: ${attributionLine()}`,
      pageUrl: window.location.href.slice(0, 500),
    }),
  }).catch(() => {
    // No connection: the browser's own wording ("Failed to fetch") helps nobody.
    throw new Error(SEND_FAILED);
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || SEND_FAILED);
  // The conversion, as Meta's `Lead` standard event, so Ads Manager can
  // attribute an enquiry to the ad that produced it and optimise delivery
  // toward people who enquire. Fired only AFTER the request succeeds: a
  // Lead recorded on a failed submission trains the algorithm on nothing.
  // Deliberately no email, name or message: Meta receives the category only.
  trackLead({ content_category: rest.need });
};

export const useEnquiry = () => {
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState('');
  const [form, setForm] = useState(blank);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [festive, setFestive] = useState(false); // came from the festive offer popup

  // Applied after mount, not in the initial state, so the prerendered HTML and
  // the first client render agree (no hydration mismatch on the select).
  useEffect(() => {
    const n = needFromUrl();
    if (n) setForm((f) => ({ ...f, need: n }));
    setFestive(offerClaimed());
  }, []);

  // Fired once, the first time this visitor touches the form. A ref rather than
  // state because flipping it must not re-render the form mid-keystroke.
  const startedRef = useRef(false);
  const noteStart = () => {
    if (startedRef.current) return;
    startedRef.current = true;
    captureEvent('contact_form_started');
    trackFormStart();
  };

  const set =
    (k: FieldKey) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      // Not the honeypot: it is hidden, so only a bot ever fills it, and a bot
      // must not look like a human starting an enquiry.
      if (k !== 'website') noteStart();
      const value = e.target.value;
      setForm((f) => ({ ...f, [k]: value }));
      // A field that was flagged clears its message once it becomes valid.
      if (k === 'name' || k === 'email' || k === 'need') {
        setFieldErrors((fe) => {
          if (!fe[k]) return fe;
          const next = { ...fe };
          const again = validate({ ...form, [k]: value })[k];
          if (again) next[k] = again;
          else delete next[k];
          return next;
        });
      }
    };

  /** Check one field when the visitor leaves it (only once it has content). */
  const blurCheck = (k: 'name' | 'email' | 'need') => {
    if (!form[k].trim()) return;
    const msg = validate(form)[k];
    setFieldErrors((fe) => {
      const next = { ...fe };
      if (msg) next[k] = msg;
      else delete next[k];
      return next;
    });
  };

  /** Returns the field errors that blocked the send (empty when it went out). */
  const submit = async (e: React.FormEvent): Promise<FieldErrors> => {
    e.preventDefault();
    if (status === 'sending') return {};
    const problems = validate(form);
    setFieldErrors(problems);
    if (Object.keys(problems).length) return problems;
    setStatus('sending');
    setError('');
    try {
      // The message field is optional in the UI, but the API requires a
      // non-empty message. Fall back to the selected "need" so a details-light
      // enquiry (name + email + need) still submits.
      const offer = festive ? '\n\nFestive offer: 12 months free maintenance on a new build' : '';
      await sendEnquiry({ ...form, message: `${form.message.trim() || `Interested in: ${form.need}`}${offer}` });
      // Conversion event so submissions are visible in PostHog (not just
      // pageviews). No PII beyond the need category + whether a company was given.
      captureEvent('contact_form_submitted', {
        need: form.need,
        has_company: Boolean(form.company),
        has_phone: Boolean(form.phone),
        festive_offer: festive,
      });
      setStatus('sent');
    } catch (err) {
      setError(err instanceof Error ? err.message : SEND_FAILED);
      setStatus('error');
    }
    return {};
  };

  const reset = () => {
    setForm(blank());
    setFieldErrors({});
    setStatus('idle');
  };

  return { status, error, form, fieldErrors, festive, set, blurCheck, submit, reset };
};

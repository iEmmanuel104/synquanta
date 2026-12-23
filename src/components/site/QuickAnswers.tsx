import { useCallback, useEffect, useRef, useState } from 'react';
import type { FestiveOffer } from './FestiveOffer';
import { Link, useLocation } from 'react-router-dom';
import { CHAT_LIVE_EVENT, askInChat, isChatLive, openSmartsupp, preloadSmartsupp } from '../../lib/smartsupp';
import { captureEvent } from '../../lib/posthog';
import { offerDue, offerJustSeen } from '../../constants/offer';
import '../../styles/quick-answers.css';

/**
 * Quick answers: the site's chat entry point (its own Chat button + preset
 * questions). Smartsupp's launcher stays hidden until a visitor opens a chat.
 *
 * Tapping a question opens the Smartsupp chat and sends that question as the
 * visitor's first message (lib/smartsupp.ts askInChat), so the team answers it
 * live and Smartsupp's auto message asks for their name and email. Each one
 * is a Smartsupp conversation (25 a month on the free plan).
 *
 * It also decides when the festive offer popup shows (constants/offer.ts), so
 * the offer and the chat's own welcome never appear together.
 *
 * Design: design/home/design.pen, "Quick answers · States / Desktop 1440 /
 * Mobile 390" (design-notes.md, Change 1).
 */

/** label = the chip; message = what is sent to the team. */
const QUESTIONS = [
  { label: 'How much does it cost?', message: 'How much does it cost?' },
  { label: 'How long does it take?', message: 'How long does a project take?' },
  { label: 'Do you build mobile apps?', message: 'Do you build mobile apps?' },
  { label: 'I only have an idea', message: 'I only have an idea. Can you help me build it?' },
];

const DISMISSED_KEY = 'sq-qa-dismissed';
const WELCOMED_KEY = 'sq-qa-welcomed'; // localStorage: the first-visit welcome has played
const ARRIVED_KEY = 'sq-qa-arrived'; // sessionStorage: the button's entrance has played
const WELCOME_AFTER_MS = 6000;
const GREETING = 'Hi there, welcome to SynQuanta';

const store = (s: 'local' | 'session') => {
  try {
    return s === 'local' ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
};
// The teaser waits for interest: 12s on the site or a third of the page read.
const SHOW_AFTER_MS = 12000;
const SHOW_AFTER_SCROLL = 0.3;

/** The teaser line, matched to what the visitor is looking at. */
const TEASERS: Record<string, string> = {
  '/': 'Got a question? Ask us',
  '/services': 'Wondering what it would cost?',
  '/portfolio': 'Want something like this built?',
  '/about': 'Questions about working with us?',
  '/faq': "Can't find your answer? Ask us",
  '/erp': 'Questions about an ERP build?',
};
const teaserFor = (path: string) => TEASERS[path] ?? TEASERS['/'];

const Avatar = ({ size }: { size: number }) => (
  <img
    className="qa-avatar"
    src="/brand-kit/orbit-atom-avatar.svg?v=2"
    width={size}
    height={size}
    alt=""
    aria-hidden="true"
  />
);

const Icon = ({ d, size = 16 }: { d: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const SEND = 'M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z';
const ARROW_UP_RIGHT = 'M7 17L17 7M7 7h10v10';
const CLOSE = 'M18 6L6 18M6 6l12 12';
const CHAT = 'M7.9 20A9 9 0 1 0 4 16.1L2 22Z';

export function QuickAnswers() {
  const { pathname } = useLocation();
  const [ready, setReady] = useState(false); // teaser allowed to show
  const [dismissed, setDismissed] = useState(false); // teaser hidden for this visit
  const [live, setLive] = useState(false); // a Smartsupp chat is open: step aside
  const [open, setOpen] = useState(false);
  const [arrive, setArrive] = useState(false); // play the button's entrance this load
  const [pulse, setPulse] = useState(false); // one ring pulse on the button
  const [Offer, setOffer] = useState<typeof FestiveOffer | null>(null); // the festive popup, once fetched
  const panelRef = useRef<HTMLDivElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);

  // First page of a session: the button springs in and pings once. First visit
  // ever: on wide screens the panel opens itself after 6s as a welcome; on
  // phones (where it would cover the page) the teaser and a second ping do it.
  // While the festive offer is due it takes that moment instead, and the
  // welcome waits for a later visit.
  useEffect(() => {
    const session = store('session');
    if (!session?.getItem(ARRIVED_KEY)) {
      session?.setItem(ARRIVED_KEY, '1');
      setArrive(true);
      setPulse(true);
    }
    const local = store('local');
    if (local?.getItem(WELCOMED_KEY) || isChatLive()) return;
    const t = window.setTimeout(() => {
      const path = window.location.pathname;
      if (path === '/contact' || offerDue(path) || offerJustSeen()) return;
      local?.setItem(WELCOMED_KEY, '1');
      if (window.matchMedia('(min-width: 640px)').matches) {
        setOpen(true);
        setDismissed(true);
        preloadSmartsupp();
        captureEvent('quick_answers_welcome');
      } else {
        setReady(true);
        setPulse(false);
        window.requestAnimationFrame(() => setPulse(true));
      }
    }, WELCOME_AFTER_MS);
    return () => window.clearTimeout(t);
  }, []);

  // Festive offer: once per visitor, 6s after they arrive on a page that shows
  // it. A separate file, fetched only now, so it costs the page load nothing.
  useEffect(() => {
    if (!offerDue(pathname) || isChatLive()) return;
    const t = window.setTimeout(() => {
      import('./FestiveOffer').then((m) => setOffer(() => m.FestiveOffer), () => { /* offline: no popup */ });
    }, WELCOME_AFTER_MS);
    return () => {
      window.clearTimeout(t);
      setOffer(null);
    };
  }, [pathname]);

  useEffect(() => {
    setLive(isChatLive());
    const onLive = () => setLive(true);
    window.addEventListener(CHAT_LIVE_EVENT, onLive);
    return () => window.removeEventListener(CHAT_LIVE_EVENT, onLive);
  }, []);

  // Show after 12s or once a third of the page is read; not if dismissed this visit.
  useEffect(() => {
    try {
      if (sessionStorage.getItem(DISMISSED_KEY)) {
        setDismissed(true);
        return;
      }
    } catch { /* storage blocked: just show it */ }
    const show = () => setReady(true);
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (max > 0 && window.scrollY / max >= SHOW_AFTER_SCROLL) show();
    };
    const t = window.setTimeout(show, SHOW_AFTER_MS);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const dismiss = useCallback(() => {
    setDismissed(true);
    try { sessionStorage.setItem(DISMISSED_KEY, '1'); } catch { /* ignore */ }
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    window.setTimeout(() => launcherRef.current?.focus(), 0);
  }, []);

  const toggle = () => {
    if (open) return close();
    setOpen(true);
    setDismissed(true); // the teaser has done its job
    preloadSmartsupp(); // so the chat opens without a wait
    captureEvent('quick_answers_open');
  };

  const ask = (q: (typeof QUESTIONS)[number]) => {
    captureEvent('quick_answers_question', { question: q.label });
    setOpen(false);
    askInChat(q.message);
  };

  const chat = () => {
    captureEvent('quick_answers_chat');
    setOpen(false);
    openSmartsupp();
  };

  // Escape or a click outside closes. Focus moves into the panel only when the
  // visitor opened it, not when the welcome opened itself.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!panelRef.current?.contains(t) && !launcherRef.current?.contains(t)) close();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onDown);
    if (panelRef.current?.contains(document.activeElement) || document.activeElement === launcherRef.current) {
      panelRef.current?.querySelector<HTMLElement>('.qa-chip')?.focus();
    }
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onDown);
    };
  }, [open, close]);

  if (live) return null;
  const showTeaser = ready && !dismissed && !open && pathname !== '/contact';

  return (
    <>
    {Offer && <Offer onShow={() => setDismissed(true)} onDone={() => setOffer(null)} />}
    <div className="qa-root">
      {open && <button className="qa-scrim" aria-label="Close" onClick={close} tabIndex={-1} />}

      {open && (
        <div className="qa-panel" role="dialog" aria-label="Chat with SynQuanta" ref={panelRef}>
          <div className="qa-head">
            <Avatar size={40} />
            <div className="qa-head-text">
              <p className="qa-title">Ask us anything</p>
              <p className="qa-sub">The SynQuanta team</p>
            </div>
            <button className="qa-close" onClick={close} aria-label="Close">
              <Icon d={CLOSE} size={20} />
            </button>
          </div>

          <div className="qa-view">
            <div className="qa-body">
              <p className="qa-greet" aria-label={`${GREETING} 👋`}>
                {GREETING.split(' ').map((w, i) => (
                  <span key={i} className="qa-word" aria-hidden="true"><span style={{ ['--i' as string]: i }}>{w}</span></span>
                ))}
                <span className="qa-word" aria-hidden="true"><span className="qa-wave" style={{ ['--i' as string]: 5 }}>👋</span></span>
              </p>
              <p className="qa-intro">Tap a question to send it to our team, or write your own.</p>
              {QUESTIONS.map((q, i) => (
                <button key={q.label} className="qa-chip" style={{ ['--i' as string]: i }} onClick={() => ask(q)}>
                  <span>{q.label}</span>
                  <Icon d={SEND} />
                </button>
              ))}
            </div>
            <div className="qa-foot">
              <button className="qa-message" onClick={chat}>
                <Icon d={CHAT} size={18} />
                Chat with our team
              </button>
              <p className="qa-note">
                We'll get back to you shortly ·{' '}
                <Link className="qa-faqs" to="/faq" onClick={close}>Read the FAQs</Link>
              </p>
            </div>
          </div>
        </div>
      )}

      {showTeaser && (
        <div className="qa-teaser-wrap">
          <button className="qa-teaser" onClick={toggle} aria-haspopup="dialog">
            <Avatar size={32} />
            <span>{teaserFor(pathname)}</span>
            <Icon d={ARROW_UP_RIGHT} />
          </button>
          <button className="qa-dismiss" onClick={dismiss} aria-label="Hide this message">
            <Icon d={CLOSE} size={12} />
          </button>
        </div>
      )}

      {pulse && <span className="qa-ring" aria-hidden="true" onAnimationEnd={() => setPulse(false)} />}
      <button className={`qa-launcher${arrive ? ' qa-arrive' : ''}${open ? ' is-open' : ''}`} ref={launcherRef} onClick={toggle}
        aria-haspopup="dialog" aria-expanded={open} aria-label={open ? 'Close chat' : 'Open chat'}>
        <span>Chat</span>
        <span className="qa-launcher-icon">
          <span className="qa-ic qa-ic-chat"><Icon d={CHAT} size={18} /></span>
          <span className="qa-ic qa-ic-x"><Icon d={CLOSE} size={18} /></span>
        </span>
      </button>
    </div>
    </>
  );
}

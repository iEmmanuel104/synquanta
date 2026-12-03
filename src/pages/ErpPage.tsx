import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Seo } from '../components/Seo';
import { breadcrumb } from '../lib/structuredData';
import { Closing } from '../components/site/Closing';
import { useLenis, scrollToTarget } from '../motion/SmoothScroll';
import { ErpHero } from '../components/pages/erp/ErpHero';
import { IntakeBand } from '../components/pages/erp/IntakeBand';
import { Converge } from '../components/pages/erp/Converge';
import { Pains } from '../components/pages/erp/Pains';
import { HowWeWork } from '../components/pages/erp/HowWeWork';
import '../styles/pages/erp.css';

/**
 * /erp: the landing page for the ERP ad campaign (marketing/erp/GUIDE.md).
 * One job: get a business owner to tell us about their business, or book a
 * session, without leaving the page. Plain words; "ERP" comes second.
 *
 * Order is deliberate: ad visitors land ready to act, so the form comes right
 * after the hero; the explanation (converge, pains, how we work) follows for
 * those who want to read first, and the closing leads back to the form.
 *
 * ?path=book opens the booking form first (used by the booking-led ad copy).
 * The closing's links reuse that parameter (/erp?path=book, /erp?path=questionnaire):
 * on this page they switch the form and scroll to it, with no page transition.
 */
type Mode = 'questionnaire' | 'booking';

const modeFrom = (search: string): Mode => (new URLSearchParams(search).get('path') === 'book' ? 'booking' : 'questionnaire');

export const ErpPage = () => {
  const [mode, setMode] = useState<Mode>('questionnaire');
  // Counts CTA picks so the form follows a repeat pick of the same path.
  const [request, setRequest] = useState(0);
  const lenis = useLenis();
  const location = useLocation();
  const firstKey = useRef(location.key);

  // Lenis honours #start's scroll-margin (96px, clears the header); the native
  // fallback (reduced motion) does not, so it gets the header offset itself.
  const scrollToForm = () => {
    const header = window.innerWidth >= 1024 ? 89 : 69;
    scrollToTarget(lenis, '#start', lenis ? 0 : -(header + 16));
  };

  const go = (m: Mode) => {
    setMode(m);
    setRequest((n) => n + 1);
    scrollToForm();
  };

  // On load: ?path=book opens the booking form (unchanged from before).
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('path') === 'book') setMode('booking');
  }, []);

  // The closing links navigate to /erp?path=… while already here: follow them.
  useEffect(() => {
    if (location.key === firstKey.current) return;
    go(modeFrom(location.search));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.key]);

  return (
    <>
      <Seo
        path="/erp"
        title="One System for Your Whole Business (Custom ERP) | SynQuanta"
        description="Sales, stock, money, staff and reports in one system, built around how your business actually works. Tell us about your business or book a session with our team."
        jsonLd={breadcrumb([
          { name: 'Home', path: '/' },
          { name: 'Custom ERP systems', path: '/erp' },
        ])}
      />
      <ErpHero onStart={go} />
      <IntakeBand mode={mode} request={request} />
      <Converge />
      <Pains />
      <HowWeWork />
      <Closing
        className="relative z-10"
        title="Ready to see your business in one place?"
        text="Start with a few taps, or book a session. We reply within one working day."
        primary={{ label: 'Tell us about your business', to: '/erp?path=questionnaire' }}
        secondary={{ label: 'Book a session', to: '/erp?path=book' }}
      />
    </>
  );
};

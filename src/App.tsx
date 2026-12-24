import { useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { Header } from './components/site/Header';
import { Footer } from './components/site/Footer';
import { QuickAnswers } from './components/site/QuickAnswers';
import { SmoothScroll } from './motion/SmoothScroll';
import { PageTransition } from './motion/PageTransition';
import { capturePageview } from './lib/posthog';
import { trackPageView, trackViewContent } from './lib/facebook-pixel';
import { captureAttribution } from './lib/attribution';
// Pages are imported statically (no React.lazy / Suspense) so there is NO
// loading state on any browser — the page renders the instant the app mounts,
// and in-app navigation is immediate. Safari was the slowest to resolve the old
// dynamic-import chunks, which made its Suspense fallback linger; removing the
// boundary entirely fixes that everywhere. The pages are small and the heavy
// libraries are still split into cached vendor chunks via vite.config.ts.
import { HomePage } from './pages/HomePage';
import { ServicesPage } from './pages/ServicesPage';
import { PortfolioPage } from './pages/PortfolioPage';
import { AboutPage } from './pages/AboutPage';
import { FaqPage } from './pages/FaqPage';
import { ContactPage } from './pages/ContactPage';
import { ErpPage } from './pages/ErpPage';
import { LaunchFilmsPage } from './pages/LaunchFilmsPage';
// HIDDEN 2026-08-07 — kept, not deleted. See the commented /hvac route below.
// import { HvacPage } from './pages/HvacPage';
import { TermsPage } from './pages/TermsPage';
import { PrivacyPage } from './pages/PrivacyPage';
// Product legal set — hidden with the AI Receptionist, kept not deleted.
// import { HvacTermsPage } from './pages/HvacTermsPage';
// import { HvacPrivacyPage } from './pages/HvacPrivacyPage';
// import { HvacRefundPolicyPage } from './pages/HvacRefundPolicyPage';
import { NotFoundPage } from './pages/NotFoundPage';

/**
 * On every route change scroll to the top — unless the URL carries a #hash, in
 * which case scroll to that element (clearing the fixed header offset).
 */
function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const el = document.getElementById(hash.slice(1));
      if (el) {
        const y = el.getBoundingClientRect().top + window.scrollY - 80;
        window.scrollTo({ top: y, behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo({ top: 0, left: 0 });
  }, [pathname, hash]);
  return null;
}

/**
 * Routes that signal buying intent, and therefore fire Meta's `ViewContent` on
 * top of the pageview. Kept here rather than scattered through the page
 * components so the whole tracking surface is visible in one place.
 *
 * /contact is absent on purpose — arriving there is not the conversion,
 * submitting the form is, and that fires `Lead` from Contact.tsx.
 */
const INTENT_ROUTES: Record<string, string> = {
  '/services': 'Services',
  '/portfolio': 'Portfolio',
  '/erp': 'ERP',
  '/launch-films': 'Launch films',
};

/**
 * Capture a pageview on every client-side route change, for both analytics
 * destinations. Neither one's automatic pageview is used: PostHog has
 * capture_pageview disabled, and the Meta Pixel's snippet PageView call was
 * deliberately dropped (see lib/facebook-pixel.ts). This SPA never does a full
 * page load between routes, so their built-in tracking would count the landing
 * route once and every route after it never.
 *
 * Both calls are queue-safe — each SDK is lazy-loaded on idle, and a pageview
 * fired before that resolves is buffered rather than dropped.
 */
function Pageviews() {
  const { pathname } = useLocation();
  useEffect(() => {
    captureAttribution();
    capturePageview();
    trackPageView();
    const contentName = INTENT_ROUTES[pathname];
    if (contentName) trackViewContent({ content_name: contentName });
  }, [pathname]);
  return null;
}

/** Home's hero sits under the transparent header; every other page clears it. */
function MainContent({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  return (
    <main id="main-content" className={pathname === '/' ? '' : 'pt-[69px] lg:pt-[89px]'}>
      {children}
    </main>
  );
}

function App() {
  // Children's layout effects (GSAP start states) have run by now: show anything
  // index.html was holding back for them.
  useEffect(() => {
    document.documentElement.classList.add('sq-intro-done');
  }, []);
  return (
      <SmoothScroll>
      <div className="min-h-screen">
        <ScrollManager />
        <Pageviews />
        <PageTransition />
        <Header />
        <div className="sq-page">
        <MainContent>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/portfolio" element={<PortfolioPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/faq" element={<FaqPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/erp" element={<ErpPage />} />
            <Route path="/launch-films" element={<LaunchFilmsPage />} />
            {/* HIDDEN 2026-08-07 — the AI Receptionist is not shown anywhere
                on the site until the product is finished end to end. Commented
                out rather than deleted: HvacPage.tsx, constants/hvac.ts and
                sections/Flagship.tsx all stay in the tree, ready to restore.
                Un-hiding means: this route, the navLinks entry in
                constants/navigation.ts, the <Flagship/> band in HomePage.tsx,
                the ROUTES entry in entry-prerender.tsx, public/sitemap.xml,
                scripts/indexnow.mjs, and its files' `@source not` lines in
                styles/index.css (without that they have no Tailwind styles). */}
            {/* <Route path="/hvac" element={<HvacPage />} /> */}
            {/* The hvac pages still animate with framer-motion's `m` components,
                which need a <LazyMotion features={domAnimation}> ancestor. The
                redesign removed the app-wide one, so wrap these routes in it
                (or port them to GSAP) when relaunching. */}
            {/* The site's own legal pages. Scoped to this website only. */}
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            {/* The AI Receptionist's separate legal set. Hidden with the
                product; these describe a paid subscription, call recording and
                Paddle billing, none of which the website itself does. Restore
                alongside the /hvac route above.
            <Route path="/hvac/terms" element={<HvacTermsPage />} />
            <Route path="/hvac/privacy" element={<HvacPrivacyPage />} />
            <Route path="/hvac/refund-policy" element={<HvacRefundPolicyPage />} />
            */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </MainContent>
        </div>
        <Footer />
        <QuickAnswers />
      </div>
      </SmoothScroll>
  );
}

export default App;

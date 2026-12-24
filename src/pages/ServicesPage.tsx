import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { Seo } from '../components/Seo';
import { services } from '../constants';
import { breadcrumb, serviceListSchema } from '../lib/structuredData';
import { prefersReducedMotion, ScrollTrigger } from '../motion/gsap';
import { scrollToTarget, useLenis } from '../motion/SmoothScroll';
import { Closing } from '../components/site/Closing';
import { ServicesIntro } from '../components/pages/services/ServicesIntro';
import { ServicesMarquee } from '../components/pages/services/ServicesMarquee';
import { Catalogue } from '../components/pages/services/Catalogue';
import { ValuesRows } from '../components/pages/services/ValuesRows';
import '../styles/pages/services.css';

/**
 * Footer links land on /services#<service-id>. Once the page has laid out
 * (and ScrollTrigger has measured its pins), scroll the row under the header
 * with smooth scrolling when Lenis is running, natively otherwise.
 */
const useServiceHash = () => {
  const { hash } = useLocation();
  const lenis = useLenis();
  const done = useRef<string | null>(null);

  useEffect(() => {
    const id = hash.slice(1);
    if (!id || done.current === id || !services.some((s) => s.id === id)) return;
    // Wait for Lenis unless it will never start (reduced motion).
    if (!lenis && !prefersReducedMotion()) return;
    const timer = window.setTimeout(() => {
      const el = document.getElementById(id);
      if (!el) return;
      ScrollTrigger.refresh();
      // The row's scroll-margin-top already clears the header (and the mobile
      // counter bar); scroll to an absolute y so it is applied exactly once.
      const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
      scrollToTarget(lenis, el.getBoundingClientRect().top + window.scrollY - margin);
      done.current = id;
    }, 250);
    return () => window.clearTimeout(timer);
  }, [hash, lenis]);

  useEffect(() => {
    if (!hash) done.current = null;
  }, [hash]);
};

export const ServicesPage = () => {
  useServiceHash();
  return (
    <>
      <Seo
        path="/services"
        title="Services | SynQuanta Technologies"
        description="Web and mobile products, custom ERP systems, AI integrations and AI agents, blockchain, custom software, system architecture and launch films. SynQuanta researches before it builds, and takes products from first sketch through to launch."
        jsonLd={[
          breadcrumb([
            { name: 'Home', path: '/' },
            { name: 'Services', path: '/services' },
          ]),
          serviceListSchema(services),
        ]}
      />
      <ServicesIntro />
      <ServicesMarquee />
      <Catalogue />
      <ValuesRows />
      <Closing />
    </>
  );
};

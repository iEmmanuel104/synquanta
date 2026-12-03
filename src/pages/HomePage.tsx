import { useRef } from 'react';
import { Seo } from '../components/Seo';
import { Closing } from '../components/site/Closing';
import { HomeHero } from '../components/pages/home/HomeHero';
import { HomeThread } from '../components/pages/home/HomeThread';
import { HomeExplainer } from '../components/pages/home/HomeExplainer';
import { HomeServices } from '../components/pages/home/HomeServices';
import { HomeProcess } from '../components/pages/home/HomeProcess';
import { HomeOwnership } from '../components/pages/home/HomeOwnership';
import { HomeGlobal } from '../components/pages/home/HomeGlobal';
import { HomeFaq } from '../components/pages/home/HomeFaq';
import '../styles/pages/home.css';

/*
 * Home's closing panel differs from the shared default: white band, the orb
 * the globe lands on, a 72px title (40 on mobile) and one button. The panel is
 * the section's last child, so its spacing and title size are set from here.
 */
const CLOSING_CLASS = [
  'relative bg-white!',
  '[&>div:last-child]:pt-[124px] [&>div:last-child]:pb-14',
  'lg:[&>div:last-child]:pt-[262px] lg:[&>div:last-child]:pb-[174px]',
  '[&_h2]:text-[40px] [&_h2]:leading-[1.05] [&_h2]:tracking-[-1.8px]',
  'lg:[&_h2]:text-[72px] lg:[&_h2]:leading-[1.3] lg:[&_h2]:tracking-[-3.6px]',
].join(' ');

export const HomePage = () => {
  const curtain = useRef<HTMLDivElement>(null);
  const orb = useRef<HTMLDivElement>(null);

  return (
    <>
      <Seo
        path="/"
        title="SynQuanta Technologies | Web & mobile product studio"
        description="SynQuanta is a product studio that researches before it builds. Web and mobile products for founders and teams, taken from the first sketch through to launch."
      />
      <HomeHero />
      <HomeThread>
        <HomeExplainer />
        <HomeServices />
      </HomeThread>
      <HomeProcess curtain={curtain} />
      {/* HIDDEN 2026-08-07 — the AI Receptionist is not shown anywhere on the
          site until the product is finished end to end. The component and its
          page are intentionally kept, not deleted. Restore alongside the nav
          link in constants/navigation.ts and the /hvac route in App.tsx. */}
      {/* <Flagship /> */}
      <HomeOwnership ref={curtain} />
      <HomeGlobal orb={orb} />
      <Closing
        title="Ready to build something great?"
        text="Tell us what you’re building and we’ll come back with a clear plan and a tailored quote."
        primary={{ label: 'Request a quote', to: '/contact' }}
        secondary={null}
        className={CLOSING_CLASS}
      >
        {/* The orb the globe shrinks into (sits over the panel's top). */}
        <div
          ref={orb}
          aria-hidden="true"
          className="pointer-events-none absolute left-[calc(50%-24px)] top-[104px] z-10 h-12 w-12 lg:left-[calc(50%-32px)] lg:top-[270px] lg:h-16 lg:w-16"
        >
          <span
            className="home-orb block h-full w-full rounded-full"
            style={{ background: 'radial-gradient(closest-side, #FFFFFF 0%, #95D5B2 45%, rgba(82,183,136,0) 100%)' }}
          />
        </div>
      </Closing>
      <HomeFaq />
    </>
  );
};

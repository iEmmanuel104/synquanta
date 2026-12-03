import { Seo } from '../components/Seo';
import { breadcrumb, aboutPageSchema } from '../lib/structuredData';
import { Closing } from '../components/site/Closing';
import { AboutStatement } from '../components/pages/about/AboutStatement';
import { AboutWho } from '../components/pages/about/AboutWho';
import { AboutShapes } from '../components/pages/about/AboutShapes';
import { AboutValues } from '../components/pages/about/AboutValues';
import '../styles/pages/about.css';

/**
 * Dedicated entity page. Clear, factual prose about who SynQuanta Technologies
 * is, the strongest on-page signal for Search's Knowledge Graph and AI
 * overviews. The brand name is written in full ("SynQuanta Technologies") so
 * crawlers anchor the entity unambiguously.
 */
export const AboutPage = () => {
  return (
    <>
      <Seo
        path="/about"
        title="About SynQuanta Technologies | Software product studio"
        description="SynQuanta Technologies is a software product studio that researches before it builds. We design and build web and mobile products for founders and teams, from first sketch to launch."
        jsonLd={[
          breadcrumb([
            { name: 'Home', path: '/' },
            { name: 'About', path: '/about' },
          ]),
          aboutPageSchema(),
        ]}
      />
      <AboutStatement />
      <AboutWho />
      <AboutShapes />
      <AboutValues />
      <Closing />
    </>
  );
};

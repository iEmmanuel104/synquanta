import { Seo } from '../components/Seo';
import { Closing } from '../components/site/Closing';
import { PortfolioIntro } from '../components/pages/portfolio/PortfolioIntro';
import { WorkGrid } from '../components/pages/portfolio/WorkGrid';
import { portfolioProjects } from '../constants';
import { breadcrumb, creativeWorkListSchema } from '../lib/structuredData';
import '../styles/pages/portfolio.css';

export const PortfolioPage = () => {
  return (
    <>
      <Seo
        path="/portfolio"
        title="Portfolio | SynQuanta Technologies"
        description="Selected work from SynQuanta. Platforms we've designed and shipped for founders, businesses and non-profits: AI products, marketplaces, fintech, education, community, e-commerce and websites."
        jsonLd={[
          breadcrumb([
            { name: 'Home', path: '/' },
            { name: 'Portfolio', path: '/portfolio' },
          ]),
          creativeWorkListSchema(portfolioProjects),
        ]}
      />
      <PortfolioIntro />
      <WorkGrid />
      <Closing secondary={null} />
    </>
  );
};

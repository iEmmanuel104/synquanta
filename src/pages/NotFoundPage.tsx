import { Seo } from '../components/Seo';
import { LostOrbit } from '../components/pages/notfound/LostOrbit';

/**
 * Real 404 page (noindex), routed as the catch-all. Replaces the old catch-all
 * redirect to "/", which was a soft-404 that wasted crawl budget and confused
 * Search Console.
 */
export const NotFoundPage = () => {
  return (
    <>
      <Seo
        path="/404"
        title="Page not found | SynQuanta Technologies"
        description="The page you're looking for doesn't exist."
        noindex
      />
      <LostOrbit />
    </>
  );
};

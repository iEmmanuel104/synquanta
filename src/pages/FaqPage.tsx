import { useState } from 'react';
import { Seo } from '../components/Seo';
import { Closing } from '../components/site/Closing';
import { FaqHero } from '../components/pages/faq/FaqHero';
import { FaqAnswers } from '../components/pages/faq/FaqAnswers';
import { matchesQuery } from '../components/pages/faq/search';
import { faqs } from '../constants/faq';
import { breadcrumb, faqPageSchema } from '../lib/structuredData';
import '../styles/pages/faq.css';

export const FaqPage = () => {
  // Live search shared by the hero field and the answers list.
  const [query, setQuery] = useState('');
  const matchCount = faqs.filter((f) => matchesQuery(f, query)).length;

  return (
    <>
      <Seo
        path="/faq"
        title="FAQ | SynQuanta Technologies"
        description="Answers to what founders and teams ask us most: how we research, what we build, what it costs and how long it takes."
        jsonLd={[
          breadcrumb([
            { name: 'Home', path: '/' },
            { name: 'FAQ', path: '/faq' },
          ]),
          faqPageSchema(faqs),
        ]}
      />
      <FaqHero query={query} setQuery={setQuery} matchCount={matchCount} />
      <FaqAnswers query={query} setQuery={setQuery} />
      <Closing />
    </>
  );
};

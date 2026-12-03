import { FaqItem } from '../types';

/**
 * The nine questions, in display order. Answers are the PRD's sharpened copy;
 * they feed the FAQ page, Home's FAQ and the FAQPage structured data.
 */
export const faqs: FaqItem[] = [
  {
    q: 'What does SynQuanta do?',
    a: 'We’re a product studio. We design and build web and mobile products for founders and teams, from the first sketch through to launch, and keep working on them once they’re live.',
  },
  {
    q: 'Do you build mobile apps?',
    a: 'Yes: native and cross-platform, iOS and Android. Most of our mobile work ships alongside a web app and a backend, because that is usually what the product needs.',
  },
  {
    q: 'Can you help a startup that only has an idea?',
    a: 'Yes. A napkin sketch is a fine place to start. We shape the concept, design it and build a first version you can put in front of real users.',
  },
  {
    q: 'How do you work?',
    a: 'We research before we build: studying your users and market, designing around what turns up, and only then writing code.',
  },
  {
    q: 'What kinds of products have you built?',
    a: 'AI products, service and shopping marketplaces, fintech platforms, education and talent tools, community networks and non-profit websites, on web and mobile. Explore a selection on our Portfolio page.',
  },
  {
    q: 'How much does it cost?',
    a: 'Every project is scoped and quoted individually. Tell us the outcome you need and we will send a price with the plan attached, before work starts.',
  },
  {
    q: 'How long does it take?',
    a: 'Smaller builds ship in a few weeks. Larger platforms take longer. We give you a timeline after a short scoping call.',
  },
  {
    q: 'Where are you based and who do you work with?',
    a: 'We work remotely with startups and businesses in several countries. Time zones matter more than borders, and we plan around them.',
  },
  {
    q: 'How do we get started?',
    a: 'Tell us about your project on the contact page. You will get a written plan and a quote back, and we read every message ourselves.',
  },
];

/**
 * Topic index on /faq. `questions` are indexes into `faqs`. The FAQ page
 * lists the questions grouped in this order so the index scroll-spies
 * straight down; `faqs` itself keeps its order (Home reads it).
 */
export const faqTopics: { id: string; label: string; questions: number[] }[] = [
  { id: 'getting-started', label: 'Getting started', questions: [0, 2, 8] },
  { id: 'cost-and-time', label: 'Cost and time', questions: [5, 6] },
  { id: 'how-we-work', label: 'How we work', questions: [3, 1] },
  { id: 'clients-and-work', label: 'Clients and work', questions: [4, 7] },
];

/** "Try:" chips under the FAQ search. `query` is what a click types into the field. */
export const faqSearchChips: { label: string; query: string; mobile?: boolean }[] = [
  { label: 'Cost', query: 'cost', mobile: true },
  { label: 'Timelines', query: 'how long', mobile: true },
  { label: 'Where you’re based', query: 'based', mobile: true },
  { label: 'Mobile apps', query: 'mobile apps' },
  { label: 'Just an idea', query: 'idea' },
];

/** Example questions the idle search field types out (a placeholder demo, never a filter). */
export const faqSearchExamples = [
  'How much does it cost?',
  'Do you build mobile apps?',
  'How long does it take?',
  'Can you help with just an idea?',
];

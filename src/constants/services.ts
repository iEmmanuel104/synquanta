import { Service } from '../types';

/**
 * Display order matters: the home-page teaser shows the first three and the
 * footer the first five. The Services page numbers them 01-09 in this order,
 * and the footer links to the ids as /services#<id> anchors.
 * Launch films stay last: the Home heading is "From first sketch to launch."
 * Descriptions are the approved redesign copy (design/home/prd.md).
 */
export const services: Service[] = [
  {
    id: 'web-development',
    icon: 'Globe',
    illustration: '/illustrations/web-development.svg',
    title: 'Web Application Development',
    description:
      'Web apps and platforms that stay quick as the data grows and the user count climbs.',
  },
  {
    id: 'custom-erp',
    icon: 'LayoutDashboard',
    illustration: '/illustrations/custom-erp.svg',
    title: 'Custom ERP Systems',
    href: '/erp',
    linkLabel: 'See how it works',
    description:
      'Inventory, finance, HR, procurement and reporting in one system, built around how your business actually works.',
  },
  {
    id: 'ai-systems',
    icon: 'Brain',
    illustration: '/illustrations/ai-systems.svg',
    title: 'AI Systems & Agents',
    description:
      'Bespoke AI agents and decision systems that take on a real job end to end, grounded in your own data and measured on whether they earn their keep.',
  },
  {
    id: 'mobile-development',
    icon: 'Smartphone',
    illustration: '/illustrations/mobile-development.svg',
    title: 'Mobile Application Development',
    description:
      'iOS and Android apps, native or cross-platform, built to the standard people expect from an app they paid for.',
  },
  {
    id: 'ai-integrations',
    icon: 'Plug',
    illustration: '/illustrations/ai-integrations.svg',
    title: 'AI Integrations',
    description:
      'Language models, copilots and automation wired into the tools you already run, so AI helps where the work happens.',
  },
  {
    id: 'custom-software',
    icon: 'Code',
    illustration: '/illustrations/custom-software.svg',
    title: 'Custom Software & Platforms',
    description:
      'Software written for the way your business actually runs.',
  },
  {
    id: 'system-architecture',
    icon: 'Network',
    illustration: '/illustrations/system-architecture.svg',
    title: 'System Architecture & Consulting',
    description:
      'Help with the decisions that are expensive to reverse later: architecture, infrastructure, and what to build in-house.',
  },
  {
    id: 'blockchain',
    icon: 'Blocks',
    illustration: '/illustrations/blockchain.svg',
    title: 'Blockchain & Distributed Systems',
    description:
      'Smart contracts and decentralised apps, written carefully, because on-chain mistakes are permanent.',
  },
  {
    id: 'launch-films',
    icon: 'Clapperboard',
    illustration: '/films/the-sketch.jpg',
    film: 'the-sketch',
    title: 'Launch Films',
    href: '/launch-films',
    linkLabel: 'Watch the films',
    description:
      'A 30-second film that shows what your product does, designed or in 3D, with music and sound.',
  },
];

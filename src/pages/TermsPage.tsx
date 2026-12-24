import { Link } from 'react-router-dom';
import { Seo } from '../components/Seo';
import { breadcrumb } from '../lib/structuredData';
import { LegalTemplate, type LegalSection, type SummarySentence } from '../components/pages/legal/LegalTemplate';

/**
 * Terms of use for THIS WEBSITE ONLY — www.synquanta.com.
 *
 * This is a website notice, not a contract for services. Client work is governed
 * by the individual proposal and agreement signed for that project, and the AI
 * Receptionist product has its own separate subscription terms in
 * HvacTermsPage.tsx. Keep all three apart: this page must not imply a visitor
 * has agreed to a commercial arrangement simply by reading it.
 *
 * NOTE: no governing-law or jurisdiction clause, deliberately. The product terms
 * currently state England and Wales, which has never been confirmed against the
 * actual operating entity. Rather than propagate an unverified jurisdiction onto
 * a second document, this page omits it. Add it once the entity is confirmed.
 */

/**
 * The plain-English summary, split into sentences. Joined with a single space
 * they are exactly the page's summary. `sections` says which sections (0-based)
 * each sentence covers, so the summary card can mark it while that section is read.
 */
const SUMMARY: SummarySentence[] = [
  { text: 'These terms cover the website itself.', sections: [0, 4, 5, 7, 8] },
  { text: 'Apart from the festive offer in section 10, nothing here is a quote, an offer or a contract: if we work together, that is set out in a proposal we both agree.', sections: [1, 9] },
  { text: 'The words and designs on this site are ours, the client work shown belongs to those clients,', sections: [2] },
  { text: 'and we make no promise that everything on the site is complete or current.', sections: [3, 6] },
];

const SECTIONS: LegalSection[] = [
  {
    id: 'what-this-covers',
    title: '1. What this covers',
    body: (
      <>
        <p>
          These terms apply to your use of <strong>www.synquanta.com</strong>, the
          SynQuanta Technologies website. By using the site you accept them.
        </p>
        <p>They do not cover, and say nothing about:</p>
        <ul>
          <li>
            <strong>Project work.</strong> If we build something for you, the terms are
            in the proposal and agreement for that project. Those documents take
            precedence over anything on this site.
          </li>
          <li>
            <strong>The AI Receptionist product.</strong> That subscription has its own
            terms, provided when a customer signs up.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'nothing-here-is-an-offer',
    title: '2. Nothing here is an offer',
    body: (
      <>
        <p>
          Descriptions of what we do, the work in our portfolio and any figures mentioned
          on this site are provided for information. They are{' '}
          <strong>not a quote and not a binding offer</strong>. Every project is scoped
          and priced individually, in writing, before any work begins, except{' '}
          <Link to="/launch-films">launch films</Link>, which have set prices.
        </p>
        <p>
          The one offer on this site is the festive offer in section 10, on the terms
          set out there.
        </p>
        <p>
          Nothing on this site is legal, financial or professional advice for your
          situation.
        </p>
      </>
    ),
  },
  {
    id: 'who-owns-what',
    title: '3. Who owns what',
    body: (
      <>
        <p>
          The SynQuanta name, the logo, the site design, the text and the code are owned
          by us. You may read, link to and share the pages. You may not copy the site or
          substantial parts of it, present our writing as your own, or use our name or
          logo to suggest a relationship or endorsement that does not exist.
        </p>
        <p>
          <strong>The client work shown in our portfolio belongs to those clients.</strong>{' '}
          Their names, brands and product screenshots are their property and appear here
          to identify work we did. Nothing on this site transfers any right in them, and
          their inclusion does not make them a party to these terms.
        </p>
      </>
    ),
  },
  {
    id: 'accuracy',
    title: '4. Accuracy',
    body: (
      <>
        <p>
          We keep this site current, but we do not guarantee that every page is complete,
          accurate or up to date at the moment you read it. Pricing, availability and the
          services we offer change. If a decision of yours depends on something you read
          here, ask us to confirm it.
        </p>
      </>
    ),
  },
  {
    id: 'using-the-contact-form',
    title: '5. Using the contact form',
    body: (
      <>
        <p>
          The contact form is for genuine enquiries. Do not use it to send unlawful,
          abusive or deliberately misleading content, to send bulk or automated
          submissions, or to send anyone else&rsquo;s personal data without a reason to.
        </p>
        <p>
          What happens to what you send is described in our{' '}
          <a href="/privacy">Privacy Policy</a>.
        </p>
      </>
    ),
  },
  {
    id: 'links-to-other-sites',
    title: '6. Links to other sites',
    body: (
      <>
        <p>
          Where we link out, we do not control those sites and are not responsible for
          their content or their handling of your data.
        </p>
      </>
    ),
  },
  {
    id: 'availability-and-liability',
    title: '7. Availability and liability',
    body: (
      <>
        <p>
          This site is provided as it is. We do not promise it will always be available
          or error free, and we may change or remove any part of it without notice.
        </p>
        <p>
          To the extent the law allows, we are not liable for loss arising from your use
          of, or inability to use, this website. Nothing here limits liability that
          cannot lawfully be limited, including for death or personal injury caused by
          negligence, or for fraud.
        </p>
        <p>
          This clause is about the website. Liability for work we do for you is dealt
          with in that project&rsquo;s agreement.
        </p>
      </>
    ),
  },
  {
    id: 'changes',
    title: '8. Changes',
    body: (
      <>
        <p>
          We may update these terms. The version on this page, with the date at the top,
          is the one that applies.
        </p>
      </>
    ),
  },
  {
    id: 'contact',
    title: '9. Contact',
    body: (
      <>
        <p>
          Questions about these terms:{' '}
          <a href="mailto:info@synquanta.com">info@synquanta.com</a>.
        </p>
      </>
    ),
  },
  // The popup and the contact form link here (constants/offer.ts). Keep this
  // section until the last client who took the offer has had their 12 months.
  {
    id: 'festive-offer',
    title: '10. Festive offer: 12 months free maintenance',
    body: (
      <>
        <p>
          Request a quote for a new build by <strong>15 January 2027</strong> and, if you
          go ahead, maintenance is free for 12 months from launch.
        </p>
        <p>
          Your written quote sets out what it covers. Hosting, domains and new features
          are not included.
        </p>
      </>
    ),
  },
];

export const TermsPage = () => {
  return (
    <>
      <Seo
        path="/terms"
        title="Terms of Use | SynQuanta Technologies"
        description="The terms for using the www.synquanta.com website: what the content is, what it is not, and how our work is actually contracted."
        jsonLd={[
          breadcrumb([
            { name: 'Home', path: '/' },
            { name: 'Terms of Use', path: '/terms' },
          ]),
        ]}
      />

      <LegalTemplate
        title="Terms of Use"
        sub="The terms for using this website. Project work is contracted separately."
        summary={SUMMARY}
        lastUpdated="25 December 2026"
        lastUpdatedIso="2026-12-25"
        sections={SECTIONS}
      />
    </>
  );
};

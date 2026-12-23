import { Seo } from '../components/Seo';
import { breadcrumb } from '../lib/structuredData';
import { LegalTemplate, type LegalSection, type SummarySentence } from '../components/pages/legal/LegalTemplate';

/**
 * Privacy policy for THIS WEBSITE ONLY — www.synquanta.com.
 *
 * Scope matters here. The AI Receptionist product has its own, separate policy
 * in HvacPrivacyPage.tsx (call recordings, voice sub-processors, 12-month
 * retention). That document is about a paid service; this one is about a
 * marketing site with two enquiry forms, cookieless analytics and an advertising
 * pixel. Do not merge them — a visitor reading this should not be told about
 * call recording, and a paying customer should not have to infer their rights
 * from a website notice.
 *
 * Everything stated below is checked against what the site actually does:
 *   - the contact form in components/pages/contact/EnquiryForm.tsx (logic in useEnquiry.ts)
 *     and the ERP page's own form in components/sections/ErpIntake.tsx
 *   - how someone reached the site, added to every enquiry by lib/attribution.ts
 *   - the request path in functions/api/contact.ts (platform API first, Resend fallback)
 *   - the analytics setup in lib/posthog.ts: no cookies, but it stores IP addresses and
 *     records visits. Typed text, the "thanks" messages and the chat are left out there.
 *     How long recordings are kept is set in PostHog (30 days on 23 December 2026)
 *   - the Meta Pixel in lib/facebook-pixel.ts, which DOES set cookies and is
 *     the reason this page can no longer claim the site sets none
 *   - the Smartsupp live chat in lib/smartsupp.ts (browser storage, chat transcripts)
 *   - the notes kept in the browser: constants/offer.ts, components/site/QuickAnswers.tsx,
 *     lib/attribution.ts and lib/smartsupp.ts
 *   - where the site, the enquiries, the backups and the inboxes are hosted
 * If any of those change, change this page in the same commit.
 *
 * NOTE: no governing-law or jurisdiction clause. Deliberate, pending
 * confirmation of the operating entity — see the note in HvacTermsPage.tsx.
 */

/**
 * The plain-English summary, split into sentences. Joined with a single space
 * they are exactly the page's summary. `sections` says which sections (0-based)
 * each sentence covers, so the summary card can mark it while that section is read.
 */
const SUMMARY: SummarySentence[] = [
  { text: 'This covers the SynQuanta website only.', sections: [0, 6, 7] },
  { text: 'We collect what you type into our forms or the live chat, and we record visits, with typed text hidden.', sections: [1, 2] },
  { text: 'Because we advertise on Facebook and Instagram, this site also runs the Meta Pixel, which sets cookies and tells Meta which pages and buttons you used — never your name, email or message.', sections: [1, 2, 3, 4] },
  { text: 'We do not sell anything to anyone, and we do not use what you send us to train AI models.', sections: [3] },
  { text: 'Email info@synquanta.com and we will delete your details.', sections: [4, 5] },
];

const SECTIONS: LegalSection[] = [
  {
    id: 'who-this-covers',
    title: '1. Who this covers',
    body: (
      <>
        <p>
          This policy applies to <strong>www.synquanta.com</strong>, the SynQuanta
          Technologies website. It explains what happens to personal data you give us
          through this site.
        </p>
        <p>
          It does <strong>not</strong> cover our AI Receptionist product, which processes
          phone calls on behalf of the businesses that subscribe to it. That service has
          its own separate privacy policy, provided to customers when they sign up, and
          nothing in this document describes it.
        </p>
        <p>
          Contact us about anything here, including a request to delete your data, at{' '}
          <a href="mailto:info@synquanta.com">info@synquanta.com</a>.
        </p>
      </>
    ),
  },
  {
    id: 'what-we-collect',
    title: '2. What we collect',
    body: (
      <>
        <h3>The contact form</h3>
        <p>
          When you submit the form on our contact page we receive your{' '}
          <strong>name</strong>, your <strong>email address</strong> and the type of work
          you are enquiring about (all required), and optionally your{' '}
          <strong>message</strong>, <strong>company name</strong> and{' '}
          <strong>phone number</strong>. We also note whether you came from our festive
          offer.
        </p>

        <h3>The form on our ERP page</h3>
        <p>
          This one asks for your <strong>name</strong> and <strong>email address</strong>,
          and optionally your <strong>business name</strong> and{' '}
          <strong>phone or WhatsApp number</strong>. It also asks about your business:
          what it does, team size, country, the tools you use, what is not working, what
          to handle first, timing, budget, when a call would suit you, and anything you
          add in your own words. Your browser fills in the country, which you can change,
          and tells us your time zone.
        </p>

        <h3>Added to both forms</h3>
        <p>
          We record the page you sent the form from and how you reached the site: the
          link or ad that brought you, and the first page you opened.
        </p>
        <p>
          That is the whole list. Each form also has one hidden box that only spam robots
          fill in. You never see it, and it stays empty.
        </p>

        <h3>Analytics</h3>
        <p>
          We use <strong>PostHog</strong> to see which pages people read and where they
          get stuck. It sets <strong>no cookies</strong>. For each visit it keeps the
          pages you opened, what you clicked, your browser and type of device, the link or
          ad that brought you, and your IP address, which gives a rough location such as
          your city.
        </p>
        <p>
          It also makes a <strong>recording of the visit</strong> that we can play back:
          the pages, your clicks and scrolling, and any technical errors. Anything you
          type is hidden in it. So are the live chat and the thank-you message you see
          after sending a form.
        </p>
        <p>
          When you send a form, PostHog is told which type of work it was about, whether
          you came from our festive offer, and whether you gave a company name or phone
          number. From the ERP form it also gets your type of business, team size, timing
          and budget. It is <strong>not</strong> given your name, email address, phone
          number or message.
        </p>
        <p>
          An ad blocker that also blocks trackers will stop it, and none of that affects
          the rest of the site.
        </p>
        <p>
          <strong>Cloudflare</strong>, which hosts the site, separately counts visits and
          measures how fast pages load, also without cookies.
        </p>

        <h3>Advertising — the Meta Pixel</h3>
        <p>
          We advertise on Facebook, Instagram and WhatsApp, so this site runs the{' '}
          <strong>Meta Pixel</strong>. Unlike our analytics, it{' '}
          <strong>does set cookies</strong> — <code>_fbp</code> on any visit, and{' '}
          <code>_fbc</code> if you arrive by clicking one of our ads — and keeps a note in
          your browser of the site you came from. It tells Meta which pages you opened,
          which buttons you pressed, and whether you started or sent a form or clicked our
          email address, so we can see which ads actually work and stop paying for the
          ones that do not.
        </p>
        <p>
          It is <strong>not</strong> given your name, email address, phone number or
          anything you typed into a form. When you submit an enquiry, Meta is told that an
          enquiry happened and which of the eight types of work you picked, nothing more.
          For the ERP form, it is told that the enquiry was about an ERP system and
          whether you answered the questions or asked for a session.
        </p>
        <p>
          You can switch this off. Browser tracking protection, an ad blocker, or the ad
          settings in your own Facebook or Instagram account will all stop it, and none of
          that affects the rest of the site.
        </p>

        <h3>Live chat — Smartsupp</h3>
        <p>
          Our live chat is run by <strong>Smartsupp</strong>. It loads when you start a
          chat or when the Quick answers panel opens, which on larger screens happens once
          by itself. It then stores a visitor ID in your browser so a conversation carries
          on if you come back. If you chat with us,
          Smartsupp keeps the transcript and anything you choose to type, such as your
          name or email address, so we can reply. If you never open the chat, it holds
          nothing you typed.
        </p>

        <h3>Notes kept in your browser</h3>
        <p>
          So that it does not repeat itself, the site keeps a few notes in your browser:
          that you have seen the festive offer, whether you chose to request a quote, and
          that the Quick answers panel has already opened. Until you close the tab it also
          remembers how you reached the site and whether you have a chat open. While a
          page is still loading it notes what you do with the offer, for the analytics
          above. The other notes stay in your browser, unless you send an enquiry: then we
          are told how you reached the site and whether you came from the offer, as above.
        </p>

        <h3>Server logs</h3>
        <p>
          Our hosting providers keep standard technical logs (IP address, browser type,
          timestamp) for security and to keep the site running. We do not use these to
          identify individual visitors. The flag pictures on our ERP page come from
          flagcdn.com, which sees the same details when your browser loads them.
        </p>
      </>
    ),
  },
  {
    id: 'why-we-hold-it-and-on-what-basis',
    title: '3. Why we hold it, and on what basis',
    body: (
      <>
        <ul>
          <li>
            <strong>To reply to you</strong>: if you send an enquiry we use your details
            to answer it and to discuss the work. Basis: your request, and our legitimate
            interest in responding to people who contact us.
          </li>
          <li>
            <strong>To keep a record of enquiries</strong>: so a conversation is not lost
            if it spans weeks. Basis: our legitimate interest in running the business.
          </li>
          <li>
            <strong>To answer you in the live chat</strong>: what you type into the chat
            and the chat history, so we can reply. Basis: your request.
          </li>
          <li>
            <strong>To understand how the site is used</strong>: visit statistics and
            recordings, without cookies. Basis: our legitimate interest in finding and
            fixing what does not work, balanced by hiding what you type.
          </li>
          <li>
            <strong>To measure our advertising</strong>: the Meta Pixel, so we know which
            ads bring people who actually get in touch. Basis: our legitimate interest in
            not wasting money on advertising that does not work.
          </li>
        </ul>
        <p>
          You may not want those last two, so the section above explains how to stop them.
        </p>
        <p>
          We do <strong>not</strong> use your enquiry to add you to a marketing list. If
          we ever want to email you about something other than your enquiry, we will ask
          first.
        </p>
      </>
    ),
  },
  {
    id: 'who-else-sees-it',
    title: '4. Who else sees it',
    body: (
      <>
        <p>
          A small number of service providers help us run this site and answer you:
        </p>
        <ul>
          <li>
            <strong>Cloudflare</strong>: hosts this website, runs the function that
            receives the forms, counts visits, and stores our nightly backups.
          </li>
          <li>
            <strong>Contabo</strong>: provides the server, in the EU, that runs the
            application and database where the enquiry is stored.
          </li>
          <li>
            <strong>Resend</strong>: delivers the notification email to us.
          </li>
          <li>
            <strong>Namecheap</strong> and <strong>Google</strong>: run the inboxes that
            email arrives in.
          </li>
          <li>
            <strong>Smartsupp</strong>: runs the live chat and stores chat transcripts.
          </li>
          <li>
            <strong>PostHog</strong>: the analytics and visit recordings described above.
            It is not given your name, contact details or message.
          </li>
          <li>
            <strong>Meta</strong> (Facebook, Instagram): the advertising pixel described
            above. It is told which pages you opened, which buttons you pressed and
            whether you sent an enquiry. It is not given your name, email address, phone
            number or your message.
          </li>
        </ul>
        <p>
          We do not sell personal data, we do not share it for anyone else&rsquo;s
          marketing, and we do not use it to train AI models. We will disclose data if
          the law requires it.
        </p>
      </>
    ),
  },
  {
    id: 'how-long-we-keep-it',
    title: '5. How long we keep it',
    body: (
      <>
        <ul>
          <li>
            <strong>Enquiries</strong>: kept while the conversation is live and for a
            reasonable period afterwards, so we have context if you come back. Ask us to
            delete it sooner and we will. Nightly backups are kept for 30 days, so it
            leaves those within a month.
          </li>
          <li>
            <strong>Notification emails</strong>: retained in our inboxes under the same
            approach.
          </li>
          <li>
            <strong>Live chat</strong>: transcripts are kept while the conversation is
            useful, under the same approach as enquiries. Ask us to delete one and we will.
          </li>
          <li>
            <strong>Analytics</strong>: visit recordings are deleted after 30 days. The
            statistics are retained per our analytics provider&rsquo;s own schedule.
          </li>
          <li>
            <strong>Advertising cookies</strong>: the Meta Pixel&rsquo;s{' '}
            <code>_fbp</code> and <code>_fbc</code> cookies last up to 90 days from your
            last visit. Clear your browser&rsquo;s cookies and site data and they are
            gone, along with every note mentioned above.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'your-rights',
    title: '6. Your rights',
    body: (
      <>
        <p>
          You can ask us to show you what we hold about you, correct it, delete it, or
          stop using it. Email{' '}
          <a href="mailto:info@synquanta.com">info@synquanta.com</a> and we will action
          it. We will not charge you for this and we will not make it difficult.
        </p>
        <p>
          If you are unhappy with how we have handled your data, you can also complain to
          the data protection authority responsible for your country.
        </p>
      </>
    ),
  },
  {
    id: 'children',
    title: '7. Children',
    body: (
      <>
        <p>
          This is a business website. It is not directed at children and we do not
          knowingly collect data from them.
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
          If we change how this site handles personal data, we will update this page and
          move the date at the top. There is no version of this policy that applies
          retroactively without you being able to see it here.
        </p>
      </>
    ),
  },
];

export const PrivacyPage = () => {
  return (
    <>
      <Seo
        path="/privacy"
        title="Privacy Policy | SynQuanta Technologies"
        description="What personal data www.synquanta.com collects, why, how long it is kept and how to have it deleted. Covers the contact form, our cookieless analytics and the Meta advertising pixel."
        jsonLd={[
          breadcrumb([
            { name: 'Home', path: '/' },
            { name: 'Privacy Policy', path: '/privacy' },
          ]),
        ]}
      />

      <LegalTemplate
        title="Privacy Policy"
        sub="What this website collects, why we collect it, and how to get it removed."
        summary={SUMMARY}
        lastUpdated="23 December 2026"
        lastUpdatedIso="2026-12-23"
        sections={SECTIONS}
      />
    </>
  );
};

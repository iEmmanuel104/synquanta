import { Seo } from '../components/Seo';
import { breadcrumb } from '../lib/structuredData';
import { ContactSplit } from '../components/pages/contact/ContactSplit';

export const ContactPage = () => {
  return (
    <>
      <Seo
        path="/contact"
        title="Contact | SynQuanta Technologies"
        description="Tell us what you're building and you'll get back a written plan and a price. SynQuanta designs and builds web and mobile products for founders and teams."
        jsonLd={breadcrumb([
          { name: 'Home', path: '/' },
          { name: 'Contact', path: '/contact' },
        ])}
      />
      <ContactSplit />
    </>
  );
};

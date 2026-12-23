import { useRef, useState } from 'react';
import { Check, Globe, Mail, MessageCircle } from 'lucide-react';
import { gsap, MQ, useGSAP } from '../../../motion/gsap';
import { onPageEnter } from '../../../motion/pageEnter';
import { introPlayed } from '../../../motion/boot';
import { revealLines } from '../../../motion/reveal';
import { Picture } from '../../ui/Picture';
import { EnquiryForm } from './EnquiryForm';
import { noteEmailClick } from './useEnquiry';

const EMAIL = 'info@synquanta.com';

/** Three dots in a speech bubble; they pulse in sequence (see the panel timeline). */
const Dots = ({ small = false }: { small?: boolean }) => (
  <span
    aria-hidden="true"
    className={[
      'inline-flex shrink-0 items-center bg-white/[0.08]',
      small ? 'h-[26px] gap-[5px] rounded-[16px_16px_16px_4px] px-[14px]' : 'h-[31px] gap-[6px] rounded-[18px_18px_18px_4px] px-4',
    ].join(' ')}
  >
    {[1, 0.6, 0.3].map((o, i) => (
      <span
        key={i}
        data-dot
        className={small ? 'h-[6px] w-[6px] rounded-full bg-white' : 'h-[7px] w-[7px] rounded-full bg-white'}
        style={{ opacity: o }}
      />
    ))}
  </span>
);

/** Email row: still a mailto link (and still tracked), and the click also copies the address. */
const EmailRow = () => {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number>();
  const onClick = () => {
    noteEmailClick();
    try {
      void navigator.clipboard?.writeText(EMAIL).then(
        () => {
          setCopied(true);
          window.clearTimeout(timer.current);
          timer.current = window.setTimeout(() => setCopied(false), 1500);
        },
        () => {},
      );
    } catch {
      /* clipboard unavailable: the mailto still opens */
    }
  };
  return (
    <a
      href={`mailto:${EMAIL}`}
      onClick={onClick}
      className="group flex items-center gap-[14px] rounded-[12px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mint"
    >
      <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-white/[0.08] transition-colors group-hover:bg-white/[0.14]">
        <Mail
          size={18}
          aria-hidden="true"
          className={`absolute text-mint transition-[opacity,transform] duration-200 motion-reduce:transition-none ${copied ? 'scale-50 opacity-0 motion-reduce:scale-100 motion-reduce:opacity-100' : ''}`}
        />
        <Check
          size={18}
          aria-hidden="true"
          className={`absolute text-mint transition-[opacity,transform] duration-200 motion-reduce:hidden ${copied ? '' : 'scale-50 opacity-0'}`}
        />
      </span>
      <span className="flex flex-col gap-[2px]">
        <span className="text-[13px] leading-[17px] text-white/60" aria-live="polite">
          {copied ? 'Copied' : 'Email us'}
        </span>
        <span className="sq-underline self-start text-[16px] font-medium leading-[21px] text-white">{EMAIL}</span>
      </span>
    </a>
  );
};

const WhereRow = () => (
  <div className="flex items-center gap-[14px]">
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-white/[0.08]" aria-hidden="true">
      <Globe size={18} className="text-mint" />
    </span>
    <span className="text-[16px] leading-[21px] text-white">Founders &amp; teams, remote-first.</span>
  </div>
);

/** "A real person reads this." block: in the desktop panel, and as its own card on phones. */
const Reassure = ({ card = false }: { card?: boolean }) => (
  <div className={card ? 'flex flex-col gap-5 rounded-[20px] bg-night p-7' : 'flex flex-col gap-5'}>
    <MessageCircle size={28} aria-hidden="true" className="text-mint" />
    <h2
      className={
        card
          ? 'text-[26px] leading-[1.1] tracking-[-0.05em] text-white'
          : 'text-[32px] leading-[1.1] tracking-[-0.05em] text-white'
      }
    >
      A real person reads this.
    </h2>
    <p className={card ? 'text-[16px] leading-[1.5] text-cream' : 'text-[18px] leading-[1.5] text-cream'}>
      No script, no pressure. Just a straight answer about what we&rsquo;d build.
    </p>
    <p className={card ? 'text-[15px] leading-[1.6] text-white/70' : 'text-[16px] leading-[1.6] text-white/70'}>
      An idea, a rough spec, or a product that already exists and is creaking. Tell us where you are and you&rsquo;ll
      get back a plan in plain English, with a price attached.
    </p>
    <div className="h-px bg-white/[0.12]" />
    <EmailRow />
    <WhereRow />
  </div>
);

/** Photo texture under a night wash; the [data-drift] layer drifts slowly. */
const Texture = () => (
  <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
    <div data-drift className="absolute -inset-[4%]">
      <Picture src="/r2/contact-texture.jpg" alt="" noAvif {...{ fetchpriority: 'high' }} className="h-full w-full object-cover" />
    </div>
    <div className="absolute inset-0 bg-night/[0.91]" />
  </div>
);

/**
 * Contact page body. Desktop: full-height split, the night panel pinned
 * (sticky) on the left while the form scrolls on the right. Phones: the night
 * panel becomes the intro band, then the form, then the reassurance card.
 */
export const ContactSplit = () => {
  const scope = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const root = scope.current;
      if (!root) return;
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        let split: ReturnType<typeof revealLines> | undefined;
        let cancel = () => {};
        // First load: CSS plays the intro (motion/boot.ts).
        if (!introPlayed()) {
          const intro = root.querySelectorAll('[data-intro]');
          gsap.set(intro, { autoAlpha: 0, y: 16 });
          cancel = onPageEnter(() => {
            const title = root.querySelector('[data-title]');
            if (title) split = revealLines(title, { onScroll: false, delay: 0.05 });
            gsap.to(intro, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'sq', stagger: 0.09, delay: 0.25 });
          });
        }

        // Typing dots: pulse in sequence, 1.2s per loop, three loops, then rest.
        root.querySelectorAll('[data-dots]').forEach((group) => {
          const dots = group.querySelectorAll('[data-dot]');
          const tl = gsap.timeline({ repeat: 2, delay: 0.9 });
          dots.forEach((d, i) => {
            tl.to(d, { y: -3, opacity: 1, duration: 0.2, ease: 'sine.out' }, i * 0.2).to(
              d,
              { y: 0, opacity: [1, 0.6, 0.3][i], duration: 0.3, ease: 'sine.in' },
              i * 0.2 + 0.2,
            );
          });
          tl.to({}, { duration: 1.2 - tl.duration() > 0 ? 1.2 - tl.duration() : 0 });
        });

        // Texture drifts slowly.
        gsap.to(root.querySelectorAll('[data-drift]'), {
          xPercent: -2,
          yPercent: 1.5,
          scale: 1.04,
          duration: 18,
          ease: 'sine.inOut',
          yoyo: true,
          repeat: -1,
        });

        return () => {
          cancel();
          split?.revert();
        };
      });
    },
    { scope },
  );

  return (
    <section ref={scope} aria-label="Contact" className="lg:grid lg:grid-cols-[43fr_57fr]">
      {/* Night panel (desktop) / intro band (phones) */}
      <div className="relative overflow-hidden lg:sticky lg:top-[var(--header-offset)] lg:flex lg:min-h-[calc(100svh-var(--header-h))] lg:flex-col lg:self-start lg:transition-[top] lg:duration-300">
        <Texture />
        <div className="relative flex flex-1 flex-col px-5 pb-10 pt-14 lg:pb-16 lg:pl-12 lg:pr-12 lg:pt-[88px] xl:pl-[max(96px,calc((100vw-1248px)/2))] xl:pr-16">
          <div className="flex max-w-[460px] flex-col gap-5">
            <p data-intro className="text-[14px] font-medium leading-[18px] text-mint lg:text-[15px] lg:leading-[19px]">
              Let&rsquo;s talk
            </p>
            <h1
              data-title
              className="text-[40px] leading-[1.06] tracking-[-0.05em] text-white lg:text-[clamp(44px,4.2vw,60px)] lg:leading-none"
            >
              Tell us about your business.
            </h1>
            <p data-intro className="text-[17px] leading-[1.5] text-white/70 lg:text-[20px]">
              Share a few details about what you&rsquo;re building. You&rsquo;ll get back a written plan and a price, and a
              real person will have read it.
            </p>
            {/* Phones: compact typing chip */}
            <div data-intro data-dots className="flex items-center gap-[10px] lg:hidden">
              <Dots small />
              <span className="text-[13px] leading-[17px] text-white/60">A real person reads this</span>
            </div>
          </div>

          <div data-intro className="mt-[52px] hidden max-w-[460px] lg:block">
            <Reassure />
          </div>

          <div data-intro data-dots className="mt-auto hidden items-center gap-3 pt-[51px] lg:flex">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sage-bright" aria-hidden="true">
              <img src="/brand-kit/orbit-atom-logomark-white.svg?v=2" alt="" width={22} height={22} className="h-[22px] w-[22px]" />
            </span>
            <Dots />
            <span className="text-[14px] leading-[18px] text-white/60">Someone on the team reads every enquiry</span>
          </div>
        </div>
      </div>

      {/* Form side */}
      <div className="flex flex-col gap-4 px-5 pb-14 lg:gap-0 lg:pb-24 lg:pl-12 lg:pr-12 lg:pt-[88px] xl:pl-[72px] xl:pr-[max(96px,calc((100vw-1248px)/2))]">
        <div className="-mt-px lg:mt-0" data-intro>
          <EnquiryForm />
        </div>
        <div className="lg:hidden">
          <Reassure card />
        </div>
      </div>
    </section>
  );
};

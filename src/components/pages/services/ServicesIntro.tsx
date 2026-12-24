import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { gsap, MQ, useGSAP } from '../../../motion/gsap';
import { revealLines } from '../../../motion/reveal';
import { onPageEnter } from '../../../motion/pageEnter';
import { introPlayed } from '../../../motion/boot';
import { Picture } from '../../ui/Picture';

/**
 * Services intro: oversized two-line title, sub + quote button, then the
 * workspace photo.
 * Motion: title lines rise from masks 100ms apart on load, sub and button fade
 * in after. Desktop: the photo starts full-bleed and zooms out into its 96px
 * inset rounded frame as you scroll (scrubbed). Mobile: the photo zooms out
 * from 1.1 as it enters.
 */
export const ServicesIntro = () => {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      const mm = gsap.matchMedia();

      mm.add(MQ.motion, () => {
        if (introPlayed()) return; // first load: CSS plays it (motion/boot.ts)
        const after = q('[data-intro-after]');
        gsap.set(after, { autoAlpha: 0, y: 16 });
        let split: ReturnType<typeof revealLines> | undefined;
        const cancel = onPageEnter(() => {
          split = revealLines(q('[data-intro-title]')[0], { onScroll: false, stagger: 0.1 });
          gsap.to(after, { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.08, delay: 0.45 });
        });
        return () => {
          cancel();
          split?.revert();
        };
      });

      mm.add(`${MQ.motion} and ${MQ.desktop}`, () => {
        const frame = q('[data-photo-frame]')[0] as HTMLElement;
        const pic = q('[data-photo]')[0];
        // Inset that leaves the photo on the 1248 content column (96px at 1440).
        const inset = () => Math.max(96, (frame.offsetWidth - 1248) / 2);
        gsap.fromTo(
          frame,
          { clipPath: 'inset(0px 0px 0px 0px round 0px)' },
          {
            clipPath: () => `inset(0px ${inset()}px 0px ${inset()}px round 24px)`,
            ease: 'none',
            scrollTrigger: { trigger: frame, start: 0, end: 'center center', scrub: 0.6, invalidateOnRefresh: true },
          },
        );
        gsap.fromTo(
          pic,
          { scale: 1.12 },
          { scale: 1, ease: 'none', scrollTrigger: { trigger: frame, start: 0, end: 'center center', scrub: 0.6 } },
        );
      });

      mm.add(`${MQ.motion} and ${MQ.mobile}`, () => {
        gsap.fromTo(
          q('[data-photo]'),
          { scale: 1.1 },
          { scale: 1, ease: 'none', scrollTrigger: { trigger: q('[data-photo-frame]')[0], start: 'top bottom', end: 'bottom 60%', scrub: 0.6 } },
        );
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} className="pb-12 pt-10 lg:pb-0 lg:pt-24">
      <div className="mx-auto max-w-[1440px] px-5 lg:px-24">
        <p className="text-sm font-medium text-body lg:text-[15px]">Services</p>
        <h1
          data-intro-title
          className="mt-5 text-[56px] leading-[0.95] tracking-[-3px] text-ink lg:mt-10 lg:text-[132px] lg:leading-[0.94] lg:tracking-[-7.6px]"
        >
          <span className="lg:block">From a rough idea</span> <span className="lg:block">to a launched product.</span>
        </h1>
        <div className="mt-5 flex flex-col gap-5 lg:mt-10 lg:flex-row lg:items-end lg:justify-between">
          <p data-intro-after data-intro className="max-w-[560px] text-[17px] leading-[1.5] text-body lg:text-xl">
            Web and mobile products, custom ERP, AI integrations and systems, blockchain, architecture and launch films.
            We start by working out what should actually exist.
          </p>
          <Link
            data-intro-after
            data-intro
            to="/contact"
            className="sq-press rounded-full bg-ink px-6 py-3.5 text-center text-base font-medium text-white hover:bg-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            Request a quote
          </Link>
        </div>
      </div>
      <div
        data-photo-frame
        className="svc-photo mx-5 mt-5 h-[300px] overflow-hidden rounded-3xl lg:mx-0 lg:mt-14 lg:h-[420px] lg:rounded-none"
      >
        <Picture
          data-photo
          src="/r2/services-workspace.jpg"
          alt="A laptop showing code on a desk in a bright workspace"
          className="h-full w-full object-cover will-change-transform"
          noAvif
          phone
          {...{ fetchpriority: 'high' }}
        />
      </div>
    </section>
  );
};

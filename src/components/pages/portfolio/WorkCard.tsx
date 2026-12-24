import { useRef, type MouseEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { gsap, prefersReducedMotion } from '../../../motion/gsap';
import { Picture } from '../../ui/Picture';
import type { PortfolioProject } from '../../../types';
import { PlayMark } from '../films/FilmClip';

/** Screens the page shows instead of the project's default capture. */
const SCREEN_OVERRIDE: Record<string, string> = {
  // Cropped below the nav and away from the old "Summer Sale 2021" headline.
  nevelline: '/r2/screen-nevelline.jpg',
};

/** Desktop screenshot heights from the design, so the two columns stay uneven. */
const SCREEN_H: Record<string, number> = {
  ignitecore: 380,
  hommesalon: 440,
  hopedelivery: 360,
  fundedforge: 320,
  gritgateway: 440,
  blkat: 380,
  busy2shop: 320,
  nevelline: 380,
  'launch-films': 344,
};

interface WorkCardProps {
  project: PortfolioProject;
  featured?: boolean;
}

/**
 * One portfolio card. Hovering (or press-and-hold on touch) scrolls the
 * screenshot through the captured page, with a slim progress bar; leaving
 * pauses it. The captures are single 1440x900 screens, so the scroll covers
 * only what overflows the frame; cards with no overflow zoom the photo instead.
 * A project with a `page` (our films) shows a film still and links inside the site.
 */
export const WorkCard = ({ project: p, featured = false }: WorkCardProps) => {
  const frame = useRef<HTMLDivElement>(null);
  const pic = useRef<HTMLImageElement | null>(null);
  const thumb = useRef<HTMLSpanElement>(null);
  const chrome = useRef<HTMLDivElement>(null);
  const tl = useRef<gsap.core.Timeline | null>(null);
  const holdTimer = useRef<number>(0);
  const held = useRef(false);

  const src = SCREEN_OVERRIDE[p.slug] ?? p.image;
  const h = SCREEN_H[p.slug] ?? 380;

  const start = () => {
    const f = frame.current;
    const img = f?.querySelector('img');
    if (!f || !img || prefersReducedMotion()) return;
    pic.current = img;
    const overflow = img.offsetHeight - f.clientHeight;
    if (overflow < 12) {
      gsap.to(img, { scale: 1.03, duration: 0.6, ease: 'sq', overwrite: 'auto' });
      return;
    }
    if (!tl.current || tl.current.progress() === 1) {
      tl.current?.kill();
      const track = thumb.current?.parentElement;
      const travel = track && thumb.current ? track.clientHeight - thumb.current.clientHeight : 0;
      // A full-length page takes 8s; a short overflow scrolls in proportion.
      const duration = gsap.utils.clamp(1.4, 8, overflow / 380);
      tl.current = gsap
        .timeline({ paused: true, defaults: { ease: 'none', duration } })
        .fromTo(img, { y: 0 }, { y: -overflow }, 0)
        .fromTo(thumb.current, { y: 0 }, { y: travel }, 0);
    }
    gsap.to(chrome.current, { autoAlpha: 1, duration: 0.2, overwrite: 'auto' });
    tl.current.play();
  };

  const stop = () => {
    tl.current?.pause();
    if (pic.current) gsap.to(pic.current, { scale: 1, duration: 0.5, ease: 'sq', overwrite: 'auto' });
    gsap.to(chrome.current, { autoAlpha: 0, duration: 0.2, overwrite: 'auto' });
  };

  // Touch: press and hold scrolls the screenshot; a plain tap follows the link.
  const onPointerDown = (e: ReactPointerEvent) => {
    if (e.pointerType === 'mouse') return;
    held.current = false;
    window.clearTimeout(holdTimer.current);
    holdTimer.current = window.setTimeout(() => {
      held.current = true;
      start();
    }, 320);
  };
  const onPointerEnd = (e: ReactPointerEvent) => {
    if (e.pointerType === 'mouse') return;
    window.clearTimeout(holdTimer.current);
    if (held.current) stop();
  };

  const screen = (
    <div
      ref={frame}
      className={`pf-screen relative overflow-hidden border-line bg-surface-2 max-lg:h-[210px] ${featured ? 'max-lg:border-b' : 'border-b'}`}
      style={{ ['--h' as string]: `${featured ? 520 : h}px` }}
    >
      <Picture
        src={src}
        alt={p.page ? '' : `${p.name} website: ${p.category}`}
        loading={featured ? 'eager' : 'lazy'}
        phone={Boolean(p.page)}
        {...(featured && { fetchpriority: 'high' })}
        draggable={false}
        className="absolute left-0 top-0 h-auto min-h-full w-full select-none object-cover object-top will-change-transform"
      />
      {p.page && <PlayMark className="bottom-4 left-4 h-11 w-11 lg:bottom-6 lg:left-6 lg:h-[52px] lg:w-[52px]" />}
      {/* Hover chrome: what the motion is doing, plus a progress bar. */}
      <div ref={chrome} aria-hidden="true" className="pf-chrome pointer-events-none absolute inset-0 invisible opacity-0">
        <span className="absolute left-5 top-5 inline-flex items-center gap-2 rounded-full bg-white/95 px-3.5 py-2 text-[13px] font-medium text-ink">
          <ArrowDown size={14} strokeWidth={2} />
          Scrolling the full page
        </span>
        <span className="absolute bottom-5 right-[18px] top-5 w-1 rounded-sm bg-ink/[.13]">
          <span ref={thumb} className="absolute left-0 top-0 h-[60px] w-1 rounded-sm bg-ink" />
        </span>
      </div>
    </div>
  );

  const width = featured ? 'lg:w-[800px] lg:shrink-0' : '';
  // The text link under the card says the same, so this one is for pointers only.
  const screenLink = {
    tabIndex: -1,
    'aria-hidden': true,
    className: `block ${width}`,
    onClick: (e: MouseEvent) => {
      if (held.current) {
        e.preventDefault();
        held.current = false;
      }
    },
    onContextMenu: (e: MouseEvent) => e.preventDefault(),
  };
  const linkedScreen = p.url ? (
    <a href={p.url} target="_blank" rel="noopener noreferrer" {...screenLink}>
      {screen}
    </a>
  ) : p.page ? (
    <Link to={p.page.to} {...screenLink}>
      {screen}
    </Link>
  ) : (
    <div className={width}>{screen}</div>
  );

  const tags = p.tags?.length ? (
    <ul className="flex flex-wrap gap-1.5" aria-label="Tags">
      {p.tags.map((t) => (
        <li key={t} className="rounded-full bg-cream px-[11px] py-[5px] text-[13px] font-medium leading-[17px] text-ink">
          {t}
        </li>
      ))}
    </ul>
  ) : null;

  const visitCls =
    'group/visit inline-flex items-center gap-0.5 self-start border-b border-ink pb-[3px] text-sm font-medium leading-[18px] text-ink transition-colors hover:border-sage hover:text-sage lg:text-[15px] lg:leading-[19px]';
  const visit = p.page ? (
    <Link to={p.page.to} className={visitCls}>
      {p.page.label}
    </Link>
  ) : p.url ? (
    <a
      href={p.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Visit ${p.name} live site (opens in a new tab)`}
      className={visitCls}
    >
      Visit live site
      <ArrowUpRight size={15} strokeWidth={2} className="transition-transform duration-200 group-hover/visit:-translate-y-0.5 group-hover/visit:translate-x-0.5" />
    </a>
  ) : null;

  return (
    <article
      data-card
      data-flip-id={p.slug}
      onPointerEnter={(e) => e.pointerType === 'mouse' && start()}
      onPointerLeave={(e) => e.pointerType === 'mouse' && stop()}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      className={`pf-card group relative overflow-hidden rounded-3xl border border-line bg-white [-webkit-touch-callout:none] ${
        featured ? 'flex flex-col lg:h-[520px] lg:flex-row' : 'flex flex-col'
      }`}
    >
      {linkedScreen}
      <div
        className={`flex flex-1 flex-col gap-3.5 px-5 pb-6 pt-5 ${
          featured ? 'lg:justify-between lg:px-10 lg:pb-9 lg:pt-10' : 'lg:min-h-[226px] lg:px-8 lg:pb-8 lg:pt-7'
        }`}
      >
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-line bg-surface">
            <img src={p.logo} alt="" loading="lazy" className="h-full w-full object-contain" />
          </span>
          <div className="flex min-w-0 flex-col gap-0.5">
            <h3 className="text-[19px] font-medium leading-[25px] text-ink lg:text-[22px] lg:leading-[29px]">{p.name}</h3>
            <p className="text-sm leading-[18px] text-body">{p.category}</p>
          </div>
        </div>
        <p
          className={`text-[15px] leading-[1.5] text-body ${
            featured ? 'lg:text-xl lg:leading-[1.45]' : 'lg:text-base lg:leading-[1.5]'
          }`}
        >
          {p.blurb}
        </p>
        <div className="flex flex-col gap-3.5 pt-1.5 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
          {tags}
          {visit}
        </div>
      </div>
      {featured && (
        <span className="absolute right-[27px] top-3.5 inline-flex items-center gap-1.5 rounded-full bg-night px-3 py-1.5 text-xs font-medium leading-4 text-white lg:bottom-[27px] lg:left-6 lg:right-auto lg:top-auto lg:gap-2 lg:px-3.5 lg:py-2 lg:text-[13px] lg:leading-[17px]">
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-sage-bright lg:h-[7px] lg:w-[7px]" />
          Featured
        </span>
      )}
    </article>
  );
};

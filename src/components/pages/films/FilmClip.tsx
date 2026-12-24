import { useEffect, useRef, useState } from 'react';
import { Play } from 'lucide-react';
import { filmVideos } from '../../../constants/films';
import { Picture } from '../../ui/Picture';
import { useLoop } from './useLoop';

/**
 * One of our films standing in for a service drawing: its still, and a silent
 * 4:3 cut of it (<slug>-card.mp4, scripts/encode-films.sh) while `play` is true
 * and the frame is on screen. Only used in layouts that phones hide. What is
 * hidden is never on screen, so a phone never asks for the clip; it gets the
 * still. Fills its parent, which has to be positioned.
 */
export const FilmClip = ({ slug, play }: { slug: string; play: boolean }) => {
  const video = useRef<HTMLVideoElement>(null);
  const [seen, setSeen] = useState(false);
  useLoop(video, play && seen, `${filmVideos}/${slug}-card.mp4`);

  useEffect(() => {
    const io = new IntersectionObserver((entries) => setSeen(entries[entries.length - 1].isIntersecting));
    io.observe(video.current!);
    return () => io.disconnect();
  }, []);

  return (
    <>
      <Picture src={`/films/${slug}.jpg`} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
      <video ref={video} className="film-loop" muted loop playsInline preload="none" aria-hidden="true" tabIndex={-1} disablePictureInPicture />
    </>
  );
};

/** The round play button on a film's picture. It answers when the `group` around it is hovered. */
export const PlayMark = ({
  className = 'bottom-3 left-3 h-11 w-11 lg:bottom-5 lg:left-5 lg:h-[52px] lg:w-[52px]',
  size = 18,
}: {
  className?: string;
  size?: number;
}) => (
  <span
    aria-hidden="true"
    className={`absolute flex items-center justify-center rounded-full bg-white text-ink transition-[background-color,transform] duration-300 ease-[var(--ease-sq)] group-hover:scale-110 group-hover:bg-cream ${className}`}
  >
    <Play size={size} fill="currentColor" className="ml-0.5" />
  </span>
);

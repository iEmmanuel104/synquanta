import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent, type RefObject } from 'react';
import { Maximize, Minimize, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { filmVideos, kindLabel, type Film } from '../../../constants/films';
import { Picture } from '../../ui/Picture';

/** The strip picture: two frames a second, 10 across, 8 down (scripts/encode-films.sh). */
const COLS = 10;
const ROWS = 8;
const CELLS = 12;

const frameAt = (slug: string, t: number): CSSProperties => {
  const n = Math.min(COLS * ROWS - 1, Math.max(0, Math.floor(t * 2)));
  return {
    backgroundImage: `url(/films/${slug}-strip.webp)`,
    backgroundSize: `${COLS * 100}% ${ROWS * 100}%`,
    backgroundPosition: `${((n % COLS) / (COLS - 1)) * 100}% ${(Math.floor(n / COLS) / (ROWS - 1)) * 100}%`,
  };
};
const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

export interface Sound {
  volume: number;
  muted: boolean;
}

interface Props {
  film: Film;
  /** What "Next" plays. */
  next: Film;
  onNext: () => void;
  stage: RefObject<HTMLDivElement>;
  video: RefObject<HTMLVideoElement>;
  /** Kept by the player, so it carries over from film to film. */
  sound: Sound;
  setSound: (s: Sound) => void;
}

/**
 * The film and its controls. Nothing sits on the picture while it plays: the
 * controls are under it, and the timeline is the film itself, cut into frames.
 * Full screen lays them over the bottom edge and hides them when you stop moving.
 * Keys: space or K, arrows, M, F.
 */
export const FilmScreen = ({ film, next, onNext, stage, video, sound, setSound }: Props) => {
  const theatre = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const preview = useRef<HTMLDivElement>(null);
  const resume = useRef(false); // it was playing when the drag began
  const [paused, setPaused] = useState(false);
  const [ended, setEnded] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [failed, setFailed] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [second, setSecond] = useState(0);
  const [hover, setHover] = useState<number | null>(null);
  const [full, setFull] = useState(false);
  const [idle, setIdle] = useState(false);

  /** For buttons that go away when pressed: the keyboard moves to the play button. */
  const focusPlay = () => theatre.current?.querySelector<HTMLElement>('[data-film-play]')?.focus();

  const length = useCallback(() => video.current?.duration || film.seconds, [video, film]);

  const play = useCallback(() => {
    const v = video.current;
    // Refused or cut off: show the big play button, unless another film took over.
    v?.play().catch(() => v === video.current && v.paused && setPaused(true));
  }, [video]);
  const toggle = useCallback(() => {
    if (video.current?.paused) play();
    else video.current?.pause();
  }, [play, video]);
  const seek = useCallback(
    (t: number) => {
      const v = video.current;
      if (!v) return;
      v.currentTime = clamp(t, 0, length());
      setSecond(Math.floor(v.currentTime));
    },
    [length, video],
  );
  const toggleFull = useCallback(() => {
    const v = video.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else if (theatre.current?.requestFullscreen) theatre.current.requestFullscreen().catch(() => {});
    else v?.webkitEnterFullscreen?.(); // iPhone: only the video itself, with Apple's controls
  }, [video]);

  // A new film starts from the top, with sound: it took a click to get here.
  useEffect(() => {
    setPaused(false);
    setEnded(false);
    setWaiting(false);
    setFailed(false);
    setSecond(0);
    setHover(null);
    play();
  }, [film.slug, play]);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    v.volume = sound.volume;
    v.muted = sound.muted;
  }, [sound, film.slug, video]);

  // The playhead, every frame, without going through React.
  useEffect(() => {
    let id = 0;
    const tick = () => {
      const v = video.current;
      if (v) strip.current?.style.setProperty('--at', String(clamp(v.currentTime / length(), 0, 1)));
      id = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(id);
  }, [length, video]);

  useEffect(() => {
    const change = () => setFull(!!theatre.current && document.fullscreenElement === theatre.current);
    document.addEventListener('fullscreenchange', change);
    return () => document.removeEventListener('fullscreenchange', change);
  }, []);

  // Full screen: controls go after 2.4 still seconds, and come back on any move, touch or key.
  useEffect(() => {
    if (!full || paused || dragging) {
      setIdle(false);
      return;
    }
    let t = 0;
    const wake = () => {
      setIdle(false);
      window.clearTimeout(t);
      t = window.setTimeout(() => setIdle(true), 2400);
    };
    wake();
    const events = ['pointermove', 'pointerdown', 'keydown'] as const;
    events.forEach((e) => document.addEventListener(e, wake));
    return () => {
      window.clearTimeout(t);
      events.forEach((e) => document.removeEventListener(e, wake));
    };
  }, [full, paused, dragging]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement;
      if (el.closest('input')) return; // the volume slider has its own arrows
      const v = video.current;
      if (!v) return;
      const key = e.key.toLowerCase();
      if (key === ' ' && el.closest('button')) return; // space presses the button it is on
      if (key === ' ' || key === 'k') toggle();
      else if (key === 'arrowleft') seek(v.currentTime - 5);
      else if (key === 'arrowright') seek(v.currentTime + 5);
      else if (key === 'm') setSound({ ...sound, muted: !sound.muted });
      else if (key === 'f') toggleFull();
      else if (key === 'home' && el === strip.current) seek(0);
      else if (key === 'end' && el === strip.current) seek(length());
      else return;
      e.preventDefault();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [length, seek, setSound, sound, toggle, toggleFull, video]);

  const timeAt = (x: number) => {
    const r = strip.current!.getBoundingClientRect();
    return clamp((x - r.left) / r.width, 0, 1) * length();
  };
  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    resume.current = !video.current?.paused || ended;
    setDragging(true);
    setHover(null);
    video.current?.pause();
    seek(timeAt(e.clientX));
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const t = timeAt(e.clientX);
    if (dragging) {
      // One seek at a time: the next one starts when the picture has caught up.
      if (!video.current?.seeking) seek(t);
      return;
    }
    if (e.pointerType !== 'mouse') return;
    setHover(t);
    const r = e.currentTarget.getBoundingClientRect();
    const half = (preview.current?.offsetWidth ?? 0) / 2;
    preview.current?.style.setProperty('left', `${clamp(e.clientX - r.left, half, r.width - half)}px`);
  };
  const onUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    if (e.type === 'pointerup') seek(timeAt(e.clientX));
    setDragging(false);
    const v = video.current;
    if (v && v.currentTime >= length() - 0.1) setEnded(true); // play() here would start it over
    else if (resume.current) play();
    else setPaused(true);
  };

  const total = Math.floor(length());
  const quiet = sound.muted || sound.volume === 0;
  const button =
    'flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';
  const pill =
    'sq-press flex min-h-11 items-center gap-2 rounded-full px-5 text-[15px] font-medium leading-[1.3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';

  return (
    <div ref={theatre} className="film-theatre" data-idle={idle}>
      <div ref={stage} className="film-stage relative aspect-video overflow-hidden rounded-xl bg-black lg:rounded-2xl">
        <video
          key={film.slug}
          ref={video}
          src={`${filmVideos}/${film.slug}.mp4`}
          poster={`/films/${film.slug}.jpg`}
          playsInline
          preload="auto"
          aria-label={film.line}
          onClick={toggle}
          onPlay={() => {
            setPaused(false);
            setEnded(false);
          }}
          onPause={(e) => !e.currentTarget.ended && setPaused(true)}
          onEnded={() => setEnded(true)}
          onSeeking={(e) => e.currentTarget.currentTime < length() - 0.1 && setEnded(false)}
          onSeeked={(e) => e.currentTarget.paused && e.currentTarget.currentTime >= length() - 0.1 && setEnded(true)}
          onTimeUpdate={(e) => setSecond(Math.floor(e.currentTarget.currentTime))}
          onWaiting={() => setWaiting(true)}
          onPlaying={() => setWaiting(false)}
          onCanPlay={() => setWaiting(false)}
          onError={() => setFailed(true)}
          className="h-full w-full cursor-pointer object-contain"
        />
        {waiting && !failed && !ended && <span className="film-wait" aria-hidden="true" />}
        <button
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          onMouseDown={(e) => e.preventDefault()} // a picture of the button below: never takes the focus
          onClick={toggle}
          className="film-big"
          data-on={paused && !dragging && !ended && !failed}
        >
          <Play size={30} fill="currentColor" aria-hidden="true" />
        </button>
        {ended && !dragging && (
          <div className="film-end">
            <button
              type="button"
              onClick={() => {
                onNext();
                focusPlay();
              }}
              className="film-next"
            >
              <span className="film-next-picture">
                <Picture src={`/films/${next.slug}.jpg`} alt="" phone width={1600} height={900} className="h-full w-full object-cover" />
                <span className="film-next-play">
                  <Play size={18} fill="currentColor" aria-hidden="true" />
                </span>
              </span>
              <span className="block pt-3 text-[17px] leading-[1.3] text-white lg:text-xl">Next: {next.name}</span>
              <span className="hidden pt-1 text-[15px] text-on-night sm:block">
                {kindLabel[next.kind]}, {next.seconds} s
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                play();
                focusPlay();
              }}
              className={`${pill} text-white hover:bg-white/15`}
            >
              <RotateCcw size={17} aria-hidden="true" />
              Watch again
            </button>
          </div>
        )}
        {failed && (
          <div className="film-end" role="alert">
            <p className="text-[17px] text-white">This film didn’t load.</p>
            <button
              type="button"
              onClick={() => {
                setFailed(false);
                video.current?.load();
                play();
                focusPlay();
              }}
              className={`${pill} bg-white text-ink hover:bg-cream`}
            >
              Try again
            </button>
          </div>
        )}
      </div>

      <div data-player-ui className="film-bar">
        <button type="button" data-film-play onClick={toggle} aria-label={paused || ended ? 'Play' : 'Pause'} className={`film-bar-play ${button}`}>
          <span className="film-swap" data-on={paused || ended}>
            <Pause size={22} fill="currentColor" strokeWidth={0} aria-hidden="true" />
            <Play size={22} fill="currentColor" strokeWidth={0} aria-hidden="true" />
          </span>
        </button>

        <div
          ref={strip}
          role="slider"
          tabIndex={0}
          aria-label="Where you are in the film"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={Math.min(second, total)}
          aria-valuetext={`${clock(second)} of ${clock(total)}`}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onPointerLeave={() => setHover(null)}
          className="film-strip"
          data-dragging={dragging}
        >
          <div className="film-strip-frames" aria-hidden="true">
            {Array.from({ length: CELLS }, (_, i) => (
              <span key={i}>
                <i style={frameAt(film.slug, ((i + 0.5) / CELLS) * film.seconds)} />
              </span>
            ))}
            <b />
          </div>
          <div className="film-head" aria-hidden="true">
            <i />
          </div>
          <div ref={preview} className="film-preview" data-on={hover !== null} aria-hidden="true">
            <i style={frameAt(film.slug, hover ?? 0)} />
            <span>{clock(hover ?? 0)}</span>
          </div>
        </div>

        <p className="film-bar-time text-[15px] tabular-nums text-on-night" aria-hidden="true">
          <span className="text-white">{clock(second)}</span> / {clock(total)}
        </p>

        <div className="film-bar-sound flex items-center">
          <button
            type="button"
            onClick={() => setSound(quiet ? { volume: sound.volume || 1, muted: false } : { ...sound, muted: true })}
            aria-label={quiet ? 'Turn the sound on' : 'Turn the sound off'}
            className={button}
          >
            <span className="film-swap" data-on={quiet}>
              <Volume2 size={22} aria-hidden="true" />
              <VolumeX size={22} aria-hidden="true" />
            </span>
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={quiet ? 0 : sound.volume}
            onChange={(e) => setSound({ volume: Number(e.target.value), muted: false })}
            aria-label="Volume"
            className="film-volume"
            style={{ '--v': quiet ? 0 : sound.volume } as CSSProperties}
          />
        </div>

        <button type="button" onClick={toggleFull} aria-label={full ? 'Leave full screen' : 'Full screen'} className={button}>
          {full ? <Minimize size={21} aria-hidden="true" /> : <Maximize size={21} aria-hidden="true" />}
        </button>
      </div>
    </div>
  );
};

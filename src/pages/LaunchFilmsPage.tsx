import { useCallback, useState } from 'react';
import { Seo } from '../components/Seo';
import { FilmForm, type FilmChoice } from '../components/pages/films/FilmForm';
import { FilmPlayer, type OpenFilm } from '../components/pages/films/FilmPlayer';
import { FilmsDays } from '../components/pages/films/FilmsDays';
import { FilmsFaq } from '../components/pages/films/FilmsFaq';
import { FilmsHero } from '../components/pages/films/FilmsHero';
import { FilmsPrices } from '../components/pages/films/FilmsPrices';
import { FilmsWork } from '../components/pages/films/FilmsWork';
import { filmFaqs, filmPrices, kindLabel } from '../constants/films';
import { breadcrumb, faqPageSchema, filmServiceSchema } from '../lib/structuredData';
import { scrollToTarget, useLenis } from '../motion/SmoothScroll';
import '../styles/pages/films.css';

/**
 * /launch-films: 30-second launch films for founders. Most visitors come from a
 * message we sent them, so it does one job: is the work good, what does it cost,
 * how do I start. Linked from the footer, not the header.
 */
export const LaunchFilmsPage = () => {
  const lenis = useLenis();
  const [still, setStill] = useState(false);
  const [film, setFilm] = useState<number | null>(null);
  const [from, setFrom] = useState<HTMLElement | null>(null);
  const [choice, setChoice] = useState<FilmChoice>('unsure');

  const open: OpenFilm = (index, el) => {
    setFrom(el);
    setFilm(index);
  };
  const start = useCallback(() => {
    scrollToTarget(lenis, '#start', lenis ? 0 : -(window.innerWidth >= 1024 ? 89 : 69));
    // Take the keyboard along, so the next Tab lands in the form.
    document.getElementById('film-form-title')?.focus({ preventScroll: true });
  }, [lenis]);
  const quiet = still || film !== null;

  return (
    <>
      <Seo
        path="/launch-films"
        title="Launch Films for Founders, From $1,250 | SynQuanta"
        description="A 30-second launch film for your product, with music and sound. Designed films from $1,250 in 5 days, 3D films from $2,500. Watch seven we made."
        image="/films/share.jpg"
        jsonLd={[
          breadcrumb([
            { name: 'Home', path: '/' },
            { name: 'Launch films', path: '/launch-films' },
          ]),
          filmServiceSchema(filmPrices.map((p) => ({ name: kindLabel[p.kind], usd: p.usd, text: p.text }))),
          faqPageSchema(filmFaqs),
        ]}
      />
      <FilmsHero onStart={start} onOpen={open} still={still} setStill={setStill} covered={film !== null} />
      <FilmsWork onOpen={open} still={quiet} />
      <FilmsPrices
        onOpen={open}
        onPick={(kind) => {
          setChoice(kind);
          start();
        }}
      />
      <FilmsDays />
      <FilmsFaq />
      <FilmForm choice={choice} setChoice={setChoice} />
      <FilmPlayer index={film} from={from} setIndex={setFilm} onStart={start} />
    </>
  );
};

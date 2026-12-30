import type { FaqItem } from '../types';

/**
 * Everything /launch-films says: the films, the two prices, the days and the
 * questions. The pictures are in public/films/ and the videos on Cloudflare R2;
 * scripts/encode-films.sh makes both.
 *
 * Six are films for our own products. The last, for solenne, is client work shown
 * with the client's yes, and the page says which is which. Don't add client work
 * here without the client's yes, or a film that follows someone else's.
 */

/** Where the videos are (scripts/upload-films.sh). The host is also in the CSP, security-headers.json. */
export const filmVideos = 'https://media.synquanta.com/launch-films/v1';

export type FilmKind = 'designed' | '3d';

export interface Film {
  /** File name: <slug>.mp4 and <slug>-loop.mp4 in filmVideos, <slug>.jpg (+ webp, avif) in /films. */
  slug: string;
  name: string;
  line: string;
  kind: FilmKind;
  seconds: number;
}

/**
 * The first one opens the page. The rest are the grid, in this order. The FAQ and
 * the Portfolio say how many there are in words (constants/faq.ts, portfolio.ts).
 */
export const films: Film[] = [
  {
    slug: 'missing-room',
    name: 'The Missing Room, for 404',
    line: 'A chat with an expiry date, shown as a hotel room that disappears with it.',
    kind: '3d',
    seconds: 31,
  },
  {
    slug: 'estateos',
    name: 'EstateOS',
    line: 'Software for selling homes, told on an architect’s model at dusk.',
    kind: '3d',
    seconds: 36,
  },
  {
    slug: 'the-sketch',
    name: 'The Sketch, for SynQuanta',
    line: 'Our own ad. A forgotten drawing turns into a working app.',
    kind: '3d',
    seconds: 30,
  },
  {
    slug: 'price-tags',
    name: 'Tender, with price tags',
    line: 'A client asks “how much?” and the guesses start to pile up.',
    kind: 'designed',
    seconds: 32,
  },
  {
    slug: 'split-flap',
    name: 'Tender, on a departure board',
    line: 'The same product and the same question, in a completely different film.',
    kind: 'designed',
    seconds: 32,
  },
  {
    slug: 'watch',
    name: 'joshuasol watch',
    line: 'It comes apart, runs and closes again. The watch only exists in the film.',
    kind: '3d',
    seconds: 24,
  },
  {
    // Client work, shown with their yes. Last, so it is the wide tile that closes the grid.
    slug: 'solenne',
    name: 'Uncontainable, for solenne',
    line: 'For a client: a sparkling drink in three flavours, with fruit, ice and splashes that behave like the real thing.',
    kind: '3d',
    seconds: 30,
  },
];

export const kindLabel: Record<FilmKind, string> = { designed: 'Designed film', '3d': '3D film' };

interface FilmPrice {
  kind: FilmKind;
  usd: number;
  text: string;
  when: string;
  /** Still in /films. */
  image: string;
  alt: string;
  cta: string;
}

/** The only place the prices live: the cards, the form and the page's JSON-LD read them. */
export const filmPrices: FilmPrice[] = [
  {
    kind: 'designed',
    usd: 1250,
    text: 'Your real screens, your words and one strong idea, drawn and set in motion.',
    when: 'Finished in 5 days.',
    image: 'card-designed',
    alt: 'A frame from a Tender film: a finished quote beside the words “A quote you can send”',
    cta: 'Start a designed film',
  },
  {
    kind: '3d',
    usd: 2500,
    text: 'A set or an object built and lit for your product, with a story of its own.',
    when: '3D takes longer to render, so you get the delivery date in writing before you pay.',
    image: 'card-3d',
    alt: 'A frame from the joshuasol film: a black watch with one lime green mark',
    cta: 'Start a 3D film',
  },
];

export const usd = (n: number) => `$${n.toLocaleString('en-US')}`;

export const filmIncludes: [title: string, text: string][] = [
  ['About 30 seconds', 'With music and sound.'],
  ['Landscape and vertical', 'One for X and YouTube, one for TikTok and Reels.'],
  ['Two rounds of changes', 'Send your notes, get a new cut. Twice.'],
  ['A launch kit', 'A caption, a time to post and 10 creators worth contacting.'],
];

export const filmDays: { day: number; title: string; text: string; alt: string }[] = [
  {
    day: 1,
    title: 'We use your product',
    text: 'You have paid and sent us a way in. We try everything, then agree with you what the film has to say.',
    alt: 'A pencil touching a button drawn on paper',
  },
  {
    day: 2,
    title: 'You approve the storyboard',
    text: 'You see the whole film as still pictures first. Changing a drawing is quick, so this is the time to be picky.',
    alt: 'The drawing pinned to a wall, half covered by notes',
  },
  {
    day: 4,
    title: 'You watch the first full cut',
    text: 'Tell us what to change. You have two rounds.',
    alt: 'Green paint filling the drawing until it becomes an app screen',
  },
  {
    day: 5,
    title: 'You get the final files',
    text: 'Landscape, vertical and the launch kit, ready to post.',
    alt: 'The finished app on a phone, with a message saying “Sam said yes”',
  },
];

const priceOf = (kind: FilmKind) => usd(filmPrices.find((p) => p.kind === kind)!.usd);

/** Price and time in short, for the FAQ, so it can't disagree with this page. */
export const filmFacts = {
  designed: priceOf('designed'),
  threeD: priceOf('3d'),
  days: filmDays[filmDays.length - 1].day,
};

export const filmFaqs: FaqItem[] = [
  {
    q: 'When do I pay?',
    a: 'Before we start, but only after we have looked at your product. You send the form, we reply, and if it is a good fit you get a payment link. If it isn’t, we tell you and you pay nothing.',
  },
  {
    q: 'Which film do I need?',
    a: 'If people understand your product once they see the screens, take the designed film. If it is hard to picture, or you want something people stop scrolling for, take the 3D one. If you are not sure, say so in the form and we will tell you which we would pick.',
  },
  {
    q: 'What do you need from me?',
    a: 'A way to use the product, your logo, and anything the film has to say. If the product isn’t public yet, a demo login or a screen recording works. The days start once you have paid and we have all of it.',
  },
  {
    q: 'What counts as a round of changes?',
    a: 'One list of notes from you, and one new cut from us. Put everything in the list, small things too.',
  },
];

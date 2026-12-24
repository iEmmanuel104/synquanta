let ready: Promise<boolean> | undefined;

/**
 * A page arrives with only the styles it can use (scripts/page-css.mjs). This adds the
 * site's whole stylesheet, once, and resolves when it is in place. main.tsx calls it when
 * the page has finished loading; anything that draws another page waits for it first.
 * Resolves false when it cannot be loaded; the next call tries again.
 */
export const siteCss = (): Promise<boolean> =>
  (ready ??= new Promise((done) => {
    const href = document.querySelector<HTMLMetaElement>('meta[name="site-css"]')?.content;
    if (!href) return done(true); // while developing, Vite adds the styles itself
    const sheet = document.createElement('link');
    sheet.rel = 'stylesheet';
    sheet.href = href;
    sheet.onload = () => done(true);
    sheet.onerror = () => {
      ready = undefined;
      sheet.remove();
      done(false);
    };
    document.head.append(sheet);
  }));

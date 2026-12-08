/**
 * Smartsupp live chat.
 *
 * The widget is ~200KB of third-party script plus a websocket, so it never
 * competes with the page itself: it loads only when a visitor opens the Quick
 * answers panel or a chat (see initSmartsupp below).
 *
 * Styling: the colour and position are set here. The button style, greeting,
 * operator name and avatar live in the Smartsupp dashboard (Settings > Chat
 * box), and the chat window itself is Smartsupp's iframe, so its font can't be
 * changed from the site.
 *
 * Smartsupp sets its own cookies and keeps chat transcripts; /privacy says so.
 * If you change what loads here, update that page in the same commit. Its
 * hosts are allowed in the CSP (security-headers.json).
 */

/** Public widget key. Not a secret: it is visible in the page source. */
const KEY = (import.meta.env.VITE_SMARTSUPP_KEY as string | undefined) ?? '6cfc83a68a08df02036a03db32ccc330521c305e';

type SmartsuppFn = ((...args: unknown[]) => void) & { _: unknown[][] };
type SmartsuppConfig = {
  key?: string;
  color?: string;
  offsetX?: number;
  offsetY?: number;
  orientation?: 'left' | 'right';
};

declare global {
  interface Window {
    _smartsupp?: SmartsuppConfig;
    smartsupp?: SmartsuppFn;
  }
}

let started = false;

const load = () => {
  if (started || !KEY) return;
  started = true;

  window._smartsupp = {
    ...(window._smartsupp ?? {}),
    key: KEY,
    color: '#1B4332', // --color-ink, the site's primary button colour
    offsetX: 20,
    offsetY: 20,
  };

  // Smartsupp's own queueing stub, from their install snippet.
  if (!window.smartsupp) {
    const stub = ((...args: unknown[]) => {
      stub._.push(args);
    }) as SmartsuppFn;
    stub._ = [];
    window.smartsupp = stub;
  }
  window.smartsupp('language', 'en');

  const s = document.createElement('script');
  s.type = 'text/javascript';
  s.async = true;
  s.src = 'https://www.smartsuppchat.com/loader.js?';
  document.head.appendChild(s);
  brandMessenger();
};

/*
 * Smartsupp signs its automatic messages with a stock bot icon, and the free
 * plan has no setting for it. Its messenger is a same-origin iframe on our
 * page, so a style rule there swaps the icon for our avatar. The frame can be
 * rebuilt, so the rule is re-added when it goes missing. Like askInChat this
 * relies on Smartsupp's internal test ids; if they change, the stock icon
 * simply shows again.
 */
const BRAND_STYLE_ID = 'sq-brand';
function brandMessenger() {
  const css = `[data-testid="avatarBot"]{background:#1B4332 url("${window.location.origin}/brand-kit/orbit-atom-avatar.svg?v=2") center/cover no-repeat!important;border-radius:999px!important;overflow:hidden}[data-testid="avatarBot"]>*{opacity:0!important}`;
  window.setInterval(() => {
    let doc: Document | null = null;
    try {
      doc = (document.getElementById('widgetMessengerFrame') as HTMLIFrameElement | null)?.contentDocument ?? null;
    } catch {
      return;
    }
    if (!doc?.head || doc.getElementById(BRAND_STYLE_ID)) return;
    const style = doc.createElement('style');
    style.id = BRAND_STYLE_ID;
    style.textContent = css;
    doc.head.appendChild(style);
  }, 1500);
}

/*
 * The site's own Quick answers widget (components/site/QuickAnswers.tsx) is
 * the chat entry point, so Smartsupp's launcher button stays hidden
 * (html:not(.sq-chat-live) #smartsupp-widget-container, in styles/quick-answers.css)
 * until a visitor actually opens a chat. From then on, for the rest of that
 * browser session, Smartsupp's own button shows so they can get back to the
 * conversation.
 */
const LIVE_KEY = 'sq-chat-live';
export const CHAT_LIVE_EVENT = 'sq-chat-live';

export function isChatLive() {
  if (typeof window === 'undefined') return false;
  try {
    return sessionStorage.getItem(LIVE_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * Load the widget script only when someone might chat: on start-up for a
 * session that already chatted, otherwise when the Quick answers panel opens
 * (preloadSmartsupp) or a chat is opened.
 */
export function initSmartsupp() {
  if (typeof window === 'undefined' || !KEY) return;
  if (isChatLive()) {
    document.documentElement.classList.add('sq-chat-live');
    load();
  }
}

/** Warm the widget up (script + websocket) without showing anything. */
export function preloadSmartsupp() {
  if (typeof window !== 'undefined') load();
}

/**
 * Open the chat and send `text` as the visitor's message.
 *
 * Smartsupp's own way to do this (smartsupp('chat:send')) is an Expert-plan
 * feature and does nothing on Free, so this types into the chat box the way a
 * visitor would: its messenger is a same-origin iframe on our page. These are
 * Smartsupp's internal test ids, not a public API. If they change, the text
 * stays typed (or the chat just opens) and the visitor sends it themselves.
 * Set window.__sqChatDry = true to type without sending (local testing).
 */
export function askInChat(text: string) {
  openSmartsupp();
  const started = Date.now();
  const tick = () => {
    const frame = document.getElementById('widgetMessengerFrame') as HTMLIFrameElement | null;
    let doc: Document | null = null;
    try {
      doc = frame?.contentDocument ?? null;
    } catch {
      return; // not same-origin any more: leave the chat open
    }
    const box = doc?.querySelector<HTMLTextAreaElement>('textarea[data-testid="textarea"]');
    if (!box || !frame?.contentWindow) {
      if (Date.now() - started < 10000) window.setTimeout(tick, 200);
      return;
    }
    const win = frame.contentWindow as Window & typeof globalThis;
    Object.getOwnPropertyDescriptor(win.HTMLTextAreaElement.prototype, 'value')?.set?.call(box, text);
    box.dispatchEvent(new win.Event('input', { bubbles: true }));
    if ((window as Window & { __sqChatDry?: boolean }).__sqChatDry) return;
    const send = (tries: number) => {
      const btn = doc?.querySelector<HTMLButtonElement>('button[data-testid="buttonSend"]');
      if (btn && btn.getAttribute('aria-disabled') !== 'true' && !btn.disabled) btn.click();
      else if (tries > 0) window.setTimeout(() => send(tries - 1), 150);
    };
    window.setTimeout(() => send(15), 150);
  };
  window.setTimeout(tick, 300);
}

/** Open the chat window (loads the widget first if it hasn't yet). */
export function openSmartsupp() {
  try {
    sessionStorage.setItem(LIVE_KEY, '1');
  } catch {
    /* storage blocked: the launcher shows for this page only */
  }
  document.documentElement.classList.add('sq-chat-live');
  window.dispatchEvent(new Event(CHAT_LIVE_EVENT));
  load();
  window.smartsupp?.('chat:open');
}

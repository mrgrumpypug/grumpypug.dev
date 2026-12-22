import { explicitLanguage } from './locale-match.mjs';
import { preferredLanguage, savedLanguage, saveLanguage } from './language-preference.mjs';

const toggles = document.querySelectorAll('[data-remember-language]');
function syncPreference() {
  const remember = Boolean(savedLanguage());
  for (const toggle of toggles) toggle.checked = remember;
}
for (const toggle of toggles) {
  toggle.addEventListener('change', () => {
    saveLanguage(toggle.checked ? document.documentElement.lang : undefined);
    syncPreference();
  });
}
for (const controls of document.querySelectorAll('[data-language-controls]')) {
  controls.hidden = false;
  controls.querySelector('button').addEventListener('click', () => {
    saveLanguage(undefined);
    syncPreference();
    const url = new URL(location.href);
    const prefix = url.pathname.split('/')[1];
    if (explicitLanguage(prefix)) url.pathname = url.pathname.slice(prefix.length + 1) || '/';
    if (url.href === location.href) location.reload();
    else location.assign(url.href);
  });
}
syncPreference();
window.addEventListener('pageshow', syncPreference);
window.addEventListener('focus', syncPreference);

// Language links are ordinary, crawlable links even without JavaScript.
const pickers = [...document.querySelectorAll('a[data-language]')];
function preserveAddress(link) {
  const url = new URL(link.href);
  if (url.origin !== location.origin) return;
  url.search = location.search;
  url.hash = location.hash;
  link.href = url.href;
}
for (const link of pickers) preserveAddress(link);
window.addEventListener('hashchange', () => pickers.forEach(preserveAddress));
window.addEventListener('pageshow', () => pickers.forEach(preserveAddress));
document.addEventListener('click', event => {
  const link = event.target instanceof Element ? event.target.closest('a[data-language]') : null;
  if (!link) return;
  preserveAddress(link);
  if (!event.defaultPrevented && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && savedLanguage()) {
    saveLanguage(link.dataset.language);
  }
});

// Respect an explicitly chosen URL. Use only a route actually offered by the page.
if (!document.querySelector('meta[http-equiv="refresh" i]') &&
    !explicitLanguage(location.pathname.split('/')[1])) {
  const preferred = preferredLanguage();
  const link = pickers.find(a => a.dataset.language === preferred);
  if (link && preferred !== 'en') {
    const url = new URL(link.href);
    const expected = '/' + preferred.toLowerCase() + location.pathname.replace(/\/?$/, '/');
    if (url.origin === location.origin && url.pathname === expected && url.href !== location.href) {
      location.replace(url.href);
    }
  }
}

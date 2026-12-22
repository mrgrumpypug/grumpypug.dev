import { explicitLanguage, matchLanguage } from './locale-match.mjs';

const cookieName = 'gp_language';
const lifetime = 180 * 24 * 60 * 60;

export function savedLanguage() {
  try {
    const value = document.cookie.split(/;\s*/).find(item => item.startsWith(cookieName + '='));
    return explicitLanguage(value?.slice(cookieName.length + 1));
  } catch {
    return undefined;
  }
}

export function preferredLanguage() {
  return savedLanguage() ?? matchLanguage(navigator.languages?.length ? navigator.languages : [navigator.language]);
}

// Only the production domain shares this preference. Preview hosts stay isolated.
export function saveLanguage(value) {
  const language = explicitLanguage(value);
  const domain = ['grumpypug.dev', 'genie3d.grumpypug.dev'].includes(location.hostname)
    ? '; Domain=grumpypug.dev' : '';
  try {
    document.cookie = `${cookieName}=${language ?? ''}; Path=/; Max-Age=${language ? lifetime : 0}; SameSite=Lax; Secure${domain}`;
  } catch { /* The language links still work when storage is disabled. */ }
}

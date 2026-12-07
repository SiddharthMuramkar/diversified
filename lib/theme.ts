// The theme lives on <html data-theme>. Dark is the default and is what the
// server renders. A visitor's choice is kept under this key.
export const THEME_KEY = 'diversify-theme';

export type Theme = 'dark' | 'light';

// The page background of each theme: --bg in app/globals.css, restated here
// because the browser's own chrome reads it from <meta name="theme-color">,
// which cannot read a CSS token. test/tokens.test.ts keeps the two in step.
export const THEME_COLORS: Record<Theme, string> = { dark: '#050e17', light: '#eef3f7' };

// Runs from <head>, before the first paint, so a saved light theme never
// flashes dark. Storage can be blocked; the page then stays dark.
//
// It also creates the page's one theme-color meta. React does not render that
// tag: a tag it rendered and this script then changed would be added a second
// time when the page hydrates. The theme toggle updates the same tag.
export const THEME_RESTORE_SCRIPT = `(function () {
  var theme = 'dark';
  try { if (localStorage.getItem('${THEME_KEY}') === 'light') theme = 'light'; } catch (error) {}
  if (theme === 'light') document.documentElement.dataset.theme = 'light';
  var meta = document.createElement('meta');
  meta.name = 'theme-color';
  meta.content = theme === 'light' ? '${THEME_COLORS.light}' : '${THEME_COLORS.dark}';
  document.head.appendChild(meta);
})();`;

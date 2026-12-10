// Tema: 'dark' (zadano) ili 'light'. Spremljeno u localStorage, primjenjuje se prije rendera.
export type Theme = 'dark' | 'light';
export const getTheme = (): Theme => (localStorage.getItem('theme') === 'light' ? 'light' : 'dark');
export function applyTheme(t: Theme = getTheme()) {
  document.documentElement.dataset.theme = t;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'light' ? '#FAFAFA' : '#050505');
}
export function setTheme(t: Theme) { localStorage.setItem('theme', t); applyTheme(t); }

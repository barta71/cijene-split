// iOS PWA (početni zaslon): Safari ponekad "skrati" visinu prozora (npr. nakon tipkovnice ili
// pri pokretanju) pa ispod tab bara ostane prazna traka. Ovdje: 1) prisilno ponovno mjerenje
// (sakrij/pokaži #root), 2) ako i dalje fali visine, tab bar ne dodaje još i "safe area" razmak.
const standalone = () =>
  (navigator as Navigator & { standalone?: boolean }).standalone === true ||
  matchMedia('(display-mode: standalone)').matches;

const fullH = () => (innerHeight > innerWidth ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height));

let maxH = 0;

function heal() {
  const root = document.getElementById('root');
  if (!root) return;
  const scrollers = Array.from(document.querySelectorAll<HTMLElement>('.scroller')).map((el) => [el, el.scrollTop] as const);
  root.style.display = 'none';
  void root.offsetHeight; // sinkroni reflow → WebKit ponovno izmjeri viewport
  root.style.display = '';
  for (const [el, t] of scrollers) el.scrollTop = t;
}

function measure() {
  maxH = Math.max(maxH, innerHeight);
  const gap = Math.max(0, fullH() - innerHeight);
  document.documentElement.style.setProperty('--vgap', `${gap}px`);
  document.documentElement.toggleAttribute('data-vshort', gap > 4);
}

function fix() {
  if (innerHeight < maxH - 4 || fullH() - innerHeight > 4) heal();
  measure();
}

export function initViewport() {
  if (!standalone()) return;
  document.documentElement.setAttribute('data-standalone', '');
  measure();
  const later = () => { setTimeout(fix, 150); setTimeout(fix, 600); };
  later();
  addEventListener('resize', measure);
  addEventListener('orientationchange', later);
  addEventListener('pageshow', later);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) later(); });
  document.addEventListener('focusout', (e) => {
    const t = e.target as HTMLElement | null;
    if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) later();
  });
}

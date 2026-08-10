/**
 * Keeps a project view's fixed chrome in sync with which surface is behind
 * it. The hero and fold are dark; the case study is light. `frameEl` gets
 * `data-chrome` toggled as `caseEl`'s top edge crosses under the fixed nav
 * zone, so `.pv-frame` — and everything inside it, including the wordmark
 * back-link — reads the surface it's actually sitting on.
 */

/** Roughly the height of the fixed top bar, in px. */
const NAV_ZONE = 90;

export function watchCaseChrome(
  scrollEl: HTMLElement | Window,
  caseEl: HTMLElement,
  frameEl: HTMLElement,
): () => void {
  let raf = 0;

  function update() {
    const dark = caseEl.getBoundingClientRect().top > NAV_ZONE;
    frameEl.dataset.chrome = dark ? 'dark' : 'light';
  }

  function onScroll() {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      update();
      raf = 0;
    });
  }

  scrollEl.addEventListener('scroll', onScroll, { passive: true });
  update();

  return () => {
    cancelAnimationFrame(raf);
    scrollEl.removeEventListener('scroll', onScroll);
  };
}

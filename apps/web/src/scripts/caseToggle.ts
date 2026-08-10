/**
 * Mounts the "tell me more" / "show less" control that collapses a
 * project's case study behind a single click. Shared between two contexts:
 * the gallery's SPA (`gallery.ts`, scrolling inside its own `viewEl`) and a
 * standalone `/work/<slug>/` page loaded directly — e.g. on refresh, where
 * there is no gallery script running at all. Both need the exact same
 * collapse/expand/scroll behavior, so it lives here once rather than being
 * reimplemented per context and drifting.
 */

function easeInOutQuad(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
}

/**
 * A deliberately slow, self-driven scroll — native `scrollIntoView({behavior:
 * 'smooth'})` picks its own (short) duration, which read as an abrupt jump
 * for a move this size. Tweening scroll position directly gives control over
 * pace, for either a scrolling container or the page itself.
 */
function animateScrollTo(
  getScrollTop: () => number,
  setScrollTop: (value: number) => void,
  target: number,
  duration: number,
): void {
  const start = getScrollTop();
  const change = target - start;
  if (change === 0) return;
  const startTime = performance.now();
  function tick(now: number) {
    const t = Math.min(1, (now - startTime) / duration);
    setScrollTop(start + change * easeInOutQuad(t));
    if (t < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

/**
 * @param view The project view root (`[data-project-view]`).
 * @param accent The project's accent color, for the button's `--pv-accent`.
 * @param scrollContainer The element that scrolls — the gallery's `viewEl`,
 *   or `null` to scroll the page itself (the standalone page has no such
 *   wrapper; the document scrolls).
 */
export function mountCaseToggle(
  view: Element,
  accent: string,
  scrollContainer: HTMLElement | null,
): void {
  const collapse = view.querySelector<HTMLElement>('[data-case-collapse]');
  const slot = view.querySelector<HTMLElement>('[data-fold-actions]');
  if (!collapse || !slot) return;
  // Guards against the same view being mounted twice — e.g. if this ever
  // runs alongside the gallery's own mount for the same live DOM node.
  if (slot.querySelector('[data-case-toggle]')) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  collapse.dataset.collapsed = 'true';
  // `view` can be cached and reused across repeat opens of the same project
  // in the gallery — without this, every reopen would append another button
  // into the same slot instead of replacing the last one.
  slot.replaceChildren();

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'pv-case-toggle';
  button.dataset.caseToggle = '';
  button.textContent = 'tell me more ↓';
  button.style.setProperty('--pv-accent', accent);
  button.setAttribute('aria-expanded', 'false');
  slot.appendChild(button);

  const getScrollTop = () => (scrollContainer ? scrollContainer.scrollTop : window.scrollY);
  const setScrollTop = (value: number) => {
    if (scrollContainer) scrollContainer.scrollTop = value;
    else window.scrollTo(0, value);
  };

  button.addEventListener('click', () => {
    const opening = collapse.dataset.collapsed === 'true';
    collapse.dataset.collapsed = String(!opening);
    button.setAttribute('aria-expanded', String(opening));
    button.textContent = opening ? 'show less ↑' : 'tell me more ↓';
    if (opening) {
      // Collapsing/expanding only changes `collapse`'s own height (the grid
      // row goes 0fr → 1fr) — it never moves collapse's *top* offset in the
      // flow, since nothing above it changes size. So the scroll target is
      // known immediately; no need to wait for that transition to finish
      // before measuring it, which just reads as a stall.
      const target = getScrollTop() + collapse.getBoundingClientRect().top;
      if (reduceMotion) setScrollTop(target);
      else animateScrollTo(getScrollTop, setScrollTop, target, 900);
    }
  });
}

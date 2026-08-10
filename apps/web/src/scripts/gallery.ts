import { watchCaseChrome } from '~/lib/caseChrome';
import { ForceGraph, type ForceLink, type ForceNode } from '~/lib/forceGraph';
import type { GalleryProject, GalleryScreensNode } from '~/lib/gallery-types';

const CIRCLE_MS = 620;
const TRANSITION =
  'width 0.6s cubic-bezier(.4,0,.2,1), height 0.6s cubic-bezier(.4,0,.2,1), top 0.6s cubic-bezier(.4,0,.2,1), left 0.6s cubic-bezier(.4,0,.2,1), background-color 0.6s ease, border-radius 0.6s cubic-bezier(.4,0,.2,1)';

/** Hero dark. A project's circle drains to this as it finishes covering the viewport. */
const HERO_BG = '#12151C';
/** The screens reading surface — same light as `--color-pv-cs-bg`. A screens node's
 * circle drains to this instead, since that page never has a dark hero. */
const SCREENS_BG = '#F2F0EA';
/** Fixed ink used by every diamond node, standing in for a per-project accent
 * screens sets don't have. */
const SCREENS_ACCENT = '#40342C';

/**
 * Fetches a page and returns one element out of it, ready to inject.
 * Nothing about a project or screens set is duplicated into the home page's
 * payload — this is the same HTML a visitor would get by following the link.
 */
function fetchView(
  href: string,
  selector: string,
  cache: Map<string, Promise<Element | null>>,
): Promise<Element | null> {
  const cached = cache.get(href);
  if (cached) return cached;

  const pending = fetch(href)
    .then((res) => (res.ok ? res.text() : Promise.reject(new Error(`HTTP ${res.status}`))))
    .then((html) => {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      return doc.querySelector(selector);
    })
    .catch(() => null);

  cache.set(href, pending);
  return pending;
}

function easeInOutQuad(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
}

/**
 * A deliberately slow, self-driven scroll — native `scrollIntoView({behavior:
 * 'smooth'})` picks its own (short) duration, which read as an abrupt jump
 * for a move this size. Tweening scrollTop directly gives control over pace.
 *
 * `container` is a `scroll-snap-type` container (hero/fold/fold-actions are
 * all snap points, so the case study is reachable at all — see
 * project-view.css). Suspended for the duration of the tween, and *not*
 * restored the moment it ends: fold-actions' own snap point sits ~106px
 * above where we're scrolling to (the case study itself), so re-enabling
 * snapping right away has the browser "correct" our landing spot straight
 * back toward it — visible as the view sliding down then hitching back up.
 * Snapping only needs to govern where a *visitor's* scroll gesture comes to
 * rest, so it's restored on their next actual scroll input instead.
 */
function animateScroll(container: HTMLElement, target: number, duration: number): void {
  const start = container.scrollTop;
  const change = target - start;
  if (change === 0) return;
  const previousSnapType = container.style.scrollSnapType;
  container.style.scrollSnapType = 'none';
  const restoreSnap = () => {
    container.style.scrollSnapType = previousSnapType;
  };
  container.addEventListener('wheel', restoreSnap, { once: true, passive: true });
  container.addEventListener('touchstart', restoreSnap, { once: true, passive: true });
  container.addEventListener('keydown', restoreSnap, { once: true, passive: true });
  const startTime = performance.now();
  function tick(now: number) {
    const t = Math.min(1, (now - startTime) / duration);
    container.scrollTop = start + change * easeInOutQuad(t);
    if (t < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

const projectViewCache = new Map<string, Promise<Element | null>>();
const screensViewCache = new Map<string, Promise<Element | null>>();
const loadProjectView = (href: string) => fetchView(href, '[data-project-view]', projectViewCache);
const loadScreensView = (href: string) => fetchView(href, '[data-screens-view]', screensViewCache);

export function initGallery(
  root: HTMLElement,
  projects: GalleryProject[],
  screens: GalleryScreensNode[],
): void {
  const svg = root.querySelector<SVGSVGElement>('[data-pv-svg]');
  const nodesLayer = root.querySelector<HTMLElement>('[data-pv-nodes]');
  const galleryLayer = root.querySelector<HTMLElement>('[data-pv-gallery]');
  const circle = root.querySelector<HTMLElement>('[data-pv-circle]');
  const projectView = root.querySelector<HTMLElement>('[data-pv-project-view]');
  const frame = document.querySelector<HTMLElement>('.pv-frame');
  const topRight = document.querySelector<HTMLElement>('[data-chrome-topright]');
  const brandHome = document.querySelector<HTMLAnchorElement>('[data-brand-home]');
  if (
    !svg ||
    !nodesLayer ||
    !galleryLayer ||
    !circle ||
    !projectView ||
    !frame ||
    !topRight ||
    !brandHome
  )
    return;

  // Re-bind to consts: the type is fixed as non-null at this narrowed point,
  // so the closures below can use them without repeating the null check.
  const circleEl = circle;
  const viewEl = projectView;
  const galleryEl = galleryLayer;
  const frameEl = frame;
  const topRightEl = topRight;
  const brandHomeEl = brandHome;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const originalTopRight = topRightEl.textContent ?? '';

  // --- Force layout -------------------------------------------------------
  const skillNames = [...new Set(projects.flatMap((p) => p.skills))];
  const width = window.innerWidth;
  const height = window.innerHeight;

  const forceNodes: ForceNode[] = [
    ...projects.map((p) => ({
      id: p.id,
      kind: 'project' as const,
      radius: 80,
      x: width * 0.52 + (Math.random() - 0.5) * 40,
      y: height * 0.5 + (Math.random() - 0.5) * 40,
      vx: 0,
      vy: 0,
    })),
    ...skillNames.map((name) => ({
      id: name,
      kind: 'skill' as const,
      radius: 24,
      x: width * 0.52 + (Math.random() - 0.5) * 200,
      y: height * 0.5 + (Math.random() - 0.5) * 200,
      vx: 0,
      vy: 0,
    })),
    ...screens.map((s) => ({
      id: s.id,
      kind: 'screens' as const,
      radius: 85,
      x: width * 0.52 + (Math.random() - 0.5) * 200,
      y: height * 0.5 + (Math.random() - 0.5) * 200,
      vx: 0,
      vy: 0,
    })),
  ];
  const forceLinks: ForceLink[] = [
    ...projects.flatMap((p) => p.skills.map((s) => ({ source: p.id, target: s }))),
    ...screens
      .filter((s) => s.anchorId)
      .map((s) => ({ source: s.anchorId as string, target: s.id })),
  ];

  const sim = new ForceGraph(forceNodes, forceLinks, {
    width,
    height,
    centerX: 0.52,
    centerY: 0.5,
  });
  sim.warmUp(150);

  const nodeById = new Map(forceNodes.map((n) => [n.id, n]));

  // Project and screens nodes are real <a> elements already in the DOM; the
  // skill nodes and edges are decoration this script owns outright.
  const projectEls = new Map<string, HTMLElement>();
  nodesLayer.querySelectorAll<HTMLElement>('[data-pv-node]').forEach((el) => {
    const id = el.dataset.pvNode;
    if (id) projectEls.set(id, el);
  });

  const screensEls = new Map<string, HTMLElement>();
  nodesLayer.querySelectorAll<HTMLElement>('[data-pv-screens-node]').forEach((el) => {
    const id = el.dataset.pvScreensNode;
    if (id) screensEls.set(id, el);
  });

  const skillLineEls: SVGLineElement[] = [];
  const skillNodeEls: SVGCircleElement[] = [];
  const skillTextEls: SVGTextElement[] = [];
  const ns = 'http://www.w3.org/2000/svg';
  for (const _link of forceLinks) {
    const line = document.createElementNS(ns, 'line');
    line.setAttribute('stroke', 'rgba(31,35,31,0.09)');
    line.setAttribute('stroke-width', '1');
    svg.appendChild(line);
    skillLineEls.push(line);
  }
  for (const name of skillNames) {
    const dot = document.createElementNS(ns, 'circle');
    dot.setAttribute('r', '3');
    dot.setAttribute('fill', 'rgba(31,35,31,0.18)');
    svg.appendChild(dot);
    skillNodeEls.push(dot);
    const text = document.createElementNS(ns, 'text');
    text.setAttribute('dx', '8');
    text.setAttribute('dy', '3');
    text.setAttribute('font-family', "'JetBrains Mono',monospace");
    text.setAttribute('font-size', '9');
    text.setAttribute('fill', 'rgba(31,35,31,0.32)');
    text.setAttribute('letter-spacing', '0.04em');
    text.textContent = name;
    svg.appendChild(text);
    skillTextEls.push(text);
  }

  function paint() {
    projects.forEach((p) => {
      const node = nodeById.get(p.id);
      const el = projectEls.get(p.id);
      if (!node || !el) return;
      el.style.left = `${node.x}px`;
      el.style.top = `${node.y}px`;
    });
    screens.forEach((s) => {
      const node = nodeById.get(s.id);
      const el = screensEls.get(s.id);
      if (!node || !el) return;
      el.style.left = `${node.x}px`;
      el.style.top = `${node.y}px`;
    });
    forceLinks.forEach((link, i) => {
      const source = nodeById.get(link.source);
      const target = nodeById.get(link.target);
      const line = skillLineEls[i];
      if (!source || !target || !line) return;
      line.setAttribute('x1', String(source.x));
      line.setAttribute('y1', String(source.y));
      line.setAttribute('x2', String(target.x));
      line.setAttribute('y2', String(target.y));
    });
    skillNames.forEach((name, i) => {
      const node = nodeById.get(name);
      const dot = skillNodeEls[i];
      const text = skillTextEls[i];
      if (!node || !dot || !text) return;
      dot.setAttribute('cx', String(node.x));
      dot.setAttribute('cy', String(node.y));
      text.setAttribute('x', String(node.x));
      text.setAttribute('y', String(node.y));
    });
  }

  // Switches the nodes from their no-JS flow layout to graph coordinates.
  // Set only now that `paint()` has given every node a real position.
  paint();
  nodesLayer.dataset.laidOut = '';
  requestAnimationFrame(() => {
    nodesLayer.style.opacity = '1';
  });

  let rafId = 0;
  function step() {
    const alive = sim.tick();
    paint();
    rafId = alive ? requestAnimationFrame(step) : 0;
  }
  rafId = requestAnimationFrame(step);

  window.addEventListener(
    'resize',
    () => {
      // Cheap re-settle rather than a full re-layout.
      sim.alpha = Math.max(sim.alpha, 0.3);
      if (!rafId) rafId = requestAnimationFrame(step);
    },
    { passive: true },
  );

  // --- Opening a node -------------------------------------------------------
  // Both a project and a screens node open the same way: a shape grows from
  // the clicked node to cover the viewport, draining from that node's own
  // color to the surface color of the page underneath, which is then
  // revealed in place. Only the target surface (dark hero vs. light screens
  // page), the starting shape (a project's dot is already a circle; a
  // screens node is a diamond, so *that* one un-rounds into a circle as it
  // grows — a circle snapping out of a diamond's corners looked wrong), and
  // a couple of project-only extras (the case-study toggle) differ.
  let lastOrigin: { cx: number; cy: number } | null = null;
  let lastAccent = HERO_BG;
  let lastBorderRadius = '50%';
  let open: { kind: 'project' | 'screens'; id: string } | null = null;
  let stopCaseChrome: (() => void) | null = null;

  function applyChrome(dark: boolean) {
    frameEl.dataset.chrome = dark ? 'dark' : 'light';
  }

  function setChrome(dark: boolean, label: string) {
    applyChrome(dark);
    topRightEl.textContent = label;
  }

  /** While a project/screens view is open in-place, the wordmark's plain
   * `href="/"` would force a full reload — it needs to trigger the same
   * animated reverse (`onBack`) the SPA flow uses everywhere else instead.
   * Clearing the override on close lets it fall back to being a normal link
   * again, which is also what visitors without JS get from the start.
   *
   * Also mirrors the `data-back` state PageFrame sets statically for
   * standalone project/screens pages, so the leading arrow and "back to
   * selected work" accessible name show up here too — the gallery is the
   * one page where that state can only ever be known at runtime. */
  function setBackHandler(onBack: (() => void) | null) {
    brandHomeEl.onclick = onBack
      ? (event) => {
          event.preventDefault();
          onBack();
        }
      : null;
    if (onBack) {
      brandHomeEl.dataset.back = '';
      brandHomeEl.setAttribute('aria-label', 'Tim Major — back to selected work');
    } else {
      delete brandHomeEl.dataset.back;
      brandHomeEl.setAttribute('aria-label', 'Tim Major — home');
    }
  }

  function animateCircleOpen(
    originEl: HTMLElement,
    startColor: string,
    endColor: string,
    shape: 'circle' | 'diamond' = 'circle',
  ) {
    // A diamond is a square rotated 45°: measuring the rotated element's own
    // box (offsetWidth/Height, unaffected by the CSS transform) gives its
    // true 16×16 footprint, while its bounding rect still centers correctly
    // since the rotation is about that same center.
    const shapeEl =
      shape === 'diamond'
        ? (originEl.querySelector<HTMLElement>('.pv-screens-diamond') ?? originEl)
        : originEl;
    const rect = shapeEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const startW = shape === 'diamond' ? shapeEl.offsetWidth : rect.width;
    const startH = shape === 'diamond' ? shapeEl.offsetHeight : rect.height;
    lastOrigin = { cx, cy };
    lastAccent = startColor;
    lastBorderRadius = shape === 'diamond' ? '0%' : '50%';

    galleryEl.style.opacity = '0';
    galleryEl.style.pointerEvents = 'none';

    if (reduceMotion) {
      circleEl.style.transition = 'none';
      circleEl.style.opacity = '0';
      return;
    }

    const dist = Math.max(
      Math.hypot(cx, cy),
      Math.hypot(window.innerWidth - cx, cy),
      Math.hypot(cx, window.innerHeight - cy),
      Math.hypot(window.innerWidth - cx, window.innerHeight - cy),
    );
    const finalSize = dist * 2.1;

    // Snap to the clicked node's own shape, size, and position, then grow
    // from it. The 45° rotation (diamonds only) stays fixed throughout —
    // once border-radius reaches 50% a rotated circle looks identical to an
    // unrotated one, so there's nothing to un-rotate.
    circleEl.style.transition = 'none';
    circleEl.style.opacity = '1';
    circleEl.style.transform = shape === 'diamond' ? 'rotate(45deg)' : 'none';
    circleEl.style.borderRadius = lastBorderRadius;
    circleEl.style.width = `${startW}px`;
    circleEl.style.height = `${startH}px`;
    circleEl.style.left = `${cx - startW / 2}px`;
    circleEl.style.top = `${cy - startH / 2}px`;
    circleEl.style.background = startColor;

    requestAnimationFrame(() => {
      circleEl.style.transition = TRANSITION;
      requestAnimationFrame(() => {
        circleEl.style.borderRadius = '50%';
        circleEl.style.width = `${finalSize}px`;
        circleEl.style.height = `${finalSize}px`;
        circleEl.style.left = `${cx - finalSize / 2}px`;
        circleEl.style.top = `${cy - finalSize / 2}px`;
        circleEl.style.background = endColor;
      });
    });
  }

  function animateCircleClose() {
    if (reduceMotion) {
      circleEl.style.opacity = '0';
      return;
    }
    const origin = lastOrigin;
    if (!origin) return;
    requestAnimationFrame(() => {
      circleEl.style.transition = TRANSITION;
      circleEl.style.opacity = '1';
      circleEl.style.borderRadius = lastBorderRadius;
      circleEl.style.width = '0px';
      circleEl.style.height = '0px';
      circleEl.style.left = `${origin.cx}px`;
      circleEl.style.top = `${origin.cy}px`;
      circleEl.style.background = lastAccent;
    });
    window.setTimeout(() => {
      circleEl.style.opacity = '0';
    }, CIRCLE_MS);
  }

  function reopenGallery() {
    galleryEl.style.opacity = '1';
    galleryEl.style.pointerEvents = 'auto';
    setChrome(false, originalTopRight);
    history.pushState({}, '', '/');
    document.title = 'Tim Major — Design Engineer';
    animateCircleClose();
    if (!rafId) rafId = requestAnimationFrame(step);
  }

  // --- Project nodes: circle → dark hero → case study ----------------------

  /**
   * Restores the designed reveal on this surface: the case study starts
   * collapsed behind a "tell me more" control, which the standalone page
   * has no need for.
   */
  function mountCaseToggle(view: Element, accent: string) {
    const collapse = view.querySelector<HTMLElement>('[data-case-collapse]');
    const slot = view.querySelector<HTMLElement>('[data-fold-actions]');
    if (!collapse || !slot) return;

    collapse.dataset.collapsed = 'true';
    // `view` is cached and reused across repeat opens of the same project
    // (see fetchView) — without this, every reopen appended another button
    // into the same slot instead of replacing the last one.
    slot.replaceChildren();

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'pv-case-toggle';
    button.textContent = 'tell me more →';
    button.style.setProperty('--pv-accent', accent);
    button.setAttribute('aria-expanded', 'false');
    slot.appendChild(button);

    button.addEventListener('click', () => {
      const opening = collapse.dataset.collapsed === 'true';
      collapse.dataset.collapsed = String(!opening);
      button.setAttribute('aria-expanded', String(opening));
      button.textContent = opening ? 'show less ←' : 'tell me more →';
      if (opening) {
        // Collapsing/expanding only changes `collapse`'s own height (the
        // grid row goes 0fr → 1fr) — it never moves collapse's *top* offset
        // in the flow, since nothing above it changes size. So the scroll
        // target is known immediately; no need to wait for that transition
        // to finish before measuring it, which just reads as a stall.
        const target = viewEl.scrollTop + collapse.getBoundingClientRect().top;
        if (reduceMotion) viewEl.scrollTop = target;
        else animateScroll(viewEl, target, 900);
      }
    });
  }

  function showProjectView(project: GalleryProject, view: Element) {
    viewEl.style.background = '';
    viewEl.replaceChildren();
    viewEl.appendChild(view);
    mountCaseToggle(view, project.accent);

    viewEl.style.display = 'block';
    viewEl.scrollTop = 0;
    requestAnimationFrame(() => {
      viewEl.style.opacity = '1';
    });

    setChrome(true, project.name);
    setBackHandler(closeProject);

    // The hero/fold are dark and the case study is light; the fixed chrome
    // (the wordmark included, since it lives inside .pv-frame) rides over
    // both as the visitor scrolls, so it needs to flip with the surface
    // underneath rather than staying pinned dark.
    stopCaseChrome?.();
    const caseEl = view.querySelector<HTMLElement>('.pv-case');
    stopCaseChrome = caseEl ? watchCaseChrome(viewEl, caseEl, frameEl) : null;
    history.pushState({ pv: project.id }, '', project.href);
    document.title = `${project.name} — Tim Major`;
    brandHomeEl.focus();
  }

  async function openProject(project: GalleryProject, originEl: HTMLElement) {
    if (open?.id === project.id) return;
    open = { kind: 'project', id: project.id };
    cancelAnimationFrame(rafId);
    rafId = 0;

    // Kick the fetch off alongside the animation: by the time the circle has
    // covered the viewport the markup is almost always already here.
    const viewPromise = loadProjectView(project.href);
    animateCircleOpen(originEl, project.accent, HERO_BG);

    const [view] = await Promise.all([
      viewPromise,
      reduceMotion ? Promise.resolve() : new Promise((r) => setTimeout(r, CIRCLE_MS)),
    ]);

    // The click already changed the page; a failed fetch should still take
    // the visitor to the project rather than stranding them behind a circle.
    if (!view) {
      window.location.href = project.href;
      return;
    }
    if (open?.id !== project.id) return; // closed while loading

    showProjectView(project, view);
  }

  function closeProject() {
    open = null;
    stopCaseChrome?.();
    stopCaseChrome = null;
    setBackHandler(null);
    viewEl.style.opacity = '0';
    window.setTimeout(() => {
      viewEl.style.display = 'none';
      viewEl.replaceChildren();
    }, 350);
    reopenGallery();
  }

  // --- Screens nodes: circle → screens page ---------------------------------

  function showScreensView(node: GalleryScreensNode, view: Element) {
    viewEl.style.background = SCREENS_BG;
    viewEl.replaceChildren();
    viewEl.appendChild(view);

    viewEl.style.display = 'block';
    viewEl.scrollTop = 0;
    requestAnimationFrame(() => {
      viewEl.style.opacity = '1';
    });

    setChrome(false, node.name);
    setBackHandler(closeScreens);
    history.pushState({ pv: node.id }, '', node.href);
    document.title = `${node.name} — Tim Major`;
    brandHomeEl.focus();
  }

  async function openScreens(node: GalleryScreensNode, originEl: HTMLElement) {
    if (open?.id === node.id) return;
    open = { kind: 'screens', id: node.id };
    cancelAnimationFrame(rafId);
    rafId = 0;

    const viewPromise = loadScreensView(node.href);
    animateCircleOpen(originEl, SCREENS_ACCENT, SCREENS_BG, 'diamond');

    const [view] = await Promise.all([
      viewPromise,
      reduceMotion ? Promise.resolve() : new Promise((r) => setTimeout(r, CIRCLE_MS)),
    ]);

    if (!view) {
      window.location.href = node.href;
      return;
    }
    if (open?.id !== node.id) return; // closed while loading

    showScreensView(node, view);
  }

  function closeScreens() {
    open = null;
    stopCaseChrome?.();
    stopCaseChrome = null;
    setBackHandler(null);
    viewEl.style.opacity = '0';
    window.setTimeout(() => {
      viewEl.style.display = 'none';
      viewEl.style.background = '';
      viewEl.replaceChildren();
    }, 350);
    reopenGallery();
  }

  // --- Wiring ----------------------------------------------------------------

  projects.forEach((p) => {
    const el = projectEls.get(p.id);
    if (!el) return;

    // Warm the fetch on intent, so the markup is usually resident before the
    // click even happens.
    const prefetch = () => void loadProjectView(p.href);
    el.addEventListener('pointerenter', prefetch, { once: true });
    el.addEventListener('focus', prefetch, { once: true });

    el.addEventListener('click', (event) => {
      // Modified and non-primary clicks keep their normal link behaviour.
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      event.preventDefault();
      void openProject(p, el);
    });
  });

  screens.forEach((s) => {
    const el = screensEls.get(s.id);
    if (!el) return;

    const prefetch = () => void loadScreensView(s.href);
    el.addEventListener('pointerenter', prefetch, { once: true });
    el.addEventListener('focus', prefetch, { once: true });

    el.addEventListener('click', (event) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      event.preventDefault();
      void openScreens(s, el);
    });
  });

  window.addEventListener('popstate', () => {
    if (window.location.pathname !== '/' || !open) return;
    if (open.kind === 'project') closeProject();
    else closeScreens();
  });
}

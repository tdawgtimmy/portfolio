import { ForceGraph, type ForceLink, type ForceNode } from '~/lib/forceGraph';
import type { GalleryProject, GalleryScreensNode } from '~/lib/gallery-types';

const CIRCLE_MS = 620;
const TRANSITION =
  'width 0.6s cubic-bezier(.4,0,.2,1), height 0.6s cubic-bezier(.4,0,.2,1), top 0.6s cubic-bezier(.4,0,.2,1), left 0.6s cubic-bezier(.4,0,.2,1), background-color 0.6s ease';

/** Hero dark. The circle drains to this as it finishes covering the viewport. */
const HERO_BG = '#12151C';

/**
 * Fetches a project's own page and returns its server-rendered view element,
 * ready to inject. Nothing about a project is duplicated into the home page's
 * payload — this is the same HTML a visitor would get by following the link.
 */
const viewCache = new Map<string, Promise<Element | null>>();

function loadProjectView(href: string): Promise<Element | null> {
  const cached = viewCache.get(href);
  if (cached) return cached;

  const pending = fetch(href)
    .then((res) => (res.ok ? res.text() : Promise.reject(new Error(`HTTP ${res.status}`))))
    .then((html) => {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      return doc.querySelector('[data-project-view]');
    })
    .catch(() => null);

  viewCache.set(href, pending);
  return pending;
}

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
  if (!svg || !nodesLayer || !galleryLayer || !circle || !projectView || !frame || !topRight)
    return;

  // Re-bind to consts: the type is fixed as non-null at this narrowed point,
  // so the closures below can use them without repeating the null check.
  const circleEl = circle;
  const viewEl = projectView;
  const galleryEl = galleryLayer;
  const frameEl = frame;
  const topRightEl = topRight;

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
      radius: 112,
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
      radius: 70,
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

  // Project nodes are real <a> elements already in the DOM; the skill nodes
  // and edges are decoration this script owns outright.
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

  // --- Opening a project --------------------------------------------------
  let lastOrigin: { cx: number; cy: number } | null = null;
  let lastAccent = HERO_BG;
  let openId: string | null = null;

  function setChrome(dark: boolean, label: string) {
    frameEl.dataset.chrome = dark ? 'dark' : 'light';
    topRightEl.textContent = label;
  }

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
        window.setTimeout(() => {
          collapse.scrollIntoView({
            behavior: reduceMotion ? 'auto' : 'smooth',
            block: 'start',
          });
        }, 60);
      }
    });
  }

  function showProjectView(project: GalleryProject, view: Element) {
    viewEl.replaceChildren();

    const back = document.createElement('button');
    back.type = 'button';
    back.className = 'pv-back';
    back.textContent = '← all projects';
    back.addEventListener('click', () => closeProject());
    viewEl.appendChild(back);

    viewEl.appendChild(view);
    mountCaseToggle(view, project.accent);

    viewEl.style.display = 'block';
    viewEl.scrollTop = 0;
    requestAnimationFrame(() => {
      viewEl.style.opacity = '1';
    });

    setChrome(true, project.name);
    history.pushState({ pv: project.id }, '', project.href);
    document.title = `${project.name} — Tim Major`;
    back.focus();
  }

  async function openProject(project: GalleryProject, originEl: HTMLElement) {
    if (openId === project.id) return;
    openId = project.id;
    cancelAnimationFrame(rafId);
    rafId = 0;

    // Kick the fetch off alongside the animation: by the time the circle has
    // covered the viewport the markup is almost always already here.
    const viewPromise = loadProjectView(project.href);

    const rect = originEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    lastOrigin = { cx, cy };
    lastAccent = project.accent;

    galleryEl.style.opacity = '0';
    galleryEl.style.pointerEvents = 'none';

    if (reduceMotion) {
      circleEl.style.transition = 'none';
      circleEl.style.opacity = '0';
    } else {
      const dist = Math.max(
        Math.hypot(cx, cy),
        Math.hypot(window.innerWidth - cx, cy),
        Math.hypot(cx, window.innerHeight - cy),
        Math.hypot(window.innerWidth - cx, window.innerHeight - cy),
      );
      const finalSize = dist * 2.1;

      // Snap to the clicked node's own position and size, then grow from it.
      circleEl.style.transition = 'none';
      circleEl.style.opacity = '1';
      circleEl.style.width = `${rect.width}px`;
      circleEl.style.height = `${rect.height}px`;
      circleEl.style.left = `${cx - rect.width / 2}px`;
      circleEl.style.top = `${cy - rect.height / 2}px`;
      circleEl.style.background = project.accent;

      requestAnimationFrame(() => {
        circleEl.style.transition = TRANSITION;
        requestAnimationFrame(() => {
          circleEl.style.width = `${finalSize}px`;
          circleEl.style.height = `${finalSize}px`;
          circleEl.style.left = `${cx - finalSize / 2}px`;
          circleEl.style.top = `${cy - finalSize / 2}px`;
          circleEl.style.background = HERO_BG;
        });
      });
    }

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
    if (openId !== project.id) return; // closed while loading

    showProjectView(project, view);
  }

  function closeProject() {
    openId = null;
    viewEl.style.opacity = '0';
    window.setTimeout(() => {
      viewEl.style.display = 'none';
      viewEl.replaceChildren();
    }, 350);

    galleryEl.style.opacity = '1';
    galleryEl.style.pointerEvents = 'auto';
    setChrome(false, originalTopRight);
    history.pushState({}, '', '/');
    document.title = 'Tim Major — Design Engineer';

    if (reduceMotion) {
      circleEl.style.opacity = '0';
    } else if (lastOrigin) {
      const origin = lastOrigin;
      requestAnimationFrame(() => {
        circleEl.style.transition = TRANSITION;
        circleEl.style.opacity = '1';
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

    if (!rafId) rafId = requestAnimationFrame(step);
  }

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

  window.addEventListener('popstate', () => {
    if (window.location.pathname === '/' && openId) closeProject();
  });
}

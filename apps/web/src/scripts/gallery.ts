import { site } from '~/config';
import { watchCaseChrome } from '~/lib/caseChrome';
import { ForceGraph, type ForceLink, type ForceNode } from '~/lib/forceGraph';
import type {
  GalleryKind,
  GalleryProject,
  GalleryPublication,
  GalleryScreensNode,
} from '~/lib/gallery-types';
import { mountCaseToggle } from '~/scripts/caseToggle';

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
/** Same light reading surface as a screens set — a publication's abstract
 * and PDF preview have no dark hero either. */
const PUBLICATION_BG = SCREENS_BG;
/** Fixed ink used by every publication's square node. */
const PUBLICATION_ACCENT = '#2F4A3F';

/** Below this width, the force-directed graph (tuned for desktop node sizes
 * and link distances) has nowhere to actually put anything — nodes and
 * labels just overlap. So below it the graph sim never runs at all and the
 * list is the only view, with no toggle. Matches the inline script in
 * Gallery.astro, which has to decide the same thing before first paint. */
const STATIC_LAYOUT_QUERY = '(max-width: 640px)';

/** Remembers the chosen view for the tab, so coming back from another page
 * lands on the same one. Read by the inline script in Gallery.astro. */
const VIEW_STORAGE_KEY = 'pv-view';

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

const projectViewCache = new Map<string, Promise<Element | null>>();
const screensViewCache = new Map<string, Promise<Element | null>>();
const publicationViewCache = new Map<string, Promise<Element | null>>();
const loadProjectView = (href: string) => fetchView(href, '[data-project-view]', projectViewCache);
const loadScreensView = (href: string) => fetchView(href, '[data-screens-view]', screensViewCache);
const loadPublicationView = (href: string) =>
  fetchView(href, '[data-publication-view]', publicationViewCache);

export function initGallery(
  root: HTMLElement,
  projects: GalleryProject[],
  screens: GalleryScreensNode[],
  publications: GalleryPublication[],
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
  const svgEl = svg;
  const nodesLayerEl = nodesLayer;
  const circleEl = circle;
  const viewEl = projectView;
  const galleryEl = galleryLayer;
  const frameEl = frame;
  const topRightEl = topRight;
  const brandHomeEl = brandHome;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const originalTopRight = topRightEl.textContent ?? '';

  // --- Force layout -------------------------------------------------------
  // A screens set can share its id with the project it anchors to (see
  // `anchorId` in gallery-types.ts) — namespacing every force-node id by
  // kind keeps that pair as two distinct simulated nodes instead of one
  // overwriting the other in `nodeById` and the two rendering on top of
  // each other.
  const projectNodeId = (id: string) => `project:${id}`;
  const screensNodeId = (id: string) => `screens:${id}`;
  const publicationNodeId = (id: string) => `publication:${id}`;
  const skillNodeId = (name: string) => `skill:${name}`;

  // Project, screens, and publication nodes are real <a> elements already in
  // the DOM — needed for click wiring and hover highlighting below whether
  // or not the force graph itself ends up running.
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

  const publicationEls = new Map<string, HTMLElement>();
  nodesLayer.querySelectorAll<HTMLElement>('[data-pv-pub-node]').forEach((el) => {
    const id = el.dataset.pvPubNode;
    if (id) publicationEls.set(id, el);
  });

  // A node dragged (rather than merely clicked) shouldn't also open — set
  // right before the pointerup that ends a drag, and consumed by that same
  // element's click handler, which fires immediately after. Stays empty
  // below the mobile breakpoint, where nothing is draggable.
  const justDragged = new Set<string>();

  let rafId = 0;
  // Below the mobile breakpoint only the list shows (see Gallery.astro) and
  // no simulation ever runs, so this is a no-op until the graph branch below
  // replaces it.
  let resumeSim: () => void = () => {};

  // Populated only in the graph branch below; `setHighlight` and
  // `setKindHighlight` further down read these regardless of layout mode,
  // so in the static mobile layout they just iterate empty arrays.
  let skillNames: string[] = [];
  let forceLinks: ForceLink[] = [];
  const skillGroupEls: SVGGElement[] = [];
  const skillLineEls: SVGLineElement[] = [];
  const skillHitEls: SVGCircleElement[] = [];
  const skillBgEls: SVGRectElement[] = [];

  const staticLayoutMql = window.matchMedia(STATIC_LAYOUT_QUERY);
  // Crossing the breakpoint mid-session (rotating a tablet, resizing a
  // desktop window past it) would mean tearing down or spinning up the
  // whole force sim — simplest and most reliable is to reload into whatever
  // layout is now correct for the new width.
  staticLayoutMql.addEventListener('change', () => window.location.reload());

  // --- Tooltip ---------------------------------------------------------------
  // One shared element, showing the description of whichever node is hovered or
  // focused. The text comes from the node's own `aria-describedby` target (its
  // list row), so sighted and assistive-tech users get the same words.
  const tooltipEl = root.querySelector<HTMLElement>('[data-pv-tooltip]');
  const TOOLTIP_GAP = 10;
  const TOOLTIP_EDGE = 16;
  let tooltipNode: HTMLElement | null = null;
  let tooltipTimer = 0;

  /** Above the node by default, since its name sits below; flips under the
   * name when there's no room. Re-run by `paint`, so it follows a node that is
   * still settling. */
  function positionTooltip() {
    if (!tooltipEl || !tooltipNode) return;
    const node = tooltipNode.getBoundingClientRect();
    const { offsetWidth: w, offsetHeight: h } = tooltipEl;
    let top = node.top - h - TOOLTIP_GAP;
    if (top < TOOLTIP_EDGE) {
      const name = tooltipNode.querySelector('[class$="-name"]');
      top = (name?.getBoundingClientRect().bottom ?? node.bottom) + TOOLTIP_GAP;
    }
    const centered = node.left + node.width / 2 - w / 2;
    const left = Math.max(TOOLTIP_EDGE, Math.min(centered, window.innerWidth - w - TOOLTIP_EDGE));
    tooltipEl.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
  }

  function showTooltip(el: HTMLElement) {
    const text = document.getElementById(el.getAttribute('aria-describedby') ?? '')?.textContent;
    if (!tooltipEl || !text?.trim() || el.hasAttribute('data-dragging')) return;
    window.clearTimeout(tooltipTimer);
    tooltipNode = el;
    tooltipEl.textContent = text.trim();
    positionTooltip();
    tooltipEl.dataset.open = '';
  }

  function hideTooltip() {
    window.clearTimeout(tooltipTimer);
    tooltipNode = null;
    if (tooltipEl) delete tooltipEl.dataset.open;
  }

  /** Leaves long enough to move the pointer from the node onto the tooltip. */
  function hideTooltipSoon() {
    window.clearTimeout(tooltipTimer);
    tooltipTimer = window.setTimeout(hideTooltip, 120);
  }

  tooltipEl?.addEventListener('pointerenter', () => window.clearTimeout(tooltipTimer));
  tooltipEl?.addEventListener('pointerleave', hideTooltipSoon);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') hideTooltip();
  });

  for (const el of [...projectEls.values(), ...screensEls.values(), ...publicationEls.values()]) {
    el.addEventListener('pointerenter', (event) => {
      // A tap opens the node straight away; there is no hover to describe.
      if (event.pointerType !== 'touch') showTooltip(el);
    });
    el.addEventListener('pointerleave', hideTooltipSoon);
    // Pressing starts a click or a drag, and the tooltip is in the way of both.
    el.addEventListener('pointerdown', hideTooltip);
    el.addEventListener('focus', () => {
      if (el.matches(':focus-visible')) showTooltip(el);
    });
    el.addEventListener('blur', hideTooltip);
  }

  // --- Graph / list toggle -----------------------------------------------------
  const viewButtons = root.querySelectorAll<HTMLButtonElement>('[data-pv-view]');

  function setView(view: string) {
    root.dataset.view = view;
    viewButtons.forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.pvView === view));
    });
    hideTooltip();
  }

  viewButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const view = button.dataset.pvView ?? 'graph';
      setView(view);
      try {
        sessionStorage.setItem(VIEW_STORAGE_KEY, view);
      } catch {
        // Storage can be blocked; the toggle still works for this page view.
      }
    });
  });

  if (!staticLayoutMql.matches) {
    // The inline script has normally done this already. It backs out to the
    // bare list if this module takes too long, so restore the toggle here.
    root.classList.add('pv-js');
    setView(root.dataset.view ?? 'graph');

    skillNames = [
      ...new Set([
        ...projects.flatMap((p) => p.skills),
        ...screens.flatMap((s) => s.skills),
        ...publications.flatMap((p) => p.skills),
      ]),
    ];
    const width = window.innerWidth;
    const height = window.innerHeight;

    forceLinks = [
      ...projects.flatMap((p) =>
        p.skills.map((s) => ({ source: projectNodeId(p.id), target: skillNodeId(s) })),
      ),
      ...screens.flatMap((s) =>
        s.skills.map((skill) => ({ source: screensNodeId(s.id), target: skillNodeId(skill) })),
      ),
      ...publications.flatMap((p) =>
        p.skills.map((skill) => ({ source: publicationNodeId(p.id), target: skillNodeId(skill) })),
      ),
      ...screens
        .filter((s) => s.anchorId)
        .map((s) => ({
          source: projectNodeId(s.anchorId as string),
          target: screensNodeId(s.id),
        })),
      ...publications
        .filter((p) => p.anchorId)
        .map((p) => ({
          source: projectNodeId(p.anchorId as string),
          target: publicationNodeId(p.id),
        })),
    ];

    // One <g> per skill, translated as a whole each frame — the hit target,
    // dot, label background, and label text inside it are laid out once, in
    // the group's own local coordinates, and never touched again. Created
    // (and measured, below) before the force nodes so the measured label
    // size can inset the simulation bounds before the layout ever runs —
    // otherwise the first settle could already have pushed a label past the
    // edge before there was anything to correct it.
    const skillTextEls: SVGTextElement[] = [];
    const ns = 'http://www.w3.org/2000/svg';
    // Every element below is created here rather than in the Astro template,
    // so it never receives the `data-astro-cid-*` attribute Astro stamps onto
    // template elements to scope this component's `<style>` block — any rule
    // in there (`.pv-skill-node.pv-dim`, cursor on `.pv-skill-hit`, etc.)
    // silently fails to match it. Interactive styling for these nodes is set
    // inline instead, which doesn't depend on that scoping at all.
    for (const _link of forceLinks) {
      const line = document.createElementNS(ns, 'line');
      line.setAttribute('stroke', 'rgba(31,35,31,0.14)');
      line.setAttribute('stroke-width', '1');
      line.style.transition = 'opacity 0.25s ease';
      svgEl.appendChild(line);
      skillLineEls.push(line);
    }
    for (const name of skillNames) {
      const g = document.createElementNS(ns, 'g');
      g.style.transition = 'opacity 0.25s ease';
      svgEl.appendChild(g);
      skillGroupEls.push(g);

      // Invisible, larger than the dot it sits under — a hover target,
      // since the visible dot alone is too small to point at comfortably.
      // The label background below is the other hover target, covering the
      // text itself. Skill nodes aren't draggable (unlike the work nodes
      // below), so these are purely hover/focus targets, not drag handles.
      const hit = document.createElementNS(ns, 'circle');
      hit.setAttribute('r', '15');
      hit.setAttribute('cx', '0');
      hit.setAttribute('cy', '0');
      hit.setAttribute('fill', 'transparent');
      // Skill nodes aren't clickable (unlike the work nodes above), so no
      // pointer cursor. `hit` is the one keyboard tab stop for the node —
      // the label's own `bg` below stays mouse-hoverable but out of tab
      // order, so tabbing moves node to node instead of dot to label.
      hit.style.cursor = 'default';
      hit.setAttribute('tabindex', '0');
      g.appendChild(hit);
      skillHitEls.push(hit);

      // Sized from the label's own text metrics once it's rendered (below).
      // Starts invisible along with `text` below — the dot and lines fade in
      // and settle live, but the label text stays hidden until the graph
      // actually comes to rest and `placeLabels` has a final spot for it, so
      // there's nothing to fade or jump while things are still moving. Left
      // hit-testable (unlike `dot`/`text` below) so hovering the label itself
      // — not just the dot — triggers the same highlight.
      const bg = document.createElementNS(ns, 'rect');
      bg.setAttribute('rx', '3');
      bg.setAttribute('fill', 'rgba(255,255,255,0.82)');
      bg.style.opacity = '0';
      bg.style.cursor = 'default';
      g.appendChild(bg);
      skillBgEls.push(bg);

      const dot = document.createElementNS(ns, 'circle');
      dot.setAttribute('r', '4');
      dot.setAttribute('cx', '0');
      dot.setAttribute('cy', '0');
      dot.setAttribute('fill', 'rgb(98,102,98)');
      dot.setAttribute('pointer-events', 'none');
      g.appendChild(dot);

      const text = document.createElementNS(ns, 'text');
      text.setAttribute('dx', '9');
      text.setAttribute('dy', '3.5');
      text.setAttribute('font-family', "'JetBrains Mono',monospace");
      text.setAttribute('font-size', '11');
      text.setAttribute('font-weight', '600');
      // Kept lighter than a work node's own name (full ink for a case study,
      // `--color-pv-muted-on-light` for screens/publications): a skill is
      // metadata connecting those nodes, not a peer of them, and should read
      // as secondary at a glance.
      text.setAttribute('fill', 'rgba(31,35,31,0.42)');
      text.setAttribute('letter-spacing', '0.04em');
      text.setAttribute('pointer-events', 'none');
      text.textContent = name;
      text.style.opacity = '0';
      g.appendChild(text);
      skillTextEls.push(text);
    }

    // The label background is sized from the text's rendered bounding box —
    // measured once now, then again once the label font has actually loaded
    // (the first measurement happens against whatever fallback font is
    // showing, which is usually a bit narrower or wider than the real
    // thing). Also tracks the widest/tallest label seen, in `maxSkillLabel*`
    // below, since that's what insets the simulation bounds.
    let maxSkillLabelWidth = 0;
    let maxSkillLabelHeight = 0;
    function sizeSkillLabels() {
      const pad = { x: 4, y: 2 };
      let maxWidth = 0;
      let maxHeight = 0;
      skillTextEls.forEach((text, i) => {
        const bg = skillBgEls[i];
        if (!bg) return;
        const box = text.getBBox();
        const w = box.width + pad.x * 2;
        const h = box.height + pad.y * 2;
        bg.setAttribute('x', String(box.x - pad.x));
        bg.setAttribute('y', String(box.y - pad.y));
        bg.setAttribute('width', String(w));
        bg.setAttribute('height', String(h));
        if (w > maxWidth) maxWidth = w;
        if (h > maxHeight) maxHeight = h;
      });
      maxSkillLabelWidth = maxWidth;
      maxSkillLabelHeight = maxHeight;
    }
    sizeSkillLabels();

    // A project/screens/publication node's own name sits centered below it
    // (`.pv-node-name` etc. — `top:100%; left:50%; transform:translateX(-50%)`),
    // so unlike a skill label it never flips: its bounds reach is half its
    // rendered width on either side, and its rendered height (plus the 10px
    // gap under the node) below. `width:max-content; max-width` sizing is
    // identical whether or not `data-laid-out` has landed yet, so this is
    // safe to measure before the graph switches the node into place.
    function measureNameLabel(el: HTMLElement | undefined): { width: number; height: number } {
      const label = el?.querySelector<HTMLElement>('[class$="-name"]');
      if (!label) return { width: 0, height: 0 };
      return { width: label.offsetWidth, height: label.offsetHeight + 10 };
    }

    const forceNodes: ForceNode[] = [
      ...projects.map((p) => {
        const label = measureNameLabel(projectEls.get(p.id));
        return {
          id: projectNodeId(p.id),
          kind: 'project' as const,
          radius: 80,
          x: width * 0.52 + (Math.random() - 0.5) * 40,
          y: height * 0.5 + (Math.random() - 0.5) * 40,
          vx: 0,
          vy: 0,
          boundsMarginX: label.width / 2,
          boundsMarginY: label.height,
        };
      }),
      ...skillNames.map((name) => ({
        id: skillNodeId(name),
        kind: 'skill' as const,
        radius: 46,
        x: width * 0.52 + (Math.random() - 0.5) * 200,
        y: height * 0.5 + (Math.random() - 0.5) * 200,
        vx: 0,
        vy: 0,
        // A label can land on either side of the dot (see `placeLabels`
        // below), so the same worst-case width/height insets the bounds on
        // every edge rather than just the side today's default anchor uses.
        boundsMarginX: maxSkillLabelWidth,
        boundsMarginY: maxSkillLabelHeight,
      })),
      ...screens.map((s) => {
        const label = measureNameLabel(screensEls.get(s.id));
        return {
          id: screensNodeId(s.id),
          kind: 'screens' as const,
          radius: 85,
          x: width * 0.52 + (Math.random() - 0.5) * 200,
          y: height * 0.5 + (Math.random() - 0.5) * 200,
          vx: 0,
          vy: 0,
          boundsMarginX: label.width / 2,
          boundsMarginY: label.height,
        };
      }),
      ...publications.map((p) => {
        const label = measureNameLabel(publicationEls.get(p.id));
        return {
          id: publicationNodeId(p.id),
          kind: 'publication' as const,
          radius: 70,
          x: width * 0.52 + (Math.random() - 0.5) * 200,
          y: height * 0.5 + (Math.random() - 0.5) * 200,
          vx: 0,
          vy: 0,
          boundsMarginX: label.width / 2,
          boundsMarginY: label.height,
        };
      }),
    ];

    const sim = new ForceGraph(forceNodes, forceLinks, {
      width,
      height,
      centerX: 0.52,
      centerY: 0.5,
    });

    const nodeById = new Map(forceNodes.map((n) => [n.id, n]));

    function paint() {
      projects.forEach((p) => {
        const node = nodeById.get(projectNodeId(p.id));
        const el = projectEls.get(p.id);
        if (!node || !el) return;
        el.style.left = `${node.x}px`;
        el.style.top = `${node.y}px`;
      });
      screens.forEach((s) => {
        const node = nodeById.get(screensNodeId(s.id));
        const el = screensEls.get(s.id);
        if (!node || !el) return;
        el.style.left = `${node.x}px`;
        el.style.top = `${node.y}px`;
      });
      publications.forEach((p) => {
        const node = nodeById.get(publicationNodeId(p.id));
        const el = publicationEls.get(p.id);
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
        const node = nodeById.get(skillNodeId(name));
        const g = skillGroupEls[i];
        if (!node || !g) return;
        g.setAttribute('transform', `translate(${node.x},${node.y})`);
      });
      positionTooltip();
    }

    // --- Skill label placement pass -----------------------------------
    // A measure-and-flip pass rather than a second force simulation: with 8
    // skill labels and 11 work nodes a handful of rect comparisons is
    // plenty, and it's deterministic where a second simulation wouldn't be.
    // Runs once whenever the layout has just settled (initial warm-up, a
    // resize re-settle, a drag ending) — never per tick.
    type SkillAnchor = 'right' | 'left' | 'below' | 'above';
    const SKILL_ANCHOR_GEOMETRY: Record<
      SkillAnchor,
      { dx: number; dy: number; textAnchor: 'start' | 'end' | 'middle' }
    > = {
      right: { dx: 9, dy: 3.5, textAnchor: 'start' },
      left: { dx: -9, dy: 3.5, textAnchor: 'end' },
      below: { dx: 0, dy: 18, textAnchor: 'middle' },
      above: { dx: 0, dy: -10, textAnchor: 'middle' },
    };
    // Tried in this order: the current (default) anchor first, so a label
    // that doesn't overlap anything is left exactly where it started.
    const SKILL_ANCHOR_ORDER: SkillAnchor[] = ['right', 'left', 'below', 'above'];
    const LABEL_OVERLAP_PAD = 4;

    function applySkillAnchor(i: number, anchor: SkillAnchor) {
      const text = skillTextEls[i];
      const bg = skillBgEls[i];
      if (!text || !bg) return;
      const { dx, dy, textAnchor } = SKILL_ANCHOR_GEOMETRY[anchor];
      text.setAttribute('dx', String(dx));
      text.setAttribute('dy', String(dy));
      text.setAttribute('text-anchor', textAnchor);
      const pad = { x: 4, y: 2 };
      const box = text.getBBox();
      bg.setAttribute('x', String(box.x - pad.x));
      bg.setAttribute('y', String(box.y - pad.y));
      bg.setAttribute('width', String(box.width + pad.x * 2));
      bg.setAttribute('height', String(box.height + pad.y * 2));
    }

    interface ScreenRect {
      left: number;
      top: number;
      right: number;
      bottom: number;
    }

    // The backing rect's x/y/width/height are in the skill `<g>`'s own local
    // space (that `<g>` is translated to the node's position, see `paint`),
    // so its screen rect is the node position plus that local rect,
    // transformed through the svg's screen CTM — the same coordinate space
    // `getBoundingClientRect()` returns for the HTML work nodes below.
    function skillLabelScreenRect(i: number): ScreenRect | null {
      const name = skillNames[i];
      const node = name ? nodeById.get(skillNodeId(name)) : undefined;
      const bg = skillBgEls[i];
      const ctm = svgEl.getScreenCTM();
      if (!node || !bg || !ctm) return null;
      const bx = Number(bg.getAttribute('x'));
      const by = Number(bg.getAttribute('y'));
      const bw = Number(bg.getAttribute('width'));
      const bh = Number(bg.getAttribute('height'));
      const toScreen = (x: number, y: number) => {
        const pt = svgEl.createSVGPoint();
        pt.x = node.x + x;
        pt.y = node.y + y;
        return pt.matrixTransform(ctm);
      };
      const a = toScreen(bx, by);
      const b = toScreen(bx + bw, by + bh);
      return {
        left: Math.min(a.x, b.x),
        top: Math.min(a.y, b.y),
        right: Math.max(a.x, b.x),
        bottom: Math.max(a.y, b.y),
      };
    }

    function rectsOverlap(a: ScreenRect, b: ScreenRect, pad: number): boolean {
      return (
        a.left - pad < b.right &&
        a.right + pad > b.left &&
        a.top - pad < b.bottom &&
        a.bottom + pad > b.top
      );
    }

    // Every label starts invisible (see its creation above) and each starts
    // at the `right` anchor once positioned, so both track the same default.
    const currentSkillAnchor: SkillAnchor[] = skillNames.map(() => 'right');
    // Flips true the first time `placeLabels` actually runs — always right
    // as the graph settles for the first time (see the settle block below).
    // Before that, every label is still invisible, so there's no "previous"
    // on-screen position to preserve or fade from; after it, a label whose
    // anchor changes gets the fade treatment instead of just jumping.
    let labelsRevealed = false;

    const LABEL_FADE_TIMING: KeyframeAnimationOptions = {
      duration: 180,
      easing: 'ease',
      fill: 'forwards',
    };

    function fadeLabelOpacity(i: number, keyframes: Keyframe[]): Animation | null {
      const text = skillTextEls[i];
      const bg = skillBgEls[i];
      if (!text || !bg) return null;
      bg.animate(keyframes, LABEL_FADE_TIMING);
      return text.animate(keyframes, LABEL_FADE_TIMING);
    }

    // The label has never been shown before, so there's nothing to preserve
    // — just fade it in where `placeLabels` already put it.
    function revealLabel(i: number) {
      if (reduceMotion) {
        skillTextEls[i]?.style.setProperty('opacity', '1');
        skillBgEls[i]?.style.setProperty('opacity', '1');
        return;
      }
      fadeLabelOpacity(i, [{ opacity: 0 }, { opacity: 1 }]);
    }

    // A label that's already visible and needs to move to a different
    // anchor: fades out from where it currently sits, repositions while
    // hidden, then fades back in — never an instant jump across the graph.
    function fadeToAnchor(i: number, anchor: SkillAnchor) {
      if (reduceMotion) {
        applySkillAnchor(i, anchor);
        return;
      }
      const anim = fadeLabelOpacity(i, [{ opacity: 1 }, { opacity: 0 }]);
      if (!anim) {
        applySkillAnchor(i, anchor);
        return;
      }
      anim.onfinish = () => {
        applySkillAnchor(i, anchor);
        fadeLabelOpacity(i, [{ opacity: 0 }, { opacity: 1 }]);
      };
    }

    function placeLabels() {
      // A work node's own name sits in a child span, absolutely positioned
      // below its dot/diamond/square — that keeps it out of the anchor's own
      // border box, so `.pv-nodes` children alone would miss the part of
      // the node a skill label most visibly collides with. Collecting both
      // rects per node covers the dot and the name it doesn't overlap.
      const workRects = Array.from(nodesLayerEl.children).flatMap((el) => {
        const rects = [el.getBoundingClientRect()];
        const name = el.querySelector('[class$="-name"]');
        if (name) rects.push(name.getBoundingClientRect());
        return rects;
      });

      function overlapsAnything(rect: ScreenRect, skipIndex: number): boolean {
        if (workRects.some((wr) => rectsOverlap(rect, wr, LABEL_OVERLAP_PAD))) return true;
        for (let j = 0; j < skillNames.length; j++) {
          if (j === skipIndex) continue;
          const other = skillLabelScreenRect(j);
          if (other && rectsOverlap(rect, other, LABEL_OVERLAP_PAD)) return true;
        }
        return false;
      }

      // Every label starts at its default anchor (set by `paint`), so this
      // counts how crowded each one's neighborhood already is before any of
      // them move. Settling the most-crowded labels first gives them first
      // pick of a clear anchor, rather than a less-constrained label (earlier
      // in `skillNames` purely by data order) claiming a spot a tighter
      // neighbor needed more. Still one deterministic pass, just ordered by
      // measured crowding instead of array position.
      const processOrder = skillNames
        .map((_, i) => i)
        .sort((a, b) => {
          const rectA = skillLabelScreenRect(a);
          const rectB = skillLabelScreenRect(b);
          const crowdingA = rectA
            ? workRects.filter((wr) => rectsOverlap(rectA, wr, LABEL_OVERLAP_PAD)).length
            : 0;
          const crowdingB = rectB
            ? workRects.filter((wr) => rectsOverlap(rectB, wr, LABEL_OVERLAP_PAD)).length
            : 0;
          return crowdingB - crowdingA || a - b;
        });

      for (const i of processOrder) {
        const name = skillNames[i];
        const previousAnchor = currentSkillAnchor[i] ?? 'right';
        let chosen: SkillAnchor = 'right';
        let placed = false;
        for (const anchor of SKILL_ANCHOR_ORDER) {
          applySkillAnchor(i, anchor);
          const rect = skillLabelScreenRect(i);
          if (rect && !overlapsAnything(rect, i)) {
            chosen = anchor;
            placed = true;
            break;
          }
        }
        if (!placed) {
          // No candidate cleared every overlap — leave it at its original
          // anchor rather than guessing at a placement nothing verified.
          chosen = 'right';
          console.warn(`[gallery] skill label "${name}" has no anchor clear of overlaps`);
        }
        currentSkillAnchor[i] = chosen;

        if (!labelsRevealed) {
          // First-ever placement: the label has been invisible this whole
          // time, so there's nothing on screen to preserve — land it on
          // `chosen` (already applied, above, by the trial loop) and fade it
          // in as the graph's settle wraps up.
          applySkillAnchor(i, chosen);
          revealLabel(i);
          continue;
        }
        if (chosen === previousAnchor) {
          // Trying candidates above may have left the DOM on some other
          // anchor mid-loop; put it back exactly where it already was —
          // visually a no-op, so it doesn't need a fade.
          applySkillAnchor(i, chosen);
          continue;
        }
        // Restore the anchor that's actually on screen before fading:
        // testing candidates above already moved it to `chosen`, but the
        // fade-out needs to start from what the visitor can currently see.
        applySkillAnchor(i, previousAnchor);
        fadeToAnchor(i, chosen);
      }
      labelsRevealed = true;
    }

    // Re-measure against the real label font once it's loaded (the first
    // pass above ran against a fallback font) and re-settle both the bounds
    // and label placement to match — the fallback is usually a bit narrower
    // or wider than the real thing.
    void document.fonts?.ready.then(() => {
      sizeSkillLabels();
      forceNodes.forEach((n) => {
        if (n.kind !== 'skill') return;
        n.boundsMarginX = maxSkillLabelWidth;
        n.boundsMarginY = maxSkillLabelHeight;
      });
      projects.forEach((p) => {
        const n = nodeById.get(projectNodeId(p.id));
        const label = measureNameLabel(projectEls.get(p.id));
        if (!n) return;
        n.boundsMarginX = label.width / 2;
        n.boundsMarginY = label.height;
      });
      screens.forEach((s) => {
        const n = nodeById.get(screensNodeId(s.id));
        const label = measureNameLabel(screensEls.get(s.id));
        if (!n) return;
        n.boundsMarginX = label.width / 2;
        n.boundsMarginY = label.height;
      });
      publications.forEach((p) => {
        const n = nodeById.get(publicationNodeId(p.id));
        const label = measureNameLabel(publicationEls.get(p.id));
        if (!n) return;
        n.boundsMarginX = label.width / 2;
        n.boundsMarginY = label.height;
      });
      sim.clampToBounds(window.innerWidth, window.innerHeight);
      paint();
      // Only re-run placement if the graph has already had its first settle
      // — otherwise labels are still invisible and waiting on that settle
      // (see `step` below), which will place and reveal them using these
      // now-current metrics anyway. Re-running early would fade them in
      // before the graph itself has finished visibly moving.
      if (labelsRevealed) placeLabels();
    });

    // Switches the nodes to graph coordinates.
    // `data-laid-out` has to land before the first `placeLabels` call further
    // down (in `step`): that call reads work-node rects via
    // `getBoundingClientRect()`, which only reflect graph coordinates once
    // this attribute switches `.pv-nodes` children to absolute positioning.
    paint();
    nodesLayerEl.dataset.laidOut = '';

    if (reduceMotion) {
      // Motion is explicitly unwanted, so there's no live settle to show:
      // resolve the whole layout — including labels — synchronously and
      // invisibly, the same way the graph always used to, then reveal it
      // already still in one appearance.
      sim.warmUp(1000);
      sim.clampToBounds(window.innerWidth, window.innerHeight);
      paint();
      placeLabels();
      nodesLayerEl.style.opacity = '1';
      svgEl.style.opacity = '1';
    } else {
      // The dots and lines fade in now, at their raw random starting spread
      // — `step` below ticks the sim live from here, so they visibly settle
      // into place on screen instead of arriving pre-solved. Labels stay
      // invisible (set at creation) until that settle finishes and
      // `placeLabels` gives them a real, collision-checked spot to fade
      // into — the reveal that caps off the settle, not a jump before it.
      const fadeIn: Keyframe[] = [{ opacity: 0 }, { opacity: 1 }];
      // `fill: 'both'`, not just 'forwards': `.pv-nodes` already holds at
      // opacity 0 via CSS until this takes over, but the svg layer (skill
      // dots and lines) has no such default — without the backwards half of
      // 'both' it'd sit at its native opacity 1 for the delay window, then
      // snap to 0 right as the animation's active phase begins.
      const timing: KeyframeAnimationOptions = {
        duration: 800,
        delay: 450,
        easing: 'ease',
        fill: 'both',
      };
      nodesLayerEl.animate(fadeIn, timing);
      svgEl.animate(fadeIn, timing);
    }

    function step() {
      const alive = sim.tick();
      paint();
      if (!alive) {
        // The sim just came to rest — re-clamp (a resize or drag can have
        // pushed nodes since the last settle) and re-run the label pass.
        // Never on every tick: both are settle-time corrections, not part
        // of the physics loop.
        sim.clampToBounds(window.innerWidth, window.innerHeight);
        paint();
        placeLabels();
      }
      rafId = alive ? requestAnimationFrame(step) : 0;
    }
    resumeSim = () => {
      if (!rafId) rafId = requestAnimationFrame(step);
    };
    resumeSim();

    window.addEventListener(
      'resize',
      () => {
        // Recenter on the new viewport, then a cheap re-settle rather than
        // a full re-layout — without this the centering force keeps pulling
        // toward the point it was constructed with, so the graph drifts
        // off-center (or off-screen) as the window is resized.
        sim.resize(window.innerWidth, window.innerHeight);
        sim.alpha = Math.max(sim.alpha, 0.3);
        resumeSim();
      },
      { passive: true },
    );

    // --- Dragging -----------------------------------------------------
    // Every node stays part of the live simulation: picking one up pins it
    // to the pointer (still exerting its usual charge/collision on
    // everything else) and dropping it releases the pin, letting the graph
    // resettle around wherever it landed.
    const DRAG_THRESHOLD = 4;

    function reheat() {
      sim.alpha = Math.max(sim.alpha, 0.35);
      resumeSim();
    }

    function makeDraggable(el: HTMLElement | SVGElement, node: ForceNode, id: string) {
      let pointerId: number | null = null;
      let startX = 0;
      let startY = 0;
      let grabDx = 0;
      let grabDy = 0;
      let moved = false;

      function onMove(event: PointerEvent) {
        if (event.pointerId !== pointerId) return;
        if (!moved && Math.hypot(event.clientX - startX, event.clientY - startY) > DRAG_THRESHOLD) {
          moved = true;
          el.setAttribute('data-dragging', '');
          el.style.cursor = 'grabbing';
        }
        if (!moved) return;
        node.fx = event.clientX + grabDx;
        node.fy = event.clientY + grabDy;
        reheat();
      }

      // `pointercancel` (browser takes the gesture over, e.g. for scroll)
      // is never followed by a `click` — marking `justDragged` there would
      // leak and wrongly swallow a later, unrelated click on this node.
      function endDrag(event: PointerEvent, cancelled: boolean) {
        if (event.pointerId !== pointerId) return;
        el.releasePointerCapture(event.pointerId);
        pointerId = null;
        node.fx = undefined;
        node.fy = undefined;
        el.removeAttribute('data-dragging');
        el.style.cursor = 'grab';
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerCancel);
        if (moved) {
          if (!cancelled) justDragged.add(id);
          reheat();
        }
      }
      function onPointerUp(event: PointerEvent) {
        endDrag(event, false);
      }
      function onPointerCancel(event: PointerEvent) {
        endDrag(event, true);
      }

      el.addEventListener('pointerdown', ((event: Event) => {
        const pe = event as PointerEvent;
        if (pe.button !== 0 || pe.metaKey || pe.ctrlKey || pe.shiftKey || pe.altKey) {
          return;
        }
        pointerId = pe.pointerId;
        startX = pe.clientX;
        startY = pe.clientY;
        grabDx = node.x - pe.clientX;
        grabDy = node.y - pe.clientY;
        moved = false;
        el.setPointerCapture(pe.pointerId);
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onPointerUp);
        window.addEventListener('pointercancel', onPointerCancel);
      }) as EventListener);
      el.addEventListener('dragstart', (event) => event.preventDefault());
    }

    projects.forEach((p) => {
      const el = projectEls.get(p.id);
      const node = nodeById.get(projectNodeId(p.id));
      if (el && node) makeDraggable(el, node, p.id);
    });
    screens.forEach((s) => {
      const el = screensEls.get(s.id);
      const node = nodeById.get(screensNodeId(s.id));
      if (el && node) makeDraggable(el, node, s.id);
    });
    publications.forEach((p) => {
      const el = publicationEls.get(p.id);
      const node = nodeById.get(publicationNodeId(p.id));
      if (el && node) makeDraggable(el, node, p.id);
    });
  } else {
    // No graph is ever going to run: just the list, without a toggle.
    root.classList.remove('pv-js');
  }

  // --- Hover/focus highlight -------------------------------------------------
  // Hovering or focusing a project/screens node fades everything except it
  // and the skills it links to, so the shared-skill connections it has are
  // easy to trace in a graph that otherwise has a lot going on at once.
  // A legend entry does the same at kind level, and can also be clicked to
  // *lock* that kind lit — see `renderHighlight` below for how the transient
  // and locked states layer.
  const skillsByNode = new Map<string, Set<string>>();
  function linkSkill(nodeId: string, skillName: string) {
    const set = skillsByNode.get(nodeId) ?? new Set<string>();
    set.add(skillNodeId(skillName));
    skillsByNode.set(nodeId, set);
  }
  projects.forEach((p) => {
    p.skills.forEach((s) => {
      linkSkill(projectNodeId(p.id), s);
    });
  });
  screens.forEach((s) => {
    s.skills.forEach((skill) => {
      linkSkill(screensNodeId(s.id), skill);
    });
  });
  publications.forEach((p) => {
    p.skills.forEach((skill) => {
      linkSkill(publicationNodeId(p.id), skill);
    });
  });

  // Reverse of `skillsByNode` — which project/screens/publication nodes
  // carry a given skill — so hovering a skill node can highlight its
  // connections the same way hovering a work node highlights its skills.
  const nodesBySkill = new Map<string, Set<string>>();
  skillsByNode.forEach((skills, nodeId) => {
    skills.forEach((skillId) => {
      const set = nodesBySkill.get(skillId) ?? new Set<string>();
      set.add(nodeId);
      nodesBySkill.set(skillId, set);
    });
  });

  // A screens set anchored to a project stays lit alongside it — the line
  // between them stays lit too, so leaving the other end dim would point a
  // bright line at a faded node.
  const anchorPartner = new Map<string, string>();
  screens.forEach((s) => {
    if (!s.anchorId) return;
    const a = projectNodeId(s.anchorId);
    const b = screensNodeId(s.id);
    anchorPartner.set(a, b);
    anchorPartner.set(b, a);
  });
  publications.forEach((p) => {
    if (!p.anchorId) return;
    const a = projectNodeId(p.anchorId);
    const b = publicationNodeId(p.id);
    anchorPartner.set(a, b);
    anchorPartner.set(b, a);
  });

  function applyNodeHighlight(activeId: string | null) {
    const isSkill = activeId?.startsWith('skill:') ?? false;
    // Anchor partnering only applies between work nodes (a screens/publication
    // set and its case study) — a skill hover has no such partner, it has its
    // own reverse index below instead.
    const partner = activeId && !isSkill ? anchorPartner.get(activeId) : undefined;

    // Everything that should stay at full opacity for this hover: the
    // hovered node/skill itself, plus — for a work node — its anchor partner
    // and both their skills (two-step network: hovering a screens/publication
    // node anchored to a case study also surfaces the case study's own
    // skills, not just its own), or — for a skill — every work node that
    // carries it. A link (one line per `forceLinks` entry, skill and anchor
    // links alike) lights up only once both its endpoints are in this set,
    // which is also what keeps a lit node from ending in a dim line.
    const activeSet = new Set<string>();
    if (activeId) {
      activeSet.add(activeId);
      if (isSkill) {
        nodesBySkill.get(activeId)?.forEach((id) => {
          activeSet.add(id);
        });
      } else {
        if (partner) activeSet.add(partner);
        skillsByNode.get(activeId)?.forEach((id) => {
          activeSet.add(id);
        });
        if (partner) {
          skillsByNode.get(partner)?.forEach((id) => {
            activeSet.add(id);
          });
        }
      }
    }

    // Node ids are `kind:slug` (see the `*NodeId` helpers above), so the
    // kinds still lit are read straight off the active set — that keeps the
    // legend agreeing with the graph while a single node or skill is
    // hovered, rather than sitting at full strength next to a mostly faded
    // graph.
    const activeKinds = new Set(
      [...activeSet].map((id) => id.split(':')[0]).filter((kind) => kind !== 'skill'),
    );

    projects.forEach((p) => {
      const el = projectEls.get(p.id);
      el?.classList.toggle('pv-dim', activeId !== null && !activeSet.has(projectNodeId(p.id)));
    });
    screens.forEach((s) => {
      const el = screensEls.get(s.id);
      el?.classList.toggle('pv-dim', activeId !== null && !activeSet.has(screensNodeId(s.id)));
    });
    publications.forEach((p) => {
      const el = publicationEls.get(p.id);
      el?.classList.toggle('pv-dim', activeId !== null && !activeSet.has(publicationNodeId(p.id)));
    });
    skillNames.forEach((name, i) => {
      const g = skillGroupEls[i];
      if (!g) return;
      const dim = activeId !== null && !activeSet.has(skillNodeId(name));
      g.style.opacity = dim ? '0.12' : '1';
    });
    forceLinks.forEach((link, i) => {
      const line = skillLineEls[i];
      if (!line) return;
      const touchesActive = activeSet.has(link.source) && activeSet.has(link.target);
      const dim = activeId !== null && !touchesActive;
      line.style.opacity = dim ? '0.02' : '1';
    });
    legendEls.forEach((el, kind) => {
      el.classList.toggle('pv-dim', activeId !== null && !activeKinds.has(kind));
    });
  }

  const legendEls = new Map<GalleryKind, HTMLElement>();
  root.querySelectorAll<HTMLElement>('[data-pv-legend]').forEach((el) => {
    const kind = el.dataset.pvLegend as GalleryKind | undefined;
    if (kind) legendEls.set(kind, el);
  });

  function bindHighlight(el: HTMLElement | SVGElement, id: string) {
    el.addEventListener('pointerenter', () => setHoverNode(id));
    el.addEventListener('pointerleave', () => setHoverNode(null));
    el.addEventListener('focus', () => setHoverNode(id));
    el.addEventListener('blur', () => setHoverNode(null));
  }
  // Pointer-only version for a skill node's label background: it should
  // still light up on mouse hover, same as the dot, but it isn't the tab
  // stop for the node (`hit` is — see above), so it gets no focus/blur.
  function bindPointerHighlight(el: SVGElement, id: string) {
    el.addEventListener('pointerenter', () => setHoverNode(id));
    el.addEventListener('pointerleave', () => setHoverNode(null));
  }
  projects.forEach((p) => {
    const el = projectEls.get(p.id);
    if (el) bindHighlight(el, projectNodeId(p.id));
  });
  screens.forEach((s) => {
    const el = screensEls.get(s.id);
    if (el) bindHighlight(el, screensNodeId(s.id));
  });
  publications.forEach((p) => {
    const el = publicationEls.get(p.id);
    if (el) bindHighlight(el, publicationNodeId(p.id));
  });
  skillNames.forEach((name, i) => {
    const hit = skillHitEls[i];
    if (hit) bindHighlight(hit, skillNodeId(name));
    const bg = skillBgEls[i];
    if (bg) bindPointerHighlight(bg, skillNodeId(name));
  });

  // Hovering/focusing a legend entry highlights every node of that kind at
  // once, rather than a single node and its skills — a coarser, kind-level
  // version of `applyNodeHighlight` above. Skill dots and links fade along
  // with everything else, since the point here is "what kind is this", not
  // "what does this connect to".
  function applyKindHighlight(kind: GalleryKind | null) {
    projects.forEach((p) => {
      projectEls.get(p.id)?.classList.toggle('pv-dim', kind !== null && kind !== 'project');
    });
    screens.forEach((s) => {
      screensEls.get(s.id)?.classList.toggle('pv-dim', kind !== null && kind !== 'screens');
    });
    publications.forEach((p) => {
      publicationEls.get(p.id)?.classList.toggle('pv-dim', kind !== null && kind !== 'publication');
    });
    skillGroupEls.forEach((g) => {
      g.style.opacity = kind !== null ? '0.12' : '1';
    });
    skillLineEls.forEach((line) => {
      line.style.opacity = kind !== null ? '0.02' : '1';
    });
    legendEls.forEach((el, elKind) => {
      el.classList.toggle('pv-dim', kind !== null && elKind !== kind);
    });
  }

  // Three inputs feed one rendered state, in priority order: a node under
  // the pointer/focus, a legend entry under the pointer/focus, and — beneath
  // both — the kind a click on a legend entry has locked on. Transient
  // hover/focus therefore reads exactly as it always did while it lasts, and
  // ending it falls back to the lock instead of clearing to nothing.
  let hoverNodeId: string | null = null;
  let hoverKind: GalleryKind | null = null;
  let lockedKind: GalleryKind | null = null;

  function renderHighlight() {
    if (hoverNodeId !== null) applyNodeHighlight(hoverNodeId);
    else if (hoverKind !== null) applyKindHighlight(hoverKind);
    else applyKindHighlight(lockedKind);
  }

  function setHoverNode(id: string | null) {
    hoverNodeId = id;
    renderHighlight();
  }

  function setHoverKind(kind: GalleryKind | null) {
    hoverKind = kind;
    renderHighlight();
  }

  function setLockedKind(kind: GalleryKind | null) {
    lockedKind = kind;
    legendEls.forEach((el, elKind) => {
      el.setAttribute('aria-pressed', String(elKind === kind));
      el.classList.toggle('pv-locked', elKind === kind);
    });
    renderHighlight();
  }

  legendEls.forEach((el, kind) => {
    el.addEventListener('pointerenter', () => setHoverKind(kind));
    el.addEventListener('pointerleave', () => setHoverKind(null));
    el.addEventListener('focus', () => setHoverKind(kind));
    el.addEventListener('blur', () => setHoverKind(null));
    el.addEventListener('click', () => {
      setLockedKind(lockedKind === kind ? null : kind);
    });
  });

  // Anything else on the page releases the lock: a click that didn't land on
  // a legend entry, or Escape for anyone driving this from the keyboard, who
  // has no equivalent of "click the background". Bubble phase, so a legend
  // entry's own handler above has already toggled by the time this runs and
  // the `closest` check is what keeps it from immediately undoing that.
  document.addEventListener('click', (event) => {
    if (lockedKind === null) return;
    const target = event.target;
    if (target instanceof Element && target.closest('[data-pv-legend]')) return;
    setLockedKind(null);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || lockedKind === null) return;
    setLockedKind(null);
  });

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
  let open: { kind: 'project' | 'screens' | 'publication'; id: string } | null = null;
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
    shape: 'circle' | 'diamond' | 'square' = 'circle',
  ) {
    // A diamond is a square rotated 45°: measuring the rotated element's own
    // box (offsetWidth/Height, unaffected by the CSS transform) gives its
    // true 16×16 footprint, while its bounding rect still centers correctly
    // since the rotation is about that same center. A publication's square
    // needs the same offsetWidth/Height treatment for its own true size, but
    // never rotates.
    const shapeEl =
      shape === 'diamond'
        ? (originEl.querySelector<HTMLElement>('.pv-screens-diamond') ?? originEl)
        : shape === 'square'
          ? (originEl.querySelector<HTMLElement>('.pv-pub-square') ?? originEl)
          : originEl;
    const rect = shapeEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const startW = shape === 'circle' ? rect.width : shapeEl.offsetWidth;
    const startH = shape === 'circle' ? rect.height : shapeEl.offsetHeight;
    lastOrigin = { cx, cy };
    lastAccent = startColor;
    lastBorderRadius = shape === 'circle' ? '50%' : '0%';

    hideTooltip();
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
    document.title = `${site.name} — ${site.role}`;
    animateCircleClose();
    resumeSim();
  }

  // --- Project nodes: circle → dark hero → case study ----------------------

  function showProjectView(project: GalleryProject, view: Element) {
    viewEl.style.background = '';
    viewEl.replaceChildren();
    viewEl.appendChild(view);
    // Restores the designed reveal on this surface: the case study starts
    // collapsed behind a "tell me more" control. The standalone page mounts
    // the same control itself (see ProjectView.astro) for the same reveal
    // when loaded directly rather than through this gallery.
    mountCaseToggle(view, project.accent, viewEl);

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

  // --- Publication nodes: circle → publication reading page -----------------

  function showPublicationView(publication: GalleryPublication, view: Element) {
    viewEl.style.background = PUBLICATION_BG;
    viewEl.replaceChildren();
    viewEl.appendChild(view);

    viewEl.style.display = 'block';
    viewEl.scrollTop = 0;
    requestAnimationFrame(() => {
      viewEl.style.opacity = '1';
    });

    setChrome(false, publication.name);
    setBackHandler(closePublication);
    history.pushState({ pv: publication.id }, '', publication.href);
    document.title = `${publication.name} — Tim Major`;
    brandHomeEl.focus();
  }

  async function openPublication(publication: GalleryPublication, originEl: HTMLElement) {
    if (open?.id === publication.id) return;
    open = { kind: 'publication', id: publication.id };
    cancelAnimationFrame(rafId);
    rafId = 0;

    const viewPromise = loadPublicationView(publication.href);
    animateCircleOpen(originEl, PUBLICATION_ACCENT, PUBLICATION_BG, 'square');

    const [view] = await Promise.all([
      viewPromise,
      reduceMotion ? Promise.resolve() : new Promise((r) => setTimeout(r, CIRCLE_MS)),
    ]);

    if (!view) {
      window.location.href = publication.href;
      return;
    }
    if (open?.id !== publication.id) return; // closed while loading

    showPublicationView(publication, view);
  }

  function closePublication() {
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

  /** Makes a link open its item in place. `originEl` is what the reveal grows
   * from; `dragId` is set for graph nodes, which can also be dragged. */
  function wireOpen(
    link: HTMLElement | null | undefined,
    originEl: HTMLElement | null | undefined,
    load: () => Promise<Element | null>,
    openFrom: (originEl: HTMLElement) => Promise<void>,
    dragId?: string,
  ) {
    if (!link) return;

    // Warm the fetch on intent, so the markup is usually resident before the
    // click even happens.
    const prefetch = () => void load();
    link.addEventListener('pointerenter', prefetch, { once: true });
    link.addEventListener('focus', prefetch, { once: true });

    link.addEventListener('click', (event) => {
      // A drag that just ended shouldn't also open the node.
      if (dragId !== undefined && justDragged.delete(dragId)) {
        event.preventDefault();
        return;
      }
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
      void openFrom(originEl ?? link);
    });
  }

  /** Wires an item's graph node and its list row to the same reveal. */
  function wireItem(
    kind: GalleryKind,
    id: string,
    nodeEl: HTMLElement | undefined,
    load: () => Promise<Element | null>,
    openFrom: (originEl: HTMLElement) => Promise<void>,
  ) {
    wireOpen(nodeEl, nodeEl, load, openFrom, id);
    const row = root.querySelector<HTMLElement>(`[data-pv-item="${kind}:${id}"]`);
    const glyph = row?.closest('.pv-item')?.querySelector<HTMLElement>('[data-pv-item-glyph]');
    wireOpen(row, glyph, load, openFrom);
  }

  projects.forEach((p) => {
    wireItem(
      'project',
      p.id,
      projectEls.get(p.id),
      () => loadProjectView(p.href),
      (origin) => openProject(p, origin),
    );
  });
  screens.forEach((s) => {
    wireItem(
      'screens',
      s.id,
      screensEls.get(s.id),
      () => loadScreensView(s.href),
      (origin) => openScreens(s, origin),
    );
  });
  publications.forEach((p) => {
    wireItem(
      'publication',
      p.id,
      publicationEls.get(p.id),
      () => loadPublicationView(p.href),
      (origin) => openPublication(p, origin),
    );
  });

  window.addEventListener('popstate', () => {
    if (window.location.pathname !== '/' || !open) return;
    if (open.kind === 'project') closeProject();
    else if (open.kind === 'screens') closeScreens();
    else closePublication();
  });
}

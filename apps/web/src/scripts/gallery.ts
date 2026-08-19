import { site } from '~/config';
import { watchCaseChrome } from '~/lib/caseChrome';
import { ForceGraph, type ForceLink, type ForceNode } from '~/lib/forceGraph';
import type { GalleryProject, GalleryPublication, GalleryScreensNode } from '~/lib/gallery-types';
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
 * labels just overlap. Below it, the graph sim never runs at all, and the
 * plain flex layout that's otherwise the no-JS fallback (see `.pv-nodes` in
 * Gallery.astro) is the real mobile layout instead: a scrollable, static
 * list of the same links, still shape-coded, still openable. */
const STATIC_LAYOUT_QUERY = '(max-width: 640px)';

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
  // Below the mobile breakpoint, `.pv-nodes` just stays in its plain flex
  // fallback (see Gallery.astro) — no simulation ever runs, so this is a
  // no-op until the graph branch below replaces it.
  let resumeSim: () => void = () => {};

  // Populated only in the graph branch below; `setHighlight` and
  // `setKindHighlight` further down read these regardless of layout mode,
  // so in the static mobile layout they just iterate empty arrays.
  let skillNames: string[] = [];
  let forceLinks: ForceLink[] = [];
  const skillGroupEls: SVGGElement[] = [];
  const skillLineEls: SVGLineElement[] = [];

  const staticLayoutMql = window.matchMedia(STATIC_LAYOUT_QUERY);
  // Crossing the breakpoint mid-session (rotating a tablet, resizing a
  // desktop window past it) would mean tearing down or spinning up the
  // whole force sim — simplest and most reliable is to reload into whatever
  // layout is now correct for the new width.
  staticLayoutMql.addEventListener('change', () => window.location.reload());

  if (!staticLayoutMql.matches) {
    skillNames = [
      ...new Set([
        ...projects.flatMap((p) => p.skills),
        ...screens.flatMap((s) => s.skills),
        ...publications.flatMap((p) => p.skills),
      ]),
    ];
    const width = window.innerWidth;
    const height = window.innerHeight;

    const forceNodes: ForceNode[] = [
      ...projects.map((p) => ({
        id: projectNodeId(p.id),
        kind: 'project' as const,
        radius: 80,
        x: width * 0.52 + (Math.random() - 0.5) * 40,
        y: height * 0.5 + (Math.random() - 0.5) * 40,
        vx: 0,
        vy: 0,
      })),
      ...skillNames.map((name) => ({
        id: skillNodeId(name),
        kind: 'skill' as const,
        radius: 46,
        x: width * 0.52 + (Math.random() - 0.5) * 200,
        y: height * 0.5 + (Math.random() - 0.5) * 200,
        vx: 0,
        vy: 0,
      })),
      ...screens.map((s) => ({
        id: screensNodeId(s.id),
        kind: 'screens' as const,
        radius: 85,
        x: width * 0.52 + (Math.random() - 0.5) * 200,
        y: height * 0.5 + (Math.random() - 0.5) * 200,
        vx: 0,
        vy: 0,
      })),
      ...publications.map((p) => ({
        id: publicationNodeId(p.id),
        kind: 'publication' as const,
        radius: 70,
        x: width * 0.52 + (Math.random() - 0.5) * 200,
        y: height * 0.5 + (Math.random() - 0.5) * 200,
        vx: 0,
        vy: 0,
      })),
    ];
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

    const sim = new ForceGraph(forceNodes, forceLinks, {
      width,
      height,
      centerX: 0.52,
      centerY: 0.5,
    });
    // Runs the layout to rest before anything is ever painted (`warmUp`
    // stops early once alpha decays past its threshold, so this is a cap,
    // not a fixed duration) — the graph should never be seen mid-settle,
    // only once it's already still.
    sim.warmUp(1000);

    const nodeById = new Map(forceNodes.map((n) => [n.id, n]));

    // One <g> per skill, translated as a whole each frame — the hit target,
    // dot, label background, and label text inside it are laid out once, in
    // the group's own local coordinates, and never touched again.
    const skillHitEls: SVGCircleElement[] = [];
    const skillBgEls: SVGRectElement[] = [];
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
      svg.appendChild(line);
      skillLineEls.push(line);
    }
    for (const name of skillNames) {
      const g = document.createElementNS(ns, 'g');
      g.style.transition = 'opacity 0.25s ease';
      svg.appendChild(g);
      skillGroupEls.push(g);

      // Invisible, larger than the dot it sits under — the drag/hover
      // target, since the visible dot alone is too small to grab
      // comfortably.
      const hit = document.createElementNS(ns, 'circle');
      hit.setAttribute('r', '15');
      hit.setAttribute('cx', '0');
      hit.setAttribute('cy', '0');
      hit.setAttribute('fill', 'transparent');
      hit.style.cursor = 'grab';
      hit.style.touchAction = 'none';
      g.appendChild(hit);
      skillHitEls.push(hit);

      // Sized from the label's own text metrics once it's rendered (below).
      const bg = document.createElementNS(ns, 'rect');
      bg.setAttribute('rx', '3');
      bg.setAttribute('fill', 'rgba(255,255,255,0.82)');
      bg.setAttribute('pointer-events', 'none');
      g.appendChild(bg);
      skillBgEls.push(bg);

      const dot = document.createElementNS(ns, 'circle');
      dot.setAttribute('r', '4');
      dot.setAttribute('cx', '0');
      dot.setAttribute('cy', '0');
      dot.setAttribute('fill', 'rgba(31,35,31,0.4)');
      dot.setAttribute('pointer-events', 'none');
      g.appendChild(dot);

      const text = document.createElementNS(ns, 'text');
      text.setAttribute('dx', '9');
      text.setAttribute('dy', '3.5');
      text.setAttribute('font-family', "'JetBrains Mono',monospace");
      text.setAttribute('font-size', '11');
      text.setAttribute('font-weight', '600');
      text.setAttribute('fill', 'rgba(31,35,31,0.62)');
      text.setAttribute('letter-spacing', '0.04em');
      text.setAttribute('pointer-events', 'none');
      text.textContent = name;
      g.appendChild(text);
      skillTextEls.push(text);
    }

    // The label background is sized from the text's rendered bounding box —
    // measured once now, then again once the label font has actually loaded
    // (the first measurement happens against whatever fallback font is
    // showing, which is usually a bit narrower or wider than the real
    // thing).
    function sizeSkillLabels() {
      const pad = { x: 4, y: 2 };
      skillTextEls.forEach((text, i) => {
        const bg = skillBgEls[i];
        if (!bg) return;
        const box = text.getBBox();
        bg.setAttribute('x', String(box.x - pad.x));
        bg.setAttribute('y', String(box.y - pad.y));
        bg.setAttribute('width', String(box.width + pad.x * 2));
        bg.setAttribute('height', String(box.height + pad.y * 2));
      });
    }
    sizeSkillLabels();
    void document.fonts?.ready.then(sizeSkillLabels);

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
    }

    // Switches the nodes from their no-JS flow layout to graph coordinates,
    // and fades the whole graph in — the skill dots/lines are drawn
    // straight into `svg` with no transition of their own, so without this
    // they'd pop in fully-formed a frame before `.pv-nodes` finishes
    // fading. Set only now that `paint()` has given every node a real
    // position.
    paint();
    nodesLayer.dataset.laidOut = '';
    // A CSS transition triggered by a same-tick "set 0, then set 1" style
    // change (even with a forced reflow or a rAF gap in between) isn't
    // reliably picked up this early in the page lifecycle — the browser is
    // free to coalesce both writes before ever compositing the opacity:0
    // frame, which skips the transition and jumps straight to 1. The Web
    // Animations API doesn't have that ambiguity: the keyframes are
    // explicit, so it always actually animates.
    if (reduceMotion) {
      nodesLayer.style.opacity = '1';
      svg.style.opacity = '1';
    } else {
      const fadeIn: Keyframe[] = [{ opacity: 0 }, { opacity: 1 }];
      const timing: KeyframeAnimationOptions = { duration: 800, easing: 'ease', fill: 'forwards' };
      nodesLayer.animate(fadeIn, timing);
      svg.animate(fadeIn, timing);
    }

    function step() {
      const alive = sim.tick();
      paint();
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
    skillNames.forEach((name, i) => {
      const hit = skillHitEls[i];
      const node = nodeById.get(skillNodeId(name));
      if (hit && node) makeDraggable(hit, node, skillNodeId(name));
    });
  } else {
    // No graph is ever going to run, so `data-laid-out` is never going to
    // land — reveal the plain flex fallback immediately instead of waiting
    // on the inline script's 4s failsafe timeout at the top of Gallery.astro,
    // which exists only to recover from a genuinely broken or slow graph
    // load, not this deliberate no-graph path.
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
    const partner = activeId ? anchorPartner.get(activeId) : undefined;
    const isActive = (id: string) => id === activeId || id === partner;
    // Node ids are `kind:slug` (see the `*NodeId` helpers above), so the
    // kinds still lit are read straight off the active pair — that keeps the
    // legend agreeing with the graph while a single node is hovered, rather
    // than sitting at full strength next to a mostly faded graph.
    const activeKinds = new Set(
      [activeId, partner].filter((id): id is string => Boolean(id)).map((id) => id.split(':')[0]),
    );
    // Two-step network: a screens/publication node anchored to a case study
    // (or the case study itself) lights up its own skills *and* its
    // partner's — hovering "Understanding Alliance Portfolios" should also
    // surface the skills its anchor project carries, not just its own.
    const connected = new Set<string>([
      ...(activeId ? (skillsByNode.get(activeId) ?? []) : []),
      ...(partner ? (skillsByNode.get(partner) ?? []) : []),
    ]);

    projects.forEach((p) => {
      const el = projectEls.get(p.id);
      el?.classList.toggle('pv-dim', activeId !== null && !isActive(projectNodeId(p.id)));
    });
    screens.forEach((s) => {
      const el = screensEls.get(s.id);
      el?.classList.toggle('pv-dim', activeId !== null && !isActive(screensNodeId(s.id)));
    });
    publications.forEach((p) => {
      const el = publicationEls.get(p.id);
      el?.classList.toggle('pv-dim', activeId !== null && !isActive(publicationNodeId(p.id)));
    });
    skillNames.forEach((name, i) => {
      const g = skillGroupEls[i];
      if (!g) return;
      const dim = activeId !== null && !connected.has(skillNodeId(name));
      g.style.opacity = dim ? '0.12' : '1';
    });
    forceLinks.forEach((link, i) => {
      const line = skillLineEls[i];
      if (!line) return;
      const touchesActive =
        link.source === activeId ||
        link.target === activeId ||
        (partner !== undefined && (link.source === partner || link.target === partner));
      const dim = activeId !== null && !touchesActive;
      line.style.opacity = dim ? '0.02' : '1';
    });
    legendEls.forEach((el, kind) => {
      el.classList.toggle('pv-dim', activeId !== null && !activeKinds.has(kind));
    });
  }

  type NodeKind = 'project' | 'screens' | 'publication';
  const legendEls = new Map<NodeKind, HTMLElement>();
  root.querySelectorAll<HTMLElement>('[data-pv-legend]').forEach((el) => {
    const kind = el.dataset.pvLegend as NodeKind | undefined;
    if (kind) legendEls.set(kind, el);
  });

  function bindHighlight(el: HTMLElement, id: string) {
    el.addEventListener('pointerenter', () => setHoverNode(id));
    el.addEventListener('pointerleave', () => setHoverNode(null));
    el.addEventListener('focus', () => setHoverNode(id));
    el.addEventListener('blur', () => setHoverNode(null));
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

  // Hovering/focusing a legend entry highlights every node of that kind at
  // once, rather than a single node and its skills — a coarser, kind-level
  // version of `applyNodeHighlight` above. Skill dots and links fade along
  // with everything else, since the point here is "what kind is this", not
  // "what does this connect to".
  function applyKindHighlight(kind: NodeKind | null) {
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
  let hoverKind: NodeKind | null = null;
  let lockedKind: NodeKind | null = null;

  function renderHighlight() {
    if (hoverNodeId !== null) applyNodeHighlight(hoverNodeId);
    else if (hoverKind !== null) applyKindHighlight(hoverKind);
    else applyKindHighlight(lockedKind);
  }

  function setHoverNode(id: string | null) {
    hoverNodeId = id;
    renderHighlight();
  }

  function setHoverKind(kind: NodeKind | null) {
    hoverKind = kind;
    renderHighlight();
  }

  function setLockedKind(kind: NodeKind | null) {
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

  projects.forEach((p) => {
    const el = projectEls.get(p.id);
    if (!el) return;

    // Warm the fetch on intent, so the markup is usually resident before the
    // click even happens.
    const prefetch = () => void loadProjectView(p.href);
    el.addEventListener('pointerenter', prefetch, { once: true });
    el.addEventListener('focus', prefetch, { once: true });

    el.addEventListener('click', (event) => {
      // A drag that just ended shouldn't also open the node.
      if (justDragged.delete(p.id)) {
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
      if (justDragged.delete(s.id)) {
        event.preventDefault();
        return;
      }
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

  publications.forEach((p) => {
    const el = publicationEls.get(p.id);
    if (!el) return;

    const prefetch = () => void loadPublicationView(p.href);
    el.addEventListener('pointerenter', prefetch, { once: true });
    el.addEventListener('focus', prefetch, { once: true });

    el.addEventListener('click', (event) => {
      if (justDragged.delete(p.id)) {
        event.preventDefault();
        return;
      }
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
      void openPublication(p, el);
    });
  });

  window.addEventListener('popstate', () => {
    if (window.location.pathname !== '/' || !open) return;
    if (open.kind === 'project') closeProject();
    else if (open.kind === 'screens') closeScreens();
    else closePublication();
  });
}

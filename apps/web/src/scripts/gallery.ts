import { ForceGraph, type ForceLink, type ForceNode } from '~/lib/forceGraph';
import type { GalleryImage, GalleryProject } from '~/lib/gallery-types';

const CIRCLE_MS = 620;
const TRANSITION =
  'width 0.6s cubic-bezier(.4,0,.2,1), height 0.6s cubic-bezier(.4,0,.2,1), top 0.6s cubic-bezier(.4,0,.2,1), left 0.6s cubic-bezier(.4,0,.2,1), background-color 0.6s ease';

function escapeHtml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );
}

function mixColor(hexA: string, hexB: string, t: number): string {
  const a = hexA.replace('#', '');
  const b = hexB.replace('#', '');
  const ar = parseInt(a.substring(0, 2), 16);
  const ag = parseInt(a.substring(2, 4), 16);
  const ab = parseInt(a.substring(4, 6), 16);
  const br = parseInt(b.substring(0, 2), 16);
  const bg = parseInt(b.substring(2, 4), 16);
  const bb = parseInt(b.substring(4, 6), 16);
  const r = Math.round(ar + (br - ar) * t);
  const g = Math.round(ag + (bg - ag) * t);
  const bl = Math.round(ab + (bb - ab) * t);
  return `rgb(${r},${g},${bl})`;
}

function framedImageHtml(
  image: GalleryImage | null,
  accent: string,
  figLabel: string,
  fallbackRatio: number,
  onDark: boolean,
): string {
  const ratio = image?.aspectRatio ?? fallbackRatio;
  const ratioLabel = `${Math.round(ratio * 100) / 100}:1`;
  const inner = image
    ? `<img src="${escapeHtml(image.src)}" ${image.srcset ? `srcset="${escapeHtml(image.srcset)}"` : ''} alt="${escapeHtml(image.alt)}" loading="eager" decoding="async" style="${image.lqip ? `background-image:url(${image.lqip});background-color:${image.dominantColor ?? 'transparent'};` : ''}" />`
    : `<span class="pv-frame-placeholder">product screenshot<br />or device frame</span>`;
  return `
    <figure class="pv-framed-image"${onDark ? ' data-on-dark' : ''}>
      <div class="pv-frame-box" style="--pv-accent:${accent}; aspect-ratio:${ratio};">
        <span class="pv-corner pv-corner-tl"></span>
        <span class="pv-corner pv-corner-tr"></span>
        <span class="pv-corner pv-corner-bl"></span>
        <span class="pv-corner pv-corner-br"></span>
        <div class="pv-frame-inner">${inner}</div>
      </div>
      <figcaption class="pv-frame-caption"><span>${escapeHtml(figLabel)}</span><span>${ratioLabel}</span></figcaption>
    </figure>`;
}

function projectViewHtml(p: GalleryProject): string {
  const words = p.name.split(' ');
  const last = words.pop() ?? '';
  const titleHtml =
    words.map((w) => `<span>${escapeHtml(w)} </span>`).join('') +
    `<span style="color:${p.accent};">${escapeHtml(last)}</span>`;
  const writeupHref = p.fullWriteupUrl ?? p.href;
  const screenshots = p.screenshots.length > 0 ? p.screenshots : [null, null];

  return `
    <button type="button" class="pv-back-btn" data-pv-close>← all projects</button>
    <section class="pv-hero-section">
      <div class="pv-hero-grid">
        <div>
          <div class="pv-hero-eyebrow" style="color:${p.accent};">${escapeHtml(p.skills[0] ?? '')}</div>
          <h1 class="pv-hero-title">${titleHtml}</h1>
          <p class="pv-hero-desc">${escapeHtml(p.desc)}</p>
          <div class="pv-hero-tags">
            ${p.skills.map((s) => `<div class="pv-hero-tag">${escapeHtml(s.toLowerCase())}</div>`).join('')}
          </div>
        </div>
        <div>${framedImageHtml(p.cover, p.accent, 'FIG.01 — default state', 4 / 3, true)}</div>
      </div>
      <div class="pv-hero-scroll-hint" style="color:${p.accent};">scroll</div>
    </section>

    <section class="pv-fold-section" data-pv-fold>
      <div class="pv-fold-eyebrow">// the design challenge</div>
      <p class="pv-fold-text" data-pv-fold-text>${escapeHtml(p.challenge)}</p>
      <button type="button" class="pv-case-toggle" style="color:${p.accent}; border-color:${p.accent};" data-pv-case-toggle>tell me more →</button>
    </section>

    <div class="pv-divider" data-pv-divider>
      <span class="pv-divider-rule"></span>
      <span class="pv-divider-label">· full case study ·</span>
      <span class="pv-divider-rule"></span>
    </div>

    <div class="pv-case-collapse" data-pv-case-collapse>
      <div class="pv-case-inner">
        <div class="pv-case-content" data-pv-case-ref>
          <div class="pv-case-meta">
            <span style="color:var(--color-pv-sig-gold);">role ${escapeHtml(p.role)}</span>
            <span>year ${escapeHtml(p.year)}</span>
          </div>
          <h2 class="pv-case-heading">The full case study</h2>
          <p class="pv-case-teaser">${escapeHtml(p.challenge)}</p>
          <a href="${escapeHtml(writeupHref)}" class="pv-case-link" style="color:${p.accent}; border-color:${p.accent};">read the full case study →</a>
          <div class="pv-case-grid">
            <div>${framedImageHtml(screenshots[0] ?? null, p.accent, 'FIG.02', 16 / 10, false)}</div>
            <div>${framedImageHtml(screenshots[1] ?? null, p.accent, 'FIG.03', 16 / 10, false)}</div>
          </div>
        </div>
      </div>
    </div>
  `;
}

export function initGallery(root: HTMLElement, projects: GalleryProject[]): void {
  const svg = root.querySelector<SVGSVGElement>('[data-pv-svg]');
  const nodesLayer = root.querySelector<HTMLElement>('[data-pv-nodes]');
  const galleryLayer = root.querySelector<HTMLElement>('[data-pv-gallery]');
  const circle = root.querySelector<HTMLElement>('[data-pv-circle]');
  const projectView = root.querySelector<HTMLElement>('[data-pv-project-view]');
  const frame = document.querySelector<HTMLElement>('.pv-frame');
  const topRight = document.querySelector<HTMLElement>('[data-chrome-topright]');
  if (!svg || !nodesLayer || !galleryLayer || !circle || !projectView || !frame || !topRight)
    return;
  // Re-bind to new consts: their type is fixed as non-null at this narrowed
  // point, so closures defined below (which don't otherwise retain outer
  // narrowing) can use them without repeating a null check everywhere.
  const circleEl = circle;
  const projectViewEl = projectView;
  const galleryLayerEl = galleryLayer;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const originalTopRight = topRight.textContent ?? '';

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
  ];
  const forceLinks: ForceLink[] = projects.flatMap((p) =>
    p.skills.map((s) => ({ source: p.id, target: s })),
  );

  const sim = new ForceGraph(forceNodes, forceLinks, {
    width,
    height,
    centerX: 0.52,
    centerY: 0.5,
  });
  sim.warmUp(150);

  const nodeById = new Map(forceNodes.map((n) => [n.id, n]));

  // Project nodes are real <a> elements already in the DOM (progressive
  // enhancement — see click handling below); skill nodes/links are SVG we
  // own outright.
  const projectEls = new Map<string, HTMLElement>();
  nodesLayer.querySelectorAll<HTMLElement>('[data-pv-node]').forEach((el) => {
    const id = el.dataset.pvNode;
    if (id) projectEls.set(id, el);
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
    const circleEl = document.createElementNS(ns, 'circle');
    circleEl.setAttribute('r', '3');
    circleEl.setAttribute('fill', 'rgba(31,35,31,0.18)');
    svg.appendChild(circleEl);
    skillNodeEls.push(circleEl);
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
      const circleEl = skillNodeEls[i];
      const text = skillTextEls[i];
      if (!node || !circleEl || !text) return;
      circleEl.setAttribute('cx', String(node.x));
      circleEl.setAttribute('cy', String(node.y));
      text.setAttribute('x', String(node.x));
      text.setAttribute('y', String(node.y));
    });
  }

  paint();
  nodesLayer.style.opacity = '1';

  let rafId = 0;
  function step() {
    const alive = sim.tick();
    paint();
    if (alive) rafId = requestAnimationFrame(step);
  }
  rafId = requestAnimationFrame(step);
  window.addEventListener(
    'resize',
    () => {
      // Cheap re-center rather than a full re-layout on resize.
      sim.alpha = Math.max(sim.alpha, 0.3);
      if (!rafId) rafId = requestAnimationFrame(step);
    },
    { passive: true },
  );

  // --- Expand transition + project view -----------------------------------
  let lastOrigin: { cx: number; cy: number } | null = null;
  let lastAccent = '#12151C';
  let openId: string | null = null;

  function setChrome(dark: boolean, label: string) {
    frame!.dataset.chrome = dark ? 'dark' : 'light';
    topRight!.textContent = label;
  }

  function openProject(project: GalleryProject, originEl: HTMLElement) {
    if (openId === project.id) return;
    openId = project.id;
    cancelAnimationFrame(rafId);

    const rect = originEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    lastOrigin = { cx, cy };
    lastAccent = project.accent;

    const dist = Math.max(
      Math.hypot(cx, cy),
      Math.hypot(window.innerWidth - cx, cy),
      Math.hypot(cx, window.innerHeight - cy),
      Math.hypot(window.innerWidth - cx, window.innerHeight - cy),
    );
    const finalSize = dist * 2.1;

    galleryLayerEl.style.opacity = '0';
    galleryLayerEl.style.pointerEvents = 'none';

    if (reduceMotion) {
      circleEl.style.transition = 'none';
      circleEl.style.opacity = '0';
      showProjectView(project);
      return;
    }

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
        circleEl.style.background = '#12151C';
      });
    });

    window.setTimeout(() => showProjectView(project), CIRCLE_MS);
  }

  function showProjectView(project: GalleryProject) {
    projectViewEl.innerHTML = projectViewHtml(project);
    projectViewEl.style.display = 'block';
    requestAnimationFrame(() => {
      projectViewEl.style.opacity = '1';
    });
    projectViewEl.scrollTop = 0;
    setChrome(true, `${project.year} — ${project.name}`);
    history.pushState({ pv: project.id }, '', project.href);

    const closeBtn = projectViewEl.querySelector<HTMLElement>('[data-pv-close]');
    closeBtn?.addEventListener('click', () => closeProject());

    const toggle = projectViewEl.querySelector<HTMLElement>('[data-pv-case-toggle]');
    const collapse = projectViewEl.querySelector<HTMLElement>('[data-pv-case-collapse]');
    const divider = projectViewEl.querySelector<HTMLElement>('[data-pv-divider]');
    const caseRef = projectViewEl.querySelector<HTMLElement>('[data-pv-case-ref]');
    toggle?.addEventListener('click', () => {
      const opening = collapse?.dataset.open !== 'true';
      if (collapse) collapse.dataset.open = String(opening);
      if (divider) divider.dataset.open = String(opening);
      if (toggle) toggle.textContent = opening ? 'show less ←' : 'tell me more →';
      if (opening) {
        window.setTimeout(() => {
          caseRef?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
        }, 50);
      }
    });

    const fold = projectViewEl.querySelector<HTMLElement>('[data-pv-fold]');
    const foldText = projectViewEl.querySelector<HTMLElement>('[data-pv-fold-text]');
    function onScroll() {
      const scrollTop = projectViewEl.scrollTop;
      const vh = window.innerHeight;
      const progress = Math.min(1, Math.max(0, (scrollTop - vh) / vh));
      if (fold) {
        fold.style.background = mixColor('#1B212C', '#F2F0EA', progress);
        fold.style.borderTopColor = mixColor('#2A313D', '#D9D6CA', progress);
      }
      if (foldText) foldText.style.color = mixColor('#E4E6E1', '#20241F', progress);
    }
    projectViewEl.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  function closeProject() {
    openId = null;
    projectViewEl.style.opacity = '0';
    window.setTimeout(() => {
      projectViewEl.style.display = 'none';
      projectViewEl.innerHTML = '';
    }, 350);

    galleryLayerEl.style.opacity = '1';
    galleryLayerEl.style.pointerEvents = 'auto';
    setChrome(false, originalTopRight);
    history.pushState({}, '', '/');

    if (reduceMotion) {
      circleEl.style.opacity = '0';
      return;
    }
    if (lastOrigin) {
      requestAnimationFrame(() => {
        circleEl.style.transition = TRANSITION;
        circleEl.style.opacity = '1';
        circleEl.style.width = '0px';
        circleEl.style.height = '0px';
        circleEl.style.left = `${lastOrigin!.cx}px`;
        circleEl.style.top = `${lastOrigin!.cy}px`;
        circleEl.style.background = lastAccent;
      });
    }
    window.setTimeout(() => {
      circleEl.style.opacity = '0';
    }, CIRCLE_MS);

    if (!rafId) rafId = requestAnimationFrame(step);
  }

  projects.forEach((p) => {
    const el = projectEls.get(p.id);
    el?.addEventListener('click', (e) => {
      // Let modified/middle clicks behave like a normal link (open in new tab, etc).
      const evt = e as MouseEvent;
      if (
        evt.defaultPrevented ||
        evt.button !== 0 ||
        evt.metaKey ||
        evt.ctrlKey ||
        evt.shiftKey ||
        evt.altKey
      ) {
        return;
      }
      e.preventDefault();
      if (el) openProject(p, el);
    });
  });

  window.addEventListener('popstate', () => {
    if (location.pathname === '/' && openId) closeProject();
  });
}

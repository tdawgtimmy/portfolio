/**
 * What the gallery graph needs to lay itself out and label its nodes — and
 * nothing more. A project's actual content is never serialised into the home
 * page: opening a node fetches that project's own page and lifts the
 * server-rendered view out of it.
 */
export interface GalleryProject {
  id: string;
  href: string;
  name: string;
  accent: string;
  skills: string[];
}

/**
 * A "selected screens" satellite — shorter than a full case study, so it
 * gets its own diamond node instead of a circle. Opens with the same
 * in-place reveal as a project node, just onto a light surface instead of
 * the dark hero. `anchorId` (a `GalleryProject.id`) draws a connecting line
 * to the project it extends when one exists; unset, it floats standalone.
 */
export interface GalleryScreensNode {
  id: string;
  href: string;
  name: string;
  skills: string[];
  anchorId?: string;
}

/**
 * A publication satellite — gets its own square node. Opens with the same
 * in-place reveal as a screens node, onto the same light reading surface.
 * `anchorId` (a `GalleryProject.id`) draws a connecting line to the project
 * this research became a product for, same as `GalleryScreensNode`.
 */
export interface GalleryPublication {
  id: string;
  href: string;
  name: string;
  skills: string[];
  anchorId?: string;
}

export type GalleryKind = 'project' | 'screens' | 'publication';

/**
 * One row of the list view. Rendered to HTML at build time and never
 * serialised for the script: the graph's tooltips read their text back out of
 * the row's description, so each one exists in the page exactly once.
 */
export interface GalleryListItem {
  kind: GalleryKind;
  id: string;
  href: string;
  name: string;
  description: string;
  /** A project's own colour, for the dot in its badge — the same pairing as its
   * graph node. Other kinds have none. */
  accent?: string;
  /** Award names, shown as gold badges beside the title. */
  awards?: string[];
  /** Unlike a graph node's `skills`, never empty for an anchored item: there
   * is no connecting line here to imply them, so they are spelled out. */
  skills: string[];
}

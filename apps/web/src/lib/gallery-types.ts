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

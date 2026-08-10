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
  tagline: string;
}

/**
 * A "selected screens" satellite — shorter than a full case study, so it
 * gets its own diamond node instead of a circle. Plain links, not part of
 * the in-place reveal a project node gets: `anchorId` (a `GalleryProject.id`)
 * draws a connecting line to the project it extends when one exists; unset,
 * it floats standalone.
 */
export interface GalleryScreensNode {
  id: string;
  href: string;
  name: string;
  anchorId?: string;
}

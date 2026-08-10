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

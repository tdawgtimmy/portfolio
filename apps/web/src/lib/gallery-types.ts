/** Plain, serializable shape the Gallery component hands to the client script. */
export interface GalleryImage {
  src: string;
  srcset?: string;
  alt: string;
  aspectRatio: number;
  lqip?: string;
  dominantColor?: string;
}

export interface GalleryProject {
  id: string;
  href: string;
  name: string;
  accent: string;
  skills: string[];
  tagline: string;
  desc: string;
  challenge: string;
  year: string;
  role: string;
  cover: GalleryImage | null;
  screenshots: GalleryImage[];
  fullWriteupUrl: string | null;
}

/** Single source of truth for site chrome. Edit here, not in components. */
export const site = {
  name: 'Tim Major',
  role: 'Data Vis & Design Engineer',
  description:
    'Design engineering and product design work by Tim Major, focused on data visualization, design systems, and interfaces that hold up under real complexity.',
  // `||`, not `??`: an unset GitHub repository variable interpolates to an
  // empty string in CI, which `??` would happily accept as the site URL.
  url: import.meta.env.PUBLIC_SITE_URL || 'https://tmajor.design',
  locale: 'en',
  email: 'tim@tmajor.design',
  resumeUrl: '/Tim_Major_Resume.pdf',
} as const;

// The bespoke pages (Gallery at "/", About, Contact) draw their own
// work/about/contact nav via <PageFrame> and don't read this. This list is
// for the plain pages that still use <SiteHeader> — Notes and the per-
// project fallback route.
export const nav = [
  { href: '/', label: 'Work' },
  { href: '/about/', label: 'About' },
  { href: '/contact/', label: 'Contact' },
  { href: '/notes/', label: 'Notes' },
  { href: site.resumeUrl, label: 'Resume', download: true },
] as const;

export const socials = [
  { href: 'https://github.com/tdawgtimmy', label: 'GitHub' },
  { href: 'https://www.linkedin.com/in/t-major-vis/', label: 'LinkedIn' },
] as const;

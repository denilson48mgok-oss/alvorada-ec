/**
 * Prefix all internal links and public/ asset paths with Astro's BASE_URL
 * so the static site works seamlessly under GitHub Pages subpaths (/alvorada-ec/)
 * as well as root custom domains (/).
 */
export function withBase(path: string): string {
  if (/^(https?:|mailto:|tel:|data:)/i.test(path)) {
    return path;
  }

  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  const cleanPath = path.replace(/^\/+/, '');
  return `${normalizedBase}${cleanPath}`;
}

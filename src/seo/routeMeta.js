/** Spanish document metadata for the public SPA routes.
 *  Language stays in the URL-less toggle, so titles stay in Spanish.
 *  Descriptions reuse sentences already on each page. */

export const SITE_ORIGIN = 'https://www.mifarmaceuticopr.com';

export const OG_IMAGE = {
  url: `${SITE_ORIGIN}/logo.png`,
  width: '1000',
  height: '1000',
  alt: 'Mi Farmacéutico en PR',
};

/** Routes emitted as static HTML shells at build time (head only). */
export const PUBLIC_HTML_ROUTES = [
  '/',
  '/servicios',
  '/cuido',
  '/cuido/hospitales',
  '/cuido/hogares',
  '/cuido/en-el-hogar',
  '/cuido/enfermeria',
];

export const routeMeta = {
  '/': {
    title: 'Mi Farmacéutico en PR',
    description:
      'Empiece aquí su lista de medicamentos gratis y privada. Guía verificada de cuido y servicios farmacéuticos en Puerto Rico.',
  },
  '/cuido': {
    title: 'Cuido en Puerto Rico | Mi Farmacéutico en PR',
    description:
      'Directorios verificados de hospitales, hogares licenciados, cuido en el hogar y enfermería en Puerto Rico, con fuentes oficiales y costos documentados.',
  },
  '/cuido/hospitales': {
    title: 'Hospitales en Puerto Rico | Mi Farmacéutico en PR',
    description:
      'Directorio verificado de los 59 hospitales de Puerto Rico en CMS, con salas de emergencia, especialidades confirmadas y cierres marcados.',
  },
  '/cuido/hogares': {
    title: 'Hogares y cuidado prolongado en Puerto Rico | Mi Farmacéutico en PR',
    description:
      'Hogares licenciados por el Departamento de la Familia (SULME) y centros certificados por Medicare en Puerto Rico, con tarifas reportadas por región.',
  },
  '/cuido/en-el-hogar': {
    title: 'Cuido en el hogar en Puerto Rico | Mi Farmacéutico en PR',
    description:
      'Costos documentados de cuidadores en Puerto Rico y programas municipales de auxiliar en el hogar y ama de llaves (ADFAN).',
  },
  '/cuido/enfermeria': {
    title: 'Enfermería en el hogar en Puerto Rico | Mi Farmacéutico en PR',
    description:
      'Las 39 agencias de salud en el hogar certificadas por Medicare en Puerto Rico y cubierta de Medicare y Plan Vital.',
  },
  '/servicios': {
    title: 'Servicios | Mi Farmacéutico en PR',
    description:
      'Supervisión profesional para familias de la diáspora manejando cuidado desde 1,000 millas de distancia.',
  },
  '/acuerdo-de-servicio': {
    title: 'Acuerdo de servicio | Mi Farmacéutico en PR',
    description: 'Acuerdo de servicio y relevo de responsabilidad. Mi Farmacéutico en PR.',
  },
  '/success': {
    title: 'Pago exitoso | Mi Farmacéutico en PR',
    description: 'Gracias por elegir Mi Farmacéutico en PR. Su pago ha sido procesado exitosamente.',
  },
  '/canceled': {
    title: 'Pago cancelado | Mi Farmacéutico en PR',
    description: 'Su pago no fue procesado. No se realizaron cargos a su cuenta.',
  },
};

export function normalizePath(pathname) {
  if (!pathname) return '/';
  const path = pathname.split('?')[0].split('#')[0];
  if (path.length > 1 && path.endsWith('/')) return path.slice(0, -1);
  return path || '/';
}

export function canonicalUrl(pathname) {
  const path = normalizePath(pathname);
  return path === '/' ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}${path}`;
}

export function metaForPath(pathname) {
  const path = normalizePath(pathname);
  return { path, ...(routeMeta[path] || routeMeta['/']) };
}

function escapeAttr(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;');
}

function upsertMeta(html, attr, key, content) {
  const tag = `<meta ${attr}="${key}" content="${escapeAttr(content)}" />`;
  const re = new RegExp(`<meta\\s+${attr}="${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>`, 'i');
  if (re.test(html)) return html.replace(re, tag);
  return html.replace('</head>', `  ${tag}\n</head>`);
}

function upsertCanonical(html, href) {
  const tag = `<link rel="canonical" href="${escapeAttr(href)}" />`;
  if (/<link\s+rel="canonical"[^>]*>/i.test(html)) {
    return html.replace(/<link\s+rel="canonical"[^>]*>/i, tag);
  }
  return html.replace('</head>', `  ${tag}\n</head>`);
}

/** Swap <head> metadata in a built index.html. The body shell is unchanged. */
export function applyRouteMetaToHtml(html, pathname) {
  const meta = metaForPath(pathname);
  const url = canonicalUrl(meta.path);
  let next = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeAttr(meta.title)}</title>`);
  next = upsertMeta(next, 'name', 'description', meta.description);
  next = upsertCanonical(next, url);
  next = upsertMeta(next, 'property', 'og:title', meta.title);
  next = upsertMeta(next, 'property', 'og:description', meta.description);
  next = upsertMeta(next, 'property', 'og:url', url);
  next = upsertMeta(next, 'property', 'og:type', 'website');
  next = upsertMeta(next, 'property', 'og:image', OG_IMAGE.url);
  next = upsertMeta(next, 'property', 'og:image:width', OG_IMAGE.width);
  next = upsertMeta(next, 'property', 'og:image:height', OG_IMAGE.height);
  next = upsertMeta(next, 'property', 'og:image:alt', OG_IMAGE.alt);
  next = upsertMeta(next, 'name', 'twitter:card', 'summary');
  return next;
}

function upsertDocumentMeta(attr, key, content) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

/** Apply the same tags in the browser after a client-side navigation. */
export function applyRouteMetaToDocument(pathname) {
  const meta = metaForPath(pathname);
  const url = canonicalUrl(meta.path);
  document.title = meta.title;
  upsertDocumentMeta('name', 'description', meta.description);
  let canonical = document.head.querySelector('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.setAttribute('rel', 'canonical');
    document.head.appendChild(canonical);
  }
  canonical.setAttribute('href', url);
  upsertDocumentMeta('property', 'og:title', meta.title);
  upsertDocumentMeta('property', 'og:description', meta.description);
  upsertDocumentMeta('property', 'og:url', url);
  upsertDocumentMeta('property', 'og:type', 'website');
  upsertDocumentMeta('property', 'og:image', OG_IMAGE.url);
  upsertDocumentMeta('property', 'og:image:width', OG_IMAGE.width);
  upsertDocumentMeta('property', 'og:image:height', OG_IMAGE.height);
  upsertDocumentMeta('property', 'og:image:alt', OG_IMAGE.alt);
  upsertDocumentMeta('name', 'twitter:card', 'summary');
}

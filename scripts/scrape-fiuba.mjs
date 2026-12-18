import { pathToFileURL } from 'node:url';

const INDEX_URL = 'https://www.fi.uba.ar/investigacion/areas-de-investigacion/bioingenieria';
const ORIGIN = new URL(INDEX_URL).origin;

function sourceUrl(path) {
  const url = new URL(path, ORIGIN);
  if (url.origin !== ORIGIN || url.protocol !== 'https:') {
    throw new Error(`Enlace FIUBA inválido: ${url}`);
  }
  return url.href;
}

export function parsePage(html) {
  const match = html.match(/<script\b(?=[^>]*\bid="__NEXT_DATA__")(?=[^>]*\btype="application\/json")[^>]*>([\s\S]*?)<\/script>/i);
  if (!match) throw new Error('No se encontró la información estructurada de FIUBA');
  const navigation = JSON.parse(match[1]).props?.pageProps?.navegacion;
  const page = navigation?.vinculo?.find(link => link.pagina?.componentes)?.pagina;
  if (!navigation || !page) throw new Error('Cambió la estructura de la página de FIUBA');
  return { navigation, page };
}

export function groupLinks(html) {
  const { page } = parsePage(html);
  const listings = page.componentes.filter(component => component.__component === 'paginas.navegacion-listado');
  const groups = listings.flatMap(listing => (listing.links ?? []).map(link => link.navegacion));
  if (!groups.length || groups.some(group => !group?.nombre || !group.seo_url)) {
    throw new Error('No se encontraron enlaces válidos a los grupos');
  }
  return groups.map(group => ({ name: group.nombre, url: sourceUrl(group.seo_url) }));
}

export function groupDetails(html) {
  const { page } = parsePage(html);
  const text = page.componentes
    .filter(component => component.__component === 'paginas.texto-con-formato')
    .map(component => component.texto ?? '').join('\n');
  if (!text) throw new Error('No se encontró el texto del grupo');
  const contact = text.match(/\*\*Contacto:\*\*([\s\S]*?)(?:\n\s*---|\n\s*\*\*|$)/i)?.[1];
  if (!contact) throw new Error('No se encontró el contacto del grupo');
  const lines = contact.split('\n').map(line => line.replace(/\u200b/g, '').trim()).filter(Boolean);
  const responsible = lines.find(line => /^Responsable:/i.test(line));
  const email = contact.match(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/)?.[0];
  const topicSection = text.match(/\*\*Áreas temáticas:\*\*([\s\S]*?)(?:\n\s*---|\n\s*\*\*|$)/i)?.[1];
  if (!topicSection) throw new Error('No se encontraron las áreas temáticas del grupo');
  const topics = topicSection.split('\n')
    .map(line => line.trim().match(/^\.\s+(.+)/)?.[1])
    .filter(Boolean)
    .map(topic => topic.split(/[:(]/, 1)[0].trim())
    .filter(Boolean);
  if (!topics.length) throw new Error('No se encontraron temas válidos del grupo');
  const links = (page.menu_lateral?.links ?? []).map(link => link.navegacion);
  if (links.some(link => !link?.nombre || !link.seo_url)) throw new Error('Enlace lateral inválido');
  return {
    affiliation: lines[0],
    ...(responsible && { responsible: responsible.replace(/^Responsable:\s*/i, '') }),
    ...(email && { email }),
    topics,
    links: links.map(link => ({ name: link.nombre, url: sourceUrl(link.seo_url) })),
  };
}

async function get(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  if (new URL(response.url).origin !== ORIGIN) throw new Error(`Redirección inesperada: ${response.url}`);
  return response.text();
}

export async function scrape() {
  const groups = groupLinks(await get(INDEX_URL));
  const result = [];
  for (const group of groups) {
    result.push({ ...group, ...groupDetails(await get(group.url)) });
  }
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  scrape().then(groups => console.log(JSON.stringify(groups, null, 2))).catch(error => {
    console.error(`Error al consultar FIUBA: ${error.message}`);
    process.exitCode = 1;
  });
}

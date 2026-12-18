import assert from 'node:assert/strict';
import { test } from 'node:test';
import { groupDetails, groupLinks } from './scrape-fiuba.mjs';

function fixture(page) {
  const data = { props: { pageProps: { navegacion: { vinculo: [{ pagina: page }] } } } };
  return `<script id="__NEXT_DATA__" type="application/json">${JSON.stringify(data)}</script>`;
}

test('extracts group names and resolves both FIUBA link formats', () => {
  const html = fixture({ componentes: [{ __component: 'paginas.navegacion-listado', links: [
    { navegacion: { nombre: 'Grupo A', seo_url: '/areas-de-investigacion/a' } },
    { navegacion: { nombre: 'Grupo B', seo_url: '/investigacion/b' } },
  ] }] });
  assert.deepEqual(groupLinks(html), [
    { name: 'Grupo A', url: 'https://www.fi.uba.ar/areas-de-investigacion/a' },
    { name: 'Grupo B', url: 'https://www.fi.uba.ar/investigacion/b' },
  ]);
});

test('extracts contacts and linked pages without inventing missing fields', () => {
  const html = fixture({
    componentes: [{ __component: 'paginas.texto-con-formato', texto: '**Contacto:**  \nInstituto de prueba  \nResponsable: Dra. Ejemplo  \nCorreo: [test@example.org](mailto:test@example.org)\n\n---\n\n**Áreas temáticas:**\n. Tema uno\n. Tema dos: descripción\n. Tema tres (detalle)\n\n**Otra sección:**\n. No incluir' }],
    menu_lateral: { links: [{ navegacion: { nombre: 'Integrantes', seo_url: '/grupo/integrantes' } }] },
  });
  assert.deepEqual(groupDetails(html), {
    affiliation: 'Instituto de prueba', responsible: 'Dra. Ejemplo', email: 'test@example.org', topics: ['Tema uno', 'Tema dos', 'Tema tres'],
    links: [{ name: 'Integrantes', url: 'https://www.fi.uba.ar/grupo/integrantes' }],
  });
  assert.deepEqual(groupDetails(fixture({ componentes: [{ __component: 'paginas.texto-con-formato', texto: '**Contacto:**\nDepartamento\n\n---\n\n**Áreas temáticas:**\n. Tema' }] })), { affiliation: 'Departamento', topics: ['Tema'], links: [] });
});

test('fails explicitly when FIUBA markup changes or links point elsewhere', () => {
  assert.throws(() => groupLinks('<html></html>'), /estructurada/);
  assert.throws(() => groupLinks(fixture({ componentes: [] })), /enlaces válidos/);
  assert.throws(() => groupLinks(fixture({ componentes: [{ __component: 'paginas.navegacion-listado', links: [{ navegacion: { nombre: 'A', seo_url: 'https://example.org/' } }] }] })), /inválido/);
  assert.throws(() => groupDetails(fixture({ componentes: [{ __component: 'paginas.texto-con-formato', texto: 'Sin contacto' }] })), /contacto/);
  assert.throws(() => groupDetails(fixture({ componentes: [{ __component: 'paginas.texto-con-formato', texto: '**Contacto:**\nDepartamento\n\n---' }] })), /áreas temáticas/);
});

# Instituto de Ingeniería Biomédica

Sitio estático del IIBM, preparado para publicarse con GitHub Pages. Para verlo localmente, abrí `index.html` en un navegador; no requiere instalación ni compilación.

El contenido del instituto se edita en `index.html` y los estilos en `stylesheets/stylesheet.css`. La página del Grupo de Rehabilitación está en `grupos/rehabilitacion/index.html`. Las secciones con avisos provisionales pueden completarse con información confirmada, incluidos los integrantes y recursos del proyecto del grupo, las materias, la historia y los datos de contacto del instituto.

## Consulta de grupos FIUBA

Para consultar los nombres, enlaces, contactos, áreas temáticas y páginas relacionadas publicados por FIUBA, ejecutá `node scripts/scrape-fiuba.mjs > grupos-fiuba.json` con Node.js 18 o posterior. El archivo JSON es una instantánea para revisión: verificá y actualizá el contenido del sitio manualmente; el comando no modifica las páginas. Si FIUBA cambia el formato o una consulta falla, el script termina con un error. Para probarlo sin red, ejecutá `node --test scripts/scrape-fiuba.test.mjs`.

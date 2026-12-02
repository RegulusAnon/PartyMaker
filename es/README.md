# Party Maker — editor de fichas de partidos políticos

Editor de **fichas (infoboxes) de partidos políticos** al estilo clásico de Wikipedia, con vista previa en vivo y exportación a **PNG de alta resolución**, wikitexto, HTML, JSON y enlace para compartir. Hermano de [wikiboxmileditor](https://github.com/RegulusAnon/wikiboxmileditor) (conflictos militares), inspirado en [PartyBox](https://theameliamay.github.io/PartyBox/), con muchos más campos y opciones.

**Sitio:** https://regulusanon.github.io/PartyMaker/es/

**Idiomas:** [Português](../README.md) · [English](../en/README.md) · Español · [Français](../fr/README.md) · [Русский](../ru/README.md)

**Powered by Patheon Team**

---

## Cómo se usa

1. Abre el sitio (o `es/index.html` directamente desde el disco: no hace falta servidor ni instalación).
2. Elige un ejemplo en **Ejemplos…** o empieza de cero con **Limpiar**.
3. Edita los campos de la izquierda; la ficha de la derecha cambia con cada tecla.
4. Haz clic en una fila de la ficha para saltar directamente al campo correspondiente.
5. Pulsa **Exportar PNG** y elige la resolución (2×, 3× o 4×) y el margen.

El proyecto se guarda automáticamente en el navegador (`localStorage`). Para llevarlo a otro ordenador, usa **Guardar JSON** / **Abrir** o **Enlace**.

### Formato en los campos

| Escribes | Resultado en la ficha |
|---|---|
| `[[Socialdemocracia]]` | enlace azul |
| `[[Partido X\|PX]]` | enlace azul con el texto "PX" |
| `'''negrita'''` / `''cursiva''` | **negrita** / *cursiva* |
| `<br />` o Intro (en áreas de texto) | salto de línea |

## Funciones

- **Vista previa en vivo** sobre una hoja de artículo (con párrafo inicial generado automáticamente) o en modo **Solo la ficha**; zoom del 150 %.
- **Aspecto fiel a Wikipedia:** bordes `#a2a9b1`, fondo `#f8f9fa`, texto `#202122`, enlaces `#3366cc`, `border-spacing` de 3 px, ancho en `em`, tipografía sans-serif (`-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Lato, Helvetica, Arial, sans-serif`), tamaños de Vector 2022 (14,08 px) o Vector clásico (12,32 px). Sin color de partido, la cabecera queda transparente, igual que un `colorcode` vacío en Wikipedia.
- **Cabecera con el color del partido** en tres estilos (relleno, franja, neutro), con contraste del texto automático o manual.
- **Información básica:** nombre, nombre nativo, siglas, país, eslogan, himno, fundación, disolución, sitio web.
- **Imágenes:** logo, bandera del partido y símbolo electoral, por subida local (con miniatura) o URL, con ancho ajustable, ancho completo y pie de imagen.
- **Colores oficiales y de facto ilimitados** (selector + hex + nombre); el primer color oficial rellena la cabecera.
- **Listas dinámicas** (añadir, quitar, arrastrar o mover con flechas): cargos y líderes, trayectoria (escisión, fusión, predecesor, sucesor), ideologías, afiliaciones, alas, cámaras, campos personalizados (fila, cabecera o texto ancho).
- **Posición política** en texto, con **espectro visual** opcional y campos separados **social/fiscal**. También opcional: **brújula política** de dos ejes (económico izquierda/derecha × social libertario/autoritario, de −10 a +10) con cuadrantes de colores. Arrastra el punto o usa los controles. Aparece en la ficha, en el PNG y, como comentario, en el wikitexto.
- **Organización:** sede, periódico, think tank, afiliados + año, religión.
- **Representación:** cámaras con barra de composición "escaños / total" (color de la barra ajustable).
- **Resultados electorales:** tabla editable (filas y columnas libres) dentro de la ficha.
- **Orden de las secciones** arrastrando y soltando, con opción de ocultar cada sección o darle una cabecera de color.
- **Notas (opcional):** una nota por línea, numeradas al pie de la ficha y exportadas como `footnotes` en el wikitexto.
- **Ala paramilitar / brazo armado** entre las sugerencias de alas, para partidos reales o hipotéticos.
- **Mostrar/ocultar campos vacíos.**
- **Deshacer/rehacer** (Ctrl+Z / Ctrl+Y) y **Limpiar**.
- **Exportaciones:**
  - **PNG** a 2×/3×/4×, solo la ficha, fondo blanco, margen opcional; descargar o copiar al portapapeles.
  - **HTML** autónomo con el CSS incrustado.
  - **Wikitexto** para `{{Infobox political party}}` (+ tabla `wikitable` de resultados).
  - **JSON** del proyecto (con imágenes incrustadas) para guardar/abrir.
  - **Enlace para compartir:** el proyecto va comprimido dentro del propio enlace (`#p=…`), sin servidor.
- **Ejemplos ficticios:** Partido de la Aurora Democrática, Unión Liberal Conservadora, Alianza Verde Federal.
- **Ejemplos reales**, con datos de las fichas de la Wikipedia en inglés (diciembre de 2026): Partido Comunista de la Unión Soviética, Partido Nacional Fascista, Partido de Acción Popular (Singapur), Partido Liberal Democrático (Japón) y MPLA (Angola). Usan todas las funciones: colores, escaños, resultados electorales, alas, espectro, brújula y notas. Las posiciones en la brújula son estimaciones editoriales, no datos de Wikipedia.
- **Cinco idiomas:** portugués, inglés, español, francés y ruso, cada uno con su página (`/`, `/en/`, `/es/`, `/fr/`, `/ru/`) y su README. El selector de idioma cambia de página sin perder el proyecto, y las etiquetas de la ficha pueden estar en un idioma distinto al de la interfaz.
- **Tema claro/oscuro**, diseño adaptable (pestañas Editor/Vista previa en el móvil), navegación por teclado, etiquetas accesibles y foco visible.
- **Funciona sin conexión**: ninguna CDN; `html2canvas` está en `vendor/`.

## Cómo se genera el PNG

La ficha se dibuja fuera de la pantalla con el mismo CSS de la vista previa y la rasteriza [html2canvas](https://html2canvas.hertzen.com/) (copia local en `vendor/`). Los logos en SVG se convierten antes en mapa de bits a la resolución elegida para que no se deformen. Si html2canvas falla, entra un renderizador alternativo por SVG `foreignObject`.

Las imágenes por **URL** solo entran en el PNG si el sitio de origen permite CORS; si no, el editor avisa. Para asegurarte, descarga la imagen y usa **Subir archivo**.

## Estructura

```text
index.html                 página en portugués (fuente única del HTML)
en/ es/ fr/ ru/            página y README de cada idioma (index.html generado)
tools/gen-langs.py         genera en/ es/ fr/ ru/index.html a partir de index.html
style.css                  estilos de la interfaz
script.js                  estado, editor, ficha (CSS en BOX_CSS), exportaciones, traducciones (I18N)
vendor/html2canvas.min.js  html2canvas 1.4.1 (MIT)
```

El CSS de la ficha está en `script.js` (constante `BOX_CSS`) para que la vista previa, el PNG y el HTML exportado usen exactamente las mismas reglas.

Las páginas de idioma usan los mismos `style.css`, `script.js` y `vendor/` de la raíz. Al cambiar `index.html`, ejecuta `python3 tools/gen-langs.py` para actualizarlas.

## Créditos

- Desarrollo: **Patheon Team**.
- Inspiración: [PartyBox](https://theameliamay.github.io/PartyBox/) y [wikiboxmileditor](https://github.com/RegulusAnon/wikiboxmileditor).
- [html2canvas](https://github.com/niklasvh/html2canvas) © Niklas von Hertzen, licencia MIT (`vendor/html2canvas.LICENSE`).
- Estilo visual basado en las fichas de Wikipedia. Proyecto independiente, sin afiliación con Wikipedia ni con la Fundación Wikimedia; no se usa ningún logotipo de esas marcas. Los ejemplos son ficticios.

Licencia MIT — ver `LICENSE`.

---

**Powered by Patheon Team**

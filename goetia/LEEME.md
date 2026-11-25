# Ars Goetia · guía de los 72 espíritus (sitio estático)

Sin dependencias ni paso de compilación: HTML + CSS + JS. Funciona en GitHub Pages,
en cualquier hosting estático y también abriendo `index.html` con doble clic.

## Estructura

```
index.html            Estructura y textos de Introducción, Jerarquía y Fuentes
css/estilo.css        Aspecto (colores en las variables de :root)
js/app.js             Índice, buscador, filtros, fichas y navegación (#slug)
data/espiritus.js     LOS DATOS DE LOS 72 ESPÍRITUS  <- aquí se amplía el contenido
img/ilustraciones/    NN-slug.jpg   (ilustración del espíritu)
img/sellos/           NN-slug.png   (sello negro, fondo transparente)
img/sellos-oro/       NN-slug.png   (sello dorado, para las tarjetas del índice)
fonts/                Crimson Text (licencia OFL incluida)
```

## Ampliar descripciones poco a poco

Abre `data/espiritus.js` y localiza el espíritu. Cada uno es un objeto:

```js
{
 "n": 9, "slug": "paimon", "nombre": "Paimon",
 "variantes": ["Paymon"], "rango": "Rey", "legiones": 200, "orden": "Dominaciones",
 "ambitos": ["Artes y ciencias", "Dignidades"],
 "aspecto": "...", "oficio": "...", "notas": "...",
 "angel": "Haziel", "decanato": "...", "turno": "diurno", "regente": "el Sol",
 "ampliacion": []          // <- añade aquí párrafos nuevos
}
```

- Para añadir contenido sin tocar lo existente, rellena `ampliacion` con una lista de párrafos;
  aparecerán bajo el título «Más información» (solo si la lista no está vacía):
  `"ampliacion": ["Primer párrafo con <i>cursiva</i>.", "Segundo párrafo."]`
- Los textos admiten HTML en línea (`<i>`, `<b>`, `<a href="...">`).
- Si `notas` está vacío (`""`), ese bloque no se muestra.
- El buscador del índice también busca dentro de lo que añadas.
- Cuidado con las comillas dobles dentro de un texto: escápalas (`\"`) o usa «comillas latinas».

## Publicar

Copia la carpeta entera a tu web (por ejemplo `/goetia/`). Todas las rutas son relativas,
así que funciona en cualquier subcarpeta. Cada espíritu tiene enlace directo: `.../goetia/#paimon`.

## Créditos y licencias

- Sellos: vectorizaciones de la edición Mathers y Crowley (1904) del repositorio
  `kvgrimorium/ars-goetia-svg-sigils` (CC0); diseños originales en dominio público.
- Ilustraciones: repositorio `Tabirly/ars-goetia`. **No declara licencia**: antes de publicarlas
  en abierto, pide permiso a su autor o reemplaza los archivos de `img/ilustraciones/`
  (mismo nombre de archivo y no hace falta tocar nada más).
- Tipografía: Crimson Text, SIL Open Font License.

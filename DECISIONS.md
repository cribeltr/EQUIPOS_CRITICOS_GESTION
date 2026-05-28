# Decisiones de arquitectura

Formato ADR liviano. Cada entrada es inmutable salvo por su campo `Estado`.

---

## 001 · Stack vanilla, sin frameworks, fuentes partidas en `/src/`

**Fecha**: 2026-05-28
**Estado**: aceptada

**Contexto**: CLAUDE.md §4 manda HTML5 + CSS3 + JS vanilla, sin npm. El usuario único (Cristian) abrirá un único archivo en su navegador. Pero un solo archivo monolítico de >2000 líneas mezclando HTML/CSS/JS es difícil de mantener.

**Decisión**: separar el código fuente en `/src/index.html`, `/src/styles.css`, `/src/app.js`, `/src/grabador.js`. Concatenarlos en build-time a `/dist/gestion_mp_hhha.html`.

**Razón**: facilita la mantención sin violar la restricción de "HTML autocontenido en producción". El paso de build es invisible para Cristian.

**Alternativas consideradas**:
- Un solo archivo: rechazado por mantenibilidad.
- Carga modular con `<script type="module">`: rechazada porque el archivo final no sería autocontenido cuando se abra desde `file://`.

**Consecuencias**: cada cambio requiere correr `python3 build.py` antes de publicar el HTML.

---

## 002 · Build script en Python en vez de Bash

**Fecha**: 2026-05-28
**Estado**: aceptada

**Contexto**: CLAUDE.md §3 permite `build.sh` o `build.py`. Las concatenaciones simples con `cat` requieren escape manual de `</script>` dentro de los JS, y el manejo de patrones con `sed` es frágil con caracteres especiales.

**Decisión**: `build.py` con `pathlib`, `re.sub` y reemplazo seguro de `</script>` por `<\/script>`.

**Razón**: Python preinstalado, sin dependencias, regex robusto, fácil de leer.

**Alternativas consideradas**:
- `cat` + `sed`: rechazado por frágil con escapes.
- Webpack/Rollup/esbuild: rechazado por CLAUDE.md §4 (sin dependencias npm).

**Consecuencias**: depender de Python 3.6+ en la máquina donde se compila.

---

## 003 · Render perezoso del Gantt por familia (acordeón colapsado)

**Fecha**: 2026-05-28
**Estado**: aceptada

**Contexto**: la programación 2026 tiene 965 entradas en 6 familias. Renderizar 965 filas × 12 meses = 11.580 celdas al cargar la pestaña daría lag perceptible al primer click.

**Decisión**: cada familia se muestra como un acordeón colapsado por defecto. Al hacer click en la cabecera, se renderiza la tabla del Gantt esa única vez (cache en `data-rendered="1"`).

**Razón**: minimiza el costo inicial. El uso natural (buscar una familia particular) se sirve igual.

**Alternativas consideradas**:
- Virtualización por filas: más complejo, innecesario para el volumen actual.
- Render eager con paginación: rompe la experiencia "Gantt anual completa".

**Consecuencias**: si una familia tiene >500 equipos, expandirla puede tardar ~200ms. Aceptable. Si crece, virtualizar.

---

## 004 · Búsqueda con normalización NFD (tolerante a tildes)

**Fecha**: 2026-05-28
**Estado**: aceptada

**Contexto**: usuarios chilenos suelen tipear sin tildes ("anestesia" en vez de "Anestesia"); además los datos vienen con caracteres `°`, acentos, etc. Una búsqueda case-sensitive o sensible a diacríticos sería frustrante.

**Decisión**: función `norm()` aplica `toLowerCase()` + `normalize("NFD")` + remoción de combining diacritics (U+0300 a U+036F). Tanto la query como el blob a comparar pasan por `norm`.

**Razón**: estándar y rápido, soportado nativamente en navegadores modernos.

**Consecuencias**: la búsqueda no distingue entre `N°` y `n` (no es problema).

---

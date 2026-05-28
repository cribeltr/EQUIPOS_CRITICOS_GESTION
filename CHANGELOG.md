# Changelog

Registro cronológico de cambios. Más reciente arriba.

---

## [2026-05-28 00:00] · Build inicial V1 del Sistema de Gestión MP · HHHA

**Pedido por Cristian**: construir el HTML autocontenido desde cero, sin considerar el HTML previo adjunto, usando `data.json` como fuente de verdad.

**Archivos tocados**:
- `CLAUDE.md` (raíz, copiado del adjunto)
- `data/data.json` (copiado del adjunto, 658 KB)
- `src/index.html`, `src/styles.css`, `src/app.js`, `src/grabador.js`
- `build.py`
- `dist/gestion_mp_hhha.html` (generado, 709 KiB)
- `STATUS.md`, `CHANGELOG.md`, `BACKLOG.md`, `DECISIONS.md`, `TESTS.md` (creados)

**Cambios**:
- Scaffolding del repo con la estructura `/src/`, `/dist/`, `/data/`, `/docs/`.
- Estilos editoriales con paleta papel hueso + tinta + verde médico, tipografías Fraunces / IBM Plex Sans / JetBrains Mono, densidad alta, sin sombras chillonas ni animaciones gratuitas (CLAUDE.md §10).
- Dashboard con 5 KPIs y 4 paneles: alertas >30 días, pendientes abiertos, MP del mes, últimos eventos.
- Programación MP con Gantt anual agrupada por familia, render perezoso al expandir, columna de equipo sticky.
- Eventos, Equipos, Pendientes: tablas densas con filtros y búsqueda libre normalizada (sin tildes / case-insensitive).
- Hoja de vida modal: metadata + gantt-strip 12 meses + pendientes vigentes + bitácora cronológica con todas las referencias (folio, OC, envío, cotización, empresa, técnico, ejecutor).
- Import/Export JSON del estado completo.
- Grabación de uso (telemetría local) con 9 tipos de eventos según CLAUDE.md §3.3; descarga JSON con esquema versionado `1.0`.
- Build con `python3 build.py` (sin dependencias) que concatena en un HTML autocontenido.

**Decisiones tomadas** (ver `DECISIONS.md`):
- ADR-001 Stack vanilla sin frameworks, fuentes en `/src/` partidas.
- ADR-002 Build con Python en vez de bash (más robusto al escape).
- ADR-003 Render perezoso del Gantt por familia (acordeón colapsado por defecto).
- ADR-004 Búsqueda con normalización NFD para tolerar tildes y diacríticos.

**Riesgos identificados y mitigados**:
- 965 equipos en programación: mitigado con acordeón colapsado por familia + render perezoso.
- `</script>` accidental dentro de scripts inlined: mitigado en `build.py` con escape `<\/script>`.
- Combining-diacritics range escrito como literal: cambiado a `̀-ͯ` para legibilidad y robustez.

**Verificaciones realizadas**:
- `python3 build.py` ejecuta sin errores y produce HTML de 709 KiB (objetivo <2 MB ✓).
- `node -c` valida sintaxis de `src/grabador.js` y `src/app.js` sin errores.
- Re-extracción del `<script type="application/json">` desde `dist/gestion_mp_hhha.html` y `json.loads` confirma integridad: 966 equipos, 55 eventos, 30 pendientes, 965 entradas de programación.
- Conteo de bloques `<script>` y `<style>` inlineados: 2 scripts + 1 style + 1 application/json, conforme a lo esperado.

**Pendientes para el siguiente paso**:
- Validación en navegador con Cristian.
- Ejecutar el checklist completo de `TESTS.md` mano a mano.

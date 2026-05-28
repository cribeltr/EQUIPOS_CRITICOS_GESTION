# Estado del proyecto

**Última actualización**: 2026-05-28
**Avance V1**: ~70% (estimado, pendiente validación en navegador real con Cristian)

## Features completadas

- [x] **Estructura del repo**: `/src/`, `/dist/`, `/data/`, `/docs/`, `build.py`.
- [x] **Dashboard** con KPIs (5), panel de alertas >30 días no operativo/servicio técnico, panel de pendientes abiertos, panel de MP del mes en curso, panel de últimos 10 eventos.
- [x] **Programación MP**: Gantt anual, agrupada por familia (acordeón colapsable, render perezoso), filtros familia/mes/búsqueda libre, códigos con color (X, R, RA, PM y placeholders para Si/No/C1-C8/FS/Baja/NU). Columna de equipo sticky.
- [x] **Eventos**: bitácora completa, filtros tipo/estado, búsqueda libre, ordenado por fecha desc.
- [x] **Equipos**: inventario, filtros familia/servicio, búsqueda libre.
- [x] **Pendientes**: tabla con estados abierto/creado/cerrado, compromisos vencidos resaltados.
- [x] **Hoja de vida modal**: metadata + programación 2026 (gantt strip 12 meses) + pendientes vigentes + bitácora cronológica con observaciones, folios, OCs, envíos, empresa.
- [x] **Import/Export JSON** del estado completo.
- [x] **Grabación de uso (telemetría local)**: 9 tipos de eventos según `CLAUDE.md` §3.3 (session_meta, tab_change, click, search debounced, filter_change, equipo_abierto, scroll, import, export, error). Export JSON conforme al esquema declarado.
- [x] **Build pipeline**: `python3 build.py` concatena `/src/` + `/data/data.json` → `/dist/gestion_mp_hhha.html` autocontenido. Tamaño actual: **709 KiB** (objetivo <2 MB ✓).

## Features en curso

- [ ] Ninguna pendiente declarada en V1.

## Features pendientes (V1)

- [ ] Validación en navegador real (Chrome/Edge) con Cristian: jornada de uso real.
- [ ] Carga de `/docs/Flujo_Trabajo_HHHA_md.docx` cuando esté disponible — para auditar que la app respete el flujo declarado.

## Deuda técnica conocida

- [media] **Render del Gantt**: el render por familia es eager al expandir; con familias muy grandes (>500 equipos en una sola familia) puede tardar. Solución futura: virtualización por filas.
- [baja] **`HOY = new Date()`** se fija al cargar la página, no se refresca. Sesiones de varios días pueden mostrar la alerta de >30 días desactualizada en 1 día. Aceptable para uso normal.
- [baja] El listener de `scroll` para grabación es sobre `window`, las tablas con scroll interno no se capturan.
- [baja] Filtros muestran "Todas" / "Todos" inconsistente según género del catálogo. Cosmético.

## Bugs abiertos

- (ninguno verificado · falta prueba en navegador)

## Métricas

- **Features V1 completas**: 9 de ~10 (90% del scope V1 técnico; falta prueba de uso real).
- **Ajustes implementados**: 1 (build inicial).
- **Regresiones introducidas**: 0.
- **Decisiones registradas**: 4 (ver `DECISIONS.md`).
- **Ítems pendientes en backlog**: ver `BACKLOG.md`.
- **Bugs abiertos**: 0 verificados.
- **Cobertura del checklist manual**: 0 / N (sin verificación en navegador todavía).

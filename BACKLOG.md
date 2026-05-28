# Backlog

Lista priorizada de mejoras y deuda futura.
Cada ítem: origen · prioridad · complejidad (S/M/L) · dependencias.

---

## Alta

- **Validar V1 en navegador real con Cristian** — origen: autoauditoría · S · sin dependencias.
  Cargar `dist/gestion_mp_hhha.html` en Chrome, recorrer las 5 pestañas, abrir 3-5 hojas de vida, grabar una sesión de 5 minutos, importar/exportar y validar.
- **Incorporar `Flujo_Trabajo_HHHA_md.docx` a `/docs/`** — origen: CLAUDE.md §2 · S · requiere que Cristian lo entregue.
  Sin él no podemos auditar fidelidad al flujo real.
- **Tests de regresión documentados** — origen: CLAUDE.md §7 · M · ya hay base en `TESTS.md`, falta ampliar escenarios borde.

## Media

- **Filas de pendientes dentro del modal son clickeables pero no hacen nada** — origen: grabación de Cristian 2026-05-28 (eventos t=114434, 115885, 117082 · 3 clicks consecutivos sobre la misma fila del pendiente en la hoja de vida de `2-126872`) · S.
  Decidir qué debe hacer ese click: abrir un detalle ampliado del pendiente (descripción, tareas, seguimientos, adjuntos), permitir cambio de estado, o simplemente quitar el cursor pointer si no debe ser clickeable. Conversar con Cristian antes de implementar.
- **Persistencia en `localStorage`** — origen: CLAUDE.md §3.2 · M · requiere ADR previo. Auto-guardar el estado tras cada cambio + restaurar al cargar.
- **Sincronización con Google Sheets** — origen: CLAUDE.md §3.2 · L · requiere ADR + autenticación.
- **Códigos de resultado en programación** — origen: CLAUDE.md §3.1 · M · cuando los datos incluyan `Si/No/C1-C8/FS/Baja/NU`, validar render con código doble (prog + res) y agregar al CSS los colores faltantes (ya están definidos).
- **Filtros adicionales en programación**: por responsable, por carpeta. Origen: posible necesidad operativa · S.
- **Búsqueda global** desde el header (cmd/ctrl+K) que cruce equipos + eventos + pendientes. Origen: idea propia · M.

## Baja

- **Atajos de teclado**: `1-5` para cambiar de pestaña, `/` para enfocar búsqueda, `Esc` para cerrar modal (este ya está). Origen: idea propia · S.
- **Modo impresión / PDF** de la hoja de vida. Origen: posible flujo administrativo · M.
- **Virtualización del Gantt** si alguna familia crece >500 equipos. Origen: DECISIONS.md ADR-003 · M.
- **Auto-alojar Google Fonts** para uso offline real. Origen: CLAUDE.md §4 · M.
- **Captura de scroll dentro de tablas con overflow** (actualmente solo se captura el scroll de `window`). Origen: STATUS.md deuda · S.
- **IA para análisis de observaciones libres** — origen: CLAUDE.md §13 · L · V2.
- **Autenticación con cuenta Gmail** — origen: CLAUDE.md §13 · L · V2.

## Ideas a evaluar

- Vista "Calendario" de eventos próximos / vencimientos.
- Indicadores de actividad por servicio (heatmap por mes).
- Alerta de "equipos sin programación 2026 ni eventos" → posibles bajas o duplicados.

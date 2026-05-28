# Tests · checklist manual de verificación

Estos son los escenarios que se ejecutan mentalmente (o en el navegador) en cada autoauditoría.
Marcar `[x]` cuando se haya validado y `[!]` si se detecta regresión.

---

## Bootstrap

- [ ] Al abrir `dist/gestion_mp_hhha.html` no aparece error en la consola.
- [ ] El header muestra `Gestión MP · HHHA · 2026` y las 5 pestañas.
- [ ] Pestaña Dashboard se muestra activa por defecto.
- [ ] El footer indica origen y fecha de generación de los datos.

## Dashboard

- [ ] Los 5 KPIs muestran números coherentes (equipos, no operativos, alertas, pendientes, MP del mes).
- [ ] Panel "Alertas > 30 días" lista equipos cuyo último evento es `no operativo` o `Envío a Serv. Técnico` con > 30 días desde la fecha.
- [ ] Panel "Pendientes abiertos" lista pendientes con estado `abierto` o `creado`, ordenados por fecha de compromiso ascendente.
- [ ] Pendientes con compromiso vencido aparecen en color terracota.
- [ ] Panel "MP del mes en curso" agrupa por familia y cuenta equipos correctamente.
- [ ] Panel "Últimos eventos" muestra los 10 más recientes ordenados desc.
- [ ] Click en cualquier fila de cualquier panel abre la hoja de vida del equipo correcto.

## Programación MP

- [ ] Se ven 6 familias como acordeones colapsados.
- [ ] Click en cabecera de familia expande/colapsa.
- [ ] Al expandir por primera vez la tabla Gantt se renderiza con 12 columnas de meses.
- [ ] Columna izquierda (inventario + descripción) queda sticky al hacer scroll horizontal.
- [ ] Cabecera de meses queda sticky al hacer scroll vertical dentro del acordeón.
- [ ] Códigos `X`, `R`, `RA`, `PM` se renderizan con sus colores correctos.
- [ ] Filtro de familia oculta otras familias.
- [ ] Filtro de mes deja visibles solo equipos con valor en ese mes.
- [ ] Búsqueda libre encuentra por inventario, equipo, marca, modelo, servicio, ubicación, responsable.
- [ ] Búsqueda tolera tildes ("anestesia" = "Anestesia").
- [ ] Contador de equipos arriba a la derecha refleja el filtrado.
- [ ] Click en una fila abre la hoja de vida del equipo.

## Eventos

- [ ] La tabla muestra los 55 eventos por defecto.
- [ ] Filtro "Tipo" tiene las 5 categorías reales.
- [ ] Filtro "Estado equipo" tiene operativo / no operativo.
- [ ] Búsqueda encuentra por folio, OC, observación, ejecutor, empresa.
- [ ] Estado del equipo se renderiza con tag (operativo verde, no operativo terracota).
- [ ] Click en fila abre la hoja de vida.

## Equipos

- [ ] La tabla muestra los 966 equipos por defecto.
- [ ] Filtro Familia tiene las familias reales del catálogo de equipos.
- [ ] Filtro Servicio incluye todos los servicios únicos.
- [ ] Búsqueda encuentra por inventario, equipo, marca, modelo, N° serie, ubicación, servicio.
- [ ] Equipos con N° Inventario tipo `ID-10`, `N/A` se renderizan sin romper.
- [ ] Click en fila abre la hoja de vida (con la metadata mínima incluso si está incompleta).

## Pendientes

- [ ] La tabla muestra los 30 pendientes por defecto.
- [ ] Filtro Estado tiene abierto / creado.
- [ ] Compromisos vencidos aparecen en color terracota.
- [ ] Búsqueda encuentra por descripción, ejecutor.

## Hoja de vida (modal)

- [ ] Modal abre con la metadata del equipo.
- [ ] Sección Programación 2026 muestra los 12 meses como strip horizontal.
- [ ] Si el equipo no tiene programación, esa sección no se muestra.
- [ ] Sección Pendientes vigentes solo lista pendientes con estado abierto/creado.
- [ ] Bitácora cronológica lista todos los eventos del equipo, en orden descendente.
- [ ] Cada evento muestra fecha, tipo, observación, folios/OC/empresa cuando existen.
- [ ] `Esc` cierra el modal.
- [ ] Click en el fondo oscuro cierra el modal.
- [ ] Botón `×` cierra el modal.

## Import / Export

- [ ] Botón "Exportar" descarga `gestion_mp_hhha_YYYY-MM-DD.json`.
- [ ] El JSON exportado contiene `meta`, `equipos`, `eventos`, `pendientes`, `programacion`.
- [ ] Ronda completa: exportar → editar un campo → importar → el estado en pantalla refleja el cambio.
- [ ] Importar un JSON inválido muestra toast de error y no rompe el estado anterior.

## Grabación de uso

- [ ] Click en "Grabar" inicia grabación: botón pasa a "Detener", el punto rojo pulsa.
- [ ] Hacer 3-4 cambios de pestaña, una búsqueda, abrir una hoja de vida, cerrar.
- [ ] Click en "Detener" descarga `grabacion_YYYY-MM-DDTHH-MM-SS.json`.
- [ ] El JSON contiene `version: "1.0"`, `session`, `summary` y `events`.
- [ ] `summary.tabs_visited` refleja los cambios reales.
- [ ] `summary.equipos_consultados` contiene el N° de inventario abierto.
- [ ] `summary.busquedas_realizadas` se incrementa solo al estabilizarse la query (debounce 500ms).
- [ ] Al menos un evento de tipo `session_meta` aparece como primer evento.
- [ ] El buffer no degrada la UI (sesión de 5 minutos sin lag perceptible).

## Estética y robustez

- [ ] La paleta declarada en CLAUDE.md §10 se respeta (papel hueso, tinta, verde médico).
- [ ] Tipografías Fraunces (display), IBM Plex Sans (body), JetBrains Mono (códigos) cargan correctamente.
- [ ] No hay sombras chillonas, gradientes morados, emojis decorativos ni animaciones gratuitas.
- [ ] Densidad: muchos datos visibles sin sentirse abigarrado.
- [ ] Texto base 13px legible en pantalla.
- [ ] Hover sutiles, transitions cortas (<150ms).

## Reglas de seguridad

- [ ] Todo lo que se inyecta por `innerHTML` desde DATA pasa por `esc()`.
- [ ] No se usa `eval` ni `new Function()` en el código.
- [ ] El JSON embebido no permite que el contenido escape de `<script type="application/json">` (no aparece `</script>` literal sin escapar).

## Build

- [ ] `python3 build.py` corre sin error y reporta el tamaño.
- [ ] `dist/gestion_mp_hhha.html` se genera < 2 MB.
- [ ] Abrir el HTML desde `file://` funciona idénticamente a través de un servidor estático.

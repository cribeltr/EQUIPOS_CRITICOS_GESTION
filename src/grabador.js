/*
 * Grabador de uso · telemetría local
 * Captura interacción del usuario para análisis posterior.
 * No envía datos a ningún servidor.
 */
(function () {
  "use strict";

  const VERSION = "1.0";
  const SEARCH_DEBOUNCE_MS = 500;

  const state = {
    grabando: false,
    buffer: [],
    sessionId: null,
    startMs: null,
    startISO: null,
    lastTabChangeMs: null,
    currentTab: null,
    searchTimers: new Map(),
    scrollMax: new Map(),
    summary: {
      tabs_visited: {},
      time_per_tab_seconds: {},
      equipos_consultados: new Set(),
      busquedas_realizadas: 0,
      errores: 0,
    },
  };

  function uuid() {
    if (crypto && crypto.randomUUID) return crypto.randomUUID();
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => {
      const r = (Math.random() * 16) | 0;
      const v = c === "x" ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  function nowMs() { return performance.now(); }
  function relT() { return state.startMs ? Math.round(nowMs() - state.startMs) : 0; }

  function push(type, payload) {
    if (!state.grabando) return;
    const ev = Object.assign({ t: relT(), type }, payload || {});
    state.buffer.push(ev);
  }

  function selectorOf(el) {
    if (!el || el.nodeType !== 1) return "";
    if (el.id) return "#" + el.id;
    const parts = [];
    let cur = el;
    while (cur && cur.nodeType === 1 && parts.length < 4) {
      let part = cur.tagName.toLowerCase();
      if (cur.classList && cur.classList.length) {
        part += "." + Array.from(cur.classList).slice(0, 2).join(".");
      }
      const dt = cur.getAttribute && cur.getAttribute("data-tab");
      if (dt) part += `[data-tab="${dt}"]`;
      const dv = cur.getAttribute && cur.getAttribute("data-view");
      if (dv) part += `[data-view="${dv}"]`;
      parts.unshift(part);
      cur = cur.parentElement;
    }
    return parts.join(" > ");
  }

  function textOf(el) {
    if (!el) return "";
    const t = (el.innerText || el.value || el.placeholder || "").trim();
    return t.length > 80 ? t.slice(0, 77) + "…" : t;
  }

  // === API pública ===
  const Grabador = {
    iniciar() {
      if (state.grabando) return;
      state.grabando = true;
      state.buffer = [];
      state.sessionId = uuid();
      state.startMs = nowMs();
      state.startISO = new Date().toISOString();
      state.lastTabChangeMs = state.startMs;
      state.summary = {
        tabs_visited: {},
        time_per_tab_seconds: {},
        equipos_consultados: new Set(),
        busquedas_realizadas: 0,
        errores: 0,
      };
      state.scrollMax = new Map();

      const data = (window.APP && window.APP.data) || {};
      push("session_meta", {
        version: VERSION,
        viewport: { w: window.innerWidth, h: window.innerHeight },
        user_agent: navigator.userAgent,
        hora_local: new Date().toString(),
        data_size: {
          equipos: (data.equipos || []).length,
          eventos: (data.eventos || []).length,
          pendientes: (data.pendientes || []).length,
          programacion: (data.programacion || []).length,
        },
      });

      // Si la app ya tiene una pestaña activa, registramos su inicio
      if (window.APP && window.APP.tab) {
        state.currentTab = window.APP.tab;
        state.summary.tabs_visited[state.currentTab] = (state.summary.tabs_visited[state.currentTab] || 0) + 1;
      }
    },

    detener() {
      if (!state.grabando) return null;
      // Cerrar tiempo de la pestaña activa
      if (state.currentTab) {
        const secs = Math.max(0, Math.round((nowMs() - state.lastTabChangeMs) / 1000));
        state.summary.time_per_tab_seconds[state.currentTab] =
          (state.summary.time_per_tab_seconds[state.currentTab] || 0) + secs;
      }
      state.grabando = false;
      const endISO = new Date().toISOString();
      const durationSec = Math.round((nowMs() - state.startMs) / 1000);
      const out = {
        version: VERSION,
        session: {
          id: state.sessionId,
          start: state.startISO,
          end: endISO,
          duration_seconds: durationSec,
          viewport: { w: window.innerWidth, h: window.innerHeight },
          user_agent: navigator.userAgent,
        },
        summary: {
          tabs_visited: Object.assign({}, state.summary.tabs_visited),
          time_per_tab_seconds: Object.assign({}, state.summary.time_per_tab_seconds),
          equipos_consultados: Array.from(state.summary.equipos_consultados),
          busquedas_realizadas: state.summary.busquedas_realizadas,
          errores: state.summary.errores,
        },
        events: state.buffer.slice(),
      };
      return out;
    },

    estaGrabando() { return state.grabando; },

    tabChange(from, to) {
      if (!state.grabando) return;
      const elapsedSec = Math.max(0, Math.round((nowMs() - (state.lastTabChangeMs || state.startMs)) / 1000));
      if (from) {
        state.summary.time_per_tab_seconds[from] =
          (state.summary.time_per_tab_seconds[from] || 0) + elapsedSec;
      }
      state.summary.tabs_visited[to] = (state.summary.tabs_visited[to] || 0) + 1;
      push("tab_change", { from, to, tiempo_anterior_seg: elapsedSec });
      state.currentTab = to;
      state.lastTabChangeMs = nowMs();
    },

    clickEvento(el) {
      if (!state.grabando) return;
      push("click", {
        selector: selectorOf(el),
        text: textOf(el),
        tab: state.currentTab,
      });
    },

    search(campo, query, nResultados) {
      // debounce por campo
      const key = campo;
      if (state.searchTimers.has(key)) clearTimeout(state.searchTimers.get(key));
      const tmr = setTimeout(() => {
        if (!state.grabando) return;
        state.summary.busquedas_realizadas++;
        push("search", { campo, query, resultados: nResultados, tab: state.currentTab });
        state.searchTimers.delete(key);
      }, SEARCH_DEBOUNCE_MS);
      state.searchTimers.set(key, tmr);
    },

    filterChange(filtro, valorAntes, valorDespues) {
      if (!state.grabando) return;
      push("filter_change", { filtro, antes: valorAntes, despues: valorDespues, tab: state.currentTab });
    },

    equipoAbierto(inv, desdePestana) {
      if (!state.grabando) return;
      state.summary.equipos_consultados.add(inv);
      push("equipo_abierto", { inventario: inv, desde: desdePestana });
    },

    scrollEnd(tab, profundidad) {
      if (!state.grabando) return;
      const prev = state.scrollMax.get(tab) || 0;
      if (profundidad > prev) {
        state.scrollMax.set(tab, profundidad);
        push("scroll", { tab, profundidad_max: profundidad });
      }
    },

    importExport(tipo, info) {
      if (!state.grabando) return;
      push(tipo, info || {});
    },
  };

  // Captura global de errores
  window.addEventListener("error", function (e) {
    if (!state.grabando) return;
    state.summary.errores++;
    push("error", {
      mensaje: e.message,
      origen: e.filename,
      linea: e.lineno,
      columna: e.colno,
      stack: e.error && e.error.stack ? String(e.error.stack).slice(0, 1500) : "",
      tab: state.currentTab,
    });
  });
  window.addEventListener("unhandledrejection", function (e) {
    if (!state.grabando) return;
    state.summary.errores++;
    push("error", {
      mensaje: "unhandledrejection: " + (e.reason && e.reason.message ? e.reason.message : String(e.reason)),
      stack: e.reason && e.reason.stack ? String(e.reason.stack).slice(0, 1500) : "",
      tab: state.currentTab,
    });
  });

  // Scroll-end por pestaña (debounced 250ms)
  let scrollTmr = null;
  window.addEventListener("scroll", function () {
    if (!state.grabando) return;
    if (scrollTmr) clearTimeout(scrollTmr);
    scrollTmr = setTimeout(() => {
      const tab = state.currentTab;
      const max = Math.round(
        ((window.scrollY + window.innerHeight) / Math.max(1, document.documentElement.scrollHeight)) * 100
      );
      Grabador.scrollEnd(tab, max);
    }, 250);
  }, { passive: true });

  window.Grabador = Grabador;
})();

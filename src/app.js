/*
 * Gestión MP · HHHA — V1
 * App principal vanilla. Sin dependencias.
 */
(function () {
  "use strict";

  // === Constantes ===
  const MESES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
  const ALERTA_DIAS = 30;
  const HOY = new Date();

  // === Estado ===
  const APP = {
    tab: "dashboard",
    data: { meta: {}, equipos: [], eventos: [], pendientes: [], programacion: [] },
    idx: { eqByInv: new Map(), evByInv: new Map(), peByInv: new Map(), progByInv: new Map() },
    filters: {
      prog: { fam: "", mes: "", q: "" },
      ev: { tipo: "", estado: "", q: "" },
      eq: { fam: "", serv: "", q: "" },
      pe: { estado: "", q: "" },
    },
    modal: { open: false, inv: null },
  };
  window.APP = APP;

  // === Utilidades ===
  function esc(s) {
    if (s === null || s === undefined) return "";
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.from((root || document).querySelectorAll(sel)); }

  function parseFecha(s) {
    if (!s) return null;
    const d = new Date(s);
    return isNaN(d.getTime()) ? null : d;
  }
  function diffDias(a, b) {
    if (!a || !b) return null;
    return Math.floor((b - a) / (1000 * 60 * 60 * 24));
  }
  function fmtFecha(s) {
    if (!s) return "";
    const d = parseFecha(s);
    if (!d) return s;
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const yy = d.getFullYear();
    return `${dd}-${mm}-${yy}`;
  }
  function norm(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
  function uniqSorted(arr) { return Array.from(new Set(arr.filter(x => x !== undefined && x !== null && x !== ""))).sort((a, b) => String(a).localeCompare(b, "es")); }

  function toast(msg, kind) {
    const t = $("#toast");
    t.textContent = msg;
    t.className = "toast show" + (kind ? " " + kind : "");
    clearTimeout(toast._tmr);
    toast._tmr = setTimeout(() => { t.className = "toast"; }, 2800);
  }

  function familiaDe(eq) {
    const f = (eq.Familia || eq.familia || "").trim();
    return f || "Sin familia";
  }

  // === Carga de datos ===
  function cargarDatos() {
    const tag = document.getElementById("data");
    try {
      const raw = tag.textContent.trim();
      const parsed = raw ? JSON.parse(raw) : null;
      if (parsed && parsed.equipos) APP.data = parsed;
    } catch (e) {
      console.error("Error parseando datos embebidos:", e);
      toast("No se pudieron leer los datos embebidos", "error");
    }
    indexar();
  }

  function indexar() {
    APP.idx.eqByInv.clear();
    APP.idx.evByInv.clear();
    APP.idx.peByInv.clear();
    APP.idx.progByInv.clear();

    for (const e of APP.data.equipos) {
      const k = String(e["N° Inventario"] || "").trim();
      if (k) APP.idx.eqByInv.set(k, e);
    }
    for (const ev of APP.data.eventos) {
      const k = String(ev["N° Inventario"] || "").trim();
      if (!k) continue;
      if (!APP.idx.evByInv.has(k)) APP.idx.evByInv.set(k, []);
      APP.idx.evByInv.get(k).push(ev);
    }
    for (const [k, lst] of APP.idx.evByInv) {
      lst.sort((a, b) => String(b.Fecha || "").localeCompare(String(a.Fecha || "")));
    }
    for (const p of APP.data.pendientes) {
      const k = String(p["N° Inventario"] || "").trim();
      if (!k) continue;
      if (!APP.idx.peByInv.has(k)) APP.idx.peByInv.set(k, []);
      APP.idx.peByInv.get(k).push(p);
    }
    for (const pr of APP.data.programacion) {
      const k = String(pr.inventario || "").trim();
      if (k) APP.idx.progByInv.set(k, pr);
    }
  }

  // === Pestañas ===
  function activarTab(name, fromUser) {
    const prev = APP.tab;
    if (prev === name) return;
    APP.tab = name;
    $$(".tab").forEach(t => t.classList.toggle("active", t.dataset.tab === name));
    $$(".view").forEach(v => v.classList.toggle("active", v.dataset.view === name));
    if (fromUser && window.Grabador) window.Grabador.tabChange(prev, name);
    renderVista(name);
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function renderVista(name) {
    if (name === "dashboard") renderDashboard();
    else if (name === "programacion") renderProgramacion();
    else if (name === "eventos") renderEventos();
    else if (name === "equipos") renderEquipos();
    else if (name === "pendientes") renderPendientes();
  }

  // === Dashboard ===
  function detectarAlertas() {
    // Para cada equipo con eventos, mirar el más reciente.
    const alertas = [];
    for (const [inv, lst] of APP.idx.evByInv) {
      const last = lst[0]; // ordenado desc
      if (!last) continue;
      const f = parseFecha(last.Fecha);
      if (!f) continue;
      const dias = diffDias(f, HOY);
      if (dias === null || dias < ALERTA_DIAS) continue;
      const estado = (last["Estado del equipo"] || "").toLowerCase();
      const tipo = (last["Tipo de evento"] || "").toLowerCase();
      const enST = tipo.includes("envío a serv") || tipo.includes("envio a serv");
      if (estado === "no operativo" || enST) {
        alertas.push({
          inv,
          equipo: last.Equipo || (APP.idx.eqByInv.get(inv) || {}).Equipo || "",
          servicio: last.Servicio || (APP.idx.eqByInv.get(inv) || {}).Servicio || "",
          dias,
          estado: enST ? "servicio técnico" : "no operativo",
          ultima: last.Fecha,
          obs: last.Observación || "",
        });
      }
    }
    alertas.sort((a, b) => b.dias - a.dias);
    return alertas;
  }

  function pendientesAbiertos() {
    return APP.data.pendientes
      .filter(p => {
        const e = (p.Estado || "").toLowerCase();
        return e === "abierto" || e === "creado";
      })
      .sort((a, b) => String(a["Fecha compromiso"] || "9999").localeCompare(String(b["Fecha compromiso"] || "9999")));
  }

  function mpDelMes() {
    const mesIdx = HOY.getMonth();
    const mesKey = MESES[mesIdx];
    return APP.data.programacion.filter(pr => {
      const m = pr.meses || {};
      const v = m[mesKey];
      if (v === undefined || v === null || v === "") return false;
      if (typeof v === "object") return v.prog || v.res;
      return true;
    });
  }

  function ultimosEventos(n) {
    return APP.data.eventos.slice().sort((a, b) => String(b.Fecha || "").localeCompare(String(a.Fecha || ""))).slice(0, n);
  }

  function renderDashboard() {
    const eq = APP.data.equipos;
    const ev = APP.data.eventos;
    const pe = APP.data.pendientes;
    const alertas = detectarAlertas();
    const pendsAb = pendientesAbiertos();
    const mp = mpDelMes();
    const ult = ultimosEventos(10);

    const noOp = new Set();
    for (const [inv, lst] of APP.idx.evByInv) {
      if (lst[0] && (lst[0]["Estado del equipo"] || "").toLowerCase() === "no operativo") noOp.add(inv);
    }

    $("#dash-meta").textContent = `${eq.length} equipos · ${ev.length} eventos · ${pe.length} pendientes · datos generados ${APP.data.meta && APP.data.meta.generado || "—"}`;

    $("#kpi-grid").innerHTML = `
      <div class="kpi"><div class="lbl">Equipos en inventario</div><div class="val">${eq.length}</div><div class="sub">${APP.data.programacion.length} en programación</div></div>
      <div class="kpi alerta"><div class="lbl">No operativos</div><div class="val">${noOp.size}</div><div class="sub">según último evento</div></div>
      <div class="kpi alerta"><div class="lbl">Alertas &gt; ${ALERTA_DIAS} días</div><div class="val">${alertas.length}</div><div class="sub">sin movimiento</div></div>
      <div class="kpi aviso"><div class="lbl">Pendientes abiertos</div><div class="val">${pendsAb.length}</div><div class="sub">de ${pe.length} totales</div></div>
      <div class="kpi"><div class="lbl">MP del mes (${MESES[HOY.getMonth()]})</div><div class="val">${mp.length}</div><div class="sub">equipos programados</div></div>
    `;

    // Alertas
    const ah = $("#alertas-body");
    $("#alertas-count").textContent = alertas.length;
    if (!alertas.length) ah.innerHTML = `<div class="empty">Sin alertas activas.</div>`;
    else ah.innerHTML = `<table class="tbl"><thead><tr><th>Inv</th><th>Equipo</th><th>Servicio</th><th>Estado</th><th class="right">Días</th></tr></thead><tbody>${alertas.slice(0, 20).map(a => `
      <tr data-inv="${esc(a.inv)}">
        <td class="mono">${esc(a.inv)}</td>
        <td>${esc(a.equipo)}</td>
        <td>${esc(a.servicio)}</td>
        <td><span class="tag ${a.estado === "no operativo" ? "no-op" : "st"}">${esc(a.estado)}</span></td>
        <td class="right mono">${a.dias}</td>
      </tr>`).join("")}</tbody></table>`;

    // Pendientes
    const pb = $("#pend-body");
    $("#pend-count").textContent = pendsAb.length;
    if (!pendsAb.length) pb.innerHTML = `<div class="empty">Sin pendientes abiertos.</div>`;
    else pb.innerHTML = `<table class="tbl"><thead><tr><th>Compromiso</th><th>Inv</th><th>Equipo</th><th>Descripción</th></tr></thead><tbody>${pendsAb.slice(0, 20).map(p => {
      const fc = parseFecha(p["Fecha compromiso"]);
      const venc = fc && fc < HOY;
      return `<tr data-inv="${esc(p["N° Inventario"])}">
        <td class="mono nowrap" style="${venc ? "color:var(--no-operativo);font-weight:500;" : ""}">${esc(fmtFecha(p["Fecha compromiso"]))}</td>
        <td class="mono">${esc(p["N° Inventario"])}</td>
        <td>${esc(p.Equipo)}</td>
        <td class="trunc" title="${esc(p["Descripción"])}">${esc(p["Descripción"])}</td>
      </tr>`;
    }).join("")}</tbody></table>`;

    // MP del mes
    const mh = $("#mpmes-body");
    $("#mpmes-count").textContent = mp.length;
    if (!mp.length) mh.innerHTML = `<div class="empty">Sin MP programadas para el mes en curso.</div>`;
    else {
      const grouped = {};
      for (const r of mp) {
        const f = r.fam || "Sin familia";
        grouped[f] = (grouped[f] || 0) + 1;
      }
      mh.innerHTML = `<table class="tbl"><thead><tr><th>Familia</th><th class="right">Equipos</th></tr></thead><tbody>${Object.entries(grouped).sort((a, b) => b[1] - a[1]).map(([f, n]) => `
        <tr><td>${esc(f)}</td><td class="right mono">${n}</td></tr>`).join("")}</tbody></table>`;
    }

    // Últimos eventos
    const ub = $("#ult-body");
    $("#ult-count").textContent = ult.length;
    if (!ult.length) ub.innerHTML = `<div class="empty">Sin eventos.</div>`;
    else ub.innerHTML = `<table class="tbl"><thead><tr><th>Fecha</th><th>Tipo</th><th>Inv</th><th>Equipo</th></tr></thead><tbody>${ult.map(e => `
      <tr data-inv="${esc(e["N° Inventario"])}">
        <td class="mono nowrap">${esc(fmtFecha(e.Fecha))}</td>
        <td>${esc(e["Tipo de evento"])}</td>
        <td class="mono">${esc(e["N° Inventario"])}</td>
        <td class="trunc">${esc(e.Equipo)}</td>
      </tr>`).join("")}</tbody></table>`;

    // Click-through a hoja de vida en cualquier fila con data-inv
    $$('#panel-alertas tbody tr, #panel-pendientes tbody tr, #panel-ultimos tbody tr').forEach(tr => {
      tr.addEventListener("click", () => {
        const inv = tr.getAttribute("data-inv");
        if (inv) abrirHojaDeVida(inv, "dashboard");
      });
    });
  }

  // === Programación MP ===
  function popularFiltrosProg() {
    const fam = $("#f-prog-fam");
    const familias = uniqSorted(APP.data.programacion.map(p => p.fam || "Sin familia"));
    fam.innerHTML = `<option value="">Todas</option>` + familias.map(f => `<option value="${esc(f)}">${esc(f)}</option>`).join("");
    const mes = $("#f-prog-mes");
    mes.innerHTML = `<option value="">Todos</option>` + MESES.map(m => `<option value="${m}">${m}</option>`).join("");
  }

  function progFiltrada() {
    const f = APP.filters.prog;
    const q = norm(f.q);
    return APP.data.programacion.filter(p => {
      if (f.fam && (p.fam || "Sin familia") !== f.fam) return false;
      if (f.mes) {
        const v = (p.meses || {})[f.mes];
        if (v === undefined || v === null || v === "") return false;
      }
      if (q) {
        const blob = norm([p.inventario, p.equipo, p.marca, p.modelo, p.servicio, p.ubicacion, p.responsable].join(" "));
        if (!blob.includes(q)) return false;
      }
      return true;
    });
  }

  function valMes(v) {
    if (v === undefined || v === null || v === "") return null;
    if (typeof v === "object") return { prog: v.prog || "", res: v.res || "" };
    return { prog: String(v), res: "" };
  }

  function codHTML(c) {
    if (!c) return "";
    return `<span class="cod cod-${esc(c)}">${esc(c)}</span>`;
  }

  function renderProgramacion() {
    if (!$("#f-prog-fam").options.length || $("#f-prog-fam").options.length === 1) popularFiltrosProg();
    const filtrados = progFiltrada();
    $("#prog-count").textContent = `${filtrados.length} equipos`;

    // Agrupar por familia
    const grupos = new Map();
    for (const p of filtrados) {
      const fam = p.fam || "Sin familia";
      if (!grupos.has(fam)) grupos.set(fam, []);
      grupos.get(fam).push(p);
    }

    const body = $("#prog-body");
    const partes = [];
    for (const [fam, lst] of Array.from(grupos.entries()).sort((a, b) => a[0].localeCompare(b[0], "es"))) {
      const id = "fam-" + fam.replace(/\s+/g, "-").toLowerCase();
      partes.push(`
        <div class="gantt-fam" data-fam="${esc(fam)}" id="${esc(id)}">
          <div class="gantt-fam-head" data-toggle="${esc(id)}">
            <span class="toggle"></span>
            <h4>${esc(fam)}</h4>
            <span class="count">${lst.length} equipos</span>
          </div>
          <div class="gantt-fam-body" data-rendered="0"></div>
        </div>`);
    }
    body.innerHTML = partes.join("") || `<div class="panel"><div class="empty">Sin equipos que coincidan con los filtros.</div></div>`;

    // Listeners
    $$(".gantt-fam-head").forEach(h => {
      h.addEventListener("click", () => {
        const id = h.getAttribute("data-toggle");
        const wrap = document.getElementById(id);
        const wasOpen = wrap.classList.contains("open");
        wrap.classList.toggle("open");
        if (!wasOpen) {
          const bdy = $(".gantt-fam-body", wrap);
          if (bdy.getAttribute("data-rendered") !== "1") {
            renderGanttFamilia(wrap, grupos.get(wrap.getAttribute("data-fam")));
            bdy.setAttribute("data-rendered", "1");
          }
        }
      });
    });

    // Auto-expandir la primera familia si hay solo una visible
    if (grupos.size === 1) {
      const only = $(".gantt-fam");
      if (only) only.querySelector(".gantt-fam-head").click();
    }
  }

  function renderGanttFamilia(wrap, lst) {
    const head = `<thead><tr>
      <th class="eq-col">Equipo</th>
      ${MESES.map(m => `<th class="mes-col">${m}</th>`).join("")}
    </tr></thead>`;
    const rows = lst.map(p => {
      const cells = MESES.map(m => {
        const v = valMes((p.meses || {})[m]);
        let inner = "";
        if (v) {
          if (v.prog && v.res) inner = `${codHTML(v.prog)} ${codHTML(v.res)}`;
          else inner = codHTML(v.prog || v.res);
        }
        return `<td class="mes-cell">${inner}</td>`;
      }).join("");
      return `<tr data-inv="${esc(p.inventario)}">
        <td class="eq-cell">
          <span class="inv">${esc(p.inventario)}</span>
          <span class="descr">${esc(p.equipo)} · ${esc(p.marca || "")} ${esc(p.modelo || "")} · ${esc(p.servicio || "")}</span>
        </td>
        ${cells}
      </tr>`;
    }).join("");
    const tbl = `<table class="gantt">${head}<tbody>${rows}</tbody></table>`;
    $(".gantt-fam-body", wrap).innerHTML = tbl;
    $$("tbody tr", wrap).forEach(tr => {
      tr.addEventListener("click", () => abrirHojaDeVida(tr.getAttribute("data-inv"), "programacion"));
    });
  }

  // === Eventos ===
  function popularFiltrosEv() {
    const tipos = uniqSorted(APP.data.eventos.map(e => e["Tipo de evento"]));
    $("#f-ev-tipo").innerHTML = `<option value="">Todos</option>` + tipos.map(t => `<option value="${esc(t)}">${esc(t)}</option>`).join("");
    const estados = uniqSorted(APP.data.eventos.map(e => e["Estado del equipo"]));
    $("#f-ev-estado").innerHTML = `<option value="">Todos</option>` + estados.map(t => `<option value="${esc(t)}">${esc(t)}</option>`).join("");
  }

  function eventosFiltrados() {
    const f = APP.filters.ev;
    const q = norm(f.q);
    return APP.data.eventos.filter(e => {
      if (f.tipo && e["Tipo de evento"] !== f.tipo) return false;
      if (f.estado && (e["Estado del equipo"] || "") !== f.estado) return false;
      if (q) {
        const blob = norm([e["N° Inventario"], e.Equipo, e.Servicio, e["Tipo de evento"], e.Ejecutor, e.Empresa, e["Folio"], e["N° OC"], e["N° Envío"], e["Observación"]].join(" "));
        if (!blob.includes(q)) return false;
      }
      return true;
    });
  }

  function tagEstado(e) {
    const s = (e || "").toLowerCase();
    if (s === "operativo") return `<span class="tag op">operativo</span>`;
    if (s === "no operativo") return `<span class="tag no-op">no operativo</span>`;
    return e ? `<span class="tag">${esc(e)}</span>` : "";
  }
  function tagEstadoPend(e) {
    const s = (e || "").toLowerCase();
    return `<span class="tag ${s}">${esc(e)}</span>`;
  }

  function renderEventos() {
    if (!$("#f-ev-tipo").options.length || $("#f-ev-tipo").options.length === 1) popularFiltrosEv();
    const lst = eventosFiltrados();
    $("#ev-count").textContent = `${lst.length} eventos`;
    const orden = lst.slice().sort((a, b) => String(b.Fecha || "").localeCompare(String(a.Fecha || "")));
    const tbody = $("#tbl-eventos tbody");
    tbody.innerHTML = orden.map(e => {
      const refs = [e.Folio && `F: ${e.Folio}`, e["N° OC"] && `OC: ${e["N° OC"]}`, e["N° Envío"] && `Env: ${e["N° Envío"]}`, e.Empresa && `· ${e.Empresa}`].filter(Boolean).join(" · ");
      return `<tr data-inv="${esc(e["N° Inventario"])}">
        <td class="mono nowrap">${esc(fmtFecha(e.Fecha))}</td>
        <td>${esc(e["Tipo de evento"])}</td>
        <td class="mono">${esc(e["N° Inventario"])}</td>
        <td>${esc(e.Equipo)}</td>
        <td>${esc(e.Servicio)}</td>
        <td>${tagEstado(e["Estado del equipo"])}</td>
        <td>${esc(e.Ejecutor)}</td>
        <td class="mono trunc" title="${esc(refs)}">${esc(refs)}</td>
        <td class="trunc" title="${esc(e["Observación"])}">${esc(e["Observación"])}</td>
      </tr>`;
    }).join("");
    tbody.querySelectorAll("tr").forEach(tr => {
      tr.addEventListener("click", () => abrirHojaDeVida(tr.getAttribute("data-inv"), "eventos"));
    });
  }

  // === Equipos ===
  function popularFiltrosEq() {
    const familias = uniqSorted(APP.data.equipos.map(e => familiaDe(e)));
    $("#f-eq-fam").innerHTML = `<option value="">Todas</option>` + familias.map(f => `<option value="${esc(f)}">${esc(f)}</option>`).join("");
    const servicios = uniqSorted(APP.data.equipos.map(e => e.Servicio));
    $("#f-eq-serv").innerHTML = `<option value="">Todos</option>` + servicios.map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join("");
  }

  function equiposFiltrados() {
    const f = APP.filters.eq;
    const q = norm(f.q);
    return APP.data.equipos.filter(e => {
      if (f.fam && familiaDe(e) !== f.fam) return false;
      if (f.serv && (e.Servicio || "") !== f.serv) return false;
      if (q) {
        const blob = norm([e["N° Inventario"], e.Equipo, e.Marca, e.Modelo, e["N° Serie"], e.Ubicación, e.Servicio].join(" "));
        if (!blob.includes(q)) return false;
      }
      return true;
    });
  }

  function renderEquipos() {
    if (!$("#f-eq-fam").options.length || $("#f-eq-fam").options.length === 1) popularFiltrosEq();
    const lst = equiposFiltrados();
    $("#eq-count").textContent = `${lst.length} equipos`;
    const tbody = $("#tbl-equipos tbody");
    tbody.innerHTML = lst.map(e => `
      <tr data-inv="${esc(e["N° Inventario"])}">
        <td class="mono">${esc(e["N° Inventario"])}</td>
        <td>${esc(e.Equipo)}</td>
        <td>${esc(familiaDe(e))}</td>
        <td>${esc(e.Marca)} ${esc(e.Modelo)}</td>
        <td class="mono">${esc(e["N° Serie"])}</td>
        <td>${esc(e.Servicio)}</td>
        <td>${esc(e.Ubicación)}</td>
        <td class="mono">${esc(e.Frecuencia)}</td>
      </tr>`).join("");
    tbody.querySelectorAll("tr").forEach(tr => {
      tr.addEventListener("click", () => abrirHojaDeVida(tr.getAttribute("data-inv"), "equipos"));
    });
  }

  // === Pendientes ===
  function popularFiltrosPe() {
    const estados = uniqSorted(APP.data.pendientes.map(p => p.Estado));
    $("#f-pe-estado").innerHTML = `<option value="">Todos</option>` + estados.map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join("");
  }

  function pendientesFiltrados() {
    const f = APP.filters.pe;
    const q = norm(f.q);
    return APP.data.pendientes.filter(p => {
      if (f.estado && (p.Estado || "") !== f.estado) return false;
      if (q) {
        const blob = norm([p["N° Inventario"], p.Equipo, p.Servicio, p.Ejecutor, p["Descripción"], p.Tareas].join(" "));
        if (!blob.includes(q)) return false;
      }
      return true;
    });
  }

  function renderPendientes() {
    if (!$("#f-pe-estado").options.length || $("#f-pe-estado").options.length === 1) popularFiltrosPe();
    const lst = pendientesFiltrados();
    $("#pe-count").textContent = `${lst.length} pendientes`;
    const orden = lst.slice().sort((a, b) => String(a["Fecha compromiso"] || "9999").localeCompare(String(b["Fecha compromiso"] || "9999")));
    const tbody = $("#tbl-pendientes tbody");
    tbody.innerHTML = orden.map(p => {
      const fc = parseFecha(p["Fecha compromiso"]);
      const venc = fc && fc < HOY && (p.Estado || "").toLowerCase() !== "cerrado";
      return `<tr data-inv="${esc(p["N° Inventario"])}">
        <td>${tagEstadoPend(p.Estado)}</td>
        <td class="mono nowrap">${esc(fmtFecha(p["Fecha creación"]))}</td>
        <td class="mono nowrap" style="${venc ? "color:var(--no-operativo);font-weight:500;" : ""}">${esc(fmtFecha(p["Fecha compromiso"]))}</td>
        <td class="mono nowrap">${esc(fmtFecha(p["Fecha cierre"]))}</td>
        <td class="mono">${esc(p["N° Inventario"])}</td>
        <td>${esc(p.Equipo)}</td>
        <td>${esc(p.Servicio)}</td>
        <td>${esc(p.Ejecutor)}</td>
        <td class="trunc" title="${esc(p["Descripción"])}">${esc(p["Descripción"])}</td>
      </tr>`;
    }).join("");
    tbody.querySelectorAll("tr").forEach(tr => {
      tr.addEventListener("click", () => abrirHojaDeVida(tr.getAttribute("data-inv"), "pendientes"));
    });
  }

  // === Hoja de vida (modal) ===
  function abrirHojaDeVida(inv, desde) {
    if (!inv) return;
    const eq = APP.idx.eqByInv.get(inv) || {};
    const prog = APP.idx.progByInv.get(inv);
    const evs = APP.idx.evByInv.get(inv) || [];
    const peAll = APP.idx.peByInv.get(inv) || [];

    // Si el equipo no existe en inventario pero sí en programación, completar con datos de programación
    const equipoNombre = eq.Equipo || (prog && prog.equipo) || (evs[0] && evs[0].Equipo) || "(sin equipo)";
    const marca = eq.Marca || (prog && prog.marca) || "";
    const modelo = eq.Modelo || (prog && prog.modelo) || "";
    const serie = eq["N° Serie"] || (prog && prog.serie) || "";
    const anio = eq.Año || (prog && prog.anio) || "";
    const frec = eq.Frecuencia || (prog && prog.frecuencia) || "";
    const ubic = eq.Ubicación || (prog && prog.ubicacion) || "";
    const serv = eq.Servicio || (prog && prog.servicio) || "";
    const fam = familiaDe(eq) !== "Sin familia" ? familiaDe(eq) : (prog && prog.fam) || "Sin familia";

    $("#modal-title").textContent = equipoNombre;
    $("#modal-sub").innerHTML = `${esc(inv)} · ${esc(fam)} · ${esc(serv)}`;

    const peVigentes = peAll.filter(p => {
      const s = (p.Estado || "").toLowerCase();
      return s === "abierto" || s === "creado";
    });

    let progBlock = "";
    if (prog) {
      const cells = MESES.map(m => {
        const v = valMes((prog.meses || {})[m]);
        let inner = "";
        if (v) {
          if (v.prog && v.res) inner = `${codHTML(v.prog)} ${codHTML(v.res)}`;
          else inner = codHTML(v.prog || v.res);
        }
        return `<div class="cell"><span class="mes">${m}</span>${inner || "&nbsp;"}</div>`;
      }).join("");
      progBlock = `
        <div class="modal-section">
          <h3>Programación MP 2026</h3>
          <div class="meta-grid" style="margin-bottom:8px">
            <div><div class="lbl">Frecuencia</div><div class="val">${esc(frec || "—")}</div></div>
            <div><div class="lbl">Responsable</div><div class="val">${esc(prog.responsable || "—")}</div></div>
            <div><div class="lbl">Carpeta</div><div class="val mono">${esc(prog.carpeta || "—")}</div></div>
            <div><div class="lbl">Disponible</div><div class="val">${prog.disponible ? "Sí" : "No"}</div></div>
          </div>
          <div class="gantt-strip">${cells}</div>
        </div>`;
    }

    const meta = `
      <div class="modal-section">
        <h3>Metadata</h3>
        <div class="meta-grid">
          <div><div class="lbl">Inventario</div><div class="val mono">${esc(inv)}</div></div>
          <div><div class="lbl">Equipo</div><div class="val">${esc(equipoNombre)}</div></div>
          <div><div class="lbl">Familia</div><div class="val">${esc(fam)}</div></div>
          <div><div class="lbl">Servicio</div><div class="val">${esc(serv || "—")}</div></div>
          <div><div class="lbl">Ubicación</div><div class="val">${esc(ubic || "—")}</div></div>
          <div><div class="lbl">Marca</div><div class="val">${esc(marca || "—")}</div></div>
          <div><div class="lbl">Modelo</div><div class="val">${esc(modelo || "—")}</div></div>
          <div><div class="lbl">N° Serie</div><div class="val mono">${esc(serie || "—")}</div></div>
          <div><div class="lbl">Año</div><div class="val mono">${esc(anio || "—")}</div></div>
          <div><div class="lbl">Frecuencia MP</div><div class="val">${esc(frec || "—")}</div></div>
        </div>
      </div>`;

    const pendBlock = `
      <div class="modal-section">
        <h3>Pendientes vigentes <span class="count" style="font-family:var(--mono);font-size:11px;color:var(--ink-soft);font-weight:400;">${peVigentes.length}</span></h3>
        ${peVigentes.length === 0 ? `<div class="empty" style="color:var(--ink-mute);font-style:italic;">Sin pendientes vigentes.</div>` :
        `<table class="tbl"><thead><tr><th>Estado</th><th>Creado</th><th>Compromiso</th><th>Ejecutor</th><th>Descripción</th></tr></thead><tbody>${peVigentes.map(p => `
          <tr>
            <td>${tagEstadoPend(p.Estado)}</td>
            <td class="mono nowrap">${esc(fmtFecha(p["Fecha creación"]))}</td>
            <td class="mono nowrap">${esc(fmtFecha(p["Fecha compromiso"]))}</td>
            <td>${esc(p.Ejecutor)}</td>
            <td>${esc(p["Descripción"])}</td>
          </tr>`).join("")}</tbody></table>`}
      </div>`;

    const bita = `
      <div class="modal-section">
        <h3>Bitácora cronológica <span class="count" style="font-family:var(--mono);font-size:11px;color:var(--ink-soft);font-weight:400;">${evs.length} eventos</span></h3>
        ${evs.length === 0 ? `<div class="empty" style="color:var(--ink-mute);font-style:italic;">Sin eventos registrados para este equipo.</div>` :
        `<div class="bitacora">${evs.map(e => {
          const estClass = (e["Estado del equipo"] || "").toLowerCase() === "no operativo" ? "no-op" :
            ((e["Tipo de evento"] || "").toLowerCase().includes("envío a serv") || (e["Tipo de evento"] || "").toLowerCase().includes("envio a serv") ? "st" : "");
          const refs = [
            e.Folio && `Folio: ${e.Folio}`,
            e["N° OC"] && `OC: ${e["N° OC"]}`,
            e["N° Envío"] && `Envío: ${e["N° Envío"]}`,
            e["N° Cotización"] && `Cotiz: ${e["N° Cotización"]}`,
            e.Empresa && `Empresa: ${e.Empresa}`,
            e["Técnico (visita)"] && `Técnico: ${e["Técnico (visita)"]}`,
            e.Ejecutor && `Ejecutor: ${e.Ejecutor}`,
          ].filter(Boolean);
          return `
            <div class="ev ${estClass}">
              <div class="ev-head">
                <span class="fecha">${esc(fmtFecha(e.Fecha))}</span>
                <span class="tipo">${esc(e["Tipo de evento"])}</span>
                ${tagEstado(e["Estado del equipo"])}
              </div>
              ${e["Observación"] ? `<div class="obs">${esc(e["Observación"])}</div>` : ""}
              ${refs.length ? `<div class="refs">${refs.map(r => `<span>${esc(r)}</span>`).join("")}</div>` : ""}
            </div>`;
        }).join("")}</div>`}
      </div>`;

    $("#modal-body").innerHTML = meta + progBlock + pendBlock + bita;
    $("#modal-bg").classList.add("open");
    APP.modal = { open: true, inv };
    if (window.Grabador) window.Grabador.equipoAbierto(inv, desde || APP.tab);
  }

  function cerrarHojaDeVida() {
    $("#modal-bg").classList.remove("open");
    APP.modal = { open: false, inv: null };
  }

  // === Import / Export ===
  function exportarJSON() {
    const blob = new Blob([JSON.stringify(APP.data, null, 2)], { type: "application/json" });
    const fecha = new Date().toISOString().slice(0, 10);
    descargar(blob, `gestion_mp_hhha_${fecha}.json`);
    toast("Datos exportados");
    if (window.Grabador) window.Grabador.importExport("export", { tipo: "datos", bytes: blob.size });
  }

  function importarJSON(file) {
    const reader = new FileReader();
    reader.onload = function () {
      try {
        const parsed = JSON.parse(reader.result);
        if (!parsed || !Array.isArray(parsed.equipos)) {
          toast("JSON inválido: falta 'equipos'", "error");
          return;
        }
        APP.data = {
          meta: parsed.meta || {},
          equipos: parsed.equipos || [],
          eventos: parsed.eventos || [],
          pendientes: parsed.pendientes || [],
          programacion: parsed.programacion || [],
        };
        indexar();
        // Re-popular filtros porque pueden haber cambiado los catálogos
        ["#f-prog-fam", "#f-ev-tipo", "#f-ev-estado", "#f-eq-fam", "#f-eq-serv", "#f-pe-estado"].forEach(sel => {
          const el = $(sel);
          if (el) el.innerHTML = `<option value="">Todos</option>`;
        });
        APP.filters = {
          prog: { fam: "", mes: "", q: "" },
          ev: { tipo: "", estado: "", q: "" },
          eq: { fam: "", serv: "", q: "" },
          pe: { estado: "", q: "" },
        };
        renderVista(APP.tab);
        toast(`Datos importados (${APP.data.equipos.length} equipos)`);
        if (window.Grabador) window.Grabador.importExport("import", { equipos: APP.data.equipos.length, eventos: APP.data.eventos.length });
      } catch (e) {
        console.error(e);
        toast("Error al leer JSON: " + e.message, "error");
      }
    };
    reader.readAsText(file);
  }

  function descargar(blob, nombre) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = nombre;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 100);
  }

  // === Grabador wiring ===
  function toggleGrabar() {
    const btn = $("#btn-grabar");
    if (!window.Grabador) return;
    if (window.Grabador.estaGrabando()) {
      const out = window.Grabador.detener();
      btn.classList.remove("grabando");
      btn.querySelector(".label").textContent = "Grabar";
      if (out) {
        const blob = new Blob([JSON.stringify(out, null, 2)], { type: "application/json" });
        const fecha = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
        descargar(blob, `grabacion_${fecha}.json`);
        toast(`Grabación detenida · ${out.events.length} eventos · ${out.session.duration_seconds}s`);
      }
    } else {
      window.Grabador.iniciar();
      btn.classList.add("grabando");
      btn.querySelector(".label").textContent = "Detener";
      toast("Grabación iniciada");
    }
  }

  // === Filtros wiring genérico ===
  function bindFiltro(sel, group, key, render) {
    const el = $(sel);
    if (!el) return;
    el.addEventListener("change", () => {
      const antes = APP.filters[group][key];
      APP.filters[group][key] = el.value;
      if (window.Grabador) window.Grabador.filterChange(`${group}.${key}`, antes, el.value);
      render();
    });
  }
  function bindBusqueda(sel, group, key, render, campoNombre) {
    const el = $(sel);
    if (!el) return;
    el.addEventListener("input", () => {
      APP.filters[group][key] = el.value;
      render();
      if (window.Grabador) {
        // contar resultados después de render: aproximación basada en el contador visible
        let n = 0;
        const counters = { prog: "#prog-count", ev: "#ev-count", eq: "#eq-count", pe: "#pe-count" };
        const m = ($(counters[group]) || {}).textContent || "";
        const mm = m.match(/(\d+)/);
        if (mm) n = parseInt(mm[1], 10);
        window.Grabador.search(campoNombre, el.value, n);
      }
    });
  }

  // === Bootstrap ===
  function init() {
    cargarDatos();

    // Pestañas
    $$(".tab").forEach(t => {
      t.addEventListener("click", () => activarTab(t.dataset.tab, true));
    });

    // Filtros
    bindFiltro("#f-prog-fam", "prog", "fam", renderProgramacion);
    bindFiltro("#f-prog-mes", "prog", "mes", renderProgramacion);
    bindBusqueda("#f-prog-q", "prog", "q", renderProgramacion, "programacion");
    bindFiltro("#f-ev-tipo", "ev", "tipo", renderEventos);
    bindFiltro("#f-ev-estado", "ev", "estado", renderEventos);
    bindBusqueda("#f-ev-q", "ev", "q", renderEventos, "eventos");
    bindFiltro("#f-eq-fam", "eq", "fam", renderEquipos);
    bindFiltro("#f-eq-serv", "eq", "serv", renderEquipos);
    bindBusqueda("#f-eq-q", "eq", "q", renderEquipos, "equipos");
    bindFiltro("#f-pe-estado", "pe", "estado", renderPendientes);
    bindBusqueda("#f-pe-q", "pe", "q", renderPendientes, "pendientes");

    // Modal
    $("#modal-close").addEventListener("click", cerrarHojaDeVida);
    $("#modal-bg").addEventListener("click", (e) => {
      if (e.target.id === "modal-bg") cerrarHojaDeVida();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && APP.modal.open) cerrarHojaDeVida();
    });

    // Acciones
    $("#btn-grabar").addEventListener("click", toggleGrabar);
    $("#btn-export").addEventListener("click", exportarJSON);
    $("#btn-import").addEventListener("click", () => $("#file-import").click());
    $("#file-import").addEventListener("change", (e) => {
      const f = e.target.files && e.target.files[0];
      if (f) importarJSON(f);
      e.target.value = "";
    });

    // Captura de clicks para grabador (delegación liviana)
    document.addEventListener("click", (e) => {
      const target = e.target.closest("button, .tab, .gantt-fam-head, .tbl tbody tr, .modal-close");
      if (target && window.Grabador && window.Grabador.estaGrabando()) {
        window.Grabador.clickEvento(target);
      }
    }, true);

    $("#foot-meta").textContent = `Origen: ${APP.data.meta && APP.data.meta.origen || "—"} · generado ${APP.data.meta && APP.data.meta.generado || "—"}`;

    renderDashboard();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

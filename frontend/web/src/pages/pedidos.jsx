import { useEffect, useMemo, useState } from "react";

const API = import.meta.env.VITE_API_URL || "http://localhost:4000";

/* ================== helpers ================== */
function getToken() {
  return (
    localStorage.getItem("auth_token") ||
    localStorage.getItem("token") ||
    sessionStorage.getItem("token") ||
    ""
  );
}

/* ========= TOAST HELPERS (.tn-alert) ========= */
function showAlertToast(message, variant = "success") {
  if (!message || typeof document === "undefined") return;

  // Eliminar alerta previa para no acumular
  const existing = document.querySelector(".tn-alert");
  if (existing) existing.remove();

  const wrapper = document.createElement("div");
  wrapper.className = `tn-alert tn-alert--${variant}`;

  const title =
    variant === "error"
      ? "Error"
      : variant === "confirm"
      ? "Confirmación"
      : "Aviso";

  wrapper.innerHTML = `
    <div class="tn-alert-title">${title}</div>
    <div class="tn-alert-message">${message}</div>
    <div class="tn-alert-actions">
      <button class="tn-alert-btn tn-alert-btn--primary">Aceptar</button>
    </div>
  `;

  document.body.appendChild(wrapper);

  const okBtn = wrapper.querySelector(".tn-alert-btn--primary");
  if (okBtn) {
    okBtn.addEventListener("click", () => {
      wrapper.remove();
    });
  }
}

function showConfirmToast(
  message,
  { variant = "confirm", okText = "Sí", cancelText = "Cancelar" } = {}
) {
  if (!message || typeof document === "undefined") {
    // fallback cavernícola
    return Promise.resolve(window.confirm(message));
  }

  // Quitar alerta previa
  const existing = document.querySelector(".tn-alert");
  if (existing) existing.remove();

  const wrapper = document.createElement("div");
  wrapper.className = `tn-alert tn-alert--${variant}`;

  wrapper.innerHTML = `
    <div class="tn-alert-title">Confirmación</div>
    <div class="tn-alert-message">${message}</div>
    <div class="tn-alert-actions">
      <button class="tn-alert-btn tn-alert-btn--ghost">${cancelText}</button>
      <button class="tn-alert-btn tn-alert-btn--danger">${okText}</button>
    </div>
  `;

  document.body.appendChild(wrapper);

  return new Promise((resolve) => {
    const buttons = wrapper.querySelectorAll(".tn-alert-btn");
    const cancelBtn = buttons[0];
    const okBtn = buttons[1];

    if (cancelBtn) {
      cancelBtn.addEventListener("click", () => {
        wrapper.remove();
        resolve(false);
      });
    }
    if (okBtn) {
      okBtn.addEventListener("click", () => {
        wrapper.remove();
        resolve(true);
      });
    }
  });
}

function decodeClaimsFromToken(token) {
  if (!token) return null;
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;
    const b64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(
      atob(b64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
}

function isAdminFromClaims(claims) {
  if (!claims) return false;
  const roles = []
    .concat(claims.role || [])
    .concat(claims.roles || [])
    .concat(claims.rol?.nombre || []);
  const scope =
    typeof claims.scope === "string"
      ? claims.scope.split(/[,\s]+/).filter(Boolean)
      : [];
  return (
    !!claims.admin ||
    !!claims.isAdmin ||
    (Array.isArray(roles) &&
      roles.some((r) => /admin/i.test(String(r)))) ||
    (Array.isArray(claims.permisos) &&
      claims.permisos.some((p) => /admin/i.test(String(p)))) ||
    (Array.isArray(scope) &&
      scope.some((s) => /admin/i.test(String(s)))) ||
    !!sessionStorage.getItem("access:admin")
  );
}

function fmtCRC(n) {
  return `₡${(n || 0).toLocaleString("es-CR")}`;
}

// UI: usamos "Finalizado" pero mapeamos a backend "Hecho"
const ESTADOS_UI = ["Nuevo", "En proceso", "Finalizado"];
const toUI = (estadoBack) =>
  estadoBack === "Hecho" ? "Finalizado" : estadoBack;
const toBack = (estadoUI) =>
  estadoUI === "Finalizado" ? "Hecho" : estadoUI;

// phone 60141488 => 6014 1488
function fmtPhone(s) {
  const only = String(s || "").replace(/\D+/g, "");
  if (only.length === 8) return `${only.slice(0, 4)} ${only.slice(4)}`;
  if (only.length === 10)
    return `${only.slice(0, 4)} ${only.slice(4, 7)} ${only.slice(7)}`;
  return s || "";
}
// fecha amable
function fmtDate(d) {
  try {
    const dt = new Date(d);
    return dt.toLocaleString("es-CR", {
      dateStyle: "short",
      timeStyle: "short",
    });
  } catch {
    return d;
  }
}

export default function Pedidos() {
  const [loading, setLoading] = useState(true);
  const [pedidos, setPedidos] = useState([]);
  const [report, setReport] = useState(null); // opcional
  const [error, setError] = useState("");
  // por defecto: SOLO nuevos
  const [filtroEstado, setFiltroEstado] = useState("Nuevo");
  const [busca, setBusca] = useState("");

  const token = getToken();
  const claims = useMemo(
    () => decodeClaimsFromToken(token) || {},
    [token]
  );
  const userEmail = claims?.email || claims?.sub || "";
  const isAdmin = isAdminFromClaims(claims);

  // Redirección automática a home si NO es admin
  useEffect(() => {
    if (!isAdmin) {
      const t = setTimeout(() => {
        window.location.replace("/");
      }, 50);
      return () => clearTimeout(t);
    }
  }, [isAdmin]);

  async function fetchData() {
    setLoading(true);
    setError("");
    try {
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const url = isAdmin
        ? `${API}/pedidos`
        : `${API}/pedidos?correo=${encodeURIComponent(userEmail)}`;
      const [listRes, repRes] = await Promise.all([
        fetch(url, { headers }),
        fetch(
          `${API}/pedidos/reporte${
            isAdmin ? "" : `?correo=${encodeURIComponent(userEmail)}`
          }`,
          { headers }
        ),
      ]);

      if (!listRes.ok) throw new Error("No se pudieron cargar los pedidos");
      if (!repRes.ok) throw new Error("No se pudo cargar el reporte");

      const list = await listRes.json();
      const rep = await repRes.json();

      setPedidos(Array.isArray(list) ? list : []);
      setReport(rep || null);
    } catch (e) {
      const msg = e?.message || "Error al cargar los pedidos";
      setError(msg);
      showAlertToast(msg, "error");
    } finally {
      setLoading(false);
    }
  }

  // Solo los admin cargan datos. Si no es admin, no hacemos requests.
  useEffect(() => {
    if (isAdmin) {
      fetchData();
    } else {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin, userEmail]);

  async function markAsFinalizado(id) {
    try {
      const res = await fetch(`${API}/pedidos/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ estado: "Hecho" }), // backend sigue siendo "Hecho"
      });
      if (!res.ok) throw new Error("No se pudo actualizar el pedido");
      const upd = await res.json();
      setPedidos((prev) => prev.map((p) => (p.id === id ? upd : p)));
      fetchData();
      showAlertToast("Pedido marcado como finalizado", "success");
    } catch (e) {
      const msg = e?.message || "Error marcando como finalizado";
      showAlertToast(msg, "error");
    }
  }

  async function setEstado(id, estadoUI) {
    try {
      const res = await fetch(`${API}/pedidos/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ estado: toBack(estadoUI) }),
      });
      if (!res.ok) throw new Error("No se pudo actualizar el pedido");
      const upd = await res.json();
      setPedidos((prev) => prev.map((p) => (p.id === id ? upd : p)));
      fetchData();
      showAlertToast("Estado del pedido actualizado", "success");
    } catch (e) {
      const msg = e?.message || "Error actualizando estado";
      showAlertToast(msg, "error");
    }
  }

  async function removePedido(id) {
    const confirmed = await showConfirmToast(
      "¿Eliminar este pedido? Esta acción no se puede deshacer.",
      { variant: "confirm", okText: "Eliminar", cancelText: "Cancelar" }
    );
    if (!confirmed) return;

    try {
      const res = await fetch(`${API}/pedidos/${id}`, {
        method: "DELETE",
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      if (!res.ok) throw new Error("No se pudo eliminar el pedido");
      setPedidos((prev) => prev.filter((p) => p.id !== id));
      fetchData();
      showAlertToast("Pedido eliminado correctamente", "success");
    } catch (e) {
      const msg = e?.message || "Error eliminando pedido";
      showAlertToast(msg, "error");
    }
  }

  // KPIs locales (sin montos)
  const kpis = useMemo(() => {
    let nuevo = 0,
      proceso = 0,
      hecho = 0;
    for (const p of pedidos) {
      if (p.estado === "Nuevo") nuevo++;
      else if (p.estado === "En proceso") proceso++;
      else if (p.estado === "Hecho") hecho++;
    }
    return {
      totalPendientes: nuevo, // "Total pendientes"
      countProceso: proceso, // "Pedidos en proceso"
      porEstado: {
        Nuevo: nuevo,
        "En proceso": proceso,
        Finalizado: hecho,
      },
    };
  }, [pedidos]);

  const filtrados = useMemo(() => {
    let data = pedidos
      .slice()
      .map((p) => ({ ...p, estadoUI: toUI(p.estado) }));
    if (filtroEstado !== "Todos") {
      data = data.filter((p) => p.estadoUI === filtroEstado);
    }
    if (busca.trim()) {
      const s = busca.trim().toLowerCase();
      data = data.filter(
        (p) =>
          String(p.nombre || "").toLowerCase().includes(s) ||
          String(p.correo || "").toLowerCase().includes(s) ||
          String(p.telefono || "").toLowerCase().includes(s) ||
          (Array.isArray(p.items) &&
            p.items.some((it) =>
              String(it.name || "").toLowerCase().includes(s)
            ))
      );
    }
    return data;
  }, [pedidos, filtroEstado, busca]);

  // BLOQUEO DURO: si no es admin, renderizamos 403 (se verá por un instante antes de la redirección).
  if (!isAdmin) {
    return (
      <main className="pedidos-page">
        <div className="container">
          <header className="pedidos-header">
            <h1>Pedidos</h1>
            <div className="pedidos-sub">Acceso restringido</div>
          </header>

          <section className="pedidos-report">
            <div className="error" style={{ padding: 16 }}>
              403 — Solo administradores pueden ver esta página. Redirigiendo al
              inicio…
              <div style={{ marginTop: 12 }}>
                <a className="btn" href="/login">
                  Iniciar sesión con cuenta admin
                </a>
                <a
                  className="btn ghost"
                  style={{ marginLeft: 8 }}
                  href="/"
                >
                  Ir al inicio
                </a>
              </div>
            </div>
          </section>
        </div>
      </main>
    );
  }

  return (
    <main className="pedidos-page">
      <div className="container">
        <header className="pedidos-header">
          <h1>Pedidos</h1>
          <div className="pedidos-sub">
            {isAdmin ? "Vista de administrador" : "Tus pedidos"}
          </div>
        </header>

        {/* Reporte (sin montos) */}
        <section className="pedidos-report">
          <div className="rep-grid">
            <div className="rep-card">
              <div className="rep-title">Total pendientes</div>
              <div className="rep-value">
                {kpis.totalPendientes || 0}
              </div>
            </div>
            <div className="rep-card">
              <div className="rep-title">Pedidos en proceso</div>
              <div className="rep-value">
                {kpis.countProceso || 0}
              </div>
            </div>
            <div className="rep-card">
              <div className="rep-title">Por estado</div>
              <div className="rep-tags">
                {Object.entries(kpis.porEstado).map(([k, v]) => (
                  <span key={k} className={`badge ${k}`}>
                    {k}: {v}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Filtros */}
        <section className="pedidos-filters">
          <div className="filters-left">
            <label className="filter-label">
              Estado:
              <select
                value={filtroEstado}
                onChange={(e) => setFiltroEstado(e.target.value)}
              >
                {/* Arranca en "Nuevo" y el usuario elige otros si quiere */}
                <option value="Nuevo">Nuevo</option>
                <option value="En proceso">En proceso</option>
                <option value="Finalizado">Finalizado</option>
                <option value="Todos">Todos</option>
              </select>
            </label>
            <input
              className="search"
              placeholder="Buscar por cliente, correo o producto…"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>
          <div className="filters-right">
            <button className="btn ghost" onClick={fetchData}>
              Recargar
            </button>
          </div>
        </section>

        {/* Lista */}
        <section className="pedidos-list">
          {loading ? (
            <div className="loader">Cargando…</div>
          ) : error ? (
            <div className="error">{error}</div>
          ) : filtrados.length === 0 ? (
            <div className="empty">
              No hay pedidos con ese filtro.
            </div>
          ) : (
            <div className="table">
              <div className="thead">
                <div>Cliente</div>
                <div>Contacto</div>
                <div>Items</div>
                <div>Total</div>
                <div>Estado</div>
                <div>Acciones</div>
              </div>
              <div className="tbody">
                {filtrados.map((p) => {
                  const estadoUI = toUI(p.estado);
                  return (
                    <div className="row" key={p.id}>
                      <div className="cell client">
                        <div className="name">{p.nombre}</div>
                        <div className="small">
                          {fmtDate(p.createdAt)}
                        </div>
                        {p.mensaje ? (
                          <div
                            className="note"
                            title="Comentario extra"
                          >
                            {p.mensaje}
                          </div>
                        ) : null}
                      </div>

                      <div className="cell contact">
                        <div>
                          <a
                            href={`mailto:${p.correo}`}
                            className="link"
                          >
                            {p.correo}
                          </a>
                        </div>
                        <div className="small">
                          <a
                            href={`tel:${p.telefono}`}
                            className="link"
                          >
                            {fmtPhone(p.telefono)}
                          </a>
                        </div>
                      </div>

                      <div className="cell items">
                        {p.items.map((it) => (
                          <div key={it.id} className="pill lg">
                            <span className="pill-name">
                              {it.name}
                            </span>
                            <span className="x">
                              ×{it.quantity || 1}
                            </span>
                            <span className="dot">•</span>
                            <span className="u">
                              {fmtCRC(it.price || 0)} c/u
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="cell total">
                        {fmtCRC(p.total)}
                      </div>

                      <div className="cell estado">
                        <span className={`badge ${estadoUI}`}>
                          {estadoUI}
                        </span>
                      </div>

                      <div className="cell actions">
                        <select
                          className="state-select"
                          value={estadoUI}
                          onChange={(e) =>
                            setEstado(p.id, e.target.value)
                          }
                        >
                          {ESTADOS_UI.map((e) => (
                            <option key={e} value={e}>
                              {e}
                            </option>
                          ))}
                        </select>
                        <button
                          className="btn done"
                          onClick={() =>
                            markAsFinalizado(p.id)
                          }
                          disabled={estadoUI === "Finalizado"}
                          title={
                            estadoUI === "Finalizado"
                              ? "Ya está finalizado"
                              : "Marcar como finalizado"
                          }
                        >
                          ✓ Finalizado
                        </button>
                        <button
                          className="btn danger"
                          onClick={() =>
                            removePedido(p.id)
                          }
                        >
                          Eliminar
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

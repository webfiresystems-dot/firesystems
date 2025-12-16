import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

const API = import.meta.env.VITE_API_URL || "http://localhost:4000";

function fmtDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

/**
 * BlogSidebarWidget (FLY-OUT)
 * - FAB flotante inferior derecha (se apila arriba del Chatbot).
 * - Panel con Search / Recent / Categories / Tags.
 * - Se oculta si WhatsApp o Chatbot están abiertos (evento global).
 * - Al abrir, emite "widget:opened" con id="blogside".
 */
export default function BlogSidebarWidget({
  fabBottom = 152, // por encima del FAB del chatbot
  zIndex = 10001,
  panelWidth = 360,
  panelHeight = 520,
}) {
  const [open, setOpen] = useState(false);
  const [hideFab, setHideFab] = useState(false);
  const [summary, setSummary] = useState({ recent: [], categories: [], tags: [] });
  const [loading, setLoading] = useState(true);
  const listRef = useRef(null);
  const navigate = useNavigate();

  // Cargar summary
  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        setLoading(true);
        const res = await fetch(`${API}/blogs/summary`);
        const data = await res.json();
        if (!ignore) setSummary(data || { recent: [], categories: [], tags: [] });
      } catch (e) {
        console.error("BlogSidebarWidget summary error:", e);
      } finally {
        if (!ignore) setLoading(false);
      }
    })();
    return () => { ignore = true; };
  }, []);

  // Auto-scroll del panel si hicieras listas largas
  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = 0;
  }, [open]);

  // Coordinar con otros widgets
  useEffect(() => {
    function onOpened(e) {
      const id = e.detail?.id;
      if (id === "whatsapp" || id === "chatbot") setHideFab(true);
    }
    function onClosed(e) {
      const id = e.detail?.id;
      if (id === "whatsapp" || id === "chatbot") setHideFab(false);
    }
    window.addEventListener("widget:opened", onOpened);
    window.addEventListener("widget:closed", onClosed);
    return () => {
      window.removeEventListener("widget:opened", onOpened);
      window.removeEventListener("widget:closed", onClosed);
    };
  }, []);

  function toggleOpen() {
    const next = !open;
    setOpen(next);
    window.dispatchEvent(
      new CustomEvent(next ? "widget:opened" : "widget:closed", { detail: { id: "blogside" } })
    );
  }

  function openPost(slug) {
    if (!slug) return;
    // Mando a /blog con query param para que abras el detalle
    navigate(`/blog?open=${encodeURIComponent(slug)}`);
    setOpen(false);
    window.dispatchEvent(new CustomEvent("widget:closed", { detail: { id: "blogside" } }));
  }

  const recent = summary?.recent || [];
  const categories = summary?.categories || [];
  const tags = summary?.tags || [];

  return (
    <>
      {/* FAB del Blog Sidebar */}
      {!hideFab && (
        <button
          onClick={toggleOpen}
          style={{
            position: "fixed",
            right: 16,
            bottom: fabBottom, // se apila arriba del chatbot
            zIndex,
            width: 56,
            height: 56,
            borderRadius: 9999,
            border: "none",
            boxShadow: "0 6px 18px rgba(0,0,0,.25)",
            cursor: "pointer",
            background: "#111827",
            color: "white",
            fontSize: 22,
          }}
          aria-label="Abrir widget de blog"
          title="Novedades del Blog"
        >
          {open ? "×" : "📰"}
        </button>
      )}

      {/* Panel flotante */}
      {open && (
        <div
          style={{
            position: "fixed",
            right: 16,
            bottom: fabBottom + 64, // despegar del FAB
            zIndex,
            width: panelWidth,
            maxWidth: "92vw",
            height: panelHeight,
            maxHeight: "70vh",
            background: "white",
            borderRadius: 16,
            overflow: "hidden",
            boxShadow: "0 12px 32px rgba(0,0,0,.25)",
            display: "flex",
            flexDirection: "column",
            border: "1px solid #e5e7eb",
          }}
        >
          <header
            style={{
              padding: "12px 16px",
              background: "#111827",
              color: "white",
              fontWeight: 600,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <span>Blog</span>
            <button
              onClick={toggleOpen}
              style={{
                background: "transparent",
                border: "none",
                color: "white",
                fontSize: 20,
                cursor: "pointer",
              }}
              title="Cerrar"
              aria-label="Cerrar widget de blog"
            >
              ×
            </button>
          </header>

          <div ref={listRef} style={{ flex: 1, overflowY: "auto", background: "#f8fafc" }}>
            {/* Search */}
            <section style={{ padding: 12 }}>
              <h3 className="fsb-aside-title" style={{ marginBottom: 8 }}>Search</h3>
              <div className="fsb-search" style={{ display: "flex", gap: 8 }}>
                <input
                  className="fsb-input flex-1"
                  placeholder="Search…"
                  style={{ flex: 1, padding: "10px 12px", border: "1px solid #e5e7eb", borderRadius: 10 }}
                />
                <button className="fsb-btn" title="Search" style={{ padding: "10px 14px", borderRadius: 10, border: "1px solid #e5e7eb" }}>
                  🔎
                </button>
              </div>
            </section>

            {/* Recent Posts */}
            <section style={{ padding: 12 }}>
              <h3 className="fsb-aside-title" style={{ marginBottom: 8 }}>Recent Posts</h3>
              {loading ? (
                <div className="fsb-muted">Cargando…</div>
              ) : (
                <ul className="fsb-recent" style={{ listStyle: "none", padding: 0, margin: 0 }}>
                  {recent.map((r) => (
                    <li
                      key={r.slug}
                      onClick={() => openPost(r.slug)}
                      style={{
                        display: "flex",
                        gap: 10,
                        alignItems: "center",
                        padding: 8,
                        borderRadius: 10,
                        cursor: "pointer",
                        border: "1px solid #e5e7eb",
                        background: "white",
                        marginBottom: 8,
                      }}
                    >
                      {r.coverBase64 ? (
                        <img src={r.coverBase64} alt={r.titulo} style={{ width: 56, height: 56, borderRadius: 8, objectFit: "cover" }} />
                      ) : (
                        <div style={{ width: 56, height: 56, borderRadius: 8, background: "#e5e7eb" }} />
                      )}
                      <div style={{ minWidth: 0 }}>
                        <div className="fsb-recent-link" style={{ fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                          {r.titulo}
                        </div>
                        <div className="fsb-recent-date" style={{ fontSize: 12, color: "#6b7280" }}>
                          {fmtDate(r.createdAt)}
                        </div>
                      </div>
                    </li>
                  ))}
                  {!recent.length && <li className="fsb-muted">Sin posts recientes</li>}
                </ul>
              )}
            </section>

            {/* Categories */}
            <section style={{ padding: 12 }}>
              <h3 className="fsb-aside-title" style={{ marginBottom: 8 }}>Categories</h3>
              {loading ? (
                <div className="fsb-muted">Cargando…</div>
              ) : (
                <ul className="fsb-cats" style={{ listStyle: "none", padding: 0, margin: 0 }}>
                  {categories.length === 0 ? (
                    <li style={{ display: "flex", justifyContent: "space-between", padding: "6px 8px", border: "1px dashed #e5e7eb", borderRadius: 8 }}>
                      <span className="fsb-muted">Sin categorías</span>
                      <span>0</span>
                    </li>
                  ) : (
                    categories.map((c) => (
                      <li key={c.name} style={{ display: "flex", justifyContent: "space-between", padding: "6px 8px", border: "1px solid #e5e7eb", borderRadius: 8, marginBottom: 6 }}>
                        <a className="fsb-cat-link">{c.name}</a>
                        <span>{c.count}</span>
                      </li>
                    ))
                  )}
                </ul>
              )}
            </section>

            {/* Tags */}
            <section style={{ padding: 12 }}>
              <h3 className="fsb-aside-title" style={{ marginBottom: 8 }}>Tags</h3>
              {loading ? (
                <div className="fsb-muted">Cargando…</div>
              ) : (
                <div className="fsb-tags" style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {tags.slice(0, 20).map((t) => (
                    <span key={t.name} className="fsb-tag" style={{ border: "1px solid #e5e7eb", borderRadius: 999, padding: "6px 10px", background: "white" }}>
                      #{t.name}
                    </span>
                  ))}
                  {!tags.length && <span className="fsb-muted">Sin tags</span>}
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </>
  );
}

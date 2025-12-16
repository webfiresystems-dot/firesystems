// src/pages/Blogs.jsx
import { useEffect, useMemo, useState } from "react";

const API = import.meta.env.VITE_API_URL || "http://localhost:4000";

/* ========= TOAST HELPERS (.tn-alert) ========= */
function showAlertToast(message, variant = "error") {
  if (!message || typeof document === "undefined") return;

  // limpiar cualquier alerta previa
  document.querySelectorAll(".tn-alert").forEach((n) => n.remove());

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

/* ========= helpers locales ========= */
function fmtDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function excerpt(text, n = 220) {
  if (!text) return "";
  const clean = String(text).replace(/\s+/g, " ").trim();
  return clean.length <= n
    ? clean
    : clean.slice(0, n).replace(/\s+\S*$/, "") + "…";
}

export default function Blogs() {
  const [feed, setFeed] = useState({
    items: [],
    total: 0,
    page: 1,
    pageSize: 6,
  });
  const [loadingFeed, setLoadingFeed] = useState(true);

  const [summary, setSummary] = useState({
    recent: [],
    categories: [],
    tags: [],
  });
  const [loadingSummary, setLoadingSummary] = useState(true);

  const [active, setActive] = useState(null);
  const [loadingActive, setLoadingActive] = useState(false);

  // colapsables sidebar
  const [catsOpen, setCatsOpen] = useState(false);
  const [tagsOpen, setTagsOpen] = useState(false);

  /* ===== FEED ===== */
  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        setLoadingFeed(true);
        const res = await fetch(
          `${API}/blogs?page=${feed.page}&pageSize=${feed.pageSize}`
        );
        if (!res.ok) {
          throw new Error("No se pudieron cargar los blogs.");
        }
        const data = await res.json();
        if (!ignore) setFeed((prev) => ({ ...prev, ...data }));
      } catch (e) {
        console.error(e);
        if (!ignore) {
          showAlertToast(
            e?.message || "No se pudieron cargar los blogs.",
            "error"
          );
        }
      } finally {
        if (!ignore) setLoadingFeed(false);
      }
    })();
    return () => {
      ignore = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feed.page, feed.pageSize]);

  /* ===== SUMMARY ===== */
  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        setLoadingSummary(true);
        const res = await fetch(`${API}/blogs/summary`);
        if (!res.ok) {
          throw new Error("No se pudo cargar el resumen de blogs.");
        }
        const data = await res.json();
        if (!ignore) setSummary(data);
      } catch (e) {
        console.error(e);
        if (!ignore) {
          showAlertToast(
            e?.message || "No se pudo cargar el resumen de blogs.",
            "error"
          );
        }
      } finally {
        if (!ignore) setLoadingSummary(false);
      }
    })();
    return () => {
      ignore = true;
    };
  }, []);

  /* ===== detalle ===== */
  async function openBlog(slug) {
    try {
      setLoadingActive(true);
      const res = await fetch(`${API}/blogs/${slug}`);
      if (!res.ok) throw new Error("No se pudo cargar el blog.");
      const full = await res.json();
      setActive(full);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      console.error(e);
      showAlertToast(e?.message || "No se pudo cargar el blog.", "error");
    } finally {
      setLoadingActive(false);
    }
  }

  function backToFeed() {
    setActive(null);
    window.scrollTo({ top: 0 });
  }

  const totalPages = useMemo(
    () => Math.max(1, Math.ceil((feed.total || 0) / (feed.pageSize || 1))),
    [feed.total, feed.pageSize]
  );

  // dividir blogs: primeros 4 visibles, resto en contenedor con scroll
  const primerosCuatro = useMemo(
    () => (feed.items || []).slice(0, 4),
    [feed.items]
  );
  const resto = useMemo(
    () => (feed.items || []).slice(4),
    [feed.items]
  );

  const renderPost = (b) => (
    <article key={b.slug} className="fsb-post">
      <div className="fsb-post-thumb">
        {b.coverBase64 && <img src={b.coverBase64} alt={b.titulo} />}
      </div>
      <div className="fsb-post-body">
        <h2 className="fsb-post-title">{b.titulo}</h2>
        <ul className="fsb-post-meta">
          <li>{b.autor?.nombre || b.autor?.email || "Autor"}</li>
          <li>{fmtDate(b.createdAt)}</li>
          <li>{b.readTime || 5} min de lectura</li>
        </ul>
        <p className="fsb-post-excerpt">{excerpt(b.resumen, 220)}</p>

        <button
          className="fsb-btn fsb-btn-outline"
          onClick={() => openBlog(b.slug)}
        >
          Leer más
        </button>
      </div>
    </article>
  );

  /* ===================== DETALLE ===================== */
  if (active) {
    return (
      <main className="fsb-container fsb-page fsb-detail-wrap">
        {/* MAIN */}
        <section className="fsb-detail-main">
          <button
            className="fsb-btn fsb-btn-ghost fsb-mb-16"
            onClick={backToFeed}
          >
            ← Volver a blogs
          </button>

          {loadingActive ? (
            <div className="fsb-card fsb-p-24">Cargando…</div>
          ) : (
            <article className="fsb-article">
              {/* HERO */}
              <section className="fsb-hero">
                <div className="fsb-hero-media">
                  {active.coverBase64 ? (
                    <img
                      className="fsb-hero-img"
                      src={active.coverBase64}
                      alt={active.titulo}
                    />
                  ) : (
                    <div className="fsb-hero-placeholder">
                      <span>Sin portada</span>
                      <small>1920×1080 recomendado</small>
                    </div>
                  )}
                  <div className="fsb-hero-overlay" />
                  <div className="fsb-hero-meta">
                    {active.categoria ? (
                      <span className="fsb-pill">#{active.categoria}</span>
                    ) : null}
                    <span className="fsb-dot" />
                    <span className="fsb-badge">{active.readTime || 5}</span>
                    <span className="fsb-meta-text">min de lectura</span>
                  </div>
                </div>

                {/* Título y meta */}
                <div className="fsb-title-wrap">
                  <h1 className="fsb-title-display">{active.titulo}</h1>
                  <div className="fsb-under-meta">
                    <span>
                      {active.autor?.nombre ||
                        active.autor?.email ||
                        "Autor"}
                    </span>
                    <span>•</span>
                    <span>{fmtDate(active.createdAt)}</span>
                  </div>
                </div>
              </section>

              {/* INTRO / RESUMEN */}
              {active.resumen ? (
                <section className="fsb-intro">
                  <p className="fsb-intro-text">{active.resumen}</p>
                </section>
              ) : null}

              {/* CONTENIDO HTML COMPLETO */}
              {active.contentHtml ? (
                <section
                  className="fsb-content-html"
                  // el HTML viene del editor WYSIWYG, se asume confiable (solo admins)
                  dangerouslySetInnerHTML={{ __html: active.contentHtml }}
                />
              ) : null}

              {/* TAGS */}
              {active.tags?.length ? (
                <section className="fsb-tags-block">
                  <label className="fsb-label">Etiquetas</label>
                  <div className="fsb-tags fsb-tags-lg">
                    {active.tags.map((t) => (
                      <span
                        key={t.id || t.name}
                        className="fsb-tag fsb-tag-lg"
                      >
                        #{t.name}
                      </span>
                    ))}
                  </div>
                </section>
              ) : null}
            </article>
          )}
        </section>

        {/* ASIDE (buscador + summary a la derecha) */}
        <aside className="fsb-detail-aside">
          {/* Buscar */}
          <div className="fsb-aside">
            <h3 className="fsb-aside-title">Buscar</h3>
            <div className="fsb-search fsb-search-lg">
              <input placeholder="Buscar…" />
              <button title="Buscar">Buscar</button>
            </div>
          </div>

          {/* Entradas recientes */}
          <div className="fsb-aside">
            <h3 className="fsb-aside-title">Entradas recientes</h3>
            {loadingSummary ? (
              <div className="fsb-muted">Cargando…</div>
            ) : (
              <ul className="fsb-recent">
                {summary.recent.map((r) => (
                  <li
                    key={r.slug}
                    className="cursor-pointer"
                    onClick={() => openBlog(r.slug)}
                  >
                    {r.coverBase64 ? (
                      <img src={r.coverBase64} alt={r.titulo} />
                    ) : (
                      <div
                        style={{
                          width: 60,
                          height: 60,
                          background: "#e5e7eb",
                          borderRadius: 8,
                        }}
                      />
                    )}
                    <div>
                      <a className="fsb-recent-link">{r.titulo}</a>
                      <div className="fsb-recent-date">
                        {fmtDate(r.createdAt)}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Categorías (colapsable) */}
          <div className="fsb-aside">
            <button
              type="button"
              className="fsb-aside-toggle"
              onClick={() => setCatsOpen((v) => !v)}
            >
              <span className="fsb-aside-title">Categorías</span>
              <span
                className={
                  "fsb-aside-chevron" +
                  (catsOpen ? " fsb-aside-chevron--open" : "")
                }
              />
            </button>
            {loadingSummary ? (
              <div className="fsb-muted">Cargando…</div>
            ) : (
              catsOpen && (
                <ul className="fsb-cats">
                  {summary.categories.length === 0 ? (
                    <li>
                      <span className="fsb-muted">Sin categorías</span>
                      <span>0</span>
                    </li>
                  ) : (
                    summary.categories.map((c) => (
                      <li key={c.name}>
                        <a className="fsb-cat-link">{c.name}</a>
                        <span>{c.count}</span>
                      </li>
                    ))
                  )}
                </ul>
              )
            )}
          </div>

          {/* Etiquetas (colapsable, sin pestaña por defecto) */}
          <div className="fsb-aside">
            <button
              type="button"
              className="fsb-aside-toggle"
              onClick={() => setTagsOpen((v) => !v)}
            >
              <span className="fsb-aside-title">Etiquetas</span>
              <span
                className={
                  "fsb-aside-chevron" +
                  (tagsOpen ? " fsb-aside-chevron--open" : "")
                }
              />
            </button>
            {loadingSummary ? (
              <div className="fsb-muted">Cargando…</div>
            ) : (
              tagsOpen && (
                <div className="fsb-tags">
                  {summary.tags.slice(0, 20).map((t) => (
                    <span key={t.name} className="fsb-tag">
                      #{t.name}
                    </span>
                  ))}
                </div>
              )
            )}
          </div>
        </aside>
      </main>
    );
  }

  /* ===================== FEED + SIDEBAR ===================== */
  return (
    <main className="fsb-container fsb-page fsb-wrap">
      {/* FEED */}
      <section>
        {loadingFeed ? (
          <div className="fsb-card fsb-p-24">Cargando blogs…</div>
        ) : (
          <>
            {/* Máximo 4 blogs visibles sin scroll */}
            {primerosCuatro.map(renderPost)}

            {/* Resto dentro de contenedor con scroll */}
            {resto.length > 0 && (
              <div className="fsb-post-scroll">
                {resto.map(renderPost)}
              </div>
            )}
          </>
        )}

        {/* Paginación */}
        {totalPages > 1 && (
          <div className="fsb-pagination">
            <button
              className="fsb-btn fsb-btn-ghost"
              onClick={() =>
                setFeed((f) => ({ ...f, page: Math.max(1, f.page - 1) }))
              }
              disabled={feed.page <= 1}
            >
              ←
            </button>
            <span className="fsb-pagination-text">
              Página {feed.page} de {totalPages}
            </span>
            <button
              className="fsb-btn fsb-btn-ghost"
              onClick={() =>
                setFeed((f) => ({
                  ...f,
                  page: Math.min(totalPages, f.page + 1),
                }))
              }
              disabled={feed.page >= totalPages}
            >
              →
            </button>
          </div>
        )}
      </section>

      {/* SIDEBAR */}
      <aside className="fsb-sidebar">
        {/* Buscar */}
        <div className="fsb-aside">
          <h3 className="fsb-aside-title">Buscar</h3>
          <div className="fsb-search">
            <input className="fsb-input flex-1" placeholder="Buscar…" />
            <button className="fsb-btn">Buscar</button>
          </div>
        </div>

        {/* Entradas recientes */}
        <div className="fsb-aside">
          <h3 className="fsb-aside-title">Entradas recientes</h3>
          {loadingSummary ? (
            <div className="fsb-muted">Cargando…</div>
          ) : (
            <ul className="fsb-recent">
              {summary.recent.map((r) => (
                <li
                  key={r.slug}
                  className="cursor-pointer"
                  onClick={() => openBlog(r.slug)}
                >
                  {r.coverBase64 ? (
                    <img src={r.coverBase64} alt={r.titulo} />
                  ) : (
                    <div
                      style={{
                        width: 60,
                        height: 60,
                        background: "#e5e7eb",
                        borderRadius: 8,
                      }}
                    />
                  )}
                  <div>
                    <a className="fsb-recent-link">{r.titulo}</a>
                    <div className="fsb-recent-date">
                      {fmtDate(r.createdAt)}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Categorías (colapsable) */}
        <div className="fsb-aside">
          <button
            type="button"
            className="fsb-aside-toggle"
            onClick={() => setCatsOpen((v) => !v)}
          >
            <span className="fsb-aside-title">Categorías</span>
            <span
              className={
                "fsb-aside-chevron" +
                (catsOpen ? " fsb-aside-chevron--open" : "")
              }
            />
          </button>
          {loadingSummary ? (
            <div className="fsb-muted">Cargando…</div>
          ) : (
            catsOpen && (
              <ul className="fsb-cats">
                {summary.categories.length === 0 ? (
                  <li>
                    <span className="fsb-muted">Sin categorías</span>
                    <span>0</span>
                  </li>
                ) : (
                  summary.categories.map((c) => (
                    <li key={c.name}>
                      <a className="fsb-cat-link">{c.name}</a>
                      <span>{c.count}</span>
                    </li>
                  ))
                )}
              </ul>
            )
          )}
        </div>

        {/* Etiquetas (colapsable, sin pestaña activa por defecto) */}
        <div className="fsb-aside">
          <button
            type="button"
            className="fsb-aside-toggle"
            onClick={() => setTagsOpen((v) => !v)}
          >
            <span className="fsb-aside-title">Etiquetas</span>
            <span
              className={
                "fsb-aside-chevron" +
                (tagsOpen ? " fsb-aside-chevron--open" : "")
              }
            />
          </button>
          {loadingSummary ? (
            <div className="fsb-muted">Cargando…</div>
          ) : (
            tagsOpen && (
              <div className="fsb-tags">
                {summary.tags.slice(0, 20).map((t) => (
                  <span key={t.name} className="fsb-tag">
                    #{t.name}
                  </span>
                ))}
              </div>
            )
          )}
        </div>
      </aside>
    </main>
  );
}

// src/components/BlogCarousel.jsx 
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

const API = import.meta.env.VITE_API_URL || "http://localhost:4000";

function toBadge(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const m = d.toLocaleDateString("es-CR", { month: "long" }).toUpperCase();
  const day = String(d.getDate()).padStart(2, "0");
  // Mantengo el formato MES DD como tenías, pero en español
  return `${m} ${day}`;
}

function fmtDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  // Fecha completa en español: p.ej. "19 nov 2025"
  return d.toLocaleDateString("es-CR", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function sameText(a = "", b = "") {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

function chunk3(list) {
  const out = [];
  for (let i = 0; i < list.length; i += 3) out.push(list.slice(i, i + 3));
  return out.length ? out : [[]];
}

export default function BlogCarousel() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  // estado para DETALLE (se mantiene aunque ya no lo usemos al navegar)
  const [active, setActive] = useState(null);
  const [loadingActive, setLoadingActive] = useState(false);

  const navigate = useNavigate();

  // Carga desde tu backend para el carrusel (sin fallbacks)
  useEffect(() => {
    let stop = false;
    (async () => {
      try {
        setLoading(true);
        const res = await fetch(`${API}/blogs?page=1&pageSize=60`);
        const data = await res.json();

        const posts = (data?.items || []).map((b) => ({
          slug: b.slug,
          img: b.coverBase64,
          badge: toBadge(b.createdAt),
          title: b.titulo,
          author: b.autor?.nombre || b.autor?.email || "Autor",
          category: b.categoria || "",
          createdAt: b.createdAt,
        }));

        if (!stop) {
          setItems(posts || []);
        }
      } catch (e) {
        console.error(e);
        if (!stop) setItems([]); // nada de preterminados
      } finally {
        if (!stop) setLoading(false);
      }
    })();
    return () => {
      stop = true;
    };
  }, []);

  // Slides de 3
  const slides = useMemo(() => chunk3(items), [items]);
  const total = slides.length;
  const [page, setPage] = useState(0);
  const next = () => total && setPage((p) => (p + 1) % total);
  const prev = () => total && setPage((p) => (p - 1 + total) % total);
  const goto = (i) => total && setPage(((i % total) + total) % total);

  // “Leer más” ahora navega a /blog llevando el slug en state
  function goToBlog(slug) {
    navigate("/blog", { state: { slug } });
  }

  // DETALLE (se conserva, pero ya no se activa desde aquí)
  if (active) {
    return (
      <main className="fsb-container fsb-page">
        {loadingActive ? (
          <div className="fsb-card fsb-p-24">Cargando…</div>
        ) : (
          <article className="fsb-article">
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
                  <span className="fsb-meta-text">min read</span>
                </div>
              </div>
              <div className="fsb-title-wrap">
                <h1 className="fsb-title-display">{active.titulo}</h1>
                <div className="fsb-under-meta">
                  <span>
                    🧑{" "}
                    {active.autor?.nombre ||
                      active.autor?.email ||
                      "Autor"}
                  </span>
                  <span>•</span>
                  <span>{fmtDate(active.createdAt)}</span>
                </div>
              </div>
            </section>
          </article>
        )}
      </main>
    );
  }

  // ===================== CARRUSEL =====================
  return (
    <section id="blog" className="bc-section">
      <div className="bc-container">
        <h2 className="bc-section-title" style={{ textAlign: "center" }}>
          BLOG
        </h2>
        <div className="bc-section-underline center">
          <i />
        </div>
        <p className="bc-section-subtitle" style={{ textAlign: "center" }}>
          Contenido profesional para quienes toman decisiones en seguridad
          contra incendios.
        </p>

        <div className="bc-carousel">
          <div
            className="bc-track"
            style={{ transform: `translateX(-${page * 100}%)` }}
          >
            {slides.map((group, gi) => (
              <div className="bc-slide" key={gi} aria-hidden={page !== gi}>
                <div className="bc-grid">
                  {group.map((p, i) => (
                    <article
                      className="bc-post-card"
                      key={`${p.slug || "k"}-${i}`}
                      tabIndex={0}
                    >
                      <div className="bc-post-media">
                        {p.img ? (
                          <img
                            src={p.img}
                            alt={p.title}
                            loading="lazy"
                            decoding="async"
                          />
                        ) : (
                          <div className="bc-ph" />
                        )}
                        <span className="bc-post-badge">{p.badge}</span>
                      </div>
                      <div className="bc-post-body">
                        <h3 className="bc-post-title">{p.title}</h3>

                        <div className="bc-post-meta">
                          <span className="bc-meta-item">
                            <svg
                              width="16"
                              height="16"
                              viewBox="0 0 24 24"
                              aria-hidden
                            >
                              <path
                                fill="currentColor"
                                d="M12 12a5 5 0 1 0-5-5a5 5 0 0 0 5 5m0 2c-3.33 0-10 1.67-10 5v1h20v-1c0-3.33-6.67-5-10-5"
                              />
                            </svg>
                            {p.author}
                          </span>
                          <span className="bc-meta-sep">/</span>
                          <span className="bc-meta-item">
                            <svg
                              width="16"
                              height="16"
                              viewBox="0 0 24 24"
                              aria-hidden
                            >
                              <path
                                fill="currentColor"
                                d="M3 5h18v2H3zm0 6h18v2H3zm0 6h18v2H3z"
                              />
                            </svg>
                            {p.category}
                          </span>
                        </div>

                        {/* “Leer más” -> /blog con state.slug */}
                        <a
                          href="/blog"
                          className="post-more"
                          onClick={(e) => {
                            e.preventDefault();
                            goToBlog(p.slug);
                          }}
                          role="button"
                        >
                          Leer más →
                        </a>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {total > 1 && (
            <>
              <button
                className="bc-arrow bc-prev"
                onClick={prev}
                aria-label="Previous"
              >
                ‹
              </button>
              <button
                className="bc-arrow bc-next"
                onClick={next}
                aria-label="Next"
              >
                ›
              </button>
            </>
          )}

          {total > 1 && (
            <div className="bc-dots">
              {slides.map((_, i) => (
                <button
                  key={i}
                  className={`bc-dot ${i === page ? "active" : ""}`}
                  aria-label={`Go to slide ${i + 1}`}
                  onClick={() => goto(i)}
                />
              ))}
            </div>
          )}
        </div>

        {loading && (
          <div className="bc-muted center" style={{ marginTop: 12 }}>
            Cargando…
          </div>
        )}
      </div>
    </section>
  );
}

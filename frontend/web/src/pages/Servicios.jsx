// src/pages/Servicios.jsx
import { useEffect, useMemo, useState } from "react";
import CertsCarousel from "../components/CertsCarousel";

/* ====== Config ====== */
const SUBS = {
  productos: [
    { key: "suministro",   label: "Suministro de equipos y sistemas" },
    { key: "senalizacion", label: "Señalización Fotoluminiscente" },
    { key: "espumas",      label: "Espumas ecológicas" },
    { key: "respuesta",    label: "Equipo de respuesta" },
  ],
  servicios: [
    { key: "instalacion",  label: "Instalación" },
    { key: "iptm",         label: "Inspección, prueba y mantenimiento" },
    { key: "diseno",       label: "Diseño" },
    {
      key: "consultoria",
      label: "Consultoría, auditoría, inspección, riesgos",
    },
  ],
  sistemas: [
    { key: "rociadores",    label: "Sistemas de rociadores contra incendios" },
    {
      key: "polvos",
      label: "Sistemas de protección contra polvos explosivos",
    },
    { key: "co2",           label: "Sistemas de supresión por CO₂" },
    {
      key: "microespacios",
      label: "Sistemas contra incendios en micro espacios",
    },
    { key: "deteccion",     label: "Sistemas de detección contra incendios" },
    { key: "fugasglp",      label: "Sistemas de detección de fugas GLP" },
    {
      key: "cocinas",
      label: "Sistemas contra incendios en cocinas comerciales",
    },
    {
      key: "sistemasinalambricos",
      label: "Sistemas de detección inalámbricos",
    },
  ],
};

// Aliases para ?cat=
const ALIAS = {
  extintores: "suministro",
  rociadores: "instalacion",
  bombas: "instalacion",
  capacitacion: "consultoria",
};

/* ====== Texto de presentación por subcarpeta ====== */
const SUB_INFO = {
  suministro: {
    intro:
      "Portafolio de equipos certificados para protección contra incendios. Entregamos con trazabilidad y soporte posventa.",
    bullets: [
      "Extintores portátiles y rodantes (agente limpio, PQS, CO₂, agua)",
      "Gabinetes, mangueras, válvulas, hidrantes",
      "Accesorios y repuestos originales",
      "Certificaciones y fichas técnicas actualizadas",
    ],
  },
  senalizacion: {
    intro:
      "Señalización fotoluminiscente para rutas de evacuación y equipos, conforme a normativa local e internacional.",
    bullets: [
      "Láminas de alta luminancia y larga duración",
      "Pictogramas normalizados, personalizados bajo pedido",
      "Instalación y levantamiento en sitio",
      "Planos de ubicación y memoria fotográfica",
    ],
  },
  espumas: {
    intro:
      "Espumas libres de flúor para riesgos Clase B. Compatibles con sistemas existentes y amigables con el ambiente.",
    bullets: [
      "Concentrados sintéticos y proteinados",
      "Dosificación y pruebas en campo",
      "Compatibilidad con proporcionadores",
      "Capacitación de uso seguro",
    ],
  },
  respuesta: {
    intro:
      "Equipos de respuesta inicial ante emergencias: desde EPP hasta herramientas para control de incendios.",
    bullets: [
      "EPP certificado, cascos, guantes, botas",
      "Lanzas, acoples, mochilas forestales",
      "Kits derrames y contención",
      "Listas de chequeo y mantenimiento",
    ],
  },
  instalacion: {
    intro:
      "Ejecución de instalaciones de sistemas y equipos contra incendio con supervisión técnica y pruebas.",
    bullets: [
      "Planificación, materiales y logística",
      "Pruebas hidrostáticas y comisionamiento",
      "Documentación as-built",
      "Capacitación de uso y entrega formal",
    ],
  },
  iptm: {
    intro:
      "Inspección, prueba y mantenimiento periódicos conforme a NFPA y lineamientos locales, con reporte auditable.",
    bullets: [
      "Rondas mensuales, trimestrales y anuales",
      "Pruebas funcionales y recarga de extintores",
      "Registro digital y trazabilidad para auditoría",
      "Plan de mejora y correctivos",
    ],
  },
  diseno: {
    intro:
      "Ingeniería de detalle y diseño de soluciones a la medida con criterios de desempeño y costo-eficiencia.",
    bullets: [
      "Cálculos hidráulicos y memoria de diseño",
      "Selección de agentes y equipos",
      "Planos, isométricos y listas de materiales",
      "Acompañamiento en permisos y revisiones",
    ],
  },
  consultoria: {
    intro:
      "Diagnósticos, auditorías, gestión de riesgos y cumplimiento para operaciones nuevas y existentes.",
    bullets: [
      "Matrices de riesgo y gap analysis",
      "Programas de mejora continua",
      "Capacitaciones y simulacros",
      "Acompañamiento a inspecciones externas",
    ],
  },
  rociadores: {
    intro:
      "Soluciones de rociadores automáticos para protección de estructuras y almacenamiento.",
    bullets: [
      "Húmedos, secos, preacción y diluvio",
      "Selección por riesgo y densidad de descarga",
      "Bombas contra incendio y tanques",
      "Pruebas de aceptación y mantenimiento",
    ],
  },
  polvos: {
    intro:
      "Protección contra polvos combustibles y explosiones, con supresión y alivio de presión.",
    bullets: [
      "Análisis de riesgo de polvo combustible",
      "Supresión, venteo y aislamiento",
      "Monitoreo y mantenimiento",
      "Cumplimiento de estándares aplicables",
    ],
  },
  co2: {
    intro:
      "Sistemas de supresión por CO₂ para riesgos especiales donde se requiere agente limpio sin residuos.",
    bullets: [
      "Inundación total y aplicación local",
      "Cálculo de concentración y tiempos",
      "Interlocks y seguridad de ocupantes",
      "Pruebas y documentación completa",
    ],
  },
  microespacios: {
    intro:
      "Protección específica para microespacios como tableros, racks y gabinetes eléctricos.",
    bullets: [
      "Agentes limpios y detección puntual",
      "Instalación compacta y modular",
      "Monitoreo y alarmas integradas",
      "Mantenimiento sencillo",
    ],
  },
  sistemasinalambricos: {
    intro:
      "Sistemas de detección y alarma inalámbricos que reducen al mínimo la intervención en la infraestructura existente.",
    bullets: [
      "Comunicación por radiofrecuencia supervisada entre detectores, pulsadores, módulos y sirenas.",
      "Instalación ideal para edificios ocupados, remodelaciones y proyectos de retrofit.",
      "Supervisión continua de señal, interferencias, fallos de dispositivo y estado de baterías de larga duración.",
      "Topologías en malla o punto a multipunto, escalables e integrables con paneles direccionables y software de monitoreo.",
    ],
  },
  deteccion: {
    intro:
      "Sistemas de detección y alarma contra incendios con integración a edificios e industrias.",
    bullets: [
      "Convencional, direccionable e inteligente",
      "Detección temprana (aspiración, gases)",
      "Integración con BMS y supresión",
      "Protocolos de mantenimiento",
    ],
  },
  fugasglp: {
    intro:
      "Detección de fugas GLP con alarmas, cortes y ventilación para control de riesgos.",
    bullets: [
      "Sensores calibrables y controladores",
      "Actuación automática de válvulas",
      "Alarmas audibles y visuales",
      "Pruebas periódicas y bitácoras",
    ],
  },
  cocinas: {
    intro:
      "Sistemas automáticos para cocinas comerciales, con extinción sobre campanas y ductos.",
    bullets: [
      "Agente específico para grasas",
      "Activación térmica y manual",
      "Cortes eléctricos y de gas",
      "Cumplimiento y certificaciones",
    ],
  },
};

/* ====== helpers ====== */
function capitalizeFirst(str = "") {
  return str ? str.charAt(0).toUpperCase() + str.slice(1) : "";
}

/* ====== Carga de imágenes ====== */
const files = import.meta.glob("../assets/servicios/**/*.{jpg,jpeg,png,webp}", {
  eager: true,
  import: "default",
});

function buildItems() {
  const items = [];
  for (const path in files) {
    const src = files[path];
    const p = path.toLowerCase().replaceAll("\\", "/");

    const grupo = p.includes("/productos/")
      ? "productos"
      : p.includes("/sistemas/")
      ? "sistemas"
      : p.includes("/servicios/")
      ? "servicios"
      : "servicios";

    const subkeys = [
      "suministro",
      "senalizacion",
      "espumas",
      "respuesta",
      "instalacion",
      "iptm",
      "diseno",
      "consultoria",
      "rociadores",
      "polvos",
      "co2",
      "microespacios",
      "deteccion",
      "fugasglp",
      "cocinas",
      "sistemasinalambricos",
    ];
    const sub = subkeys.find((sk) => p.includes(`/${sk}/`)) || "instalacion";

    const folder = p.substring(0, p.lastIndexOf("/"));
    items.push({ src, grupo, sub, folder, path: p });
  }
  return items.sort(() => Math.random() - 0.5);
}

export default function Servicios() {
  const allItems = useMemo(buildItems, []);
  const [tab, setTab] = useState("todos"); // TODOS por defecto
  const [sub, setSub] = useState("");

  // Carrusel "Todos"
  const [page, setPage] = useState(0);
  const PER_PAGE = 4;

  // Lightbox
  const [open, setOpen] = useState(false);
  const [lightbox, setLightbox] = useState({
    images: [],
    idx: 0,
    grupo: "productos",
    sub: "",
    folder: "",
  });

  // Altura del nav para NO cubrirlo
  const [navTop, setNavTop] = useState(0);
  useEffect(() => {
    function computeNav() {
      if (typeof document === "undefined") return;
      const nav =
        document.querySelector("nav") ||
        document.querySelector("header") ||
        document.querySelector(".navbar") ||
        null;
      setNavTop(nav ? nav.offsetHeight : 0);
    }
    computeNav();
    window.addEventListener("resize", computeNav);
    return () => window.removeEventListener("resize", computeNav);
  }, []);

  // ?cat=
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const q = (sp.get("cat") || "").toLowerCase();
    if (!q) return;
    const resolved = ALIAS[q] || q;

    const inProductos = SUBS.productos.find((s) => s.key === resolved);
    const inServicios = SUBS.servicios.find((s) => s.key === resolved);
    const inSistemas = SUBS.sistemas.find((s) => s.key === resolved);

    if (inProductos) {
      setTab("productos");
      setSub(inProductos.key);
    } else if (inServicios) {
      setTab("servicios");
      setSub(inServicios.key);
    } else if (inSistemas) {
      setTab("sistemas");
      setSub(inSistemas.key);
    }
  }, []);

  // Bloquear scroll del body
  useEffect(() => {
    if (typeof document === "undefined") return;
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      if (typeof document === "undefined") return;
      document.body.style.overflow = "";
    };
  }, [open]);

  // Reset página cuando cambian tab o sub
  useEffect(() => {
    setPage(0);
  }, [tab, sub]);

  // Teclado lightbox
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, lightbox]);

  // Tabs: click de nuevo limpia
  function handleTabClick(nextTab) {
    setSub("");
    setTab((current) => (current === nextTab ? "" : nextTab));
  }

  const isTodos = tab === "todos";

  // Si tab = "todos" no hay subtabs
  const subsForTab = tab && !isTodos ? SUBS[tab] : [];

  // Base de items por tab
  let base = [];
  if (isTodos) {
    base = allItems;
  } else if (tab) {
    base = allItems.filter((i) => i.grupo === tab && (!sub || i.sub === sub));
  }

  const totalPages = isTodos ? Math.max(1, Math.ceil(base.length / PER_PAGE)) : 1;

  // Visible: carrusel de 4 solo en "Todos"
  const visible = isTodos
    ? base.slice(page * PER_PAGE, page * PER_PAGE + PER_PAGE)
    : base;

  function openLightboxFromItem(it) {
    const sameFolder = allItems
      .filter((x) => x.folder === it.folder)
      .map((x) => ({
        src: x.src,
        alt:
          (SUBS[it.grupo].find((s) => s.key === it.sub)?.label || "Detalle") +
          " · " +
          x.path.split("/").slice(-1)[0],
      }));

    setLightbox({
      images: sameFolder,
      idx: Math.max(0, sameFolder.findIndex((x) => x.src === it.src)),
      grupo: it.grupo,
      sub: it.sub,
      folder: it.folder,
    });
    setOpen(true);
  }

  function next() {
    setLightbox((lb) => ({ ...lb, idx: (lb.idx + 1) % lb.images.length }));
  }
  function prev() {
    setLightbox((lb) => ({
      ...lb,
      idx: (lb.idx - 1 + lb.images.length) % lb.images.length,
    }));
  }

  // Navegación del carrusel "Todos"
  function goPrevPage() {
    setPage((p) => (p - 1 + totalPages) % totalPages);
  }
  function goNextPage() {
    setPage((p) => (p + 1) % totalPages);
  }

  // Título para "Abrir imagen de ..."
  const lightboxTitle =
    (SUBS[lightbox.grupo] || []).find((s) => s.key === lightbox.sub)?.label ||
    lightbox.sub ||
    "imagen";

  // Título principal de la card en el panel derecho
  const currentCardTitle = lightboxTitle;

  return (
    <>
      <section className="section">
        <div className="container">
          <h2 className="section-title center">Productos &amp; Servicios</h2>
          <div className="section-underline center" />
          <p className="lead center" style={{ marginBottom: 18 }}>
            Explora nuestras líneas de productos y servicios especializados.
          </p>

          {/* Tabs principales */}
          <div className="svc2-tabs" role="tablist" aria-label="Categorías">
            <button
              role="tab"
              aria-selected={tab === "todos"}
              className={`seg ${tab === "todos" ? "active" : ""}`}
              onClick={() => handleTabClick("todos")}
            >
              Todos
            </button>
            <button
              role="tab"
              aria-selected={tab === "productos"}
              className={`seg ${tab === "productos" ? "active" : ""}`}
              onClick={() => handleTabClick("productos")}
            >
              Productos
            </button>
            <button
              role="tab"
              aria-selected={tab === "servicios"}
              className={`seg ${tab === "servicios" ? "active" : ""}`}
              onClick={() => handleTabClick("servicios")}
            >
              Servicios
            </button>
            <button
              role="tab"
              aria-selected={tab === "sistemas"}
              className={`seg ${tab === "sistemas" ? "active" : ""}`}
              onClick={() => handleTabClick("sistemas")}
            >
              Sistemas
            </button>
          </div>

          {/* Subfiltros */}
          <div className="svc2-pills">
            {subsForTab.map((s) => (
              <button
                key={s.key}
                className={`pill ${sub === s.key ? "active" : ""}`}
                onClick={() => setSub(s.key)}
              >
                {s.label}
              </button>
            ))}
          </div>

          {/* Grid + flechas del carrusel */}
          <div
            className={`svc2-grid-wrapper${
              isTodos ? " svc2-grid-wrapper--carousel" : ""
            }`}
          >
            {isTodos && base.length > 0 && (
              <button
                type="button"
                className="svc2-carousel-arrow svc2-carousel-arrow--prev"
                onClick={goPrevPage}
                aria-label="Ver grupo anterior"
              >
                ‹
              </button>
            )}

            <div
              className={`svc2-grid${isTodos ? " svc2-grid--carousel" : ""}`}
            >
              {visible.length === 0 && (
                <div className="svc2-empty">
                  {tab
                    ? "No hay imágenes para esta sección todavía."
                    : "Selecciona una categoría para ver el catálogo."}
                </div>
              )}
              {visible.map((it, i) => {
                const subsArray =
                  tab && !isTodos ? SUBS[tab] : SUBS[it.grupo];

                const title =
                  subsArray.find((s) => s.key === (sub || it.sub))?.label ||
                  "Detalle";

                const tipo =
                  it.grupo === "productos"
                    ? "Producto"
                    : it.grupo === "servicios"
                    ? "Servicio"
                    : "Sistema";

                // Texto para el tooltip del enlace
                const tooltip = `Ver más sobre ${title}`;

                return (
                  <article key={i} className="svc2-card">
                    <img src={it.src} alt={title} loading="lazy" />
                    <div className="svc2-overlay">
                      <div className="svc2-info">
                        <h5 className="svc2-title">{title}</h5>
                        <p className="svc2-meta">{tipo}</p>
                      </div>
                      <div className="svc2-actions">
                        {/* Icono ampliar */}
                        <a
                          href={it.src}
                          target="_blank"
                          rel="noreferrer"
                          className="svc2-tt"
                          data-tooltip={`Ver imagen de ${title}`}
                          title={`Ver imagen de ${title}`}
                          aria-label={`Ver imagen de ${title}`}
                        >
                          ⤢
                        </a>
                        {/* Icono enlace/carrusel */}
                        <button
                          className="ssp-linkbtn svc2-tt"
                          data-tooltip={tooltip}
                          title={tooltip}
                          onClick={() => openLightboxFromItem(it)}
                          aria-label={tooltip}
                        >
                          🔗
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {isTodos && base.length > 0 && (
              <button
                type="button"
                className="svc2-carousel-arrow svc2-carousel-arrow--next"
                onClick={goNextPage}
                aria-label="Ver grupo siguiente"
              >
                ›
              </button>
            )}
          </div>
        </div>
      </section>

      {/* ====== LIGHTBOX DETALLE (prefijo ssp-) */}
      {open && (
        <div
          className={`ssp-lightbox ssp-${lightbox.grupo}`}
          role="dialog"
          aria-modal="true"
          style={{ top: (navTop || 0) + 35 }}
        >
          <br className="ssp-lb-br" aria-hidden="true" />
          <br className="ssp-lb-br" aria-hidden="true" />

          <header className="ssp-lb-header">
            <button className="ssp-lb-back" onClick={() => setOpen(false)}>
              ← Volver al catálogo
            </button>

            <div className="ssp-lb-crumbs">
              <span className="ssp-lb-tag">
                {capitalizeFirst(lightbox.grupo)}
              </span>
              <span className="ssp-lb-sep">/</span>
              <span className="ssp-lb-tag">
                {(SUBS[lightbox.grupo] || []).find(
                  (s) => s.key === lightbox.sub
                )?.label || lightbox.sub}
              </span>
            </div>

            <button
              className="ssp-lb-x"
              onClick={() => setOpen(false)}
              aria-label="Cerrar"
            >
              ✕
            </button>
          </header>

          <div className="ssp-lb-body">
            <div className="ssp-lb-gallery">
              <div className="ssp-lb-stage">
                <button
                  className="ssp-lb-nav prev"
                  onClick={prev}
                  aria-label="Anterior"
                >
                  ‹
                </button>
                <img
                  src={lightbox.images[lightbox.idx]?.src}
                  alt={lightbox.images[lightbox.idx]?.alt || ""}
                />
                <button
                  className="ssp-lb-nav next"
                  onClick={next}
                  aria-label="Siguiente"
                >
                  ›
                </button>
              </div>
              <div
                className="ssp-lb-dots"
                role="tablist"
                aria-label="Imágenes"
              >
                {lightbox.images.map((_, k) => (
                  <button
                    key={k}
                    role="tab"
                    aria-selected={k === lightbox.idx}
                    className={`ssp-dot ${k === lightbox.idx ? "active" : ""}`}
                    onClick={() =>
                      setLightbox((lb) => ({ ...lb, idx: k }))
                    }
                    title={`Imagen ${k + 1}`}
                  />
                ))}
              </div>
            </div>

            <aside className="ssp-lb-info">
              {/* Título de la card en vez de "Project information" */}
              <h3 className="ssp-lb-title">{currentCardTitle}</h3>

              <h4 className="ssp-lb-subtitle">Presentación</h4>
              <p className="ssp-lb-intro">
                {SUB_INFO[lightbox.sub]?.intro ||
                  "Catálogo visual y descripción técnica del recurso seleccionado."}
              </p>
              <ul className="ssp-lb-list">
                {(SUB_INFO[lightbox.sub]?.bullets || []).map((b, i) => (
                  <li key={i}>{b}</li>
                ))}
              </ul>

              {/* Botón solo para productos: ir a la tienda */}
              {lightbox.grupo === "productos" && (
                <a href="/tienda" className="ssp-lb-cta">
                  Ir a la tienda
                </a>
              )}

              <button
                className="ssp-lb-back mobile"
                onClick={() => setOpen(false)}
              >
                ← Volver al catálogo
              </button>
            </aside>
          </div>
        </div>
      )}

      <section className="section">
        <div className="container">
          <h2 className="section-title center">Nuestras certificaciones</h2>
          <div className="section-underline center" />
          <p className="lead center" style={{ marginBottom: 28 }}>
            Cumplimos estándares internacionales y mejores prácticas locales.
          </p>
        </div>
        <CertsCarousel />
      </section>
    </>
  );
}

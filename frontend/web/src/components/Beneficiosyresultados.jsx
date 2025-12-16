// src/pages/Resultados.jsx  
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import CertsCarousel from "./CertsCarousel";

import mascota from "../assets/Imagen-para-beneficios-de-nuestro-servicios.png";
import imgProtege from "../assets/protegemossuvidaysupatrimonio.png";
import imgNormativa from "../assets/Cumplimos-normativa.png";
import imgEscalable from "../assets/escalable-e-integrable.png";

// ===== Config API =====
const API = import.meta.env.VITE_API_URL || "http://localhost:4000";
const token = () => localStorage.getItem("token");

async function apiGet(url) {
  const res = await fetch(`${API}${url}`, {
    headers: token() ? { Authorization: `Bearer ${token()}` } : {},
  });
  if (!res.ok) throw new Error(await res.text().catch(() => res.statusText));
  return res.json();
}

/* ====== Carga de imágenes por carpeta CASOS DE ÉXITO ======
   Estructura esperada en /src/assets:

   assets/casosdeexito/Casona Santa Rosa/*
   assets/casosdeexito/Henkel 2013/*
   assets/casosdeexito/ICE CO2/*
*/

// IDs internos para filtros
const CASE_LABELS = {
  "ice-co2": "ICE CO2",
  "casona-santa-rosa": "Casona Santa Rosa",
  "henkel-2013": "Henkel 2013",
};

// Texto de cada caso de éxito
const CASE_META = {
  "casona-santa-rosa": {
    title: "Casona Santa Rosa · Protección integral en complejo histórico",
    description:
      "Proyecto en la Casona Santa Rosa, donde se reforzó la protección contra incendio de un edificio patrimonial y sus áreas de servicio. Se integraron sistemas de detección, extintores, señalización y rutas de evacuación, cuidando la arquitectura original. El alcance incluyó levantamiento en sitio, diseño bajo NFPA, instalación, pruebas funcionales y entrega de planos, memorias y manuales para entes reguladores.",
    tags: ["Edificio patrimonial", "Detección", "Señalización"],
  },
  "henkel-2013": {
    title: "Henkel 2013 · Planta industrial",
    description:
      "Diseño y ejecución de un sistema integral de protección contra incendio en planta industrial de Henkel. Incluyó redes de hidrantes, rociadores, sistemas de espuma y señalización, bajo lineamientos NFPA y políticas internas de seguridad del cliente. Se mejoró la cobertura de riesgo y se estandarizaron los procedimientos de atención de emergencias.",
    tags: ["Planta industrial", "Espuma", "Hidrantes"],
  },
  "ice-co2": {
    title: "ICE CO2 · Protección de áreas críticas con CO₂",
    description:
      "Implementación y puesta en marcha de un sistema de supresión con CO₂ para áreas críticas del ICE. Se protegieron salas eléctricas y equipos sensibles con disparo automático y manual, integración con detección, enclavamientos de seguridad y procedimientos de evacuación. El proyecto incluyó ingeniería de detalle, instalación, puesta en servicio y capacitación al personal operativo.",
    tags: ["CO₂", "Cuartos eléctricos", "Supresión"],
  },
};

const files = import.meta.glob(
  "../assets/casosdeexito/**/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}",
  {
    eager: true,
    import: "default",
  }
);

// Mapea cualquier string (ruta, grupo, nombre) a uno de los IDs de CASE_LABELS
function resolveGrupoId(source = "") {
  const s = source.toString().toLowerCase();
  if (s.includes("ice")) return "ice-co2";
  if (s.includes("casona")) return "casona-santa-rosa";
  if (s.includes("henkel")) return "henkel-2013";
  return "ice-co2";
}

function buildItemsFromAssets() {
  const items = [];

  for (const path in files) {
    const src = files[path];
    const p = path.toLowerCase().replaceAll("\\", "/");

    const grupo = resolveGrupoId(p);
    const meta = CASE_META[grupo];

    items.push({
      id: path,
      src,
      grupo,
      sub: grupo,
      title: meta?.title || "Proyecto",
      description: meta?.description,
      tags: meta?.tags,
    });
  }

  return items;
}

// Normaliza lo que venga del backend a {id, src, grupo, sub, title, description, tags}
function normalizeFromAPI(raw, i = 0) {
  const src =
    raw.imageUrl || raw.image_url || raw.img || raw.url || raw.src || "";

  const grupo = resolveGrupoId(
    raw.grupo || raw.group || raw.category || raw.slug || raw.name || ""
  );

  const sub =
    (raw.sub || raw.subcategoria || raw.subcategory || grupo)
      .toString()
      .toLowerCase();

  const meta = CASE_META[grupo];

  const title =
    raw.title ||
    raw.titulo ||
    raw.name ||
    meta?.title ||
    `Proyecto ${i + 1}`;

  const description =
    raw.description ||
    raw.descripcion ||
    meta?.description ||
    "Instalación y puesta en marcha con documentación técnica y pruebas funcionales.";

  const tagsRaw = Array.isArray(raw.tags)
    ? raw.tags
    : typeof raw.tags === "string"
    ? raw.tags.split(",").map((t) => t.trim()).filter(Boolean)
    : [];

  const tags = tagsRaw.length ? tagsRaw : meta?.tags || ["NFPA"];

  return {
    id: raw.id ?? `${grupo}-${sub}-${i}`,
    src,
    grupo,
    sub,
    title,
    description,
    tags,
  };
}

// Orden de filtros: ICE primero como caso principal
const CATS = ["ice-co2", "casona-santa-rosa", "henkel-2013"];

const KPIS = [
  { value: "450+", label: "Proyectos ejecutados" },
  { value: "NFPA", label: "Estándar de diseño e instalación" },
  { value: "< 24h", label: "Tiempo promedio de respuesta" },
  { value: "98%", label: "Satisfacción de clientes" },
];

const TAGS_POOL = [
  "Detección",
  "Supresión",
  "Mantenimiento",
  "Inspección",
  "Señalización",
  "Hidrantes",
  "Extintores",
];

// ====== VIDEOS (IDs reales) ======
const YT1 = "aghZM0YeQHw";    // Casona Santa Rosa
const YT2 = "xHx9jgRZKuM";    // Video general
const YT3 = "XWQrGT-UxGw";    // Short: sensor / producto

// ====== BENEFICIOS (antes en otro archivo) ======
const BENEFICIOS = [
  {
    titulo: "Disponibilidad sostenida del sistema",
    texto:
      "Mantenimientos planificados que prolongan la vida útil y el desempeño.",
  },
  {
    titulo: "Visibilidad y control",
    texto:
      "Registros y trazabilidad técnica para dar seguimiento a cada intervención.",
  },
  {
    titulo: "Adaptación al negocio",
    texto:
      "Soluciones calibradas al nivel de riesgo y a los procesos de su operación.",
  },
  {
    titulo: "Tranquilidad directiva",
    texto:
      "Decisiones basadas en criterios técnicos y normativa NFPA aplicada correctamente.",
  },
  {
    titulo: "Retorno de inversión claro",
    texto:
      "Menos siniestros, menos reposiciones y menores costos ocultos.",
  },
];

const WHY = [
  {
    t: "Protege vidas y patrimonio",
    d: "Respuesta oportuna, mitigación de daños y continuidad del negocio.",
    img: imgProtege,
  },
  {
    t: "Cumple normas y auditorías",
    d: "Diseños y documentación alineados a NFPA y mejores prácticas.",
    img: imgNormativa,
  },
  {
    t: "Escalable e integrable",
    d: "Soluciones que crecen contigo e integran detección, alarma y supresión.",
    img: imgEscalable,
  },
];

export default function Resultados() {
  // Estado del acordeón de BENEFICIOS
  const [open, setOpen] = useState(0);

  // Estado de CASOS DE ÉXITO
  const assetsFallback = useMemo(buildItemsFromAssets, []);
  const [items, setItems] = useState(assetsFallback);
  const [active, setActive] = useState("ice-co2"); // ICE como principal
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        const data = await apiGet("/resultados"); // ajusta a tu endpoint real
        const normalized = Array.isArray(data)
          ? data.map((r, i) => normalizeFromAPI(r, i)).filter((n) => !!n.src)
          : [];

        if (mounted && normalized.length) {
          setItems(normalized);
        }
      } catch {
        // fallback silencioso con assets locales
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  const filtered = useMemo(() => {
    if (active === "todos") return items;
    return items.filter((i) => i.grupo === active);
  }, [items, active]);

  const cases = filtered.slice(0, 6);
  const baseCases = loading ? assetsFallback.slice(0, 6) : cases;
  const firstRow = baseCases.slice(0, 3);
  const secondRow = baseCases.slice(3, 6);

  return (
    <>
      {/* ===================================================== */}
      {/*                 SECCIÓN BENEFICIOS                   */}
      {/* ===================================================== */}
      <section className="section">
        <div className="container">
          <h2 className="section-title center">Beneficios de nuestro servicio</h2>
          <div className="section-underline center" />
          <p className="section-subtitle center" style={{ marginBottom: 24 }}>
            Soluciones integrales en protección contra incendios que garantizan seguridad,
            cumplimiento y continuidad operativa.
          </p>

          <div className="benefits-grid">
            {/* IZQUIERDA: ACORDEÓN */}
            <div className="acc">
              {BENEFICIOS.map((b, i) => {
                const isOpen = open === i;
                return (
                  <article
                    key={i}
                    className={`acc-item ${isOpen ? "open" : ""}`}
                    onClick={() => setOpen(isOpen ? -1 : i)}
                  >
                    <header className="acc-head">
                      <span className="acc-num">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <h4 className="acc-title">{b.titulo}</h4>
                      <span className="acc-chevron">{isOpen ? "▾" : "▸"}</span>
                    </header>
                    <div className="acc-body">
                      <p className="acc-text">{b.texto}</p>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* DERECHA: ILUSTRACIÓN */}
            <div className="benefits-illus">
              <img src={mascota} alt="Ilustración de beneficios" />
            </div>
          </div>
        </div>
      </section>

      {/* ¿POR QUÉ UN SISTEMA...? */}
      <section className="section">
        <div className="container">
          <h2 className="section-title center">¿Por qué un sistema contra incendios?</h2>
          <div className="section-underline center" />
          <p className="section-subtitle center" style={{ marginBottom: 26 }}>
            Implementar un sistema correctamente diseñado y mantenido protege a las
            personas, resguarda activos y asegura continuidad del negocio.
          </p>

          <div className="why-grid">
            {WHY.map((w, i) => (
              <div key={i} className="why-card">
                <div className="why-pic">
                  <img src={w.img} alt={w.t} className="why-pic-img" />
                </div>
                <h4 className="why-title">{w.t}</h4>
                <p className="why-text">{w.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* VIDEOS */}
      <section className="section">
        <div className="container">
          <h2 className="section-title center">Más de 20 años de experiencia</h2>
          <div className="section-underline center" />
          <p className="section-subtitle center" style={{ marginBottom: 18 }}>
            que respaldan nuestro trabajo
          </p>

          <div className="videos-grid">
            <div className="video">
              <iframe
                src={`https://www.youtube.com/embed/${YT1}?rel=0&modestbranding=1`}
                title="Casona Santa Rosa · Sistema contra incendios"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
            <div className="video">
              <iframe
                src={`https://www.youtube.com/embed/${YT3}?rel=0&modestbranding=1`}
                title="Sensor de humos por batería"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================== */}
      {/*                 SECCIÓN RESULTADOS                   */}
      {/* ===================================================== */}

      {/* HERO RESULTADOS */}
      <section className="ce-section">
        <div className="ce-container">
          <h2 className="section-title center">Resultados</h2>
          <div className="section-underline center" />
          <p className="section-subtitle center" style={{ marginBottom: 24 }}>
            Proyectos ejecutados con estándares <strong>NFPA</strong>, tiempos de
            respuesta definidos y documentación completa para auditorías. Aquí te
            mostramos una selección de trabajos y métricas.
          </p>

          {/* KPIs */}
          <div className="ce-res-kpis">
            {KPIS.map((k, i) => (
              <div key={i} className="ce-res-kpi">
                <strong>{k.value}</strong>
                <span>{k.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CASOS DE ÉXITO */}
      <section className="ce-section" style={{ paddingTop: 20 }}>
        <div className="ce-container">
          <h2 className="section-title center">Casos de éxito</h2>
          <div className="section-underline center" />
          <p className="section-subtitle center" style={{ marginBottom: 28 }}>
            Selección de proyectos donde combinamos <b>ingeniería</b>,{" "}
            <b>tecnología</b> y <b>mantenimiento</b> para garantizar continuidad
            operativa.
          </p>

          {/* Filtros por caso */}
          <div className="ce-res-filters" role="tablist" aria-label="Casos de éxito">
            {CATS.map((c) => (
              <button
                key={c}
                role="tab"
                aria-selected={active === c}
                className={`ce-pill ${active === c ? "ce-active" : ""}`}
                onClick={() => setActive(c)}
              >
                {CASE_LABELS[c] || c}
              </button>
            ))}
            <button
              role="tab"
              aria-selected={active === "todos"}
              className={`ce-pill ${active === "todos" ? "ce-active" : ""}`}
              onClick={() => setActive("todos")}
            >
              todos
            </button>
          </div>

          <div className="ce-res-cases">
            {firstRow.map((c, i) => (
              <div key={c.id ?? i} className="ce-res-case">
                <div
                  className="ce-thumb"
                  style={{ backgroundImage: `url(${c.src})` }}
                />
                <div className="ce-body">
                  <h5>{c.title || `Implementación integral #${i + 1}`}</h5>
                  <p className="ce-res-case-text">
                    {c.description ||
                      "Diseño, suministro, instalación y pruebas bajo norma NFPA. Se redujeron tiempos de respuesta y se documentó todo el proceso (planos, memorias, manuales)."}
                  </p>
                  <div className="ce-res-tags" style={{ marginTop: 8 }}>
                    {(c.tags?.length ? c.tags : TAGS_POOL.slice(i, i + 3)).map(
                      (t, idx2) => (
                        <span key={`${t}-${idx2}`} className="ce-res-tag">
                          {t}
                        </span>
                      )
                    )}
                  </div>
                </div>
              </div>
            ))}

            {secondRow.map((c, i) => (
              <div key={`b-${c.id ?? i}`} className="ce-res-case">
                <div
                  className="ce-thumb"
                  style={{ backgroundImage: `url(${c.src})` }}
                />
                <div className="ce-body">
                  <h5>{c.title || `Optimización y mantenimiento #${i + 4}`}</h5>
                  <p className="ce-res-case-text">
                    {c.description ||
                      "Programa preventivo/correctivo, inspecciones y reporte de hallazgos. Disponibilidad del sistema por encima del 99%."}
                  </p>
                  <div className="ce-res-tags" style={{ marginTop: 8 }}>
                    {(c.tags?.length
                      ? c.tags
                      : TAGS_POOL.slice(i + 2, i + 5)
                    ).map((t, idx2) => (
                      <span key={`${t}-${idx2}`} className="ce-res-tag">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CLIENTES / CERTIFICACIONES */}
      <section className="ce-section">
        <div className="ce-container">
          <h2 className="section-title center">Certificaciones</h2>
          <div className="section-underline center" />
          <p className="section-subtitle center" style={{ marginBottom: 28 }}>
            Respaldados por certificaciones y experiencia.
          </p>
        </div>
        <CertsCarousel />
      </section>

      {/* CTA: Ver nuestros servicios */}
      <section className="ce-section ce-cta-services">
        <div className="ce-container">
          <div className="ce-cta-card">
            <div className="ce-cta-copy">
              <h3 className="ce-cta-title">¿Quieres ver todo lo que hacemos?</h3>
              <p className="ce-cta-text">
                Explora productos, servicios y sistemas, con galerías, subcategorías y
                ejemplos reales. Fácil, claro y con todo el detalle que tus auditorías
                aman.
              </p>
            </div>
            <div className="ce-cta-actions">
              <Link
                to="/servicios"
                className="ce-cta-button"
                aria-label="Ver nuestros servicios"
              >
                Ver nuestros servicios
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="ce-section" style={{ paddingTop: 0 }}>
        <div className="ce-container"></div>
      </section>
    </>
  );
}

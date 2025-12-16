import { useState } from "react";
import mascota from "../assets/Imagen-para-beneficios-de-nuestro-servicios.png"; // cámbiala si usas otra ilustración

const YT1 = "R7jd6Bo5Wok"; 
const YT2 = "R7jd6Bo5Wok"; 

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
  },
  {
    t: "Cumple normas y auditorías",
    d: "Diseños y documentación alineados a NFPA y mejores prácticas.",
  },
  {
    t: "Escalable e integrable",
    d: "Soluciones que crecen contigo e integran detección, alarma y supresión.",
  },
];

export default function Beneficios() {
  const [open, setOpen] = useState(0); // ✅ agregado: controla el acordeón

  return (
    <>
      {/* ======= HERO ======= */}
      <section className="section">
        <div className="container">
          <h2 className="section-title center">Beneficios de nuestro servicio</h2>
          <div className="section-underline center" />
          <p className="lead center" style={{ marginBottom: 24 }}>
            Soluciones integrales en protección contra incendios que garantizan seguridad,
            cumplimiento y continuidad operativa.
          </p>

          <div className="benefits-grid">
            {/* ===== IZQUIERDA: ACORDEÓN ===== */}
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
                      <span className="acc-num">{String(i + 1).padStart(2, "0")}</span>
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

            {/* ===== DERECHA: ILUSTRACIÓN ===== */}
            <div className="benefits-illus">
              <img src={mascota} alt="Ilustración de beneficios" />
            </div>
          </div>
        </div>
      </section>

      {/* ======= ¿POR QUÉ UN SISTEMA...? ======= */}
      <section className="section">
        <div className="container">
          <h2 className="section-title center">¿Por qué un sistema contra incendios?</h2>
          <div className="section-underline center" />
          <p className="lead center" style={{ marginBottom: 26 }}>
            Implementar un sistema correctamente diseñado y mantenido protege a las
            personas, resguarda activos y asegura continuidad del negocio.
          </p>

          <div className="why-grid">
            {WHY.map((w, i) => (
              <div key={i} className="why-card">
                <div className="why-pic" />
                <h4 className="why-title">{w.t}</h4>
                <p className="why-text">{w.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ======= VIDEOS ======= */}
      <section className="section">
        <div className="container">
          <h2 className="section-title center">Más de 20 años de experiencia</h2>
          <div className="section-underline center" />
          <p className="lead center" style={{ marginBottom: 18 }}>
            que respaldan nuestro trabajo
          </p>

          <div className="videos-grid">
            <div className="video">
              <iframe
                src={`https://www.youtube.com/embed/${YT1}?rel=0&modestbranding=1`}
                title="Video 1"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
            <div className="video">
              <iframe
                src={`https://www.youtube.com/embed/${YT2}?rel=0&modestbranding=1`}
                title="Video 2"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      </section>

      {}

    </>
  );
}

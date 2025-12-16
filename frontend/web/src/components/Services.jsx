// src/components/Services.jsx
import catalogoPDF from "../assets/Catalogo_servicios_Fire_Systems_SA.pdf?url";

import asesoramientoImg from "../assets/Asesoramiento.png";
import disenoImg from "../assets/diseno.png";
import instalacionImg from "../assets/instalacion.png";
import mantenimientoImg from "../assets/Mantenimiento.png";

export default function Services() {
  const items = [
    {
      img: asesoramientoImg,
      title: "Asesoramiento",
      text: "Evaluación de riesgos y normativa vigente para definir soluciones técnicas óptimas y rentables.",
    },
    {
      img: disenoImg,
      title: "Diseño",
      text: "Ingeniería detallada, cálculos, planos y especificaciones conforme NFPA y legislación aplicable.",
    },
    {
      img: instalacionImg,
      title: "Instalación",
      text: "Puesta en marcha y ejecución certificada, control de calidad, pruebas integrales y entrega documentada.",
    },
    {
      img: mantenimientoImg,
      title: "Mantenimiento",
      text: "Programas preventivos y correctivos: inspección, prueba y servicio para garantizar su funcionamiento correcto.",
    },
  ];

  const goToServicesPage = () => {
    // change this path if your services route is different
    window.location.href = "/servicios";
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      goToServicesPage();
    }
  };

  return (
    <section id="servicios" className="section center">
      <h2 className="section-title center">Servicios</h2>
      <div className="section-underline center" />
      <p className="section-subtitle">
        Soluciones integrales en protección contra incendios.
      </p>

      <div className="cards">
        {items.map((it, i) => (
          <article
            className="card service-card"
            key={i}
            tabIndex={0}
            onClick={goToServicesPage}
            onKeyDown={handleKeyDown}
            data-tooltip={`Ver más sobre ${it.title}`}
          >
            <div className="card-icon" aria-hidden>
              <img
                src={it.img}
                alt={it.title}
                className="icon-chip"
                loading="lazy"
              />
            </div>
            <h3>{it.title}</h3>
            <p>{it.text}</p>
          </article>
        ))}
      </div>

      <div style={{ textAlign: "center", marginTop: 32 }}>
        <a
          href={catalogoPDF}
          download="Catalogo_servicios_Fire_Systems_SA.pdf"
          className="btn-lg"
          rel="noopener"
        >
          Descargar catálogo
        </a>
      </div>
    </section>
  );
}

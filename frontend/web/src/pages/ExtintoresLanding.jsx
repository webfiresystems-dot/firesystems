// ExtintoresLanding.jsx
import { NavLink, useNavigate } from "react-router-dom";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, EffectFade, Pagination } from "swiper/modules";
import "swiper/css";
import "swiper/css/effect-fade";
import "swiper/css/pagination";

import hero1 from "../assets/hero1.jpg";
import hero2 from "../assets/hero2.jpg";
import hero3 from "../assets/hero3.jpg";
import mascota from "../assets/Logo-PYMES-y-logo-20-años.png";
import CertsCarousel from "../components/CertsCarousel";
import carro_quemandose from "../assets/carro_quemandose.jpg";

// New images for the service cards
import instalacionLand from "../assets/instalacionland.png";
import recargaLand from "../assets/recargaland.png";
import mantenimientoLand from "../assets/mantenimientoland.png";

const slides = [
  {
    bg: hero1,
    title: (
      <>
        Instalación y recarga <br />
        profesional de extintores
      </>
    ),
    sub: "Cumplimos normas y dejamos trazabilidad para auditorías.",
  },
  {
    bg: hero2,
    title: (
      <>
        Mantenimiento y <br />
        pruebas certificadas
      </>
    ),
    sub: "Protocolos claros, documentación y continuidad operativa.",
  },
  {
    bg: hero3,
    title: (
      <>
        Asesoría experta <br />
        para cada industria
      </>
    ),
    sub: "20+ años de experiencia respaldan nuestro trabajo.",
  },
];

export default function ExtintoresLanding() {
  const navigate = useNavigate();

  const goToServicesPage = () => {
    // ajusta la ruta si tu página de servicios usa otro path
    navigate("/servicios");
  };

  const handleCardKeyDown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      goToServicesPage();
    }
  };

  return (
    <main className="fx-shell">
      {/* HERO */}
      <section className="fx-hero">
        <div className="fx-hero-bg">
          <Swiper
            modules={[Autoplay, EffectFade, Pagination]}
            effect="fade"
            loop
            autoplay={{ delay: 4500, disableOnInteraction: false }}
            pagination={{ clickable: true }}
            className="fx-swiper"
          >
            {slides.map((s, i) => (
              <SwiperSlide key={i}>
                <div
                  className="fx-bg"
                  style={{ backgroundImage: `url(${s.bg})` }}
                />
                <div className="fx-vignette" />
                <div className="container fx-hero-content">
                  <div className="fx-hero-left">
                    <h1 className="fx-hero-title">{s.title}</h1>
                    <p className="fx-hero-sub">{s.sub}</p>

                    <div className="fx-hero-ctas">
                      {/* a /contacto */}
                      <NavLink to="/contacto" className="fx-btn fx-btn-main">
                        Cotizar extintores
                      </NavLink>
                      {/* a /resultados */}
                      <NavLink to="/resultados" className="fx-btn fx-btn-ghost">
                        Conocer más
                      </NavLink>
                    </div>

                    <ul className="fx-badges">
                      <li>
                        <strong>20+</strong>
                        <span>Años de experiencia</span>
                      </li>
                      <li>
                        <strong>480+</strong>
                        <span>Clientes</span>
                      </li>
                      <li>
                        <strong>NFPA</strong>
                        <span>Estándar de diseño</span>
                      </li>
                    </ul>
                  </div>
                </div>
              </SwiperSlide>
            ))}
          </Swiper>

          {/* Burbujas decorativas */}
          <span className="fx-bubble big" />
          <span className="fx-bubble small" />
        </div>

        {/* Mascota */}
        <img className="fx-mascota" src={mascota} alt="Mascota" />
      </section>

      {/* TRUST / CERTIFICACIONES */}
      <CertsCarousel />

      {/* ======= AVISO DE ACCESO A FUNCIONES ======= */}
      <section className="fx-login-hint">
        <div className="container fx-login-inner">
          <div className="fx-badge-mini" aria-hidden></div>
          <h2 className="fx-login-title">
            Para ver las <strong>funciones de Extintores</strong>:
          </h2>
          <ol className="fx-login-steps">
            <li>
              <span>1</span> Inicia sesión en tu cuenta.
            </li>
            <li>
              <span>2</span> Presiona Extintores otra vez o presiona boton Extintores a continuación.
            </li>
            <li>
              <span>3</span> Se desplegarán las funciones disponibles.
            </li>
          </ol>
          <div className="fx-login-cta">
            <a className="fx-login-btn fx-login-btn--solid" href="/login">
              Iniciar sesión
            </a>
            <a
              className="fx-login-btn fx-login-btn--ghost"
              href="/extintores"
            >
              Extintores
            </a>
          </div>
        </div>
      </section>

      {/* TITULAR + 3 TARJETAS */}
      <section id="info" className="fx-services">
        <div className="container">
          <header className="fx-services-head">
            <h2 className="fx-brand-title">
              FIRE EXTINTORES{" "}
              <small>• Instalación y recarga profesional</small>
            </h2>
          </header>

          <div className="fx-card-grid">
            <article
              className="fx-card fx-card--extintor"
              tabIndex={0}
              onClick={goToServicesPage}
              onKeyDown={handleCardKeyDown}
              data-tooltip="Ver más sobre instalación"
            >
              <div className="fx-card-media">
                <img
                  src={instalacionLand}
                  alt="Instalación de extintores"
                  loading="lazy"
                />
              </div>
              <div className="fx-card-body">
                <h3>Instalación de extintores</h3>
                <p>
                  Ubicación, fijación y señalización conforme al riesgo y aforo,
                  asegurando accesibilidad, altura correcta y registro de
                  control.
                </p>
              </div>
            </article>

            <article
              className="fx-card fx-card--extintor"
              tabIndex={0}
              onClick={goToServicesPage}
              onKeyDown={handleCardKeyDown}
              data-tooltip="Ver más sobre recarga"
            >
              <div className="fx-card-media">
                <img
                  src={recargaLand}
                  alt="Recarga de extintores"
                  loading="lazy"
                />
              </div>
              <div className="fx-card-body">
                <h3>Recarga de extintores</h3>
                <p>
                  Desarme, limpieza, reemplazo de piezas, llenado con agente
                  certificado, presurización y prueba; entrega con sello y
                  trazabilidad.
                </p>
              </div>
            </article>

            <article
              className="fx-card fx-card--extintor"
              tabIndex={0}
              onClick={goToServicesPage}
              onKeyDown={handleCardKeyDown}
              data-tooltip="Ver más sobre mantenimiento"
            >
              <div className="fx-card-media">
                <img
                  src={mantenimientoLand}
                  alt="Mantenimiento de extintores"
                  loading="lazy"
                />
              </div>
              <div className="fx-card-body">
                <h3>Mantenimiento de extintores</h3>
                <p>
                  Inspecciones periódicas, corrección de hallazgos y pruebas
                  requeridas para garantizar operatividad y cumplimiento
                  normativo continuo.
                </p>
              </div>
            </article>
          </div>

          <p className="fx-paragraph">
            Diseñamos, instalamos y mantenemos extintores cumpliendo normativa
            NFPA y mejores prácticas locales. Garantizamos continuidad
            operativa, soporte y trazabilidad total para auditorías.
          </p>
        </div>
      </section>

      {/* CTA “Recibir asesoramiento” -> /contacto */}
      <section className="fx-cta">
        <div className="container">
          <NavLink className="fx-cta-pill" to="/contacto">
            Recibir asesoramiento
          </NavLink>
        </div>
      </section>

      {/* BANNER “Extintores para vehículos” -> /tienda */}
      <NavLink
        to="/tienda"
        className="fx-veh-banner"
        style={{ color: "inherit", textDecoration: "none", display: "block" }}
        aria-label="Extintores para vehículos"
      >
        <div
          className="fx-veh-bg"
          style={{ backgroundImage: `url(${carro_quemandose})` }}
        />
        <div className="fx-veh-overlay" />
        <div className="container fx-veh-content">
          <h3 className="fx-veh-title">Extintores para vehículos</h3>
        </div>
      </NavLink>
    </main>
  );
}

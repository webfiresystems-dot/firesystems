import { NavLink } from "react-router-dom";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Pagination, EffectFade } from "swiper/modules";
import "swiper/css";
import "swiper/css/pagination";
import "swiper/css/effect-fade";

import hero1 from "../assets/hero1.jpg";
import hero2 from "../assets/hero2.jpg";
import hero3 from "../assets/hero3.jpg";
import mascota from "../assets/Logo-PYMES-y-logo-20-años.png";

const slides = [
  {
    bg: hero1,
    title: <>Protegemos <span>su vida</span> y su <span>patrimonio</span></>,
    text: "Diseño, instalación e inspección con estándares internacionales.",
    cta: "/contacto#cotizar",
  },
  {
    bg: hero2,
    title: <>Soluciones <span>integrales</span> contra incendios</>,
    text: "Planes preventivos y correctivos para mantener todo operativo.",
    cta: "/contacto#cotizar",
  },
  {
    bg: hero3,
    title: <>Respuesta <span>rápida</span> y cumplimiento <span>NFPA</span></>,
    text: "Protocolos claros y documentación al día para auditorías.",
    cta: "/contacto#cotizar",
  },
];

export default function HeroCarousel() {
  return (
    <section className="hero-pro" id="home">
      {/* Preload LCP */}
      <img className="hero-preload" src={slides[0].bg} alt="" aria-hidden fetchpriority="high" />

      {/* decor */}
      <div className="bubble big" />
      <div className="bubble small" />

      {/* Mascota */}
      <img className="mascota-pro" src={mascota} alt="Mascota FireSystems" />

      {/* Fondo con Swiper */}
      <Swiper
        className="hero-bg"
        modules={[Autoplay, Pagination, EffectFade]}
        effect="fade"
        loop
        autoplay={{ delay: 4500, disableOnInteraction: false }}
        pagination={{ clickable: true }}
      >
        {slides.map((s, i) => (
          <SwiperSlide key={i}>
            <div className="bg" style={{ backgroundImage: `url(${s.bg})` }} role="img" aria-label="Fondo" />
            <div className="vignette" />
          </SwiperSlide>
        ))}
      </Swiper>

      {/* Contenido fijo al borde inferior */}
      <div className="container hero-content">
        <div className="hero-left">
          <h1 className="hero-title">{slides[0].title}</h1>
          <p className="hero-sub">{slides[0].text}</p>

          <div className="hero-ctas">
            <NavLink to="/contacto" className="btn-primary">Solicitar cotización</NavLink>
            <NavLink to="/resultados" className="btn-ghost">Conocer más</NavLink>
          </div>

          <ul className="hero-badges">
            <li><strong>20+</strong><span>Años de experiencia</span></li>
            <li><strong>450+</strong><span>Proyectos ejecutados</span></li>
            <li><strong>NFPA</strong><span>Estándar de diseño</span></li>
          </ul>
        </div>
      </div>
    </section>
  );
}

import { NavLink } from "react-router-dom";
import logo from "../assets/logo-horizontal-fire-extintores.png";
import logo2 from "../assets/Logo-horizontal-blanco-transparente.png";
import mascota from "../assets/PRUEBA.jpg";

export default function Footer() {
  // Neutraliza el color azul y el subrayado sin tocar tu CSS global
  const cleanLink = { color: "inherit", textDecoration: "none" };

  return (
    <footer id="contacto" className="site-footer">
      <div className="container footer-grid">
        {/* IZQUIERDA: datos + mapa */}
        <section className="foot-card">
          <h4 className="foot-heading">Contáctanos</h4>

          <ul className="foot-list">
            <li>
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
                <path
                  fill="currentColor"
                  d="M12 2C8.14 2 5 5.14 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.86-3.14-7-7-7zm0 9.5A2.5 2.5 0 1 1 12 6a2.5 2.5 0 0 1 0 5.5z"
                />
              </svg>
              Centro comercial Cecy, Desamparados, Costa Rica
            </li>
            <li>
              <a href="tel:+50622508292" className="foot-link" style={cleanLink}>
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
                  <path
                    fill="currentColor"
                    d="M6.62 10.79a15.05 15.05 0 0 0 6.59 6.59l2.2-2.2a1 1 0 0 1 1.01-.24c1.12.37 2.33.57 3.58.57a1 1 0 0 1 1 1v3.48a1 1 0 0 1-1 1C10.85 21 3 13.15 3 3.99a1 1 0 0 1 1-1H7.5a1 1 0 0 1 1 1c0 1.25.2 2.46.57 3.58a1 1 0 0 1-.24 1.01l-2.2 2.21z"
                  />
                </svg>
                +506 2250-8292
              </a>
            </li>
            <li>
              <a
                href="mailto:info@firesystemscr.com"
                className="foot-link"
                style={cleanLink}
              >
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
                  <path
                    fill="currentColor"
                    d="M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 4-8 5L4 8V6l8 5 8-5v2z"
                  />
                </svg>
                info@firesystemscr.com
              </a>
            </li>
          </ul>

          <div className="foot-map">
            <iframe
              title="Mapa"
              src="https://www.google.com/maps?q=Centro%20comercial%20Cecy%2C%20Desamparados%2C%20Costa%20Rica&output=embed"
              loading="lazy"
            />
          </div>
        </section>

        {/* DERECHA: horario / menú / logo / mascota / CTA */}
        <section className="foot-card">
          <div className="foot-brand">
            <img src={logo2} alt="Fire Systems" />
            <img src={logo} alt="Fire Systems" />
          </div>

          <div className="foot-columns">
            <div>
              <h5 className="foot-sub">Horario</h5>
              <p className="foot-text">Lunes a Viernes</p>
              <p className="foot-text">7:00 a.m. a 12:00 m.d</p>
              <p className="foot-text">1:00 p.m. a 5:30 p.m.</p>
            </div>

            {/* Menú “Servicios” igual al menú principal (sin botones) */}
            <div>
              <h5 className="foot-sub">Servicios</h5>
              <ul className="foot-links">
                <li>
                  <NavLink to="/" className="foot-link" style={cleanLink}>
                    Home
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/empresa" className="foot-link" style={cleanLink}>
                    Empresa
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/servicios" className="foot-link" style={cleanLink}>
                    Servicios
                  </NavLink>
                </li>
                <li>
                  <NavLink
                    to="/extintoreslanding"
                    className="foot-link"
                    style={cleanLink}
                  >
                    Extintores
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/tienda" className="foot-link" style={cleanLink}>
                    Tienda
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/blog" className="foot-link" style={cleanLink}>
                    Blog
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/contacto" className="foot-link" style={cleanLink}>
                    Contacto
                  </NavLink>
                </li>
              </ul>
            </div>
          </div>

          <div className="foot-mascota">
            <img src={mascota} alt="Nuestra mascota" />
          </div>

          <div className="foot-copy">
            © 2025 Fire Systems SA. Todos los derechos reservados.
          </div>

          <div className="foot-actions">
            {/* Botón que navega a /contacto */}
            <NavLink className="foot-cta" to="/contacto" style={cleanLink}>
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
                <path
                  fill="currentColor"
                  d="M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm0 3l8 5l8-5V6l-8 5L4 6v1z"
                />
              </svg>
              Enviarnos mensaje
            </NavLink>
          </div>
        </section>
      </div>
    </footer>
  );
}

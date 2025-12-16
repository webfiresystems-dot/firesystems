import { useEffect, useState } from "react"; 
import { FaWhatsapp, FaEnvelope, FaPhoneAlt } from "react-icons/fa";
import mascota from "../assets/mascota.png";
import bene from "../assets/Consultorianueva.png";
// ICONOS PNG
import FacebookIcon from "../assets/Facebook.png";
import InstagramIcon from "../assets/instagram.png";
import LinkedinIcon from "../assets/LinkedIn.png";
import WhatsappIcon from "../assets/Whatsapp.png";

import AdvisoryCTA from "../components/AdvisoryCTA";

// Siempre pega al backend (4000)
const API = import.meta.env.VITE_API_URL || "http://localhost:4000";

/* ========= NUEVO: helper que usa el CSS .tn-alert ========= */
function showAlertToast(message, variant = "success") {
  if (!message) return;

  // Si ya hay una alerta abierta, la quitamos para no apilar mil
  const existing = document.querySelector(".tn-alert");
  if (existing) existing.remove();

  const wrapper = document.createElement("div");
  wrapper.className = `tn-alert tn-alert--${variant}`;

  wrapper.innerHTML = `
    <div class="tn-alert-title">${variant === "error" ? "Error" : "Aviso"}</div>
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

export default function Contacto() {
  const [token, setToken] = useState(() =>
    localStorage.getItem("auth_token") || localStorage.getItem("token") || ""
  );
  const [userEmail, setUserEmail] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [showSubs, setShowSubs] = useState(false);
  const [subsLoading, setSubsLoading] = useState(false);
  const [subs, setSubs] = useState([]);
  const isAuthed = !!token;

  useEffect(() => {
    let stop = false;
    (async () => {
      if (!token) {
        setIsAdmin(false);
        return;
      }
      try {
        const me = await fetch(`${API}/api/me`, {
          headers: { Authorization: `Bearer ${token}` },
          credentials: "include",
        });
        if (me.ok) {
          const json = await me.json();
          if (!stop && json?.email) setUserEmail(json.email);
        }
      } catch {}

      try {
        const r = await fetch(`${API}/subs/is-admin`, {
          headers: { Authorization: `Bearer ${token}` },
          credentials: "include",
        });
        const j = await r.json();
        if (!stop) setIsAdmin(!!j?.isAdmin);
      } catch {
        if (!stop) setIsAdmin(false);
      }
    })();
    return () => {
      stop = true;
    };
  }, [token]);

  const refreshSubs = async () => {
    setSubsLoading(true);
    try {
      const r = await fetch(`${API}/subs`, {
        headers: { Authorization: `Bearer ${token}` },
        credentials: "include",
      });
      if (!r.ok) throw new Error("No autorizado");
      const list = await r.json();
      setSubs(Array.isArray(list) ? list : []); 
    } catch (e) {
      showAlertToast("No se pudieron cargar los suscritos.", "error");
    } finally {
      setSubsLoading(false);
    }
  };

  const handleSubscribeSubmit = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const email = form.elements["sub-email"]?.value?.trim() || "";
    if (!email) {
      showAlertToast("Ingresa un correo válido.", "error");
      return;
    }
    const btn = form.querySelector("button[type='submit']");
    const prev = btn.textContent;
    btn.disabled = true;
    btn.textContent = "Guardando...";
    try {
      const res = await fetch(`${API}/subs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        showAlertToast(json?.message || "No se pudo suscribir.", "error");
        return;
      }
      showAlertToast("Suscripción registrada.", "success");
      form.reset();
      if (showSubs) await refreshSubs();
    } catch (err) {
      console.error(err);
      showAlertToast("Error de red. Intenta más tarde.", "error");
    } finally {
      btn.disabled = false;
      btn.textContent = prev;
    }
  };

  const handleContactSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthed) {
      showAlertToast("Debes iniciar sesión para enviar el mensaje.", "error");
      return;
    }
    const form = e.currentTarget;
    const data = new FormData(form);
    const payload = {
      nombre: (data.get("nombre") || "").toString().trim(),
      telefono: (data.get("telefono") || "").toString().trim(),
      correo: (data.get("correo") || "").toString().trim(),
      asunto: (data.get("asunto") || "").toString().trim(),
      mensaje: (data.get("mensaje") || "").toString().trim(),
    };

    const btn = form.querySelector(".btn-enviar");
    const prev = btn.textContent;
    btn.disabled = true;
    btn.textContent = "Enviando...";

    try {
      const res = await fetch(`${API}/api/contact`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        credentials: "include",
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        if (json.code === "COOLDOWN") {
          showAlertToast(
            `Ya enviaste un mensaje. Intenta en ${json.minutes_left} min.`,
            "error"
          );
        } else {
          showAlertToast(
            json.message || "No se pudo enviar el mensaje.",
            "error"
          );
        }
        return;
      }
      showAlertToast(`Mensaje enviado. Gracias por escribirnos.`, "success");
      form.reset();
    } catch (err) {
      console.error(err);
      showAlertToast("Error de red. Intenta más tarde.", "error");
    } finally {
      btn.disabled = false;
      btn.textContent = prev;
    }
  };

  return (
    <>
      {/* ======= FORMULARIO ======= */}
      <section className="section contacto-form">
        <div className="container">
          <h2 className="section-title center">HABLA CON NOSOTROS</h2>
          <div className="section-underline center" />
          <p className="lead center">
            {isAuthed
              ? `Enviarás autenticado como: ${userEmail || "tu cuenta"}`
              : "Debes iniciar sesión para enviar mensajes."}
          </p>

          <form
            className="formulario-contacto"
            onSubmit={handleContactSubmit}
          >
            <div className="form-row">
              <input
                type="text"
                name="nombre"
                placeholder="Nombre completo"
                required
                disabled={!isAuthed}
              />
              <input
                type="tel"
                name="telefono"
                placeholder="Teléfono"
                required
                disabled={!isAuthed}
              />
            </div>
            <div className="form-row">
              <input
                type="email"
                name="correo"
                placeholder="Correo para ser contactado"
                required
                disabled={!isAuthed}
              />
              <input
                type="text"
                name="asunto"
                placeholder="Asunto"
                disabled={!isAuthed}
              />
            </div>
            <textarea
              name="mensaje"
              placeholder="Escribe tu mensaje..."
              rows="5"
              required
              disabled={!isAuthed}
            ></textarea>
            <button
              type="submit"
              className="btn-enviar"
              disabled={!isAuthed}
            >
              Enviar mensaje
            </button>
          </form>
        </div>
      </section>

      {/* ======= SUSCRIPCIÓN ======= */}
      <section className="section contacto-sub">
        <div className="container contacto-sub-grid">
          <div className="contacto-sub-text">
            <h2 className="section-title">Suscribase a nuestro Newslatter</h2>
            <div className="section-underline" />
            <p>Para que estés actualizado sobre nosotros por vía email.</p>

            <form className="sub-form" onSubmit={handleSubscribeSubmit}>
              <input
                type="email"
                name="sub-email"
                placeholder="Correo electrónico..."
                required
              />
              <button type="submit">Suscribirse</button>
            </form>

            {isAdmin && (
              <div
                className="admin-subs-panel"
                style={{ marginTop: "1rem" }}
              >
                <button
                  type="button"
                  className="btn-ver-subs"
                  onClick={async () => {
                    const next = !showSubs;
                    setShowSubs(next);
                    if (next) await refreshSubs();
                  }}
                >
                  {showSubs ? "Ocultar suscritos" : "Ver suscritos"}
                </button>

                {showSubs && (
                  <div
                    className="subs-list"
                    style={{ marginTop: "1rem", overflowX: "auto" }}
                  >
                    {subsLoading ? (
                      <p>Cargando...</p>
                    ) : subs.length === 0 ? (
                      <p>No hay suscriptores registrados.</p>
                    ) : (
                      <table
                        className="tabla-suscritos"
                        style={{
                          width: "100%",
                          borderCollapse: "collapse",
                        }}
                      >
                        <thead>
                          <tr>
                            <th
                              style={{
                                textAlign: "left",
                                borderBottom: "1px solid #e5e7eb",
                                padding: ".5rem",
                              }}
                            >
                              Email
                            </th>
                            <th
                              style={{
                                textAlign: "left",
                                borderBottom: "1px solid #e5e7eb",
                                padding: ".5rem",
                              }}
                            >
                              Fecha
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {subs.map((s) => (
                            <tr key={s.id}>
                              <td
                                style={{
                                  padding: ".5rem",
                                  borderBottom: "1px solid #f3f4f6",
                                }}
                              >
                                {s.email}
                              </td>
                              <td
                                style={{
                                  padding: ".5rem",
                                  borderBottom: "1px solid #f3f4f6",
                                }}
                              >
                                {new Date(s.createdAt).toLocaleString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
          <img
            src={mascota}
            alt="Mascota Fire Systems"
            className="contacto-mascota"
          />
        </div>
      </section>

      {/* ======= ASESORAMIENTO ======= */}
      <section className="section contacto-asesoria">
        <div className="container contacto-asesoria-grid">
          {/* Reemplazo de blog3 por 'mascota' */}
          <img
            src={bene}
            alt="Asesoramiento Fire Systems"
            className="asesor-img"
          />
          <div className="asesor-text">
            <h2 className="section-title">
              Te brindamos asesoramiento gratis
            </h2>
            <p>
              Orientación sobre instalación, mantenimiento o mejora de tus
              sistemas contra incendios.
            </p>
            <p>
              Escríbenos o llámanos y te ayudamos a encontrar la solución más
              efectiva.
            </p>

            <ul className="asesor-contact">
              <li>
                <FaEnvelope /> info@firesystemscr.com
              </li>
              <li>
                <FaPhoneAlt /> +506 2250-8292
              </li>
              <li>
                <FaWhatsapp /> +506 8611-3518
              </li>
            </ul>

            <div className="asesor-redes">
              <a
                href="https://www.facebook.com/firesystems"
                target="_blank"
                rel="noreferrer"
              >
                <img
                  src={FacebookIcon}
                  alt="Facebook Fire Systems"
                  className="asesor-redes-icon"
                />
              </a>
              <a
                href="https://www.instagram.com/fire_systemscr/"
                target="_blank"
                rel="noreferrer"
              >
                <img
                  src={InstagramIcon}
                  alt="Instagram Fire Systems"
                  className="asesor-redes-icon"
                />
              </a>
              <a
                href="https://www.linkedin.com/company/fire-systems-s-a-/"
                target="_blank"
                rel="noreferrer"
              >
                <img
                  src={LinkedinIcon}
                  alt="LinkedIn Fire Systems"
                  className="asesor-redes-icon"
                />
              </a>
              <a
                href="https://wa.me/50686113518"
                target="_blank"
                rel="noreferrer"
              >
                <img
                  src={WhatsappIcon}
                  alt="WhatsApp Fire Systems"
                  className="asesor-redes-icon"
                />
              </a>
            </div>
          </div>
        </div>
      </section>

      <AdvisoryCTA />
    </>
  );
}


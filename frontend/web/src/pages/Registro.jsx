import { useState } from "react";
import { NavLink } from "react-router-dom";

const API = import.meta.env.VITE_API_URL || "http://localhost:4000";

/* ========= Helper that uses .tn-alert CSS ========= */
function showAlertToast(message, variant = "success") {
  if (!message) return;

  // Remove existing alert so they don't stack forever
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

export default function Registro() {
  const [show, setShow] = useState(false);
  const [show2, setShow2] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    const nombre = e.target["reg-name"].value.trim();
    const email = e.target["reg-email"].value.trim();
    const password = e.target["reg-pass"].value.trim();
    const password2 = e.target["reg-pass2"].value.trim();

    if (password !== password2) {
      showAlertToast("Las contraseñas no coinciden", "error");
      setLoading(false);
      return;
    }

    try {
      const res = await fetch(`${API}/usuarios/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nombre, email, password }),
      });

      const data = await res.json();
      if (res.ok) {
        showAlertToast(
          data.message || "Usuario registrado correctamente",
          "success"
        );
        window.location.href = "/login";
      } else {
        showAlertToast(data.message || "Error al registrarse", "error");
      }
    } catch (err) {
      console.error(err);
      showAlertToast("Error de conexión con el servidor", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-shell">
      <div className="auth-card">
        <aside className="auth-aside">
          <div className="auth-aside-inner">
            <h2>Crea tu cuenta</h2>
            <p>
              Administra servicios, proyectos y documentación en un solo lugar.
            </p>
            <ul className="auth-bullets">
              <li>Solicita cotizaciones más rápido</li>
              <li>Descarga reportes y planos</li>
              <li>Historial y trazabilidad</li>
            </ul>
          </div>
        </aside>

        <section className="auth-form">
          <header className="auth-head">
            <h1>Registrarse</h1>
            <p className="muted">Completa tus datos para comenzar.</p>
          </header>

          <form className="form-grid" onSubmit={handleSubmit}>
            <div className="field">
              <input id="reg-name" type="text" placeholder=" " required />
              <label htmlFor="reg-name">Nombre completo</label>
            </div>

            <div className="field">
              <input id="reg-email" type="email" placeholder=" " required />
              <label htmlFor="reg-email">Correo electrónico</label>
            </div>

            <div className="field">
              <input
                id="reg-pass"
                type={show ? "text" : "password"}
                placeholder=" "
                required
              />
              <label htmlFor="reg-pass">Contraseña</label>
              <button
                type="button"
                className="showpass"
                onClick={() => setShow((s) => !s)}
              >
                {show ? "Ocultar" : "Mostrar"}
              </button>
            </div>

            <div className="field">
              <input
                id="reg-pass2"
                type={show2 ? "text" : "password"}
                placeholder=" "
                required
              />
              <label htmlFor="reg-pass2">Confirmar contraseña</label>
              <button
                type="button"
                className="showpass"
                onClick={() => setShow2((s) => !s)}
              >
                {show2 ? "Ocultar" : "Mostrar"}
              </button>
            </div>

            <label className="check" style={{ marginTop: 2 }}>
              <input type="checkbox" required />{" "}
              <span>
                Acepto los{" "}
                <a href="#" className="auth-link">
                  términos y condiciones
                </a>
              </span>
            </label>

            <button type="submit" className="btn-auth" disabled={loading}>
              {loading ? "Creando cuenta..." : "Crear cuenta"}
            </button>

            <p className="muted center" style={{ marginTop: 10 }}>
              ¿Ya tienes cuenta?{" "}
              <NavLink to="/login" className="auth-link">
                Inicia sesión
              </NavLink>
            </p>
          </form>
        </section>
      </div>
    </main>
  );
}

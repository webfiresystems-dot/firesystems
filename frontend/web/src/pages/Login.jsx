import { useState } from "react";
import { NavLink } from "react-router-dom";

const API = import.meta.env.VITE_API_URL || "http://localhost:4000";

/* ========= TOAST HELPERS (.tn-alert) ========= */
function showAlertToast(message, variant = "success") {
  if (!message || typeof document === "undefined") return;

  // Eliminar alerta previa para no acumular
  const existing = document.querySelector(".tn-alert");
  if (existing) existing.remove();

  const wrapper = document.createElement("div");
  wrapper.className = `tn-alert tn-alert--${variant}`;

  const title =
    variant === "error"
      ? "Error"
      : variant === "confirm"
      ? "Confirmación"
      : "Aviso";

  wrapper.innerHTML = `
    <div class="tn-alert-title">${title}</div>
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

export default function Login() {
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);

    const email = e.target["login-email"].value.trim();
    const password = e.target["login-pass"].value.trim();

    try {
      const res = await fetch(`${API}/usuarios/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (res.ok) {
        localStorage.setItem("token", data.token);
        showAlertToast("Inicio de sesión exitoso", "success");
        window.location.href = "/"; // Redirect after login
      } else {
        showAlertToast(data.message || "Credenciales inválidas", "error");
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
            <h2>Bienvenido de vuelta</h2>
            <p>Accede para continuar con tus proyectos y solicitudes.</p>
            <ul className="auth-bullets">
              <li>Seguimiento de cotizaciones</li>
              <li>Historial de servicios</li>
              <li>Documentación y reportes</li>
            </ul>
          </div>
        </aside>

        <section className="auth-form">
          <header className="auth-head">
            <h1>Iniciar sesión</h1>
            <p className="muted">Usa tus credenciales para entrar al panel.</p>
          </header>

          <form className="form-grid" onSubmit={handleLogin}>
            <div className="field">
              <input id="login-email" type="email" placeholder=" " required />
              <label htmlFor="login-email">Correo electrónico</label>
            </div>

            <div className="field">
              <input
                id="login-pass"
                type={show ? "text" : "password"}
                placeholder=" "
                required
              />
              <label htmlFor="login-pass">Contraseña</label>
              <button
                type="button"
                className="showpass"
                onClick={() => setShow((s) => !s)}
                aria-label={show ? "Ocultar contraseña" : "Mostrar contraseña"}
              >
                {show ? "Ocultar" : "Mostrar"}
              </button>
            </div>

            <button type="submit" className="btn-auth" disabled={loading}>
              {loading ? "Ingresando..." : "Entrar"}
            </button>

            <p className="muted center" style={{ marginTop: 10 }}>
              ¿No tienes cuenta?{" "}
              <NavLink to="/registro" className="auth-link">
                Crear cuenta
              </NavLink>
            </p>
          </form>
        </section>
      </div>
    </main>
  );
}

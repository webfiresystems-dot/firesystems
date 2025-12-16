import { useEffect, useRef, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import logo from "../assets/Logo-horizontal-blanco-transparente.png";

const API = import.meta.env.VITE_API_URL || "http://localhost:4000";

function decodeEmailFromToken(token) {
  if (!token) return null;
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;
    const b64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(
      atob(b64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    const obj = JSON.parse(json);
    return obj?.email || obj?.sub || null;
  } catch {
    return null;
  }
}

function decodeClaimsFromToken(token) {
  if (!token) return null;
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;
    const b64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(
      atob(b64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
}

function clearAllAccess() {
  try {
    const keys = Object.keys(sessionStorage);
    keys.forEach((k) => {
      if (k.startsWith("access:")) sessionStorage.removeItem(k);
    });
  } catch {}
  try {
    localStorage.removeItem("codigo_unico");
    localStorage.removeItem("rol_actual");
  } catch {}
}

function isAdminRoleLike(rol) {
  if (!rol) return false;
  if (rol.admin === true) return true;
  if (typeof rol.nombre === "string" && /admin/i.test(rol.nombre)) return true;
  if (rol.taller && rol.campo && rol.control) return true;
  return false;
}

export default function Topbar() {
  const [open, setOpen] = useState(false);
  const [shadow, setShadow] = useState(false);
  const [userEmail, setUserEmail] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  // Theme & language storage (lang stays, but no toggle in the nav)
  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      const stored = localStorage.getItem("theme");
      if (stored === "dark") return true;
      if (stored === "light") return false;
      if (
        window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: dark)").matches
      ) {
        return true;
      }
    } catch {}
    return false;
  });

  const [lang] = useState(() => {
    if (typeof window === "undefined") return "es";
    try {
      return localStorage.getItem("lang") || "es";
    } catch {
      return "es";
    }
  });

  const isEn = lang === "en";

  const profileRef = useRef(null);
  const navigate = useNavigate();

  /* Shadow on scroll */
  useEffect(() => {
    const onScroll = () => setShadow(window.scrollY > 6);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  /* Measure nav height and expose as --nav-h */
  useEffect(() => {
    const setNavVar = () => {
      const el = document.querySelector(".topbar-inner");
      const h = el?.offsetHeight || 82;
      document.documentElement.style.setProperty("--nav-h", `${h}px`);
    };
    setNavVar();
    const ro = new ResizeObserver(setNavVar);
    const el = document.querySelector(".topbar-inner");
    if (el) ro.observe(el);
    window.addEventListener("resize", setNavVar);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", setNavVar);
    };
  }, []);

  /* Lock body scroll when mobile menu open */
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  /* Token → email & admin */
  useEffect(() => {
    const tk = localStorage.getItem("token") || sessionStorage.getItem("token");
    const email = decodeEmailFromToken(tk);
    setUserEmail(email);

    const claims = decodeClaimsFromToken(tk) || {};
    const roleList = []
      .concat(claims.role || [])
      .concat(claims.roles || [])
      .concat(claims.rol?.nombre || []);
    const scopeList =
      typeof claims.scope === "string"
        ? claims.scope.split(/[,\s]+/).filter(Boolean)
        : [];

    let adminFlag =
      !!claims.admin ||
      !!claims.isAdmin ||
      (Array.isArray(roleList) &&
        roleList.some((r) => /admin/i.test(String(r)))) ||
      (Array.isArray(claims.permisos) &&
        claims.permisos.some((p) => /admin/i.test(String(p)))) ||
      (Array.isArray(scopeList) &&
        scopeList.some((s) => /admin/i.test(String(s))));

    try {
      if (!adminFlag) adminFlag = !!sessionStorage.getItem("access:admin");
    } catch {}

    setIsAdmin(!!adminFlag);
  }, []);

  /* Extra probe to server for admin codes */
  useEffect(() => {
    async function probeServerAdmin() {
      if (!userEmail || isAdmin) return;
      const tk = localStorage.getItem("token") || sessionStorage.getItem("token");
      if (!tk) return;

      try {
        let res = await fetch(
          `${API}/codigos?asignadoEmail=${encodeURIComponent(userEmail)}`,
          { headers: { Authorization: `Bearer ${tk}` } }
        );
        if (!res.ok) {
          res = await fetch(`${API}/codigos`, {
            headers: { Authorization: `Bearer ${tk}` },
          });
        }
        if (!res.ok) return;

        const list = await res.json();
        const mine = Array.isArray(list)
          ? list.filter(
              (c) =>
                c?.asignadoEmail === userEmail ||
                c?.email === userEmail ||
                c?.userEmail === userEmail
            )
          : [];

        const hasAdmin = mine.some(
          (c) =>
            isAdminRoleLike(c?.rol) ||
            /admin/i.test(String(c?.rol?.nombre || "")) ||
            /admin/i.test(String(c?.estado || ""))
        );

        if (hasAdmin) {
          setIsAdmin(true);
          try {
            sessionStorage.setItem("access:admin", "1");
          } catch {}
        }
      } catch {
        /* silence */
      }
    }
    probeServerAdmin();
  }, [userEmail, isAdmin]);

  /* Close profile menu on outside click */
  useEffect(() => {
    const onDocClick = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  /* Theme */
  useEffect(() => {
    const root = document.documentElement;

    if (isDarkMode) {
      root.classList.add("theme-dark");
      root.classList.remove("theme-light");
      root.setAttribute("data-theme", "dark");
      try {
        localStorage.setItem("theme", "dark");
      } catch {}
    } else {
      root.classList.remove("theme-dark");
      root.classList.add("theme-light");
      root.setAttribute("data-theme", "light");
      try {
        localStorage.setItem("theme", "light");
      } catch {}
    }
  }, [isDarkMode]);

  const handleLogout = async () => {
    try {
      const tk = localStorage.getItem("token") || sessionStorage.getItem("token");
      if (tk) {
        await fetch(`${API}/logout`, {
          method: "POST",
          headers: { Authorization: `Bearer ${tk}` },
        });
      }
    } catch {}
    clearAllAccess();
    localStorage.removeItem("token");
    sessionStorage.removeItem("token");
    setUserEmail(null);
    setIsAdmin(false);
    setProfileOpen(false);
    setOpen(false);
    navigate("/login");
  };

  const closeAll = () => {
    setOpen(false);
    setProfileOpen(false);
  };

  // Adaptive link only for BUTTONS
  const extLink = userEmail ? "/extintores" : "/extintoreslanding";

  const toggleDarkMode = () => setIsDarkMode((v) => !v);

  return (
    <header className={`topbar ${shadow ? "with-shadow" : ""}`}>
      <div className="container topbar-inner">
        {/* LEFT: LOGO */}
        <div className="nav-slot brandmark-slot">
          <NavLink
            to="/"
            className="brandmark"
            aria-label={isEn ? "FireSystems - Home" : "FireSystems - Inicio"}
            onClick={closeAll}
          >
            <img src={logo} alt="FireSystems" />
          </NavLink>
        </div>

        {/* CENTER: MAIN MENU */}
        <div className="nav-slot menu-slot">
          <nav className="menu-main">
            <NavLink to="/" className="menu-link" onClick={closeAll} end>
              {isEn ? "Home" : "Inicio"}
            </NavLink>
            <NavLink to="/empresa" className="menu-link" onClick={closeAll}>
              {isEn ? "Pricing" : "Empresa"}
            </NavLink>
            <NavLink to="/servicios" className="menu-link" onClick={closeAll}>
              {isEn ? "Resources" : "Servicios"}
            </NavLink>
            <NavLink
              to="/extintoreslanding"
              className="menu-link extra-link"
              onClick={closeAll}
            >
              {isEn ? "Extinguishers" : "Extintores"}
            </NavLink>
            <NavLink
              to="/tienda"
              className="menu-link extra-link"
              onClick={closeAll}
            >
              {isEn ? "Store" : "Tienda"}
            </NavLink>
            <NavLink
              to="/blog"
              className="menu-link extra-link"
              onClick={closeAll}
            >
              Blog
            </NavLink>
            <NavLink
              to="/contacto"
              className="menu-link extra-link"
              onClick={closeAll}
            >
              Contacto
            </NavLink>
          </nav>
        </div>

        {/* RIGHT: LINKS + DARK TOGGLE + CTA + HAMBURGER */}
        <div className="nav-slot actions-slot">
          <div className="nav-actions-desktop">
            {/* Top row: auth, contact, dark mode toggle, profile avatar */}
            <div className="action-links">
              {!userEmail && (
                <>
                  <NavLink
                    to="/login"
                    className="action-link action-link-accent"
                    onClick={closeAll}
                  >
                    {isEn ? "Sign in" : "Iniciar sesión"}
                  </NavLink>
                  <span className="sep">/</span>
                  <NavLink
                    to="/registro"
                    className="action-link"
                    onClick={closeAll}
                  >
                    {isEn ? "Sign up" : "Registrarse"}
                  </NavLink>
                </>
              )}

              <NavLink
                to="/contacto"
                className="action-link"
                onClick={closeAll}
              >
                {isEn ? "Contact us" : "Contacto"}
              </NavLink>

              <button
                type="button"
                className={`subnav-toggle topbar-dark-toggle ${
                  isDarkMode ? "active" : ""
                }`}
                onClick={toggleDarkMode}
                aria-pressed={isDarkMode}
              >
                <span className="subnav-toggle-icon" aria-hidden="true" />
                <span className="subnav-toggle-label">
                  {isEn
                    ? isDarkMode
                      ? "Dark mode"
                      : "Light mode"
                    : isDarkMode
                    ? "Modo oscuro"
                    : "Modo claro"}
                </span>
              </button>

              {userEmail && (
                <div className="profile-wrap" ref={profileRef}>
                  <button
                    type="button"
                    className="profile-btn"
                    aria-label={isEn ? "Profile menu" : "Menú de perfil"}
                    aria-haspopup="true"
                    aria-expanded={profileOpen}
                    onClick={() => setProfileOpen((v) => !v)}
                    title={userEmail}
                  >
                    <span className="profile-dot">
                      {userEmail[0]?.toUpperCase() || "U"}
                    </span>
                  </button>

                  <div className={`profile-menu ${profileOpen ? "open" : ""}`}>
                    <div className="profile-email">{userEmail}</div>

                    {isAdmin && (
                      <>
                        <NavLink
                          to="/blog/nuevo"
                          className="profile-logout"
                          onClick={() => {
                            closeAll();
                            navigate("/blog/nuevo");
                          }}
                        >
                          {isEn ? "Edit blog" : "Editar blog"}
                        </NavLink>
                        <NavLink
                          to="/pedidos"
                          className="profile-logout"
                          onClick={() => {
                            closeAll();
                            navigate("/pedidos");
                          }}
                        >
                          {isEn ? "Orders" : "Pedidos"}
                        </NavLink>
                      </>
                    )}

                    <button className="profile-logout" onClick={handleLogout}>
                      {isEn ? "Log out" : "Cerrar sesión"}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom row: yellow CTA */}
            <div className="action-search-row">
              <NavLink
                to={extLink}
                className="btn-primary2 actions-cta"
                onClick={closeAll}
              >
                {isEn ? "Subscribe" : "Extintores"}
              </NavLink>
            </div>
          </div>

          {/* mobile hamburger (unchanged) */}
          <button
            className="hamburger"
            aria-label={isEn ? "Open menu" : "Abrir menú"}
            onClick={() => setOpen((v) => !v)}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </div>

      {/* MOBILE MENU */}
      <div className={`mobile-sheet ${open ? "open" : ""}`}>
        <NavLink to="/" onClick={closeAll} end>
          {isEn ? "Home" : "Inicio"}
        </NavLink>
        <NavLink to="/empresa" onClick={closeAll}>
          {isEn ? "Company" : "Empresa"}
        </NavLink>
        <NavLink to="/servicios" onClick={closeAll}>
          {isEn ? "Services" : "Servicios"}
        </NavLink>
        <NavLink to="/extintoreslanding" onClick={closeAll}>
          {isEn ? "Extinguishers" : "Extintores"}
        </NavLink>
        <NavLink to="/tienda" onClick={closeAll}>
          {isEn ? "Store" : "Tienda"}
        </NavLink>
        <NavLink to="/blog" onClick={closeAll}>
          Blog
        </NavLink>

        <NavLink to="/contacto" onClick={closeAll}>
          {isEn ? "Contact" : "Contacto"}
        </NavLink>

        {!userEmail ? (
          <div className="mobile-auth">
            <NavLink to="/login" onClick={closeAll}>
              {isEn ? "Log in" : "Iniciar sesión"}
            </NavLink>
            <NavLink to="/registro" onClick={closeAll}>
              {isEn ? "Sign up" : "Registrarse"}
            </NavLink>
          </div>
        ) : (
          <div className="mobile-auth">
            <span style={{ color: "#d1d5db" }}>{userEmail}</span>

            {isAdmin && (
              <>
                <NavLink
                  to="/blog/nuevo"
                  className="profile-logout"
                  style={{ padding: "8px 0" }}
                  onClick={closeAll}
                >
                  {isEn ? "Edit blog" : "Editar blog"}
                </NavLink>
                <NavLink
                  to="/pedidos"
                  className="profile-logout"
                  style={{ padding: "8px 0" }}
                  onClick={closeAll}
                >
                  {isEn ? "Orders" : "Pedidos"}
                </NavLink>
              </>
            )}

            <button
              className="profile-logout"
              style={{ padding: "8px 0" }}
              onClick={async () => {
                closeAll();
                await handleLogout();
              }}
            >
              {isEn ? "Log out" : "Cerrar sesión"}
            </button>
          </div>
        )}

        <NavLink to={extLink} className="btn-primary block" onClick={closeAll}>
          {isEn ? "Extinguishers" : "Extintores"}
        </NavLink>
      </div>
    </header>
  );
}

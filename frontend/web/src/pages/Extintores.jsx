import { useEffect, useMemo, useRef, useState } from "react";
// ====== ALERTS (usa CSS TN existente) ======
// ====== ALERTS (usa CSS TN existente) ======
const ALERT_EVENT = "ext-pushAlert";

export function pushAlert(message, type = "info", timeout = 4000) {
  if (typeof document === "undefined" || typeof CustomEvent === "undefined") {
    console.log(`[ALERT:${type}]`, message);
    return;
  }

  document.dispatchEvent(
    new CustomEvent(ALERT_EVENT, {
      detail: {
        id: Date.now() + Math.random(),
        message,
        type,
        timeout,
        mode: "toast", // <- normal aviso
      },
    })
  );
}

// 🔴 NUEVO: confirm "bonito" que devuelve una Promise<boolean>
export function pushConfirm(
  message,
  {
    title = "Confirmar",
    okText = "Aceptar",
    cancelText = "Cancelar",
    type = "confirm",
  } = {}
) {
  // fallback en caso raro (SSR, etc.)
  if (typeof document === "undefined" || typeof CustomEvent === "undefined") {
    const res = typeof window !== "undefined" && window.confirm
      ? window.confirm(message)
      : true;
    return Promise.resolve(res);
  }

  return new Promise((resolve) => {
    document.dispatchEvent(
      new CustomEvent(ALERT_EVENT, {
        detail: {
          id: Date.now() + Math.random(),
          message,
          type,       // "confirm" | "error" | etc
          title,
          mode: "confirm",
          okText,
          cancelText,
          onResolve: resolve,
          sticky: true,   // no se auto-cierra
          timeout: null,  // sin timeout
        },
      })
    );
  });
}



function AlertsHost() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    function handler(e) {
      const detail = e.detail || {};
      const id = detail.id || Date.now() + Math.random();
      const mode = detail.mode || "toast"; // "toast" | "confirm"
      const timeout = detail.timeout ?? 4000;

      setItems((prev) => [...prev, { ...detail, id, mode }]);

      // Auto-cerrar SOLO los toast normales
      if (mode !== "confirm" && !detail.sticky && timeout > 0) {
        window.setTimeout(() => {
          setItems((prev) => prev.filter((i) => i.id !== id));
        }, timeout);
      }
    }

    document.addEventListener(ALERT_EVENT, handler);
    return () => document.removeEventListener(ALERT_EVENT, handler);
  }, []);

  if (!items.length) return null;

  function handleDecision(id, ok) {
    setItems((prev) => {
      const item = prev.find((x) => x.id === id);
      if (item && typeof item.onResolve === "function") {
        try {
          item.onResolve(ok);
        } catch (err) {
          console.error(err);
        }
      }
      return prev.filter((x) => x.id !== id);
    });
  }

  return (
    <>
      {items.map((item) => {
        const type = item.type || "info";
        const mode = item.mode || "toast";

        let variantClass = "tn-alert--confirm";
        if (type === "success") variantClass = "tn-alert--success";
        else if (type === "error") variantClass = "tn-alert--error";

        const title =
          item.title ||
          (type === "success"
            ? "Listo"
            : type === "error"
            ? "Error"
            : type === "confirm"
            ? "Confirmar"
            : "Aviso");

        return (
          <div key={item.id} className={`tn-alert ${variantClass}`}>
            <div className="tn-alert-title">{title}</div>
            <div className="tn-alert-message">{item.message}</div>

            {mode === "confirm" && (
              <div className="tn-alert-actions">
                <button
                  type="button"
                  className="tn-alert-btn tn-alert-btn--ghost"
                  onClick={() => handleDecision(item.id, false)}
                >
                  {item.cancelText || "Cancelar"}
                </button>
                <button
                  type="button"
                  className="tn-alert-btn tn-alert-btn--primary"
                  onClick={() => handleDecision(item.id, true)}
                >
                  {item.okText || "Aceptar"}
                </button>
              </div>
            )}
          </div>
        );
      })}
    </>
  );
}



const API = import.meta.env.VITE_API_URL || "http://localhost:4000";
const token = () => localStorage.getItem("token");

// ---- helpers -------------------------------------------------
async function apiGet(url) {
  const res = await fetch(`${API}${url}`, {
    headers: token() ? { Authorization: `Bearer ${token()}` } : {},
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
// Lee un File a dataURL (base64) para guardarlo en fotoUrl
function readFileAsDataURL(file) {
  return new Promise((resolve) => {
    if (!file) return resolve(null);
    const reader = new FileReader();
    reader.onload = e => resolve(String(e.target?.result || null));
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}

async function apiPost(url, body) {
  const res = await fetch(`${API}${url}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token() ? { Authorization: `Bearer ${token()}` } : {}),
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
async function apiPatch(url, body) {
  const res = await fetch(`${API}${url}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      ...(token() ? { Authorization: `Bearer ${token()}` } : {}),
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
async function apiDelete(url) {
  const res = await fetch(`${API}${url}`, {
    method: "DELETE",
    headers: token() ? { Authorization: `Bearer ${token()}` } : {},
  });
  if (!res.ok) throw new Error(await res.text());
  try {
    return await res.json();
  } catch {
    return { ok: true };
  }
}

function clearAllAccessCodes() {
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

// 🔧 NUEVO: decodificar email del JWT para pedir roles reales al backend
function decodeEmailFromToken() {
  try {
    const t = localStorage.getItem("token") || sessionStorage.getItem("token");
    if (!t) return null;
    const payload = JSON.parse(atob(t.split(".")[1] || ""));
    return payload?.email || null;
  } catch {
    return null;
  }
}

// 🔒 logout completo
export async function handleLogout() {
  try {
    const t = localStorage.getItem("token") || sessionStorage.getItem("token");
    if (t) {
      await fetch(`${API}/logout`, {
        method: "POST",
        headers: { Authorization: `Bearer ${t}` },
      });
    }
  } catch {}
  clearAllAccessCodes();
  localStorage.removeItem("token");
  sessionStorage.removeItem("token");
  window.location.href = "/login";
}

// antes de renderizar zonas privadas
export function ensureCodigo() {
  const codigo = localStorage.getItem("codigo_unico");
  if (!codigo) {
    pushAlert("Debes ingresar un código para acceder a esta sección.");
    window.location.href = "/extintoreslanding";
    return false;
  }
  return true;
}

/** util: hoy local YYYY-MM-DDTHH:mm */
function nowLocalISO() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}
function normalizeStr(s){
  return String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

/* =================================================================================
   Exportar un nodo a PDF usando imports ESM ligeros (sin instalar nada)
================================================================================= */
async function exportNodeToPDF(node, filename = "inspeccion.pdf") {
  if (!node) {
    pushAlert("No se encontró el contenido para exportar.");
    return;
  }
  // Cargar módulos ESM desde CDN (funciona en Vite)
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import('https://cdn.skypack.dev/html2canvas'),
    import('https://cdn.skypack.dev/jspdf'),
  ]);

  // Capturar el nodo como imagen
  const canvas = await html2canvas(node, {
    scale: 2,          // mejor calidad
    backgroundColor: '#ffffff',
    useCORS: true,
  });
  const imgData = canvas.toDataURL('image/jpeg', 0.95);

  // Crear PDF del tamaño de la imagen
  const pdf = new jsPDF({ orientation: 'p', unit: 'px', format: [canvas.width, canvas.height] });
  pdf.addImage(imgData, 'JPEG', 0, 0, canvas.width, canvas.height);
  pdf.save(filename);
}

// ---------- UI mini ----------
function Field({ label, children }) {
  return (
    <div className="f-col">
      {label && <label>{label}</label>}
      {children}
    </div>
  );
}
function Small({ children }) {
  return <small className="ext-muted">{children}</small>;
}
function Chip({ v }) {
  const cls =
    v === "Vigente" || v === "Estable" ? "ok" : v === "Moderado" ? "mod" : "crit";
  return <span className={`chip ${cls}`}>{v}</span>;
}

/* =================================================================================
   NUEVO: util QR
================================================================================= */

// Genera URL PNG del QR desde un servicio público (sin romper nada de tu stack)
function getQrPngUrl(value, size = 300) {
  const data = encodeURIComponent(String(value ?? ""));
  return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&margin=1&data=${data}`;
}

// Deep link público para un ID de extintor (para que al escanear vaya directo al ID)
// Ahora apunta a la ruta de Extintores.jsx: /extintores
function buildIdDeepLink(id) {
  const base = typeof window !== "undefined" ? window.location.origin : "";
  return `${base}/extintores?id=${encodeURIComponent(String(id || "").trim())}`;
}


// Nombre de archivo para descarga: "<Empresa> - <ID>"
function makeQrFilename(empresaNombre, id) {
  const safe = (s) => String(s || "").replace(/[\\/:*?"<>|]+/g, " ").trim();
  const e = safe(empresaNombre || "Empresa");
  const i = safe(id || "extintor");
  return `${e} - ${i}`;
}

// Descarga la imagen QR como PNG con un nombre de archivo específico
async function downloadQrPng(value, filename) {
  const url = getQrPngUrl(value, 1000); // más grande para mejor calidad
  const resp = await fetch(url, { mode: "cors" });
  const blob = await resp.blob();
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `${filename || "qr"}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}

// Modal genérico pequeño que muestra el QR y permite descargarlo
function QRModal({ open, onClose, value, fileName }) {
  if (!open) return null;
  const pngUrl = getQrPngUrl(value, 320);
  return (
    <div className="ext-modal">
      <div className="ext-modal-backdrop" onClick={onClose} />
      <div className="ext-modal-card" style={{ maxWidth: 520 }}>
        <div className="ext-modal-header">
          <h4>QR del extintor</h4>
          <button className="ext-modal-close" onClick={onClose}>×</button>
        </div>
        <div className="ext-modal-body">
          <div className="qr-wrap">
            {/* la imagen cambia cuando cambia `value` */}
            <img className="qr-img" src={pngUrl} alt="QR extintor" />
            <div className="f-actions" style={{ justifyContent: "center" }}>
              <button className="btn-ext" onClick={() => downloadQrPng(value, fileName)}>
                Descargar
              </button>
            </div>
            <p className="ext-muted ta-c mono" style={{ marginTop: 6 }}>
              Contenido: {String(value || "—")}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* =================================================================================
   NUEVO: lector de QR con cámara usando BarcodeDetector (fallback simple)
================================================================================= */
function QRScanner({ open, onClose, onResult }) {
  const videoRef = useRef(null);
  const detectorRef = useRef(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!open) return;
    let stream;
    let raf;
    let stopped = false;

    async function start() {
      setErr("");
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
          audio: false,
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
      } catch (e) {
        setErr("No se pudo abrir la cámara.");
        return;
      }

      if ("BarcodeDetector" in window) {
        try {
          detectorRef.current = new window.BarcodeDetector({ formats: ["qr_code"] });
        } catch {
          detectorRef.current = null;
        }
      }

      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");

      async function tick() {
        if (stopped) return;
        const v = videoRef.current;
        if (v && v.readyState >= 2) {
          canvas.width = v.videoWidth;
          canvas.height = v.videoHeight;
          ctx.drawImage(v, 0, 0, canvas.width, canvas.height);

          if (detectorRef.current) {
            try {
              const codes = await detectorRef.current.detect(canvas);
              if (codes && codes.length) {
                const val = codes[0].rawValue || codes[0].rawValueText || "";
                if (val) {
                  stopped = true;
                  onResult(val);
                  stop();
                  return;
                }
              }
            } catch {}
          }
        }
        raf = requestAnimationFrame(tick);
      }
      raf = requestAnimationFrame(tick);

      function stop() {
        if (raf) cancelAnimationFrame(raf);
        if (videoRef.current && videoRef.current.srcObject) {
          const s = videoRef.current.srcObject;
          if (s && s.getTracks) s.getTracks().forEach((t) => t.stop());
          videoRef.current.srcObject = null;
        }
      }
    }

    start();
    return () => {
      if (videoRef.current && videoRef.current.srcObject) {
        const s = videoRef.current.srcObject;
        if (s && s.getTracks) s.getTracks().forEach((t) => t.stop());
        videoRef.current.srcObject = null;
      }
    };
  }, [open, onResult]);

  if (!open) return null;
  return (
    <div className="ext-modal">
      <div className="ext-modal-backdrop" onClick={onClose} />
      <div className="ext-modal-card" style={{ maxWidth: 680 }}>
        <div className="ext-modal-header">
          <h4>Escanear QR</h4>
          <button className="ext-modal-close" onClick={onClose}>×</button>
        </div>
        <div className="ext-modal-body">
          <div className="qrscan-wrap">
            <video ref={videoRef} playsInline muted className="qr-video" />
            <div className="qr-overlay" />
          </div>
          {err && <p className="ext-muted" style={{ marginTop: 8 }}>{err}</p>}
          <p className="ext-muted" style={{ marginTop: 8 }}>
            Apunta la cámara al código QR del extintor.
          </p>
        </div>
      </div>
    </div>
  );
}

/* =================================================================================
   SVG por tipo + checklist condicional por tipo
================================================================================= */

// normaliza texto de tipo
function typeKey(tipoRaw) {
  const t = String(tipoRaw || "").toLowerCase();
  if (t.includes("co2") || t.includes("co₂") || t.includes("dióxido")) return "co2";
  if (t.includes("espuma") || t.includes("afff")) return "foam";
  if (t.includes("agua")) return "water";
  if (t.includes("polvo") || t.includes("abc")) return "abc";
  return "other";
}

// extras recomendados por tipo
const TYPE_EXTRAS = {
  abc: [
    { key: "cuerpo", label: "Cilindro sin golpes/óxido" },
    { key: "manguera", label: "Manguera sin obstrucciones" },
    { key: "boquilla", label: "Boquilla limpia" },
    { key: "manometro", label: "Manómetro en verde" },
    { key: "sellos", label: "Sello de seguridad intacto" },
    { key: "pasador", label: "Pasador presente" },
    { key: "etiqueta", label: "Etiqueta legible y vigente" },
    { key: "peso", label: "Peso dentro de tolerancia" },
    { key: "soporte", label: "Soporte/abrazadera firme" },
  ],
  co2: [
    { key: "cuerpo", label: "Cilindro sin golpes/óxido" },
    { key: "corneta", label: "Corneta/difusor cónico firme" },
    { key: "manguera", label: "Manguera sin fisuras" },
    { key: "sellos", label: "Sello de seguridad intacto" },
    { key: "pasador", label: "Pasador presente" },
    { key: "etiqueta", label: "Etiqueta legible y vigente" },
    { key: "peso", label: "Peso dentro de tolerancia" },
    { key: "soporte", label: "Soporte/abrazadera firme" },
  ],
  foam: [
    { key: "cuerpo", label: "Cilindro sin golpes/óxido" },
    { key: "manguera", label: "Manguera sin obstrucciones" },
    { key: "lanza", label: "Lanza/boquilla de espuma" },
    { key: "aspiracion", label: "Tubo de aspiración correcto" },
    { key: "manometro", label: "Manómetro en verde" },
    { key: "sellos", label: "Sello de seguridad intacto" },
    { key: "pasador", label: "Pasador presente" },
    { key: "etiqueta", label: "Etiqueta legible y vigente" },
    { key: "fugas", label: "Sin fugas de agente" },
    { key: "soporte", label: "Soporte/abrazadera firme" },
  ],
  water: [
    { key: "cuerpo", label: "Cilindro sin golpes/óxido" },
    { key: "manguera", label: "Manguera/boquilla funcional" },
    { key: "manometro", label: "Manómetro en verde" },
    { key: "sellos", label: "Sello de seguridad intacto" },
    { key: "pasador", label: "Pasador presente" },
    { key: "etiqueta", label: "Etiqueta legible y vigente" },
    { key: "nivel", label: "Nivel de agente adecuado" },
    { key: "soporte", label: "Soporte/abrazadera firme" },
  ],
  other: [
    { key: "cuerpo", label: "Cilindro sin golpes/óxido" },
    { key: "etiqueta", label: "Etiqueta legible y vigente" },
    { key: "soporte", label: "Soporte/abrazadera firme" },
  ],
};

// Para formatear claves virtuales en el detalle
const SLUG_LABELS = {
  manometro: "Manómetro",
  manguera: "Manguera",
  boquilla: "Boquilla",
  lanza: "Lanza",
  aspiracion: "Tubo de aspiración",
  sellos: "Sello",
  pasador: "Pasador",
  etiqueta: "Etiqueta",
  peso: "Peso",
  soporte: "Soporte",
  corneta: "Corneta/difusor cónico",
  fugas: "Sin fugas de agente",
  nivel: "Nivel de agente",
  cuerpo: "Cilindro",
};
function titleCase(s) {
  return String(s || "").replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
}

function renderProcesoNombre(p) {
  const raw = String(p?.label || p?.key || "").trim();
  if (!raw) return "—";

  // Tokenize by ":" or space
  const tok = raw.split(/[:\s]+/).filter(Boolean);
  if (tok.length >= 3 && /^[ct]$/i.test(tok[0]) && /^virt$/i.test(tok[1])) {
    // c virt ubicacion
    if (/^ubicacion$/i.test(tok[2]) || /^ubicación$/i.test(tok[2])) {
      return "Proceso de ubicación";
    }
    // c virt <tipo> <slug>  -> use last token as the part name
    const slug = (tok[tok.length - 1] || "").toLowerCase();
    const pretty = SLUG_LABELS[slug] || titleCase(slug);
    return `Proceso de ${pretty}`;
  }

  // Also handle colon form explicitly (just in case)
  const m = raw.match(/^[ct]\s*:\s*virt\s*:\s*([a-z_]+)(?:\s*:\s*([a-z_]+))?/i);
  if (m) {
    const slug = (m[2] || m[1] || "").toLowerCase();
    if (slug === "ubicacion" || slug === "ubicación") return "Proceso de ubicación";
    const pretty = SLUG_LABELS[slug] || titleCase(slug);
    return `Proceso de ${pretty}`;
  }

  return raw; // anything else stays as-is
}

// filtra ítems base que no aplican
function baseAppliesToType(label, tkey) {
  const s = String(label || "").toLowerCase();
  if (tkey === "co2") {
    if (s.includes("manometro") || s.includes("manómetro")) return false;
  }
  return true;
}

// genera defs virtuales si faltan
function makeTypeVirtualDefs(tkey, scopePrefix) {
  const arr = TYPE_EXTRAS[tkey] || TYPE_EXTRAS.other;
  return arr.map((x) => ({
    id: undefined,
    key: `${scopePrefix}:virt:${tkey}:${x.key}`,
    label: x.label,
    isVirtual: true,
  }));
}

// NUEVO: proceso virtual de Ubicación
function makeUbicacionVirtual(scopePrefix) {
  return {
    id: undefined,
    key: `${scopePrefix}:virt:ubicacion`,
    label: "Ubicación de inspección",
    isVirtual: true,
    isUbic: true, // ya no se trata distinto en UI/guardado
  };
}

// mezcla y deduplica
function mergeDefs(baseDefs, virtualDefs, tkey) {
  const filteredBase = (baseDefs || []).filter((d) => baseAppliesToType(d.label, tkey));
  const byKey = new Map(filteredBase.map((d) => [d.key || `id:${d.id}`, d]));
  for (const v of virtualDefs) {
    const k = v.key;
    if (!byKey.has(k)) byKey.set(k, v);
  }
  return Array.from(byKey.values());
}

/* ===== SVG por tipo ===== */
function TypeLegend({ tkey }) {
  const parts = {
    abc: [
      { n: 1, name: "Manómetro" },
      { n: 2, name: "Manguera" },
      { n: 3, name: "Boquilla" },
      { n: 4, name: "Pasador" },
      { n: 5, name: "Sello" },
      { n: 6, name: "Cilindro" },
      { n: 7, name: "Soporte" },
    ],
    co2: [
      { n: 1, name: "Corneta/difusor" },
      { n: 2, name: "Manguera" },
      { n: 3, name: "Pasador" },
      { n: 4, name: "Sello" },
      { n: 5, name: "Cilindro" },
      { n: 6, name: "Soporte" },
    ],
    foam: [
      { n: 1, name: "Manómetro" },
      { n: 2, name: "Manguera" },
      { n: 3, name: "Lanza" },
      { n: 4, name: "Pasador" },
      { n: 5, name: "Sello" },
      { n: 6, name: "Cilindro" },
      { n: 7, name: "Soporte" },
    ],
    water: [
      { n: 1, name: "Manómetro" },
      { n: 2, name: "Manguera" },
      { n: 3, name: "Boquilla" },
      { n: 4, name: "Pasador" },
      { n: 5, name: "Sello" },
      { n: 6, name: "Cilindro" },
      { n: 7, name: "Soporte" },
    ],
    other: [{ n: 1, name: "Cilindro" }, { n: 2, name: "Soporte" }],
  }[tkey || "other"];
  return (
    <ul className="ext-legend">
      {parts.map((p) => (
        <li key={p.n}>
          <span className="dot">{p.n}</span> {p.name}
        </li>
      ))}
    </ul>
  );
}

function ExtintorSVG({ tipo, hideLegend = false }) {
  const tkey = typeKey(tipo);
  const W = 220, H = 280;
  const red = "#d3232a";
  const dark = "#333";
  const gray = "#9aa3a7";
  const green = "#1a8f3a";
  const blue = "#1e6bd6";
  const steel = "#6b7780";

  return (
    <div className="ext-diagram">
      <svg viewBox={`0 0 ${W} ${H}`} width="70%" height="70%" aria-label={`Diagrama ${tipo || ""}`}>
        <rect x="70" y="250" width="80" height="10" rx="3" fill={steel} />
        <rect x="80" y="80" width="60" height="140" rx="28" fill={tkey === "co2" ? "#b00000" : red} />
        <text x="110" y="155" textAnchor="middle" fontSize="12" fill="#fff">
          {tipo || "Extintor"}
        </text>

        <rect x="90" y="60" width="40" height="18" rx="3" fill={dark} />
        <circle cx="130" cy="65" r="4" fill="#f0c419" />
        <text x="130" y="55" fontSize="10" textAnchor="middle" fill={dark}>
          4
        </text>
        <rect x="126" y="65" width="2" height="12" fill="#f04a4a" />
        <text x="136" y="75" fontSize="10" fill={dark}>
          5
        </text>

        {tkey === "co2" ? (
          <>
            <path d="M95 60 C 60 70, 60 95, 80 110" stroke={dark} strokeWidth="6" fill="none" />
            <text x="70" y="95" fontSize="10" fill={dark}>2</text>
            <path d="M60 110 L 85 110 L 95 130 L 50 130 Z" fill={gray} />
            <text x="55" y="125" fontSize="10" fill={dark}>1</text>
            <text x="75" y="230" fontSize="10" fill={dark}>5</text>
            <text x="70" y="265" fontSize="10" fill={dark}>6</text>
          </>
        ) : (
          <>
            <circle cx="100" cy="55" r="10" fill="#fff" stroke={dark} strokeWidth="2" />
            <path d="M100 55 L 105 50" stroke={green} strokeWidth="2" />
            <text x="100" y="40" fontSize="10" textAnchor="middle" fill={dark}>1</text>
            <path d="M120 78 C 160 80, 170 120, 140 140" stroke={dark} strokeWidth="6" fill="none" />
            <text x="153" y="110" fontSize="10" fill={dark}>2</text>
            <rect x="135" y="135" width="35" height="10" rx="2" fill={tkey === "foam" ? blue : gray} />
            <text x="170" y="145" fontSize="10" fill={dark}>3</text>
            <text x="75" y="230" fontSize="10" fill={dark}>6</text>
            <text x="70" y="265" fontSize="10" fill={dark}>7</text>
          </>
        )}
      </svg>
      {!hideLegend && <TypeLegend tkey={tkey} />}
    </div>
  );
}

/* =================================================================================
   PUBLIC: consulta por ID / QR  (+ escáner)
================================================================================= */
function PublicLookup() {
  const [id, setId] = useState("");
  const [qr, setQr] = useState("");
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);

  const [scanOpen, setScanOpen] = useState(false);
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const idParam = params.get("id");
      const qrParam = params.get("qr");

      if (idParam || qrParam) {
        if (idParam) setId(idParam);
        if (qrParam) setQr(qrParam);

        // Dispara la búsqueda usando los valores de la URL
        onSearch(null, { id: idParam || "", qr: qrParam || "" });
      }
    } catch (e) {
      // ignorar errores de URL
      console.error(e);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

   async function onSearch(e, overrides) {
    e?.preventDefault?.();

    const idValue = overrides?.id ?? id;
    const qrValue = overrides?.qr ?? qr;

    if (!idValue && !qrValue) {
      pushAlert("Ingresa ID o QR");
      return;
    }
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (idValue) qs.set("id", idValue.trim());
      if (qrValue) qs.set("qr", qrValue.trim());
      const r = await apiGet(`/extintores/public/find?${qs.toString()}`);
      setData(r);
    } catch (err) {
      setData(null);
      pushAlert("No encontrado");
    } finally {
      setLoading(false);
    }
  }


  return (
    <section className="ext-card span-2" style={{ marginBottom: 18 }}>
      <h3 className="ext-title">Consulta pública (ID o QR)</h3>
      <p className="ext-muted">No requiere iniciar sesión.</p>

      <form className="ext-form" onSubmit={onSearch}>
        <div className="f-row">
          <Field label="ID del extintor">
            <input
              value={id}
              onChange={(e) => setId(e.target.value)}
              placeholder="Ej.: EXT-000134"
            />
          </Field>
          <Field label="Código QR">
            <input
              value={qr}
              onChange={(e) => setQr(e.target.value)}
              placeholder="Ej.: URL o valor escaneado"
            />
          </Field>
          <div className="f-col" style={{ alignSelf: "end" }}>
            <div className="ext-actions-right">
              <button type="button" className="btn-neutral" onClick={() => setScanOpen(true)}>
                Escanear QR
              </button>
              <button className="btn-ext" disabled={loading}>
                {loading ? "Buscando..." : "Buscar"}
              </button>
            </div>
          </div>
        </div>
      </form>

      {!data && <p className="ext-muted">Resultado aparecerá aquí.</p>}

      {data && (
        <div className="ext-readonly">
          <div>
            <h4>
              {data.extintor.id} · {data.extintor.qr}
            </h4>
            <p className="ext-muted">
              {data.extintor.empresa?.nombre || "—"} — {data.extintor.ubicacion}
            </p>
          </div>

          <div className="ext-kv">
            <div>
              <span className="kv-k">Tipo</span>
              <span className="kv-v">{data.extintor.tipo}</span>
            </div>
            <div>
              <span className="kv-k">Agente</span>
              <span className="kv-v">{data.extintor.agente}</span>
            </div>
            <div>
              <span className="kv-k">Capacidad</span>
              <span className="kv-v">{data.extintor.capacidad}</span>
            </div>
            <div>
              <span className="kv-k">Clase</span>
              <span className="kv-v">{data.extintor.clase}</span>
            </div>
            <div>
              <span className="kv-k">Próx. inspección</span>
              <span className="kv-v">
                {(data.extintor.proxInspeccion || "").slice(0, 10) || "—"}
              </span>
            </div>
            <div>
              <span className="kv-k">Estado</span>
              <span className="kv-v">{data.extintor.estado}</span>
            </div>
          </div>

          <div style={{ marginTop: 10 }}>
            <h5 className="ext-title" style={{ marginBottom: 4 }}>
              Última inspección
            </h5>
            {!data.ultimaInspeccion && (
              <p className="ext-muted">Sin inspecciones registradas.</p>
            )}
            {data.ultimaInspeccion && (
              <div className="ext-kv">
                <div>
                  <span className="kv-k">Fecha</span>
                  <span className="kv-v">
                    {new Date(data.ultimaInspeccion.fecha).toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="kv-k">Tipo</span>
                  <span className="kv-v">{data.ultimaInspeccion.tipo}</span>
                </div>
                <div>
                  <span className="kv-k">Lugar</span>
                  <span className="kv-v">{data.ultimaInspeccion.lugar}</span>
                </div>
                <div>
                  <span className="kv-k">Estado</span>
                  <span className="kv-v">{data.ultimaInspeccion.estado}</span>
                </div>
              </div>
            )}
          </div>

          <div className="f-actions" style={{ marginTop: 12 }}>
            <QRButton
              value={buildIdDeepLink(data.extintor.id)}
              filename={makeQrFilename(data.extintor.empresa?.nombre, data.extintor.id)}
            />
          </div>
        </div>
      )}

      <QRScanner
        open={scanOpen}
        onClose={() => setScanOpen(false)}
        onResult={(val) => {
          setScanOpen(false);
          setQr(String(val || "").trim());
          setTimeout(() => onSearch(), 0);
        }}
      />
    </section>
  );
}

/* =================================================================================
   Gate genérico
================================================================================= */
function Gate({ moduleKey, label, onSuccess }) {
  const [checked, setChecked] = useState(() => {
    const saved = sessionStorage.getItem(`access:${moduleKey}`);
    return saved ? JSON.parse(saved) : null;
  });
  const [code, setCode] = useState("");

  if (!token()) {
    return (
      <div className="ext-card">
        <h3 className="ext-title">{label}</h3>
        <p className="ext-muted">Debes iniciar sesión para entrar.</p>
        <a className="btn-ext" href="/login">
          Ir a iniciar sesión
        </a>
      </div>
    );
  }

  async function submit() {
    try {
      const r = await apiPost("/codigos/verify", { codigo: code.trim(), module: moduleKey });
      sessionStorage.setItem(`access:${moduleKey}`, JSON.stringify(r));
      setChecked(r);
    } catch (e) {
      console.error(e);
      pushAlert("Código inválido o error en la verificación.");
    }
  }

  if (!checked) {
    return (
      <div className="ext-card">
        <h3 className="ext-title">{label}</h3>
        <p className="ext-muted">
          Ingresa tu <b>código único</b> asignado en Admin para este módulo.
        </p>
        <div className="ext-form">
          <div className="f-row">
            <Field label="Código">
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Ej.: WRK-XXXX"
              />
            </Field>
            <div className="f-col" style={{ alignSelf: "end" }}>
              <button className="btn-ext" onClick={submit}>
                Validar
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return typeof onSuccess === "function" ? onSuccess(checked) : null;
}

/* ====================== GATE ESPECÍFICO TÉCNICO ====================== */
/* ====================== GATE ESPECÍFICO TÉCNICO ====================== */
function TechGate({ onSuccess }) {
  // 🔹 Nuevo: recordamos el rol técnico activo en sessionStorage
  const [roleView, setRoleView] = useState(() => {
    try {
      return sessionStorage.getItem("access:tecnico:activeRole") || null;
    } catch {
      return null;
    }
  });

  const [codes, setCodes] = useState({ taller: "", campo: "", control: "", full: "" });
  const [checked, setChecked] = useState(() => {
    const load = (k) => {
      try {
        const saved = sessionStorage.getItem(`access:tecnico:${k}`);
        return saved ? JSON.parse(saved) : null;
      } catch {
        return null;
      }
    };
    return {
      taller: load("taller"),
      campo: load("campo"),
      control: load("control"),
      full: load("full"),
    };
  });

  if (!token()) {
    return (
      <div className="ext-card">
        <h3 className="ext-title">Acceso Técnico (campo/taller/control/full)</h3>
        <p className="ext-muted">Debes iniciar sesión para entrar.</p>
        <a className="btn-ext" href="/login">
          Ir a iniciar sesión
        </a>
      </div>
    );
  }

  // 🔹 Nuevo: si ya hay códigos validados, auto-abrir el último rol o alguno válido
  useEffect(() => {
    if (roleView) return;
    if (checked.full) {
      setRoleView("full");
      return;
    }
    if (checked.campo) {
      setRoleView("campo");
      return;
    }
    if (checked.taller) {
      setRoleView("taller");
      return;
    }
    if (checked.control) {
      setRoleView("control");
      return;
    }
  }, [roleView, checked]);

  async function verify(roleKey) {
    const code = (codes[roleKey] || "").trim();
    if (!code) {
      pushAlert("Ingresa el código.");
      return;
    }
    try {
      const moduleKey = roleKey === "full" ? "full" : roleKey;
      const r = await apiPost("/codigos/verify", { codigo: code, module: moduleKey });

      const fallbackPerms =
        roleKey === "full"
          ? { taller: true, campo: true, control: true }
          : { [roleKey]: true };

      const merged = { ...r, permisos: r?.permisos || fallbackPerms };

      sessionStorage.setItem(`access:tecnico:${roleKey}`, JSON.stringify(merged));
      sessionStorage.setItem("access:tecnico:activeRole", roleKey);

      setChecked((prev) => ({ ...prev, [roleKey]: merged }));
      setRoleView(roleKey);
    } catch (e) {
      console.error(e);
      pushAlert("Código inválido o error en la verificación.");
    }
  }

  // Si ya tenemos un rol activo y sus permisos cargados, mostramos directamente el panel
  if (roleView && checked[roleView]) {
    return (
      <div className="ext-card span-2">
        <div className="ext-row-between">
          <h3 className="ext-title">
            Técnico {roleView === "full" ? "Full" : `— ${roleView}`}
          </h3>
          <button
            className="btn-neutral"
            onClick={() => {
              setRoleView(null);
              try {
                sessionStorage.removeItem("access:tecnico:activeRole");
              } catch {}
            }}
          >
            Cambiar código
          </button>
        </div>
        {typeof onSuccess === "function" ? onSuccess(checked[roleView]) : null}
      </div>
    );
  }

  // Pantalla inicial: elegir rol técnico y validar código
  return (
    <div className="ext-card">
      <h3 className="ext-title">Acceso Técnico (elige el tipo)</h3>
      <p className="ext-muted">Valida el código correspondiente a tu rol técnico.</p>

      <div className="ext-form">
        <div className="f-row">
          <Field label="Código Técnico Taller">
            <div className="ext-row">
              <input
                value={codes.taller}
                onChange={(e) => setCodes((c) => ({ ...c, taller: e.target.value }))}
                placeholder="Ej.: WRK-TALLER-XXXX"
              />
              <button
                className="btn-ext"
                style={{ marginLeft: 8 }}
                onClick={() => verify("taller")}
              >
                Validar
              </button>
            </div>
            {checked.taller && <Small>Acceso validado para Taller</Small>}
          </Field>
        </div>

        <div className="f-row">
          <Field label="Código Técnico Campo">
            <div className="ext-row">
              <input
                value={codes.campo}
                onChange={(e) => setCodes((c) => ({ ...c, campo: e.target.value }))}
                placeholder="Ej.: WRK-CAMPO-XXXX"
              />
              <button
                className="btn-ext"
                style={{ marginLeft: 8 }}
                onClick={() => verify("campo")}
              >
                Validar
              </button>
            </div>
            {checked.campo && <Small>Acceso validado para Campo</Small>}
          </Field>
        </div>

        <div className="f-row">
          <Field label="Código Técnico Control">
            <div className="ext-row">
              <input
                value={codes.control}
                onChange={(e) => setCodes((c) => ({ ...c, control: e.target.value }))}
                placeholder="Ej.: WRK-CONTROL-XXXX"
              />
              <button
                className="btn-ext"
                style={{ marginLeft: 8 }}
                onClick={() => verify("control")}
              >
                Validar
              </button>
            </div>
            {checked.control && <Small>Acceso validado para Control</Small>}
          </Field>
        </div>

        <div className="f-row">
          <Field label="Código Técnico Full">
            <div className="ext-row">
              <input
                value={codes.full}
                onChange={(e) => setCodes((c) => ({ ...c, full: e.target.value }))}
                placeholder="Ej.: WRK-FULL-XXXX"
              />
              <button
                className="btn-ext"
                style={{ marginLeft: 8 }}
                onClick={() => verify("full")}
              >
                Validar
              </button>
            </div>
            {checked.full && <Small>Acceso validado para Técnico Full</Small>}
          </Field>
        </div>
      </div>
    </div>
  );
}


/* =================================================================================
   Empresa (edita ubicación)  + Ver QR
================================================================================= */
function EmpresaModule({ access }) {
  const empresasOpt =
    Array.isArray(access?.empresas) && access.empresas.length
      ? access.empresas
      : access?.empresaId
      ? [{ id: access.empresaId, nombre: access.empresaNombre || "" }]
      : access?.empresa?.id
      ? [{ id: access.empresa.id, nombre: access.empresa.nombre || "" }]
      : [];

  const [empresaSel, setEmpresaSel] = useState(empresasOpt[0]?.id || "");
  const [empresaNombre, setEmpresaNombre] = useState(empresasOpt[0]?.nombre || "");
  const [list, setList] = useState([]);
  const [selected, setSelected] = useState("");
  const [ubic, setUbic] = useState("");

  const [qrOpen, setQrOpen] = useState(false);

  useEffect(() => {
    const e = empresasOpt.find((x) => x.id === empresaSel);
    setEmpresaNombre(e?.nombre || "");
  }, [empresaSel, empresasOpt]);

  async function load() {
    if (!empresaSel) {
      setList([]);
      setSelected("");
      setUbic("");
      return;
    }
    const r = await apiGet(`/extintores?empresaId=${empresaSel}`);
    setList(r);
    if (r.length) {
      setSelected(r[0].id);
      setUbic(r[0].ubicacion || "");
    } else {
      setSelected("");
      setUbic("");
    }
  }

  useEffect(() => {
    load();
  }, [empresaSel]);

  useEffect(() => {
    const ext = list.find((x) => x.id === selected);
    setUbic(ext?.ubicacion || "");
  }, [selected, list]);

  async function save() {
    if (!selected) return;
    await apiPatch(`/extintores/${selected}`, { ubicacion: ubic });
    pushAlert("Ubicación actualizada");
    load();
  }

  // NUEVO: resumen de estados
  const resumen = useMemo(() => {
    const total = list.length;
    let vig = 0, ven = 0, fuera = 0, retir = 0;
    for (const x of list) {
      const e = normalizeStr(x.estado);
      if (e.includes("vigent")) vig++;
      else if (e.includes("venc")) ven++;
      else if (e.includes("fuera") || e.includes("servicio")) fuera++;
      else if (e.includes("retir")) retir++;
    }
    return { total, vig, ven, fuera, retir };
  }, [list]);

  return (
    <div className="ext-card">
      <div className="ext-row-between">
        <h3 className="ext-title">Empresa — Editar ubicación</h3>
        {empresasOpt.length > 1 && (
          <div className="ext-form" style={{ margin: 0 }}>
           <Field label="Selecciona la empresa para trabajar">
  <select value={empresaSel} onChange={(e) => setEmpresaSel(e.target.value)}>
{empresasOpt.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.nombre || e.id}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        )}
      </div>

      {/* NUEVO: 5 estados generales */}
      <div className="ext-stats-row" style={{ display: "grid", gridTemplateColumns: "repeat(5, minmax(120px, 1fr))", gap: 8, marginTop: 8 }}>
        <div className="stat-card">
          <div className="stat-k">Totales</div>
          <div className="stat-v">{resumen.total}</div>
        </div>
        <div className="stat-card ok">
          <div className="stat-k">Vigentes</div>
          <div className="stat-v">{resumen.vig}</div>
        </div>
        <div className="stat-card mod">
          <div className="stat-k">Vencidos</div>
          <div className="stat-v">{resumen.ven}</div>
        </div>
        <div className="stat-card crit">
          <div className="stat-k">Fuera de servicio</div>
          <div className="stat-v">{resumen.fuera}</div>
        </div>
        <div className="stat-card">
          <div className="stat-k">Retirado</div>
          <div className="stat-v">{resumen.retir}</div>
        </div>
      </div>

      {!empresaSel && (
        <p className="ext-muted" style={{ marginTop: 8 }}>
          Tu código no está scopiado a una empresa. Pide un código con empresa asignada.
        </p>
      )}
      {empresaSel && (
        <>
          <div className="ext-form" style={{ marginTop: 10 }}>
            <div className="f-row">
              <Field label="Extintor">
                <select value={selected} onChange={(e) => setSelected(e.target.value)}>
                  <option value="">— Seleccionar —</option>
                  {list.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.id} · {x.tipo} · {x.capacidad}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Nueva ubicación">
                <input
                  value={ubic}
                  onChange={(e) => setUbic(e.target.value)}
                  placeholder="Ej.: Planta A / Piso 2 / Pasillo"
                />
              </Field>
            </div>
            <div className="f-actions">
              <button className="btn-ext" onClick={save}>
                Guardar ubicación
              </button>
              {selected && (
                <QRButton
                  value={buildIdDeepLink(selected)}
                  filename={makeQrFilename(empresaNombre, selected)}
                />
              )}
            </div>
          </div>

          <div className="ext-table-wrap" style={{ marginTop: 12 }}>
            <table className="ext-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>QR</th>
                  <th>Tipo/Agente/Cap.</th>
                  <th>Clase</th>
                  <th>Ubicación</th>
                  <th>Estado</th>
                  <th>Próx. Insp.</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {list.map((x) => (
                  <tr key={x.id}>
                    <td>{x.id}</td>
                    <td>
                      <span className="mono">{x.qr}</span>
                    </td>
                    <td>
                      {x.tipo} / {x.agente} / {x.capacidad}
                    </td>
                    <td>{x.clase}</td>
                    <td>{x.ubicacion}</td>
                    <td>{x.estado}</td>
                    <td>{(x.proxInspeccion || "").slice(0, 10)}</td>
                    <td className="ta-r">
                      <QRButton value={buildIdDeepLink(x.id)} filename={makeQrFilename(empresaNombre, x.id)} />
                    </td>
                  </tr>
                ))}
                {list.length === 0 && (
                  <tr>
                    <td colSpan={8} className="ta-c ext-muted">
                      Sin extintores en esta empresa.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <QRModal open={qrOpen} onClose={() => setQrOpen(false)} value={buildIdDeepLink(selected)} fileName={makeQrFilename(empresaNombre, selected)} />
        </>
      )}
    </div>
  );
}

// Botón reutilizable "Ver QR" que abre modal + botón descargar
function QRButton({ value, filename }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn-neutral" onClick={() => setOpen(true)}>
        Ver QR
      </button>
      <QRModal open={open} onClose={() => setOpen(false)} value={value} fileName={filename} />
    </>
  );
}

/* =================================================================================
   Técnicos
================================================================================= */
function TecnicoModule({ access }) {
  const empresasOpt =
    Array.isArray(access?.empresas) && access.empresas.length
      ? access.empresas
      : access?.empresaId
      ? [{ id: access.empresaId, nombre: access.empresaNombre || "" }]
      : access?.empresa?.id
      ? [{ id: access.empresa.id, nombre: access.empresa.nombre || "" }]
      : [];

  function getPermFlags(a) {
    if (a && typeof a.permisos === "object" && a.permisos) return a.permisos;
    const r = a?.rol;
    if (r && typeof r === "object") return r;
    if (typeof r === "string") {
      const s = r.toLowerCase();
      const f = {};
      if (s.includes("admin")) f.admin = true;
      if (s.includes("full")) {
        f.taller = true;
        f.campo = true;
        f.control = true;
      }
      if (s.includes("taller")) f.taller = true;
      if (s.includes("campo")) f.campo = true;
      if (s.includes("control")) f.control = true;
      if (s.includes("empresa")) f.empresa = true;
      return f;
    }
    return {};
  }

  const [empresaSel, setEmpresaSel] = useState(empresasOpt[0]?.id || "");
  const [empresaNombre, setEmpresaNombre] = useState(empresasOpt[0]?.nombre || "");
  const roleFlags = getPermFlags(access);
  const [list, setList] = useState([]);

  useEffect(() => {
    const e = empresasOpt.find((x) => x.id === empresaSel);
    setEmpresaNombre(e?.nombre || "");
  }, [empresaSel, empresasOpt]);

  useEffect(() => {
    async function run() {
      if (!empresaSel) {
        setList([]);
        return;
      }
      const r = await apiGet(`/extintores?empresaId=${empresaSel}`);
      setList(r);
    }
    run();
  }, [empresaSel]);

  return (
    <div className="ext-card span-2">
      <div className="ext-row-between">
        <h3 className="ext-title">Técnico — Empresa: {empresaNombre || "—"}</h3>
        {empresasOpt.length > 1 && (
          <div className="ext-form" style={{ margin: 0 }}>
           <Field label="Selecciona la empresa para trabajar">
                <select value={empresaSel} onChange={(e) => setEmpresaSel(e.target.value)}>
                  {empresasOpt.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.nombre}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        )}
      </div>

      {!empresaSel && <p className="ext-muted">Tu código no tiene empresa asignada.</p>}

      {empresaSel && (
        <TrabajadorView
          perms={roleFlags}
          extList={list}
          empresaNombre={empresaNombre}
          empresaId={empresaSel}
        />
      )}
    </div>
  );
}

/* =================================================================================
   Vistas trabajador (campo/taller/control)
================================================================================= */
function TrabajadorView({ extList, empresaNombre, empresaId, perms = {} }) {
  const [empresaAsignada] = useState(empresaNombre || "");
  const [tab, setTab] = useState(null);

  const techFull = !!perms.taller && !!perms.campo && !!perms.control;
  const allowTaller = !!perms.admin || techFull || !!perms.taller;
  const allowCampo = !!perms.admin || techFull || !!perms.campo;
  const allowControl = !!perms.admin || techFull || !!perms.control;

  useEffect(() => {
    const first = allowCampo ? "campo" : allowTaller ? "taller" : allowControl ? "control" : null;
    if (first) setTab(first);
  }, [allowCampo, allowTaller, allowControl]);

  function safeSetTab(next) {
    const ok = next === "taller" ? allowTaller : next === "campo" ? allowCampo : allowControl;
    if (ok) setTab(next);
    else pushAlert("No tienes permiso para esta sección.");
  }

  if (!allowCampo && !allowTaller && !allowControl) {
    return (
      <section className="ext-card span-2">
        <h3 className="ext-title">Acciones del trabajador</h3>
        <p className="ext-muted">Tu código no tiene permisos de técnico para esta empresa.</p>
      </section>
    );
  }

  return (
    <div className="ext-grid">
      

      <section className="ext-card span-2">
        <div className="ext-row-between">
          <h3 className="ext-title">Acciones del trabajador</h3>
          <div className="ext-roles">
            <button
              className={`seg ${tab === "taller" ? "active" : ""}`}
              onClick={() => safeSetTab("taller")}
              disabled={!allowTaller}
            >
              Inspección de taller
            </button>
            <button
              className={`seg ${tab === "campo" ? "active" : ""}`}
              onClick={() => safeSetTab("campo")}
              disabled={!allowCampo}
            >
              Inspección de campo
            </button>
            <button
              className={`seg ${tab === "control" ? "active" : ""}`}
              onClick={() => safeSetTab("control")}
              disabled={!allowControl}
            >
              Control (crear/editar)
            </button>
          </div>
        </div>

        {tab === "taller" && allowTaller && (
          <TallerForm empresa={empresaAsignada} empresaId={empresaId} extList={extList} />
        )}
        {tab === "campo" && allowCampo && (
          <CampoForm empresa={empresaAsignada} empresaId={empresaId} extList={extList} />
        )}
        {tab === "control" && allowControl && (
          <ControlForm empresa={empresaAsignada} empresaId={empresaId} extList={extList} />
        )}
      </section>
    </div>
  );
}

/* =================================================================================
   Modal y Thumb
================================================================================= */
function Modal({ open, onClose, title, children, downloadPdfName }) {
  const cardRef = useRef(null);
  if (!open) return null;

  async function onDownload() {
    try {
      await exportNodeToPDF(cardRef.current, downloadPdfName || "inspeccion.pdf");
    } catch (e) {
      console.error(e);
      pushAlert("No se pudo generar el PDF.");
    }
  }

  return (
    <div className="ext-modal">
      <div className="ext-modal-backdrop" onClick={onClose} />
      <div className="ext-modal-card" ref={cardRef}>
        <div className="ext-modal-header">
          <h4>{title}</h4>
          <div className="ext-row" style={{ gap: 8 }}>
            {downloadPdfName && (
              <button className="btn-neutral" onClick={onDownload} title="Descargar PDF">
                Descargar PDF
              </button>
            )}
            <button className="ext-modal-close" onClick={onClose}>×</button>
          </div>
        </div>
        <div className="ext-modal-body">{children}</div>
      </div>
    </div>
  );
}

function ImageThumb({ file }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => setSrc(String(e.target?.result || ""));
    reader.readAsDataURL(file);
  }, [file]);
  if (!file) return null;
  return <img className="ext-thumb" src={src} alt="Evidencia" />;
}

/* =================================================================================
   Helpers de geolocalización (se mantienen para otros usos, pero ya no se usan en Ubicación)
================================================================================= */
async function getCurrentGPSString() {
  if (!("geolocation" in navigator)) throw new Error("Sin geolocalización en este navegador");
  return await new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude, accuracy } = pos.coords || {};
        const txt = `lat:${latitude?.toFixed(6)}, lon:${longitude?.toFixed(6)}${accuracy ? ` (±${Math.round(accuracy)}m)` : ""}`;
        resolve(txt);
      },
      (err) => reject(err),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  });
}

/* =================================================================================
   Taller
================================================================================= */
function TallerForm({ empresa, empresaId, extList }) {
  const [extSel, setExtSel] = useState("");
  const currentExt = useMemo(
    () => extList.find((x) => x.id === extSel),
    [extSel, extList]
  );
  const tkey = typeKey(currentExt?.tipo);
  const [creating, setCreating] = useState(false);
  const [meta, setMeta] = useState({ fecha: nowLocalISO(), lugar: "Taller", estado: "Moderado" });

  const [baseDefs, setBaseDefs] = useState([]);
  const [defs, setDefs] = useState([]);
  const [checks, setChecks] = useState({});
  const [obs, setObs] = useState({});
  const [files, setFiles] = useState({});
  const [hist, setHist] = useState([]);

  const [openDetalle, setOpenDetalle] = useState(false);
  const [detalleData, setDetalleData] = useState(null);

  useEffect(() => {
    async function loadDefs() {
      const r = await apiGet(`/extintores/procesos?tipo=TALLER`);
      setBaseDefs(r || []);
    }
    loadDefs();
  }, []);

  useEffect(() => {
    // merge por tipo + agregar proceso virtual de Ubicación
    const virtual = makeTypeVirtualDefs(tkey, "t");
    const withUbic = [...virtual, makeUbicacionVirtual("t")];
    const merged = mergeDefs(baseDefs, withUbic, tkey);
    setDefs(merged);
    setChecks((prev) => {
      const next = { ...prev };
      for (const d of merged) if (!(d.key in next)) next[d.key] = "si";
      return next;
    });
    setObs((prev) => {
      const next = { ...prev };
      for (const d of merged) if (!(d.key in next)) next[d.key] = "";
      return next;
    });
  }, [tkey, baseDefs]);

  useEffect(() => {
    if (!extSel && extList.length) setExtSel(extList[0].id);
  }, [extList, extSel]);

  useEffect(() => {
    setCreating(false);
    setMeta({ fecha: nowLocalISO(), lugar: "Taller", estado: "Moderado" });
    setFiles({});
    async function loadHist() {
      if (!extSel) {
        setHist([]);
        return;
      }
      const r = await apiGet(`/extintores/${extSel}/inspecciones`);
      setHist(r);
    }
    if (extSel) loadHist();
  }, [extSel]);

  const setYN = (key, v) => setChecks((prev) => ({ ...prev, [key]: v }));
  const setOb = (key, v) => setObs((prev) => ({ ...prev, [key]: v }));
  const setFile = (key, f) => setFiles((prev) => ({ ...prev, [key]: f }));

  async function guardarInspeccion() {
    if (!extSel) return;

    try {
      const procesos = await apiGet(`/extintores/procesos?tipo=TALLER`).catch(() => []);
      const byKey   = new Map((procesos || []).filter(p => p.key).map(p => [p.key, p]));
      const byLabel = new Map((procesos || []).filter(p => p.label).map(p => [normalizeStr(p.label), p]));

      const usados = new Set();
      const respuestas = await Promise.all(
        (defs || []).map(async (d) => {
          let pid = d?.id;
          if (pid == null && d?.key   && byKey.has(d.key))                  pid = byKey.get(d.key).id;
          if (pid == null && d?.label && byLabel.has(normalizeStr(d.label))) pid = byLabel.get(normalizeStr(d.label)).id;

          if (pid && usados.has(pid)) return null;
          if (pid) usados.add(pid);

          return {
            procesoId: pid || undefined,
            key: d.key,
            resultado: checks[d.key] ?? null,
            observacion: obs[d.key] || "",
            fotoUrl: files[d.key] ? await readFileAsDataURL(files[d.key]) : null,
          };
        })
      );

      const limpias = respuestas.filter(Boolean);
      const payload = {
        extintorId: extSel,
        tipo: "TALLER",
        fecha: new Date(meta.fecha).toISOString(),
        lugar: (meta.lugar || "Taller").trim(),
        estado: (meta.estado || "Moderado").trim(),
        respuestas: limpias,
      };

      await apiPost(`/extintores/inspecciones`, payload);
      pushAlert("Inspección guardada");
      setCreating(false);
      const r = await apiGet(`/extintores/${extSel}/inspecciones`);
      setHist(r);
    } catch (e) {
      console.error(e);
      let msg = "Error creando inspección";
      try { msg = JSON.parse(e.message)?.message || msg; } catch {}
      pushAlert(msg);
    }
  }

  async function verDetalle(row) {
    try {
      const det = await apiGet(`/extintores/inspecciones/${row.id}`);
      setDetalleData(det);
      setOpenDetalle(true);
    } catch {
      pushAlert("No se pudo cargar el detalle.");
    }
  }

  return (
    <>
      <p className="ext-muted">
        Empresa: <b>{empresa}</b>. Selecciona el extintor.
      </p>

      <div className="ext-form" style={{ marginBottom: 10 }}>
        <div className="f-row">
          <Field label="Extintor">
            <select value={extSel} onChange={(e) => setExtSel(e.target.value)}>
              <option value="">— Seleccionar extintor —</option>
              {extList.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.id} · {x.tipo} · {x.capacidad}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </div>

      {extSel && (
        <div className="ext-flex">
          <div className="ext-diagram-meta">
            <div className="ext-kv">
              <div><span className="kv-k">Tipo</span><span className="kv-v">{currentExt?.tipo || "—"}</span></div>
              <div><span className="kv-k">Agente</span><span className="kv-v">{currentExt?.agente || "—"}</span></div>
              <div><span className="kv-k">Capacidad</span><span className="kv-v">{currentExt?.capacidad || "—"}</span></div>
              <div><span className="kv-k">Clase</span><span className="kv-v">{currentExt?.clase || "—"}</span></div>
            </div>
            <TypeLegend tkey={tkey} />
          </div>

          <div className="ext-diagram-wrap">
            <ExtintorSVG tipo={currentExt?.tipo} hideLegend />
          </div>
        </div>
      )}

      {!extSel && <p className="ext-muted">Elige un extintor para continuar.</p>}

      {extSel && !creating && (
        <div className="f-actions" style={{ marginBottom: 12 }}>
          <button className="btn-ext" onClick={() => setCreating(true)}>
            Crear inspección
          </button>
          <QRButton value={buildIdDeepLink(currentExt?.id || extSel)} filename={makeQrFilename(empresa, extSel)} />
        </div>
      )}

      {extSel && creating && (
        <>
          <form className="ext-form" onSubmit={(e) => e.preventDefault()}>
            <div className="f-row">
              <Field label="Fecha y hora">
                <input
                  type="datetime-local"
                  value={meta.fecha}
                  onChange={(e) => setMeta((m) => ({ ...m, fecha: e.target.value }))}
                />
              </Field>
              <Field label="Lugar / Área">
                <input
                  value={meta.lugar}
                  onChange={(e) => setMeta((m) => ({ ...m, lugar: e.target.value }))}
                  placeholder="Ej.: Taller central"
                />
              </Field>
              <Field label="Estado general">
                <select
                  value={meta.estado}
                  onChange={(e) => setMeta((m) => ({ ...m, estado: e.target.value }))}
                >
                  <option value="">Seleccionar…</option>
                  <option>Estable</option>
                  <option>Moderado</option>
                  <option>Crítico</option>
                </select>
              </Field>
            </div>
          </form>

          <div className="ext-check-wrap">
            <h4 className="ext-title" style={{ marginBottom: 8 }}>
              Inspección de taller — checklist
            </h4>
            <table className="ext-check-table">
              <thead>
                <tr>
                  <th>Punto de inspección</th>
                  <th>Observaciones</th>
                  <th className="W-yn">SI</th>
                  <th className="W-yn">NO</th>
                  <th>Evidencia</th>
                </tr>
              </thead>
              <tbody>
                {defs.map((p) => (
                  <tr key={p.key || p.id}>
<td>{renderProcesoNombre(p)}</td>

                    <td>
                      <div className="ext-row" style={{ gap: 6 }}>
                        <input
                          className="obs-input"
                          value={obs[p.key] || ""}
                          onChange={(e) => setOb(p.key, e.target.value)}
                          placeholder="Escribe observaciones…"
                        />
                      </div>
                    </td>
                    <td className="ta-c">
                      <label className="yn">
                        <input
                          type="radio"
                          name={`t-${p.key}`}
                          checked={checks[p.key] === "si"}
                          onChange={() => setYN(p.key, "si")}
                        />
                        <span />
                      </label>
                    </td>
                    <td className="ta-c">
                      <label className="yn">
                        <input
                          type="radio"
                          name={`t-${p.key}`}
                          checked={checks[p.key] === "no"}
                          onChange={() => setYN(p.key, "no")}
                        />
                        <span />
                      </label>
                    </td>
                    <td>
                      <input
                        className="file-mini"
                        type="file"
                        accept="image/*"
                        onChange={(e) => setFile(p.key, e.target.files?.[0])}
                      />
                      {files[p.key] && <ImageThumb file={files[p.key]} />}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="f-actions" style={{ marginTop: 12 }}>
              <button className="btn-ext" onClick={guardarInspeccion}>
                Guardar inspección
              </button>
              <button className="btn-neutral" onClick={() => setCreating(false)}>
                Cancelar
              </button>
            </div>
          </div>
        </>
      )}

      {extSel && (
        <div style={{ marginTop: 16 }}>
          <h4 className="ext-title" style={{ marginBottom: 8 }}>
            Historial de inspección — {extSel}
          </h4>
          <div className="ext-table-wrap">
            <table className="ext-table">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {hist.length === 0 && (
                  <tr>
                    <td colSpan={3} className="ta-c ext-muted">
                      Sin registros para este extintor.
                    </td>
                  </tr>
                )}
                {hist.map((h) => (
                  <tr key={h.id}>
                    <td>{new Date(h.fecha).toLocaleString()}</td>
                    <td>
                      <Chip v={h.estado} />
                    </td>
                    <td className="ta-r">
                      <button className="link" onClick={() => verDetalle(h)}>
                        Ver detalle
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={openDetalle}
        onClose={() => setOpenDetalle(false)}
        title={`Detalle de inspección ${detalleData?.id || ""}`}
        downloadPdfName={detalleData ? `Inspeccion-${detalleData.id}.pdf` : undefined}
      >
        {!detalleData && <p className="ext-muted">No hay datos.</p>}
        {detalleData && (
          <>
            <div className="ext-kv" style={{ marginTop: 0 }}>
              <div>
                <span className="kv-k">Fecha</span>
                <span className="kv-v">{new Date(detalleData.fecha).toLocaleString()}</span>
              </div>
              <div>
                <span className="kv-k">Tipo</span>
                <span className="kv-v">{detalleData.tipo}</span>
              </div>
              <div>
                <span className="kv-k">Lugar</span>
                <span className="kv-v">{detalleData.lugar}</span>
              </div>
              <div>
                <span className="kv-k">Estado</span>
                <span className="kv-v"><Chip v={detalleData.estado} /></span>
              </div>
            </div>
            <InspectionDetail rows={detalleData.respuestas} tipo={detalleData.tipo} />
          </>
        )}
      </Modal>
    </>
  );
}

/* =================================================================================
   Campo
================================================================================= */
function CampoForm({ empresa, empresaId, extList }) {
  const [extSel, setExtSel] = useState("");
  const currentExt = useMemo(
    () => extList.find((x) => x.id === extSel),
    [extSel, extList]
  );
  const tkey = typeKey(currentExt?.tipo);
  const [creating, setCreating] = useState(false);
  const [meta, setMeta] = useState({ fecha: nowLocalISO(), lugar: "Campo", estado: "Estable" });

  const [baseDefs, setBaseDefs] = useState([]);
  const [defs, setDefs] = useState([]);
  const [checks, setChecks] = useState({});
  const [obs, setObs] = useState({});
  const [files, setFiles] = useState({});
  const [hist, setHist] = useState([]);

  const [openDetalle, setOpenDetalle] = useState(false);
  const [detalleData, setDetalleData] = useState(null);

  useEffect(() => {
    async function loadDefs() {
      const r = await apiGet(`/extintores/procesos?tipo=CAMPO`);
      setBaseDefs(r || []);
    }
    loadDefs();
  }, []);

  useEffect(() => {
    const virtual = makeTypeVirtualDefs(tkey, "c");
    const withUbic = [...virtual, makeUbicacionVirtual("c")];
    const merged = mergeDefs(baseDefs, withUbic, tkey);
    setDefs(merged);
    setChecks((prev) => {
      const next = { ...prev };
      for (const d of merged) if (!(d.key in next)) next[d.key] = "si";
      return next;
    });
    setObs((prev) => {
      const next = { ...prev };
      for (const d of merged) if (!(d.key in next)) next[d.key] = "";
      return next;
    });
  }, [tkey, baseDefs]);

  useEffect(() => {
    if (!extSel && extList.length) setExtSel(extList[0].id);
  }, [extList, extSel]);

  useEffect(() => {
    setCreating(false);
    setMeta({ fecha: nowLocalISO(), lugar: "Campo", estado: "Estable" });
    setFiles({});
    async function loadHist() {
      if (!extSel) {
        setHist([]);
        return;
      }
      const r = await apiGet(`/extintores/${extSel}/inspecciones`);
      setHist(r);
    }
    if (extSel) loadHist();
  }, [extSel]);

  const setYN = (key, v) => setChecks((prev) => ({ ...prev, [key]: v }));
  const setOb = (key, v) => setObs((prev) => ({ ...prev, [key]: v }));
  const setFile = (key, f) => setFiles((prev) => ({ ...prev, [key]: f }));

  async function guardarInspeccion() {
    if (!extSel) return;

    try {
      // Trae procesos si existen, pero NO abortes si viene vacío
      let procesos = [];
      try { procesos = await apiGet(`/extintores/procesos?tipo=CAMPO`); } catch {}
      const byKey   = new Map(procesos.filter(p => p.key).map(p => [p.key, p]));
      const byLabel = new Map(procesos.filter(p => p.label).map(p => [normalizeStr(p.label), p]));

      const usados = new Set();
      const respuestas = await Promise.all(
        (defs || []).map(async (d) => {
          let pid = d?.id;
          if (pid == null && d?.key   && byKey.has(d.key))                  pid = byKey.get(d.key).id;
          if (pid == null && d?.label && byLabel.has(normalizeStr(d.label))) pid = byLabel.get(normalizeStr(d.label)).id;

          if (pid && usados.has(pid)) return null;
          if (pid) usados.add(pid);

          return {
            procesoId: pid || undefined,
            key: d.key,
            resultado: checks[d.key] ?? null,
            observacion: obs[d.key] || "",
            fotoUrl: files[d.key] ? await readFileAsDataURL(files[d.key]) : null,
          };
        })
      );

      const limpias = respuestas.filter(Boolean); // puede venir sólo con keys
      const payload = {
        extintorId: extSel,
        tipo: "CAMPO",
        fecha: new Date(meta.fecha).toISOString(),
        lugar: (meta.lugar || "Campo").trim(),
        estado: (meta.estado || "Estable").trim(),
        respuestas: limpias,
      };

      await apiPost(`/extintores/inspecciones`, payload);
      pushAlert("Inspección guardada");
      setCreating(false);
      const r = await apiGet(`/extintores/${extSel}/inspecciones`);
      setHist(r);
    } catch (e) {
      console.error(e);
      const msg = (e && (e.message || e.toString())).includes("Failed to fetch")
        ? "No se pudo contactar la API (CORS/URL/servidor)."
        : (() => { try { return JSON.parse(e.message)?.message || "Error creando inspección"; } catch { return "Error creando inspección"; } })();
      pushAlert(msg);
    }
  }

  return (
    <>
      <p className="ext-muted">
        Empresa: <b>{empresa}</b>. Selecciona el extintor.
      </p>

      <div className="ext-form" style={{ marginBottom: 10 }}>
        <div className="f-row">
          <Field label="Extintor">
            <select value={extSel} onChange={(e) => setExtSel(e.target.value)}>
              <option value="">— Seleccionar extintor —</option>
              {extList.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.id} · {x.tipo} · {x.capacidad}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </div>

      {extSel && (
        <div className="ext-flex">
          <div className="ext-diagram-meta">
            <div className="ext-kv">
              <div><span className="kv-k">Tipo</span><span className="kv-v">{currentExt?.tipo || "—"}</span></div>
              <div><span className="kv-k">Agente</span><span className="kv-v">{currentExt?.agente || "—"}</span></div>
              <div><span className="kv-k">Capacidad</span><span className="kv-v">{currentExt?.capacidad || "—"}</span></div>
              <div><span className="kv-k">Clase</span><span className="kv-v">{currentExt?.clase || "—"}</span></div>
            </div>
            <TypeLegend tkey={tkey} />
          </div>

          <div className="ext-diagram-wrap">
            <ExtintorSVG tipo={currentExt?.tipo} hideLegend />
          </div>
        </div>
      )}

      {!extSel && <p className="ext-muted">Elige un extintor para continuar.</p>}

      {extSel && !creating && (
        <div className="f-actions" style={{ marginBottom: 12 }}>
          <button className="btn-ext" onClick={() => setCreating(true)}>
            Crear inspección
          </button>
          <QRButton value={buildIdDeepLink(currentExt?.id || extSel)} filename={makeQrFilename(empresa, extSel)} />
        </div>
      )}

      {extSel && creating && (
        <>
          <form className="ext-form" onSubmit={(e) => e.preventDefault()}>
            <div className="f-row">
              <Field label="Fecha y hora">
                <input
                  type="datetime-local"
                  value={meta.fecha}
                  onChange={(e) => setMeta((m) => ({ ...m, fecha: e.target.value }))}
                />
              </Field>
              <Field label="Lugar / Ubicación detectada">
                <input
                  value={meta.lugar}
                  onChange={(e) => setMeta((m) => ({ ...m, lugar: e.target.value }))}
                  placeholder="Ej.: Planta A / Pasillo norte"
                />
              </Field>
              <Field label="Estado general">
                <select
                  value={meta.estado}
                  onChange={(e) => setMeta((m) => ({ ...m, estado: e.target.value }))}
                >
                  <option value="">Seleccionar…</option>
                  <option>Estable</option>
                  <option>Moderado</option>
                  <option>Crítico</option>
                </select>
              </Field>
            </div>
          </form>

          <div className="ext-check-wrap">
            <h4 className="ext-title" style={{ marginBottom: 8 }}>
              Inspección de campo — checklist
            </h4>
            <table className="ext-check-table">
              <thead>
                <tr>
                  <th>Punto de inspección</th>
                  <th>Observaciones</th>
                  <th className="w-yn">SI</th>
                  <th className="w-yn">NO</th>
                  <th>Evidencia</th>
                </tr>
              </thead>
              <tbody>
                {defs.map((p) => (
                  <tr key={p.key || p.id}>
<td>{renderProcesoNombre(p)}</td>

                    <td>
                      <div className="ext-row" style={{ gap: 6 }}>
                        <input
                          className="obs-input"
                          value={obs[p.key] || ""}
                          onChange={(e) => setOb(p.key, e.target.value)}
                          placeholder="Escribe observaciones…"
                        />
                      </div>
                    </td>
                    <td className="ta-c">
                      <label className="yn">
                        <input
                          type="radio"
                          name={`c-${p.key}`}
                          checked={checks[p.key] === "si"}
                          onChange={() => setYN(p.key, "si")}
                        />
                        <span />
                      </label>
                    </td>
                    <td className="ta-c">
                      <label className="yn">
                        <input
                          type="radio"
                          name={`c-${p.key}`}
                          checked={checks[p.key] === "no"}
                          onChange={() => setYN(p.key, "no")}
                        />
                        <span />
                      </label>
                    </td>
                    <td>
                      <input
                        className="file-mini"
                        type="file"
                        accept="image/*"
                        onChange={(e) => setFile(p.key, e.target.files?.[0])}
                      />
                      {files[p.key] && <ImageThumb file={files[p.key]} />}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="f-actions" style={{ marginTop: 12 }}>
              <button className="btn-ext" onClick={guardarInspeccion}>
                Guardar
              </button>
              <button className="btn-neutral" onClick={() => setCreating(false)}>
                Cancelar
              </button>
            </div>
          </div>
        </>
      )}

      {extSel && (
        <div style={{ marginTop: 16 }}>
          <h4 className="ext-title" style={{ marginBottom: 8 }}>
            Historial de inspección — {extSel}
          </h4>
          <div className="ext-table-wrap">
            <table className="ext-table">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {hist.length === 0 && (
                  <tr>
                    <td colSpan={3} className="ta-c ext-muted">
                      Sin registros para este extintor.
                    </td>
                  </tr>
                )}
                {hist.map((h) => (
                  <tr key={h.id}>
                    <td>{new Date(h.fecha).toLocaleString()}</td>
                    <td>
                      <Chip v={h.estado} />
                    </td>
                    <td className="ta-r">
                      <button
                        className="link"
                        onClick={async () => {
                          try {
                            const det = await apiGet(`/extintores/inspecciones/${h.id}`);
                            setDetalleData(det);
                            setOpenDetalle(true);
                          } catch {
                            pushAlert("No se pudo cargar el detalle.");
                          }
                        }}
                      >
                        Ver detalle
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={openDetalle}
        onClose={() => setOpenDetalle(false)}
        title={`Detalle de inspección ${detalleData?.id || ""}`}
        downloadPdfName={detalleData ? `Inspeccion-${detalleData.id}.pdf` : undefined}
      >
        {!detalleData && <p className="ext-muted">No hay datos.</p>}
        {detalleData && (
          <>
            <div className="ext-kv" style={{ marginTop: 0 }}>
              <div>
                <span className="kv-k">Fecha</span>
                <span className="kv-v">{new Date(detalleData.fecha).toLocaleString()}</span>
              </div>
              <div>
                <span className="kv-k">Tipo</span>
                <span className="kv-v">{detalleData.tipo}</span>
              </div>
              <div>
                <span className="kv-k">Lugar</span>
                <span className="kv-v">{detalleData.lugar}</span>
              </div>
              <div>
                <span className="kv-k">Estado</span>
                <span className="kv-v">
                  <Chip v={detalleData.estado} />
                </span>
              </div>
            </div>
            <InspectionDetail rows={detalleData.respuestas} tipo={detalleData.tipo} />
          </>
        )}
      </Modal>
    </>
  );
}

/* =================================================================================
   Control: CREAR / EDITAR ficha
   — QR único = deep link con ID
   — Botón "Crear QR" mantiene consistencia
   — Descarga: "<Empresa> - <ID>.png"
   — NUEVO: Botón "Auto ID"
================================================================================= */
function ControlForm({ empresa, empresaId, extList }) {
  const [extSel, setExtSel] = useState(""); // id o "__NEW__"
  const isNew = extSel === "__NEW__";
  const [form, setForm] = useState({
    id: "",
    qr: "",
    tipo: "",
    agente: "",
    capacidad: "",
    clase: "",
    edificio: "",
    piso: "",
    area: "",
    estado: "",
    proxInspeccion: "",
  });

  const [qrOpen, setQrOpen] = useState(false);

  useEffect(() => {
    if (!extSel || isNew) {
      setForm({
        id: "",
        qr: "",
        tipo: "",
        agente: "",
        capacidad: "",
        clase: "",
        edificio: "",
        piso: "",
        area: "",
        estado: "",
        proxInspeccion: "",
      });
      return;
    }
    const x = extList.find((e) => e.id === extSel);
    if (!x) return;
    const parts = (x.ubicacion || "").split("/").map((s) => s.trim());
    setForm({
      id: x.id,
      qr: x.qr,
      tipo: x.tipo,
      agente: x.agente,
      capacidad: x.capacidad,
      clase: x.clase,
      edificio: parts[0] || "",
      piso: parts[1] || "",
      area: parts[2] || "",
      estado: x.estado || "",
      proxInspeccion: x.proxInspeccion ? String(x.proxInspeccion).slice(0, 10) : "",
    });
  }, [extSel, isNew, extList]);

  function setVal(k, v) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  // Generador de ID automático (similar concepto al QR actual)
  function genId() {
    const n = Date.now().toString(36).toUpperCase();
    const r = Math.random().toString(36).slice(2, 6).toUpperCase();
    const newId = `EXT-${n}-${r}`;
    setForm((f) => ({ ...f, id: newId, qr: newId }));
  }

  async function save() {
    const ubicacion = [form.edificio, form.piso, form.area].filter(Boolean).join(" / ");
    const idTrim = (form.id || "").trim();

    // Almacena en BD: qr = id (clave única simple)
    const payload = {
      id: idTrim,
      qr: idTrim,
      empresaId,
      tipo: form.tipo,
      agente: form.agente,
      capacidad: form.capacidad,
      clase: form.clase,
      ubicacion,
      estado: form.estado,
      proxInspeccion: form.proxInspeccion ? new Date(form.proxInspeccion).toISOString() : null,
    };
    if (isNew) {
      if (!idTrim) {
        pushAlert("ID es obligatorio.");
        return;
      }
      await apiPost(`/extintores`, payload);
      pushAlert("Extintor creado");
      window.location.reload();
    } else {
      await apiPatch(`/extintores/${extSel}`, payload);
      pushAlert("Extintor actualizado");
      window.location.reload();
    }
  }

  // Crear QR que siempre sea el deep link al ID actual
  function createQr() {
    const baseId = (form.id || "").trim();
    if (!baseId) {
      pushAlert("Primero define el ID del extintor.");
      return;
    }
    const link = buildIdDeepLink(baseId);
    setForm((f) => ({ ...f, qr: baseId }));
    setQrOpen(true); // abre modal con QR del link (se pasa más abajo)
  }

  return (
    <>
      <p className="ext-muted">
        Empresa: <b>{empresa}</b>. Crea o edita la ficha del extintor.
        <br />
        <Small>
          Aviso: campos de fabricación / recarga / hidrostática / serie aún no existen en BD (no
          se guardan).
        </Small>
      </p>

      <div className="ext-form" style={{ marginBottom: 10 }}>
        <div className="f-row">
          <Field label="Extintor">
            <select value={extSel} onChange={(e) => setExtSel(e.target.value)}>
              <option value="">— Seleccionar —</option>
              <option value="__NEW__">+ Crear nuevo extintor…</option>
              {extList.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.id} · {x.tipo} · {x.capacidad}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </div>

      {(isNew || extSel) && (
        <form className="ext-form" onSubmit={(e) => e.preventDefault()}>
          <div className="f-row">
            <Field label="ID único extintor">
              <div className="ext-row">
                <input
                  value={form.id}
                  onChange={(e) => setVal("id", e.target.value)}
                  placeholder="Ej.: EXT-000990"
                  disabled={!isNew}
                />
                {isNew && (
                  <button
                    type="button"
                    className="btn-neutral"
                    style={{ marginLeft: 8 }}
                    onClick={genId}
                  >
                    Auto ID
                  </button>
                )}
              </div>
              <Small>El ID define el QR y a dónde te lleva el escaneo.</Small>
            </Field>
            <Field label="Código QR">
              <div className="ext-row">
                <input
                  value={form.qr}
                  onChange={(e) => setVal("qr", e.target.value)}
                  placeholder={isNew ? "El QR será igual al ID" : "QR bloqueado"}
                  disabled
                />
                <button
                  type="button"
                  className="btn-neutral"
                  style={{ marginLeft: 8 }}
                  onClick={createQr}
                >
                  Crear QR
                </button>
              </div>
              <Small>
                El QR que se muestra/descarga codifica un enlace público con el <b>ID</b> para que cada extintor lleve a su propia ficha.
              </Small>
            </Field>
          </div>

          <div className="f-row">
            <Field label="Tipo">
              <select value={form.tipo} onChange={(e) => setVal("tipo", e.target.value)}>
                <option value="">Seleccionar…</option>
                <option>Polvo ABC</option>
                <option>CO₂</option>
                <option>Espuma (AFFF)</option>
                <option>Agua a presión</option>
              </select>
            </Field>
            <Field label="Agente">
              <input
                value={form.agente}
                onChange={(e) => setVal("agente", e.target.value)}
                placeholder="Ej.: Monoamónico"
              />
            </Field>
            <Field label="Capacidad">
              <input
                value={form.capacidad}
                onChange={(e) => setVal("capacidad", e.target.value)}
                placeholder="Ej.: 6 kg / 10 lb"
              />
            </Field>
          </div>

          <div className="f-row">
            <Field label="Clase / Rating">
              <input
                value={form.clase}
                onChange={(e) => setVal("clase", e.target.value)}
                placeholder="Ej.: 2A:10B:C"
              />
            </Field>
            <Field label="Ubicación - Edificio">
              <input
                value={form.edificio}
                onChange={(e) => setVal("edificio", e.target.value)}
                placeholder="Planta A"
              />
            </Field>
            <Field label="Piso">
              <input value={form.piso} onChange={(e) => setVal("piso", e.target.value)} placeholder="1" />
            </Field>
          </div>

          <div className="f-row">
            <Field label="Área / Punto">
              <input value={form.area} onChange={(e) => setVal("area", e.target.value)} placeholder="Bodega" />
            </Field>
            <Field label="Próx. inspección">
              <input
                type="date"
                value={form.proxInspeccion}
                onChange={(e) => setVal("proxInspeccion", e.target.value)}
              />
            </Field>
            <Field label="Estado">
              <select value={form.estado} onChange={(e) => setVal("estado", e.target.value)}>
                <option value="">Seleccionar…</option>
                <option>Vigente</option>
                <option>Vencido</option>
                <option>Fuera de servicio</option>
                <option>Retirado</option>
              </select>
            </Field>
          </div>

          <div className="f-actions">
            <button className="btn-ext" onClick={save}>
              {isNew ? "Crear extintor" : "Guardar cambios"}
            </button>
            <button className="btn-neutral" onClick={() => window.history.back()}>
              Cancelar
            </button>
            {(form.id || form.qr) && (
              <QRButton
                value={buildIdDeepLink(form.id || "extintor")}
                filename={makeQrFilename(empresa, form.id || "extintor")}
              />
            )}
          </div>

          <QRModal
            open={qrOpen}
            onClose={() => setQrOpen(false)}
            value={buildIdDeepLink(form.id || "extintor")}
            fileName={makeQrFilename(empresa, form.id || "extintor")}
          />
        </form>
      )}
    </>
  );
}

/* =================================================================================
   Tabla de detalle (modal)
================================================================================= */

function InspectionDetail({ rows, tipo }) {
  const [mapaProcesos, setMapaProcesos] = useState({}); // procesoId -> label
  const [imgOpen, setImgOpen] = useState(false);
  const [imgSrc, setImgSrc] = useState("");

  useEffect(() => {
    let cancel = false;
    async function load() {
      try {
        if (!tipo) return;
        const t = String(tipo || "").toUpperCase();
        const r = await apiGet(`/extintores/procesos?tipo=${encodeURIComponent(t)}`);
        const map = {};
        (Array.isArray(r) ? r : []).forEach(p => {
          if (p && (p.id != null)) map[p.id] = p.label || p.key || `Proceso ${p.id}`;
        });
        if (!cancel) setMapaProcesos(map);
      } catch {
        /* sin mapa si falla */
      }
    }
    load();
    return () => { cancel = true; };
  }, [tipo]);

  const rowsArr = Array.isArray(rows) ? rows : [];

  function prettyPunto(row) {
    const lbl =
      row?.proceso?.label ||
      (row?.procesoId != null ? mapaProcesos[row.procesoId] : null);
    const key = row?.proceso?.key || row?.key;
    const nice = renderProcesoNombre({ label: lbl, key });
    return nice || lbl || key || "—";
  }

  return (
    <>
      <table className="ext-check-table">
        <thead>
          <tr>
            <th>Punto</th>
            <th>Resultado</th>
            <th>Observaciones</th>
            <th>Evidencia</th>
          </tr>
        </thead>
        <tbody>
          {rowsArr.length === 0 && (
            <tr>
              <td colSpan={4} className="ta-c ext-muted">Sin datos.</td>
            </tr>
          )}
          {rowsArr.map((r, i) => (
            <tr key={i}>
              <td>{prettyPunto(r)}</td>
              <td>{r?.resultado ?? "—"}</td>
              <td>{r?.observacion || <span className="muted">—</span>}</td>
              <td>
                {r?.fotoUrl ? (
                  <div className="ext-row" style={{ alignItems: "center", gap: 8 }}>
                    <img className="ext-thumb" src={r.fotoUrl} alt="Evidencia" />
                    <button
                      type="button"
                      className="btn-neutral"
                      style={{ padding: "4px 8px", fontSize: 12 }}
                      onClick={() => { setImgSrc(r.fotoUrl); setImgOpen(true); }}
                    >
                      Ver
                    </button>
                  </div>
                ) : (
                  <span className="muted">—</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <Modal
        open={imgOpen}
        onClose={() => setImgOpen(false)}
        title="Evidencia"
      >
        {imgSrc ? (
          <img
            src={imgSrc}
            alt="Evidencia"
            style={{ maxWidth: "100%", height: "auto", borderRadius: 8 }}
          />
        ) : (
          <p className="ext-muted">Sin imagen.</p>
        )}
      </Modal>
    </>
  );
}




/* =================================================================================
   ADMIN PANEL
   Cambios pedidos:
   - Admin visible en tablas
   - NO puede suspenderse/reactivarse/eliminarse a sí mismo
   - NO puede cambiarse su propio rol ni asignarse correo
   - Asignar empresas: payload robusto
   - Asignar correo: selector con búsqueda + fallback
================================================================================= */

// Selector de correo con búsqueda (usa /usuarios?q=... si existe; si no, hace fallback a correos vistos en códigos)
function EmailPicker({ value, onChange, codigos, placeholder = "usuario@correo.com" }) {
  const [q, setQ] = useState("");
  const [opts, setOpts] = useState([]);

  useEffect(() => {
    let cancel = false;
    async function search() {
      const query = q.trim();
      try {
        const r = await apiGet(`/usuarios?limit=50${query ? `&q=${encodeURIComponent(query)}` : ""}`);
        const emails = Array.from(
          new Set(
            (Array.isArray(r) ? r : [])
              .map((u) => u.email || u.correo)
              .filter(Boolean)
          )
        );
        if (!cancel) setOpts(emails);
        return;
      } catch {
        const all = Array.from(
          new Set(
            (codigos || [])
              .map((c) => c.asignadoEmail)
              .filter(Boolean)
          )
        );
        const filtered = query ? all.filter((e) => e.toLowerCase().includes(query.toLowerCase())) : all;
        if (!cancel) setOpts(filtered);
      }
    }
    search();
    return () => {
      cancel = true;
    };
  }, [q, codigos]);

  return (
    <div>
      <div className="ext-row" style={{ alignItems: "center" }}>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar correo…"
          style={{ marginRight: 8 }}
        />
        <select
          value={value || ""}
          onChange={(e) => onChange(e.target.value || "")}
        >
          <option value="">— Seleccionar —</option>
          {opts.map((em) => (
            <option key={em} value={em}>
              {em}
            </option>
          ))}
        </select>
      </div>
      <Small>Puedes buscar y seleccionar. Si no aparece, deja vacío.</Small>
    </div>
  );
}

function AdminPanel() {
  const [loading, setLoading] = useState(false);
  const [empresas, setEmpresas] = useState([]);
  const [roles, setRoles] = useState([]);
  const [codigos, setCodigos] = useState([]);
  const [empresaForm, setEmpresaForm] = useState({ nombre: "", codigo: "" });
  const [codigoForm, setCodigoForm] = useState({
    empresaId: "",
    rolId: "",
    asignadoEmail: "",
    estado: "Disponible",
  });
  const [empModalOpen, setEmpModalOpen] = useState(false);
  const [empModalCodigo, setEmpModalCodigo] = useState("");
  const [empModalSel, setEmpModalSel] = useState([]);

  const myEmail = decodeEmailFromToken();

  async function loadAll() {
    setLoading(true);
    try {
      const [E, R, C] = await Promise.all([
        apiGet("/empresas"),
        apiGet("/roles"),
        apiGet("/codigos"),
      ]);
      setEmpresas(E);
      setRoles(R);
      setCodigos(C);
      if (!codigoForm.empresaId && E[0])
        setCodigoForm((f) => ({ ...f, empresaId: E[0].id }));
      if (!codigoForm.rolId && R[0]) setCodigoForm((f) => ({ ...f, rolId: R[0].id }));
    } catch (e) {
      console.error(e);
      pushAlert("Error cargando datos de Admin");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    loadAll();
  }, []);

  function genEmpresaCode() {
    const n = Math.floor(1000 + Math.random() * 9000);
    setEmpresaForm((f) => ({ ...f, codigo: `EMP-${n}` }));
  }

  async function crearEmpresa() {
    if (!empresaForm.nombre) {
      pushAlert("Nombre requerido");
      return;
    }
    const body = {
      nombre: empresaForm.nombre.trim(),
      codigo: (empresaForm.codigo || "").trim() || undefined,
    };
    await apiPost("/empresas", body);
    setEmpresaForm({ nombre: "", codigo: "" });
    await loadAll();
  }

  async function generarCodigo() {
    if (!codigoForm.rolId) {
      pushAlert("Selecciona un rol");
      return;
    }
    const empresaId = codigoForm.empresaId || null;
    const body = {
      empresaId,
      empresaIds: empresaId ? [empresaId] : [],
      rolId: codigoForm.rolId,
      asignadoEmail: codigoForm.asignadoEmail?.trim() || null,
      estado: codigoForm.estado || "Disponible",
    };
    await apiPost("/codigos", body);
    setCodigoForm((f) => ({ ...f, asignadoEmail: "" }));
    await loadAll();
  }

  async function actualizarCodigo(codigo, patch) {
    await apiPatch(`/codigos/${encodeURIComponent(codigo)}`, patch);
    await loadAll();
  }
  async function eliminarCodigo(codigo) {
    const ok = await pushConfirm(
      `Eliminar definitivamente el código ${codigo}?`,
      {
        type: "error",          // usa borde rojo
        okText: "Eliminar",
        cancelText: "Cancelar",
      }
    );

    if (!ok) return;

    try {
      await apiDelete(`/codigos/${encodeURIComponent(codigo)}`);
      pushAlert("Código eliminado.", "success");
    } catch {
      // fallback: marcar inactivo
      await apiPatch(`/codigos/${encodeURIComponent(codigo)}`, {
        estado: "Inactivo",
        asignadoEmail: null,
      });
      pushAlert("No se pudo borrar; se marcó como Inactivo.", "info");
    }

    await loadAll();
  }


  function openEmpresasEditor(c) {
    const ids =
      Array.isArray(c.empresas) && c.empresas.length
        ? c.empresas.map((e) => String(e.id))
        : c.empresa?.id
        ? [String(c.empresa.id)]
        : [];
    setEmpModalCodigo(c.codigo);
    setEmpModalSel(Array.from(new Set(ids)));
    setEmpModalOpen(true);
  }

  // ===== FIX: asegurar agregar empresas (no solo quitar)
  async function saveEmpresasEditor() {
    try {
      const first = empModalSel[0] || null;
      const payload = {
        empresaId: first,
        empresaIds: empModalSel,
        empresasIds: empModalSel,
        empresas: empModalSel.map(id => ({ id })),
      };
      await apiPatch(`/codigos/${encodeURIComponent(empModalCodigo)}`, payload);
      setEmpModalOpen(false);
      setEmpModalCodigo("");
      setEmpModalSel([]);
      await loadAll();
    } catch (e) {
      console.error(e);
      pushAlert("No se pudieron actualizar las empresas del código.");
    }
  }

  const rolesMap = useMemo(() => Object.fromEntries(roles.map((r) => [r.id, r])), [roles]);

  const isSelf = (email) =>
    !!myEmail && !!email && String(email).toLowerCase() === String(myEmail).toLowerCase();

  return (
    <div className="ext-grid">
      {/* Empresas */}
      <section className="ext-card">
        <div className="ext-row-between">
          <h3 className="ext-title">Empresas</h3>
          <Small>{loading ? "Cargando…" : `${empresas.length} en total`}</Small>
        </div>
        <div className="ext-form">
          <div className="f-row">
            <Field label="Nombre empresa">
              <input
                value={empresaForm.nombre}
                onChange={(e) => setEmpresaForm((f) => ({ ...f, nombre: e.target.value }))}
                placeholder="Ej.: ACME S.A."
              />
            </Field>
            <Field label="Código empresa (opcional)">
              <div className="ext-row">
                <input
                  value={empresaForm.codigo}
                  onChange={(e) => setEmpresaForm((f) => ({ ...f, codigo: e.target.value }))}
                  placeholder="Ej.: EMP-1234"
                />
                <button type="button" className="btn-neutral" onClick={genEmpresaCode} style={{ marginLeft: 8 }}>
                  Auto
                </button>
              </div>
            </Field>
          </div>
          <div className="f-actions">
            <button className="btn-ext" onClick={crearEmpresa}>
              + Crear empresa
            </button>
          </div>
        </div>

        <div className="ext-table-wrap" style={{ marginTop: 10 }}>
          <table className="ext-table">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Código</th>
                <th>ID</th>
              </tr>
            </thead>
            <tbody>
              {empresas.map((e) => (
                <tr key={e.id}>
                  <td>{e.nombre}</td>
                  <td>
                    <span className="mono">{e.codigo}</span>
                  </td>
                  <td className="mono">{e.id}</td>
                </tr>
              ))}
              {empresas.length === 0 && (
                <tr>
                  <td colSpan={3} className="ta-c ext-muted">
                    Sin empresas.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Roles y asignaciones */}
      <section className="ext-card">
        <div className="ext-row-between">
          <h3 className="ext-title">Roles (predeterminados) y asignaciones</h3>
        </div>

        <div className="ext-readonly" style={{ marginBottom: 10 }}>
          <h4 className="ext-title" style={{ marginBottom: 6 }}>
            Roles disponibles
          </h4>
          <ul className="ext-muted" style={{ marginLeft: 18 }}>
            <li>
              <b>Admin Full</b>: admin, empresa, taller, campo, control
            </li>
            <li>
              <b>Empresa</b>: empresa
            </li>
            <li>
              <b>Tecnico Full</b>: taller, campo, control
            </li>
            <li>
              <b>Tecnico Taller</b>: taller
            </li>
            <li>
              <b>Tecnico Campo</b>: campo
            </li>
            <li>
              <b>Tecnico Control</b>: control
            </li>
          </ul>
        </div>

        <div className="ext-table-wrap">
          <table className="ext-table">
            <thead>
              <tr>
                <th>Código</th>
                <th>Correo</th>
                <th>Empresas</th>
                <th>Rol asignado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {codigos
                .filter((c) => !!c.asignadoEmail)
                .map((c) => {
                  const empresasTxt =
                    Array.isArray(c.empresas) && c.empresas.length
                      ? c.empresas.map((e) => e.nombre).join(", ")
                      : c.empresa?.nombre || "—";
                  const self = isSelf(c.asignadoEmail);
                  return (
                    <tr key={c.codigo}>
                      <td className="mono">{c.codigo}</td>
                      <td>{c.asignadoEmail}</td>
                      <td>{empresasTxt}</td>
                      <td>
                        <select
                          value={c.rol?.id || ""}
                          onChange={(e) => !self && actualizarCodigo(c.codigo, { rolId: e.target.value })}
                          disabled={self}
                          title={self ? "No puedes modificar tu propio rol" : undefined}
                        >
                          <option value="">— Seleccionar —</option>
                          {roles.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.nombre}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="ta-r">
                        <button className="link" onClick={() => openEmpresasEditor(c)}>
                          Editar empresas
                        </button>
                        <span style={{ margin: "0 6px" }}>|</span>
                        {!self && (
                          <button
                            className="link"
                            onClick={() =>
                              actualizarCodigo(c.codigo, {
                                estado: c.estado === "Suspendido" ? "Activo" : "Suspendido",
                              })
                            }
                          >
                            {c.estado === "Suspendido" ? "Reactivar" : "Suspender"}
                          </button>
                        )}
                        {self && <span className="ext-muted">No puedes suspenderte</span>}
                      </td>
                    </tr>
                  );
                })}
              {codigos.filter((c) => !!c.asignadoEmail).length === 0 && (
                <tr>
                  <td colSpan={5} className="ta-c ext-muted">
                    No hay personas con rol asignado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Códigos */}
      <section className="ext-card span-2">
        <div className="ext-row-between">
          <h3 className="ext-title">Códigos de trabajadores</h3>
          <Small>{codigos.length} registrados</Small>
        </div>

        <div className="ext-form">
          <div className="f-row">
            <Field label="Empresa (opcional)">
              <select
                value={codigoForm.empresaId}
                onChange={(e) => setCodigoForm((f) => ({ ...f, empresaId: e.target.value }))}
              >
                <option value="">— Sin empresa —</option>
                {empresas.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.nombre}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Rol">
              <select
                value={codigoForm.rolId}
                onChange={(e) => setCodigoForm((f) => ({ ...f, rolId: e.target.value }))}
              >
                <option value="">— Seleccionar —</option>
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.nombre}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Asignar a correo (opcional)">
              <EmailPicker
                value={codigoForm.asignadoEmail}
                onChange={(email) => {
                  if (email && isSelf(email)) {
                    pushAlert("No puedes asignarte un código a tu propio correo.");
                    return;
                  }
                  setCodigoForm((f) => ({ ...f, asignadoEmail: email }));
                }}
                codigos={codigos}
                placeholder="usuario@correo.com"
              />
            </Field>
            <Field label="Estado inicial">
              <select
                value={codigoForm.estado}
                onChange={(e) => setCodigoForm((f) => ({ ...f, estado: e.target.value }))}
              >
                <option>Disponible</option>
                <option>Activo</option>
                <option>Suspendido</option>
                <option>Inactivo</option>
              </select>
            </Field>
          </div>
          <div className="f-actions">
            <button className="btn-ext" onClick={generarCodigo}>
              + Generar código
            </button>
          </div>
        </div>

        <div className="ext-table-wrap" style={{ marginTop: 10 }}>
          <table className="ext-table">
            <thead>
              <tr>
                <th>Código</th>
                <th>Estado</th>
                <th>Rol</th>
                <th>Empresas</th>
                <th>Asignado a</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {codigos.map((c) => {
                const empresasTxt =
                  Array.isArray(c.empresas) && c.empresas.length
                    ? c.empresas.map((e) => e.nombre).join(", ")
                    : c.empresa?.nombre || "—";
                const self = isSelf(c.asignadoEmail);
                return (
                  <tr key={c.codigo}>
                    <td className="mono">{c.codigo}</td>
                    <td>{c.estado}</td>
                    <td>{c.rol?.nombre || "—"}</td>
                    <td>{empresasTxt}</td>
                    <td>{c.asignadoEmail || "—"}</td>
                    <td className="ta-r">
                      {!self && (
                        <button
                          className="link"
                          onClick={() =>
                            actualizarCodigo(c.codigo, {
                              estado: c.estado === "Suspendido" ? "Activo" : "Suspendido",
                            })
                          }
                        >
                          {c.estado === "Suspendido" ? "Reactivar" : "Suspendido"}
                        </button>
                      )}
                      {self && <span className="ext-muted">No puedes suspenderte</span>}
                      <span style={{ margin: "0 6px" }}>|</span>
                      {!self ? (
                        <button
                          className="link"
                          onClick={() => {
                            const emails = Array.from(
                              new Set(
                                codigos.map((k) => k.asignadoEmail).filter(Boolean)
                              )
                            );
                            const current = c.asignadoEmail || "";
                            const next = prompt(
                              `Nuevo correo asignado (vacío para quitar):\nSugeridos: ${emails.join(", ")}`,
                              current
                            );
                            if (next !== null) {
                              if (next && isSelf(next)) {
                                pushAlert("No puedes asignarte este código.");
                                return;
                              }
                              actualizarCodigo(c.codigo, { asignadoEmail: next.trim() || null });
                            }
                          }}
                        >
                          Asignar correo
                        </button>
                      ) : (
                        <span className="ext-muted">No puedes asignarte correo</span>
                      )}
                      <span style={{ margin: "0 6px" }}>|</span>
                      <button className="link" onClick={() => openEmpresasEditor(c)}>
                        Editar empresas
                      </button>
                      {!self && (
                        <>
                          <span style={{ margin: "0 6px" }}>|</span>
                          <button className="link" onClick={() => eliminarCodigo(c.codigo)}>
                            Eliminar
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
              {codigos.length === 0 && (
                <tr>
                  <td colSpan={6} className="ta-c ext-muted">
                    Sin códigos.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modal multi-empresa */}
      <Modal
        open={empModalOpen}
        onClose={() => setEmpModalOpen(false)}
        title={`Empresas asignadas — ${empModalCodigo}`}
      >
        <div className="ext-form">
          <div className="f-col">
            <Small>Selecciona una o varias empresas para este código.</Small>
<div className="ext-company-list">
  {empresas.map((e) => (
    <label key={e.id}>
      <input
        type="checkbox"
        checked={empModalSel.includes(String(e.id))}
        onChange={(ev) => {
          const checked = ev.target.checked;
          setEmpModalSel((prev) => {
            const set = new Set(prev.map(String));
            if (checked) set.add(String(e.id));
            else set.delete(String(e.id));
            return Array.from(set);
          });
        }}
      />
      <span>{e.nombre}</span>
    </label>
  ))}
</div>

          </div>
          <div className="f-actions" style={{ marginTop: 12 }}>
            <button className="btn-ext" onClick={saveEmpresasEditor}>
              Guardar
            </button>
            <button className="btn-neutral" onClick={() => setEmpModalOpen(false)}>
              Cancelar
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

/* =================================================================================
   MAIN
   Cambios pedidos en visibilidad por rol:
   - Técnicos (campo/full/taller/control): ver Cliente y Técnico
   - Empresa: ver Cliente y Empresa
   - Admin: intacto
================================================================================= */
export default function Extintores() {
  const [activeModule, setActiveModule] = useState("public"); // public | empresa | tecnico | admin

  const [vis, setVis] = useState({ showEmpresa: false, showTecnico: false, showAdmin: false });
  useEffect(() => {
    let cancelled = false;

    async function computeFromRoles() {
      try {
        const sAdmin = !!sessionStorage.getItem("access:admin");
        const sEmpresa = !!sessionStorage.getItem("access:empresa");
        const sTec =
          !!sessionStorage.getItem("access:tecnico:taller") ||
          !!sessionStorage.getItem("access:tecnico:campo") ||
          !!sessionStorage.getItem("access:tecnico:control") ||
          !!sessionStorage.getItem("access:tecnico:full");

        const email = decodeEmailFromToken();
        if (!email) {
          if (!cancelled) {
            setVis({
              showEmpresa: sEmpresa,
              showTecnico: sTec,
              showAdmin: sAdmin,
            });
          }
          return;
        }

        const roles = await apiGet(`/roles/usuario/${encodeURIComponent(email)}`);

        const caps = (Array.isArray(roles) ? roles : []).reduce(
          (acc, r) => {
            const x = r?.rol || r;
            acc.admin ||= !!x?.admin;
            acc.empresa ||= !!x?.empresa;
            acc.taller ||= !!x?.taller;
            acc.campo ||= !!x?.campo;
            acc.control ||= !!x?.control;

            const name =
              (typeof x === "string" ? x : x?.nombre || x?.name || "")
                .toString()
                .toLowerCase();
            if (name) {
              if (name.includes("admin")) acc.admin = true;
              if (name.includes("empresa")) acc.empresa = true;
              if (name.includes("taller")) acc.taller = true;
              if (name.includes("campo")) acc.campo = true;
              if (name.includes("control")) acc.control = true;
              if (name.includes("full")) {
                acc.taller = true;
                acc.campo = true;
                acc.control = true;
              }
            }
            return acc;
          },
          { admin: false, empresa: false, taller: false, campo: false, control: false }
        );

        const showAdmin = caps.admin || sAdmin;
        const showEmpresa = caps.empresa || caps.admin || sEmpresa || sAdmin;
        const showTecnico =
          caps.taller || caps.campo || caps.control || caps.admin || sTec || sAdmin;

        if (!cancelled) {
          setVis({ showEmpresa, showTecnico, showAdmin });
        }
      } catch {
        const sAdmin = !!sessionStorage.getItem("access:admin");
        const sEmpresa = !!sessionStorage.getItem("access:empresa");
        const sTec =
          !!sessionStorage.getItem("access:tecnico:taller") ||
          !!sessionStorage.getItem("access:tecnico:campo") ||
          !!sessionStorage.getItem("access:tecnico:control") ||
          !!sessionStorage.getItem("access:tecnico:full");
        if (!cancelled) {
          setVis({ showEmpresa: sEmpresa, showTecnico: sTec, showAdmin: sAdmin });
        }
      }
    }

    // 🔹 SOLO se ejecuta una vez al entrar a la sección
    computeFromRoles();

    return () => {
      cancelled = true;
    };
  }, []);


  useEffect(() => {
    const allowed = new Set([
      "public",
      ...(vis.showEmpresa ? ["empresa"] : []),
      ...(vis.showTecnico ? ["tecnico"] : []),
      ...(vis.showAdmin ? ["admin"] : []),
    ]);
    if (!allowed.has(activeModule)) setActiveModule("public");
  }, [vis, activeModule]);

  return (
    <main className="ext-shell">
      <AlertsHost />
      <div className="container">
        <header className="ext-header">
          <div>
            <h1>Gestión de Extintores</h1>
            <p className="ext-lead">Consulta pública y acceso por rol con código único.</p>
          </div>
          <div className="ext-roles">
            <button
              className={`seg ${activeModule === "public" ? "active" : ""}`}
              onClick={() => setActiveModule("public")}
            >
              Cliente
            </button>

            {vis.showEmpresa && (
              <button
                className={`seg ${activeModule === "empresa" ? "active" : ""}`}
                onClick={() => setActiveModule("empresa")}
              >
                Empresa
              </button>
            )}

            {vis.showTecnico && (
              <button
                className={`seg ${activeModule === "tecnico" ? "active" : ""}`}
                onClick={() => setActiveModule("tecnico")}
              >
                Técnico
              </button>
            )}

            {vis.showAdmin && (
              <button
                className={`seg ${activeModule === "admin" ? "active" : ""}`}
                onClick={() => setActiveModule("admin")}
              >
                Admin
              </button>
            )}
          </div>
        </header>

        {activeModule === "public" && <PublicLookup />}

        {activeModule === "empresa" && (
          <Gate moduleKey="empresa" label="Acceso Empresa" onSuccess={(access) => <EmpresaModule access={access} />} />
        )}

        {activeModule === "tecnico" && (
          <TechGate onSuccess={(access) => <TecnicoModule access={access} />} />
        )}

        {activeModule === "admin" && (
          <Gate moduleKey="admin" label="Acceso Admin" onSuccess={() => <AdminPanel />} />
        )}
      </div>
    </main>
  );
}

// src/pages/CrearBlog.jsx 
import { useEffect, useMemo, useState } from "react";

const API = import.meta.env.VITE_API_URL || "http://localhost:4000";

/* ========= TOAST HELPERS (.tn-alert) – DO NOT TOUCH ========= */
function showAlertToast(message, variant = "success") {
  if (!message || typeof document === "undefined") return;

  // remove any previous alert
  document.querySelectorAll(".tn-alert").forEach((n) => n.remove());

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

function showConfirmToast(message, onConfirm) {
  if (!message || typeof document === "undefined") return;

  // remove any previous alert
  document.querySelectorAll(".tn-alert").forEach((n) => n.remove());

  const wrapper = document.createElement("div");
  wrapper.className = "tn-alert tn-alert--confirm";

  wrapper.innerHTML = `
    <div class="tn-alert-title">Confirmar acción</div>
    <div class="tn-alert-message">${message}</div>
    <div class="tn-alert-actions">
      <button class="tn-alert-btn tn-alert-btn--ghost">Cancelar</button>
      <button class="tn-alert-btn tn-alert-btn--primary">Aceptar</button>
    </div>
  `;

  document.body.appendChild(wrapper);

  const buttons = wrapper.querySelectorAll(".tn-alert-btn");
  const cancelBtn = buttons[0];
  const okBtn = buttons[1];

  if (cancelBtn) {
    cancelBtn.addEventListener("click", () => {
      wrapper.remove();
    });
  }

  if (okBtn) {
    okBtn.addEventListener("click", () => {
      wrapper.remove();
      if (typeof onConfirm === "function") onConfirm();
    });
  }
}

/* =============== auth helpers (solo admin) =============== */
function getToken() {
  return localStorage.getItem("token") || sessionStorage.getItem("token") || "";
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

function isAdminFromClaims(claims) {
  if (!claims) return false;
  const roles = []
    .concat(claims.role || [])
    .concat(claims.roles || [])
    .concat(claims.rol?.nombre || []);
  const scope =
    typeof claims.scope === "string"
      ? claims.scope.split(/[,\s]+/).filter(Boolean)
      : [];
  return (
    !!claims.admin ||
    !!claims.isAdmin ||
    (Array.isArray(roles) && roles.some((r) => /admin/i.test(String(r)))) ||
    (Array.isArray(claims.permisos) &&
      claims.permisos.some((p) => /admin/i.test(String(p)))) ||
    (Array.isArray(scope) && scope.some((s) => /admin/i.test(String(s)))) ||
    !!sessionStorage.getItem("access:admin")
  );
}

/* ================== helpers ================== */
const CATEGORIES = [
  "Web Development",
  "Seguridad",
  "Noticias",
  "Productos",
  "Tutorial",
];

/**
 * Convierte un File de imagen en dataURL.
 * Si se pasan width/height, redimensiona la imagen a ese tamaño fijo
 * usando "cover" (puede recortar un poco, pero rellena todo el canvas).
 */
function toDataURL(file, opts) {
  return new Promise((resolve) => {
    if (!file) return resolve(null);

    const config = opts || {};
    const targetW = config.width;
    const targetH = config.height;

    // Si no hay tamaño objetivo o no hay DOM (SSR), se usa el lector normal
    if (
      !targetW ||
      !targetH ||
      typeof document === "undefined" ||
      typeof Image === "undefined"
    ) {
      const fr = new FileReader();
      fr.onload = () => resolve(fr.result);
      fr.onerror = () => resolve(null);
      fr.readAsDataURL(file);
      return;
    }

    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext("2d");

        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          // fallback sin resize
          const fr = new FileReader();
          fr.onload = () => resolve(fr.result);
          fr.onerror = () => resolve(null);
          fr.readAsDataURL(file);
          return;
        }

        // Escala tipo "cover": rellena todo el canvas, recortando si hace falta
        const scale = Math.max(targetW / img.width, targetH / img.height);
        const drawW = img.width * scale;
        const drawH = img.height * scale;
        const offsetX = (targetW - drawW) / 2;
        const offsetY = (targetH - drawH) / 2;

        ctx.clearRect(0, 0, targetW, targetH);
        ctx.drawImage(img, offsetX, offsetY, drawW, drawH);

        const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
        URL.revokeObjectURL(objectUrl);
        resolve(dataUrl);
      } catch {
        URL.revokeObjectURL(objectUrl);
        const fr = new FileReader();
        fr.onload = () => resolve(fr.result);
        fr.onerror = () => resolve(null);
        fr.readAsDataURL(file);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      const fr = new FileReader();
      fr.onload = () => resolve(fr.result);
      fr.onerror = () => resolve(null);
      fr.readAsDataURL(file);
    };

    img.src = objectUrl;
  });
}

function slugify(s) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function extractPlainText(html = "") {
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function textToHtmlParagraphs(text = "") {
  const blocks = text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (!blocks.length) return "";

  return blocks
    .map((p) => {
      const withBreaks = escapeHtml(p).replace(/\n/g, "<br>");
      return `<p>${withBreaks}</p>`;
    })
    .join("");
}

// bloques disponibles
const BLOCK_TYPES = {
  heading: "Título",
  subheading: "Subtítulo",
  text: "Texto",
  image: "Imagen",
  imageLeft: "Imagen izquierda / texto derecha",
  imageRight: "Texto izquierda / imagen derecha",
};

function createBlock(type) {
  return {
    id:
      Date.now().toString(36) +
      "-" +
      Math.random().toString(36).slice(2, 8),
    type, // one of BLOCK_TYPES keys
    title: "",
    body: "",
    caption: "",
    image: { file: null, preview: null },
  };
}

function buildHtmlFromBlocks(blocks) {
  return blocks
    .map((block) => {
      switch (block.type) {
        case "heading":
          if (!block.title.trim()) return "";
          return `<h2>${escapeHtml(block.title.trim())}</h2>`;

        case "subheading":
          if (!block.title.trim()) return "";
          return `<h3>${escapeHtml(block.title.trim())}</h3>`;

        case "text": {
          const html = textToHtmlParagraphs(block.body);
          return html || "";
        }

        case "image": {
          if (!block.image?.preview) return "";
          const caption = block.caption
            ? `<figcaption class="blog-inline-caption">${escapeHtml(
                block.caption.trim()
              )}</figcaption>`
            : "";
          return `
<figure class="blog-inline-media">
  <img src="${block.image.preview}" alt="" />
  ${caption}
</figure>`.trim();
        }

        case "imageLeft":
        case "imageRight": {
          if (!block.image?.preview && !block.body.trim() && !block.title.trim())
            return "";

          const htmlText = textToHtmlParagraphs(block.body);
          const caption = block.caption
            ? `<div class="blog-block-caption">${escapeHtml(
                block.caption.trim()
              )}</div>`
            : "";

          const sectionClass =
            block.type === "imageLeft"
              ? "blog-block-split blog-block-split--image-left"
              : "blog-block-split blog-block-split--image-right";

          const heading =
            block.title && block.title.trim()
              ? `<h3>${escapeHtml(block.title.trim())}</h3>`
              : "";

          const imgTag = block.image?.preview
            ? `<img src="${block.image.preview}" alt="" />`
            : "";

          return `
<section class="${sectionClass}">
  <div class="blog-block-split-media">
    ${imgTag}
    ${caption}
  </div>
  <div class="blog-block-split-text">
    ${heading}
    ${htmlText || ""}
  </div>
</section>`.trim();
        }

        default:
          return "";
      }
    })
    .filter(Boolean)
    .join("\n\n");
}

export default function CrearBlog() {
  /* ===== auth ===== */
  const token = getToken();
  const claims = useMemo(() => decodeClaimsFromToken(token) || {}, [token]);
  const isAdmin = isAdminFromClaims(claims);

  useEffect(() => {
    if (!isAdmin) {
      const t = setTimeout(() => {
        window.location.replace("/");
      }, 400);
      return () => clearTimeout(t);
    }
  }, [isAdmin]);

  /* ===== editor state ===== */
  const [cover, setCover] = useState({ file: null, preview: null });
  const [categoria, setCategoria] = useState("");
  const [readTime, setReadTime] = useState(6);
  const [titulo, setTitulo] = useState("");
  const [resumen, setResumen] = useState("");
  const [tags, setTags] = useState("");
  const [saving, setSaving] = useState(false);

  const [blocks, setBlocks] = useState(() => [createBlock("text")]);

  const slugPreview = useMemo(
    () => (titulo ? slugify(titulo) : ""),
    [titulo]
  );

  /* ===== admin list state ===== */
  const [listLoading, setListLoading] = useState(false);
  const [blogsFeed, setBlogsFeed] = useState({
    items: [],
    total: 0,
    page: 1,
    pageSize: 20,
  });
  const [deleteSlug, setDeleteSlug] = useState("");
  const [deletingSlug, setDeletingSlug] = useState("");

  /* ===== load existing blogs (delete panel) ===== */
  useEffect(() => {
    if (isAdmin) {
      loadBlogs(1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin]);

  async function loadBlogs(page = 1) {
    try {
      setListLoading(true);
      const res = await fetch(
        `${API}/blogs?page=${page}&pageSize=${blogsFeed.pageSize}`
      );
      if (!res.ok) throw new Error("No se pudo cargar el listado de blogs");
      const data = await res.json();
      setBlogsFeed({
        items: Array.isArray(data.items) ? data.items : [],
        total: Number(data.total || 0),
        page: Number(data.page || page),
        pageSize: Number(data.pageSize || blogsFeed.pageSize),
      });
    } catch (e) {
      console.error(e);
      showAlertToast("Error cargando blogs existentes", "error");
    } finally {
      setListLoading(false);
    }
  }

  function removeFromFeed(slug) {
    setBlogsFeed((prev) => ({
      ...prev,
      items: prev.items.filter((b) => b.slug !== slug),
      total: Math.max(0, (prev.total || 1) - 1),
    }));
  }

  function handleDelete(slug) {
    if (!isAdmin || !slug) return;
    const trimmed = slug.trim();
    if (!trimmed) return;

    showConfirmToast(
      `¿Eliminar el blog con slug "${trimmed}" de forma permanente?`,
      async () => {
        try {
          setDeletingSlug(trimmed);
          const res = await fetch(
            `${API}/blogs/${encodeURIComponent(trimmed)}`,
            {
              method: "DELETE",
              headers: token ? { Authorization: `Bearer ${token}` } : {},
            }
          );
          const out = await res.json().catch(() => ({}));
          if (!res.ok) {
            throw new Error(out?.message || "No se pudo eliminar el blog");
          }
          removeFromFeed(trimmed);
          if (deleteSlug === trimmed) setDeleteSlug("");
          showAlertToast("Blog eliminado correctamente.", "success");
        } catch (e) {
          console.error(e);
          showAlertToast(e.message || "Error al eliminar", "error");
        } finally {
          setDeletingSlug("");
        }
      }
    );
  }

  /* ===== blocks handlers ===== */
  function addBlock(type) {
    setBlocks((prev) => [...prev, createBlock(type)]);
  }

  function updateBlock(id, field, value) {
    setBlocks((prev) =>
      prev.map((b) => (b.id === id ? { ...b, [field]: value } : b))
    );
  }

  async function handleBlockImageChange(id, file) {
    if (!file) return;
    // Redimensionar imágenes de contenido a 1280x720
    const preview = await toDataURL(file, { width: 1280, height: 720 });
    setBlocks((prev) =>
      prev.map((b) =>
        b.id === id ? { ...b, image: { file, preview } } : b
      )
    );
  }

  function clearBlockImage(id) {
    setBlocks((prev) =>
      prev.map((b) =>
        b.id === id ? { ...b, image: { file: null, preview: null } } : b
      )
    );
  }

  function removeBlock(id) {
    setBlocks((prev) => {
      if (prev.length <= 1) return prev; // siempre deja uno
      return prev.filter((b) => b.id !== id);
    });
  }

  function moveBlock(id, direction) {
    setBlocks((prev) => {
      const idx = prev.findIndex((b) => b.id === id);
      if (idx === -1) return prev;
      const targetIndex = direction === "up" ? idx - 1 : idx + 1;
      if (targetIndex < 0 || targetIndex >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(targetIndex, 0, item);
      return copy;
    });
  }

  /* ===== submit ===== */
  async function handleSubmit(e) {
    e.preventDefault();
    if (!isAdmin) return;

    const titleToUse = (titulo || "").trim();

    if (!titleToUse) {
      showAlertToast("Necesitas un título antes de publicar.", "error");
      return;
    }

    const html = (buildHtmlFromBlocks(blocks) || "").trim();

    if (!html) {
      showAlertToast(
        "El cuerpo del artículo está vacío. Agrega al menos un bloque con contenido.",
        "error"
      );
      return;
    }

    const plain = extractPlainText(html);
    const autoSummary =
      (resumen || "").trim() ||
      plain.slice(0, 260).replace(/\s+\S*$/, "");

    if (!autoSummary) {
      showAlertToast(
        "Se necesita al menos una pequeña introducción.",
        "error"
      );
      return;
    }

    const payload = {
      // mismo esquema que ya usabas
      titulo: titleToUse,
      slug: slugify(titleToUse),
      categoria: categoria || null,
      readTime: Number(readTime) || 1,
      resumen: autoSummary,
      coverBase64: cover.preview || null,
      contentHtml: html,
      tags: tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
    };

    try {
      setSaving(true);
      const res = await fetch(`${API}/blogs`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.message || "Error al publicar el artículo");
      }

      await res.json().catch(() => ({}));
      showAlertToast("Artículo publicado correctamente.", "success");

      // refresca panel de eliminación
      loadBlogs(1);
    } catch (error) {
      console.error(error);
      showAlertToast(error.message || "Error al publicar", "error");
    } finally {
      setSaving(false);
    }
  }

  /* ===== 403 view ===== */
  if (!isAdmin) {
    return (
      <main className="blog-shell blog-shell--center">
        <section className="blog-card blog-card--narrow">
          <h2 className="blog-card-title">403 — Acceso restringido</h2>
          <p className="blog-card-text">
            Solo administradores pueden crear y editar artículos del blog.
          </p>
          <div className="blog-card-actions">
            <a href="/" className="blog-btn blog-btn--ghost">
              Volver al inicio
            </a>
            <a href="/login" className="blog-btn blog-btn--primary">
              Iniciar sesión como administrador
            </a>
          </div>
        </section>
      </main>
    );
  }

  const totalPages = Math.max(
    1,
    Math.ceil((blogsFeed.total || 0) / (blogsFeed.pageSize || 20))
  );

  function renderBlock(block, index) {
    const isFirst = index === 0;
    const isLast = index === blocks.length - 1;

    const commonHeader = (
      <div className="blog-block-header">
        <div className="blog-block-header-left">
          <span className="blog-block-tag">
            Bloque {index + 1} · {BLOCK_TYPES[block.type] || "Contenido"}
          </span>
        </div>
        <div className="blog-block-header-actions">
          <button
            type="button"
            className="blog-btn blog-btn--ghost blog-btn--tiny"
            onClick={() => moveBlock(block.id, "up")}
            disabled={isFirst}
          >
            Subir
          </button>
          <button
            type="button"
            className="blog-btn blog-btn--ghost blog-btn--tiny"
            onClick={() => moveBlock(block.id, "down")}
            disabled={isLast}
          >
            Bajar
          </button>
          <button
            type="button"
            className="blog-btn blog-btn--danger blog-btn--tiny"
            onClick={() => removeBlock(block.id)}
            disabled={blocks.length <= 1}
          >
            Eliminar
          </button>
        </div>
      </div>
    );

    if (block.type === "heading") {
      return (
        <div key={block.id} className="blog-block blog-block--heading">
          {commonHeader}
          <input
            className="blog-input blog-input--block-heading"
            placeholder="Título de sección"
            value={block.title}
            onChange={(e) => updateBlock(block.id, "title", e.target.value)}
          />
        </div>
      );
    }

    if (block.type === "subheading") {
      return (
        <div key={block.id} className="blog-block blog-block--subheading">
          {commonHeader}
          <input
            className="blog-input blog-input--block-subheading"
            placeholder="Subtítulo o sección secundaria"
            value={block.title}
            onChange={(e) => updateBlock(block.id, "title", e.target.value)}
          />
        </div>
      );
    }

    if (block.type === "text") {
      return (
        <div key={block.id} className="blog-block blog-block--text">
          {commonHeader}
          <textarea
            className="blog-textarea blog-textarea--block"
            placeholder="Escribe un bloque de texto. Usa saltos de línea para separar ideas."
            value={block.body}
            onChange={(e) => updateBlock(block.id, "body", e.target.value)}
            rows={5}
          />
        </div>
      );
    }

    if (block.type === "image") {
      return (
        <div key={block.id} className="blog-block blog-block--image">
          {commonHeader}
          <div className="blog-block-image">
            <div className="blog-block-image-box">
              {block.image.preview ? (
                <img src={block.image.preview} alt="" />
              ) : (
                <p className="blog-block-image-hint">
                  No hay imagen cargada. Sube una imagen para este bloque.
                </p>
              )}
            </div>
            <div className="blog-block-image-actions">
              <label className="blog-btn blog-btn--ghost blog-btn--tiny">
                Subir imagen
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) =>
                    handleBlockImageChange(
                      block.id,
                      e.target.files?.[0] || null
                    )
                  }
                />
              </label>
              {block.image.preview && (
                <button
                  type="button"
                  className="blog-btn blog-btn--ghost blog-btn--tiny"
                  onClick={() => clearBlockImage(block.id)}
                >
                  Quitar imagen
                </button>
              )}
            </div>
            <input
              className="blog-input blog-input--block-caption"
              placeholder="Pie de foto (opcional)"
              value={block.caption}
              onChange={(e) => updateBlock(block.id, "caption", e.target.value)}
            />
          </div>
        </div>
      );
    }

    if (block.type === "imageLeft" || block.type === "imageRight") {
      const isReverse = block.type === "imageRight";
      return (
        <div key={block.id} className="blog-block blog-block--split">
          {commonHeader}
          <div
            className={
              "blog-block-grid" +
              (isReverse ? " blog-block-grid--reverse" : "")
            }
          >
            <div className="blog-block-image">
              <div className="blog-block-image-box">
                {block.image.preview ? (
                  <img src={block.image.preview} alt="" />
                ) : (
                  <p className="blog-block-image-hint">
                    Sube una imagen para esta sección.
                  </p>
                )}
              </div>
              <div className="blog-block-image-actions">
                <label className="blog-btn blog-btn--ghost blog-btn--tiny">
                  Subir imagen
                  <input
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={(e) =>
                      handleBlockImageChange(
                        block.id,
                        e.target.files?.[0] || null
                      )
                    }
                  />
                </label>
                {block.image.preview && (
                  <button
                    type="button"
                    className="blog-btn blog-btn--ghost blog-btn--tiny"
                    onClick={() => clearBlockImage(block.id)}
                  >
                    Quitar imagen
                  </button>
                )}
              </div>
              <input
                className="blog-input blog-input--block-caption"
                placeholder="Pie de foto (opcional)"
                value={block.caption}
                onChange={(e) =>
                  updateBlock(block.id, "caption", e.target.value)
                }
              />
            </div>
            <div className="blog-block-text">
              <input
                className="blog-input blog-input--block-subheading"
                placeholder="Título de esta sección (opcional)"
                value={block.title}
                onChange={(e) =>
                  updateBlock(block.id, "title", e.target.value)
                }
              />
              <textarea
                className="blog-textarea blog-textarea--block"
                placeholder="Texto relacionado con la imagen. Detalles, explicación, contexto..."
                value={block.body}
                onChange={(e) =>
                  updateBlock(block.id, "body", e.target.value)
                }
                rows={5}
              />
            </div>
          </div>
        </div>
      );
    }

    // fallback
    return (
      <div key={block.id} className="blog-block">
        {commonHeader}
        <textarea
          className="blog-textarea blog-textarea--block"
          placeholder="Contenido del bloque."
          value={block.body}
          onChange={(e) => updateBlock(block.id, "body", e.target.value)}
          rows={3}
        />
      </div>
    );
  }

  /* ===== main layout ===== */
  return (
    <main className="blog-shell">
      {/* HEADER: cover + meta */}
      <section className="blog-card blog-card--header">
        <div className="blog-header-grid">
          {/* COVER */}
          <div className="blog-cover">
            {cover.preview ? (
              <img
                src={cover.preview}
                alt="Portada"
                className="blog-cover-img"
              />
            ) : (
              <div className="blog-cover-placeholder">
                <p className="blog-cover-title">Imagen de portada</p>
                <p className="blog-cover-subtitle">
                  Recomendada 1920×1080, formato JPG o PNG.
                </p>
              </div>
            )}

            <label className="blog-btn blog-btn--ghost blog-cover-upload">
              <span>Subir portada</span>
              <input
                type="file"
                accept="image/*"
                hidden
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  // Portada guardada siempre en 1920x1080
                  const preview = await toDataURL(file, {
                    width: 1920,
                    height: 1080,
                  });
                  setCover({ file, preview });
                }}
              />
            </label>
          </div>

          {/* META + TITLE + SUMMARY */}
          <div className="blog-header-meta">
            <div className="blog-meta-row-top">
              <div className="blog-field">
                <label className="blog-label">Categoría</label>
                <select
                  className="blog-select"
                  value={categoria}
                  onChange={(e) => setCategoria(e.target.value)}
                >
                  <option value="">Seleccionar categoría</option>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="blog-field blog-field--compact">
                <label className="blog-label">Tiempo de lectura</label>
                <div className="blog-readtime">
                  <input
                    type="number"
                    min="1"
                    className="blog-input blog-input--sm"
                    value={readTime}
                    onChange={(e) => setReadTime(e.target.value)}
                  />
                  <span className="blog-readtime-unit">minutos</span>
                </div>
              </div>
            </div>

            <div className="blog-field">
              <label className="blog-label">Título del artículo</label>
              <input
                className="blog-input blog-input--title"
                placeholder="Escribe un título claro y directo"
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
              />
            </div>

            <div className="blog-field">
              <label className="blog-label">Resumen corto</label>
              <textarea
                className="blog-textarea blog-textarea--summary"
                placeholder="Resume en pocas líneas de qué trata este artículo."
                value={resumen}
                onChange={(e) => setResumen(e.target.value)}
                rows={3}
              />
              <p className="blog-help">
                Este texto puede usarse como descripción en listados y tarjetas
                de blog.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* EDITOR: HUD de bloques + lista de bloques */}
      <section className="blog-card blog-card--editor">
        <header className="blog-toolbar blog-toolbar--blocks">
          <div className="blog-toolbar-group blog-toolbar-group--label">
            <span className="blog-toolbar-label">Agregar sección</span>
          </div>
          <div className="blog-toolbar-group">
            <button
              type="button"
              className="blog-toolbar-btn"
              onClick={() => addBlock("heading")}
            >
              Título
            </button>
            <button
              type="button"
              className="blog-toolbar-btn"
              onClick={() => addBlock("subheading")}
            >
              Subtítulo
            </button>
            <button
              type="button"
              className="blog-toolbar-btn"
              onClick={() => addBlock("text")}
            >
              Solo texto
            </button>
          </div>
          <div className="blog-toolbar-group">
            <button
              type="button"
              className="blog-toolbar-btn"
              onClick={() => addBlock("image")}
            >
              Solo imagen
            </button>
            <button
              type="button"
              className="blog-toolbar-btn"
              onClick={() => addBlock("imageLeft")}
            >
              Imagen izquierda / texto derecha
            </button>
            <button
              type="button"
              className="blog-toolbar-btn"
              onClick={() => addBlock("imageRight")}
            >
              Texto izquierda / imagen derecha
            </button>
          </div>
        </header>

        <div className="blog-block-list">
          {blocks.length === 0 && (
            <div className="blog-block-empty">
              No hay bloques todavía. Usa el panel superior para añadir
              secciones de contenido.
            </div>
          )}
          {blocks.map((block, index) => renderBlock(block, index))}
        </div>
      </section>

      {/* META: tags + slug preview */}
      <section className="blog-card blog-card--meta">
        <div className="blog-meta-row">
          <div className="blog-field">
            <label className="blog-label">Tags</label>
            <input
              className="blog-input"
              placeholder="separa, con, comas"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
            />
            <p className="blog-help">
              Ejemplo: <code>react, rendimiento, seguridad</code>
            </p>
          </div>

          <div className="blog-field blog-field--compact">
            <label className="blog-label">Vista previa de URL</label>
            <div className="blog-slug-preview">
              <span className="blog-slug-prefix">/blog/</span>
              <span className="blog-slug-value">
                {slugPreview || "tu-titulo-aqui"}
              </span>
            </div>
            <p className="blog-help">
              El formato final puede ajustarse en el backend si es necesario.
            </p>
          </div>
        </div>
      </section>

      {/* ACTIONS */}
      <section className="blog-card blog-card--actions">
        <div className="blog-actions">
          <button
            type="button"
            className="blog-btn blog-btn--ghost"
            onClick={() => window.history.back()}
          >
            Cancelar
          </button>
          <div className="blog-actions-right">
            <span className="blog-draft-hint">
              El contenido no se guarda de forma automática.
            </span>
            <button
              type="button"
              className="blog-btn blog-btn--primary"
              onClick={handleSubmit}
              disabled={saving}
            >
              {saving ? "Publicando..." : "Publicar artículo"}
            </button>
          </div>
        </div>
      </section>

      {/* ADMIN PANEL: delete blogs */}
      <section className="blog-card blog-card--admin">
        <h3 className="blog-card-title">Administrar artículos existentes</h3>
        <p className="blog-card-text">
          Usa este panel para eliminar artículos por slug o revisar el listado
          actual.
        </p>

        <div className="blog-admin-actions">
          <input
            className="blog-input"
            style={{ maxWidth: 320 }}
            placeholder="Slug exacto para eliminar"
            value={deleteSlug}
            onChange={(e) => setDeleteSlug(e.target.value)}
          />
          <button
            type="button"
            className="blog-btn blog-btn--danger"
            onClick={() => handleDelete(deleteSlug.trim())}
            disabled={!deleteSlug.trim() || deletingSlug === deleteSlug.trim()}
          >
            {deletingSlug === deleteSlug.trim()
              ? "Eliminar"
              : "Eliminar por slug"}
          </button>
          <button
            type="button"
            className="blog-btn blog-btn--ghost"
            onClick={() => loadBlogs(1)}
            disabled={listLoading}
          >
            {listLoading ? "Cargando..." : "Refrescar listado"}
          </button>
        </div>

        <div className="blog-feed-meta">
          Mostrando {blogsFeed.items.length} de {blogsFeed.total} blogs
        </div>

        <div className="blog-feed-list">
          {blogsFeed.items.map((b) => (
            <article key={b.slug} className="blog-feed-row">
              <div className="blog-feed-main">
                <h4 className="blog-feed-title">
                  {b.titulo || "(Sin título)"}
                </h4>
                <div className="blog-feed-sub">
                  <span>
                    slug: <code>{b.slug}</code>
                  </span>
                  <span className="blog-feed-dot">·</span>
                  <span>
                    {b.createdAt
                      ? new Date(b.createdAt).toLocaleString()
                      : ""}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="blog-btn blog-btn--danger blog-btn--small"
                onClick={() => handleDelete(b.slug)}
                disabled={deletingSlug === b.slug}
              >
                {deletingSlug === b.slug ? "Eliminando..." : "Eliminar"}
              </button>
            </article>
          ))}
        </div>

        {totalPages > 1 && (
          <div className="blog-feed-pagination">
            <button
              type="button"
              className="blog-btn blog-btn--ghost blog-btn--small"
              onClick={() => loadBlogs(Math.max(1, blogsFeed.page - 1))}
              disabled={blogsFeed.page <= 1 || listLoading}
            >
              Anterior
            </button>
            <span className="blog-feed-page">
              Página {blogsFeed.page} de {totalPages}
            </span>
            <button
              type="button"
              className="blog-btn blog-btn--ghost blog-btn--small"
              onClick={() =>
                loadBlogs(Math.min(totalPages, blogsFeed.page + 1))
              }
              disabled={blogsFeed.page >= totalPages || listLoading}
            >
              Siguiente
            </button>
          </div>
        )}
      </section>
    </main>
  );
}

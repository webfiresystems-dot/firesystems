import { useEffect, useRef, useState, useMemo } from "react";

const FIRE_PHONE = "+50686113518"; // número FireSystems actualizado

export default function WhatsAppWidget({
  phone = FIRE_PHONE,
  defaultMessage = "Hola, me gustaría más información.",
}) {
  const [open, setOpen] = useState(false);
  const [hideFab, setHideFab] = useState(false); // ocultar FAB si el otro widget está abierto
  const [messages, setMessages] = useState([
    { role: "assistant", content: "¡Hola! 😊 ¿En qué te puedo ayudar por WhatsApp?" },
  ]);
  const [input, setInput] = useState(defaultMessage);
  const listRef = useRef(null);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, open]);

  // Escuchar apertura/cierre del Chatbot
  useEffect(() => {
    function onOpened(e) {
      if (e.detail?.id === "chatbot") setHideFab(true);
    }
    function onClosed(e) {
      if (e.detail?.id === "chatbot") setHideFab(false);
    }
    window.addEventListener("widget:opened", onOpened);
    window.addEventListener("widget:closed", onClosed);
    return () => {
      window.removeEventListener("widget:opened", onOpened);
      window.removeEventListener("widget:closed", onClosed);
    };
  }, []);

  const to = useMemo(() => String(phone).replace(/\D/g, ""), [phone]);

  function send() {
    const text = input.trim();
    if (!text) return;

    const next = [...messages, { role: "user", content: text }];
    setMessages(next);
    setInput("");

    setTimeout(() => {
      setMessages([
        ...next,
        { role: "assistant", content: "Abriendo WhatsApp para continuar la conversación..." },
      ]);
    }, 250);

    const href = `https://wa.me/${to}?text=${encodeURIComponent(text)}`;
    window.open(href, "_blank", "noopener,noreferrer");
  }

  function onKey(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  }

  function toggleOpen() {
    const next = !open;
    setOpen(next);
    // Notificar a otros widgets
    window.dispatchEvent(
      new CustomEvent(next ? "widget:opened" : "widget:closed", { detail: { id: "whatsapp" } })
    );
  }

  return (
    <>
      {/* FAB WhatsApp */}
      {!hideFab && (
        <button
          onClick={toggleOpen}
          style={{
            position: "fixed",
            right: 16,
            bottom: 16,
            zIndex: 10000,
            width: 56,
            height: 56,
            borderRadius: 9999,
            border: "none",
            boxShadow: "0 6px 18px rgba(0,0,0,.25)",
            cursor: "pointer",
            background: "#25D366",
            color: "white",
          }}
          aria-label="Abrir WhatsApp"
          title="WhatsApp"
        >
          {open ? "×" : (
            <svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 24 24" style={{ display: "block", margin: "auto" }}>
              <path
                fill="currentColor"
                d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.5 0 .18 5.32.18 11.88a11.8 11.8 0 0 0 1.62 6l-1.7 6.14 6.28-1.65a11.8 11.8 0 0 0 5.68 1.49h.01c6.56 0 11.88-5.32 11.88-11.88 0-3.18-1.24-6.17-3.63-8.58ZM12.06 21.5h-.01a9.63 9.63 0 0 1-4.9-1.34l-.35-.2-3.73.98 1-3.64-.23-.37a9.6 9.6 0 0 1-1.47-5.06c0-5.31 4.32-9.63 9.64-9.63 2.57 0 4.99 1 6.81 2.82a9.55 9.55 0 0 1 2.83 6.8c0 5.31-4.33 9.64-9.66 9.64Zm5.55-7.17c-.3-.15-1.78-.88-2.05-.98-.27-.1-.47-.15-.67.15-.2.3-.77.98-.95 1.18-.18.2-.35.22-.65.07-.3-.15-1.25-.46-2.38-1.47-.88-.79-1.47-1.76-1.64-2.06-.17-.3-.02-.46.13-.61.14-.14.3-.35.45-.53.15-.18.2-.3.3-.5.1-.2.05-.38-.02-.53-.07-.15-.67-1.62-.92-2.22-.24-.58-.48-.5-.67-.5h-.58c-.2 0-.53.07-.8.38-.27.3-1.05 1.03-1.05 2.5 0 1.46 1.07 2.88 1.22 3.08.15.2 2.1 3.2 5.07 4.49.71.31 1.27.5 1.7.64.71.23 1.36.2 1.87.12.57-.08 1.78-.73 2.03-1.43.25-.7.25-1.3.18-1.43-.07-.13-.27-.2-.57-.35Z"
              />
            </svg>
          )}
        </button>
      )}

      {/* Ventana */}
      {open && (
        <div
          style={{
            position: "fixed",
            right: 16,
            bottom: 84,
            zIndex: 10000,
            width: 360,
            maxWidth: "92vw",
            height: 420,
            maxHeight: "65vh",
            background: "white",
            borderRadius: 16,
            overflow: "hidden",
            boxShadow: "0 12px 32px rgba(0,0,0,.25)",
            display: "flex",
            flexDirection: "column",
            border: "1px solid #e5e7eb",
          }}
        >
          <header style={{ padding: "12px 16px", background: "#25D366", color: "white", fontWeight: 600 }}>
            WhatsApp
          </header>

          <div ref={listRef} style={{ flex: 1, overflowY: "auto", padding: 12, background: "#f8fafc" }}>
            {messages.map((m, i) => (
              <div key={i} style={{ margin: "8px 0", display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start" }}>
                <div
                  style={{
                    maxWidth: "85%",
                    whiteSpace: "pre-wrap",
                    background: m.role === "user" ? "#25D366" : "white",
                    color: m.role === "user" ? "white" : "#111827",
                    border: "1px solid #e5e7eb",
                    borderRadius: 12,
                    padding: "8px 12px",
                  }}
                >
                  {m.content}
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
            style={{ display: "flex", gap: 8, padding: 12, borderTop: "1px solid #e5e7eb" }}
          >
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              placeholder="Escribe tu mensaje…"
              rows={1}
              style={{
                flex: 1,
                resize: "none",
                padding: "10px 12px",
                borderRadius: 10,
                border: "1px solid #e5e7eb",
                outline: "none",
              }}
            />
            <button
              type="submit"
              style={{
                padding: "10px 14px",
                borderRadius: 10,
                border: "none",
                background: "#25D366",
                color: "white",
                cursor: "pointer",
                fontWeight: 600,
              }}
            >
              Enviar
            </button>
          </form>
        </div>
      )}
    </>
  );
}

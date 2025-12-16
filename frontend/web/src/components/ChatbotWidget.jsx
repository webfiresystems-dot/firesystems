import { useEffect, useRef, useState } from "react";

export default function ChatbotWidget() {
  const [open, setOpen] = useState(false);
  const [hideFab, setHideFab] = useState(false); // ocultar FAB si WA está abierto
  const [messages, setMessages] = useState([
    { role: "assistant", content: "Hola, soy el asistente. ¿En qué te ayudo?" }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const listRef = useRef(null);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, open]);

  // Escuchar apertura/cierre de WhatsApp
  useEffect(() => {
    function onOpened(e) {
      if (e.detail?.id === "whatsapp") setHideFab(true);
    }
    function onClosed(e) {
      if (e.detail?.id === "whatsapp") setHideFab(false);
    }
    window.addEventListener("widget:opened", onOpened);
    window.addEventListener("widget:closed", onClosed);
    return () => {
      window.removeEventListener("widget:opened", onOpened);
      window.removeEventListener("widget:closed", onClosed);
    };
  }, []);

  async function send() {
    const text = input.trim();
    if (!text || loading) return;
    const next = [...messages, { role: "user", content: text }];
    setMessages(next);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next })
      });
      const data = await res.json();
      setMessages([...next, { role: "assistant", content: data?.reply || "No pude responder." }]);
    } catch {
      setMessages([...next, { role: "assistant", content: "Error hablando con el servidor." }]);
    } finally {
      setLoading(false);
    }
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
    window.dispatchEvent(new CustomEvent(next ? "widget:opened" : "widget:closed", { detail: { id: "chatbot" } }));
  }

  return (
    <>
      {/* FAB Chatbot (encima del de WhatsApp) */}
      {!hideFab && (
        <button
          onClick={toggleOpen}
          style={{
            position: "fixed",
            right: 16,
            bottom: 84, // 16 + 56 + 12
            zIndex: 10001,
            width: 56, height: 56, borderRadius: 9999, border: "none",
            boxShadow: "0 6px 18px rgba(0,0,0,.25)", cursor: "pointer",
            background: "#111827", color: "white", fontSize: 22
          }}
          aria-label="Abrir chat"
          title="Chat"
        >
          {open ? "×" : "💬"}
        </button>
      )}

      {open && (
        <div
          style={{
            position: "fixed",
            right: 16,
            bottom: 148, // despegar del FAB
            zIndex: 10001,
            width: 360, maxWidth: "92vw", height: 480, maxHeight: "65vh",
            background: "white", borderRadius: 16, overflow: "hidden",
            boxShadow: "0 12px 32px rgba(0,0,0,.25)", display: "flex", flexDirection: "column",
            border: "1px solid #e5e7eb"
          }}
        >
          <header style={{ padding: "12px 16px", background: "#111827", color: "white", fontWeight: 600 }}>
            Asistente
          </header>

          <div ref={listRef} style={{ flex: 1, overflowY: "auto", padding: 12, background: "#f8fafc" }}>
            {messages.map((m, i) => (
              <div key={i} style={{ margin: "8px 0", display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start" }}>
                <div style={{
                  maxWidth: "85%", whiteSpace: "pre-wrap",
                  background: m.role === "user" ? "#111827" : "white",
                  color: m.role === "user" ? "white" : "#111827",
                  border: "1px solid #e5e7eb",
                  borderRadius: 12, padding: "8px 12px"
                }}>
                  {m.content}
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={(e) => { e.preventDefault(); send(); }} style={{ display: "flex", gap: 8, padding: 12, borderTop: "1px solid #e5e7eb" }}>
            <textarea
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={onKey}
              placeholder="Escribe tu mensaje…"
              rows={1}
              style={{
                flex: 1, resize: "none", padding: "10px 12px",
                borderRadius: 10, border: "1px solid #e5e7eb", outline: "none"
              }}
            />
            <button
              type="submit"
              disabled={loading}
              style={{
                padding: "10px 14px", borderRadius: 10, border: "none",
                background: "#111827", color: "white", cursor: "pointer", opacity: loading ? .7 : 1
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

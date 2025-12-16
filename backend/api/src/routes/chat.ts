// api/src/routes/chat.ts
import { Router } from "express";
import rateLimit from "express-rate-limit";
import { kbSearch } from "../knowledge_static";

const USE_AI = process.env.USE_AI !== "false"; // off si pones USE_AI=false en .env

const router = Router();

// Contacto centralizado (edítalo aquí si cambia)
const CONTACTO = {
  whatsapp: "+506 8888-8888",
  email: "contacto@firesystems.cr",
};

const NO_ANSWER_MSG =
  `No tengo una respuesta confiable para eso en este momento. ` +
  `Por favor contacta con un asesor: WhatsApp ${CONTACTO.whatsapp} o ${CONTACTO.email}.`;

const SYSTEM = `
Eres el asistente de FireSystems. Responde conciso y en español neutral.
Prioriza datos verificados de la empresa:
- Servicios: Señalización y rotulación industrial; inspección y mantenimiento de extintores; apoyo en sistemas de alarma contra incendio.
- Cobertura: Gran Área Metropolitana CR.
- Contacto: ${CONTACTO.email} / ${CONTACTO.whatsapp}
- Horario: Lun–Vie 8:00 a 17:00.
Si no sabes o la información no está en el contexto, responde exactamente:
"${NO_ANSWER_MSG}"
Nunca inventes precios. Pregunta: cantidad, medidas, ubicación, urgencia.
`.trim();

const limiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
});

function sanitize(messages: any[]) {
  if (!Array.isArray(messages)) return [];
  return messages.slice(-12).map(m => ({
    role: m?.role === "user" ? "user" : "assistant",
    content: String(m?.content || "").slice(0, 1500),
  }));
}

// Fallback sin IA con KB estática (top-3) y salida de "no respuesta" cuando no hay match
function staticReply(userText: string) {
  const { items } = kbSearch(userText || "", 3);
  if (items.length) {
    return items.map(i => `• ${i.title}\n${i.text}`).join("\n\n");
  }
  return NO_ANSWER_MSG;
}

router.post("/chat", limiter, async (req, res) => {
  try {
    const messages = sanitize(req.body?.messages || []);
    const userMsg = messages.slice().reverse().find(m => m.role === "user")?.content || "";

    // 0) IA desactivada por env: responde estático
    if (!USE_AI) {
      return res.json({ reply: staticReply(userMsg) });
    }

    // 1) Sin API key: responde estático
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return res.json({ reply: staticReply(userMsg) });
    }

    // 2) Intento con IA; si falla, cae al estático
    const payload = {
      model: "gpt-4o-mini",
      temperature: 0.2,
      max_tokens: 400,
      messages: [{ role: "system", content: SYSTEM }, ...messages],
    };

    const r = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const body = await r.text();
    if (!r.ok) {
      console.error("LLM error:", r.status, body);
      return res.json({ reply: staticReply(userMsg) });
    }

    const j = JSON.parse(body);
    const raw = j?.choices?.[0]?.message?.content || "";

    // Si la IA no devolvió nada útil, usa el mensaje de no respuesta
    const reply = raw.trim() ? raw : NO_ANSWER_MSG;
    return res.json({ reply });
  } catch (e: any) {
    console.error("Chat server error:", e?.message || e);
    return res.json({ reply: NO_ANSWER_MSG });
  }
});

export default router;

// src/routes/contacto.ts
import { Router } from "express";
import rateLimit from "express-rate-limit";
import nodemailer from "nodemailer";
import { verifyBearer, AuthedRequest } from "../middlewares/authz";

const router = Router();
const COOLDOWN_MS = 2 * 60 * 60 * 1000; // 2 horas
const lastSendByEmail = new Map<string, number>();

const limiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
});
router.use(limiter);

/**
 * Config SMTP desde variables de entorno:
 *  - SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS
 *  - FROM_EMAIL (remitente), TO_EMAIL (destino final)
 */
const {
  SMTP_HOST,
  SMTP_PORT,
  SMTP_USER,
  SMTP_PASS,
  FROM_EMAIL,
  TO_EMAIL,
} = process.env;

// ✅ Configuración SMTP (SSL en 465)
const transporter = nodemailer.createTransport({
  host: SMTP_HOST,
  port: Number(SMTP_PORT) || 465,
  secure: true, // SSL directo
  auth: {
    user: SMTP_USER,
    pass: SMTP_PASS,
  },
  tls: {
    // hosting compartido, certificados raros
    rejectUnauthorized: false,
  },
});

// ===== /me: devuelve el correo del usuario autenticado =====
router.get("/me", verifyBearer, (req, res) => {
  const email = (req as AuthedRequest).user!.email;
  res.json({ email });
});

// ===== /contact: envío de formulario de contacto =====
router.post("/contact", verifyBearer, async (req, res) => {
  const { nombre, telefono, correo, asunto, mensaje } = req.body || {};
  if (!nombre || !telefono || !correo || !mensaje) {
    return res
      .status(400)
      .json({ code: "BAD_REQUEST", message: "Campos incompletos." });
  }

  const userEmail = (req as AuthedRequest).user!.email;

  // Cooldown por usuario autenticado
  const last = lastSendByEmail.get(userEmail) ?? 0;
  const now = Date.now();
  if (now - last < COOLDOWN_MS) {
    const minutes_left = Math.ceil((COOLDOWN_MS - (now - last)) / 60000);
    return res.status(429).json({
      code: "COOLDOWN",
      message: "Espera antes de volver a enviar.",
      minutes_left,
    });
  }

  const subject = asunto
    ? `[Contacto] ${asunto}`
    : "[Contacto] Nuevo mensaje desde el sitio";

  const text =
    `Origen (usuario con sesión): ${userEmail}\n` +
    `Nombre: ${nombre}\n` +
    `Teléfono: ${telefono}\n` +
    `Correo indicado por el visitante: ${correo}\n\n` +
    `Mensaje:\n${mensaje}`;

  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;color:#111;">
      <p><strong>Origen (usuario con sesión):</strong> ${userEmail}</p>
      <p><strong>Nombre:</strong> ${nombre}</p>
      <p><strong>Teléfono:</strong> ${telefono}</p>
      <p><strong>Correo indicado por el visitante:</strong> ${correo}</p>
      <hr/>
      <p style="white-space:pre-wrap">${escapeHtml(mensaje)}</p>
    </div>
  `;

  try {
    // Verifica conexión SMTP
    await transporter.verify();

    const fromAddress = FROM_EMAIL || SMTP_USER;
    const toAddress = TO_EMAIL || FROM_EMAIL || SMTP_USER;

    if (!fromAddress || !toAddress) {
      return res.status(500).json({
        code: "MAIL_MISCONFIG",
        message: "Faltan FROM_EMAIL o TO_EMAIL en el backend.",
      });
    }

    // Envío del correo
    await transporter.sendMail({
      from: fromAddress,
      to: toAddress,
      subject,
      text,
      html,
      replyTo: correo, // para responder directo al visitante
    });

    lastSendByEmail.set(userEmail, now);
    res.json({ ok: true, message: "Mensaje enviado correctamente." });
  } catch (err: any) {
    console.error("Mail send error:", err?.message || err);
    res
      .status(500)
      .json({ code: "MAIL_ERROR", message: "No se pudo enviar el correo." });
  }
});

function escapeHtml(s: string) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export default router;

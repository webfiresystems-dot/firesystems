import { Router } from "express";
import { PrismaClient } from "@prisma/client";
import { ensureAuth } from "../middlewares/authz";

const prisma = new PrismaClient();
const subsRouter = Router();

async function userIsAdmin(email: string): Promise<boolean> {
  if (!email) return false;
  const match = await prisma.usuarioRol.findFirst({
    where: { usuarioEmail: email, rol: { admin: true } },
    include: { rol: true },
  });
  return !!match;
}

/**
 * Crear o asegurar suscripción por email (idempotente).
 * Público, no requiere login.
 */
subsRouter.post("/", async (req, res) => {
  try {
    const { email } = req.body || {};
    if (!email || typeof email !== "string")
      return res.status(400).json({ message: "Email requerido" });

    const normalized = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized))
      return res.status(400).json({ message: "Email inválido" });

    const sub = await prisma.suscripcion.upsert({
      where: { email: normalized },
      update: {},
      create: { email: normalized },
    });

    return res.json({ id: sub.id, email: sub.email, createdAt: sub.createdAt });
  } catch (e: any) {
    console.error("POST /subs error:", e);
    return res.status(500).json({ message: "No se pudo registrar la suscripción" });
  }
});

/**
 * Listar suscripciones. Solo admin.
 */
subsRouter.get("/", ensureAuth, async (req, res) => {
  try {
    const email = (req as any).user?.email as string | undefined;
    if (!email) return res.status(401).json({ message: "No autorizado" });

    const isAdmin = await userIsAdmin(email);
    if (!isAdmin) return res.status(403).json({ message: "Solo para administradores" });

    const list = await prisma.suscripcion.findMany({
      orderBy: { createdAt: "desc" },
    });
    return res.json(list);
  } catch (e: any) {
    console.error("GET /subs error:", e);
    return res.status(500).json({ message: "Error obteniendo suscriptores" });
  }
});

/**
 * Saber si el usuario autenticado es admin.
 */
subsRouter.get("/is-admin", ensureAuth, async (req, res) => {
  try {
    const email = (req as any).user?.email as string | undefined;
    const isAdmin = await userIsAdmin(email || "");
    return res.json({ isAdmin: !!isAdmin });
  } catch (e: any) {
    return res.json({ isAdmin: false });
  }
});

export default subsRouter;

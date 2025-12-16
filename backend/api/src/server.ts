// server.ts 
import "dotenv/config";
import express from "express";
import cors from "cors";
import morgan from "morgan";
import path from "path";
import { PrismaClient } from "@prisma/client";

// Types
import type {
  Router as ExpressRouter,
  Request,
  Response,
  NextFunction,
} from "express";

import { empresasRouter } from "./routes/empresas";
import { usuariosRouter } from "./routes/usuarios";
import { extintoresRouter } from "./routes/extintores";
import { inspeccionesRouter } from "./routes/inspecciones";
import { procesosRouter } from "./routes/procesos";
import { rolesRouter } from "./routes/roles";
import { codigosRouter } from "./routes/codigos";
import { ensureAuth } from "./middlewares/authz";
import { blogsRouter } from "./routes/blogs";
import tiendaRouter from "./routes/tienda";

// ❗ reemplazo del import de chat: carga segura
// eslint-disable-next-line @typescript-eslint/no-var-requires
const chatModule = require("./routes/chat");
const chatRouter: ExpressRouter = (chatModule?.default ?? chatModule) as ExpressRouter;

// 👉 contacto (sin OAuth)
import contactoRoutes from "./routes/contacto";

// 👉 pedidos (nuevo)
import pedidosRouter from "./routes/pedidos";

// 👉 suscripciones (nuevo)
import subsRouter from "./routes/sub";

const prisma = new PrismaClient();
const app = express();

/* ============ CORS ============ */
// frontend local + dominios de producción
const allowedOrigins = [
  "http://localhost:5173",
  "https://firesystemscr-dev.com",
  "https://www.firesystemscr-dev.com",
  "https://firesystemscr.com",
  "https://www.firesystemscr.com",
];

app.use(
  cors({
    origin(origin, cb) {
      // peticiones sin origen (curl, Postman) o en la misma origin
      if (!origin || allowedOrigins.includes(origin)) {
        return cb(null, true);
      }
      return cb(null, false);
    },
    credentials: true,
  })
);

app.use(express.json({ limit: "15mb" }));
app.use(express.urlencoded({ limit: "15mb", extended: true }));

app.use(morgan("dev"));

/* ============ FRONTEND STATIC ============ */
/**
 * Estructura en el servidor Plesk:
 *
 *   /firesystemscr-dev.com/
 *     httpdocs/
 *       frontend/
 *         web/
 *           dist/        <-- build de React (Vite)
 *     backend/
 *       api/
 *         dist/          <-- server.js compilado
 *
 * __dirname en runtime = /firesystemscr-dev.com/backend/api/dist
 * Por eso subimos 3 niveles y entramos a httpdocs/frontend/web/dist
 */
const FRONTEND_DIST = path.join(
  __dirname,
  "../../../httpdocs/frontend/web/dist"
);

// Archivos estáticos del build
app.use(express.static(FRONTEND_DIST));

/* ============ HEALTH & DB TEST ============ */

// Health check en varias rutas para no pelearse con el proxy
app.get(["/health", "/api/health", "/backend/api/health"], (req, res) =>
  res.json({ ok: true, path: req.originalUrl })
);

// DB test
app.get(["/db-test", "/backend/api/db-test"], async (_req, res) => {
  try {
    const now = await prisma.$queryRaw`SELECT NOW()`;
    res.json({ connected: true, now });
  } catch (error: any) {
    console.error("❌ Database connection error:", error);
    res.status(500).json({ connected: false, error: error.message });
  }
});

/* ============ RUTAS DE NEGOCIO ============ */
/**
 * NOTA:
 *  - En local:        http://localhost:4000/usuarios/login
 *  - En producción:   https://firesystemscr-dev.com/backend/api/usuarios/login
 *    (el proxy NO recorta /backend/api, así que lo montamos también)
 */

// Auth / Usuarios
app.use(["/usuarios", "/backend/api/usuarios"], usuariosRouter);

// Empresas
app.use(["/empresas", "/backend/api/empresas"], empresasRouter);

/* ===== EXTINTORES: entrada SPA + API ===== */

// 1) Entrada SPA para /extintores (solo navegaciones HTML)
app.get("/extintores", (req: Request, res: Response, next: NextFunction) => {
  const accept = req.headers.accept || "";
  if (!accept.includes("text/html")) {
    // No es una navegación de página, dejar que siga al router de API
    return next();
  }

  res.sendFile(path.join(FRONTEND_DIST, "index.html"), (err) => {
    if (err) {
      console.error("❌ Error enviando index.html (extintores):", err);
      if (!res.headersSent) {
        res.status(500).send("Internal Server Error");
      }
    }
  });
});

// 2) API de extintores (como los demás módulos)
app.use(["/extintores", "/backend/api/extintores"], extintoresRouter);

// Inspecciones
app.use(["/inspecciones", "/backend/api/inspecciones"], inspeccionesRouter);

// Procesos
app.use(["/procesos", "/backend/api/procesos"], procesosRouter);

// Roles
app.use(["/roles", "/backend/api/roles"], rolesRouter);

// Códigos
app.use(["/codigos", "/backend/api/codigos"], codigosRouter);

// Blogs
app.use(["/blogs", "/backend/api/blogs"], blogsRouter);

// Tienda
app.use(["/tienda", "/backend/api/tienda"], tiendaRouter);

/* ===== PEDIDOS: SOLO API EN /backend/api/pedidos ===== */

// API de pedidos (dashboard admin)
app.use("/backend/api/pedidos", pedidosRouter);

// Suscripciones / newsletter
app.use(["/subs", "/backend/api/subs"], subsRouter);

// Contacto (router que define /contact, /contact/test, etc.)
app.use(["/api", "/backend/api"], contactoRoutes);

// Chatbot / chat API
app.use(["/api", "/backend/api"], chatRouter);

/* ============ LOGOUT ============ */
// ✅ Logout con revocación opcional
app.post(["/logout", "/backend/api/logout"], ensureAuth, async (req, res) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return res.status(400).json({ message: "Falta token" });

    try {
      const candidates = [
        (prisma as any).tokenRevocado,
        (prisma as any).tokenRevocados,
        (prisma as any).revokedToken,
        (prisma as any).revokedTokens,
        (prisma as any).tokenBlacklist,
      ];
      const model = candidates.find((m) => !!m?.create);
      if (model) {
        await model.create({ data: { token } });
      }
    } catch {}

    const email = (req as any).user.email as string;
    await prisma.codigoTrabajador.updateMany({
      where: { asignadoEmail: email, estado: { in: ["Activo", "Suspendido"] } },
      data: { estado: "Disponible" },
    });

    res.json({ message: "Sesión cerrada correctamente" });
  } catch (e: any) {
    console.error("Logout error:", e);
    res
      .status(500)
      .json({ message: "Error cerrando sesión", error: e.message });
  }
});

/* ============ SEEDS ============ */

// Seed roles (sin tocar)
async function seedRoles() {
  const rolesPredeterminados = [
    {
      nombre: "Admin Full",
      admin: true,
      empresa: true,
      taller: true,
      campo: true,
      control: true,
    },
    {
      nombre: "Empresa",
      admin: false,
      empresa: true,
      taller: false,
      campo: false,
      control: false,
    },
    {
      nombre: "Técnico Full",
      admin: false,
      empresa: false,
      taller: true,
      campo: true,
      control: true,
    },
    {
      nombre: "Técnico Taller",
      admin: false,
      empresa: false,
      taller: true,
      campo: false,
      control: false,
    },
    {
      nombre: "Técnico Campo",
      admin: false,
      empresa: false,
      campo: true,
      taller: false,
      control: false,
    },
    {
      nombre: "Técnico Control",
      admin: false,
      empresa: false,
      control: true,
      taller: false,
      campo: false,
    },
  ];

  for (const rol of rolesPredeterminados) {
    await prisma.rol.upsert({
      where: { nombre: rol.nombre },
      update: {},
      create: rol,
    });
  }
  console.log("✅ Roles predeterminados creados o actualizados correctamente.");
}

/**
 * ✅ Seed para definir automáticamente el admin (idempotente)
 */
async function seedAdminFull() {
  const ADMIN_EMAIL = "firesystemcr@gmail.com";
  const ADMIN_CODE = "cmgsir14a000admincode";
  const ADMIN_ROLE_NAME = "Admin Full";

  try {
    // Asegurar que exista el rol "Admin Full"
    let adminRole = await prisma.rol.findFirst({
      where: { nombre: ADMIN_ROLE_NAME },
    });
    if (!adminRole) {
      console.warn('⚠️ Rol "Admin Full" no encontrado. Sembrando roles...');
      await seedRoles();
      adminRole = await prisma.rol.findFirst({
        where: { nombre: ADMIN_ROLE_NAME },
      });
    }
    if (!adminRole) {
      console.error(
        '❌ No se pudo crear/obtener el rol "Admin Full". Abortando seed de admin.'
      );
      return;
    }

    // Crear CodigoTrabajador solo si no existe ese código
    const existingCode = await prisma.codigoTrabajador.findFirst({
      where: { codigo: ADMIN_CODE },
    });

    if (!existingCode) {
      await prisma.codigoTrabajador.create({
        data: {
          codigo: ADMIN_CODE,
          rolId: adminRole.id,
          asignadoEmail: ADMIN_EMAIL,
          estado: "Activo",
        },
      });
      console.log("✅ CodigoTrabajador de admin creado.");
    } else {
      console.log("ℹ️ CodigoTrabajador ya existe. No se crea de nuevo.");
    }

    // Crear mapeo UsuarioRol solo si no existe para (email, rolId, empresaId=null)
    const existingUserRole = await prisma.usuarioRol.findFirst({
      where: {
        usuarioEmail: ADMIN_EMAIL,
        rolId: adminRole.id,
        empresaId: null,
      },
    });

    if (!existingUserRole) {
      await prisma.usuarioRol.create({
        data: {
          usuarioEmail: ADMIN_EMAIL,
          rolId: adminRole.id,
          empresaId: null,
        },
      });
      console.log("✅ UsuarioRol (admin) creado.");
    } else {
      console.log("ℹ️ UsuarioRol (admin) ya existe. No se crea de nuevo.");
    }
  } catch (err) {
    console.error("❌ Error en seedAdminFull:", err);
  }
}

seedRoles().catch((err) => {
  console.error("❌ Error creando roles predeterminados:", err);
});

// 👇 nuevo: sembrar admin 1 sola vez (idempotente)
seedAdminFull().catch((err) => {
  console.error("❌ Error definiendo admin automáticamente:", err);
});

/* ============ SPA FALLBACK (REACT) ============ */
/**
 * Middleware genérico: cualquier GET que no haya sido respondido antes
 * y NO sea /backend/api* ni /api* → devuelve index.html.
 *
 * Sin patrones raros, sin path-to-regexp tocando nada.
 */
function spaFallback(req: Request, res: Response, next: NextFunction) {
  // Solo para GET
  if (req.method !== "GET") return next();

  // No tocar rutas del backend / API
  if (req.path.startsWith("/backend/api") || req.path.startsWith("/api")) {
    return next();
  }

  res.sendFile(path.join(FRONTEND_DIST, "index.html"), (err) => {
    if (err) {
      console.error("❌ Error enviando index.html:", err);
      if (!res.headersSent) {
        res.status(500).send("Internal Server Error");
      }
    }
  });
}

// Debe ir DESPUÉS de todas las rutas anteriores
app.use(spaFallback);

/* ============ ARRANQUE ============ */

const port = process.env.PORT || 4000;
app.listen(port, () =>
  console.log(`🚀 API running at http://localhost:${port}`)
);

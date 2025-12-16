import { Router } from "express";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const router = Router();
const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || "dev_secret_key"; // ⚠️ replace in production

/* ============================
   REGISTER USER
============================ */
router.post("/register", async (req, res) => {
  try {
    const { nombre, email, password } = req.body;

    // 🔒 Validate input
    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "Correo y contraseña son requeridos" });
    }

    // 🔍 Check if user exists
    const existing = await prisma.usuario.findUnique({ where: { email } });
    if (existing) {
      return res
        .status(409)
        .json({ message: "Este correo ya está registrado" });
    }

    // 🔐 Hash password
    const hashed = await bcrypt.hash(password, 10);

    // ✅ Create new user with hashed password
    const user = await prisma.usuario.create({
      data: { email, nombre, password: hashed },
      select: { email: true, nombre: true },
    });

    res
      .status(201)
      .json({ message: "Usuario registrado correctamente", user });
  } catch (error: any) {
    console.error("❌ Error registrando usuario:", error);
    res.status(500).json({ message: "Error interno del servidor" });
  }
});

/* ============================
   LOGIN USER
============================ */
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    // 🔒 Validate input
    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "Correo y contraseña son requeridos" });
    }

    // 🔍 Find user
    const user = await prisma.usuario.findUnique({
      where: { email },
      select: { email: true, nombre: true, password: true },
    });

    if (!user)
      return res.status(404).json({ message: "Usuario no encontrado" });

    // ✅ Compare passwords
    const isValid = await bcrypt.compare(password, user.password || "");
    if (!isValid)
      return res.status(401).json({ message: "Contraseña incorrecta" });

    // 🔑 Generate JWT token (7 days)
    const token = jwt.sign({ email: user.email }, JWT_SECRET, {
      expiresIn: "7d",
    });

    res.json({
      message: "Inicio de sesión exitoso",
      user: { email: user.email, nombre: user.nombre },
      token,
    });
  } catch (error: any) {
    console.error("❌ Error en login:", error);
    res.status(500).json({ message: "Error al iniciar sesión" });
  }
});

/* ============================
   VERIFY TOKEN
============================ */
router.get("/verify", async (req, res) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token)
      return res.status(401).json({ message: "Token no proporcionado" });

    // 🧩 Verify JWT
    const decoded = jwt.verify(token, JWT_SECRET) as { email: string };

    // 🔍 Find user
    const user = await prisma.usuario.findUnique({
      where: { email: decoded.email },
      select: { email: true, nombre: true },
    });

    if (!user)
      return res.status(404).json({ message: "Usuario no encontrado" });

    res.json({ valid: true, user });
  } catch (error: any) {
    console.error("❌ Error verificando token:", error);
    res.status(401).json({ valid: false, error: error.message });
  }
});

export const usuariosRouter = router;

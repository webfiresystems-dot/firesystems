import { PrismaClient } from '@prisma/client';
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_key';

export type UserPerms = {
  admin: boolean;
  empresa: boolean;
  taller: boolean;
  campo: boolean;
  control: boolean;
  empresas: (string | null)[];
};

/* ====== EXPORTS QUE NECESITA CONTACTO/AUTH ====== */

/** Request tipado con user.email para rutas que ya pasaron por ensureAuth */
export interface AuthedRequest extends Request {
  user?: { email: string };
}

/** Firma un JWT de sesión con el email (lo usa /api/auth/google/callback) */
export function signSession(email: string): string {
  return jwt.sign({ email, sub: email }, JWT_SECRET, { expiresIn: '14d' });
}

/* =============== LÓGICA EXISTENTE ================= */

// Decodifica email desde el token
function decodeAuth(req: Request) {
  const raw = req.headers.authorization?.split(' ')[1];
  if (!raw) throw new Error('Falta token');
  const decoded = jwt.verify(raw, JWT_SECRET) as { email: string };
  return { email: decoded.email, token: raw };
}

// Detecta de forma segura si el token está revocado sin reventar si el modelo no existe
async function isTokenRevoked(token: string): Promise<boolean> {
  try {
    const candidates = [
      (prisma as any).tokenRevocado,
      (prisma as any).tokenRevocados,
      (prisma as any).revokedToken,
      (prisma as any).revokedTokens,
      (prisma as any).tokenBlacklist,
    ];
    const model = candidates.find(m => !!m && (m.findUnique || m.findFirst));
    if (!model) return false;

    if (model.findUnique) {
      const row = await model.findUnique({ where: { token } });
      return !!row;
    }
    const row = await model.findFirst({ where: { token } });
    return !!row;
  } catch {
    return false;
  }
}

// Middleware de autenticación con verificación de revocación
export async function ensureAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const { email, token } = decodeAuth(req);
    if (await isTokenRevoked(token)) {
      return res.status(401).json({ message: 'Token revocado, inicie sesión de nuevo' });
    }
    (req as any).user = { email };
    next();
  } catch (e: any) {
    return res.status(401).json({ message: 'No autenticado', error: e.message });
  }
}

/** Alias que esperan tus rutas de contacto */
export const verifyBearer = ensureAuth;

/**
 * Construye permisos del usuario combinando:
 *  - Asignaciones explícitas en UsuarioRol
 *  - Códigos de trabajador asignados al email
 */
export async function getUserPerms(email: string) {
  const [byUsuarioRol, byCodigo] = await Promise.all([
    prisma.usuarioRol.findMany({
      where: { usuarioEmail: email },
      select: {
        empresaId: true,
        rol: { select: { admin: true, empresa: true, taller: true, campo: true, control: true } },
      },
    }),
    prisma.codigoTrabajador.findMany({
      where: { asignadoEmail: email, estado: { in: ['Activo', 'Disponible'] } },
      select: {
        // N:M: ahora viene de la relación 'empresas'
        empresas: { select: { id: true } },
        rol: { select: { admin: true, empresa: true, taller: true, campo: true, control: true } },
      },
    }),
  ]);

  const perms: UserPerms = {
    admin: false,
    empresa: false,
    taller: false,
    campo: false,
    control: false,
    empresas: [],
  };

  // Permisos por UsuarioRol (sigue igual; aquí sí existe empresaId 1:1)
  for (const r of byUsuarioRol) {
    if (!r.rol) continue;
    perms.admin ||= !!r.rol.admin;
    perms.empresa ||= !!r.rol.empresa;
    perms.taller ||= !!r.rol.taller;
    perms.campo ||= !!r.rol.campo;
    perms.control ||= !!r.rol.control;
    perms.empresas.push(r.empresaId ?? null);
  }

  // Permisos por Código (ahora múltiples empresas por código)
  for (const c of byCodigo) {
    if (!c.rol) continue;
    perms.admin ||= !!c.rol.admin;
    perms.empresa ||= !!c.rol.empresa;
    perms.taller ||= !!c.rol.taller;
    perms.campo ||= !!c.rol.campo;
    perms.control ||= !!c.rol.control;
    // empuja todas las empresas asociadas al código
    perms.empresas.push(...(c.empresas?.map(e => e.id) ?? []));
  }

  return perms;
}

/** Verifica acceso a empresa (admin o asociación a esa empresa) */
export async function assertEmpresaAccess(req: Request, empresaId: string) {
  const email = (req as any).user?.email as string;
  const p = await getUserPerms(email);
  if (p.admin) return { ok: true, perms: p };
  const allowed = p.empresas.filter(Boolean).includes(empresaId);
  return { ok: allowed, perms: p };
}

/** Checks de módulos */
export function hasAnyPerm(p: UserPerms, required: Array<'admin' | 'empresa' | 'taller' | 'campo' | 'control'>) {
  if (p.admin) return true;
  const techFull = p.taller && p.campo && p.control;
  const needsTech = required.some(r => r === 'taller' || r === 'campo' || r === 'control');
  if (techFull && needsTech) return true;
  return required.some(r => (p as any)[r] === true);
}

export function ensureModulo(required: Array<'admin' | 'empresa' | 'taller' | 'campo' | 'control'>) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const email = (req as any).user?.email as string;
      if (!email) return res.status(401).json({ message: 'No autenticado' });
      const p = await getUserPerms(email);
      if (!hasAnyPerm(p, required)) {
        return res.status(403).json({ message: `Sin permiso ${required.join('/').toUpperCase()}` });
      }
      next();
    } catch (e: any) {
      return res.status(500).json({ message: 'Error de autorización', error: e.message });
    }
  };
}

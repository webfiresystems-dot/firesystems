import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { ensureAuth, getUserPerms } from '../middlewares/authz';

const prisma = new PrismaClient();
export const rolesRouter = Router();

/* Admin-like helper */
async function isAdminLike(email: string): Promise<boolean> {
  try {
    const perms = await getUserPerms(email);
    if (perms?.admin) return true;

    const codeAdmin = await prisma.codigoTrabajador.findFirst({
      where: {
        asignadoEmail: email,
        estado: { in: ['Activo', 'Disponible'] },
        rol: { admin: true },
      },
      select: { codigo: true },
    });
    return !!codeAdmin;
  } catch {
    return false;
  }
}

/** Listar roles — silencioso para no-admin (200 []) */
rolesRouter.get('/', ensureAuth, async (req, res) => {
  try {
    const email = (req as any).user.email as string;
    const ok = await isAdminLike(email);
    if (!ok) {
      return res.json([]); // sin 403 para evitar ruido
    }

    const data = await prisma.rol.findMany({
      orderBy: { nombre: 'asc' },
      select: {
        id: true, nombre: true,
        admin: true, empresa: true, taller: true, campo: true, control: true,
      },
    });
    res.json(data);
  } catch (err: any) {
    console.error('GET /roles error', err);
    res.status(500).json({ message: 'Error listando roles' });
  }
});

/** Ver roles de un correo (autenticado) + merge con roles derivados de códigos asignados */
rolesRouter.get('/usuario/:email', ensureAuth, async (req, res) => {
  try {
    const email = String(req.params.email);

    const persisted = await prisma.usuarioRol.findMany({
      where: { usuarioEmail: email },
      select: {
        id: true,
        empresaId: true,
        rolId: true,
        rol: { select: { id: true, nombre: true, admin: true, empresa: true, taller: true, campo: true, control: true } },
        empresa: { select: { id: true, nombre: true } },
      },
    });

    // Roles derivados de códigos activos/disponibles asignados al correo
    const codeBased = await prisma.codigoTrabajador.findMany({
      where: {
        asignadoEmail: email,
        estado: { in: ['Activo', 'Disponible'] },
        rol: { isNot: null },
      },
      select: {
        empresas: { select: { id: true, nombre: true } },
        rol: { select: { id: true, nombre: true, admin: true, empresa: true, taller: true, campo: true, control: true } },
      },
    });

    const derived = codeBased.flatMap(c => {
      const companies = (c.empresas?.length ? c.empresas : [null]) as any[];
      return companies.map((e) => ({
        // id sintético para que el front no llore; no persiste
        id: `code:${c.rol.id}:${e?.id ?? 'null'}`,
        empresaId: e?.id ?? null,
        rolId: c.rol.id,
        rol: c.rol,
        empresa: e ? { id: e.id, nombre: e.nombre } : null,
      }));
    });

    // Merge sin duplicados por (rolId, empresaId)
    const key = (x: any) => `${x.rolId}::${x.empresaId ?? 'null'}`;
    const map = new Map<string, any>();
    [...persisted, ...derived].forEach(r => {
      const k = key(r);
      if (!map.has(k)) map.set(k, r);
    });

    res.json(Array.from(map.values()));
  } catch (err: any) {
    console.error('GET /roles/usuario/:email error', err);
    res.status(500).json({ message: 'Error obteniendo roles del usuario' });
  }
});

/** Crear rol (admin) */
rolesRouter.post('/', ensureAuth, async (req, res) => {
  try {
    const email = (req as any).user.email as string;
    const ok = await isAdminLike(email);
    if (!ok) return res.status(403).json({ message: 'Solo admin' });

    const { nombre, admin, empresa, taller, campo, control } = req.body ?? {};
    if (!nombre || !String(nombre).trim()) {
      return res.status(400).json({ message: 'nombre requerido' });
    }

    const x = await prisma.rol.create({
      data: {
        nombre: String(nombre).trim(),
        admin: !!admin, empresa: !!empresa, taller: !!taller, campo: !!campo, control: !!control,
      },
      select: { id: true, nombre: true, admin: true, empresa: true, taller: true, campo: true, control: true },
    });
    res.status(201).json(x);
  } catch (err: any) {
    if (err?.code === 'P2002') return res.status(409).json({ message: 'Ya existe un rol con ese nombre' });
    console.error('POST /roles error', err);
    res.status(500).json({ message: 'Error creando rol' });
  }
});

/** Asignar rol a correo (admin) — bloqueo auto-asignación */
rolesRouter.post('/assign', ensureAuth, async (req, res) => {
  try {
    const authEmail = (req as any).user.email as string;
    const ok = await isAdminLike(authEmail);
    if (!ok) return res.status(403).json({ message: 'Solo admin' });

    const { email, rolId, empresaId } = req.body ?? {};
    if (!email || !rolId) return res.status(400).json({ message: 'email y rolId requeridos' });

    if (String(email).toLowerCase() === String(authEmail).toLowerCase()) {
      return res.status(403).json({ message: 'No puedes asignarte/modificarte tu propio rol' });
    }

    await prisma.usuario.upsert({ where: { email }, update: {}, create: { email } });

    const x = await prisma.usuarioRol.upsert({
      where: {
        usuarioEmail_rolId_empresaId: {
          usuarioEmail: String(email),
          rolId: String(rolId),
          empresaId: empresaId ? String(empresaId) : null,
        },
      },
      update: {},
      create: {
        usuarioEmail: String(email),
        rolId: String(rolId),
        empresaId: empresaId ? String(empresaId) : null,
      },
      select: { id: true, usuarioEmail: true, rolId: true, empresaId: true },
    });

    res.status(201).json(x);
  } catch (err: any) {
    console.error('POST /roles/assign error', err);
    res.status(500).json({ message: 'Error asignando rol' });
  }
});

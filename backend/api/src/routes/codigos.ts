import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import jwt from 'jsonwebtoken';
import { ensureAuth, getUserPerms } from '../middlewares/authz';

const prisma = new PrismaClient();
export const codigosRouter = Router();

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_key';

/* Admin-like: rol persistido admin o código asignado con rol admin (Activo/Disponible) */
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

/**
 * Sincroniza Usuario + UsuarioRol a partir del código indicado.
 * - Crea el Usuario si no existe.
 * - Upsert de UsuarioRol por cada empresa conectada al código (o null si no hay).
 * - No elimina asignaciones existentes para no romper manuales.
 */
async function syncUserRolesForCode(codigo: string) {
  const code = await prisma.codigoTrabajador.findUnique({
    where: { codigo },
    include: {
      empresas: { select: { id: true } },
      rol: { select: { id: true } },
    },
  });
  if (!code || !code.asignadoEmail || !code.rol) return;

  const email = code.asignadoEmail;
  const rolId = code.rol.id;

  // Asegurar usuario
  await prisma.usuario.upsert({
    where: { email },
    update: {},
    create: { email },
  });

  // Empresas del código; si no hay, hacemos entrada con empresaId null
  const empresaIds = (code.empresas ?? []).map(e => e.id);
  const targets = empresaIds.length ? empresaIds : [null];

  // Upsert por combinación (email, rolId, empresaId)
  await Promise.all(
    targets.map((empresaId) =>
      prisma.usuarioRol.upsert({
        where: {
          usuarioEmail_rolId_empresaId: {
            usuarioEmail: email,
            rolId,
            empresaId: empresaId ?? null,
          },
        },
        update: {},
        create: {
          usuarioEmail: email,
          rolId,
          empresaId: empresaId ?? null,
        },
      })
    )
  );
}

/** Listar códigos — silencioso para no-admin (200 []) */
codigosRouter.get('/', ensureAuth, async (req, res) => {
  try {
    const email = (req as any).user.email as string;
    const ok = await isAdminLike(email);

    if (!ok) {
      // Lectura silenciosa: no revelar error a clientes no-admin
      return res.json([]);
    }

    const data = await prisma.codigoTrabajador.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        codigo: true,
        estado: true,
        asignadoEmail: true,
        createdAt: true,
        empresas: { select: { id: true, nombre: true } },
        rol: { select: { id: true, nombre: true } },
      },
    });
    res.json(data);
  } catch (err: any) {
    console.error('GET /codigos error', err);
    res.status(500).json({ message: 'Error listando códigos' });
  }
});

/** Crear código (admin) */
codigosRouter.post('/', ensureAuth, async (req, res) => {
  try {
    const email = (req as any).user.email as string;
    const ok = await isAdminLike(email);
    if (!ok) return res.status(403).json({ message: 'Solo admin' });

    const { empresasIds, rolId, asignadoEmail, estado } = (req.body ?? {}) as {
      empresasIds?: string[];
      rolId: string;
      asignadoEmail?: string | null;
      estado?: string;
    };
    if (!rolId) return res.status(400).json({ message: 'rolId requerido' });

    const gen = () => `WRK-${Math.floor(100000 + Math.random() * 900000)}`;
    let codigo = gen();
    for (let i = 0; i < 5; i++) {
      const exists = await prisma.codigoTrabajador.findUnique({ where: { codigo } });
      if (!exists) break;
      codigo = gen();
    }

    if (asignadoEmail) {
      await prisma.usuario.upsert({
        where: { email: asignadoEmail },
        update: {},
        create: { email: asignadoEmail },
      });
    }

    const x = await prisma.codigoTrabajador.create({
      data: {
        codigo,
        rolId: String(rolId),
        asignadoEmail: asignadoEmail || null,
        estado: estado || 'Disponible',
        empresas: (empresasIds && empresasIds.length)
          ? { connect: empresasIds.map((id) => ({ id })) }
          : undefined,
      },
      select: {
        codigo: true,
        estado: true,
        asignadoEmail: true,
        createdAt: true,
        empresas: { select: { id: true, nombre: true } },
        rol: { select: { id: true, nombre: true } },
      },
    });

    // Sincronizar UsuarioRol inmediatamente
    await syncUserRolesForCode(x.codigo);

    res.status(201).json(x);
  } catch (err: any) {
    console.error('POST /codigos error', err);
    res.status(500).json({ message: 'Error creando código' });
  }
});

/** Eliminar código (admin) */
codigosRouter.delete('/:codigo', ensureAuth, async (req, res) => {
  try {
    const authEmail = (req as any).user.email as string;
    const ok = await isAdminLike(authEmail);
    if (!ok) return res.status(403).json({ message: 'Solo admin' });

    const target = await prisma.codigoTrabajador.findUnique({
      where: { codigo: req.params.codigo },
      select: { asignadoEmail: true },
    });
    if (target?.asignadoEmail && target.asignadoEmail.toLowerCase() === authEmail.toLowerCase()) {
      return res.status(403).json({ message: 'No puedes eliminar tu propio código asignado' });
    }

    await prisma.codigoTrabajador.delete({ where: { codigo: req.params.codigo } });
    res.json({ ok: true });
  } catch (err: any) {
    console.error('DELETE /codigos/:codigo error', err);
    res.status(500).json({ message: 'Error eliminando código' });
  }
});

/** Editar código (admin) */
codigosRouter.patch('/:codigo', ensureAuth, async (req, res) => {
  try {
    const authEmail = (req as any).user.email as string;
    const ok = await isAdminLike(authEmail);
    if (!ok) return res.status(403).json({ message: 'Solo admin' });

    const { asignadoEmail, estado, empresasIds, rolId } = (req.body ?? {}) as {
      asignadoEmail?: string | null;
      estado?: string;
      empresasIds?: string[];
      rolId?: string;
    };

    const current = await prisma.codigoTrabajador.findUnique({
      where: { codigo: req.params.codigo },
      select: { asignadoEmail: true },
    });
    if (!current) return res.status(404).json({ message: 'Código no encontrado' });

    // Bloqueo de auto-modificación
    const isSelf = current.asignadoEmail && current.asignadoEmail.toLowerCase() === authEmail.toLowerCase();
    if (isSelf && (rolId !== undefined || estado !== undefined || asignadoEmail !== undefined)) {
      return res.status(403).json({ message: 'No puedes modificar tu propio rol/estado/asignación' });
    }

    if (asignadoEmail) {
      await prisma.usuario.upsert({
        where: { email: asignadoEmail },
        update: {},
        create: { email: asignadoEmail },
      });
    }

    const x = await prisma.codigoTrabajador.update({
      where: { codigo: req.params.codigo },
      data: {
        asignadoEmail: asignadoEmail === undefined ? undefined : (asignadoEmail || null),
        estado: estado ?? undefined,
        rolId: rolId ?? undefined,
        empresas: (empresasIds === undefined) ? undefined : { set: (empresasIds || []).map((id) => ({ id })) },
      },
      select: {
        codigo: true,
        estado: true,
        asignadoEmail: true,
        createdAt: true,
        empresas: { select: { id: true, nombre: true } },
        rol: { select: { id: true, nombre: true } },
      },
    });

    // Re-sincronizar UsuarioRol si cambió algo relevante
    await syncUserRolesForCode(x.codigo);

    res.json(x);
  } catch (err: any) {
    if (err?.code === 'P2025') return res.status(404).json({ message: 'Código no encontrado' });
    console.error('PATCH /codigos/:codigo error', err);
    res.status(500).json({ message: 'Error actualizando código' });
  }
});

/** Verify (token + código) — para técnicos/empresa/admin */
codigosRouter.post('/verify', async (req, res) => {
  try {
    const { codigo, module } = req.body as { codigo: string; module: string };
    if (!codigo || !module)
      return res.status(400).json({ message: 'codigo y module son requeridos' });

    const raw = req.headers.authorization?.split(' ')[1];
    if (!raw) return res.status(401).json({ message: 'Falta token' });

    const decoded = jwt.verify(raw, JWT_SECRET) as { email: string };

    const code = await prisma.codigoTrabajador.findUnique({
      where: { codigo },
      include: {
        empresas: { select: { id: true, nombre: true } },
        rol: {
          select: {
            id: true, nombre: true,
            admin: true, empresa: true, taller: true, campo: true, control: true,
          },
        },
      },
    });

    if (!code) return res.status(404).json({ message: 'Código no existe' });
    if (code.estado !== 'Disponible' && code.estado !== 'Activo') {
      return res.status(403).json({ message: `Código en estado ${code.estado}` });
    }
    if (!code.asignadoEmail || code.asignadoEmail.toLowerCase() !== decoded.email.toLowerCase()) {
      return res.status(403).json({ message: 'El código no está asignado a tu correo' });
    }
    if (!code.rol) return res.status(400).json({ message: 'Código sin rol' });

    const allowed =
      module === 'admin'
        ? code.rol.admin
        : module === 'empresa'
        ? code.rol.empresa
        : module === 'taller'
        ? code.rol.taller
        : module === 'campo'
        ? code.rol.campo
        : module === 'control'
        ? code.rol.control
        : module === 'full'
        ? (code.rol.taller || code.rol.campo || code.rol.control || code.rol.empresa || code.rol.admin)
        : false;

    if (!allowed)
      return res.status(403).json({ message: 'Tu rol no tiene permiso para este módulo' });

    const first = (code.empresas && code.empresas[0]) || null;

    res.json({
      ok: true,
      empresaId: first?.id ?? null,
      empresaNombre: first?.nombre ?? null,
      empresas: code.empresas,
      rol: {
        id: code.rol.id,
        nombre: code.rol.nombre,
        admin: code.rol.admin,
        empresa: code.rol.empresa,
        taller: code.rol.taller,
        campo: code.rol.campo,
        control: code.rol.control,
      },
      permisos: {
        admin: code.rol.admin,
        empresa: code.rol.empresa,
        taller: code.rol.taller,
        campo: code.rol.campo,
        control: code.rol.control,
      },
    });
  } catch (e: any) {
    console.error('verify code error', e);
    res.status(401).json({ message: 'Token inválido o expirado' });
  }
});

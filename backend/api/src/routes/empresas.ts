import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { ensureAuth, getUserPerms } from '../middlewares/authz';

const prisma = new PrismaClient();
export const empresasRouter = Router();

async function genEmpresaCode() {
  const rand = () => `EMP-${Math.floor(1000 + Math.random() * 9000)}`;
  for (let i = 0; i < 5; i++) {
    const codigo = rand();
    const exists = await prisma.empresa.findUnique({ where: { codigo } });
    if (!exists) return codigo;
  }
  return `EMP-${Date.now().toString().slice(-4)}`;
}

/** Listado de empresas (admin) */
empresasRouter.get('/', ensureAuth, async (req, res) => {
  try {
    const email = (req as any).user.email as string;
    const perms = await getUserPerms(email);
    if (!perms.admin) return res.status(403).json({ message: 'Solo admin' });

    const data = await prisma.empresa.findMany({
      orderBy: { nombre: 'asc' },
      select: { id: true, nombre: true, codigo: true, createdAt: true, updatedAt: true },
    });
    res.json(data);
  } catch (err: any) {
    console.error('GET /empresas error', err);
    res.status(500).json({ message: 'Error listando empresas' });
  }
});

/** Crear empresa */
empresasRouter.post('/', ensureAuth, async (req, res) => {
  try {
    const email = (req as any).user.email as string;
    const perms = await getUserPerms(email);
    if (!perms.admin) return res.status(403).json({ message: 'Solo admin' });

    const { nombre, codigo } = req.body as { nombre: string; codigo?: string };
    if (!nombre || !String(nombre).trim()) return res.status(400).json({ message: 'nombre requerido' });

    const finalCodigo = (codigo && codigo.trim()) || (await genEmpresaCode());

    const x = await prisma.empresa.create({
      data: { nombre: nombre.trim(), codigo: finalCodigo },
      select: { id: true, nombre: true, codigo: true },
    });
    res.status(201).json(x);
  } catch (err: any) {
    if (err?.code === 'P2002') return res.status(409).json({ message: 'Código de empresa ya existe' });
    console.error('POST /empresas error', err);
    res.status(500).json({ message: 'Error creando empresa' });
  }
});

/** Editar empresa */
empresasRouter.patch('/:id', ensureAuth, async (req, res) => {
  try {
    const email = (req as any).user.email as string;
    const perms = await getUserPerms(email);
    if (!perms.admin) return res.status(403).json({ message: 'Solo admin' });

    const data: { nombre?: string; codigo?: string } = {};
    if (typeof req.body?.nombre === 'string') data.nombre = req.body.nombre.trim();
    if (typeof req.body?.codigo === 'string') data.codigo = req.body.codigo.trim();

    const x = await prisma.empresa.update({
      where: { id: req.params.id },
      data,
      select: { id: true, nombre: true, codigo: true },
    });
    res.json(x);
  } catch (err: any) {
    if (err?.code === 'P2025') return res.status(404).json({ message: 'Empresa no encontrada' });
    if (err?.code === 'P2002') return res.status(409).json({ message: 'Código de empresa ya existe' });
    console.error('PATCH /empresas/:id error', err);
    res.status(500).json({ message: 'Error actualizando empresa' });
  }
});

/** Borrar empresa */
empresasRouter.delete('/:id', ensureAuth, async (req, res) => {
  try {
    const email = (req as any).user.email as string;
    const perms = await getUserPerms(email);
    if (!perms.admin) return res.status(403).json({ message: 'Solo admin' });

    await prisma.empresa.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (err: any) {
    if (err?.code === 'P2025') return res.status(404).json({ message: 'Empresa no encontrada' });
    console.error('DELETE /empresas/:id error', err);
    res.status(409).json({ message: 'No se puede borrar: empresa con relaciones' });
  }
});

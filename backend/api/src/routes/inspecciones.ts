import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { ensureAuth, getUserPerms } from '../middlewares/authz';

const prisma = new PrismaClient();
export const inspeccionesRouter = Router();

/** POST /inspecciones  */
inspeccionesRouter.post('/', ensureAuth, async (req, res) => {
  const email = (req as any).user.email as string;
  const { extintorId, tipo, fecha, lugar, estado, respuestas } = req.body as {
    extintorId: string; tipo: 'CAMPO'|'TALLER'; fecha: string; lugar: string; estado: string;
    respuestas: { procesoId: string; resultado: 'si'|'no'|'na'|null; observacion: string }[];
  };

  const ext = await prisma.extintor.findUnique({ where: { id: extintorId } });
  if (!ext) return res.status(404).json({ message: 'Extintor no existe' });

  const perms = await getUserPerms(email);
  const inEmpresa = perms.admin || perms.empresas.includes(ext.empresaId);
  if (!inEmpresa) return res.status(403).json({ message: 'Sin acceso a empresa' });

  if (tipo === 'CAMPO' && !(perms.admin || perms.campo))  return res.status(403).json({ message: 'Sin permiso CAMPO' });
  if (tipo === 'TALLER' && !(perms.admin || perms.taller)) return res.status(403).json({ message: 'Sin permiso TALLER' });

  const created = await prisma.$transaction(async (tx) => {
    const ins = await tx.inspeccion.create({
      data: { extintorId, tipo, fecha: new Date(fecha), lugar, estado, autorEmail: email },
    });
    if (Array.isArray(respuestas) && respuestas.length) {
      await tx.respuesta.createMany({
        data: respuestas.map(r => ({
          inspeccionId: ins.id,
          procesoId: r.procesoId,
          resultado: r.resultado as any,
          observacion: r.observacion || null,
        })),
      });
    }
    return ins;
  });

  res.status(201).json(created);
});

/** GET /inspecciones/:id */
inspeccionesRouter.get('/:id', ensureAuth, async (req, res) => {
  const det = await prisma.inspeccion.findUnique({
    where: { id: req.params.id },
    include: {
      extintor: { select: { empresaId: true } },
      respuestas: {
        include: { proceso: { select: { id:true, key:true, label:true, tipo:true } } },
        orderBy: { proceso: { orden: 'asc' } },
      },
    },
  });
  if (!det) return res.status(404).json({ message:'No encontrada' });

  // seguridad empresa
  const email = (req as any).user.email as string;
  const perms = await getUserPerms(email);
  const inEmpresa = perms.admin || perms.empresas.includes(det.extintor.empresaId);
  if (!inEmpresa) return res.status(403).json({ message:'Sin acceso a empresa' });

  return res.json({
    id: det.id,
    fecha: det.fecha,
    tipo: det.tipo,
    lugar: det.lugar,
    estado: det.estado,
    respuestas: det.respuestas.map(r => ({
      proceso: r.proceso,
      resultado: r.resultado,
      observacion: r.observacion,
      fotoUrl: r.fotoUrl || null,
    })),
  });
});

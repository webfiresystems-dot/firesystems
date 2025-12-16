import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { ensureAuth } from '../middlewares/authz';

const prisma = new PrismaClient();
export const procesosRouter = Router();

/** GET /procesos?tipo=CAMPO|TALLER  (login requerido) */
procesosRouter.get('/', ensureAuth, async (req, res) => {
  const tipo = String(req.query.tipo || '');
  const data = await prisma.proceso.findMany({
    where: tipo ? { tipo: tipo as any } : undefined,
    orderBy: [{ tipo: 'asc' }, { orden: 'asc' }, { id: 'asc' }],
    select: { id:true, key:true, label:true, tipo:true, orden:true },
  });
  res.json(data);
});

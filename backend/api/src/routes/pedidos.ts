import { Router } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const router = Router();

/**
 * POST /pedidos
 * Crea un pedido con datos e items.
 */
router.post('/', async (req, res) => {
  try {
    const { datos, items } = req.body || {};

    if (!datos || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Faltan datos o no hay items.' });
    }

    const safeItems = items.map((it: any) => ({
      name: String(it?.name || '').slice(0, 150),
      price: Number.isFinite(+it?.price)
        ? Math.max(0, Math.round(+it.price))
        : 0,
      quantity: Number.isFinite(+it?.qty)
        ? Math.max(1, Math.floor(+it.qty))
        : 1,
    }));

    const total = safeItems.reduce(
      (acc, it) => acc + it.price * it.quantity,
      0
    );

    const created = await prisma.pedido.create({
      data: {
        nombre: String(datos.nombre || ''),
        telefono: String(datos.telefono || ''),
        correo: String(datos.correo || ''),
        asunto: String((datos as any).asunto || ''), // sigue vacío desde el front
        mensaje: String(datos.mensaje || ''),        // “Comentario extra…”
        total,
        estado: 'Nuevo',
        items: {
          create: safeItems.map((it) => ({
            name: it.name,
            price: it.price,
            quantity: it.quantity,
          })),
        },
      },
      include: { items: true },
    });

    return res.status(201).json(created);
  } catch (e: any) {
    console.error('❌ Error creando pedido:', e);
    return res
      .status(500)
      .json({ message: 'Error creando pedido', error: e.message });
  }
});

/**
 * GET /pedidos
 * Lista pedidos. Soporta ?correo= para filtrar por cliente.
 */
router.get('/', async (req, res) => {
  try {
    const correo = req.query.correo ? String(req.query.correo) : null;
    const where = correo ? { correo } : undefined;

    const list = await prisma.pedido.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: { items: true },
    });

    res.json(list);
  } catch (e: any) {
    console.error('❌ Error listando pedidos:', e);
    res
      .status(500)
      .json({ message: 'Error listando pedidos', error: e.message });
  }
});

/**
 * GET /pedidos/reporte
 * Reporte simple: total, suma de colones, conteo por estado.
 * Soporta ?correo= para reporte por cliente.
 *
 * IMPORTANTE: esta ruta va ANTES de '/:id' para que no la capture el param.
 */
router.get('/reporte', async (req, res) => {
  try {
    const correo = req.query.correo ? String(req.query.correo) : null;
    const where = correo ? { correo } : undefined;

    const [todos, nuevo, proceso, hecho] = await Promise.all([
      prisma.pedido.count({ where }),
      prisma.pedido.count({ where: { ...(where || {}), estado: 'Nuevo' } }),
      prisma.pedido.count({
        where: { ...(where || {}), estado: 'En proceso' },
      }),
      prisma.pedido.count({ where: { ...(where || {}), estado: 'Hecho' } }),
    ]);

    const sum = await prisma.pedido.aggregate({
      _sum: { total: true },
      where,
    });

    res.json({
      total: todos,
      totalColones: sum?._sum?.total || 0,
      porEstado: {
        Nuevo: nuevo,
        'En proceso': proceso,
        Hecho: hecho,
      },
    });
  } catch (e: any) {
    console.error('❌ Error reporte pedidos:', e);
    res
      .status(500)
      .json({ message: 'Error reporte pedidos', error: e.message });
  }
});

/**
 * GET /pedidos/:id
 * Detalle de un pedido.
 */
router.get('/:id', async (req, res) => {
  try {
    const one = await prisma.pedido.findUnique({
      where: { id: String(req.params.id) },
      include: { items: true },
    });
    if (!one) return res.status(404).json({ message: 'Pedido no encontrado' });
    res.json(one);
  } catch (e: any) {
    console.error('❌ Error obteniendo pedido:', e);
    res
      .status(500)
      .json({ message: 'Error obteniendo pedido', error: e.message });
  }
});

/**
 * PATCH /pedidos/:id
 * Cambiar estado: 'Nuevo' | 'En proceso' | 'Hecho'
 */
router.patch('/:id', async (req, res) => {
  try {
    const id = String(req.params.id);
    const estado = String(req.body?.estado || '').trim();
    const allowed = new Set(['Nuevo', 'En proceso', 'Hecho']);
    if (!allowed.has(estado)) {
      return res.status(400).json({ message: 'Estado inválido' });
    }

    const upd = await prisma.pedido.update({
      where: { id },
      data: { estado },
      include: { items: true },
    });
    res.json(upd);
  } catch (e: any) {
    console.error('❌ Error actualizando pedido:', e);
    res
      .status(500)
      .json({ message: 'Error actualizando pedido', error: e.message });
  }
});

/**
 * DELETE /pedidos/:id
 * Elimina pedido e items.
 */
router.delete('/:id', async (req, res) => {
  try {
    const id = String(req.params.id);
    await prisma.pedidoItem.deleteMany({ where: { pedidoId: id } });
    await prisma.pedido.delete({ where: { id } });
    res.json({ ok: true });
  } catch (e: any) {
    console.error('❌ Error eliminando pedido:', e);
    res
      .status(500)
      .json({ message: 'Error eliminando pedido', error: e.message });
  }
});

export default router;

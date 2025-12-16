import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { ensureAuth } from '../middlewares/authz';

const prisma = new PrismaClient();
const router = Router();

async function hasProductoTable(): Promise<boolean> {
  try {
    const rows = await prisma.$queryRawUnsafe<{ ok: boolean }[]>(`
      WITH t AS (
        SELECT to_regclass('public."Producto"') AS r1,
               to_regclass('public.producto')   AS r2
      )
      SELECT (r1 IS NOT NULL OR r2 IS NOT NULL) AS ok FROM t;
    `);
    return !!rows?.[0]?.ok;
  } catch {
    return false;
  }
}

/**
 * Middleware: asegura que existe el modelo en el client y la tabla en la BD.
 * - Si falta el client model: 500 con instrucciones.
 * - Si falta la tabla:
 *   - GET => 200 [] y header X-Warning
 *   - POST/PUT/DELETE => 500 con instrucciones de migrate/generate
 */
async function ensureProductoModel(req: any, res: any, next: any) {
  const hasClientModel = !!(prisma as any)?.producto?.findMany;
  if (!hasClientModel) {
    return res.status(500).json({
      message:
        'El modelo Producto no existe en el Prisma Client. Ejecutá:\n' +
        '1) npx prisma migrate dev --name add_producto\n' +
        '2) npx prisma generate\n' +
        'y reiniciá el servidor.',
    });
  }

  const tableExists = await hasProductoTable();
  if (!tableExists) {
    if (req.method === 'GET') {
      res.setHeader(
        'X-Warning',
        'Tabla Producto no existe. Ejecutá migrate/generate y reiniciá el server.'
      );
      return res.status(200).json([]);
    }
    return res.status(500).json({
      message:
        'La tabla "Producto" no existe en la base de datos. Ejecutá:\n' +
        'npx prisma migrate dev --name add_producto && npx prisma generate\n' +
        'y reiniciá el servidor.',
    });
  }

  next();
}

/** Verifica si el usuario autenticado tiene rol admin=true */
async function ensureAdminRole(req: any, res: any, next: any) {
  try {
    const email = req?.user?.email as string | undefined;
    if (!email) return res.status(401).json({ message: 'No autenticado' });

    const count = await prisma.usuarioRol.count({
      where: { usuarioEmail: email, rol: { is: { admin: true } } },
    });

    if (count === 0) {
      return res.status(403).json({ message: 'Solo administradores' });
    }
    next();
  } catch (err: any) {
    console.error('ensureAdminRole error:', err);
    res.status(500).json({ message: 'Error verificando permisos' });
  }
}

/* ========= helpers internos para validar imágenes ========= */

function isHttpUrl(value: string): boolean {
  return /^https?:\/\//i.test(value);
}

function isDataImage(value: string): boolean {
  return /^data:image\/[a-z0-9.+-]+;base64,/i.test(value);
}

/**
 * Valida una imagen opcional (URL o data:image base64).
 * Si está vacía, no hace nada.
 * Si es base64, revisa tamaño aprox con límite 2 MB.
 */
function validateOptionalImageField(
  value: string,
  fieldName: string
): { ok: boolean; message?: string } {
  const clean = (value || '').trim();
  if (!clean) return { ok: true };

  const http = isHttpUrl(clean);
  const dataImg = isDataImage(clean);

  if (!http && !dataImg) {
    return {
      ok: false,
      message: `${fieldName} debe ser una URL http(s) válida o un data:image/*;base64,...`,
    };
  }

  if (dataImg) {
    const b64 = clean.split(',')[1] || '';
    const approxBytes = Math.floor(b64.length * 0.75);
    if (approxBytes > 2 * 1024 * 1024) {
      return {
        ok: false,
        message: `La imagen en ${fieldName} excede el límite de 2 MB.`,
      };
    }
  }

  return { ok: true };
}

/**
 * GET /tienda/productos — Público.
 * Lista productos creados en BD para la tienda (usados por el JSX).
 */
router.get('/productos', ensureProductoModel, async (_req, res) => {
  try {
    const productos = await (prisma as any).producto.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        src: true,
        img2: true,
        img3: true,
        img4: true,
        description: true,
        price: true,
        stock: true,
        tag: true,
        type: true,
        subcategory: true,
        createdAt: true,
        createdBy: true,
      },
    });
    res.json(productos);
  } catch (e: any) {
    console.error('GET /tienda/productos error:', e?.message || e);
    res.status(500).json({ message: 'No se pudieron listar los productos' });
  }
});

/**
 * POST /tienda/productos — Solo ADMIN.
 * Crea un producto en BD.
 * Body:
 *  {
 *    name: string,
 *    src: string (URL o data:image/... base64)               // imagen principal (obligatoria)
 *    img2?: string, img3?: string, img4?: string             // imágenes opcionales
 *    description?: string,
 *    price: number,
 *    stock?: number,
 *    tag?: string,
 *    type?: string,
 *    subcategory?: string
 *  }
 */
router.post(
  '/productos',
  ensureAuth,
  ensureAdminRole,
  ensureProductoModel,
  async (req: any, res) => {
    try {
      const email = req?.user?.email as string | undefined;
      const {
        name,
        src,
        img2,
        img3,
        img4,
        description,
        price,
        stock,
        tag,
        type,
        subcategory,
      } = req.body || {};

      const cleanName = String(name || '').trim();
      const cleanSrc = String(src || '').trim();
      const cleanImg2 = String(img2 ?? '').trim();
      const cleanImg3 = String(img3 ?? '').trim();
      const cleanImg4 = String(img4 ?? '').trim();
      const cleanDescription = String(description ?? '').trim();

      const numPrice = Math.round(Number(price));
      const numStock =
        stock === undefined || stock === null
          ? 0
          : Math.round(Number(stock));

      const cleanTag = String(tag ?? '').trim();
      const cleanType = String(type ?? '').trim();
      const cleanSub = String(subcategory ?? '').trim();

      const finalTag = cleanTag || 'General';

      if (!cleanName || !cleanSrc) {
        return res
          .status(400)
          .json({ message: 'name y src (imagen principal) son obligatorios' });
      }
      if (!Number.isFinite(numPrice) || numPrice < 0) {
        return res
          .status(400)
          .json({ message: 'price debe ser un número >= 0' });
      }
      if (!Number.isFinite(numStock) || numStock < 0) {
        return res
          .status(400)
          .json({ message: 'stock debe ser un número >= 0' });
      }

      // Validación de imagen principal
      const mainCheck = validateOptionalImageField(cleanSrc, 'src');
      if (!mainCheck.ok) {
        return res.status(400).json({ message: mainCheck.message });
      }

      // Validación de imágenes adicionales (opcionales)
      const img2Check = validateOptionalImageField(cleanImg2, 'img2');
      if (!img2Check.ok) {
        return res.status(400).json({ message: img2Check.message });
      }

      const img3Check = validateOptionalImageField(cleanImg3, 'img3');
      if (!img3Check.ok) {
        return res.status(400).json({ message: img3Check.message });
      }

      const img4Check = validateOptionalImageField(cleanImg4, 'img4');
      if (!img4Check.ok) {
        return res.status(400).json({ message: img4Check.message });
      }

      const created = await (prisma as any).producto.create({
        data: {
          name: cleanName,
          src: cleanSrc,
          img2: cleanImg2 || null,
          img3: cleanImg3 || null,
          img4: cleanImg4 || null,
          description: cleanDescription || null,
          price: numPrice,
          stock: numStock,
          tag: finalTag,
          type: cleanType || null,
          subcategory: cleanSub || null,
          createdBy: email || null,
        },
        select: {
          id: true,
          name: true,
          src: true,
          img2: true,
          img3: true,
          img4: true,
          description: true,
          price: true,
          stock: true,
          tag: true,
          type: true,
          subcategory: true,
          createdAt: true,
          createdBy: true,
        },
      });

      res.status(201).json(created);
    } catch (e: any) {
      console.error('POST /tienda/productos error:', e?.message || e);
      res.status(500).json({ message: 'No se pudo crear el producto' });
    }
  }
);

/**
 * PUT /tienda/productos/:id — Solo ADMIN.
 * Actualiza un producto en BD (usado por el botón de editar en el admin).
 * Body (mismos campos que POST, todos reemplazan):
 *  {
 *    name: string,
 *    src: string,
 *    img2?: string,
 *    img3?: string,
 *    img4?: string,
 *    description?: string,
 *    price: number,
 *    stock?: number,
 *    tag?: string,
 *    type?: string,
 *    subcategory?: string
 *  }
 */
router.put(
  '/productos/:id',
  ensureAuth,
  ensureAdminRole,
  ensureProductoModel,
  async (req: any, res) => {
    try {
      const { id } = req.params as { id: string };
      if (!id) {
        return res.status(400).json({ message: 'Falta id' });
      }

      const {
        name,
        src,
        img2,
        img3,
        img4,
        description,
        price,
        stock,
        tag,
        type,
        subcategory,
      } = req.body || {};

      const cleanName = String(name || '').trim();
      const cleanSrc = String(src || '').trim();
      const cleanImg2 = String(img2 ?? '').trim();
      const cleanImg3 = String(img3 ?? '').trim();
      const cleanImg4 = String(img4 ?? '').trim();
      const cleanDescription = String(description ?? '').trim();

      const numPrice = Math.round(Number(price));
      const numStock =
        stock === undefined || stock === null
          ? 0
          : Math.round(Number(stock));

      const cleanTag = String(tag ?? '').trim();
      const cleanType = String(type ?? '').trim();
      const cleanSub = String(subcategory ?? '').trim();
      const finalTag = cleanTag || 'General';

      if (!cleanName) {
        return res.status(400).json({ message: 'name es obligatorio' });
      }
      if (!cleanSrc) {
        return res.status(400).json({ message: 'src es obligatorio' });
      }
      if (!Number.isFinite(numPrice) || numPrice < 0) {
        return res
          .status(400)
          .json({ message: 'price debe ser un número >= 0' });
      }
      if (!Number.isFinite(numStock) || numStock < 0) {
        return res
          .status(400)
          .json({ message: 'stock debe ser un número >= 0' });
      }

      // Validación de imágenes
      const mainCheck = validateOptionalImageField(cleanSrc, 'src');
      if (!mainCheck.ok) {
        return res.status(400).json({ message: mainCheck.message });
      }

      const img2Check = validateOptionalImageField(cleanImg2, 'img2');
      if (!img2Check.ok) {
        return res.status(400).json({ message: img2Check.message });
      }

      const img3Check = validateOptionalImageField(cleanImg3, 'img3');
      if (!img3Check.ok) {
        return res.status(400).json({ message: img3Check.message });
      }

      const img4Check = validateOptionalImageField(cleanImg4, 'img4');
      if (!img4Check.ok) {
        return res.status(400).json({ message: img4Check.message });
      }

      const updated = await (prisma as any).producto.update({
        where: { id },
        data: {
          name: cleanName,
          src: cleanSrc,
          img2: cleanImg2 || null,
          img3: cleanImg3 || null,
          img4: cleanImg4 || null,
          description: cleanDescription || null,
          price: numPrice,
          stock: numStock,
          tag: finalTag,
          type: cleanType || null,
          subcategory: cleanSub || null,
        },
        select: {
          id: true,
          name: true,
          src: true,
          img2: true,
          img3: true,
          img4: true,
          description: true,
          price: true,
          stock: true,
          tag: true,
          type: true,
          subcategory: true,
          createdAt: true,
          createdBy: true,
        },
      });

      res.json(updated);
    } catch (e: any) {
      console.error('PUT /tienda/productos/:id error:', e?.message || e);
      res.status(500).json({ message: 'No se pudo actualizar el producto' });
    }
  }
);

/**
 * DELETE /tienda/productos/:id — Solo ADMIN.
 * Elimina un producto por id.
 */
router.delete(
  '/productos/:id',
  ensureAuth,
  ensureAdminRole,
  ensureProductoModel,
  async (req: any, res) => {
    try {
      const { id } = req.params as { id: string };
      if (!id) return res.status(400).json({ message: 'Falta id' });

      await (prisma as any).producto.delete({ where: { id } });
      res.json({ ok: true });
    } catch (e: any) {
      console.error('DELETE /tienda/productos/:id error:', e?.message || e);
      res.status(500).json({ message: 'No se pudo eliminar el producto' });
    }
  }
);

export default router;

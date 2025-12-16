import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { ensureAuth, getUserPerms, assertEmpresaAccess } from '../middlewares/authz';

const prisma = new PrismaClient();
export const extintoresRouter = Router();

/**
 * PUBLIC: GET /extintores/public/find?id=EXT-0001 | ?qr=QR-XXXX
 */
extintoresRouter.get('/public/find', async (req, res) => {
  try {
    const { id, qr } = req.query as { id?: string; qr?: string };
    if (!id && !qr) return res.status(400).json({ message: 'Enviar id o qr' });

    const where: any = {};
    if (id) where.id = id;
    if (qr) where.qr = qr;

    const ext = await prisma.extintor.findFirst({
      where,
      select: {
        id: true,
        nombre: true,
        qr: true,
        tipo: true,
        agente: true,
        capacidad: true,
        clase: true,
        ubicacion: true,
        estado: true,
        proxInspeccion: true,
        empresa: { select: { id: true, nombre: true } },
      },
    });
    if (!ext) return res.status(404).json({ message: 'No encontrado' });

    const last = await prisma.inspeccion.findFirst({
      where: { extintorId: ext.id },
      orderBy: { fecha: 'desc' },
      select: { fecha: true, estado: true, tipo: true, lugar: true },
    });

    return res.json({ extintor: ext, ultimaInspeccion: last || null });
  } catch (e: any) {
    console.error('PUBLIC find error', e);
    res.status(500).json({ message: 'Error de servidor' });
  }
});

/**
 * PRIVATE: GET /extintores?empresaId=...
 */
extintoresRouter.get('/', ensureAuth, async (req, res) => {
  try {
    const { empresaId } = req.query as { empresaId?: string };
    const email = (req as any).user.email as string;

    if (empresaId) {
      const chk = await assertEmpresaAccess(req, empresaId);
      if (!chk.ok) return res.status(403).json({ message: 'Sin acceso a empresa' });
    } else {
      const perms = await getUserPerms(email);
      if (!perms.admin) return res.status(403).json({ message: 'Solo admin puede listar sin filtro' });
    }

    const data = await prisma.extintor.findMany({
      where: empresaId ? { empresaId } : undefined,
      orderBy: { id: 'asc' },
      select: {
        id: true,
        nombre: true,
        qr: true,
        tipo: true,
        agente: true,
        capacidad: true,
        clase: true,
        ubicacion: true,
        estado: true,
        proxInspeccion: true,
        empresaId: true,
      },
    });

    res.json(data);
  } catch (e: any) {
    console.error('GET /extintores error', e);
    res.status(500).json({ message: 'Error obteniendo extintores' });
  }
});

/**
 * PRIVATE: GET /extintores/:id/inspecciones
 */
extintoresRouter.get('/:id/inspecciones', ensureAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const ext = await prisma.extintor.findUnique({ where: { id } });
    if (!ext) return res.json([]);

    const chk = await assertEmpresaAccess(req, ext.empresaId);
    if (!chk.ok) return res.status(403).json({ message: 'Sin acceso a empresa' });

    const data = await prisma.inspeccion.findMany({
      where: { extintorId: id },
      orderBy: { fecha: 'desc' },
      select: { id: true, fecha: true, tipo: true, estado: true, lugar: true },
    });
    res.json(data);
  } catch (e: any) {
    console.error('GET /extintores/:id/inspecciones error', e);
    res.status(500).json({ message: 'Error obteniendo inspecciones' });
  }
});

/**
 * PRIVATE: POST /extintores
 */
extintoresRouter.post('/', ensureAuth, async (req, res) => {
  try {
    const email = (req as any).user.email as string;
    const {
      empresaId,
      id,
      nombre,
      qr,
      tipo,
      agente,
      capacidad,
      clase,
      ubicacion,
      estado,
      proxInspeccion,
    } = req.body as {
      empresaId: string;
      id: string;
      nombre?: string | null;
      qr?: string;
      tipo?: string;
      agente?: string;
      capacidad?: string;
      clase?: string;
      ubicacion?: string;
      estado?: string;
      proxInspeccion?: string | null;
    };

    if (!empresaId) return res.status(400).json({ message: 'empresaId requerido' });

    const perms = await getUserPerms(email);
    const techFull = perms.taller && perms.campo && perms.control;
    const inEmpresa = perms.empresas.filter(Boolean).includes(empresaId);

    const allowed = perms.admin || ((perms.control || techFull) && inEmpresa);
    if (!allowed) return res.status(403).json({ message: 'Sin permiso CONTROL en empresa' });

    const data = {
      id,
      nombre: nombre || null, // cuadra con tu JSX (form.nombre)
      qr,
      empresaId,
      tipo,
      agente,
      capacidad,
      clase,
      ubicacion,
      estado,
      proxInspeccion: proxInspeccion ? new Date(proxInspeccion) : null,
    };

    const x = await prisma.extintor.create({ data });
    res.status(201).json(x);
  } catch (e: any) {
    console.error('POST /extintores error', e);
    res.status(500).json({ message: 'Error creando extintor' });
  }
});

/**
 * PRIVATE: PATCH /extintores/:id
 */
extintoresRouter.patch('/:id', ensureAuth, async (req, res) => {
  try {
    const email = (req as any).user.email as string;
    const current = await prisma.extintor.findUnique({ where: { id: req.params.id } });
    if (!current) return res.status(404).json({ message: 'No existe' });

    const perms = await getUserPerms(email);
    const inEmpresa = perms.admin || perms.empresas.filter(Boolean).includes(current.empresaId);
    if (!inEmpresa) return res.status(403).json({ message: 'Sin acceso a empresa' });

    const techFull = perms.taller && perms.campo && perms.control;

    const {
      nombre,
      tipo,
      agente,
      capacidad,
      clase,
      ubicacion,
      estado,
      proxInspeccion,
    } = req.body as {
      nombre?: string;
      tipo?: string;
      agente?: string;
      capacidad?: string;
      clase?: string;
      ubicacion?: string;
      estado?: string;
      proxInspeccion?: string | null;
    };

    if (perms.admin || perms.control || techFull) {
      const data: any = {
        tipo,
        agente,
        capacidad,
        clase,
        ubicacion,
        estado,
      };

      if (typeof nombre === 'string') {
        data.nombre = nombre;
      }

      if (Object.prototype.hasOwnProperty.call(req.body, 'proxInspeccion')) {
        data.proxInspeccion = proxInspeccion ? new Date(proxInspeccion) : null;
      }

      const x = await prisma.extintor.update({
        where: { id: req.params.id },
        data,
      });
      return res.json(x);
    }

    if (perms.empresa) {
      const data: any = {};
      if (typeof req.body?.ubicacion === 'string') data.ubicacion = req.body.ubicacion;
      else return res.status(400).json({ message: 'Solo puede editar "ubicacion"' });

      const x = await prisma.extintor.update({ where: { id: req.params.id }, data });
      return res.json(x);
    }

    return res.status(403).json({ message: 'Sin permiso' });
  } catch (e: any) {
    console.error('PATCH /extintores/:id error', e);
    res.status(500).json({ message: 'Error actualizando extintor' });
  }
});

/* =================================================================================
   Procesos e Inspecciones
================================================================================= */

/**
 * PRIVATE: GET /extintores/procesos?tipo=CAMPO|TALLER
 */
extintoresRouter.get('/procesos', ensureAuth, async (req, res) => {
  try {
    const { tipo } = req.query as { tipo?: string };
    const where: any = {};
    if (tipo) where.tipo = String(tipo).toUpperCase() as any; // ProcesoTipo
    const procesos = await prisma.proceso.findMany({
      where,
      orderBy: [{ orden: 'asc' }, { id: 'asc' }],
      select: { id: true, key: true, label: true, tipo: true },
    });
    res.json(procesos);
  } catch (e) {
    console.error('GET /extintores/procesos error', e);
    res.status(500).json({ message: 'Error obteniendo procesos' });
  }
});

/**
 * PRIVATE: POST /extintores/inspecciones
 */
extintoresRouter.post('/inspecciones', ensureAuth, async (req, res) => {
  try {
    const email = (req as any).user.email as string;
    const { extintorId, tipo, fecha, lugar, estado, respuestas } = req.body as {
      extintorId: string;
      tipo: 'CAMPO' | 'TALLER' | string;
      fecha: string;
      lugar?: string;
      estado?: string;
      respuestas?: Array<{
        procesoId?: string | number;
        proceso_id?: string | number;
        id?: string | number;
        key?: string;
        resultado?: 'si' | 'no' | 'na' | string | null;
        observacion?: string;
        fotoUrl?: string | null;
      }>;
    };

    if (!extintorId || !tipo || !fecha) {
      return res.status(400).json({ message: 'extintorId, tipo y fecha son requeridos' });
    }

    const ext = await prisma.extintor.findUnique({ where: { id: extintorId } });
    if (!ext) return res.status(404).json({ message: 'Extintor no existe' });

    const perms = await getUserPerms(email);
    const techFull = perms.taller && perms.campo && perms.control;
    const inEmpresa = perms.admin || perms.empresas.filter(Boolean).includes(ext.empresaId);
    if (!inEmpresa) return res.status(403).json({ message: 'Sin acceso a empresa' });

    const tipoU = String(tipo).toUpperCase();
    const allowed =
      perms.admin ||
      techFull ||
      (tipoU === 'CAMPO' && !!perms.campo) ||
      (tipoU === 'TALLER' && !!perms.taller);
    if (!allowed) return res.status(403).json({ message: 'Sin permiso para crear inspección' });

    const lugarSafe = (lugar ?? '').trim() || (tipoU === 'TALLER' ? 'Taller' : 'Campo');
    const estadoSafe = (estado ?? '').trim() || (tipoU === 'TALLER' ? 'Moderado' : 'Estable');

    const created = await prisma.$transaction(async (tx) => {
      const ins = await tx.inspeccion.create({
        data: {
          extintorId,
          tipo: tipoU as any,
          fecha: new Date(fecha),
          lugar: lugarSafe,
          estado: estadoSafe,
          ...(await tx.usuario.findUnique({ where: { email } }) ? { autorEmail: email } : {}),
        },
      });

      const inRows = Array.isArray(respuestas) ? respuestas : [];

      const existentes = await tx.proceso.findMany({
        where: { tipo: tipoU as any },
        select: { id: true, key: true },
      });
      const idSet = new Set(existentes.map((p) => p.id));
      const keyToId = new Map(existentes.map((p) => [p.key, p.id]));

      const neededKeys = Array.from(
        new Set(
          inRows
            .filter(
              (r) =>
                !r?.procesoId &&
                !r?.proceso_id &&
                !r?.id &&
                r?.key &&
                !keyToId.has(String(r.key))
            )
            .map((r) => String(r.key))
        )
      );

      for (const k of neededKeys) {
        const up = await tx.proceso.upsert({
          where: { tipo_key: { tipo: tipoU as any, key: k } },
          update: { activo: true },
          create: {
            tipo: tipoU as any,
            key: k,
            label: k.replace(/[:_]/g, ' ').replace(/\s+/g, ' ').trim(),
            orden: 999,
            activo: true,
          },
          select: { id: true, key: true },
        });
        keyToId.set(up.key, up.id);
      }

      const norm = inRows
        .map((r) => {
          if (!r) return null;

          let pidRaw: any = r.procesoId ?? r.proceso_id ?? r.id ?? null;
          let pid =
            typeof pidRaw === 'number'
              ? String(pidRaw)
              : typeof pidRaw === 'string'
              ? pidRaw.trim()
              : '';

          if (!pid || !idSet.has(pid)) {
            if (r.key && keyToId.has(String(r.key))) pid = keyToId.get(String(r.key))!;
            else return null;
          }

          const v = typeof r.resultado === 'string' ? r.resultado.toLowerCase() : null;
          const resu = v === 'si' || v === 'no' || v === 'na' ? (v as 'si' | 'no' | 'na') : null;

          return {
            inspeccionId: ins.id,
            procesoId: pid,
            resultado: resu,
            observacion: r.observacion ?? null,
            fotoUrl: r.fotoUrl ?? null,
          };
        })
        .filter(Boolean) as Array<{
        inspeccionId: string;
        procesoId: string;
        resultado: 'si' | 'no' | 'na' | null;
        observacion: string | null;
        fotoUrl: string | null;
      }>;

      if (norm.length > 0) {
        await tx.respuesta.createMany({ data: norm, skipDuplicates: true });
      }

      return ins;
    });

    res.status(201).json({ id: created.id });
  } catch (e) {
    console.error('POST /extintores/inspecciones error', e);
    res.status(500).json({ message: 'Error creando inspección' });
  }
});

/**
 * PRIVATE: GET /extintores/inspecciones/:id
 */
extintoresRouter.get('/inspecciones/:id', ensureAuth, async (req, res) => {
  try {
    const { id } = req.params;

    const det = await prisma.inspeccion.findUnique({
      where: { id },
      include: {
        extintor: { select: { empresaId: true } },
        respuestas: {
          select: {
            procesoId: true,
            resultado: true,
            observacion: true,
            fotoUrl: true,
            proceso: { select: { id: true, key: true, label: true, tipo: true } },
          },
          orderBy: [{ procesoId: 'asc' }, { id: 'asc' }],
        },
      },
    });

    if (!det) return res.status(404).json({ message: 'No existe' });

    const chk = await assertEmpresaAccess(req, det.extintor.empresaId);
    if (!chk.ok) return res.status(403).json({ message: 'Sin acceso a empresa' });

    res.json({
      id: det.id,
      fecha: det.fecha,
      tipo: det.tipo,
      lugar: det.lugar,
      estado: det.estado,
      respuestas: det.respuestas,
    });
  } catch (e) {
    console.error('GET /extintores/inspecciones/:id error', e);
    res.status(500).json({ message: 'Error obteniendo detalle de inspección' });
  }
});

/**
 * PRIVATE (one-shot): POST /extintores/procesos/seed
 */
extintoresRouter.post('/procesos/seed', ensureAuth, async (req, res) => {
  try {
    const CAMPO = [
      { key: 'cuerpo',    label: 'Cilindro sin golpes/óxido', orden: 10,  tipo: 'CAMPO' },
      { key: 'manguera',  label: 'Manguera sin obstrucciones/fisuras', orden: 20, tipo: 'CAMPO' },
      { key: 'boquilla',  label: 'Boquilla limpia', orden: 30, tipo: 'CAMPO' },
      { key: 'lanza',     label: 'Lanza/boquilla de espuma', orden: 35, tipo: 'CAMPO' },
      { key: 'aspiracion',label: 'Tubo de aspiración correcto', orden: 36, tipo: 'CAMPO' },
      { key: 'manometro', label: 'Manómetro en verde', orden: 40, tipo: 'CAMPO' },
      { key: 'sellos',    label: 'Sello de seguridad intacto', orden: 50, tipo: 'CAMPO' },
      { key: 'pasador',   label: 'Pasador presente', orden: 60, tipo: 'CAMPO' },
      { key: 'etiqueta',  label: 'Etiqueta legible y vigente', orden: 70, tipo: 'CAMPO' },
      { key: 'peso',      label: 'Peso dentro de tolerancia', orden: 80, tipo: 'CAMPO' },
      { key: 'nivel',     label: 'Nivel de agente adecuado', orden: 81, tipo: 'CAMPO' },
      { key: 'corneta',   label: 'Corneta/difusor cónico firme', orden: 82, tipo: 'CAMPO' },
      { key: 'fugas',     label: 'Sin fugas de agente', orden: 83, tipo: 'CAMPO' },
      { key: 'soporte',   label: 'Soporte/abrazadera firme', orden: 90, tipo: 'CAMPO' },
    ];

    const TALLER = [
      { key: 'cuerpo',    label: 'Cilindro sin golpes/óxido', orden: 10,  tipo: 'TALLER' },
      { key: 'manguera',  label: 'Manguera sin obstrucciones/fisuras', orden: 20, tipo: 'TALLER' },
      { key: 'boquilla',  label: 'Boquilla/lanza funcional', orden: 30, tipo: 'TALLER' },
      { key: 'lanza',     label: 'Lanza/boquilla de espuma', orden: 31, tipo: 'TALLER' },
      { key: 'aspiracion',label: 'Tubo de aspiración correcto', orden: 32, tipo: 'TALLER' },
      { key: 'manometro', label: 'Manómetro calibrado', orden: 40, tipo: 'TALLER' },
      { key: 'sellos',    label: 'Sello colocado', orden: 50, tipo: 'TALLER' },
      { key: 'pasador',   label: 'Pasador colocado', orden: 60, tipo: 'TALLER' },
      { key: 'etiqueta',  label: 'Etiqueta nueva y legible', orden: 70, tipo: 'TALLER' },
      { key: 'fugas',     label: 'Sin fugas de agente', orden: 80, tipo: 'TALLER' },
      { key: 'peso',      label: 'Peso dentro de tolerancia', orden: 81, tipo: 'TALLER' },
      { key: 'nivel',     label: 'Nivel de agente adecuado', orden: 82, tipo: 'TALLER' },
      { key: 'corneta',   label: 'Corneta/difusor cónico firme', orden: 83, tipo: 'TALLER' },
      { key: 'soporte',   label: 'Soporte/abrazadera firme', orden: 90, tipo: 'TALLER' },
    ];

    const items = [...CAMPO, ...TALLER];

    await prisma.$transaction(async (tx) => {
      for (const it of items) {
        await tx.proceso.upsert({
          where: { tipo_key: { tipo: it.tipo as any, key: it.key } },
          update: { label: it.label, orden: it.orden, activo: true },
          create: it as any,
        });
      }
    });

    res.json({ ok: true, createdOrUpdated: items.length });
  } catch (e) {
    console.error('POST /extintores/procesos/seed error', e);
    res.status(500).json({ message: 'Error sembrando procesos' });
  }
});

/**
 * PRIVATE: DELETE /extintores/inspecciones/:id
 */
extintoresRouter.delete('/inspecciones/:id', ensureAuth, async (req, res) => {
  try {
    const { id } = req.params;

    const det = await prisma.inspeccion.findUnique({
      where: { id },
      select: { id: true, extintor: { select: { empresaId: true } } },
    });
    if (!det) return res.status(404).json({ message: 'No existe' });

    const chk = await assertEmpresaAccess(req, det.extintor.empresaId);
    if (!chk.ok) return res.status(403).json({ message: 'Sin acceso a empresa' });

    await prisma.$transaction(async (tx) => {
      await tx.respuesta.deleteMany({ where: { inspeccionId: id } });
      await tx.inspeccion.delete({ where: { id } });
    });

    res.json({ ok: true });
  } catch (e) {
    console.error('DELETE /extintores/inspecciones/:id error', e);
    res.status(500).json({ message: 'Error eliminando inspección' });
  }
});

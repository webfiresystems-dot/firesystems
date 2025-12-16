// routes/blogs.ts
import { Router } from "express";
import { PrismaClient } from "@prisma/client";
import { ensureAuth } from "../middlewares/authz"; // ✅ token validation

const prisma = new PrismaClient();
export const blogsRouter = Router();

// ✅ Verifica si el usuario tiene rol admin
async function requireAdmin(email: string) {
  const hasAdmin = await prisma.usuarioRol.findFirst({
    where: {
      usuarioEmail: email,
      rol: { admin: true },
    },
    select: { id: true },
  });
  return !!hasAdmin;
}

function sanitizeSlug(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

/* =========================
   FEED RESUMIDO (real, DB)
   GET /blogs?page=&pageSize=
   ========================= */
blogsRouter.get("/", async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page ?? 1));
    const pageSize = Math.min(
      50,
      Math.max(1, Number(req.query.pageSize ?? 10))
    );

    const [items, total] = await Promise.all([
      prisma.blog.findMany({
        select: {
          id: true,
          slug: true,
          titulo: true,
          resumen: true,
          coverBase64: true,
          createdAt: true,
          readTime: true,
          categoria: true,
          autor: { select: { nombre: true, email: true } },
          tags: { select: { name: true } },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.blog.count(),
    ]);

    res.json({ items, total, page, pageSize });
  } catch (err: any) {
    console.error("GET /blogs error:", err);
    res
      .status(500)
      .json({ message: "Error listando blogs", error: err?.message });
  }
});

/* =========================
   SUMMARY (recientes, categorías, tags)
   GET /blogs/summary
   ========================= */
blogsRouter.get("/summary", async (_req, res) => {
  try {
    const recent = await prisma.blog.findMany({
      select: {
        slug: true,
        titulo: true,
        createdAt: true,
        coverBase64: true,
      },
      orderBy: { createdAt: "desc" },
      take: 5,
    });

    const categoriesRaw = await prisma.blog.groupBy({
      by: ["categoria"],
      _count: { categoria: true },
    });

    const categories = categoriesRaw
      .filter((c) => c.categoria !== null)
      .map((c) => ({
        name: c.categoria as string,
        count: c._count.categoria,
      }));

    const tags = await prisma.tag.findMany({
      select: { name: true, _count: { select: { blogs: true } } },
      orderBy: { name: "asc" },
      take: 30,
    });

    res.json({ recent, categories, tags });
  } catch (err: any) {
    console.error("GET /blogs/summary error:", err);
    res.status(500).json({
      message: "Error obteniendo summary",
      error: err?.message,
    });
  }
});

// ✅ POST /blogs -> Solo Admin puede crear blogs
blogsRouter.post("/", ensureAuth, async (req: any, res) => {
  try {
    const email: string = req.user?.email;
    if (!email) {
      return res.status(401).json({ message: "No autenticado" });
    }

    // 🔒 Verifica rol admin
    const isAdmin = await requireAdmin(email);
    if (!isAdmin) {
      return res.status(403).json({ message: "Solo Admin puede crear blogs" });
    }

    const {
      titulo,
      slug,
      categoria,
      readTime,
      resumen,
      coverBase64,
      contentHtml,
      tags = [],
    } = req.body || {};

    if (!titulo) {
      return res.status(400).json({ message: "Falta titulo" });
    }

    if (!contentHtml || !String(contentHtml).trim()) {
      return res
        .status(400)
        .json({ message: "Falta contenido del artículo (contentHtml)" });
    }

    const finalSlug = slug ? sanitizeSlug(slug) : sanitizeSlug(String(titulo));

    const data = {
      titulo: String(titulo),
      slug: finalSlug,
      categoria: categoria ? String(categoria) : null,
      readTime: Number(readTime || 5),
      resumen: resumen ? String(resumen) : null,
      coverBase64: coverBase64 || null,
      contentHtml: String(contentHtml),
      autorEmail: email,
      tags: {
        connectOrCreate: (Array.isArray(tags) ? tags : [])
          .map((name: any) => String(name).trim())
          .filter(Boolean)
          .map((name: string) => ({
            where: { name },
            create: { name },
          })),
      },
    } as const;

    const created = await prisma.blog.create({
      data,
      include: {
        autor: { select: { nombre: true, email: true } },
        tags: true,
      },
    });

    return res.status(201).json(created);
  } catch (err: any) {
    if (err?.code === "P2002") {
      return res.status(409).json({
        message: "Slug duplicado. Elige otro título o ajusta el slug.",
      });
    }
    console.error("POST /blogs error:", err);
    return res
      .status(500)
      .json({ message: "Error creando blog", error: err?.message });
  }
});

// ✅ GET /blogs/:slug -> obtener blog por slug
blogsRouter.get("/:slug", async (req, res) => {
  try {
    const blog = await prisma.blog.findUnique({
      where: { slug: req.params.slug },
      include: {
        autor: { select: { email: true, nombre: true } },
        tags: true,
      },
    });

    if (!blog) {
      return res.status(404).json({ message: "No encontrado" });
    }

    res.json(blog);
  } catch (err: any) {
    console.error("GET /blogs/:slug error:", err);
    res
      .status(500)
      .json({ message: "Error obteniendo blog", error: err?.message });
  }
});

/* =========================
   DELETE /blogs/:slug -> Solo Admin, hard delete
   ========================= */
blogsRouter.delete("/:slug", ensureAuth, async (req: any, res) => {
  try {
    const email: string = req.user?.email;
    if (!email) return res.status(401).json({ message: "No autenticado" });

    const isAdmin = await requireAdmin(email);
    if (!isAdmin) {
      return res.status(403).json({ message: "Solo Admin puede eliminar blogs" });
    }

    const slug = String(req.params.slug || "").trim();
    if (!slug) return res.status(400).json({ message: "Slug requerido" });

    const blog = await prisma.blog.findUnique({
      where: { slug },
      select: { id: true, slug: true },
    });

    if (!blog) return res.status(404).json({ message: "No encontrado" });

    // Transacción: limpia relación M:N con tags y elimina el blog
    await prisma.$transaction(async (tx) => {
      await tx.blog.update({
        where: { id: blog.id },
        data: { tags: { set: [] } },
      });

      await tx.blog.delete({ where: { id: blog.id } });
    });

    return res.json({ ok: true, slug });
  } catch (err: any) {
    console.error("DELETE /blogs/:slug error:", err);
    return res.status(500).json({
      message: "Error eliminando blog",
      error: err?.message,
    });
  }
});

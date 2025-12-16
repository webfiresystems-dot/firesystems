-- CreateEnum
CREATE TYPE "TipoInspeccion" AS ENUM ('TALLER', 'CAMPO');

-- CreateEnum
CREATE TYPE "ProcesoTipo" AS ENUM ('TALLER', 'CAMPO');

-- CreateEnum
CREATE TYPE "ResultadoYN" AS ENUM ('si', 'no', 'na');

-- CreateTable
CREATE TABLE "Empresa" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Empresa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Usuario" (
    "email" TEXT NOT NULL,
    "nombre" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Usuario_pkey" PRIMARY KEY ("email")
);

-- CreateTable
CREATE TABLE "Rol" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "admin" BOOLEAN NOT NULL DEFAULT false,
    "empresa" BOOLEAN NOT NULL DEFAULT false,
    "taller" BOOLEAN NOT NULL DEFAULT false,
    "campo" BOOLEAN NOT NULL DEFAULT false,
    "control" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Rol_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UsuarioRol" (
    "id" TEXT NOT NULL,
    "usuarioEmail" TEXT NOT NULL,
    "rolId" TEXT NOT NULL,
    "empresaId" TEXT,

    CONSTRAINT "UsuarioRol_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Extintor" (
    "id" TEXT NOT NULL,
    "qr" TEXT NOT NULL,
    "empresaId" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "agente" TEXT NOT NULL,
    "capacidad" TEXT NOT NULL,
    "clase" TEXT NOT NULL,
    "ubicacion" TEXT NOT NULL,
    "estado" TEXT NOT NULL,
    "proxInspeccion" TIMESTAMP(3),

    CONSTRAINT "Extintor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Inspeccion" (
    "id" TEXT NOT NULL,
    "extintorId" TEXT NOT NULL,
    "tipo" "TipoInspeccion" NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL,
    "lugar" TEXT NOT NULL,
    "estado" TEXT NOT NULL,
    "autorEmail" TEXT,

    CONSTRAINT "Inspeccion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Proceso" (
    "id" TEXT NOT NULL,
    "tipo" "ProcesoTipo" NOT NULL,
    "key" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "orden" INTEGER NOT NULL DEFAULT 0,
    "activo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Proceso_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Respuesta" (
    "id" TEXT NOT NULL,
    "inspeccionId" TEXT NOT NULL,
    "procesoId" TEXT NOT NULL,
    "resultado" "ResultadoYN",
    "observacion" TEXT,
    "fotoUrl" TEXT,

    CONSTRAINT "Respuesta_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CodigoTrabajador" (
    "codigo" TEXT NOT NULL,
    "estado" TEXT NOT NULL DEFAULT 'Disponible',
    "empresaId" TEXT,
    "rolId" TEXT,
    "asignadoEmail" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CodigoTrabajador_pkey" PRIMARY KEY ("codigo")
);

-- CreateIndex
CREATE UNIQUE INDEX "Empresa_codigo_key" ON "Empresa"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "Rol_nombre_key" ON "Rol"("nombre");

-- CreateIndex
CREATE UNIQUE INDEX "UsuarioRol_usuarioEmail_rolId_empresaId_key" ON "UsuarioRol"("usuarioEmail", "rolId", "empresaId");

-- CreateIndex
CREATE UNIQUE INDEX "Extintor_qr_key" ON "Extintor"("qr");

-- CreateIndex
CREATE UNIQUE INDEX "Respuesta_inspeccionId_procesoId_key" ON "Respuesta"("inspeccionId", "procesoId");

-- AddForeignKey
ALTER TABLE "UsuarioRol" ADD CONSTRAINT "UsuarioRol_usuarioEmail_fkey" FOREIGN KEY ("usuarioEmail") REFERENCES "Usuario"("email") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UsuarioRol" ADD CONSTRAINT "UsuarioRol_rolId_fkey" FOREIGN KEY ("rolId") REFERENCES "Rol"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UsuarioRol" ADD CONSTRAINT "UsuarioRol_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Extintor" ADD CONSTRAINT "Extintor_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Inspeccion" ADD CONSTRAINT "Inspeccion_extintorId_fkey" FOREIGN KEY ("extintorId") REFERENCES "Extintor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Inspeccion" ADD CONSTRAINT "Inspeccion_autorEmail_fkey" FOREIGN KEY ("autorEmail") REFERENCES "Usuario"("email") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Respuesta" ADD CONSTRAINT "Respuesta_inspeccionId_fkey" FOREIGN KEY ("inspeccionId") REFERENCES "Inspeccion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Respuesta" ADD CONSTRAINT "Respuesta_procesoId_fkey" FOREIGN KEY ("procesoId") REFERENCES "Proceso"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CodigoTrabajador" ADD CONSTRAINT "CodigoTrabajador_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CodigoTrabajador" ADD CONSTRAINT "CodigoTrabajador_rolId_fkey" FOREIGN KEY ("rolId") REFERENCES "Rol"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CodigoTrabajador" ADD CONSTRAINT "CodigoTrabajador_asignadoEmail_fkey" FOREIGN KEY ("asignadoEmail") REFERENCES "Usuario"("email") ON DELETE SET NULL ON UPDATE CASCADE;

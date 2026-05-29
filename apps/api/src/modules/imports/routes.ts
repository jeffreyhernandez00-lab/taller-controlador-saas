import { FastifyInstance } from "fastify";
import ExcelJS from "exceljs";
import { z } from "zod";
import { authGuard, requireActiveBusiness, requireRoles } from "../../middlewares/auth.js";

const productImportSchema = z.object({
  rows: z.array(
    z.object({
      codigo: z.string().min(1),
      nombre: z.string().min(1),
      categoria: z.string().optional(),
      marca: z.string().optional(),
      descripcion: z.string().optional(),
      precio_compra: z.coerce.number().nonnegative(),
      precio_venta: z.coerce.number().nonnegative(),
      stock_actual: z.coerce.number().int().nonnegative(),
      stock_minimo: z.coerce.number().int().nonnegative(),
      stock_maximo: z.coerce.number().int().nonnegative().optional(),
      proveedor: z.string().optional()
    })
  )
});

const customerImportSchema = z.object({
  rows: z.array(
    z.object({
      nombre: z.string().min(2),
      telefono: z.string().min(5),
      correo: z.string().email().optional().or(z.literal("")),
      direccion: z.string().optional(),
      nit: z.string().optional(),
      fecha_registro: z.string().optional(),
      observaciones: z.string().optional()
    })
  )
});

export async function importRoutes(app: FastifyInstance) {
  app.post(
    "/imports/products/preview",
    { preHandler: [authGuard, requireActiveBusiness(), requireRoles(["BUSINESS_ADMIN"])] },
    async (request) => {
      const body = productImportSchema.parse(request.body);
      const errors: Array<{ row: number; message: string }> = [];

      body.rows.forEach((row, index) => {
        if (!row.codigo || !row.nombre) {
          errors.push({ row: index + 1, message: "Código y nombre son obligatorios" });
        }
      });

      return {
        totalRows: body.rows.length,
        validRows: body.rows.length - errors.length,
        errors,
        sample: body.rows.slice(0, 20)
      };
    }
  );

  app.post(
    "/imports/products/commit",
    { preHandler: [authGuard, requireActiveBusiness(), requireRoles(["BUSINESS_ADMIN"])] },
    async (request) => {
      const tenant = request.tenant!;
      const body = productImportSchema.parse(request.body);

      let created = 0;
      let updated = 0;

      for (const row of body.rows) {
        const existing = await app.prisma.product.findFirst({
          where: {
            businessId: tenant.businessId,
            internalCode: row.codigo
          }
        });

        if (existing) {
          await app.prisma.product.update({
            where: { id: existing.id },
            data: {
              name: row.nombre,
              brand: row.marca,
              description: row.descripcion,
              purchasePrice: row.precio_compra,
              salePrice: row.precio_venta,
              stockCurrent: row.stock_actual,
              stockMin: row.stock_minimo,
              stockMax: row.stock_maximo
            }
          });
          updated++;
        } else {
          await app.prisma.product.create({
            data: {
              businessId: tenant.businessId!,
              internalCode: row.codigo,
              name: row.nombre,
              brand: row.marca,
              description: row.descripcion,
              purchasePrice: row.precio_compra,
              salePrice: row.precio_venta,
              stockCurrent: row.stock_actual,
              stockMin: row.stock_minimo,
              stockMax: row.stock_maximo
            }
          });
          created++;
        }
      }

      return { created, updated, total: body.rows.length };
    }
  );

  app.post(
    "/imports/customers/commit",
    { preHandler: [authGuard, requireActiveBusiness(), requireRoles(["BUSINESS_ADMIN"])] },
    async (request) => {
      const tenant = request.tenant!;
      const body = customerImportSchema.parse(request.body);

      let created = 0;
      let updated = 0;

      for (const row of body.rows) {
        const orFilters: Array<{ nit?: string; phone?: string }> = [{ phone: row.telefono }];
        if (row.nit) {
          orFilters.push({ nit: row.nit });
        }

        const existing = await app.prisma.customer.findFirst({
          where: {
            businessId: tenant.businessId,
            OR: orFilters
          }
        });

        if (existing) {
          await app.prisma.customer.update({
            where: { id: existing.id },
            data: {
              fullName: row.nombre,
              phone: row.telefono,
              email: row.correo || null,
              address: row.direccion,
              nit: row.nit,
              notes: row.observaciones
            }
          });
          updated++;
        } else {
          await app.prisma.customer.create({
            data: {
              businessId: tenant.businessId!,
              fullName: row.nombre,
              phone: row.telefono,
              email: row.correo || null,
              address: row.direccion,
              nit: row.nit,
              notes: row.observaciones
            }
          });
          created++;
        }
      }

      return { created, updated, total: body.rows.length };
    }
  );

  app.get(
    "/exports/customers.xlsx",
    { preHandler: [authGuard, requireActiveBusiness()] },
    async (request, reply) => {
      const tenant = request.tenant!;
      const customers = await app.prisma.customer.findMany({
        where: { businessId: tenant.businessId },
        orderBy: { createdAt: "desc" }
      });

      const wb = new ExcelJS.Workbook();
      const ws = wb.addWorksheet("Clientes");
      ws.columns = [
        { header: "nombre", key: "fullName", width: 30 },
        { header: "telefono", key: "phone", width: 18 },
        { header: "correo", key: "email", width: 30 },
        { header: "direccion", key: "address", width: 30 },
        { header: "nit", key: "nit", width: 16 },
        { header: "observaciones", key: "notes", width: 35 }
      ];

      customers.forEach((c: any) => ws.addRow(c));

      const buffer = await wb.xlsx.writeBuffer();
      reply.header("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      reply.header("Content-Disposition", "attachment; filename=clientes.xlsx");
      return reply.send(buffer);
    }
  );
}


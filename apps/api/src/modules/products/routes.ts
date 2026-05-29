import { FastifyInstance } from "fastify";
import { z } from "zod";
import { authGuard, requireActiveBusiness, requireRoles } from "../../middlewares/auth.js";
import { notFound } from "../../utils/http.js";

const productSchema = z.object({
  categoryId: z.string().optional(),
  supplierId: z.string().optional(),
  internalCode: z.string().min(1),
  barcode: z.string().optional(),
  name: z.string().min(2),
  brand: z.string().optional(),
  description: z.string().optional(),
  purchasePrice: z.coerce.number().nonnegative(),
  salePrice: z.coerce.number().nonnegative(),
  stockCurrent: z.coerce.number().int().nonnegative(),
  stockMin: z.coerce.number().int().nonnegative(),
  stockMax: z.coerce.number().int().nonnegative().optional(),
  unitMeasure: z.string().default("unidad"),
  isActive: z.boolean().optional()
});

export async function productRoutes(app: FastifyInstance) {
  app.get(
    "/products",
    { preHandler: [authGuard, requireActiveBusiness()] },
    async (request) => {
      const tenant = request.tenant!;
      const query = request.query as { search?: string };
      const search = query.search?.trim();

      return app.prisma.product.findMany({
        where: {
          businessId: tenant.businessId,
          ...(search
            ? {
                OR: [
                  { name: { contains: search, mode: "insensitive" } },
                  { internalCode: { contains: search, mode: "insensitive" } },
                  { brand: { contains: search, mode: "insensitive" } }
                ]
              }
            : {})
        },
        include: { category: true, supplier: true },
        orderBy: { createdAt: "desc" }
      });
    }
  );

  app.get(
    "/products/low-stock",
    { preHandler: [authGuard, requireActiveBusiness()] },
    async (request) => {
      const tenant = request.tenant!;
      const products = await app.prisma.product.findMany({
        where: { businessId: tenant.businessId }
      });
      return products.filter((p: any) => p.stockCurrent <= p.stockMin);
    }
  );

  app.post(
    "/products",
    { preHandler: [authGuard, requireActiveBusiness(), requireRoles(["BUSINESS_ADMIN"])] },
    async (request) => {
      const tenant = request.tenant!;
      const body = productSchema.parse(request.body);
      return app.prisma.product.create({
        data: {
          businessId: tenant.businessId!,
          categoryId: body.categoryId,
          supplierId: body.supplierId,
          internalCode: body.internalCode,
          barcode: body.barcode,
          name: body.name,
          brand: body.brand,
          description: body.description,
          purchasePrice: body.purchasePrice,
          salePrice: body.salePrice,
          stockCurrent: body.stockCurrent,
          stockMin: body.stockMin,
          stockMax: body.stockMax,
          unitMeasure: body.unitMeasure,
          isActive: body.isActive ?? true
        }
      });
    }
  );

  app.put(
    "/products/:id",
    { preHandler: [authGuard, requireActiveBusiness(), requireRoles(["BUSINESS_ADMIN"])] },
    async (request) => {
      const tenant = request.tenant!;
      const { id } = request.params as { id: string };
      const body = productSchema.parse(request.body);

      const existing = await app.prisma.product.findFirst({
        where: { id, businessId: tenant.businessId }
      });
      if (!existing) {
        throw notFound("Producto no encontrado");
      }

      return app.prisma.product.update({
        where: { id },
        data: {
          categoryId: body.categoryId,
          supplierId: body.supplierId,
          internalCode: body.internalCode,
          barcode: body.barcode,
          name: body.name,
          brand: body.brand,
          description: body.description,
          purchasePrice: body.purchasePrice,
          salePrice: body.salePrice,
          stockCurrent: body.stockCurrent,
          stockMin: body.stockMin,
          stockMax: body.stockMax,
          unitMeasure: body.unitMeasure,
          isActive: body.isActive ?? existing.isActive
        }
      });
    }
  );
}


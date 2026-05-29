import { FastifyInstance } from "fastify";
import { z } from "zod";
import { authGuard, requireActiveBusiness, requireRoles } from "../../middlewares/auth.js";
import { badRequest, notFound } from "../../utils/http.js";

const movementSchema = z.object({
  productId: z.string().min(1),
  type: z.enum(["IN", "OUT", "ADJUSTMENT"]),
  quantity: z.number().int().positive(),
  unitCost: z.number().nonnegative().optional(),
  reason: z.string().optional()
});

export async function inventoryRoutes(app: FastifyInstance) {
  app.get(
    "/inventory/movements",
    { preHandler: [authGuard, requireActiveBusiness()] },
    async (request) => {
      const tenant = request.tenant!;
      return app.prisma.inventoryMovement.findMany({
        where: { businessId: tenant.businessId },
        include: {
          product: {
            select: { id: true, name: true, internalCode: true }
          }
        },
        orderBy: { createdAt: "desc" },
        take: 500
      });
    }
  );

  app.post(
    "/inventory/movements",
    { preHandler: [authGuard, requireActiveBusiness(), requireRoles(["BUSINESS_ADMIN", "EMPLOYEE"])] },
    async (request) => {
      const tenant = request.tenant!;
      const body = movementSchema.parse(request.body);

      const product = await app.prisma.product.findFirst({
        where: { id: body.productId, businessId: tenant.businessId }
      });
      if (!product) {
        throw notFound("Producto no encontrado");
      }

      let nextStock = product.stockCurrent;
      if (body.type === "IN") {
        nextStock += body.quantity;
      } else if (body.type === "OUT") {
        nextStock -= body.quantity;
      } else {
        nextStock = body.quantity;
      }

      if (nextStock < 0) {
        throw badRequest("Stock insuficiente");
      }

      const movement = await app.prisma.$transaction(async (tx: any) => {
        await tx.product.update({
          where: { id: product.id },
          data: { stockCurrent: nextStock }
        });

        return tx.inventoryMovement.create({
          data: {
            businessId: tenant.businessId!,
            productId: product.id,
            type: body.type,
            quantity: body.quantity,
            unitCost: body.unitCost,
            reason: body.reason
          }
        });
      });

      await app.prisma.activityLog.create({
        data: {
          businessId: tenant.businessId,
          userId: tenant.userId,
          action: "inventory_movement",
          entityType: "inventory",
          entityId: movement.id,
          metadataJson: {
            type: body.type,
            quantity: body.quantity,
            productId: product.id
          }
        }
      });

      return movement;
    }
  );
}


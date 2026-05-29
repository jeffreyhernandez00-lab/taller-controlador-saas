import { FastifyInstance } from "fastify";
import { z } from "zod";
import { authGuard, requireActiveBusiness, requireRoles } from "../../middlewares/auth.js";
import { badRequest, notFound } from "../../utils/http.js";

const serviceItemSchema = z.object({
  productId: z.string().optional(),
  description: z.string().min(1),
  quantity: z.number().int().positive(),
  unitPrice: z.number().nonnegative()
});

const createServiceSchema = z.object({
  customerId: z.string().min(1),
  vehicleId: z.string().min(1),
  serviceDate: z.string().datetime().optional(),
  serviceType: z.string().min(2),
  description: z.string().optional(),
  laborCost: z.number().nonnegative().default(0),
  arrivalMileage: z.number().int().nonnegative(),
  nextRecommendedMileage: z.number().int().nonnegative().optional(),
  nextRecommendedDate: z.string().datetime().optional(),
  notes: z.string().optional(),
  items: z.array(serviceItemSchema).default([])
});

export async function serviceRoutes(app: FastifyInstance) {
  app.get(
    "/services",
    { preHandler: [authGuard, requireActiveBusiness()] },
    async (request) => {
      const tenant = request.tenant!;
      const q = request.query as { search?: string; from?: string; to?: string };

      return app.prisma.service.findMany({
        where: {
          businessId: tenant.businessId,
          ...(q.from || q.to
            ? {
                serviceDate: {
                  ...(q.from ? { gte: new Date(q.from) } : {}),
                  ...(q.to ? { lte: new Date(q.to) } : {})
                }
              }
            : {}),
          ...(q.search
            ? {
                OR: [
                  { serviceType: { contains: q.search, mode: "insensitive" } },
                  { customer: { fullName: { contains: q.search, mode: "insensitive" } } },
                  { vehicle: { plate: { contains: q.search, mode: "insensitive" } } }
                ]
              }
            : {})
        },
        include: {
          customer: { select: { fullName: true, phone: true } },
          vehicle: { select: { plate: true, brand: true, model: true } },
          user: { select: { fullName: true } },
          items: true
        },
        orderBy: { serviceDate: "desc" }
      });
    }
  );

  app.post(
    "/services",
    { preHandler: [authGuard, requireActiveBusiness(), requireRoles(["BUSINESS_ADMIN", "EMPLOYEE"])] },
    async (request) => {
      const tenant = request.tenant!;
      const body = createServiceSchema.parse(request.body);

      const customer = await app.prisma.customer.findFirst({
        where: { id: body.customerId, businessId: tenant.businessId }
      });
      if (!customer) throw badRequest("Cliente invalido");

      const vehicle = await app.prisma.vehicle.findFirst({
        where: { id: body.vehicleId, businessId: tenant.businessId }
      });
      if (!vehicle) throw badRequest("Vehiculo invalido");

      const itemsTotal = body.items.reduce((acc, item) => acc + item.quantity * item.unitPrice, 0);
      const totalCharged = Number(body.laborCost) + itemsTotal;

      const created = await app.prisma.$transaction(async (tx: any) => {
        for (const item of body.items) {
          if (!item.productId) continue;

          const product = await tx.product.findFirst({
            where: { id: item.productId, businessId: tenant.businessId }
          });

          if (!product) throw badRequest(`Producto no encontrado: ${item.productId}`);
          if (product.stockCurrent < item.quantity) throw badRequest(`Stock insuficiente para ${product.name}`);

          await tx.product.update({
            where: { id: product.id },
            data: { stockCurrent: product.stockCurrent - item.quantity }
          });

          await tx.inventoryMovement.create({
            data: {
              businessId: tenant.businessId!,
              productId: product.id,
              type: "OUT",
              quantity: item.quantity,
              reason: `Servicio ${body.serviceType}`
            }
          });
        }

        const service = await tx.service.create({
          data: {
            businessId: tenant.businessId!,
            customerId: body.customerId,
            vehicleId: body.vehicleId,
            userId: tenant.userId,
            serviceDate: body.serviceDate ? new Date(body.serviceDate) : new Date(),
            serviceType: body.serviceType,
            description: body.description,
            laborCost: body.laborCost,
            arrivalMileage: body.arrivalMileage,
            nextRecommendedMileage: body.nextRecommendedMileage,
            nextRecommendedDate: body.nextRecommendedDate ? new Date(body.nextRecommendedDate) : null,
            totalCharged,
            notes: body.notes,
            items: {
              create: body.items.map((item) => ({
                businessId: tenant.businessId!,
                productId: item.productId,
                description: item.description,
                quantity: item.quantity,
                unitPrice: item.unitPrice,
                total: item.quantity * item.unitPrice
              }))
            }
          },
          include: { items: true }
        });

        await tx.vehicle.update({
          where: { id: vehicle.id },
          data: { currentMileage: Math.max(vehicle.currentMileage, body.arrivalMileage) }
        });

        return service;
      });

      await app.prisma.activityLog.create({
        data: {
          businessId: tenant.businessId,
          userId: tenant.userId,
          action: "create_service",
          entityType: "service",
          entityId: created.id,
          metadataJson: { totalCharged }
        }
      });

      return created;
    }
  );

  app.get(
    "/services/:id",
    { preHandler: [authGuard, requireActiveBusiness()] },
    async (request) => {
      const tenant = request.tenant!;
      const { id } = request.params as { id: string };

      const service = await app.prisma.service.findFirst({
        where: { id, businessId: tenant.businessId },
        include: {
          customer: true,
          vehicle: true,
          user: { select: { fullName: true, email: true } },
          items: { include: { product: true } }
        }
      });

      if (!service) throw notFound("Servicio no encontrado");
      return service;
    }
  );
}

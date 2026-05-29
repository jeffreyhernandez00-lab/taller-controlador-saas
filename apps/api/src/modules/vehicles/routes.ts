import { FastifyInstance } from "fastify";
import { z } from "zod";
import { authGuard, requireActiveBusiness, requireRoles } from "../../middlewares/auth.js";
import { badRequest, notFound } from "../../utils/http.js";

const vehicleSchema = z.object({
  customerId: z.string().min(1),
  brand: z.string().min(1),
  model: z.string().min(1),
  year: z.number().int().optional(),
  plate: z.string().min(3),
  color: z.string().optional(),
  vehicleType: z.string().optional(),
  currentMileage: z.number().int().nonnegative().default(0),
  notes: z.string().optional()
});

export async function vehicleRoutes(app: FastifyInstance) {
  app.get(
    "/vehicles",
    { preHandler: [authGuard, requireActiveBusiness()] },
    async (request) => {
      const tenant = request.tenant!;
      const q = (request.query as { search?: string }).search?.trim();

      return app.prisma.vehicle.findMany({
        where: {
          businessId: tenant.businessId,
          ...(q
            ? {
                OR: [
                  { plate: { contains: q, mode: "insensitive" } },
                  { brand: { contains: q, mode: "insensitive" } },
                  { model: { contains: q, mode: "insensitive" } },
                  { customer: { fullName: { contains: q, mode: "insensitive" } } }
                ]
              }
            : {})
        },
        include: {
          customer: {
            select: { id: true, fullName: true, phone: true, nit: true }
          }
        },
        orderBy: { createdAt: "desc" }
      });
    }
  );

  app.post(
    "/vehicles",
    { preHandler: [authGuard, requireActiveBusiness(), requireRoles(["BUSINESS_ADMIN", "EMPLOYEE"])] },
    async (request) => {
      const tenant = request.tenant!;
      const body = vehicleSchema.parse(request.body);

      const customer = await app.prisma.customer.findFirst({
        where: { id: body.customerId, businessId: tenant.businessId }
      });

      if (!customer) {
        throw badRequest("El cliente no pertenece al negocio");
      }

      return app.prisma.vehicle.create({
        data: {
          businessId: tenant.businessId!,
          customerId: body.customerId,
          brand: body.brand,
          model: body.model,
          year: body.year,
          plate: body.plate,
          color: body.color,
          vehicleType: body.vehicleType,
          currentMileage: body.currentMileage,
          notes: body.notes
        }
      });
    }
  );

  app.get(
    "/vehicles/:id/history",
    { preHandler: [authGuard, requireActiveBusiness()] },
    async (request) => {
      const tenant = request.tenant!;
      const { id } = request.params as { id: string };

      const vehicle = await app.prisma.vehicle.findFirst({
        where: { id, businessId: tenant.businessId },
        include: {
          customer: true,
          services: {
            include: {
              items: true,
              user: { select: { fullName: true } }
            },
            orderBy: { serviceDate: "desc" }
          }
        }
      });

      if (!vehicle) {
        throw notFound("Vehículo no encontrado");
      }

      return vehicle;
    }
  );
}


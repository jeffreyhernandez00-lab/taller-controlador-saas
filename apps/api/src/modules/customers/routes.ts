import { FastifyInstance } from "fastify";
import { z } from "zod";
import { authGuard, requireActiveBusiness, requireRoles } from "../../middlewares/auth.js";
import { notFound } from "../../utils/http.js";

const customerSchema = z.object({
  fullName: z.string().min(2),
  phone: z.string().min(5),
  email: z.string().email().optional().or(z.literal("")),
  address: z.string().optional(),
  nit: z.string().optional(),
  notes: z.string().optional(),
  isActive: z.boolean().optional()
});

export async function customerRoutes(app: FastifyInstance) {
  app.get(
    "/customers",
    { preHandler: [authGuard, requireActiveBusiness()] },
    async (request) => {
      const tenant = request.tenant!;
      const q = (request.query as { search?: string }).search?.trim();

      return app.prisma.customer.findMany({
        where: {
          businessId: tenant.businessId,
          ...(q
            ? {
                OR: [
                  { fullName: { contains: q, mode: "insensitive" } },
                  { phone: { contains: q, mode: "insensitive" } },
                  { nit: { contains: q, mode: "insensitive" } }
                ]
              }
            : {})
        },
        orderBy: { createdAt: "desc" }
      });
    }
  );

  app.post(
    "/customers",
    { preHandler: [authGuard, requireActiveBusiness(), requireRoles(["BUSINESS_ADMIN", "EMPLOYEE"])] },
    async (request) => {
      const tenant = request.tenant!;
      const body = customerSchema.parse(request.body);

      const customer = await app.prisma.customer.create({
        data: {
          businessId: tenant.businessId!,
          fullName: body.fullName,
          phone: body.phone,
          email: body.email || null,
          address: body.address,
          nit: body.nit,
          notes: body.notes,
          isActive: body.isActive ?? true
        }
      });

      await app.prisma.activityLog.create({
        data: {
          businessId: tenant.businessId,
          userId: tenant.userId,
          action: "create_customer",
          entityType: "customer",
          entityId: customer.id
        }
      });

      return customer;
    }
  );

  app.get(
    "/customers/:id",
    { preHandler: [authGuard, requireActiveBusiness()] },
    async (request) => {
      const tenant = request.tenant!;
      const { id } = request.params as { id: string };

      const customer = await app.prisma.customer.findFirst({
        where: { id, businessId: tenant.businessId },
        include: {
          vehicles: true,
          services: {
            include: { vehicle: true, items: true },
            orderBy: { serviceDate: "desc" }
          }
        }
      });

      if (!customer) {
        throw notFound("Cliente no encontrado");
      }

      return customer;
    }
  );

  app.put(
    "/customers/:id",
    { preHandler: [authGuard, requireActiveBusiness(), requireRoles(["BUSINESS_ADMIN", "EMPLOYEE"])] },
    async (request) => {
      const tenant = request.tenant!;
      const { id } = request.params as { id: string };
      const body = customerSchema.parse(request.body);

      const existing = await app.prisma.customer.findFirst({
        where: { id, businessId: tenant.businessId }
      });

      if (!existing) {
        throw notFound("Cliente no encontrado");
      }

      return app.prisma.customer.update({
        where: { id },
        data: {
          fullName: body.fullName,
          phone: body.phone,
          email: body.email || null,
          address: body.address,
          nit: body.nit,
          notes: body.notes,
          isActive: body.isActive ?? existing.isActive
        }
      });
    }
  );

  app.delete(
    "/customers/:id",
    { preHandler: [authGuard, requireActiveBusiness(), requireRoles(["BUSINESS_ADMIN"])] },
    async (request) => {
      const tenant = request.tenant!;
      const { id } = request.params as { id: string };

      const existing = await app.prisma.customer.findFirst({
        where: { id, businessId: tenant.businessId }
      });

      if (!existing) {
        throw notFound("Cliente no encontrado");
      }

      await app.prisma.customer.update({ where: { id }, data: { isActive: false } });
      return { message: "Cliente desactivado" };
    }
  );
}


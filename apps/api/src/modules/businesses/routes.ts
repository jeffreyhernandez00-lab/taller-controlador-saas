import { FastifyInstance } from "fastify";
import { z } from "zod";
import { authGuard, requireRoles } from "../../middlewares/auth.js";

const createBusinessSchema = z.object({
  name: z.string().min(2),
  legalName: z.string().optional(),
  nit: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional(),
  address: z.string().optional(),
  adminName: z.string().min(2),
  adminEmail: z.string().email(),
  adminPasswordHash: z.string().min(20),
  planId: z.string().min(1)
});

const statusSchema = z.object({
  status: z.enum(["ACTIVE", "BLOCKED"])
});

export async function businessRoutes(app: FastifyInstance) {
  app.get(
    "/businesses",
    { preHandler: [authGuard, requireRoles(["SUPER_ADMIN"])] },
    async () => {
      return app.prisma.business.findMany({
        include: {
          subscriptions: {
            include: { plan: true },
            orderBy: { createdAt: "desc" },
            take: 1
          },
          users: {
            where: { role: "BUSINESS_ADMIN" },
            select: { id: true, fullName: true, email: true }
          }
        },
        orderBy: { createdAt: "desc" }
      });
    }
  );

  app.patch(
    "/businesses/:businessId/status",
    { preHandler: [authGuard, requireRoles(["SUPER_ADMIN"])] },
    async (request) => {
      const { businessId } = request.params as { businessId: string };
      const body = statusSchema.parse(request.body);
      return app.prisma.business.update({
        where: { id: businessId },
        data: { status: body.status }
      });
    }
  );
}


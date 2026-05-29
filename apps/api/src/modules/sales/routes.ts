import { FastifyInstance } from "fastify";
import { authGuard, requireActiveBusiness } from "../../middlewares/auth.js";

export async function salesRoutes(app: FastifyInstance) {
  app.get(
    "/sales",
    { preHandler: [authGuard, requireActiveBusiness()] },
    async (request) => {
      const tenant = request.tenant!;
      const q = request.query as {
        search?: string;
        paymentMethod?: "CASH" | "CARD" | "TRANSFER" | "CREDIT" | "OTHER";
        status?: "PAID" | "PENDING" | "CANCELED";
        from?: string;
        to?: string;
      };

      return app.prisma.sale.findMany({
        where: {
          businessId: tenant.businessId,
          ...(q.from || q.to
            ? {
                soldAt: {
                  ...(q.from ? { gte: new Date(q.from) } : {}),
                  ...(q.to ? { lte: new Date(q.to) } : {})
                }
              }
            : {}),
          invoice: {
            ...(q.paymentMethod ? { paymentMethod: q.paymentMethod } : {}),
            ...(q.status ? { status: q.status } : {}),
            ...(q.search
              ? {
                  OR: [
                    { invoiceNumber: { contains: q.search, mode: "insensitive" } },
                    { customer: { fullName: { contains: q.search, mode: "insensitive" } } }
                  ]
                }
              : {})
          }
        },
        include: {
          invoice: {
            include: {
              customer: { select: { fullName: true } },
              vehicle: { select: { plate: true } },
              user: { select: { fullName: true } }
            }
          }
        },
        orderBy: { soldAt: "desc" }
      });
    }
  );
}

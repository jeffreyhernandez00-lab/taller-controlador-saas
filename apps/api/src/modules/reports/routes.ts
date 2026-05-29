import { FastifyInstance } from "fastify";
import { authGuard, requireActiveBusiness } from "../../middlewares/auth.js";

export async function reportRoutes(app: FastifyInstance) {
  app.get(
    "/reports/overview",
    { preHandler: [authGuard, requireActiveBusiness()] },
    async (request) => {
      const tenant = request.tenant!;
      const q = request.query as { from?: string; to?: string };
      const from = q.from ? new Date(q.from) : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
      const to = q.to ? new Date(q.to) : new Date();

      const [
        sales,
        services,
        totalCustomers,
        lowStock,
        incomeByPayment,
        topProducts,
        topServices
      ] = await Promise.all([
        app.prisma.sale.aggregate({ where: { businessId: tenant.businessId, soldAt: { gte: from, lte: to } }, _sum: { total: true }, _count: true }),
        app.prisma.service.aggregate({ where: { businessId: tenant.businessId, serviceDate: { gte: from, lte: to } }, _sum: { totalCharged: true }, _count: true }),
        app.prisma.customer.count({ where: { businessId: tenant.businessId, isActive: true } }),
        app.prisma.product.count({ where: { businessId: tenant.businessId, stockCurrent: { lte: 5 } } }),
        app.prisma.invoice.groupBy({
          by: ["paymentMethod"],
          where: { businessId: tenant.businessId, status: "PAID", issuedAt: { gte: from, lte: to } },
          _sum: { total: true }
        }),
        app.prisma.invoiceItem.groupBy({
          by: ["description"],
          where: { businessId: tenant.businessId },
          _sum: { quantity: true },
          orderBy: { _sum: { quantity: "desc" } },
          take: 8
        }),
        app.prisma.service.groupBy({
          by: ["serviceType"],
          where: { businessId: tenant.businessId, serviceDate: { gte: from, lte: to } },
          _count: { serviceType: true },
          orderBy: { _count: { serviceType: "desc" } },
          take: 8
        })
      ]);

      return {
        range: { from, to },
        totals: {
          salesAmount: Number(sales._sum.total || 0),
          salesCount: sales._count,
          servicesAmount: Number(services._sum.totalCharged || 0),
          servicesCount: services._count,
          totalCustomers,
          lowStock
        },
        incomeByPayment,
        topProducts,
        topServices
      };
    }
  );
}

import { FastifyInstance } from "fastify";
import { authGuard, requireActiveBusiness } from "../../middlewares/auth.js";

export async function dashboardRoutes(app: FastifyInstance) {
  app.get(
    "/dashboard/summary",
    { preHandler: [authGuard, requireActiveBusiness()] },
    async (request) => {
      const tenant = request.tenant!;
      const businessId = tenant.businessId!;

      const now = new Date();
      const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

      const [
        salesDay,
        salesMonth,
        totalCustomers,
        totalVehicles,
        lowStock,
        servicesMonth,
        topProducts,
        incomeByPaymentMethod
      ] = await Promise.all([
        app.prisma.sale.aggregate({
          where: { businessId, soldAt: { gte: startOfDay } },
          _sum: { total: true }
        }),
        app.prisma.sale.aggregate({
          where: { businessId, soldAt: { gte: startOfMonth } },
          _sum: { total: true }
        }),
        app.prisma.customer.count({ where: { businessId, isActive: true } }),
        app.prisma.vehicle.count({ where: { businessId } }),
        app.prisma.product.count({
          where: { businessId, stockCurrent: { lte: 5 } }
        }),
        app.prisma.service.count({
          where: { businessId, serviceDate: { gte: startOfMonth } }
        }),
        app.prisma.invoiceItem.groupBy({
          by: ["description"],
          where: { businessId },
          _sum: { quantity: true },
          orderBy: { _sum: { quantity: "desc" } },
          take: 5
        }),
        app.prisma.invoice.groupBy({
          by: ["paymentMethod"],
          where: { businessId, status: "PAID", issuedAt: { gte: startOfMonth } },
          _sum: { total: true }
        })
      ]);

      const maintenanceAlerts = await app.prisma.service.findMany({
        where: {
          businessId,
          nextRecommendedMileage: { not: null }
        },
        include: {
          customer: { select: { fullName: true, phone: true } },
          vehicle: { select: { plate: true, currentMileage: true } }
        },
        orderBy: { serviceDate: "desc" },
        take: 20
      });

      const clientsNearMaintenance = maintenanceAlerts.filter((service: any) => {
        if (!service.nextRecommendedMileage) return false;
        const margin = 500;
        return service.vehicle.currentMileage >= service.nextRecommendedMileage - margin;
      }).length;

      return {
        salesDay: Number(salesDay._sum.total ?? 0),
        salesMonth: Number(salesMonth._sum.total ?? 0),
        totalCustomers,
        totalVehicles,
        lowStock,
        servicesMonth,
        clientsNearMaintenance,
        topProducts,
        incomeByPaymentMethod
      };
    }
  );
}


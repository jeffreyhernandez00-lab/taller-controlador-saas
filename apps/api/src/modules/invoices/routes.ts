import { FastifyInstance } from "fastify";
import { z } from "zod";
import { authGuard, requireActiveBusiness, requireRoles } from "../../middlewares/auth.js";
import { badRequest, notFound } from "../../utils/http.js";

const invoiceItemSchema = z.object({
  productId: z.string().optional(),
  description: z.string().min(1),
  quantity: z.number().int().positive(),
  unitPrice: z.number().nonnegative()
});

const createInvoiceSchema = z.object({
  customerId: z.string().min(1),
  vehicleId: z.string().optional(),
  items: z.array(invoiceItemSchema).min(1),
  discount: z.number().nonnegative().default(0),
  tax: z.number().nonnegative().default(0),
  paymentMethod: z.enum(["CASH", "CARD", "TRANSFER", "CREDIT", "OTHER"]),
  status: z.enum(["PAID", "PENDING"]).default("PAID"),
  notes: z.string().optional()
});

export async function invoiceRoutes(app: FastifyInstance) {
  app.get(
    "/invoices",
    { preHandler: [authGuard, requireActiveBusiness()] },
    async (request) => {
      const tenant = request.tenant!;
      const q = request.query as { search?: string; status?: "PAID" | "PENDING" | "CANCELED" };

      return app.prisma.invoice.findMany({
        where: {
          businessId: tenant.businessId,
          ...(q.status ? { status: q.status } : {}),
          ...(q.search
            ? {
                OR: [
                  { invoiceNumber: { contains: q.search, mode: "insensitive" } },
                  { customer: { fullName: { contains: q.search, mode: "insensitive" } } }
                ]
              }
            : {})
        },
        include: {
          customer: { select: { fullName: true, nit: true } },
          vehicle: { select: { plate: true, brand: true, model: true } },
          user: { select: { fullName: true } }
        },
        orderBy: { issuedAt: "desc" }
      });
    }
  );

  app.get(
    "/invoices/:id",
    { preHandler: [authGuard, requireActiveBusiness()] },
    async (request) => {
      const tenant = request.tenant!;
      const { id } = request.params as { id: string };

      const invoice = await app.prisma.invoice.findFirst({
        where: { id, businessId: tenant.businessId },
        include: {
          customer: true,
          vehicle: true,
          items: { include: { product: true } },
          payments: true,
          user: { select: { fullName: true, email: true } }
        }
      });

      if (!invoice) {
        throw notFound("Factura no encontrada");
      }

      return invoice;
    }
  );

  app.post(
    "/invoices",
    { preHandler: [authGuard, requireActiveBusiness(), requireRoles(["BUSINESS_ADMIN", "EMPLOYEE"])] },
    async (request) => {
      const tenant = request.tenant!;
      const body = createInvoiceSchema.parse(request.body);

      const customer = await app.prisma.customer.findFirst({
        where: { id: body.customerId, businessId: tenant.businessId }
      });
      if (!customer) {
        throw badRequest("Cliente inválido");
      }

      if (body.vehicleId) {
        const vehicle = await app.prisma.vehicle.findFirst({
          where: { id: body.vehicleId, businessId: tenant.businessId }
        });
        if (!vehicle) {
          throw badRequest("Vehículo inválido");
        }
      }

      const subtotal = body.items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
      const total = subtotal - body.discount + body.tax;
      if (total < 0) {
        throw badRequest("El total no puede ser negativo");
      }

      const invoice = await app.prisma.$transaction(async (tx: any) => {
        const count = await tx.invoice.count({
          where: { businessId: tenant.businessId }
        });

        const invoiceNumber = `FAC-${String(count + 1).padStart(6, "0")}`;

        for (const item of body.items) {
          if (item.productId) {
            const product = await tx.product.findFirst({
              where: { id: item.productId, businessId: tenant.businessId }
            });

            if (!product) {
              throw badRequest(`Producto no encontrado: ${item.productId}`);
            }

            if (product.stockCurrent < item.quantity) {
              throw badRequest(`Stock insuficiente para ${product.name}`);
            }

            await tx.product.update({
              where: { id: product.id },
              data: {
                stockCurrent: product.stockCurrent - item.quantity
              }
            });

            await tx.inventoryMovement.create({
              data: {
                businessId: tenant.businessId!,
                productId: product.id,
                type: "OUT",
                quantity: item.quantity,
                reason: `Factura ${invoiceNumber}`
              }
            });
          }
        }

        const createdInvoice = await tx.invoice.create({
          data: {
            businessId: tenant.businessId!,
            customerId: body.customerId,
            vehicleId: body.vehicleId,
            userId: tenant.userId,
            invoiceNumber,
            status: body.status,
            subtotal,
            discount: body.discount,
            tax: body.tax,
            total,
            paymentMethod: body.paymentMethod,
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

        if (body.status === "PAID") {
          await tx.payment.create({
            data: {
              businessId: tenant.businessId!,
              invoiceId: createdInvoice.id,
              amount: total,
              method: body.paymentMethod
            }
          });
        }

        await tx.sale.create({
          data: {
            businessId: tenant.businessId!,
            invoiceId: createdInvoice.id,
            total
          }
        });

        return createdInvoice;
      });

      await app.prisma.activityLog.create({
        data: {
          businessId: tenant.businessId,
          userId: tenant.userId,
          action: "create_invoice",
          entityType: "invoice",
          entityId: invoice.id,
          metadataJson: {
            invoiceNumber: invoice.invoiceNumber,
            total
          }
        }
      });

      return invoice;
    }
  );

  app.post(
    "/invoices/:id/cancel",
    { preHandler: [authGuard, requireActiveBusiness(), requireRoles(["BUSINESS_ADMIN"])] },
    async (request) => {
      const tenant = request.tenant!;
      const { id } = request.params as { id: string };
      const body = z.object({ reason: z.string().min(3) }).parse(request.body);

      const invoice = await app.prisma.invoice.findFirst({
        where: { id, businessId: tenant.businessId },
        include: { items: true }
      });

      if (!invoice) {
        throw notFound("Factura no encontrada");
      }

      if (invoice.status === "CANCELED") {
        return invoice;
      }

      await app.prisma.$transaction(async (tx: any) => {
        for (const item of invoice.items) {
          if (item.productId) {
            const product = await tx.product.findUnique({ where: { id: item.productId } });
            if (product) {
              await tx.product.update({
                where: { id: product.id },
                data: { stockCurrent: product.stockCurrent + item.quantity }
              });

              await tx.inventoryMovement.create({
                data: {
                  businessId: tenant.businessId!,
                  productId: product.id,
                  type: "IN",
                  quantity: item.quantity,
                  reason: `Anulación factura ${invoice.invoiceNumber}`
                }
              });
            }
          }
        }

        await tx.invoice.update({
          where: { id: invoice.id },
          data: {
            status: "CANCELED",
            canceledReason: body.reason
          }
        });
      });

      await app.prisma.activityLog.create({
        data: {
          businessId: tenant.businessId,
          userId: tenant.userId,
          action: "cancel_invoice",
          entityType: "invoice",
          entityId: invoice.id,
          metadataJson: { reason: body.reason }
        }
      });

      return { message: "Factura anulada" };
    }
  );
}


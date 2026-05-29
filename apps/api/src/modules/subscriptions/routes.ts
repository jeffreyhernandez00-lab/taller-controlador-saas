import { FastifyInstance } from "fastify";
import crypto from "node:crypto";
import { env } from "../../config/env.js";
import { authGuard, requireRoles } from "../../middlewares/auth.js";
import { badRequest } from "../../utils/http.js";

export async function subscriptionRoutes(app: FastifyInstance) {
  app.get("/plans", { preHandler: [authGuard] }, async () => {
    return app.prisma.plan.findMany({
      where: { isActive: true },
      orderBy: { monthlyPrice: "asc" }
    });
  });

  app.get("/subscriptions/current", { preHandler: [authGuard] }, async (request) => {
    const tenant = request.tenant!;

    if (tenant.role === "SUPER_ADMIN") {
      const businessId = (request.query as { businessId?: string }).businessId;
      if (!businessId) throw badRequest("businessId es obligatorio para super admin");

      return app.prisma.subscription.findFirst({
        where: { businessId },
        include: { plan: true, business: true },
        orderBy: { createdAt: "desc" }
      });
    }

    return app.prisma.subscription.findFirst({
      where: { businessId: tenant.businessId },
      include: { plan: true, business: true },
      orderBy: { createdAt: "desc" }
    });
  });

  app.patch(
    "/subscriptions/:id/status",
    { preHandler: [authGuard, requireRoles(["SUPER_ADMIN"])] },
    async (request) => {
      const { id } = request.params as { id: string };
      const body = request.body as { status: "ACTIVE" | "TRIALING" | "PAST_DUE" | "CANCELED" | "EXPIRED" | "BLOCKED" };

      const updated = await app.prisma.subscription.update({
        where: { id },
        data: { status: body.status }
      });

      const businessStatus = ["ACTIVE", "TRIALING"].includes(body.status) ? "ACTIVE" : "BLOCKED";
      await app.prisma.business.update({
        where: { id: updated.businessId },
        data: { status: businessStatus }
      });

      return updated;
    }
  );

  app.post("/billing/webhooks", async (request, reply) => {
    const provider = env.BILLING_PROVIDER;
    const signature = request.headers["x-signature"] as string | undefined;
    const rawBody = JSON.stringify(request.body ?? {});

    if (provider === "lemon_squeezy" && env.LEMON_SQUEEZY_WEBHOOK_SECRET) {
      const digest = crypto
        .createHmac("sha256", env.LEMON_SQUEEZY_WEBHOOK_SECRET)
        .update(rawBody)
        .digest("hex");

      if (signature && signature !== digest) {
        return reply.code(401).send({ message: "Firma inválida" });
      }
    }

    const payload = request.body as any;
    const externalSubscriptionId = payload?.data?.id || payload?.subscription_id;
    const statusRaw = (payload?.data?.attributes?.status || payload?.status || "").toUpperCase();

    const statusMap: Record<string, "ACTIVE" | "TRIALING" | "PAST_DUE" | "CANCELED" | "EXPIRED" | "BLOCKED"> = {
      ACTIVE: "ACTIVE",
      ON_TRIAL: "TRIALING",
      TRIALING: "TRIALING",
      PAST_DUE: "PAST_DUE",
      PAUSED: "PAST_DUE",
      CANCELLED: "CANCELED",
      CANCELED: "CANCELED",
      EXPIRED: "EXPIRED",
      UNPAID: "BLOCKED"
    };

    const mappedStatus = statusMap[statusRaw] ?? "PAST_DUE";

    const subscription = await app.prisma.subscription.findFirst({
      where: { externalSubscriptionId }
    });

    if (subscription) {
      await app.prisma.subscription.update({
        where: { id: subscription.id },
        data: { status: mappedStatus }
      });

      const businessStatus = ["ACTIVE", "TRIALING"].includes(mappedStatus) ? "ACTIVE" : "BLOCKED";
      await app.prisma.business.update({
        where: { id: subscription.businessId },
        data: { status: businessStatus }
      });
    }

    return { received: true };
  });
}


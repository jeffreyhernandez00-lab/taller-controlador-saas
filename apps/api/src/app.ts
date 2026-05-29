import Fastify from "fastify";
import cors from "@fastify/cors";
import prismaPlugin from "./plugins/prisma.js";
import jwtPlugin from "./plugins/jwt.js";
import { registerHealthRoute } from "./utils/health.js";
import { authRoutes } from "./modules/auth/routes.js";
import { businessRoutes } from "./modules/businesses/routes.js";
import { customerRoutes } from "./modules/customers/routes.js";
import { vehicleRoutes } from "./modules/vehicles/routes.js";
import { productRoutes } from "./modules/products/routes.js";
import { inventoryRoutes } from "./modules/inventory/routes.js";
import { invoiceRoutes } from "./modules/invoices/routes.js";
import { dashboardRoutes } from "./modules/dashboard/routes.js";
import { importRoutes } from "./modules/imports/routes.js";
import { subscriptionRoutes } from "./modules/subscriptions/routes.js";
import { serviceRoutes } from "./modules/services/routes.js";
import { salesRoutes } from "./modules/sales/routes.js";
import { reportRoutes } from "./modules/reports/routes.js";
import { userRoutes } from "./modules/users/routes.js";

export async function buildApp() {
  const app = Fastify({ logger: true });

  await app.register(cors, { origin: true, credentials: true });
  await app.register(prismaPlugin);
  await app.register(jwtPlugin);

  await registerHealthRoute(app);

  app.register(async (api) => {
    api.register(authRoutes, { prefix: "/api" });
    api.register(businessRoutes, { prefix: "/api" });
    api.register(customerRoutes, { prefix: "/api" });
    api.register(vehicleRoutes, { prefix: "/api" });
    api.register(productRoutes, { prefix: "/api" });
    api.register(inventoryRoutes, { prefix: "/api" });
    api.register(invoiceRoutes, { prefix: "/api" });
    api.register(dashboardRoutes, { prefix: "/api" });
    api.register(importRoutes, { prefix: "/api" });
    api.register(subscriptionRoutes, { prefix: "/api" });
    api.register(serviceRoutes, { prefix: "/api" });
    api.register(salesRoutes, { prefix: "/api" });
    api.register(reportRoutes, { prefix: "/api" });
    api.register(userRoutes, { prefix: "/api" });
  });

  app.setErrorHandler((error: any, _request, reply) => {
    app.log.error(error);
    if ((error as any).validation) {
      return reply.status(400).send({ message: "Error de validación" });
    }

    if (error.statusCode) {
      return reply.status(error.statusCode).send({ message: error.message });
    }

    return reply.status(500).send({ message: "Error interno del servidor" });
  });

  return app;
}


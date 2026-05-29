import { FastifyReply, FastifyRequest } from "fastify";

export async function authGuard(request: FastifyRequest, reply: FastifyReply) {
  try {
    await request.jwtVerify();
    const payload = request.user as {
      sub: string;
      role: "SUPER_ADMIN" | "BUSINESS_ADMIN" | "EMPLOYEE";
      businessId?: string;
    };

    request.tenant = {
      userId: payload.sub,
      role: payload.role,
      businessId: payload.businessId
    };
  } catch {
    return reply.code(401).send({ message: "Token inválido o expirado" });
  }
}

export function requireRoles(roles: Array<"SUPER_ADMIN" | "BUSINESS_ADMIN" | "EMPLOYEE">) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    if (!request.tenant) {
      return reply.code(401).send({ message: "No autenticado" });
    }

    if (!roles.includes(request.tenant.role)) {
      return reply.code(403).send({ message: "No tienes permisos para esta acción" });
    }
  };
}

export function requireActiveBusiness() {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const tenant = request.tenant;
    if (!tenant) {
      return reply.code(401).send({ message: "No autenticado" });
    }

    if (tenant.role === "SUPER_ADMIN") {
      return;
    }

    if (!tenant.businessId) {
      return reply.code(403).send({ message: "Usuario sin negocio asignado" });
    }

    const business = await request.server.prisma.business.findUnique({
      where: { id: tenant.businessId },
      include: {
        subscriptions: {
          orderBy: { createdAt: "desc" },
          take: 1
        }
      }
    });

    if (!business || business.status !== "ACTIVE") {
      return reply.code(423).send({ message: "Cuenta bloqueada", reason: "business_blocked" });
    }

    const sub = business.subscriptions[0];
    if (!sub || ["CANCELED", "EXPIRED", "BLOCKED"].includes(sub.status)) {
      return reply.code(423).send({ message: "Suscripción inactiva", reason: "subscription_inactive" });
    }
  };
}


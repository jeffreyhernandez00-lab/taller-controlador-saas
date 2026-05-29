import "fastify";

declare module "fastify" {
  interface FastifyRequest {
    tenant?: {
      userId: string;
      role: "SUPER_ADMIN" | "BUSINESS_ADMIN" | "EMPLOYEE";
      businessId?: string;
    };
  }
}


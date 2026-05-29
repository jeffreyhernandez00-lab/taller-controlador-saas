import { FastifyInstance } from "fastify";
import bcrypt from "bcrypt";
import { z } from "zod";
import { authGuard, requireActiveBusiness, requireRoles } from "../../middlewares/auth.js";
import { badRequest, notFound } from "../../utils/http.js";

const createUserSchema = z.object({
  fullName: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(["BUSINESS_ADMIN", "EMPLOYEE"]).default("EMPLOYEE")
});

const updateUserSchema = z.object({
  fullName: z.string().min(2).optional(),
  role: z.enum(["BUSINESS_ADMIN", "EMPLOYEE"]).optional(),
  isActive: z.boolean().optional()
});

export async function userRoutes(app: FastifyInstance) {
  app.get(
    "/users",
    { preHandler: [authGuard, requireActiveBusiness(), requireRoles(["BUSINESS_ADMIN"])] },
    async (request) => {
      const tenant = request.tenant!;
      return app.prisma.user.findMany({
        where: { businessId: tenant.businessId },
        select: {
          id: true,
          fullName: true,
          email: true,
          role: true,
          isActive: true,
          createdAt: true
        },
        orderBy: { createdAt: "desc" }
      });
    }
  );

  app.post(
    "/users",
    { preHandler: [authGuard, requireActiveBusiness(), requireRoles(["BUSINESS_ADMIN"])] },
    async (request) => {
      const tenant = request.tenant!;
      const body = createUserSchema.parse(request.body);

      const exists = await app.prisma.user.findUnique({ where: { email: body.email } });
      if (exists) throw badRequest("Ya existe un usuario con ese correo");

      const passwordHash = await bcrypt.hash(body.password, 10);
      const user = await app.prisma.user.create({
        data: {
          fullName: body.fullName,
          email: body.email,
          passwordHash,
          role: body.role,
          isActive: true,
          businessId: tenant.businessId
        },
        select: {
          id: true,
          fullName: true,
          email: true,
          role: true,
          isActive: true,
          createdAt: true
        }
      });

      return user;
    }
  );

  app.patch(
    "/users/:id",
    { preHandler: [authGuard, requireActiveBusiness(), requireRoles(["BUSINESS_ADMIN"])] },
    async (request) => {
      const tenant = request.tenant!;
      const { id } = request.params as { id: string };
      const body = updateUserSchema.parse(request.body);

      const existing = await app.prisma.user.findFirst({ where: { id, businessId: tenant.businessId } });
      if (!existing) throw notFound("Usuario no encontrado");

      if (existing.id === tenant.userId && body.isActive === false) {
        throw badRequest("No puedes desactivarte a ti mismo");
      }

      return app.prisma.user.update({
        where: { id },
        data: {
          ...(body.fullName ? { fullName: body.fullName } : {}),
          ...(body.role ? { role: body.role } : {}),
          ...(body.isActive !== undefined ? { isActive: body.isActive } : {})
        },
        select: {
          id: true,
          fullName: true,
          email: true,
          role: true,
          isActive: true,
          createdAt: true
        }
      });
    }
  );
}

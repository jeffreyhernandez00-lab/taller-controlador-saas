import { FastifyInstance } from "fastify";
import bcrypt from "bcrypt";
import { z } from "zod";
import { authGuard } from "../../middlewares/auth.js";
import { notFound } from "../../utils/http.js";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6)
});

export async function authRoutes(app: FastifyInstance) {
  app.post("/auth/login", async (request, reply) => {
    const body = loginSchema.parse(request.body);
    const user = await app.prisma.user.findUnique({
      where: { email: body.email },
      include: { business: true }
    });

    if (!user || !user.isActive) {
      return reply.code(401).send({ message: "Credenciales inválidas" });
    }

    const isValid = await bcrypt.compare(body.password, user.passwordHash);
    if (!isValid) {
      return reply.code(401).send({ message: "Credenciales inválidas" });
    }

    const token = await reply.jwtSign({
      sub: user.id,
      role: user.role,
      businessId: user.businessId ?? undefined
    });

    await app.prisma.activityLog.create({
      data: {
        businessId: user.businessId,
        userId: user.id,
        action: "login",
        entityType: "auth",
        metadataJson: { email: user.email }
      }
    });

    return {
      token,
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        businessId: user.businessId,
        businessName: user.business?.name
      }
    };
  });

  app.get("/auth/me", { preHandler: [authGuard] }, async (request) => {
    const userId = request.tenant!.userId;
    const user = await app.prisma.user.findUnique({
      where: { id: userId },
      include: { business: true }
    });

    if (!user) {
      throw notFound("Usuario no encontrado");
    }

    return {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      businessId: user.businessId,
      businessName: user.business?.name
    };
  });
}


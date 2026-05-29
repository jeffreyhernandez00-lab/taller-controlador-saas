import "dotenv/config";
import bcrypt from "bcrypt";
import { PrismaClient, Role, SubscriptionStatus } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const email = process.env.SEED_SUPERADMIN_EMAIL || "admin@tallersaas.com";
  const password = process.env.SEED_SUPERADMIN_PASSWORD || "Admin123*";
  const hash = await bcrypt.hash(password, 10);

  const basicPlan = await prisma.plan.upsert({
    where: { code: "BASIC" },
    update: {
      name: "Plan Básico",
      monthlyPrice: 29,
      maxUsers: 1,
      featuresJson: {
        inventory: true,
        customers: true,
        invoicing: "basic"
      }
    },
    create: {
      code: "BASIC",
      name: "Plan Básico",
      description: "1 usuario, inventario, clientes y facturación básica",
      monthlyPrice: 29,
      maxUsers: 1,
      featuresJson: {
        inventory: true,
        customers: true,
        invoicing: "basic"
      }
    }
  });

  await prisma.plan.upsert({
    where: { code: "PRO" },
    update: {},
    create: {
      code: "PRO",
      name: "Plan Profesional",
      description: "Varios usuarios, reportes, importación y servicios",
      monthlyPrice: 59,
      maxUsers: 10,
      featuresJson: {
        reports: true,
        excelImport: true,
        serviceHistory: true,
        maintenanceAlerts: true
      }
    }
  });

  await prisma.plan.upsert({
    where: { code: "PREMIUM" },
    update: {},
    create: {
      code: "PREMIUM",
      name: "Plan Premium",
      description: "Todo incluido, sucursales y reportes avanzados",
      monthlyPrice: 99,
      maxUsers: 100,
      featuresJson: {
        all: true,
        branches: true,
        advancedReports: true,
        prioritySupport: true
      }
    }
  });

  await prisma.user.upsert({
    where: { email },
    update: {
      fullName: "Super Administrador",
      passwordHash: hash,
      role: Role.SUPER_ADMIN,
      isActive: true,
      businessId: null
    },
    create: {
      fullName: "Super Administrador",
      email,
      passwordHash: hash,
      role: Role.SUPER_ADMIN,
      isActive: true
    }
  });

  const demoBusiness = await prisma.business.upsert({
    where: { nit: "DEMO-001" },
    update: {},
    create: {
      name: "Taller Demo",
      legalName: "Taller Demo S.A.",
      nit: "DEMO-001",
      phone: "5555-0101",
      email: "demo@tallersaas.com",
      address: "Zona Centro"
    }
  });

  await prisma.subscription.upsert({
    where: {
      id: `seed-${demoBusiness.id}`
    },
    update: {
      status: SubscriptionStatus.ACTIVE,
      businessId: demoBusiness.id,
      planId: basicPlan.id,
      provider: "lemon_squeezy"
    },
    create: {
      id: `seed-${demoBusiness.id}`,
      businessId: demoBusiness.id,
      planId: basicPlan.id,
      provider: "lemon_squeezy",
      status: SubscriptionStatus.ACTIVE,
      currentPeriodStart: new Date(),
      currentPeriodEnd: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30)
    }
  });

  const demoAdminPassword = await bcrypt.hash("AdminDemo123*", 10);
  await prisma.user.upsert({
    where: { email: "admin@tallerdemo.com" },
    update: {
      fullName: "Administrador Demo",
      businessId: demoBusiness.id,
      role: Role.BUSINESS_ADMIN,
      passwordHash: demoAdminPassword,
      isActive: true
    },
    create: {
      fullName: "Administrador Demo",
      email: "admin@tallerdemo.com",
      passwordHash: demoAdminPassword,
      role: Role.BUSINESS_ADMIN,
      businessId: demoBusiness.id,
      isActive: true
    }
  });

  console.log("Seed completado");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });


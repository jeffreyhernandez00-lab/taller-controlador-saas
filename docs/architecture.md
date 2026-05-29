# Arquitectura Recomendada - Taller SaaS Multiempresa

## 1) Arquitectura general

- Frontend: React + Vite + TypeScript + Tailwind CSS
- Backend: Node.js + Fastify + TypeScript
- Base de datos: PostgreSQL con Prisma ORM
- Autenticación: JWT + refresh simple (extensible)
- Multiempresa: aislamiento por `businessId` en todas las tablas funcionales
- Cobros: Webhooks de Paddle/Lemon Squeezy para sincronizar suscripciones
- Deploy:
  - API en Render Web Service
  - Frontend en Render Static Site
  - DB en Render Postgres o Supabase

## 2) Capas de backend

- `modules/auth`: login, perfil y guards de sesión
- `modules/businesses`: administración de talleres
- `modules/customers`: clientes por empresa
- `modules/vehicles`: vehículos vinculados a clientes
- `modules/products` e `modules/inventory`: inventario y movimientos
- `modules/invoices` y `modules/sales`: facturación y ventas
- `modules/subscriptions`: estado de planes y bloqueo automático
- `modules/reports`: agregaciones para dashboard y reportes
- `modules/imports`: importación Excel con prevalidación

## 3) Modelo de multiempresa

Regla principal:

- Usuario de negocio: sólo ve datos de su `businessId`
- Super Admin: puede ver todos los negocios

Aplicación técnica:

- Middleware que inyecta `tenantContext` (role, userId, businessId)
- En cada consulta Prisma: `where: { businessId: ctx.businessId }`
- En tablas globales (planes y negocios): control por rol

## 4) Roles

- `SUPER_ADMIN`
- `BUSINESS_ADMIN`
- `EMPLOYEE`

Permisos por módulo se aplican en middleware `requireRoles` y validaciones finas por acción.

## 5) Pantallas principales

1. Login
2. Registro de negocio
3. Dashboard
4. Clientes
5. Vehículos
6. Servicios
7. Inventario
8. Facturación
9. Ventas
10. Reportes
11. Usuarios
12. Plan y suscripción
13. Cuenta bloqueada
14. Panel Super Admin

## 6) Flujo completo de uso

1. Super admin crea negocio y plan
2. Negocio recibe usuario administrador
3. Admin inicia sesión y configura taller
4. Carga clientes/productos (manual o Excel)
5. Registra vehículos y servicios
6. Genera facturas (productos + mano de obra)
7. Inventario descuenta stock automáticamente
8. Dashboard muestra métricas y alertas
9. Webhook de pagos actualiza estado de suscripción
10. Si no hay pago activo, se bloquea cuenta y muestra pantalla de pago

## 7) Escalabilidad y seguridad

- Índices por `businessId`, `createdAt`, `status`
- Hash de contraseña con bcrypt
- Validación con Zod en request DTOs
- Logs de actividad en tabla `activity_logs`
- Migraciones versionadas con Prisma
- Variables de entorno para secretos
- Backups vía proveedor de PostgreSQL


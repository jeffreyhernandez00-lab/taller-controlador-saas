# Taller SaaS Platform

Plataforma SaaS multiempresa para talleres mecánicos, con control de inventario, clientes, vehículos, servicios, facturación y suscripciones.

## Arquitectura propuesta

Revisa: `docs/architecture.md`

## Estructura

- `apps/api`: Backend API (Fastify + Prisma + PostgreSQL)
- `apps/web`: Frontend web (React + Vite + Tailwind)
- `docs`: Arquitectura, flujo funcional y despliegue

## Inicio rápido

1. Copiar variables de entorno:
   - `cp .env.example .env`
2. Instalar dependencias:
   - `npm install`
3. Ejecutar migraciones:
   - `npm run prisma:migrate -w @taller/api`
4. Cargar datos de prueba:
   - `npm run seed -w @taller/api`
5. Iniciar en desarrollo:
   - `npm run dev:api`
   - `npm run dev:web`

## Deploy

Incluye guía de Render en: `docs/render-deploy.md`


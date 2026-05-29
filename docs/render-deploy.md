# Deploy en Render

## 1) Base de datos

1. Crear una instancia PostgreSQL en Render.
2. Copiar `DATABASE_URL`.

## 2) API (Web Service)

- Root Directory: repo raíz
- Build Command:
  - `npm install && npm run build -w @taller/api && npm run prisma:generate -w @taller/api`
- Start Command:
  - `npm run start -w @taller/api`
- Variables:
  - `NODE_ENV=production`
  - `API_PORT=10000`
  - `DATABASE_URL=...`
  - `JWT_SECRET=...`
  - `JWT_EXPIRES_IN=8h`
  - `BILLING_PROVIDER=lemon_squeezy` (o `paddle`)
  - `LEMON_SQUEEZY_WEBHOOK_SECRET=...`
  - `PADDLE_WEBHOOK_SECRET=...`

## 3) Frontend (Static Site)

- Root Directory: `apps/web`
- Build Command:
  - `npm install && npm run build`
- Publish Directory:
  - `dist`
- Variables:
  - `VITE_API_URL=https://TU-API.onrender.com/api`

## 4) Migraciones

Después de conectar DB de producción, ejecutar migraciones desde un entorno seguro:

- `npm run prisma:migrate -w @taller/api`
- `npm run seed -w @taller/api` (opcional inicial)

## 5) Webhook de cobros

Configurar webhook del proveedor:

- URL: `https://TU-API.onrender.com/api/billing/webhooks`
- Firmar con secreto configurado en variables.

# Modelo de Base de Datos

## Global

- `plans`
- `businesses`
- `subscriptions`
- `users`
- `activity_logs`

## Operativo multiempresa (tenant)

Todas estas tablas usan `businessId` para aislamiento:

- `customers`
- `vehicles`
- `categories`
- `suppliers`
- `products`
- `inventory_movements`
- `services`
- `service_items`
- `invoices`
- `invoice_items`
- `payments`
- `sales`

## Reglas de aislamiento

- Usuario `SUPER_ADMIN`: acceso global
- Usuario `BUSINESS_ADMIN` y `EMPLOYEE`: acceso restringido a su `businessId`

## Estados de suscripción

- `ACTIVE`
- `TRIALING`
- `PAST_DUE`
- `CANCELED`
- `EXPIRED`
- `BLOCKED`

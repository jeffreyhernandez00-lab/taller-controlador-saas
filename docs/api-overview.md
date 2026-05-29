# API Base (fase inicial)

## Auth

- `POST /api/auth/login`
- `GET /api/auth/me`

## Multiempresa / Super admin

- `GET /api/businesses`
- `PATCH /api/businesses/:businessId/status`

## Clientes

- `GET /api/customers`
- `POST /api/customers`
- `GET /api/customers/:id`
- `PUT /api/customers/:id`
- `DELETE /api/customers/:id` (desactiva)

## Vehículos

- `GET /api/vehicles`
- `POST /api/vehicles`
- `GET /api/vehicles/:id/history`

## Inventario

- `GET /api/products`
- `GET /api/products/low-stock`
- `POST /api/products`
- `PUT /api/products/:id`
- `GET /api/inventory/movements`
- `POST /api/inventory/movements`

## Facturación y ventas

- `GET /api/invoices`
- `GET /api/invoices/:id`
- `POST /api/invoices`
- `POST /api/invoices/:id/cancel`

## Dashboard

- `GET /api/dashboard/summary`

## Importación/Exportación

- `POST /api/imports/products/preview`
- `POST /api/imports/products/commit`
- `POST /api/imports/customers/commit`
- `GET /api/exports/customers.xlsx`

## Suscripciones

- `POST /api/billing/webhooks`

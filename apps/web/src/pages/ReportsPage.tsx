import { useEffect, useState } from "react";
import { api } from "../services/api";

interface Overview {
  range: { from: string; to: string };
  totals: {
    salesAmount: number;
    salesCount: number;
    servicesAmount: number;
    servicesCount: number;
    totalCustomers: number;
    lowStock: number;
  };
  incomeByPayment: Array<{ paymentMethod: string; _sum: { total: string } }>;
  topProducts: Array<{ description: string; _sum: { quantity: number } }>;
  topServices: Array<{ serviceType: string; _count: { serviceType: number } }>;
}

export function ReportsPage() {
  const [data, setData] = useState<Overview | null>(null);

  useEffect(() => {
    api.get("/reports/overview").then((res) => setData(res.data));
  }, []);

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <h2 className="text-lg font-bold">Reportes</h2>
        <p className="text-sm text-slate-500">Resumen de ingresos, servicios y productos mas vendidos.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        <div className="card p-4"><p className="text-sm text-slate-500">Ventas</p><p className="text-2xl font-bold">Q {data?.totals.salesAmount ?? 0}</p></div>
        <div className="card p-4"><p className="text-sm text-slate-500">Servicios</p><p className="text-2xl font-bold">Q {data?.totals.servicesAmount ?? 0}</p></div>
        <div className="card p-4"><p className="text-sm text-slate-500">Clientes activos</p><p className="text-2xl font-bold">{data?.totals.totalCustomers ?? 0}</p></div>
        <div className="card p-4"><p className="text-sm text-slate-500">Facturas</p><p className="text-2xl font-bold">{data?.totals.salesCount ?? 0}</p></div>
        <div className="card p-4"><p className="text-sm text-slate-500">Servicios realizados</p><p className="text-2xl font-bold">{data?.totals.servicesCount ?? 0}</p></div>
        <div className="card p-4"><p className="text-sm text-slate-500">Productos en alerta</p><p className="text-2xl font-bold text-amber-600">{data?.totals.lowStock ?? 0}</p></div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className="card p-4">
          <h3 className="font-semibold mb-2">Ingresos por forma de pago</h3>
          <div className="space-y-2 text-sm">
            {(data?.incomeByPayment || []).map((row) => (
              <div className="flex items-center justify-between" key={row.paymentMethod}>
                <span>{row.paymentMethod}</span>
                <span className="font-semibold">Q {Number(row._sum.total || 0).toFixed(2)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-4">
          <h3 className="font-semibold mb-2">Productos mas vendidos</h3>
          <div className="space-y-2 text-sm">
            {(data?.topProducts || []).map((row) => (
              <div className="flex items-center justify-between" key={row.description}>
                <span>{row.description}</span>
                <span className="font-semibold">{row._sum.quantity || 0}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

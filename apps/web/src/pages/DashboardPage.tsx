import { useEffect, useState } from "react";
import { api } from "../services/api";

interface Summary {
  salesDay: number;
  salesMonth: number;
  totalCustomers: number;
  totalVehicles: number;
  lowStock: number;
  servicesMonth: number;
  clientsNearMaintenance: number;
}

export function DashboardPage() {
  const [summary, setSummary] = useState<Summary | null>(null);

  useEffect(() => {
    api.get("/dashboard/summary").then((res) => setSummary(res.data)).catch(() => setSummary(null));
  }, []);

  const cards = [
    { label: "Ventas del día", value: `Q ${summary?.salesDay ?? 0}`, color: "text-green-600" },
    { label: "Ventas del mes", value: `Q ${summary?.salesMonth ?? 0}`, color: "text-blue-700" },
    { label: "Clientes", value: summary?.totalCustomers ?? 0, color: "text-slate-700" },
    { label: "Vehículos", value: summary?.totalVehicles ?? 0, color: "text-slate-700" },
    { label: "Stock bajo", value: summary?.lowStock ?? 0, color: "text-amber-600" },
    { label: "Servicios del mes", value: summary?.servicesMonth ?? 0, color: "text-slate-700" },
    { label: "Próximo mantenimiento", value: summary?.clientsNearMaintenance ?? 0, color: "text-orange-600" }
  ];

  return (
    <div className="space-y-6">
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {cards.map((card) => (
          <article key={card.label} className="card p-5">
            <p className="text-sm text-slate-500">{card.label}</p>
            <p className={`text-2xl font-bold mt-2 ${card.color}`}>{card.value}</p>
          </article>
        ))}
      </section>

      <section className="card p-6">
        <h2 className="text-lg font-bold">Resumen operativo</h2>
        <p className="text-sm text-slate-500 mt-1">
          Vista central de ventas, inventario y clientes para decisiones rápidas del taller.
        </p>
      </section>
    </div>
  );
}


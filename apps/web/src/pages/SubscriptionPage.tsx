import { useEffect, useState } from "react";
import { api } from "../services/api";

interface Plan {
  id: string;
  code: string;
  name: string;
  description?: string;
  monthlyPrice: string;
  maxUsers: number;
}

interface CurrentSubscription {
  id: string;
  status: "ACTIVE" | "TRIALING" | "PAST_DUE" | "CANCELED" | "EXPIRED" | "BLOCKED";
  provider: string;
  currentPeriodEnd?: string;
  plan?: { name: string; monthlyPrice: string; maxUsers: number };
  business?: { name: string; status: "ACTIVE" | "BLOCKED" };
}

export function SubscriptionPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [current, setCurrent] = useState<CurrentSubscription | null>(null);

  useEffect(() => {
    Promise.all([api.get("/plans"), api.get("/subscriptions/current")])
      .then(([plansRes, currentRes]) => {
        setPlans(plansRes.data);
        setCurrent(currentRes.data);
      })
      .catch(() => {
        setPlans([]);
        setCurrent(null);
      });
  }, []);

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <h2 className="text-lg font-bold">Planes y Suscripcion</h2>
      </div>

      <div className="card p-4">
        <h3 className="font-semibold mb-2">Estado actual</h3>
        {current ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
            <p><span className="text-slate-500">Plan:</span> {current.plan?.name || "Sin plan"}</p>
            <p><span className="text-slate-500">Estado:</span> {current.status}</p>
            <p><span className="text-slate-500">Proveedor:</span> {current.provider}</p>
            <p><span className="text-slate-500">Fin de periodo:</span> {current.currentPeriodEnd ? new Date(current.currentPeriodEnd).toLocaleDateString() : "-"}</p>
            <p><span className="text-slate-500">Negocio:</span> {current.business?.name || "-"}</p>
            <p><span className="text-slate-500">Cuenta:</span> {current.business?.status || "-"}</p>
          </div>
        ) : (
          <p className="text-sm text-slate-500">No hay suscripcion registrada.</p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {plans.map((plan) => (
          <div key={plan.id} className="card p-4">
            <h4 className="font-bold text-lg">{plan.name}</h4>
            <p className="text-sm text-slate-500 mt-1">{plan.description || "Plan de suscripcion"}</p>
            <p className="text-2xl font-bold mt-3">Q {plan.monthlyPrice}<span className="text-sm font-normal text-slate-500">/mes</span></p>
            <p className="text-sm mt-2">Usuarios maximos: {plan.maxUsers}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

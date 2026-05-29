import { useEffect, useState } from "react";
import { api } from "../services/api";

interface Vehicle {
  id: string;
  plate: string;
  brand: string;
  model: string;
  year?: number;
  currentMileage: number;
  customer: { fullName: string };
}

export function VehiclesPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);

  useEffect(() => {
    api.get("/vehicles").then((res) => setVehicles(res.data));
  }, []);

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <h2 className="text-lg font-bold">Vehículos</h2>
      </div>
      <div className="table-wrap">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="text-left p-3">Placa</th>
              <th className="text-left p-3">Marca</th>
              <th className="text-left p-3">Modelo</th>
              <th className="text-left p-3">Año</th>
              <th className="text-left p-3">Cliente</th>
              <th className="text-left p-3">Kilometraje</th>
            </tr>
          </thead>
          <tbody>
            {vehicles.map((v) => (
              <tr key={v.id} className="border-t border-slate-100">
                <td className="p-3 font-semibold">{v.plate}</td>
                <td className="p-3">{v.brand}</td>
                <td className="p-3">{v.model}</td>
                <td className="p-3">{v.year || "-"}</td>
                <td className="p-3">{v.customer?.fullName}</td>
                <td className="p-3">{v.currentMileage} km</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}


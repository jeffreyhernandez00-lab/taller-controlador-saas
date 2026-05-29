import { useEffect, useState } from "react";
import { api } from "../services/api";

interface OptionRow {
  id: string;
  fullName?: string;
  plate?: string;
  name?: string;
  salePrice?: string;
}

interface ServiceRow {
  id: string;
  serviceDate: string;
  serviceType: string;
  totalCharged: string;
  customer: { fullName: string };
  vehicle: { plate: string };
  user: { fullName: string };
}

interface ServiceForm {
  customerId: string;
  vehicleId: string;
  serviceType: string;
  description: string;
  laborCost: string;
  arrivalMileage: string;
  nextRecommendedMileage: string;
  nextRecommendedDate: string;
  notes: string;
  productId: string;
  itemDescription: string;
  quantity: string;
  unitPrice: string;
}

const initialForm: ServiceForm = {
  customerId: "",
  vehicleId: "",
  serviceType: "",
  description: "",
  laborCost: "0",
  arrivalMileage: "0",
  nextRecommendedMileage: "",
  nextRecommendedDate: "",
  notes: "",
  productId: "",
  itemDescription: "",
  quantity: "1",
  unitPrice: "0"
};

export function ServicesPage() {
  const [rows, setRows] = useState<ServiceRow[]>([]);
  const [customers, setCustomers] = useState<OptionRow[]>([]);
  const [vehicles, setVehicles] = useState<OptionRow[]>([]);
  const [products, setProducts] = useState<OptionRow[]>([]);
  const [openCreate, setOpenCreate] = useState(false);
  const [form, setForm] = useState<ServiceForm>(initialForm);
  const [feedback, setFeedback] = useState("");
  const [saving, setSaving] = useState(false);

  async function loadAll() {
    const [servicesRes, customersRes, vehiclesRes, productsRes] = await Promise.all([
      api.get("/services"),
      api.get("/customers"),
      api.get("/vehicles"),
      api.get("/products")
    ]);

    setRows(servicesRes.data);
    setCustomers(customersRes.data);
    setVehicles(vehiclesRes.data);
    setProducts(productsRes.data);
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function createService(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback("");

    try {
      await api.post("/services", {
        customerId: form.customerId,
        vehicleId: form.vehicleId,
        serviceType: form.serviceType,
        description: form.description || undefined,
        laborCost: Number(form.laborCost),
        arrivalMileage: Number(form.arrivalMileage),
        nextRecommendedMileage: form.nextRecommendedMileage ? Number(form.nextRecommendedMileage) : undefined,
        nextRecommendedDate: form.nextRecommendedDate ? new Date(form.nextRecommendedDate).toISOString() : undefined,
        notes: form.notes || undefined,
        items:
          form.itemDescription.trim().length > 0
            ? [
                {
                  productId: form.productId || undefined,
                  description: form.itemDescription,
                  quantity: Number(form.quantity),
                  unitPrice: Number(form.unitPrice)
                }
              ]
            : []
      });

      setForm(initialForm);
      setOpenCreate(false);
      setFeedback("Servicio registrado correctamente.");
      await loadAll();
    } catch (err: any) {
      setFeedback(err?.response?.data?.message || "No se pudo registrar el servicio.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="card p-4 flex items-center justify-between">
        <h2 className="text-lg font-bold">Servicios</h2>
        <button className="btn-primary" onClick={() => setOpenCreate(true)}>
          Nuevo servicio
        </button>
      </div>

      {feedback && <div className="card p-3 text-sm text-blue-800 bg-blue-50 border-blue-100">{feedback}</div>}

      <div className="table-wrap">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="text-left p-3">Fecha</th>
              <th className="text-left p-3">Tipo</th>
              <th className="text-left p-3">Cliente</th>
              <th className="text-left p-3">Vehiculo</th>
              <th className="text-left p-3">Total</th>
              <th className="text-left p-3">Usuario</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-t border-slate-100">
                <td className="p-3">{new Date(row.serviceDate).toLocaleDateString()}</td>
                <td className="p-3">{row.serviceType}</td>
                <td className="p-3">{row.customer?.fullName}</td>
                <td className="p-3">{row.vehicle?.plate}</td>
                <td className="p-3">Q {row.totalCharged}</td>
                <td className="p-3">{row.user?.fullName}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {openCreate && (
        <div className="fixed inset-0 bg-slate-900/35 p-4 flex items-center justify-center z-50">
          <form className="card w-full max-w-4xl p-5 space-y-4 max-h-[90vh] overflow-auto" onSubmit={createService}>
            <h3 className="text-lg font-bold">Registrar servicio</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-semibold">Cliente</label>
                <select className="input mt-1" value={form.customerId} onChange={(e) => setForm((prev) => ({ ...prev, customerId: e.target.value }))} required>
                  <option value="">Selecciona cliente</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.fullName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-semibold">Vehiculo</label>
                <select className="input mt-1" value={form.vehicleId} onChange={(e) => setForm((prev) => ({ ...prev, vehicleId: e.target.value }))} required>
                  <option value="">Selecciona vehiculo</option>
                  {vehicles.map((v: any) => (
                    <option key={v.id} value={v.id}>
                      {v.plate} - {v.brand} {v.model}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-semibold">Tipo de servicio</label>
                <input className="input mt-1" value={form.serviceType} onChange={(e) => setForm((prev) => ({ ...prev, serviceType: e.target.value }))} required />
              </div>
              <div>
                <label className="text-sm font-semibold">Mano de obra (Q)</label>
                <input className="input mt-1" type="number" min="0" step="0.01" value={form.laborCost} onChange={(e) => setForm((prev) => ({ ...prev, laborCost: e.target.value }))} required />
              </div>
              <div>
                <label className="text-sm font-semibold">Km llegada</label>
                <input className="input mt-1" type="number" min="0" value={form.arrivalMileage} onChange={(e) => setForm((prev) => ({ ...prev, arrivalMileage: e.target.value }))} required />
              </div>
              <div>
                <label className="text-sm font-semibold">Proximo km recomendado</label>
                <input className="input mt-1" type="number" min="0" value={form.nextRecommendedMileage} onChange={(e) => setForm((prev) => ({ ...prev, nextRecommendedMileage: e.target.value }))} />
              </div>
              <div>
                <label className="text-sm font-semibold">Proxima fecha recomendada</label>
                <input className="input mt-1" type="date" value={form.nextRecommendedDate} onChange={(e) => setForm((prev) => ({ ...prev, nextRecommendedDate: e.target.value }))} />
              </div>
            </div>

            <div>
              <label className="text-sm font-semibold">Descripcion del trabajo</label>
              <textarea className="input mt-1 min-h-20" value={form.description} onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))} />
            </div>

            <div className="card p-3 bg-slate-50">
              <h4 className="font-semibold">Repuesto opcional en este servicio</h4>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-2 mt-2">
                <select className="input" value={form.productId} onChange={(e) => setForm((prev) => ({ ...prev, productId: e.target.value }))}>
                  <option value="">Sin producto</option>
                  {products.map((p: any) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <input className="input" placeholder="Descripcion item" value={form.itemDescription} onChange={(e) => setForm((prev) => ({ ...prev, itemDescription: e.target.value }))} />
                <input className="input" type="number" min="1" value={form.quantity} onChange={(e) => setForm((prev) => ({ ...prev, quantity: e.target.value }))} />
                <input className="input" type="number" min="0" step="0.01" value={form.unitPrice} onChange={(e) => setForm((prev) => ({ ...prev, unitPrice: e.target.value }))} />
              </div>
            </div>

            <div>
              <label className="text-sm font-semibold">Observaciones</label>
              <textarea className="input mt-1 min-h-20" value={form.notes} onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))} />
            </div>

            <div className="flex gap-2 justify-end">
              <button type="button" className="btn-secondary" onClick={() => setOpenCreate(false)}>
                Cancelar
              </button>
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? "Guardando..." : "Guardar servicio"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

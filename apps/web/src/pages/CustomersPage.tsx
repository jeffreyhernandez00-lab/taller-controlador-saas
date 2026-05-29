import { useEffect, useState } from "react";
import { api } from "../services/api";

interface Customer {
  id: string;
  fullName: string;
  phone: string;
  email?: string;
  nit?: string;
  isActive: boolean;
}

interface CustomerForm {
  fullName: string;
  phone: string;
  email: string;
  address: string;
  nit: string;
  notes: string;
}

const initialForm: CustomerForm = {
  fullName: "",
  phone: "",
  email: "",
  address: "",
  nit: "",
  notes: ""
};

export function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState("");
  const [openCreate, setOpenCreate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [form, setForm] = useState<CustomerForm>(initialForm);

  async function loadCustomers() {
    const res = await api.get("/customers", { params: { search } });
    setCustomers(res.data);
  }

  useEffect(() => {
    loadCustomers();
  }, [search]);

  async function createCustomer(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback("");

    try {
      await api.post("/customers", form);
      setForm(initialForm);
      setOpenCreate(false);
      setFeedback("Cliente creado correctamente.");
      await loadCustomers();
    } catch (err: any) {
      setFeedback(err?.response?.data?.message || "No se pudo crear el cliente.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="card p-4 flex flex-col md:flex-row md:items-center gap-3 md:justify-between">
        <h2 className="text-lg font-bold">Clientes</h2>
        <div className="flex flex-col md:flex-row gap-2 w-full md:w-auto">
          <input
            className="input md:w-72"
            placeholder="Buscar por nombre, telefono o NIT"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button className="btn-primary" onClick={() => setOpenCreate(true)}>
            Nuevo cliente
          </button>
        </div>
      </div>

      {feedback && <div className="card p-3 text-sm text-blue-800 bg-blue-50 border-blue-100">{feedback}</div>}

      <div className="table-wrap">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="text-left p-3">Nombre</th>
              <th className="text-left p-3">Telefono</th>
              <th className="text-left p-3">Correo</th>
              <th className="text-left p-3">NIT</th>
              <th className="text-left p-3">Estado</th>
            </tr>
          </thead>
          <tbody>
            {customers.map((c) => (
              <tr key={c.id} className="border-t border-slate-100">
                <td className="p-3 font-medium">{c.fullName}</td>
                <td className="p-3">{c.phone}</td>
                <td className="p-3">{c.email || "-"}</td>
                <td className="p-3">{c.nit || "-"}</td>
                <td className="p-3">
                  <span className={`px-2 py-1 rounded-full text-xs ${c.isActive ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-600"}`}>
                    {c.isActive ? "Activo" : "Inactivo"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {openCreate && (
        <div className="fixed inset-0 bg-slate-900/35 p-4 flex items-center justify-center z-50">
          <form className="card w-full max-w-2xl p-5 space-y-4" onSubmit={createCustomer}>
            <h3 className="text-lg font-bold">Crear cliente</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-semibold">Nombre completo</label>
                <input className="input mt-1" value={form.fullName} onChange={(e) => setForm((prev) => ({ ...prev, fullName: e.target.value }))} required />
              </div>
              <div>
                <label className="text-sm font-semibold">Telefono</label>
                <input className="input mt-1" value={form.phone} onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))} required />
              </div>
              <div>
                <label className="text-sm font-semibold">Correo</label>
                <input className="input mt-1" type="email" value={form.email} onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))} />
              </div>
              <div>
                <label className="text-sm font-semibold">NIT</label>
                <input className="input mt-1" value={form.nit} onChange={(e) => setForm((prev) => ({ ...prev, nit: e.target.value }))} />
              </div>
            </div>
            <div>
              <label className="text-sm font-semibold">Direccion</label>
              <input className="input mt-1" value={form.address} onChange={(e) => setForm((prev) => ({ ...prev, address: e.target.value }))} />
            </div>
            <div>
              <label className="text-sm font-semibold">Observaciones</label>
              <textarea className="input mt-1 min-h-24" value={form.notes} onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))} />
            </div>
            <div className="flex gap-2 justify-end">
              <button type="button" className="btn-secondary" onClick={() => setOpenCreate(false)}>
                Cancelar
              </button>
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? "Guardando..." : "Guardar cliente"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

import { useEffect, useState } from "react";
import { api } from "../services/api";

interface UserRow {
  id: string;
  fullName: string;
  email: string;
  role: "BUSINESS_ADMIN" | "EMPLOYEE";
  isActive: boolean;
}

interface FormState {
  fullName: string;
  email: string;
  password: string;
  role: "BUSINESS_ADMIN" | "EMPLOYEE";
}

const initialForm: FormState = {
  fullName: "",
  email: "",
  password: "",
  role: "EMPLOYEE"
};

export function UsersPage() {
  const [rows, setRows] = useState<UserRow[]>([]);
  const [form, setForm] = useState<FormState>(initialForm);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState("");

  async function loadUsers() {
    const res = await api.get("/users");
    setRows(res.data);
  }

  useEffect(() => {
    loadUsers().catch(() => {
      setFeedback("Solo el administrador del taller puede gestionar usuarios.");
    });
  }, []);

  async function createUser(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback("");

    try {
      await api.post("/users", form);
      setForm(initialForm);
      setFeedback("Usuario creado correctamente.");
      await loadUsers();
    } catch (err: any) {
      setFeedback(err?.response?.data?.message || "No se pudo crear el usuario.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleUser(user: UserRow) {
    try {
      await api.patch(`/users/${user.id}`, { isActive: !user.isActive });
      await loadUsers();
    } catch (err: any) {
      setFeedback(err?.response?.data?.message || "No se pudo actualizar el usuario.");
    }
  }

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <h2 className="text-lg font-bold">Usuarios</h2>
      </div>

      {feedback && <div className="card p-3 text-sm text-blue-800 bg-blue-50 border-blue-100">{feedback}</div>}

      <form className="card p-4 grid grid-cols-1 md:grid-cols-5 gap-2" onSubmit={createUser}>
        <input className="input" placeholder="Nombre" value={form.fullName} onChange={(e) => setForm((prev) => ({ ...prev, fullName: e.target.value }))} required />
        <input className="input" placeholder="Correo" type="email" value={form.email} onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))} required />
        <input className="input" placeholder="Password" type="password" value={form.password} onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))} required />
        <select className="input" value={form.role} onChange={(e) => setForm((prev) => ({ ...prev, role: e.target.value as FormState["role"] }))}>
          <option value="EMPLOYEE">Empleado</option>
          <option value="BUSINESS_ADMIN">Administrador</option>
        </select>
        <button className="btn-primary" disabled={saving}>{saving ? "Guardando..." : "Crear usuario"}</button>
      </form>

      <div className="table-wrap">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="text-left p-3">Nombre</th>
              <th className="text-left p-3">Correo</th>
              <th className="text-left p-3">Rol</th>
              <th className="text-left p-3">Estado</th>
              <th className="text-left p-3">Accion</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-t border-slate-100">
                <td className="p-3 font-medium">{row.fullName}</td>
                <td className="p-3">{row.email}</td>
                <td className="p-3">{row.role}</td>
                <td className="p-3">
                  <span className={`px-2 py-1 rounded-full text-xs ${row.isActive ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                    {row.isActive ? "Activo" : "Inactivo"}
                  </span>
                </td>
                <td className="p-3">
                  <button className="btn-secondary" onClick={() => toggleUser(row)}>
                    {row.isActive ? "Desactivar" : "Activar"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

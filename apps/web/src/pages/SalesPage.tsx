import { useEffect, useMemo, useState } from "react";
import { api } from "../services/api";

interface SaleRow {
  id: string;
  soldAt: string;
  total: string;
  invoice: {
    invoiceNumber: string;
    status: "PAID" | "PENDING" | "CANCELED";
    paymentMethod: string;
    customer?: { fullName: string };
    vehicle?: { plate: string };
    user?: { fullName: string };
  };
}

export function SalesPage() {
  const [rows, setRows] = useState<SaleRow[]>([]);
  const [search, setSearch] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [status, setStatus] = useState("");

  async function loadSales() {
    const res = await api.get("/sales", {
      params: {
        search: search || undefined,
        paymentMethod: paymentMethod || undefined,
        status: status || undefined
      }
    });
    setRows(res.data);
  }

  useEffect(() => {
    loadSales();
  }, [search, paymentMethod, status]);

  const totalAmount = useMemo(() => rows.reduce((acc, row) => acc + Number(row.total || 0), 0), [rows]);

  return (
    <div className="space-y-4">
      <div className="card p-4 flex flex-col gap-3">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
          <h2 className="text-lg font-bold">Ventas</h2>
          <p className="text-sm text-slate-500">Total listado: Q {totalAmount.toFixed(2)}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          <input
            className="input"
            placeholder="Buscar por factura o cliente"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select className="input" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
            <option value="">Forma de pago (todas)</option>
            <option value="CASH">Efectivo</option>
            <option value="CARD">Tarjeta</option>
            <option value="TRANSFER">Transferencia</option>
            <option value="CREDIT">Credito</option>
            <option value="OTHER">Otro</option>
          </select>
          <select className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">Estado (todos)</option>
            <option value="PAID">Pagada</option>
            <option value="PENDING">Pendiente</option>
            <option value="CANCELED">Anulada</option>
          </select>
        </div>
      </div>

      <div className="table-wrap">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="text-left p-3">Fecha</th>
              <th className="text-left p-3">Factura</th>
              <th className="text-left p-3">Cliente</th>
              <th className="text-left p-3">Vehiculo</th>
              <th className="text-left p-3">Total</th>
              <th className="text-left p-3">Pago</th>
              <th className="text-left p-3">Usuario</th>
              <th className="text-left p-3">Estado</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-t border-slate-100">
                <td className="p-3">{new Date(row.soldAt).toLocaleDateString()}</td>
                <td className="p-3 font-medium">{row.invoice?.invoiceNumber}</td>
                <td className="p-3">{row.invoice?.customer?.fullName || "-"}</td>
                <td className="p-3">{row.invoice?.vehicle?.plate || "-"}</td>
                <td className="p-3">Q {row.total}</td>
                <td className="p-3">{row.invoice?.paymentMethod}</td>
                <td className="p-3">{row.invoice?.user?.fullName || "-"}</td>
                <td className="p-3">
                  <span className={`px-2 py-1 rounded-full text-xs ${row.invoice?.status === "PAID" ? "bg-green-100 text-green-700" : row.invoice?.status === "PENDING" ? "bg-amber-100 text-amber-700" : "bg-red-100 text-red-700"}`}>
                    {row.invoice?.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

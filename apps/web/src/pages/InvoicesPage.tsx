import { useEffect, useState } from "react";
import { api } from "../services/api";

interface Invoice {
  id: string;
  invoiceNumber: string;
  issuedAt: string;
  total: string;
  status: "PAID" | "PENDING" | "CANCELED";
  paymentMethod: string;
  customer: { fullName: string };
}

export function InvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);

  useEffect(() => {
    api.get("/invoices").then((res) => setInvoices(res.data));
  }, []);

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <h2 className="text-lg font-bold">Facturación</h2>
      </div>

      <div className="table-wrap">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="text-left p-3">Factura</th>
              <th className="text-left p-3">Fecha</th>
              <th className="text-left p-3">Cliente</th>
              <th className="text-left p-3">Total</th>
              <th className="text-left p-3">Pago</th>
              <th className="text-left p-3">Estado</th>
            </tr>
          </thead>
          <tbody>
            {invoices.map((inv) => (
              <tr key={inv.id} className="border-t border-slate-100">
                <td className="p-3 font-medium">{inv.invoiceNumber}</td>
                <td className="p-3">{new Date(inv.issuedAt).toLocaleDateString()}</td>
                <td className="p-3">{inv.customer?.fullName}</td>
                <td className="p-3">Q {inv.total}</td>
                <td className="p-3">{inv.paymentMethod}</td>
                <td className="p-3">
                  <span
                    className={`px-2 py-1 rounded-full text-xs ${
                      inv.status === "PAID"
                        ? "bg-green-100 text-green-700"
                        : inv.status === "PENDING"
                          ? "bg-amber-100 text-amber-700"
                          : "bg-red-100 text-red-700"
                    }`}
                  >
                    {inv.status}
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


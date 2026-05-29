import { ChangeEvent, useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";
import { api } from "../services/api";

interface Product {
  id: string;
  internalCode: string;
  name: string;
  stockCurrent: number;
  stockMin: number;
  salePrice: string;
}

interface ProductForm {
  internalCode: string;
  name: string;
  brand: string;
  description: string;
  purchasePrice: string;
  salePrice: string;
  stockCurrent: string;
  stockMin: string;
  stockMax: string;
  unitMeasure: string;
}

type ImportRow = {
  codigo: string;
  nombre: string;
  categoria?: string;
  marca?: string;
  descripcion?: string;
  precio_compra: number;
  precio_venta: number;
  stock_actual: number;
  stock_minimo: number;
  stock_maximo?: number;
  proveedor?: string;
};

const initialForm: ProductForm = {
  internalCode: "",
  name: "",
  brand: "",
  description: "",
  purchasePrice: "0",
  salePrice: "0",
  stockCurrent: "0",
  stockMin: "0",
  stockMax: "",
  unitMeasure: "unidad"
};

function normalizeKey(value: string) {
  return value
    .toLowerCase()
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, "_");
}

function toNumber(value: unknown) {
  if (value === null || value === undefined || value === "") {
    return 0;
  }

  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
}

export function InventoryPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [openCreate, setOpenCreate] = useState(false);
  const [form, setForm] = useState<ProductForm>(initialForm);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState("");

  const [openImport, setOpenImport] = useState(false);
  const [importRows, setImportRows] = useState<ImportRow[]>([]);
  const [importErrors, setImportErrors] = useState<Array<{ row: number; message: string }>>([]);
  const [importSummary, setImportSummary] = useState<{ totalRows: number; validRows: number } | null>(null);
  const [committing, setCommitting] = useState(false);

  async function loadProducts() {
    const res = await api.get("/products");
    setProducts(res.data);
  }

  useEffect(() => {
    loadProducts();
  }, []);

  async function createProduct(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback("");

    try {
      await api.post("/products", {
        internalCode: form.internalCode,
        name: form.name,
        brand: form.brand || undefined,
        description: form.description || undefined,
        purchasePrice: Number(form.purchasePrice),
        salePrice: Number(form.salePrice),
        stockCurrent: Number(form.stockCurrent),
        stockMin: Number(form.stockMin),
        stockMax: form.stockMax ? Number(form.stockMax) : undefined,
        unitMeasure: form.unitMeasure
      });

      setForm(initialForm);
      setOpenCreate(false);
      setFeedback("Producto creado correctamente.");
      await loadProducts();
    } catch (err: any) {
      setFeedback(err?.response?.data?.message || "No se pudo crear el producto.");
    } finally {
      setSaving(false);
    }
  }

  async function onFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setFeedback("");
    setImportRows([]);
    setImportErrors([]);
    setImportSummary(null);

    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: "array" });
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet, { defval: "" });

      const mappedRows: ImportRow[] = rawRows.map((raw) => {
        const normalized: Record<string, unknown> = {};

        Object.entries(raw).forEach(([key, value]) => {
          normalized[normalizeKey(key)] = value;
        });

        return {
          codigo: String(normalized.codigo ?? "").trim(),
          nombre: String(normalized.nombre ?? "").trim(),
          categoria: String(normalized.categoria ?? "").trim() || undefined,
          marca: String(normalized.marca ?? "").trim() || undefined,
          descripcion: String(normalized.descripcion ?? "").trim() || undefined,
          precio_compra: toNumber(normalized.precio_compra),
          precio_venta: toNumber(normalized.precio_venta),
          stock_actual: Math.trunc(toNumber(normalized.stock_actual)),
          stock_minimo: Math.trunc(toNumber(normalized.stock_minimo)),
          stock_maximo: normalized.stock_maximo === "" ? undefined : Math.trunc(toNumber(normalized.stock_maximo)),
          proveedor: String(normalized.proveedor ?? "").trim() || undefined
        };
      });

      const preview = await api.post("/imports/products/preview", { rows: mappedRows });
      setImportRows(mappedRows);
      setImportErrors(preview.data.errors || []);
      setImportSummary({
        totalRows: preview.data.totalRows,
        validRows: preview.data.validRows
      });
    } catch {
      setFeedback("No se pudo leer el archivo. Usa una plantilla Excel valida (.xlsx).");
    }
  }

  async function commitImport() {
    if (!importRows.length) {
      setFeedback("No hay filas para importar.");
      return;
    }

    setCommitting(true);
    setFeedback("");

    try {
      const res = await api.post("/imports/products/commit", { rows: importRows });
      setFeedback(`Importacion completada: ${res.data.created} creados, ${res.data.updated} actualizados.`);
      setOpenImport(false);
      setImportRows([]);
      setImportErrors([]);
      setImportSummary(null);
      await loadProducts();
    } catch (err: any) {
      setFeedback(err?.response?.data?.message || "No se pudo completar la importacion.");
    } finally {
      setCommitting(false);
    }
  }

  const sampleRows = useMemo(() => importRows.slice(0, 8), [importRows]);

  return (
    <div className="space-y-4">
      <div className="card p-4 flex flex-col md:flex-row md:items-center gap-3 md:justify-between">
        <h2 className="text-lg font-bold">Inventario</h2>
        <div className="flex gap-2">
          <button className="btn-secondary" onClick={() => setOpenImport(true)}>
            Importar Excel
          </button>
          <button className="btn-primary" onClick={() => setOpenCreate(true)}>
            Nuevo producto
          </button>
        </div>
      </div>

      {feedback && <div className="card p-3 text-sm text-blue-800 bg-blue-50 border-blue-100">{feedback}</div>}

      <div className="table-wrap">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="text-left p-3">Codigo</th>
              <th className="text-left p-3">Producto</th>
              <th className="text-left p-3">Stock</th>
              <th className="text-left p-3">Minimo</th>
              <th className="text-left p-3">Precio venta</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id} className="border-t border-slate-100">
                <td className="p-3">{p.internalCode}</td>
                <td className="p-3 font-medium">{p.name}</td>
                <td className="p-3">
                  <span className={p.stockCurrent <= p.stockMin ? "text-amber-600 font-semibold" : ""}>{p.stockCurrent}</span>
                </td>
                <td className="p-3">{p.stockMin}</td>
                <td className="p-3">Q {p.salePrice}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {openCreate && (
        <div className="fixed inset-0 bg-slate-900/35 p-4 flex items-center justify-center z-50">
          <form className="card w-full max-w-3xl p-5 space-y-4" onSubmit={createProduct}>
            <h3 className="text-lg font-bold">Crear producto</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-semibold">Codigo interno</label>
                <input className="input mt-1" value={form.internalCode} onChange={(e) => setForm((prev) => ({ ...prev, internalCode: e.target.value }))} required />
              </div>
              <div>
                <label className="text-sm font-semibold">Nombre</label>
                <input className="input mt-1" value={form.name} onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))} required />
              </div>
              <div>
                <label className="text-sm font-semibold">Marca</label>
                <input className="input mt-1" value={form.brand} onChange={(e) => setForm((prev) => ({ ...prev, brand: e.target.value }))} />
              </div>
              <div>
                <label className="text-sm font-semibold">Unidad de medida</label>
                <input className="input mt-1" value={form.unitMeasure} onChange={(e) => setForm((prev) => ({ ...prev, unitMeasure: e.target.value }))} />
              </div>
              <div>
                <label className="text-sm font-semibold">Precio compra</label>
                <input className="input mt-1" type="number" min="0" step="0.01" value={form.purchasePrice} onChange={(e) => setForm((prev) => ({ ...prev, purchasePrice: e.target.value }))} required />
              </div>
              <div>
                <label className="text-sm font-semibold">Precio venta</label>
                <input className="input mt-1" type="number" min="0" step="0.01" value={form.salePrice} onChange={(e) => setForm((prev) => ({ ...prev, salePrice: e.target.value }))} required />
              </div>
              <div>
                <label className="text-sm font-semibold">Stock actual</label>
                <input className="input mt-1" type="number" min="0" value={form.stockCurrent} onChange={(e) => setForm((prev) => ({ ...prev, stockCurrent: e.target.value }))} required />
              </div>
              <div>
                <label className="text-sm font-semibold">Stock minimo</label>
                <input className="input mt-1" type="number" min="0" value={form.stockMin} onChange={(e) => setForm((prev) => ({ ...prev, stockMin: e.target.value }))} required />
              </div>
              <div>
                <label className="text-sm font-semibold">Stock maximo</label>
                <input className="input mt-1" type="number" min="0" value={form.stockMax} onChange={(e) => setForm((prev) => ({ ...prev, stockMax: e.target.value }))} />
              </div>
            </div>

            <div>
              <label className="text-sm font-semibold">Descripcion</label>
              <textarea className="input mt-1 min-h-24" value={form.description} onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))} />
            </div>

            <div className="flex gap-2 justify-end">
              <button type="button" className="btn-secondary" onClick={() => setOpenCreate(false)}>
                Cancelar
              </button>
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? "Guardando..." : "Guardar producto"}
              </button>
            </div>
          </form>
        </div>
      )}

      {openImport && (
        <div className="fixed inset-0 bg-slate-900/35 p-4 flex items-center justify-center z-50">
          <div className="card w-full max-w-5xl p-5 space-y-4 max-h-[90vh] overflow-auto">
            <h3 className="text-lg font-bold">Importar inventario desde Excel</h3>

            <div className="text-sm text-slate-600">
              Columnas esperadas: codigo, nombre, categoria, marca, descripcion, precio_compra, precio_venta, stock_actual, stock_minimo, stock_maximo, proveedor.
            </div>

            <input type="file" accept=".xlsx,.xls,.csv" onChange={onFileChange} className="input" />

            {importSummary && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="card p-3">
                  <p className="text-sm text-slate-500">Filas detectadas</p>
                  <p className="text-xl font-bold">{importSummary.totalRows}</p>
                </div>
                <div className="card p-3">
                  <p className="text-sm text-slate-500">Filas validas</p>
                  <p className="text-xl font-bold text-green-700">{importSummary.validRows}</p>
                </div>
              </div>
            )}

            {importErrors.length > 0 && (
              <div className="card p-3 bg-amber-50 border-amber-100">
                <p className="text-sm font-semibold text-amber-700 mb-2">Filas con observaciones</p>
                <ul className="text-sm text-amber-700 space-y-1">
                  {importErrors.slice(0, 8).map((err) => (
                    <li key={`${err.row}-${err.message}`}>Fila {err.row}: {err.message}</li>
                  ))}
                </ul>
              </div>
            )}

            {sampleRows.length > 0 && (
              <div className="table-wrap">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="text-left p-2">Codigo</th>
                      <th className="text-left p-2">Nombre</th>
                      <th className="text-left p-2">Marca</th>
                      <th className="text-left p-2">Compra</th>
                      <th className="text-left p-2">Venta</th>
                      <th className="text-left p-2">Stock</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sampleRows.map((row, idx) => (
                      <tr key={`${row.codigo}-${idx}`} className="border-t border-slate-100">
                        <td className="p-2">{row.codigo}</td>
                        <td className="p-2">{row.nombre}</td>
                        <td className="p-2">{row.marca || "-"}</td>
                        <td className="p-2">{row.precio_compra}</td>
                        <td className="p-2">{row.precio_venta}</td>
                        <td className="p-2">{row.stock_actual}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="flex gap-2 justify-end">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setOpenImport(false);
                  setImportRows([]);
                  setImportErrors([]);
                  setImportSummary(null);
                }}
              >
                Cerrar
              </button>
              <button type="button" className="btn-primary" disabled={committing || importRows.length === 0} onClick={commitImport}>
                {committing ? "Importando..." : "Guardar importacion"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

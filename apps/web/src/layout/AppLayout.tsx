import { Link, NavLink, Outlet } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  Car,
  Boxes,
  Receipt,
  ShoppingCart,
  Wrench,
  ChartColumn,
  Shield,
  CreditCard,
  LogOut
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const links = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/clientes", label: "Clientes", icon: Users },
  { to: "/vehiculos", label: "Vehiculos", icon: Car },
  { to: "/inventario", label: "Inventario", icon: Boxes },
  { to: "/facturacion", label: "Facturacion", icon: Receipt },
  { to: "/ventas", label: "Ventas", icon: ShoppingCart },
  { to: "/servicios", label: "Servicios", icon: Wrench },
  { to: "/reportes", label: "Reportes", icon: ChartColumn },
  { to: "/usuarios", label: "Usuarios", icon: Shield },
  { to: "/suscripcion", label: "Suscripcion", icon: CreditCard }
];

export function AppLayout() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="bg-[#0f2a4d] text-white p-5">
        <Link to="/" className="block text-xl font-bold tracking-wide mb-8">
          Taller SaaS
        </Link>

        <p className="text-xs text-blue-100 mb-4">{user?.businessName || "Super Administracion"}</p>

        <nav className="space-y-2">
          {links.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition ${
                    isActive ? "bg-blue-700 text-white" : "text-blue-100 hover:bg-blue-800"
                  }`
                }
              >
                <Icon size={16} />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <button onClick={logout} className="mt-10 flex items-center gap-2 text-sm text-blue-100 hover:text-white">
          <LogOut size={16} />
          Cerrar sesion
        </button>
      </aside>

      <main className="p-4 md:p-8">
        <header className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Panel de Gestion</h1>
            <p className="text-sm text-slate-500">Control completo de taller, inventario y facturacion</p>
          </div>
          <div className="rounded-xl bg-white border border-slate-100 px-4 py-2 text-sm">
            {user?.fullName} · {user?.role}
          </div>
        </header>

        <Outlet />
      </main>
    </div>
  );
}

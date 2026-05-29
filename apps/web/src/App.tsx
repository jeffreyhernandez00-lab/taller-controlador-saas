import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import { LoginPage } from "./pages/LoginPage";
import { AppLayout } from "./layout/AppLayout";
import { DashboardPage } from "./pages/DashboardPage";
import { CustomersPage } from "./pages/CustomersPage";
import { VehiclesPage } from "./pages/VehiclesPage";
import { InventoryPage } from "./pages/InventoryPage";
import { InvoicesPage } from "./pages/InvoicesPage";
import { SalesPage } from "./pages/SalesPage";
import { ServicesPage } from "./pages/ServicesPage";
import { ReportsPage } from "./pages/ReportsPage";
import { UsersPage } from "./pages/UsersPage";
import { SubscriptionPage } from "./pages/SubscriptionPage";
import { PlaceholderPage } from "./pages/placeholders/PlaceholderPage";

function Protected({ children }: { children: JSX.Element }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="p-10">Cargando sesion...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/"
        element={
          <Protected>
            <AppLayout />
          </Protected>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="clientes" element={<CustomersPage />} />
        <Route path="vehiculos" element={<VehiclesPage />} />
        <Route path="inventario" element={<InventoryPage />} />
        <Route path="facturacion" element={<InvoicesPage />} />
        <Route path="ventas" element={<SalesPage />} />
        <Route path="servicios" element={<ServicesPage />} />
        <Route path="reportes" element={<ReportsPage />} />
        <Route path="usuarios" element={<UsersPage />} />
        <Route path="suscripcion" element={<SubscriptionPage />} />
        <Route path="super-admin" element={<PlaceholderPage title="Panel Super Administrador" />} />
        <Route path="bloqueado" element={<PlaceholderPage title="Cuenta Bloqueada" />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

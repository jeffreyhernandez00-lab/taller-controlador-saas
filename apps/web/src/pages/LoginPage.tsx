import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("admin@tallerdemo.com");
  const [password, setPassword] = useState("AdminDemo123*");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email, password);
      navigate("/");
    } catch {
      setError("Credenciales inválidas o cuenta bloqueada.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen grid place-items-center p-4">
      <form onSubmit={onSubmit} className="w-full max-w-md card p-8">
        <h1 className="text-2xl font-bold text-slate-800">Ingresar al sistema</h1>
        <p className="text-slate-500 text-sm mt-1 mb-6">Plataforma SaaS para talleres automotrices</p>

        <label className="text-sm font-semibold">Correo</label>
        <input className="input mt-1 mb-4" value={email} onChange={(e) => setEmail(e.target.value)} />

        <label className="text-sm font-semibold">Contraseña</label>
        <input className="input mt-1" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />

        {error && <p className="text-sm text-red-600 mt-3">{error}</p>}

        <button className="btn-primary w-full mt-6" disabled={loading}>
          {loading ? "Ingresando..." : "Iniciar sesión"}
        </button>
      </form>
    </div>
  );
}


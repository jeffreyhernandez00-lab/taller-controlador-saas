export function PlaceholderPage({ title }: { title: string }) {
  return (
    <section className="card p-6">
      <h2 className="text-lg font-bold">{title}</h2>
      <p className="text-sm text-slate-500 mt-2">
        Esta pantalla ya está prevista en la arquitectura SaaS y queda preparada para extenderse en el siguiente módulo.
      </p>
    </section>
  );
}


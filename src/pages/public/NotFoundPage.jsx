import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Home, Store } from 'lucide-react';

export default function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-12 text-vendix-ink">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-vendix-brand/10 text-vendix-brand">
          <Store size={28} />
        </div>

        <p className="mt-5 text-xs font-extrabold uppercase tracking-widest text-vendix-brand">
          Erreur 404
        </p>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">
          Page introuvable
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          L&apos;adresse demandée n&apos;existe pas ou a été déplacée. Vérifiez le lien ou revenez à l&apos;accueil.
        </p>

        <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 active:scale-95"
          >
            <ArrowLeft size={15} />
            <span>Page précédente</span>
          </button>

          <Link
            to="/"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-vendix-brand px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:opacity-95 active:scale-95"
          >
            <Home size={15} />
            <span>Retour à l&apos;accueil</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

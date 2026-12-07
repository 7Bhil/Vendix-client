import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';

export default function LegalPage() {
  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-3xl space-y-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-vendix-brand text-white">
              <ShieldCheck size={18} />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-slate-900">
                Conditions d&apos;utilisation &amp; Confidentialité
              </h1>
              <p className="text-xs text-slate-500">Vendix Bénin — Mise à jour : v0.1.1</p>
            </div>
          </div>

          <Link
            to="/signup"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft size={14} />
            <span>Retour</span>
          </Link>
        </div>

        <div className="space-y-5 text-sm leading-relaxed text-slate-700">
          <section className="space-y-1.5">
            <h2 className="text-base font-bold text-slate-900">1. Objet du service</h2>
            <p>
              Vendix est une plateforme de gestion commerciale et de vitrine en ligne destinée aux commerçants. Elle permet de gérer un catalogue produits, un stock, des ventes, des clients, des dépenses et de partager une boutique publique reliée à WhatsApp.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-bold text-slate-900">2. Responsabilité du commerçant</h2>
            <p>
              Le commerçant est seul responsable de l&apos;exactitude des informations publiées dans sa boutique (prix, disponibilités, photos, descriptions) ainsi que du respect de ses engagements de livraison et de vente envers ses clients.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-bold text-slate-900">3. Modération et suspension</h2>
            <p>
              Vendix se réserve le droit d&apos;avertir ou de suspendre temporairement ou définitivement toute boutique faisant l&apos;objet de signalements avérés de fraude, de contrefaçon ou de comportement abusif envers les clients.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-bold text-slate-900">4. Données personnelles et confidentialité</h2>
            <p>
              Les données collectées (numéro de téléphone, nom de boutique, catalogue, ventes) sont utilisées exclusivement pour le fonctionnement de votre espace marchand. Vos mots de passe sont chiffrés et ne sont jamais partagés ni revendus à des tiers.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-bold text-slate-900">5. Support et contact</h2>
            <p>
              Pour toute question, demande de suppression de compte ou réinitialisation d&apos;accès, vous pouvez contacter l&apos;administration Vendix par email à{' '}
              <a href="mailto:Bhildollars@gmail.com" className="font-semibold text-vendix-brand underline">
                Bhildollars@gmail.com
              </a>{' '}
              ou sur WhatsApp au <strong>+229 01 44 24 29 64</strong>.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

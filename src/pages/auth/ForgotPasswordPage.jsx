import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, MessageCircle, ArrowLeft, Send } from 'lucide-react';
import AuthLayout from '../../components/auth/AuthLayout.jsx';

const ADMIN_WHATSAPP = '2290144242964';
const ADMIN_EMAIL = 'Bhildollars@gmail.com';

export default function ForgotPasswordPage() {
  const [channel, setChannel] = useState('whatsapp');
  const [contact, setContact] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();
    const cleanContact = contact.trim();
    const cleanMessage =
      message.trim() || 'Bonjour, j’ai oublié mon mot de passe Vendix et je souhaite le réinitialiser.';

    const fullBody = `Demande de réinitialisation de mot de passe Vendix\n\nCoordonnées : ${cleanContact}\nMessage : ${cleanMessage}`;

    if (channel === 'whatsapp') {
      const url = `https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent(fullBody)}`;
      window.open(url, '_blank', 'noopener,noreferrer');
    } else {
      const subject = 'Vendix — Demande de réinitialisation de mot de passe';
      const url = `mailto:${ADMIN_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(fullBody)}`;
      window.location.href = url;
    }
  };

  return (
    <AuthLayout
      title="Mot de passe oublié"
      subtitle="Contactez l'administrateur Vendix par WhatsApp ou par email pour réinitialiser votre accès."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
            Choisir le moyen de contact
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setChannel('whatsapp')}
              className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                channel === 'whatsapp'
                  ? 'border-vendix-brand bg-vendix-brand/10 text-vendix-brand'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <MessageCircle size={16} />
              <span>WhatsApp</span>
            </button>

            <button
              type="button"
              onClick={() => setChannel('email')}
              className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                channel === 'email'
                  ? 'border-vendix-brand bg-vendix-brand/10 text-vendix-brand'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Mail size={16} />
              <span>Email</span>
            </button>
          </div>
        </div>

        <div>
          <label
            htmlFor="recovery-contact"
            className="mb-1.5 block text-xs font-bold text-slate-700"
          >
            Votre numéro de téléphone ou nom de boutique
          </label>
          <input
            id="recovery-contact"
            type="text"
            required
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            placeholder="Ex : 0197000001 — Boutique Dantokpa"
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-vendix-brand focus:ring-2 focus:ring-vendix-brand/15"
          />
        </div>

        <div>
          <label
            htmlFor="recovery-message"
            className="mb-1.5 block text-xs font-bold text-slate-700"
          >
            Votre message
          </label>
          <textarea
            id="recovery-message"
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Expliquez brièvement votre demande..."
            className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900 outline-none focus:border-vendix-brand focus:ring-2 focus:ring-vendix-brand/15"
          />
        </div>

        <button
          type="submit"
          disabled={!contact.trim()}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-vendix-brand px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:opacity-95 disabled:opacity-50"
        >
          <Send size={15} />
          <span>
            {channel === 'whatsapp'
              ? 'Envoyer via WhatsApp'
              : 'Envoyer par Email'}
          </span>
        </button>

        <div className="pt-2 text-center">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-vendix-brand"
          >
            <ArrowLeft size={14} />
            <span>Retour à la connexion</span>
          </Link>
        </div>
      </form>
    </AuthLayout>
  );
}

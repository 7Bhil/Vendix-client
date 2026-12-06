import { useEffect, useRef, useState } from 'react';
import {
  User,
  Store,
  Phone,
  ImagePlus,
  Share2,
  Check,
  Smartphone,
  Settings,
  ExternalLink,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { commerceService } from '../../api/services.js';

const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '');

export default function ProfilePage() {
  const { user } = useAuth();
  const toast = useToast();
  const logoInputRef = useRef(null);
  const [commerce, setCommerce] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState(null);

  const isIos =
    typeof navigator !== 'undefined' &&
    /iphone|ipad|ipod/i.test(navigator.userAgent);

  useEffect(() => {
    commerceService
      .getCommerce()
      .then((res) => {
        const data = res?.commerce ?? res?.data ?? res;
        if (data) setCommerce(data);
      })
      .catch(() => {});

    const onBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  const shopName = commerce?.name || user?.shopName || 'Ma boutique Vendix';
  const shopSlug = commerce?.slug || user?.slug || '';
  const logoUrl = commerce?.logoUrl || commerce?.logo_url || commerce?.logo || '';
  const shareUrl = shopSlug ? `${API_BASE}/public/og/shop/${shopSlug}` : '';
  const publicUrl =
    typeof window !== 'undefined' && shopSlug
      ? `${window.location.origin}/boutique/${shopSlug}`
      : '';

  async function handleLogoChange(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      setUploading(true);
      const res = await commerceService.uploadLogo(file);
      if (!res?.logoUrl) {
        throw new Error("Impossible d'enregistrer le logo.");
      }
      setCommerce((prev) => ({ ...(prev || {}), logoUrl: res.logoUrl }));
      toast.success('Logo mis à jour avec succès.');
    } catch (err) {
      toast.error(err?.message || 'Erreur lors de la mise à jour du logo.');
    } finally {
      setUploading(false);
    }
  }

  async function handleCopyShareLink() {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignoré
    }
  }

  async function handleInstallPwa() {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5 px-4 py-5 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Mon Profil</h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            Identité de votre compte, logo et lien de partage de votre boutique.
          </p>
        </div>
        <Link
          to="/app/settings"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
        >
          <Settings size={14} />
          <span>Paramètres boutique</span>
        </Link>
      </div>

      {/* Identité + Logo */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="flex flex-col items-center gap-2">
            <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
              {logoUrl ? (
                <img src={logoUrl} alt={shopName} className="h-full w-full object-cover" />
              ) : (
                <Store size={28} className="text-slate-400" />
              )}
            </div>
            <input
              ref={logoInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleLogoChange}
              className="sr-only"
            />
            <button
              type="button"
              onClick={() => logoInputRef.current?.click()}
              disabled={uploading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
            >
              <ImagePlus size={13} />
              <span>{uploading ? 'Envoi...' : 'Changer le logo'}</span>
            </button>
          </div>

          <div className="flex-1 space-y-2">
            <h2 className="text-lg font-bold text-slate-900">{shopName}</h2>
            <div className="flex flex-wrap gap-3 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <Phone size={13} className="text-vendix-brand" />
                {user?.phone || 'Non renseigné'}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 font-semibold text-slate-700">
                <User size={12} />
                {user?.role || 'MERCHANT'}
              </span>
            </div>

            {shareUrl && (
              <div className="pt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-vendix-brand px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:opacity-95"
                >
                  {copied ? <Check size={14} /> : <Share2 size={14} />}
                  <span>{copied ? 'Lien copié !' : 'Copier le lien de partage (WhatsApp)'}</span>
                </button>
                {publicUrl && (
                  <a
                    href={publicUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    <ExternalLink size={14} />
                    <span>Voir ma boutique</span>
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Installation Application (PWA) & Notifications */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
        <div className="flex items-center gap-2">
          <Smartphone size={18} className="text-vendix-brand" />
          <h3 className="text-sm font-bold text-slate-900">
            Installer Vendix sur votre téléphone
          </h3>
        </div>

        {deferredPrompt ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-600">
              Ajoutez Vendix à votre écran d&apos;accueil pour un accès rapide et recevoir les notifications.
            </p>
            <button
              type="button"
              onClick={handleInstallPwa}
              className="rounded-xl bg-vendix-brand px-4 py-2 text-xs font-bold text-white"
            >
              Installer en 1 clic
            </button>
          </div>
        ) : isIos ? (
          <div className="rounded-xl bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-700">
            <p className="font-bold text-slate-900">Sur iPhone (Safari) :</p>
            <p className="mt-1">
              1. Appuyez sur le bouton <strong>Partager</strong> en bas de Safari.
            </p>
            <p>
              2. Choisissez <strong>Sur l&apos;écran d&apos;accueil</strong> puis confirmez pour installer Vendix et activer les alertes.
            </p>
          </div>
        ) : (
          <p className="text-xs text-slate-500">
            Utilisez le menu de votre navigateur (<strong>Installer l&apos;application</strong> ou <strong>Ajouter à l&apos;écran d&apos;accueil</strong>) pour installer Vendix sur votre appareil.
          </p>
        )}
      </div>
    </div>
  );
}

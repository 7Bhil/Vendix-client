import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Edit3, AlertTriangle, Package, Eye, Share2, Check } from 'lucide-react';

const formatPrice = (price) =>
  new Intl.NumberFormat('fr-FR').format(Number(price) || 0) + ' FCFA';

function getShopSlug() {
  try {
    const raw = localStorage.getItem('vendix_shop_settings');
    if (!raw) return '';
    return JSON.parse(raw)?.slug || '';
  } catch {
    return '';
  }
}

export default function ProductCard({ product }) {
  const navigate = useNavigate();
  const [sharedFeedback, setSharedFeedback] = useState(false);

  const currentStock = Number(product.currentStock) || 0;
  const alertThreshold = Number(product.alertThreshold) || 0;
  const costPrice = Number(product.costPrice) || 0;
  const salePrice = Number(product.salePrice) || 0;
  const viewsCount = Number(product.views_count ?? product.viewsCount ?? 0);
  const imageUrl = product.imageUrl || product.image_url || '';

  const getStockBadge = () => {
    if (currentStock <= 0) {
      return {
        label: 'Rupture',
        classes: 'bg-red-50 text-red-700 border-red-200',
      };
    }
    if (currentStock <= alertThreshold) {
      return {
        label: 'Stock faible',
        classes: 'bg-amber-50 text-amber-700 border-amber-200',
      };
    }
    return {
      label: 'En stock',
      classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    };
  };

  const handleShareProduct = async () => {
    const slug = getShopSlug();
    const apiBase = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '');
    const productUrl = slug
      ? `${apiBase}/public/og/shop/${slug}/product/${product.id}`
      : '';
    const shareText = `${product.name} — ${formatPrice(salePrice)}${
      productUrl ? `\nVoir l'article : ${productUrl}` : ''
    }${!productUrl && imageUrl ? `\nPhoto : ${imageUrl}` : ''}`;

    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        const shareData = {
          title: product.name,
          text: shareText,
          ...(productUrl ? { url: productUrl } : {}),
        };

        if (imageUrl && navigator.canShare) {
          try {
            const response = await fetch(imageUrl);
            const blob = await response.blob();
            const ext = blob.type.split('/')[1] || 'jpg';
            const file = new File([blob], `${product.name.slice(0, 30)}.${ext}`, {
              type: blob.type || 'image/jpeg',
            });
            if (navigator.canShare({ files: [file] })) {
              shareData.files = [file];
            }
          } catch {
            // Fallback sans pièce jointe si CORS bloque le fetch de l'image
          }
        }

        await navigator.share(shareData);
        setSharedFeedback(true);
        window.setTimeout(() => setSharedFeedback(false), 2000);
        return;
      }
    } catch {
      // Annulé par l'utilisateur ou non supporté -> fallback WhatsApp
    }

    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    setSharedFeedback(true);
    window.setTimeout(() => setSharedFeedback(false), 2000);
  };

  const isSellingAtLoss = salePrice < costPrice;
  const stockBadge = getStockBadge();

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:shadow-md sm:p-5">
      <div>
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            {imageUrl ? (
              <img
                src={imageUrl}
                alt={product.name}
                className="h-10 w-10 shrink-0 rounded-xl border border-slate-200 object-cover sm:h-11 sm:w-11"
              />
            ) : (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500 sm:h-11 sm:w-11">
                <Package size={18} />
              </div>
            )}
            <div className="min-w-0">
              <h2 className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                {product.name}
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-500 truncate">
                {product.categoryName || 'Alimentation générale'}
              </p>
            </div>
          </div>

          <span
            className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] sm:text-[11px] font-bold ${stockBadge.classes}`}
          >
            {stockBadge.label}
          </span>
        </div>

        <div className="mt-3 space-y-1.5 rounded-xl bg-slate-50 p-2.5 text-xs text-slate-600 sm:space-y-2 sm:p-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-slate-500 sm:text-xs">Prix vente</span>
            <span className="font-extrabold text-vendix-brand text-xs sm:text-sm">
              {formatPrice(salePrice)}
            </span>
          </div>

          <div className="flex items-center justify-between border-t border-slate-200/60 pt-1">
            <span className="text-[11px] text-slate-500 sm:text-xs">Stock dispo</span>
            <span className="font-bold text-slate-900 text-xs sm:text-sm">
              {currentStock} {product.baseUnit || 'Unité'}
            </span>
          </div>
        </div>

        {isSellingAtLoss && (
          <div className="mt-2 flex items-center gap-1 rounded-lg bg-red-50 p-1.5 text-[11px] font-semibold text-red-700">
            <AlertTriangle size={13} className="shrink-0" />
            <span>Vente à perte</span>
          </div>
        )}
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
          <Eye size={13} className="text-slate-400" />
          <span>
            {viewsCount.toLocaleString('fr-FR')} vue{viewsCount > 1 ? 's' : ''}
          </span>
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleShareProduct}
            title="Envoyer la photo et le lien de cet article à un client"
            className="flex items-center gap-1 rounded-xl border border-vendix-brand/30 bg-vendix-brand/5 px-2.5 py-1.5 text-xs font-bold text-vendix-brand transition hover:bg-vendix-brand/10 active:scale-95"
          >
            {sharedFeedback ? <Check size={13} /> : <Share2 size={13} />}
            <span>{sharedFeedback ? 'Envoyé' : 'Partager'}</span>
          </button>

          <button
            type="button"
            onClick={() => navigate(`/app/products/${product.id}/modifier`)}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 hover:text-vendix-brand active:scale-95 focus-visible:ring-2 focus-visible:ring-vendix-brand"
          >
            <Edit3 size={13} />
            <span>Modifier</span>
          </button>
        </div>
      </div>
    </div>
  );
}

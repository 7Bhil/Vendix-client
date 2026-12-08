import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Edit3,
  AlertTriangle,
  Package,
  Eye,
  Share2,
  Check,
  Boxes,
  MoreVertical,
  X,
} from 'lucide-react';

const LONG_PRESS_DURATION_MS = 420;
const MOVE_CANCEL_THRESHOLD_PX = 10;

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
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isPressing, setIsPressing] = useState(false);

  const pressTimerRef = useRef(null);
  const startPosRef = useRef({ x: 0, y: 0 });

  const currentStock = Number(product.currentStock) || 0;
  const alertThreshold = Number(product.alertThreshold) || 0;
  const costPrice = Number(product.costPrice) || 0;
  const salePrice = Number(product.salePrice) || 0;
  const viewsCount = Number(product.views_count ?? product.viewsCount ?? 0);
  const imageUrl = product.imageUrl || product.image_url || '';

  const clearPressTimer = () => {
    if (pressTimerRef.current) {
      window.clearTimeout(pressTimerRef.current);
      pressTimerRef.current = null;
    }
    setIsPressing(false);
  };

  useEffect(() => {
    return () => clearPressTimer();
  }, []);

  useEffect(() => {
    if (!isMenuOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMenuOpen]);

  const handlePointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    if (e.target.closest('button')) return;

    startPosRef.current = { x: e.clientX, y: e.clientY };
    setIsPressing(true);

    pressTimerRef.current = window.setTimeout(() => {
      setIsPressing(false);
      setIsMenuOpen(true);
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(18);
      }
    }, LONG_PRESS_DURATION_MS);
  };

  const handlePointerMove = (e) => {
    if (!pressTimerRef.current) return;
    const dx = Math.abs(e.clientX - startPosRef.current.x);
    const dy = Math.abs(e.clientY - startPosRef.current.y);
    if (dx > MOVE_CANCEL_THRESHOLD_PX || dy > MOVE_CANCEL_THRESHOLD_PX) {
      clearPressTimer();
    }
  };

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
    <>
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={clearPressTimer}
        onPointerLeave={clearPressTimer}
        onPointerCancel={clearPressTimer}
        onContextMenu={(e) => {
          e.preventDefault();
          setIsMenuOpen(true);
        }}
        className={`group select-none flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition-all duration-200 hover:shadow-md sm:p-5 ${
          isPressing ? 'scale-[0.97] ring-2 ring-vendix-brand/40 bg-slate-50/80' : 'scale-100'
        }`}
      >
        <div>
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt={product.name}
                  draggable={false}
                  className="h-11 w-11 shrink-0 rounded-xl border border-slate-200 object-cover"
                />
              ) : (
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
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

            <div className="flex items-center gap-1 shrink-0">
              <span
                className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${stockBadge.classes}`}
              >
                {stockBadge.label}
              </span>
              <button
                type="button"
                onClick={() => setIsMenuOpen(true)}
                aria-label={`Actions pour ${product.name}`}
                title="Options de l'article (ou appui long)"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <MoreVertical size={15} />
              </button>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5 text-xs">
            <span className="font-extrabold text-vendix-brand text-sm font-money">
              {formatPrice(salePrice)}
            </span>
            <span className="font-bold text-slate-700">
              {currentStock} {product.baseUnit || 'Unité'}
            </span>
          </div>

          {isSellingAtLoss && (
            <div className="mt-2 flex items-center gap-1 rounded-lg bg-red-50 p-1.5 text-[11px] font-semibold text-red-700">
              <AlertTriangle size={13} className="shrink-0" />
              <span>Vente à perte</span>
            </div>
          )}
        </div>

        <p className="mt-2.5 text-[10px] font-medium text-slate-400">
          Appui long pour plus d&apos;options
        </p>
      </div>

      {/* Menu contextuel Long-Press */}
      <AnimatePresence>
        {isMenuOpen && (
          <motion.div
            key="product-longpress-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/40 p-3 backdrop-blur-[2px] sm:items-center"
            onClick={() => setIsMenuOpen(false)}
          >
            <motion.div
              key="product-longpress-sheet"
              initial={{ opacity: 0, y: 28, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* En-tête produit */}
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-3 min-w-0">
                  {imageUrl ? (
                    <img
                      src={imageUrl}
                      alt={product.name}
                      className="h-12 w-12 shrink-0 rounded-xl border border-slate-200 object-cover"
                    />
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                      <Package size={20} />
                    </div>
                  )}
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-bold text-slate-900">
                      {product.name}
                    </h3>
                    <p className="truncate text-xs text-slate-500">
                      {product.categoryName || 'Alimentation générale'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsMenuOpen(false)}
                  aria-label="Fermer le menu"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Détails clés */}
              <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-center">
                <div>
                  <p className="text-[10px] font-medium text-slate-500">Prix vente</p>
                  <p className="mt-0.5 text-xs font-extrabold text-vendix-brand font-money">
                    {formatPrice(salePrice)}
                  </p>
                </div>
                <div className="border-x border-slate-200/70 px-1">
                  <p className="text-[10px] font-medium text-slate-500">Stock</p>
                  <p className="mt-0.5 text-xs font-bold text-slate-900">
                    {currentStock} {product.baseUnit || 'U'}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-medium text-slate-500">Vues</p>
                  <p className="mt-0.5 inline-flex items-center justify-center gap-1 text-xs font-bold text-slate-700">
                    <Eye size={11} className="text-slate-400" />
                    <span>{viewsCount.toLocaleString('fr-FR')}</span>
                  </p>
                </div>
              </div>

              {costPrice > 0 && (
                <div className="mt-2 flex items-center justify-between rounded-lg bg-slate-50/70 px-3 py-1.5 text-[11px] text-slate-600">
                  <span>Prix d&apos;achat unitaire</span>
                  <span className="font-bold text-slate-800 font-money">
                    {formatPrice(costPrice)}
                  </span>
                </div>
              )}

              {/* Actions */}
              <div className="mt-3 space-y-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setIsMenuOpen(false);
                    navigate(`/app/products/${product.id}/modifier`);
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-800 transition hover:bg-slate-100 active:scale-[0.98]"
                >
                  <Edit3 size={16} className="text-vendix-brand" />
                  <span>Modifier l&apos;article</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsMenuOpen(false);
                    navigate('/app/stock');
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-800 transition hover:bg-slate-100 active:scale-[0.98]"
                >
                  <Boxes size={16} className="text-slate-500" />
                  <span>Gérer le stock</span>
                </button>

                <button
                  type="button"
                  onClick={handleShareProduct}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-bold text-vendix-brand transition hover:bg-vendix-brand/10 active:scale-[0.98]"
                >
                  {sharedFeedback ? <Check size={16} /> : <Share2 size={16} />}
                  <span>
                    {sharedFeedback
                      ? 'Lien envoyé !'
                      : 'Partager la photo et le lien'}
                  </span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

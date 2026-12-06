import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  ShoppingCart,
  Users,
  Package,
  Store,
  Boxes,
  LogOut,
  Settings,
  Receipt,
  Truck,
  Calculator,
  BarChart3,
  PanelLeftClose,
  PanelLeftOpen,
  MoreHorizontal,
  X,
  Bell,
  User,
  Share2,
  Check,
  ExternalLink,
  MessageSquare,
} from "lucide-react";
import OfflineSyncBadge from "../dashboard/OfflineSyncBadge";
import { useAuth } from "../../context/AuthContext.jsx";
import { commerceService, notificationsService } from "../../api/services.js";

const API_BASE_URL = (import.meta.env.VITE_API_URL || "http://localhost:3000").replace(/\/$/, "");

const SIDEBAR_PIN_STORAGE_KEY = "vendix_sidebar_pinned";

const NAVIGATION_ITEMS = [
  {
    name: "Tableau de bord",
    shortName: "Accueil",
    path: "/app/dashboard",
    icon: LayoutDashboard,
    sellerAccess: false,
  },
  {
    name: "Caisse & Vente",
    shortName: "Caisse",
    path: "/app/sales/new",
    icon: ShoppingCart,
    isPrimary: true,
    sellerAccess: true,
  },
  {
    name: "Clients & Dettes",
    shortName: "Clients",
    path: "/app/customers",
    icon: Users,
    sellerAccess: false,
  },
  {
    name: "Catalogue Produits",
    shortName: "Produits",
    path: "/app/products",
    icon: Package,
    sellerAccess: false,
  },
  {
    name: "Stock",
    shortName: "Stock",
    path: "/app/stock",
    icon: Boxes,
    sellerAccess: true,
  },
];

const SECONDARY_NAVIGATION_ITEMS = [
  {
    name: "Dépenses",
    shortName: "Dépenses",
    path: "/app/expenses",
    icon: Receipt,
    sellerAccess: false,
  },
  {
    name: "Fournisseurs",
    shortName: "Fournisseurs",
    path: "/app/suppliers",
    icon: Truck,
    sellerAccess: false,
  },
  {
    name: "Clôture de caisse",
    shortName: "Clôture",
    path: "/app/cash-closure",
    icon: Calculator,
    sellerAccess: false,
  },
  {
    name: "Rapports",
    shortName: "Rapports",
    path: "/app/reports",
    icon: BarChart3,
    sellerAccess: false,
  },
  {
    name: "Support Admin",
    shortName: "Support",
    path: "/app/support",
    icon: MessageSquare,
    sellerAccess: true,
  },
  {
    name: "Paramètres",
    shortName: "Réglages",
    path: "/app/settings",
    icon: Settings,
    sellerAccess: false,
  },
];

export default function AppLayout({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isPinned, setIsPinned] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_PIN_STORAGE_KEY) === "true";
    } catch {
      return false;
    }
  });
  const [isMobileMoreOpen, setIsMobileMoreOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [copiedShopLink, setCopiedShopLink] = useState(false);
  const [commerceInfo, setCommerceInfo] = useState(() => {
    try {
      const raw = localStorage.getItem("vendix_shop_settings");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const topMenusRef = useRef(null);

  const isExpanded = isPinned || isHovered || isFocused;

  useEffect(() => {
    let isMounted = true;
    commerceService
      .getCommerce()
      .then((response) => {
        const data =
          response?.commerce ??
          response?.data?.commerce ??
          response?.data ??
          response;
        if (isMounted && data) {
          setCommerceInfo(data);
          try {
            const existing = JSON.parse(localStorage.getItem("vendix_shop_settings") || "{}");
            localStorage.setItem(
              "vendix_shop_settings",
              JSON.stringify({
                ...existing,
                name: data.name ?? existing.name,
                slug: data.slug ?? existing.slug,
                primaryColor: data.primaryColor ?? data.primary_color ?? existing.primaryColor,
                secondaryColor:
                  data.secondaryColor ?? data.secondary_color ?? existing.secondaryColor,
              }),
            );
          } catch {
            // Ignoré si stockage indisponible
          }
        }
      })
      .catch(() => {
        // Fallback sur les infos utilisateur en cache
      });

    const handleCommerceUpdated = (event) => {
      if (event?.detail) {
        setCommerceInfo((prev) => ({ ...(prev || {}), ...event.detail }));
      }
    };
    window.addEventListener("vendix:commerce-updated", handleCommerceUpdated);

    return () => {
      isMounted = false;
      window.removeEventListener("vendix:commerce-updated", handleCommerceUpdated);
    };
  }, []);

  useEffect(() => {
    setIsMobileMoreOpen(false);
    setIsProfileOpen(false);
    setIsNotifOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (topMenusRef.current && !topMenusRef.current.contains(event.target)) {
        setIsProfileOpen(false);
        setIsNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  useEffect(() => {
    if (!isMobileMoreOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setIsMobileMoreOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMobileMoreOpen]);

  const togglePin = () => {
    setIsPinned((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_PIN_STORAGE_KEY, String(next));
      } catch {
        // Ignoré si indisponible
      }
      return next;
    });
  };

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch {
      navigate("/login", { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  };

  const isCurrent = (path) => {
    if (path === "/app/customers") {
      return location.pathname.startsWith("/app/customers");
    }
    if (path === "/app/products") {
      return location.pathname.startsWith("/app/products");
    }
    if (path === "/app/stock") {
      return location.pathname.startsWith("/app/stock");
    }
    if (path === "/app/expenses") {
      return location.pathname.startsWith("/app/expenses");
    }
    if (path === "/app/suppliers") {
      return (
        location.pathname.startsWith("/app/suppliers") ||
        location.pathname.startsWith("/app/purchases")
      );
    }
    if (path === "/app/sales/new") {
      return location.pathname.startsWith("/app/sales");
    }
    return location.pathname === path;
  };

  const shopDisplayName = commerceInfo?.name || user?.shopName || "Ma boutique Vendix";
  const shopSlug = commerceInfo?.slug || user?.slug || user?.commerce?.slug || "";
  const shopPrimaryColor =
    commerceInfo?.primaryColor || commerceInfo?.primary_color || user?.primaryColor || "#059669";
  const shopSecondaryColor =
    commerceInfo?.secondaryColor || commerceInfo?.secondary_color || user?.secondaryColor || "#d97706";

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.style.setProperty("--shop-primary", shopPrimaryColor);
      document.documentElement.style.setProperty("--shop-secondary", shopSecondaryColor);
    }
  }, [shopPrimaryColor, shopSecondaryColor]);
  const publicShopUrl =
    typeof window !== "undefined" && shopSlug
      ? `${window.location.origin}/boutique/${shopSlug}`
      : "";
  const shareableShopUrl = shopSlug
    ? `${API_BASE_URL}/public/og/shop/${shopSlug}`
    : publicShopUrl;

  useEffect(() => {
    let active = true;
    const loadNotifs = () => {
      notificationsService
        .getAll()
        .then((list) => {
          if (active && Array.isArray(list)) {
            setNotifications(list);
            setUnreadCount(list.filter((n) => !n.is_read).length);
          }
        })
        .catch(() => {});
    };
    loadNotifs();
    const timer = window.setInterval(loadNotifs, 30000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  const handleCopyShopLink = async () => {
    if (!shareableShopUrl) return;
    try {
      await navigator.clipboard.writeText(shareableShopUrl);
      setCopiedShopLink(true);
      window.setTimeout(() => setCopiedShopLink(false), 2000);
    } catch {
      // Ignoré si le presse-papiers est bloqué
    }
  };

  const isSeller = String(user?.role || "").toUpperCase() === "VENDEUR";
  const visiblePrimaryItems = NAVIGATION_ITEMS.filter(
    (item) => !isSeller || item.sellerAccess
  );
  const visibleSecondaryItems = SECONDARY_NAVIGATION_ITEMS.filter(
    (item) => !isSeller || item.sellerAccess
  );
  const isSecondaryActive = visibleSecondaryItems.some((item) =>
    isCurrent(item.path)
  );

  return (
    <div
      className="flex min-h-screen bg-slate-50 text-vendix-ink"
      style={{
        "--shop-primary": shopPrimaryColor,
        "--shop-secondary": shopSecondaryColor,
      }}
    >
      {/* Espace réservé desktop pour compenser la sidebar fixe */}
      <div
        className={`hidden md:block shrink-0 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] print:hidden ${
          isPinned ? "w-64" : "w-20"
        }`}
      />

      {/* Barre latérale desktop rétractable / extensible */}
      <aside
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onFocus={() => setIsFocused(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) {
            setIsFocused(false);
          }
        }}
        className={`hidden md:flex fixed top-0 bottom-0 left-0 z-50 flex-col border-r border-slate-200/80 bg-white transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] print:hidden ${
          isExpanded
            ? "w-64 shadow-2xl ring-1 ring-slate-900/5"
            : "w-20 shadow-sm"
        }`}
      >
        {/* En-tête de la marque + bouton d'épinglage */}
        <div className="flex h-16 items-center justify-between border-b border-slate-100 px-4 overflow-hidden">
          <Link
            to={isSeller ? "/app/sales/new" : "/app/dashboard"}
            className="flex items-center gap-3 text-xl font-extrabold tracking-tight text-vendix-brand rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vendix-brand group"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-vendix-brand text-white shadow-sm transition-transform duration-300 group-hover:scale-105 active:scale-95">
              <Store size={20} />
            </div>
            <span
              className={`whitespace-nowrap transition-all duration-300 ${
                isExpanded
                  ? "opacity-100 translate-x-0"
                  : "opacity-0 -translate-x-4 pointer-events-none"
              }`}
            >
              Vendix<span className="text-vendix-accent">.</span>
            </span>
          </Link>

          {isExpanded && (
            <button
              type="button"
              onClick={togglePin}
              aria-label={isPinned ? "Réduire le menu latéral" : "Épingler le menu latéral"}
              title={isPinned ? "Réduire le menu" : "Garder le menu ouvert"}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vendix-brand"
            >
              {isPinned ? <PanelLeftClose size={17} /> : <PanelLeftOpen size={17} />}
            </button>
          )}
        </div>

        {/* Liens de navigation */}
        <nav className="flex-1 space-y-4 p-3 overflow-y-auto overflow-x-hidden">
          <div>
            <div className="h-5 px-2">
              <p
                className={`text-[10px] font-bold uppercase tracking-wider text-slate-400 whitespace-nowrap transition-opacity duration-300 ${
                  isExpanded ? "opacity-100" : "opacity-0"
                }`}
              >
                Espace Marchand
              </p>
            </div>

            <div className="mt-1.5 space-y-1">
              {visiblePrimaryItems.map((item, index) => {
                const Icon = item.icon;
                const active = isCurrent(item.path);

                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    title={!isExpanded ? item.name : undefined}
                    style={{
                      transitionDelay: isExpanded ? `${index * 20}ms` : "0ms",
                    }}
                    className={`flex items-center gap-3.5 rounded-xl p-2.5 text-sm font-semibold transition-all duration-200 ${
                      active
                        ? "bg-slate-100 text-vendix-brand font-bold shadow-xs"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    } active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vendix-brand`}
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center transition-transform duration-200 hover:scale-110">
                      <Icon
                        size={21}
                        className={active ? "text-vendix-brand" : "text-slate-400"}
                      />
                    </div>
                    <span
                      className={`whitespace-nowrap transition-all duration-300 ${
                        isExpanded
                          ? "opacity-100 translate-x-0"
                          : "opacity-0 -translate-x-3 pointer-events-none"
                      }`}
                    >
                      {item.name}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>

          {visibleSecondaryItems.length > 0 && (
            <div className="border-t border-slate-100 pt-3">
              <div className="h-5 px-2">
                <p
                  className={`text-[10px] font-bold uppercase tracking-wider text-slate-400 whitespace-nowrap transition-opacity duration-300 ${
                    isExpanded ? "opacity-100" : "opacity-0"
                  }`}
                >
                  Gestion & Finances
                </p>
              </div>

              <div className="mt-1.5 space-y-1">
                {visibleSecondaryItems.map((item) => {
                  const Icon = item.icon;
                  const active = isCurrent(item.path);

                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      title={!isExpanded ? item.name : undefined}
                      className={`flex items-center gap-3.5 rounded-xl p-2.5 text-sm font-semibold transition-all duration-200 ${
                        active
                          ? "bg-vendix-brand/10 text-vendix-brand font-bold shadow-xs"
                          : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                      } active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vendix-brand`}
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center transition-transform duration-200 hover:scale-110">
                        <Icon
                          size={20}
                          className={active ? "text-vendix-brand" : "text-slate-400"}
                        />
                      </div>
                      <span
                        className={`whitespace-nowrap transition-all duration-300 ${
                          isExpanded
                            ? "opacity-100 translate-x-0"
                            : "opacity-0 -translate-x-3 pointer-events-none"
                        }`}
                      >
                        {item.name}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </nav>

        {/* Statut hors-ligne, compte et déconnexion */}
        <div className="border-t border-slate-100 p-3 overflow-hidden space-y-2">
          <div className="flex justify-center overflow-hidden">
            <div className="w-full">
              {isExpanded ? (
                <div className="transition-opacity duration-300 animate-fade-in">
                  <OfflineSyncBadge />
                </div>
              ) : (
                <OfflineSyncBadge compact />
              )}
            </div>
          </div>

          <div
            className={`rounded-xl bg-slate-50 p-2.5 transition-all duration-300 ${
              isExpanded
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-2 pointer-events-none hidden"
            }`}
          >
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider whitespace-nowrap">
              Boutique connectée
            </p>
            <p className="truncate text-xs font-bold text-slate-800">
              {shopDisplayName}
            </p>
          </div>
        </div>
      </aside>

      {/* Contenu principal avec transition fluide de page */}
      <div className="flex flex-1 flex-col pb-24 md:pb-0 min-w-0">
        {/* Barre du haut (desktop et mobile) : Lien boutique, Notifications et Profil */}
        <header className="flex h-14 items-center justify-between border-b border-slate-200 bg-white/95 backdrop-blur-md px-4 sm:px-6 sticky top-0 z-30 print:hidden">
          <Link
            to={isSeller ? "/app/sales/new" : "/app/dashboard"}
            className="flex items-center gap-2 text-base font-extrabold text-vendix-brand md:hidden"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-vendix-brand text-white shadow-2xs">
              <Store size={15} />
            </div>
            <span>
              Vendix<span className="text-vendix-accent">.</span>
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-2 min-w-0">
            <span className="text-sm font-bold text-slate-800 truncate">
              {shopDisplayName}
            </span>
          </div>

          <div ref={topMenusRef} className="relative flex items-center gap-2">
            {publicShopUrl && (
              <button
                type="button"
                onClick={handleCopyShopLink}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-vendix-brand/30 bg-vendix-brand/5 px-2.5 sm:px-3 text-xs font-bold text-vendix-brand transition hover:bg-vendix-brand/10 active:scale-95"
                title="Copier et partager le lien de ma boutique en ligne"
              >
                {copiedShopLink ? (
                  <>
                    <Check size={14} className="text-vendix-brand" />
                    <span>Lien copié !</span>
                  </>
                ) : (
                  <>
                    <Share2 size={14} className="text-vendix-brand" />
                    <span className="sm:hidden">Partager</span>
                    <span className="hidden sm:inline">Partager ma boutique</span>
                  </>
                )}
              </button>
            )}

            <div className="md:hidden">
              <OfflineSyncBadge />
            </div>

            {/* Bouton Notifications */}
            <button
              type="button"
              onClick={() => {
                setIsNotifOpen((prev) => {
                  const next = !prev;
                  if (next && unreadCount > 0) {
                    notificationsService.markAllRead().catch(() => {});
                    setUnreadCount(0);
                    setNotifications((items) => items.map((i) => ({ ...i, is_read: true })));
                  }
                  return next;
                });
                setIsProfileOpen(false);
              }}
              aria-label="Notifications"
              aria-expanded={isNotifOpen}
              className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-vendix-brand active:scale-95"
            >
              <Bell size={17} />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Bouton Profil */}
            <button
              type="button"
              onClick={() => {
                setIsProfileOpen((prev) => !prev);
                setIsNotifOpen(false);
              }}
              aria-label="Menu profil"
              aria-expanded={isProfileOpen}
              className="flex h-9 items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 active:scale-95"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-vendix-brand text-[11px] font-black text-white">
                {shopDisplayName.charAt(0).toUpperCase()}
              </span>
              <span className="hidden sm:inline max-w-[110px] truncate">Profil</span>
            </button>

            {/* Menu déroulant Notifications */}
            {isNotifOpen && (
              <div className="absolute right-0 top-12 w-80 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl z-50">
                <p className="text-xs font-bold text-slate-900">Notifications</p>
                {notifications.length === 0 ? (
                  <p className="mt-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                    Aucune nouvelle alerte pour le moment. Vos paliers de vues et messages admin apparaîtront ici.
                  </p>
                ) : (
                  <div className="mt-2 max-h-64 space-y-2 overflow-y-auto">
                    {notifications.slice(0, 8).map((notif) => (
                      <div
                        key={notif.id}
                        className="rounded-xl border border-slate-100 bg-slate-50/70 p-2.5 text-xs"
                      >
                        <p className="font-bold text-slate-900">{notif.title}</p>
                        <p className="mt-0.5 text-slate-600">{notif.message}</p>
                      </div>
                    ))}
                  </div>
                )}
                <Link
                  to="/app/support"
                  onClick={() => setIsNotifOpen(false)}
                  className="mt-2 block text-center text-xs font-bold text-vendix-brand hover:underline"
                >
                  Ouvrir le support admin
                </Link>
              </div>
            )}

            {/* Menu déroulant Profil (avec Déconnexion à l'intérieur) */}
            {isProfileOpen && (
              <div className="absolute right-0 top-12 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl z-50">
                <div className="border-b border-slate-100 px-3 py-2.5">
                  <p className="truncate text-sm font-bold text-slate-900">{shopDisplayName}</p>
                  <p className="truncate text-xs text-slate-500">{user?.phone || "Compte vendeur"}</p>
                </div>

                <div className="py-1 space-y-0.5">
                  {publicShopUrl && (
                    <a
                      href={publicShopUrl}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => setIsProfileOpen(false)}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <ExternalLink size={15} className="text-slate-400" />
                      <span>Ouvrir ma boutique en ligne</span>
                    </a>
                  )}

                  <Link
                    to="/app/profile"
                    onClick={() => setIsProfileOpen(false)}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <User size={15} className="text-slate-400" />
                    <span>Mon profil</span>
                  </Link>

                  {!isSeller && (
                    <Link
                      to="/app/settings"
                      onClick={() => setIsProfileOpen(false)}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Settings size={15} className="text-slate-400" />
                      <span>Paramètres &amp; Couleurs</span>
                    </Link>
                  )}

                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={isLoggingOut}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                  >
                    <LogOut size={15} />
                    <span>{isLoggingOut ? "Déconnexion..." : "Se déconnecter"}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </header>

        <main key={location.pathname} className="flex-1 overflow-x-hidden animate-fade-in">
          {children}
        </main>
      </div>

      {/* Menu mobile "Plus" pour les modules secondaires */}
      {isMobileMoreOpen && visibleSecondaryItems.length > 0 && (
        <div
          className="fixed inset-0 z-40 md:hidden print:hidden"
          onClick={() => setIsMobileMoreOpen(false)}
        >
          <div className="absolute inset-0 bg-slate-950/30 backdrop-blur-[1px]" />
          <div
            className="fixed bottom-24 left-3 right-3 mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2 flex items-center justify-between px-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Gestion & Finances
              </p>
              <button
                type="button"
                onClick={() => setIsMobileMoreOpen(false)}
                aria-label="Fermer le menu"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={16} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {visibleSecondaryItems.map((item) => {
                const Icon = item.icon;
                const active = isCurrent(item.path);
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-bold transition ${
                      active
                        ? "bg-slate-100 text-vendix-brand ring-1 ring-slate-200"
                        : "bg-slate-50 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <Icon
                      size={17}
                      className={active ? "text-vendix-brand" : "text-slate-500"}
                    />
                    <span className="truncate">{item.shortName}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Barre de navigation basse flottante pour mobile (Floating Pill Nav) */}
      <div className="fixed bottom-3 left-0 right-0 z-40 px-3 md:hidden print:hidden pointer-events-none">
        <nav className="mx-auto max-w-md pointer-events-auto flex h-16 items-center justify-around rounded-2xl border border-slate-200/80 bg-white/95 px-2 shadow-xl shadow-slate-900/10 backdrop-blur-xl">
          {visiblePrimaryItems.map((item) => {
            const Icon = item.icon;
            const active = isCurrent(item.path);

            return (
              <Link
                key={item.path}
                to={item.path}
                className={`relative flex flex-col items-center justify-center transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                  active
                    ? "-translate-y-2 scale-105"
                    : "translate-y-0 scale-100 hover:text-slate-600"
                } active:scale-95`}
              >
                <div
                  className={`flex items-center justify-center rounded-2xl transition-all duration-300 ${
                    active
                      ? "h-11 w-11 bg-vendix-brand text-white shadow-lg shadow-slate-900/20 ring-4 ring-slate-100"
                      : "h-9 w-9 text-slate-400 hover:text-slate-600"
                  }`}
                >
                  <Icon size={active ? 20 : 18} />
                </div>

                <span
                  className={`mt-0.5 text-[10px] tracking-tight transition-colors ${
                    active ? "font-black text-vendix-brand" : "font-medium text-slate-400"
                  }`}
                >
                  {item.shortName}
                </span>

                {active && (
                  <span className="absolute -bottom-1 h-1 w-3 rounded-full bg-vendix-brand animate-fade-in" />
                )}
              </Link>
            );
          })}

          {visibleSecondaryItems.length > 0 && (
            <button
              type="button"
              onClick={() => setIsMobileMoreOpen((prev) => !prev)}
              aria-expanded={isMobileMoreOpen}
              aria-label="Plus de modules"
              className={`relative flex flex-col items-center justify-center transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                isSecondaryActive || isMobileMoreOpen
                  ? "-translate-y-2 scale-105"
                  : "translate-y-0 scale-100 hover:text-slate-600"
              } active:scale-95`}
            >
              <div
                className={`flex items-center justify-center rounded-2xl transition-all duration-300 ${
                  isSecondaryActive || isMobileMoreOpen
                    ? "h-11 w-11 bg-vendix-brand text-white shadow-lg shadow-slate-900/20 ring-4 ring-slate-100"
                    : "h-9 w-9 text-slate-400 hover:text-slate-600"
                }`}
              >
                <MoreHorizontal size={isSecondaryActive || isMobileMoreOpen ? 20 : 18} />
              </div>

              <span
                className={`mt-0.5 text-[10px] tracking-tight transition-colors ${
                  isSecondaryActive || isMobileMoreOpen
                    ? "font-black text-vendix-brand"
                    : "font-medium text-slate-400"
                }`}
              >
                Plus
              </span>

              {isSecondaryActive && !isMobileMoreOpen && (
                <span className="absolute -bottom-1 h-1 w-3 rounded-full bg-vendix-brand animate-fade-in" />
              )}
            </button>
          )}
        </nav>
      </div>
    </div>
  );
}
